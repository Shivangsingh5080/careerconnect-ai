const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const c = require("../controllers/applicationController");

const router = express.Router();

router.use(protect, authorize("student"));

router.post("/", c.applyToJob);
router.get("/", c.listMyApplications);
router.get("/:id", c.getApplication);
router.delete("/:id", c.withdrawApplication);

// Temporary test route. Recruiters will change statuses in the recruiter section.
if (process.env.NODE_ENV !== "production") {
  router.put("/:id/dev-status", c.devUpdateStatus);
}

module.exports = router;