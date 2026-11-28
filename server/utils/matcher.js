// True when the saved analysis was made from the resume that is currently uploaded
const isAnalysisCurrent = (profile) => {
    const a = profile.analysis;
    const r = profile.resume;
    if (!a || !a.resumeUploadedAt || !r || !r.path || !r.uploadedAt) return false;
    return new Date(a.resumeUploadedAt).getTime() === new Date(r.uploadedAt).getTime();
  };
  
  // Skills the student has: profile skills plus skills found in the current resume
  const getStudentSkills = (profile) => {
    const set = new Set((profile.skills || []).map((s) => String(s).toLowerCase()));
    if (isAnalysisCurrent(profile)) {
      (profile.extractedSkills || []).forEach((s) => set.add(String(s).toLowerCase()));
    }
    return set;
  };
  
  // Match score from 0 to 100.
  // Skills count for 70 points. Job type and location preferences add 15 each, but only
  // when the student has set them. Otherwise they are ignored instead of penalised.
  const computeMatch = (studentSkills, job, prefs = {}) => {
    const jobSkills = (job.skills || []).map((s) => String(s).toLowerCase());
    const matchedSkills = jobSkills.filter((s) => studentSkills.has(s));
    const missingSkills = jobSkills.filter((s) => !studentSkills.has(s));
  
    let earned = jobSkills.length ? (matchedSkills.length / jobSkills.length) * 70 : 35;
    let total = 70;
  
    const types = prefs.jobTypes || [];
    if (types.length) {
      total += 15;
      if (types.includes(job.type)) earned += 15;
    }
  
    const locations = (prefs.preferredLocations || []).map((l) => String(l).toLowerCase());
    if (locations.length) {
      total += 15;
      const jobLocation = String(job.location || "").toLowerCase();
      const fits =
        job.workMode === "remote" ||
        locations.some((l) => jobLocation.includes(l) || (jobLocation && l.includes(jobLocation)));
      if (fits) earned += 15;
    }
  
    return { score: Math.round((earned / total) * 100), matchedSkills, missingSkills };
  };
  
  module.exports = { isAnalysisCurrent, getStudentSkills, computeMatch };