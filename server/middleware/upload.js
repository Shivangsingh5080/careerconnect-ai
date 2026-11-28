const fs = require("fs");
const path = require("path");
const multer = require("multer");

// UPLOAD_DIR lets a hosting platform point this at a disk that survives restarts
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads", "resumes");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const MIME_TO_EXT = { [PDF]: ".pdf", [DOCX]: ".docx" };
const EXT_TO_MIME = { ".pdf": PDF, ".docx": DOCX };
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Server-generated name: never trust the original filename for the path
  filename: (req, file, cb) => cb(null, `${req.user._id}-${Date.now()}${MIME_TO_EXT[file.mimetype]}`),
});

const fileFilter = (req, file, cb) => {
  if (MIME_TO_EXT[file.mimetype]) return cb(null, true);

  // Some clients (Postman, some browsers) send a generic type; fall back to the extension
  const byExt = EXT_TO_MIME[path.extname(file.originalname).toLowerCase()];
  if (byExt && (!file.mimetype || file.mimetype === "application/octet-stream")) {
    file.mimetype = byExt;
    return cb(null, true);
  }

  cb(new Error("Only PDF and DOCX files are allowed"));
};

// Checks the first bytes of the saved file: PDFs start with "%PDF", DOCX files are ZIPs ("PK")
const contentMatchesType = (file) => {
  try {
    const fd = fs.openSync(file.path, "r");
    const buf = Buffer.alloc(4);
    fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    const head = buf.toString("latin1");
    return file.mimetype === PDF ? head.startsWith("%PDF") : head.startsWith("PK");
  } catch (e) {
    return false;
  }
};

const single = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE } }).single("resume");

// Wrapper so upload errors come back as clean JSON instead of a crash
const uploadResume = (req, res, next) => {
  single(req, res, (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 5 MB)" : err.message;
      return res.status(400).json({ message });
    }
    if (req.file && !contentMatchesType(req.file)) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message: "The file content does not match a valid PDF or DOCX" });
    }
    next();
  });
};

module.exports = { uploadResume };