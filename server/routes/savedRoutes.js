const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const c = require("../controllers/savedJobController");

const router = express.Router();

router.use(protect, authorize("student"));

router.get("/", c.listSavedJobs);
router.post("/:jobId", c.saveJob);
router.delete("/:jobId", c.unsaveJob);

module.exports = router;