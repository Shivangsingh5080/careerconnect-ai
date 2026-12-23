const mongoose = require("mongoose");
const { COMPANY_SIZES } = require("../utils/recruiterInput");

// Company details for a recruiter account (one per recruiter)
const recruiterProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    companyName: { type: String, required: true, trim: true, maxlength: 100 },
    website: { type: String, trim: true },
    location: { type: String, trim: true, maxlength: 100 },
    industry: { type: String, trim: true, maxlength: 80 },
    size: { type: String, enum: COMPANY_SIZES },
    about: { type: String, trim: true, maxlength: 1500 },
    phone: { type: String, trim: true },
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RecruiterProfile", recruiterProfileSchema);