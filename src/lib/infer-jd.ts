import { findSkills, skillPresent, type SkillDef } from "./skills";
import {
  extractHours,
  extractYears,
  guessResumeTitle,
  unique,
} from "./text";

export type RoleFamily =
  | "ai-evaluation"
  | "frontend"
  | "backend"
  | "fullstack"
  | "product"
  | "mobile"
  | "data"
  | "general";

export type SeniorityLevel = "junior" | "mid" | "senior" | "staff";

export type InferredJob = {
  jobDescription: string;
  title: string;
  seniority: SeniorityLevel;
  targetSeniority: SeniorityLevel;
  domain: RoleFamily;
  coreSkills: string[];
  adjacentSkills: string[];
  years: number | null;
};

type FamilyProfile = {
  family: RoleFamily;
  title: string;
  domainLine: string;
  requiredAdjacent: string[];
  preferredAdjacent: string[];
  responsibilities: string[];
};

const FAMILIES: FamilyProfile[] = [
  {
    family: "ai-evaluation",
    title: "AI Evaluation Specialist",
    domainLine: "design and run rigorous LLM assessments for a research or product team",
    requiredAdjacent: ["LLM evaluation", "Rubric design", "Factuality", "Written communication"],
    preferredAdjacent: ["Python", "SQL", "Inter-annotator agreement", "RAG", "Red teaming"],
    responsibilities: [
      "Design scoring rubrics and calibration notes that other raters can apply consistently.",
      "Evaluate model outputs for reasoning, factuality, instruction following, and safety.",
      "Write precise disagreement reports that separate rubric gaps from model failures.",
      "Partner with researchers to turn eval findings into the next data or prompt change.",
    ],
  },
  {
    family: "frontend",
    title: "Frontend Engineer",
    domainLine: "own interface quality for a production web product",
    requiredAdjacent: ["React", "TypeScript", "CSS", "Accessibility", "Testing", "Performance"],
    preferredAdjacent: ["Next.js", "Design systems", "Storybook", "Playwright"],
    responsibilities: [
      "Build accessible, responsive interfaces in the team's React and TypeScript stack.",
      "Raise UI quality through code review, component reuse, and production bug follow-through.",
      "Measure and improve Core Web Vitals on the surfaces you own.",
      "Collaborate with design and backend engineers from spec through release.",
    ],
  },
  {
    family: "backend",
    title: "Backend Engineer",
    domainLine: "own APIs, data stores, and reliability for a production service",
    requiredAdjacent: ["REST APIs", "SQL", "Testing", "CI/CD"],
    preferredAdjacent: ["PostgreSQL", "Docker", "Observability", "System design", "AWS"],
    responsibilities: [
      "Design and ship APIs that stay correct under real traffic and failure modes.",
      "Own data modeling, migrations, and query performance for the services you touch.",
      "Add tests, CI, and observability so regressions are caught before users feel them.",
      "Write clear technical notes for the next engineer who inherits the service.",
    ],
  },
  {
    family: "product",
    title: "Product Engineer",
    domainLine: "own ambiguous product problems and ship them end to end",
    requiredAdjacent: ["TypeScript", "React", "Node.js", "Product sense", "REST APIs"],
    preferredAdjacent: ["Next.js", "PostgreSQL", "A/B testing", "Feature flags", "Observability", "GraphQL"],
    responsibilities: [
      "Take a customer problem from sketch to production and stay with the outcome.",
      "Make product tradeoffs with design, support, and founders, then ship the smallest honest version.",
      "Instrument launches so the team can see activation, conversion, or reliability move.",
      "Leave the codebase easier to change than you found it.",
    ],
  },
  {
    family: "fullstack",
    title: "Full-Stack Engineer",
    domainLine: "ship features across the web client and the services behind it",
    requiredAdjacent: ["TypeScript", "React", "Node.js", "SQL", "REST APIs"],
    preferredAdjacent: ["Next.js", "PostgreSQL", "Testing", "CI/CD", "Docker"],
    responsibilities: [
      "Implement product features across UI, API, and data layers.",
      "Keep releases boring: tests, review, and a rollback path.",
      "Debug production issues across the stack and close the loop with users.",
      "Document the contracts other engineers rely on.",
    ],
  },
  {
    family: "mobile",
    title: "Mobile Engineer",
    domainLine: "ship reliable iOS or Android product surfaces",
    requiredAdjacent: ["Git", "REST APIs", "Testing"],
    preferredAdjacent: ["iOS", "Android", "React Native", "CI/CD", "Performance"],
    responsibilities: [
      "Build and release mobile features that hold up on real devices and networks.",
      "Own crash, performance, and accessibility quality for the screens you ship.",
      "Work with design and backend partners on API contracts and edge cases.",
      "Improve the release process so the team can ship without heroics.",
    ],
  },
  {
    family: "data",
    title: "Data Analyst",
    domainLine: "turn product and operational data into decisions",
    requiredAdjacent: ["SQL", "Written communication"],
    preferredAdjacent: ["Python", "Pandas", "A/B testing", "Observability"],
    responsibilities: [
      "Define the metric, pull the data, and write the finding a partner can act on.",
      "Build repeatable queries and dashboards instead of one-off spreadsheets.",
      "Pressure-test experiment results before the team treats them as truth.",
      "Explain uncertainty and caveats in plain language.",
    ],
  },
  {
    family: "general",
    title: "Software Engineer",
    domainLine: "ship and maintain production software with a small product team",
    requiredAdjacent: ["Git", "Testing", "REST APIs"],
    preferredAdjacent: ["TypeScript", "SQL", "CI/CD", "System design"],
    responsibilities: [
      "Own a slice of the product from implementation through production follow-up.",
      "Write code other engineers can review, test, and extend.",
      "Communicate status, risks, and tradeoffs without waiting to be asked.",
      "Improve the reliability of the systems you touch.",
    ],
  },
];

function familyById(id: RoleFamily): FamilyProfile {
  return FAMILIES.find((item) => item.family === id) ?? FAMILIES[FAMILIES.length - 1];
}

export function detectRoleFamily(resume: string): RoleFamily {
  const title = (guessResumeTitle(resume) ?? "").toLowerCase();
  const lower = resume.toLowerCase();

  if (
    /\b(ai evaluation|llm evaluation|evaluation specialist|rubric)\b/.test(title) ||
    (/\b(llm|rubric|factuality|annotat)/.test(lower) && /\bevaluat/.test(lower))
  ) {
    return "ai-evaluation";
  }
  if (/\b(frontend|front-end|front end|ui engineer)\b/.test(title)) return "frontend";
  if (/\b(backend|back-end|back end)\b/.test(title)) return "backend";
  if (/\b(full[- ]stack)\b/.test(title)) return "fullstack";
  if (/\b(product engineer|product engineering)\b/.test(title)) return "product";
  if (/\b(ios|android|mobile)\b/.test(title)) return "mobile";
  if (/\b(data analyst|data scientist|analytics)\b/.test(title)) return "data";

  const skills = findSkills(resume).map((skill) => skill.id);
  const has = (id: string) => skills.includes(id);
  if (has("evaluation") || has("rubric") || has("factuality")) return "ai-evaluation";
  if ((has("react") || has("css") || has("nextjs")) && !(has("nodejs") || has("postgresql") || has("python"))) {
    return "frontend";
  }
  if ((has("nodejs") || has("python") || has("go") || has("java")) && !(has("react") || has("css"))) {
    return "backend";
  }
  if (has("react") && (has("nodejs") || has("postgresql") || has("python"))) return "product";
  if (has("ios") || has("android") || has("reactnative") || has("swift") || has("kotlin")) return "mobile";
  if (has("sql") && (has("pandas") || has("python")) && !has("react")) return "data";
  if (has("react") || has("nodejs")) return "fullstack";
  return "general";
}

export function detectSeniority(resume: string): { level: SeniorityLevel; years: number | null } {
  const title = (guessResumeTitle(resume) ?? resume.slice(0, 200)).toLowerCase();
  const years = extractYears(resume);
  const hours = extractHours(resume);

  if (/\b(staff|principal|distinguished)\b/.test(title)) return { level: "staff", years };
  if (/\b(senior|lead|manager|head of)\b/.test(title)) return { level: "senior", years };
  if (/\b(junior|intern|entry)\b/.test(title)) return { level: "junior", years };
  if (years !== null && years >= 8) return { level: "staff", years };
  if (years !== null && years >= 5) return { level: "senior", years };
  if (years !== null && years <= 2) return { level: "junior", years };
  if (hours !== null && hours >= 800) return { level: "mid", years };
  return { level: "mid", years };
}

function nextSeniority(level: SeniorityLevel): SeniorityLevel {
  if (level === "junior") return "mid";
  if (level === "mid") return "senior";
  return level;
}

function seniorityLabel(level: SeniorityLevel): string {
  if (level === "junior") return "Junior";
  if (level === "mid") return "";
  if (level === "senior") return "Senior";
  return "Staff";
}

function yearsAsk(level: SeniorityLevel, years: number | null): number {
  if (level === "junior") return 1;
  if (level === "mid") return Math.max(3, years ?? 3);
  if (level === "senior") return Math.max(5, years ?? 5);
  return Math.max(8, years ?? 8);
}

function skillLabels(skills: SkillDef[], limit: number): string[] {
  return unique(skills.map((skill) => skill.label)).slice(0, limit);
}

function phraseRequirement(skill: string): string {
  if (/sense|communication|leadership|annotation/i.test(skill)) {
    return `${skill}, shown in real work.`;
  }
  return `Hands-on experience with ${skill}.`;
}

function rankResumeSkills(resume: string, profile: FamilyProfile): string[] {
  const found = findSkills(resume);
  const preferredOrder = [...profile.requiredAdjacent, ...profile.preferredAdjacent];
  const ranked = [...found].sort((a, b) => {
    const ai = preferredOrder.findIndex((label) => label.toLowerCase() === a.label.toLowerCase());
    const bi = preferredOrder.findIndex((label) => label.toLowerCase() === b.label.toLowerCase());
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  return skillLabels(ranked, 8);
}

function presentLabels(resume: string, labels: string[]): string[] {
  return labels.filter((label) => {
    const skill = findSkills(label)[0];
    return skill ? skillPresent(resume, skill) : resume.toLowerCase().includes(label.toLowerCase());
  });
}

export function inferJobDescription(resumeRaw: string): InferredJob {
  const resume = resumeRaw.trim();
  const domain = detectRoleFamily(resume);
  const profile = familyById(domain);
  const detected = detectSeniority(resume);
  const targetSeniority = nextSeniority(detected.level);
  const prefix = seniorityLabel(targetSeniority);
  const title = prefix ? `${prefix} ${profile.title}` : profile.title;
  const coreSkills = rankResumeSkills(resume, profile);
  const requiredFromResume = coreSkills.slice(0, 5);
  const requiredAdjacent = profile.requiredAdjacent.filter(
    (label) => !requiredFromResume.some((item) => item.toLowerCase() === label.toLowerCase()),
  );
  const preferredAdjacent = profile.preferredAdjacent.filter(
    (label) =>
      !requiredFromResume.some((item) => item.toLowerCase() === label.toLowerCase()) &&
      !requiredAdjacent.some((item) => item.toLowerCase() === label.toLowerCase()),
  );
  const adjacentSkills = unique([...requiredAdjacent, ...preferredAdjacent]);
  const years = yearsAsk(targetSeniority, detected.years);
  const owned = presentLabels(resume, coreSkills).slice(0, 4);

  const requiredLines = [
    `${years}+ years in a similar role, or equivalent specialist practice.`,
    ...requiredFromResume.map((skill) => phraseRequirement(skill)),
    ...requiredAdjacent.slice(0, 4).map((skill) => phraseRequirement(skill)),
    "A record of shipped work with measurable outcomes, not only assigned duties.",
    "Clear written communication with engineers and non-engineers.",
  ];

  const preferredLines = [
    ...preferredAdjacent.map((skill) => skill),
    targetSeniority === "staff" || targetSeniority === "senior"
      ? "Experience mentoring others or leading a workstream"
      : "Experience owning a feature or evaluation set without daily supervision",
  ];

  const overviewBits = [
    `${title}`,
    ``,
    `Role Overview`,
    `We are hiring a ${title} to ${profile.domainLine}.`,
    owned.length > 0
      ? `The strongest matching backgrounds already show ${owned.join(", ")}. This posting still asks for the next layer of scope, quality, and adjacent skills.`
      : `This posting is inferred from the resume's role signals and asks for a realistic next step, including skills the resume may not yet show.`,
    ``,
    `Key Responsibilities`,
    ...profile.responsibilities.map((line) => `- ${line}`),
    `- Report progress with concrete outcomes: volume, quality, latency, conversion, or time saved.`,
    ``,
    `Required Qualifications`,
    ...requiredLines.map((line) => `- ${line}`),
    ``,
    `Preferred Qualifications`,
    ...preferredLines.map((line) => `- ${line}`),
  ];

  return {
    jobDescription: overviewBits.join("\n"),
    title,
    seniority: detected.level,
    targetSeniority,
    domain,
    coreSkills,
    adjacentSkills,
    years: detected.years,
  };
}
