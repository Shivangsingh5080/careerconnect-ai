const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const admin = require("../controllers/adminController");
const jobs = require("../controllers/adminJobController");

const router = express.Router();

// Every admin route needs a logged-in admin
router.use(protect, authorize("admin"));

router.get("/overview", admin.getOverview);

router.get("/users", admin.listUsers);
router.get("/users/:id", admin.getUser);
router.put("/users/:id/status", admin.setUserStatus);
router.put("/users/:id/verified", admin.setRecruiterVerified);

router.get("/jobs", jobs.listJobs);
router.put("/jobs/:id/status", jobs.setJobStatus);
router.delete("/jobs/:id", jobs.deleteJob);

router.put("/account/password", admin.changePassword);

module.exports = router;