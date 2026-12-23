const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/error");
const { securityHeaders, rateLimit } = require("./middleware/security");

const isProduction = process.env.NODE_ENV === "production";

// Stop early with a clear message instead of failing later in a confusing way
const missing = ["MONGO_URI", "JWT_SECRET"].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}. Copy .env.example to .env and fill them in.`);
  process.exit(1);
}
if (isProduction && /change_this/i.test(process.env.JWT_SECRET)) {
  console.error("JWT_SECRET is still the example value. Set a long random secret before running in production.");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // hosting platforms sit in front of the app; this gives the real visitor IP

// CLIENT_URL can list several addresses separated by commas
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((o) => o.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(securityHeaders);
app.use(express.json({ limit: "100kb" }));
app.use(morgan(isProduction ? "combined" : "dev"));

// Used by hosting platforms to check the server is alive
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.get("/api", (req, res) => {
  res.json({ app: "CareerConnect AI", tagline: "Connecting Talent with Opportunities Through AI." });
});

const authLimiter = rateLimit({ max: 20 });
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/student/resume", require("./routes/resumeRoutes"));
app.use("/api/student/applications", require("./routes/applicationRoutes"));
app.use("/api/student/saved", require("./routes/savedRoutes"));
app.use("/api/student", require("./routes/studentRoutes"));
app.use("/api/recruiter", require("./routes/recruiterRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/jobs", require("./routes/jobRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));

// If the React app has been built (npm run build in client), serve it from this same server.
// Any page address that is not an /api route gets index.html, so refreshing /dashboard/profile works.
const clientDist = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(path.join(clientDist, "index.html"))) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});