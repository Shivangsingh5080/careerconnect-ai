// Sample listings with fictional companies, used by scripts/seedJobs.js
// Row format:
// [title, company, location, type, workMode, skills, salaryMin, salaryMax, salaryPeriod, durationMonths, description, responsibilities, requirements, experience]
const rows = [
    ["MERN Stack Developer Intern", "NovaStack Technologies", "Lucknow", "internship", "hybrid",
      ["react", "node.js", "express", "mongodb", "javascript"], 8000, 15000, "month", 3,
      "Join our product team to build features for a SaaS analytics dashboard used by small businesses.",
      ["Build responsive React components", "Develop REST APIs with Node and Express", "Write basic tests and fix bugs"],
      ["Basics of React and Node.js", "Familiarity with MongoDB", "Git and GitHub"], "Fresher"],
  
    ["Frontend Developer Intern", "PixelCraft Studios", "Remote", "internship", "remote",
      ["html", "css", "javascript", "react", "tailwind css"], 6000, 12000, "month", 2,
      "Work with designers to turn Figma designs into fast, accessible web pages.",
      ["Convert designs into responsive pages", "Improve page performance", "Fix UI bugs reported by QA"],
      ["Strong HTML and CSS", "Basic JavaScript", "A portfolio or GitHub projects"], "Fresher"],
  
    ["Python Developer Intern", "DataBridge Labs", "Noida", "internship", "onsite",
      ["python", "flask", "sql", "git"], 10000, 15000, "month", 6,
      "Help build data pipelines and internal APIs for a data engineering team.",
      ["Write Python scripts for data cleaning", "Build small Flask APIs", "Write SQL queries for reports"],
      ["Good Python fundamentals", "Basic SQL", "Willingness to learn"], "Fresher"],
  
    ["Machine Learning Intern", "Cortex AI Systems", "Bengaluru", "internship", "hybrid",
      ["python", "machine learning", "pandas", "scikit-learn", "numpy"], 15000, 25000, "month", 6,
      "Work on classification and recommendation models alongside our applied ML team.",
      ["Prepare and clean datasets", "Train and evaluate ML models", "Document experiment results"],
      ["Python with pandas and NumPy", "Understanding of basic ML algorithms", "Strong math fundamentals"], "Fresher"],
  
    ["Data Analyst Intern", "InsightWorks Analytics", "Pune", "internship", "remote",
      ["sql", "excel", "python", "power bi", "data analysis"], 8000, 14000, "month", 3,
      "Turn raw business data into dashboards and insights for retail clients.",
      ["Write SQL queries", "Build Power BI dashboards", "Present findings to the team"],
      ["SQL and Excel", "Basic statistics", "Good communication"], "Fresher"],
  
    ["UI/UX Design Intern", "DesignNest", "Hyderabad", "internship", "hybrid",
      ["figma", "ui design", "ux research", "prototyping"], 7000, 12000, "month", 3,
      "Design mobile and web screens for startup clients and test them with real users.",
      ["Create wireframes and prototypes in Figma", "Run quick usability tests", "Maintain the design system"],
      ["Figma basics", "A design portfolio", "Eye for detail"], "Fresher"],
  
    ["Java Backend Developer Intern", "CloudNine Softwares", "Gurugram", "internship", "onsite",
      ["java", "spring boot", "mysql", "rest api"], 12000, 20000, "month", 6,
      "Build and maintain microservices for an enterprise billing platform.",
      ["Develop REST endpoints with Spring Boot", "Write unit tests", "Optimise MySQL queries"],
      ["Core Java and OOP", "Basic SQL", "Understanding of REST"], "Fresher"],
  
    ["Android Developer Intern", "AppForge Mobility", "Chennai", "internship", "onsite",
      ["kotlin", "android", "firebase", "git"], 10000, 18000, "month", 4,
      "Build features for a consumer fitness app with over 100k downloads.",
      ["Develop screens with Kotlin", "Integrate Firebase services", "Fix crashes and bugs"],
      ["Kotlin or Java basics", "A sample Android app", "Git"], "Fresher"],
  
    ["Cybersecurity Intern", "SecureNet Solutions", "Delhi", "internship", "onsite",
      ["network security", "linux", "ethical hacking", "python"], 8000, 15000, "month", 3,
      "Assist the security team with vulnerability assessments and reports for client networks.",
      ["Run vulnerability scans", "Write assessment reports", "Help harden Linux servers"],
      ["Networking basics", "Familiarity with Linux", "Interest in ethical hacking"], "Fresher"],
  
    ["DevOps Intern", "InfraPilot Cloud", "Remote", "internship", "remote",
      ["linux", "docker", "git", "aws", "ci/cd"], 10000, 18000, "month", 3,
      "Learn to automate builds and deployments on AWS with our platform team.",
      ["Containerise applications with Docker", "Maintain CI/CD pipelines", "Monitor deployments"],
      ["Linux command line", "Basics of Git and Docker", "Curiosity about cloud"], "Fresher"],
  
    ["Software Testing Intern", "QualityFirst Technologies", "Lucknow", "internship", "onsite",
      ["manual testing", "selenium", "sql", "jira"], 5000, 10000, "month", 3,
      "Test web applications, report bugs and learn test automation.",
      ["Write and run test cases", "Report bugs in Jira", "Automate simple flows with Selenium"],
      ["Understanding of the testing life cycle", "Basic SQL", "Attention to detail"], "Fresher"],
  
    ["Flutter Developer Intern", "AppForge Mobility", "Remote", "internship", "remote",
      ["flutter", "dart", "firebase", "git"], 8000, 15000, "month", 4,
      "Build cross-platform mobile features with Flutter for our logistics app.",
      ["Build Flutter screens", "Connect to REST APIs", "Write widget tests"],
      ["Dart basics", "One Flutter project", "Git"], "Fresher"],
  
    ["Generative AI Intern", "Cortex AI Systems", "Bengaluru", "internship", "remote",
      ["python", "llm", "prompt engineering", "apis"], 15000, 30000, "month", 3,
      "Prototype LLM-powered features such as document search and summarisation.",
      ["Build prototypes using LLM APIs", "Design and test prompts", "Evaluate output quality"],
      ["Strong Python", "Experience calling REST APIs", "Interest in generative AI"], "Fresher"],
  
    ["Full Stack Developer (Fresher)", "NovaStack Technologies", "Bengaluru", "full-time", "hybrid",
      ["react", "node.js", "mongodb", "typescript", "rest api"], 500000, 800000, "year", null,
      "Own features end to end, from database design to the user interface, in a small product team.",
      ["Build features across the MERN stack", "Review code with teammates", "Ship weekly releases"],
      ["B.Tech or equivalent", "Two or more full stack projects", "Good problem-solving skills"], "Fresher"],
  
    ["Junior Python Developer", "DataBridge Labs", "Noida", "full-time", "onsite",
      ["python", "django", "postgresql", "rest api", "git"], 400000, 650000, "year", null,
      "Develop and maintain backend services that power our analytics products.",
      ["Build Django APIs", "Write database migrations", "Fix production issues"],
      ["Python and Django basics", "SQL knowledge", "Internship or project experience"], "0-1 years"],
  
    ["Associate Software Engineer", "CloudNine Softwares", "Pune", "full-time", "hybrid",
      ["java", "spring boot", "sql", "data structures", "git"], 450000, 700000, "year", null,
      "Join a structured training programme and then work on enterprise Java projects.",
      ["Develop backend modules", "Participate in code reviews", "Learn on the job with a mentor"],
      ["Strong data structures", "Core Java", "Graduating in 2026 or 2027"], "Fresher"],
  
    ["Data Analyst", "InsightWorks Analytics", "Hyderabad", "full-time", "hybrid",
      ["sql", "python", "tableau", "excel", "statistics"], 400000, 700000, "year", null,
      "Analyse customer and sales data and present insights to business teams.",
      ["Build Tableau dashboards", "Write complex SQL queries", "Run ad hoc analysis"],
      ["SQL and Excel", "Statistics fundamentals", "Clear communication"], "0-1 years"],
  
    ["React Developer", "PixelCraft Studios", "Mumbai", "full-time", "onsite",
      ["react", "javascript", "redux", "html", "css"], 500000, 900000, "year", null,
      "Build high-quality user interfaces for e-commerce and media clients.",
      ["Develop reusable React components", "Manage state with Redux", "Work closely with designers"],
      ["Hands-on React experience", "Strong JavaScript", "Understanding of responsive design"], "1-2 years"],
  
    ["Cloud Support Engineer Trainee", "InfraPilot Cloud", "Chennai", "full-time", "onsite",
      ["aws", "linux", "networking", "troubleshooting"], 350000, 500000, "year", null,
      "Help customers solve cloud infrastructure problems with guidance from senior engineers.",
      ["Answer support tickets", "Troubleshoot Linux and networking issues", "Document solutions"],
      ["Basic AWS knowledge", "Linux fundamentals", "Good communication"], "Fresher"],
  
    ["Junior Cybersecurity Analyst", "SecureNet Solutions", "Gurugram", "full-time", "hybrid",
      ["siem", "network security", "linux", "incident response"], 500000, 800000, "year", null,
      "Monitor alerts, investigate incidents and help protect client environments.",
      ["Monitor SIEM alerts", "Investigate security incidents", "Write incident reports"],
      ["Networking and security basics", "Linux skills", "Security certification is a plus"], "0-1 years"],
  
    ["Part-time Web Developer", "BrightPath Education", "Lucknow", "part-time", "remote",
      ["html", "css", "javascript", "wordpress"], 10000, 20000, "month", null,
      "Maintain and improve our learning website for 10 to 15 hours a week.",
      ["Update website pages", "Fix layout bugs", "Add small features"],
      ["HTML, CSS and JavaScript", "Some WordPress experience", "Flexible hours"], "Fresher"],
  
    ["Part-time Data Annotator", "Cortex AI Systems", "Remote", "part-time", "remote",
      ["attention to detail", "excel", "english"], 8000, 15000, "month", null,
      "Label and review text and image data used to train machine learning models.",
      ["Label data using internal tools", "Review other annotators' work", "Report data issues"],
      ["Good English", "Attention to detail", "Basic Excel"], "Fresher"],
  ];
  
  const jobs = rows.map((r, i) => ({
    title: r[0],
    company: r[1],
    location: r[2],
    type: r[3],
    workMode: r[4],
    skills: r[5],
    salaryMin: r[6],
    salaryMax: r[7],
    salaryPeriod: r[8],
    durationMonths: r[9] || undefined,
    description: r[10],
    responsibilities: r[11],
    requirements: r[12],
    experience: r[13],
    openings: 1 + (i % 4),
    deadline: new Date(Date.now() + (20 + ((i * 7) % 40)) * 24 * 60 * 60 * 1000),
    isSeed: true,
  }));
  
  module.exports = jobs;