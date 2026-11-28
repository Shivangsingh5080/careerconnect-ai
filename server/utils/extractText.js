const fs = require("fs");

const MAX_CHARS = 50000;

const normalize = (text) =>
  String(text || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_CHARS);

// Returns the plain text of a PDF or DOCX file ("" if nothing could be read)
const extractText = async (filePath, mimetype) => {
  if (mimetype === "application/pdf") {
    // Import the lib file directly: pdf-parse's index.js runs a debug routine on require
    const pdfParse = require("pdf-parse/lib/pdf-parse.js");
    const data = await pdfParse(fs.readFileSync(filePath));
    return normalize(data.text);
  }

  if (mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const mammoth = require("mammoth");
    const result = await mammoth.extractRawText({ path: filePath });
    return normalize(result.value);
  }

  return "";
};

module.exports = { extractText };