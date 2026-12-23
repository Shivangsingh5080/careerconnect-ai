// Creates an admin account, or promotes an existing account to admin.
// Admins cannot register on the website, so this is the only way to get one.
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

(async () => {
  const name = (process.env.ADMIN_NAME || "").trim();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  if (!name || !email || password.length < 8) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) first.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  let user = await User.findOne({ email });
  if (user) {
    user.role = "admin";
    user.isActive = true;
    user.password = password; // hashed by the model when saved
    user.name = name;
    await user.save();
    console.log(`Updated ${email}: now an admin with the new password.`);
  } else {
    user = await User.create({ name, email, password, role: "admin" });
    console.log(`Created admin ${email}.`);
  }
})()
  .catch((err) => {
    console.error("Could not create the admin:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());