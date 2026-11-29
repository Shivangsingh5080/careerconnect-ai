// Cleans and checks what a recruiter sends when posting or editing a job.
// Only known fields are copied out, so nothing like postedBy or company can be set from outside.
const { extractSkills } = require("./skills");

const TYPES = ["internship", "full-time", "part-time"];
const MODES = ["onsite", "remote", "hybrid"];
const PERIODS = ["month", "year"];

const text = (v) => (v === undefined || v === null ? "" : String(v).trim());
const fail = (error) => ({ error });

// Accepts an array, or one string with items separated by `splitter`
const toList = (value, splitter) =>
  (Array.isArray(value) ? value : String(value == null ? "" : value).split(splitter)).map(text).filter(Boolean);

// "nodejs" becomes "node.js" so it matches what students have; unknown skills are kept as typed
const canonicalSkill = (raw) => {
  const s = text(raw).toLowerCase();
  const found = extractSkills(s);
  return found.length === 1 ? found[0].name : s;
};

// Empty means "not set" (null); anything that is not a number gives NaN
const num = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

// A plain date such as 2026-12-31 means the end of that day in India
const parseDeadline = (v) => {
  const s = text(v);
  if (!s) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T23:59:59+05:30`) : new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const salaryError = (min, max) => {
  if (min != null && max != null && min > max) return "Minimum pay cannot be higher than maximum pay";
  return null;
};

// partial: true is for edits, where only the fields that were sent are checked
function cleanJobInput(body = {}, { partial = false } = {}) {
  const data = {};
  const has = (k) => body[k] !== undefined;
  const need = (k) => !partial || has(k);

  if (need("title")) {
    const v = text(body.title);
    if (v.length < 3 || v.length > 120) return fail("Job title must be 3 to 120 characters");
    data.title = v;
  }
  if (need("location")) {
    const v = text(body.location);
    if (v.length < 2 || v.length > 100) return fail("Location is required (for remote jobs, write Remote)");
    data.location = v;
  }
  if (need("type")) {
    if (!TYPES.includes(body.type)) return fail("Choose internship, full-time or part-time");
    data.type = body.type;
  }
  if (has("workMode") || !partial) {
    const v = has("workMode") ? body.workMode : "onsite";
    if (!MODES.includes(v)) return fail("Work mode must be on-site, remote or hybrid");
    data.workMode = v;
  }
  if (need("description")) {
    const v = text(body.description);
    if (v.length < 30 || v.length > 3000) return fail("Description must be 30 to 3000 characters");
    data.description = v;
  }

  for (const key of ["responsibilities", "requirements"]) {
    if (!has(key)) continue;
    const list = toList(body[key], "\n");
    if (list.length > 10) return fail(`Add at most 10 items to ${key}`);
    if (list.some((x) => x.length > 200)) return fail(`Each item in ${key} must be 200 characters or fewer`);
    data[key] = list;
  }

  if (need("skills")) {
    const list = [...new Set(toList(body.skills, ",").map(canonicalSkill))].filter(Boolean);
    if (list.length === 0) return fail("Add at least one required skill");
    if (list.length > 15) return fail("Add at most 15 skills");
    if (list.some((s) => s.length > 40)) return fail("Each skill must be 40 characters or fewer");
    data.skills = list;
  }

  if (has("experience")) {
    const v = text(body.experience) || "Fresher";
    if (v.length > 60) return fail("Experience must be 60 characters or fewer");
    data.experience = v;
  } else if (!partial) {
    data.experience = "Fresher";
  }

  for (const key of ["salaryMin", "salaryMax"]) {
    if (!has(key)) continue;
    const n = num(body[key]);
    if (Number.isNaN(n) || (n !== null && (n < 0 || n > 100000000))) return fail("Pay must be a positive number");
    data[key] = n;
  }
  const pay = salaryError(data.salaryMin, data.salaryMax);
  if (pay) return fail(pay);

  if (has("salaryPeriod") || !partial) {
    const v = has("salaryPeriod") ? body.salaryPeriod : "month";
    if (!PERIODS.includes(v)) return fail("Pay period must be month or year");
    data.salaryPeriod = v;
  }

  if (has("durationMonths")) {
    const n = num(body.durationMonths);
    if (Number.isNaN(n) || (n !== null && (!Number.isInteger(n) || n < 1 || n > 24))) {
      return fail("Duration must be a whole number of months from 1 to 24");
    }
    data.durationMonths = n;
  }

  if (has("openings") || !partial) {
    const n = has("openings") ? num(body.openings) : 1;
    if (n === null || Number.isNaN(n) || !Number.isInteger(n) || n < 1 || n > 1000) {
      return fail("Openings must be a whole number from 1 to 1000");
    }
    data.openings = n;
  }

  if (has("deadline")) {
    const d = parseDeadline(body.deadline);
    if (d === undefined) return fail("Deadline is not a valid date");
    data.deadline = d;
  }

  return { data };
}

// open: visible to students. closed: the recruiter closed it. expired: the deadline has passed.
const jobState = (job, now = new Date()) => {
  if (!job.isActive) return "closed";
  if (job.deadline && new Date(job.deadline) < now) return "expired";
  return "open";
};

module.exports = { cleanJobInput, canonicalSkill, salaryError, jobState, TYPES, MODES };