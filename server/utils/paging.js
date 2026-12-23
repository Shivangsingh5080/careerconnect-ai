// Small helpers shared by the admin list endpoints

// Makes user text safe to put inside a regular expression
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Reads ?page= and ?limit= (limit is capped so one request cannot load everything)
const pageParams = (query, defaultLimit = 20, maxLimit = 50) => {
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  return { limit, page };
};

// Given the real total, keeps the page number inside the valid range
const fitPage = (page, limit, total) => {
  const pages = Math.max(1, Math.ceil(total / limit));
  const safe = Math.min(page, pages);
  return { page: safe, pages, skip: (safe - 1) * limit };
};

const cleanSearch = (value) => String(value || "").trim().slice(0, 80);

module.exports = { escapeRegex, pageParams, fitPage, cleanSearch };