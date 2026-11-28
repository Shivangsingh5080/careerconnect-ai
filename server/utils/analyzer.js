const { extractSkills } = require("./skills");

const SECTION_PATTERNS = {
  summary: /^(professional\s+|career\s+)?(summary|objective|profile)\b|^about me\b/,
  skills: /^(technical\s+|key\s+)?(skills|core competencies|technologies)\b/,
  education: /^(education|academic (background|qualifications?))\b/,
  experience: /^(work\s+|professional\s+)?(experience|internships?|employment( history)?)\b/,
  projects: /^(academic\s+|personal\s+)?projects?\b/,
  certifications: /^(certifications?|achievements|awards|courses|licenses)\b/,
};

const ACTION_VERBS = [
  "built", "developed", "designed", "implemented", "created", "led", "managed", "improved",
  "reduced", "increased", "optimized", "optimised", "automated", "deployed", "integrated",
  "analyzed", "analysed", "launched", "collaborated", "tested", "wrote", "maintained",
  "delivered", "achieved", "established", "engineered", "migrated", "organized", "organised",
  "researched", "streamlined", "fixed", "coordinated", "mentored", "documented",
];

const QUANTIFIED =
  /\b\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:%|\+|x\b|k\b)|\b\d+\+?\s*-?\s*(?:users|members|member|projects|problems|endpoints|bugs|datasets|records|clients|components|features|movies|students|reviews|hours)\b/gi;

const detectSections = (text) => {
  const found = {};
  Object.keys(SECTION_PATTERNS).forEach((k) => (found[k] = false));

  text.split("\n").forEach((rawLine) => {
    const line = rawLine.trim().toLowerCase().replace(/[:\-–|]+$/, "").trim();
    if (!line || line.length > 45 || line.split(/\s+/).length > 5) return;
    for (const [key, pattern] of Object.entries(SECTION_PATTERNS)) {
      if (pattern.test(line)) found[key] = true;
    }
  });
  return found;
};

const detectContact = (text) => {
  const phones = [...text.matchAll(/\+?\d[\d\s().-]{8,}\d/g)].filter((m) => {
    const digits = m[0].replace(/\D/g, "").length;
    return digits >= 10 && digits <= 13;
  });
  return {
    email: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text),
    phone: phones.length > 0,
    linkedin: /linkedin\.com\/in\/[a-z0-9\-_%]+/i.test(text),
    github: /github\.com\/[a-z0-9\-_]+/i.test(text),
  };
};

const gradeFor = (score) =>
  score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Needs work" : "Weak";

// Rule-based, ATS-style analysis of resume text. Returns a score out of 100,
// the skills found, a breakdown and concrete suggestions.
const analyzeResume = (rawText) => {
  const text = String(rawText || "");
  const lower = text.toLowerCase();

  const skills = extractSkills(text);
  const contact = detectContact(text);
  const sections = detectSections(text);
  const wordCount = (text.match(/\S+/g) || []).length;
  const verbsUsed = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`).test(lower));
  const quantified = (text.match(QUANTIFIED) || []).length;

  // Contact (15)
  const contactScore =
    (contact.email ? 5 : 0) + (contact.phone ? 5 : 0) + (contact.linkedin || contact.github ? 5 : 0);

  // Sections (30)
  const sectionScore =
    (sections.skills ? 8 : 0) +
    (sections.education ? 8 : 0) +
    (sections.experience ? 7 : 0) +
    (sections.projects ? 7 : 0);

  // Skills (20): 10 recognised skills earns the full score
  const skillScore = Math.min(20, skills.length * 2);

  // Impact (20): action verbs (10) + quantified results (10)
  const impactScore = Math.min(10, Math.round(verbsUsed.length * 1.25)) + Math.min(10, quantified * 2);

  // Length (15)
  let formatScore = 3;
  if (wordCount >= 200 && wordCount <= 800) formatScore = 15;
  else if ((wordCount >= 120 && wordCount < 200) || (wordCount > 800 && wordCount <= 1000)) formatScore = 8;

  const score = contactScore + sectionScore + skillScore + impactScore + formatScore;

  const suggestions = [];
  const strengths = [];

  if (!contact.email) suggestions.push("Add a professional email address at the top of your resume.");
  if (!contact.phone) suggestions.push("Add a phone number so recruiters can reach you.");
  if (!contact.linkedin && !contact.github) {
    suggestions.push("Add your LinkedIn or GitHub link. Recruiters like to see your work.");
  } else strengths.push("Includes professional profile links.");

  if (!sections.skills) suggestions.push("Add a clear 'Skills' section. Many ATS tools look for it.");
  if (!sections.education) suggestions.push("Add an 'Education' section with your degree, college and years.");
  if (!sections.projects) suggestions.push("Add a 'Projects' section. It is the best proof of skill for students.");
  if (!sections.experience) suggestions.push("Add an 'Experience' or 'Internships' section, even for small or remote work.");
  if (!sections.summary) suggestions.push("Add a 2-3 line summary that states the role you are looking for.");
  if (sections.skills && sections.education && sections.projects) strengths.push("Has the core sections recruiters expect.");

  if (skills.length < 6) {
    suggestions.push("List more relevant technical skills. We found only " + skills.length + ".");
  } else strengths.push(`We detected ${skills.length} relevant skills.`);

  if (verbsUsed.length < 6) {
    suggestions.push("Start bullet points with strong action verbs such as Built, Designed, Implemented or Improved.");
  } else strengths.push("Uses strong action verbs.");

  if (quantified < 3) {
    suggestions.push("Add numbers to your achievements, for example 'reduced load time by 30%' or 'served 200 users'.");
  } else strengths.push("Backs achievements with numbers.");

  if (wordCount < 200) suggestions.push("Your resume looks short. Add more detail about projects and responsibilities.");
  if (wordCount > 1000) suggestions.push("Your resume is long. Keep it focused, ideally one or two pages.");

  return {
    score,
    grade: gradeFor(score),
    breakdown: {
      contact: { score: contactScore, max: 15 },
      sections: { score: sectionScore, max: 30 },
      skills: { score: skillScore, max: 20 },
      impact: { score: impactScore, max: 20 },
      length: { score: formatScore, max: 15 },
    },
    skills,
    contact, // only yes/no flags, the details themselves are not stored
    sections,
    stats: { wordCount, actionVerbs: verbsUsed.length, quantifiedAchievements: quantified },
    strengths,
    suggestions,
  };
};

module.exports = { analyzeResume };