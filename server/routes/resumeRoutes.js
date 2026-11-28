const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { uploadResume } = require("../middleware/upload");
const c = require("../controllers/resumeController");

const router = express.Router();

router.use(protect, authorize("student"));

router.post("/", uploadResume, c.uploadResume);
router.get("/", c.getResume);
router.get("/download", c.downloadResume);
router.delete("/", c.deleteResume);

module.exports = router;