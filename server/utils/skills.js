// Skill dictionary used by the Resume Analyzer and the job matcher.
// Format: [canonical name, category, [aliases]]
// Canonical names are lowercase and must match the skills used in job listings.
const SKILL_DEFS = [
    // Languages
    ["javascript", "language", ["ecmascript", "es6"]],
    ["typescript", "language", []],
    ["python", "language", []],
    ["java", "language", []],
    ["c++", "language", ["cpp"]],
    ["c", "language", ["c programming", "c language"]],
    ["c#", "language", ["csharp", "c sharp"]],
    ["sql", "language", []],
    ["kotlin", "language", []],
    ["dart", "language", []],
    ["php", "language", []],
    ["swift", "language", []],
    ["bash", "language", ["shell scripting"]],
    ["html", "frontend", ["html5"]],
    ["css", "frontend", ["css3"]],
  
    // Frontend
    ["react", "frontend", ["react.js", "reactjs", "react js"]],
    ["redux", "frontend", []],
    ["next.js", "frontend", ["nextjs"]],
    ["angular", "frontend", ["angularjs"]],
    ["vue", "frontend", ["vue.js", "vuejs"]],
    ["tailwind css", "frontend", ["tailwind", "tailwindcss"]],
    ["bootstrap", "frontend", []],
    ["wordpress", "frontend", []],
  
    // Backend
    ["node.js", "backend", ["nodejs", "node js", "node"]],
    ["express", "backend", ["express.js", "expressjs", "express js"]],
    ["django", "backend", []],
    ["flask", "backend", []],
    ["fastapi", "backend", []],
    ["spring boot", "backend", ["springboot"]],
    ["laravel", "backend", []],
    [".net", "backend", ["dotnet", ".net core", "asp.net"]],
    ["rest api", "backend", ["rest apis", "restful api", "restful apis", "restful"]],
    ["apis", "backend", ["api", "api integration"]],
    ["graphql", "backend", []],
  
    // Databases
    ["mongodb", "database", ["mongo db", "mongo"]],
    ["mysql", "database", []],
    ["postgresql", "database", ["postgres", "postgre sql"]],
    ["sqlite", "database", []],
    ["redis", "database", []],
    ["firebase", "database", []],
  
    // Data and AI
    ["machine learning", "data", ["ml"]],
    ["deep learning", "data", []],
    ["pandas", "data", []],
    ["numpy", "data", []],
    ["scikit-learn", "data", ["sklearn", "scikit learn"]],
    ["tensorflow", "data", []],
    ["pytorch", "data", []],
    ["nlp", "data", ["natural language processing"]],
    ["computer vision", "data", ["opencv"]],
    ["llm", "data", ["llms", "large language model", "large language models", "generative ai", "gen ai"]],
    ["prompt engineering", "data", []],
    ["data analysis", "data", ["data analytics"]],
    ["statistics", "data", ["statistical analysis"]],
    ["power bi", "data", ["powerbi"]],
    ["tableau", "data", []],
    ["excel", "data", ["ms excel", "microsoft excel", "advanced excel"]],
  
    // Cloud and DevOps
    ["aws", "devops", ["amazon web services"]],
    ["azure", "devops", []],
    ["gcp", "devops", ["google cloud"]],
    ["docker", "devops", []],
    ["kubernetes", "devops", ["k8s"]],
    ["linux", "devops", []],
    ["git", "devops", ["github", "gitlab"]],
    ["ci/cd", "devops", ["cicd", "ci cd", "continuous integration", "jenkins"]],
  
    // Mobile
    ["android", "mobile", []],
    ["flutter", "mobile", []],
    ["react native", "mobile", []],
  
    // Design
    ["figma", "design", []],
    ["ui design", "design", ["ui/ux", "ui ux", "user interface design"]],
    ["ux research", "design", ["user research", "usability testing"]],
    ["prototyping", "design", ["wireframing", "wireframes"]],
  
    // Testing
    ["manual testing", "testing", []],
    ["selenium", "testing", []],
    ["jira", "testing", []],
    ["unit testing", "testing", ["jest", "junit"]],
  
    // Security and networking
    ["network security", "security", []],
    ["ethical hacking", "security", ["penetration testing", "pentesting", "vulnerability assessment", "kali linux"]],
    ["siem", "security", ["splunk"]],
    ["incident response", "security", []],
    ["networking", "security", ["computer networks", "tcp/ip"]],
    ["troubleshooting", "security", []],
  
    // CS fundamentals
    ["data structures", "fundamentals", ["dsa", "data structures and algorithms"]],
    ["oop", "fundamentals", ["object oriented programming", "object-oriented programming"]],
    ["operating systems", "fundamentals", []],
  
    // Tools
    ["postman", "tools", []],
  
    // Soft skills
    ["communication", "soft", ["communication skills"]],
    ["problem solving", "soft", ["problem-solving"]],
    ["teamwork", "soft", ["team player", "collaboration"]],
    ["leadership", "soft", []],
    ["attention to detail", "soft", ["detail-oriented", "detail oriented"]],
    ["english", "soft", []],
  ];
  
  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  
  // Extra rules for words that are also common English: "I excel in teamwork" is not the Excel skill
  const NOT_FOLLOWED_BY = { excel: "(?!\\s+(?:in|at|as)\\b)" };
  
  // One precompiled regex per skill. The look-around rules stop "java" matching inside
  // "javascript", "sql" inside "mysql", and "git" inside "github" or "digit".
  const MATCHERS = SKILL_DEFS.map(([name, category, aliases]) => {
    const terms = [name, ...aliases].sort((a, b) => b.length - a.length).map(escapeRegex);
    const extra = NOT_FOLLOWED_BY[name] || "";
    return {
      name,
      category,
      regex: new RegExp(`(?<![a-z0-9+#.])(?:${terms.join("|")})(?![a-z0-9+#])${extra}`, "i"),
    };
  });
  
  const SKILL_NAMES = SKILL_DEFS.map((d) => d[0]);
  
  // Returns [{ name, category }] for every known skill found in the text
  const extractSkills = (text) => {
    const source = String(text || "");
    return MATCHERS.filter((m) => m.regex.test(source)).map((m) => ({ name: m.name, category: m.category }));
  };
  
  module.exports = { extractSkills, SKILL_NAMES };