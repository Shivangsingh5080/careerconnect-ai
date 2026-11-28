require("dotenv").config();
const mongoose = require("mongoose");
const Job = require("../models/Job");
const jobs = require("../data/jobs");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Only removes earlier sample data, never jobs posted by recruiters
    const removed = await Job.deleteMany({ isSeed: true });
    const created = await Job.insertMany(jobs);

    console.log(`Removed ${removed.deletedCount} old sample jobs`);
    console.log(`Added ${created.length} sample jobs`);
  } catch (err) {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();