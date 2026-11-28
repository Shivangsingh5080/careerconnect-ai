const express = require("express");
const { body } = require("express-validator");
const { protect, authorize } = require("../middleware/auth");
const c = require("../controllers/studentController");

const router = express.Router();

// Every route below needs a valid token AND the "student" role
router.use(protect, authorize("student"));

const educationRules = [
  body("institution").trim().notEmpty().withMessage("Institution is required"),
  body("degree").trim().notEmpty().withMessage("Degree is required"),
  body("startYear").optional({ nullable: true }).isInt({ min: 1990, max: 2100 }).withMessage("Invalid start year"),
  body("endYear").optional({ nullable: true }).isInt({ min: 1990, max: 2100 }).withMessage("Invalid end year"),
];

// Overview
router.get("/overview", c.getOverview);

// Profile (personal information)
router.get("/profile", c.getProfile);
router.put(
  "/profile",
  [
    body("phone").optional({ values: "falsy" }).matches(/^[0-9+\-\s]{7,15}$/).withMessage("Invalid phone number"),
    body("headline").optional().isLength({ max: 120 }).withMessage("Headline is too long (max 120)"),
    body("about").optional().isLength({ max: 1000 }).withMessage("About is too long (max 1000)"),
  ],
  c.updateProfile
);

// Skills
router.post("/skills", c.addSkills);
router.delete("/skills/:skill", c.removeSkill);

// Education
router.post("/education", educationRules, c.addEducation);
router.put("/education/:eduId", educationRules, c.updateEducation);
router.delete("/education/:eduId", c.deleteEducation);

// Job preferences
router.put("/preferences", c.updatePreferences);

// Settings
router.put(
  "/account/password",
  [
    body("currentPassword").notEmpty().withMessage("Current password is required"),
    body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 characters"),
  ],
  c.changePassword
);
router.delete("/account", c.deactivateAccount);

module.exports = router;