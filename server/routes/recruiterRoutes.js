const express = require("express");
const { body } = require("express-validator");
const { protect, authorize } = require("../middleware/auth");
const company = require("../controllers/recruiterController");
const jobs = require("../controllers/recruiterJobController");
const applicants = require("../controllers/recruiterApplicantController");
const { changePassword } = require("../controllers/studentController");

const router = express.Router();

router.use(protect, authorize("recruiter"));

router.get("/overview", company.getOverview);

router.get("/company", company.getCompany);
router.put("/company", company.updateCompany);

router.get("/jobs", jobs.listJobs);
router.post("/jobs", jobs.createJob);
router.get("/jobs/:id", jobs.getJob);
router.put("/jobs/:id", jobs.updateJob);
router.put("/jobs/:id/status", jobs.setJobStatus);
router.delete("/jobs/:id", jobs.deleteJob);

router.get("/applications", applicants.listApplicants);
router.get("/applications/:id", applicants.getApplicant);
router.put("/applications/:id/status", applicants.updateStatus);
router.get("/applications/:id/resume", applicants.downloadResume);

// Same account actions as students
router.put(
  "/account/password",
  [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 characters"),
  ],
  changePassword
);
router.delete("/account", company.deactivateAccount);

module.exports = router;