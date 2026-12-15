// Non-technical patterns (soft skills, behavioral traits, achievements, metrics, sentences)
const NON_TECHNICAL_PATTERNS = [
  // Soft skills & interpersonal
  /\b(communication|verbal|written|listening)\b/i,
  /\b(collaboration|teamwork|team player|team work)\b/i,
  /\b(quick learner|fast learner|eager to learn|adaptab\w*|learning agility)\b/i,
  /\b(public speaking|presentation|storytelling)\b/i,
  /\b(problem solving|problem solver|critical thinking|analytical thinking|creative thinking)\b/i,
  /\b(time management|organization skills?|multitask\w*|punctual\w*|work ethic)\b/i,
  /\b(leadership|people management|decision making|negotiat\w*|conflict resolution)\b/i,
  /\b(detail[- ]oriented|self[- ]motivated|hardworking|hard[- ]working)\b/i,
  /\b(interpersonal|emotional intelligence|empathy|creativity)\b/i,

  // Resume achievements, metrics, coding platforms, claims & sentences
  /\d+\+?\s*(problems?|questions?|leetcode|gfg|geeksforgeeks|contest|stars?|rating)/i,
  /\b(leetcode|geeksforgeeks|gfg|codeforces|codechef|hackerrank)\b/i,
  /^(solved|participated|achieved|scored|ranked|secured|experienced in|proficient in|knowledge of|familiar with|certified in)\b/i,

  // Common hobbies / non-tech
  /\b(cricket|football|chess|gaming|music|photography|traveling|travelling|reading|dancing)\b/i,
];

// Curated list of known technical terms, programming languages, databases, tools, & core CS topics
const KNOWN_TECHNICAL_SET = new Set([
  // Languages
  "c", "c++", "c#", "python", "javascript", "typescript", "java", "go", "golang",
  "rust", "ruby", "php", "swift", "kotlin", "dart", "r", "scala", "perl", "lua",
  "html", "html5", "css", "css3", "sql", "bash", "shell", "powershell", "solidity",

  // Core CS subjects & concepts
  "dbms", "rdbms", "os", "operating systems", "operating system",
  "computer networks", "networking", "computer architecture", "coa",
  "software engineering", "data structures", "algorithms", "dsa",
  "oop", "oops", "object oriented programming", "system design",
  "distributed systems", "compiler design", "cryptography", "theory of computation",

  // Frameworks & Web / Mobile
  "react", "react.js", "reactjs", "react native", "next.js", "nextjs",
  "vue", "vue.js", "angular", "svelte", "node.js", "nodejs", "express",
  "express.js", "nestjs", "django", "flask", "fastapi", "spring",
  "spring boot", "asp.net", ".net", "laravel", "ruby on rails", "rails",
  "flutter", "tailwind", "tailwind css", "bootstrap", "redux", "graphql",
  "rest api", "rest apis", "restful api", "restful apis", "websockets",

  // Databases, Cloud, DevOps & Tools
  "mysql", "postgresql", "postgres", "mongodb", "redis", "sqlite", "oracle",
  "cassandra", "dynamodb", "mariadb", "firebase", "supabase", "git", "github",
  "gitlab", "docker", "kubernetes", "k8s", "aws", "azure", "gcp", "linux", "unix",
  "postman", "kafka", "rabbitmq", "nginx", "ci/cd", "devops", "cloud computing",

  // AI / ML / Data
  "machine learning", "deep learning", "artificial intelligence", "ai", "ml",
  "nlp", "computer vision", "data science", "data analytics", "pandas", "numpy",
  "tensorflow", "pytorch", "scikit-learn", "keras", "opencv",
]);

export function isTechnicalSkill(skill) {
  if (!skill || typeof skill !== "string") return false;
  const trimmed = skill.trim();
  const lower = trimmed.toLowerCase();

  // Too long or too many words to be a technical skill/language
  if (trimmed.length < 2 || trimmed.length > 35) return false;
  const wordCount = trimmed.split(/\s+/).length;
  if (wordCount > 4) return false;

  // Exact match with known technical skills/languages
  if (KNOWN_TECHNICAL_SET.has(lower)) return true;

  // Reject non-technical / soft-skills / metrics
  for (const pattern of NON_TECHNICAL_PATTERNS) {
    if (pattern.test(trimmed)) {
      return false;
    }
  }

  return true;
}

export function normalizeSkills(rawSkills, rawTechnologies) {
  const allItems = [
    ...(Array.isArray(rawSkills) ? rawSkills : rawSkills ? [rawSkills] : []),
    ...(Array.isArray(rawTechnologies) ? rawTechnologies : rawTechnologies ? [rawTechnologies] : []),
  ];

  const list = allItems.flatMap((s) => {
    if (typeof s === "string") {
      return s.split(/[,;]+/).map((item) => item.trim());
    }
    if (Array.isArray(s?.technologies)) {
      return s.technologies.flatMap((t) =>
        typeof t === "string" ? t.split(/[,;]+/).map((item) => item.trim()) : []
      );
    }
    return s?.name ? [String(s.name).trim()] : [];
  });

  const unique = [...new Set(list)].filter(Boolean);
  return unique.filter(isTechnicalSkill);
}
