// Checks for the recruiter's company profile and for application status changes.

const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"];
// What a recruiter can move an application to. "applied" is only the starting point.
const RECRUITER_STATUSES = ["under_review", "shortlisted", "interview", "rejected", "hired"];
const STATUS_LABELS = {
  applied: "Applied",
  under_review: "Under review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  rejected: "Not selected",
  hired: "Hired",
};

const text = (v) => (v === undefined || v === null ? "" : String(v).trim());
const fail = (error) => ({ error });

function cleanCompanyInput(body = {}) {
  const data = {};

  const name = text(body.companyName);
  if (name.length < 2 || name.length > 100) return fail("Company name must be 2 to 100 characters");
  data.companyName = name;

  const website = text(body.website);
  if (website && !/^https?:\/\/\S+\.\S+$/i.test(website)) return fail("Website must start with http:// or https://");
  data.website = website;

  const limits = { location: 100, industry: 80, about: 1500 };
  for (const [key, max] of Object.entries(limits)) {
    const v = text(body[key]);
    if (v.length > max) return fail(`${key === "about" ? "About" : key[0].toUpperCase() + key.slice(1)} must be ${max} characters or fewer`);
    data[key] = v;
  }

  const size = text(body.size);
  if (size && !COMPANY_SIZES.includes(size)) return fail("Choose a company size from the list");
  data.size = size || undefined;

  const phone = text(body.phone);
  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) return fail("Invalid phone number");
  data.phone = phone;

  return { data };
}

// Returns an error message, or null when the change is allowed
function checkStatusChange(current, next) {
  if (!RECRUITER_STATUSES.includes(next)) {
    return `Status must be one of: ${RECRUITER_STATUSES.join(", ")}`;
  }
  if (next === current) return `This application is already marked as ${STATUS_LABELS[current]}`;
  return null;
}

function cleanNote(note) {
  const v = text(note);
  if (v.length > 500) return fail("The note can be at most 500 characters");
  return { note: v || undefined };
}

module.exports = { cleanCompanyInput, checkStatusChange, cleanNote, COMPANY_SIZES, RECRUITER_STATUSES };