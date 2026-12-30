export type SkillDef = {
  id: string;
  label: string;
  aliases: string[];
  related?: string[];
};

export const SKILLS: SkillDef[] = [
  { id: "javascript", label: "JavaScript", aliases: ["javascript", "es6", "ecmascript"], related: ["typescript"] },
  { id: "typescript", label: "TypeScript", aliases: ["typescript"], related: ["javascript"] },
  { id: "python", label: "Python", aliases: ["python", "python3"] },
  { id: "sql", label: "SQL", aliases: ["sql", "mysql", "sqlite"], related: ["postgresql"] },
  { id: "postgresql", label: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"], related: ["sql"] },
  { id: "go", label: "Go", aliases: ["golang", "go lang"] },
  { id: "rust", label: "Rust", aliases: ["rust"] },
  { id: "java", label: "Java", aliases: ["java"] },
  { id: "csharp", label: "C#", aliases: ["c#", "csharp", ".net", "dotnet"] },
  { id: "ruby", label: "Ruby", aliases: ["ruby", "rails", "ruby on rails"] },
  { id: "php", label: "PHP", aliases: ["php"] },
  { id: "swift", label: "Swift", aliases: ["swift", "swiftui"] },
  { id: "kotlin", label: "Kotlin", aliases: ["kotlin"] },
  { id: "react", label: "React", aliases: ["react", "react.js", "reactjs"], related: ["nextjs", "react native"] },
  { id: "nextjs", label: "Next.js", aliases: ["next.js", "nextjs", "next js"], related: ["react"] },
  { id: "vue", label: "Vue", aliases: ["vue", "vue.js", "vuejs", "nuxt"] },
  { id: "angular", label: "Angular", aliases: ["angular"] },
  { id: "reactnative", label: "React Native", aliases: ["react native", "react-native"], related: ["react"] },
  { id: "nodejs", label: "Node.js", aliases: ["node.js", "nodejs", "node js", "node"], related: ["javascript"] },
  { id: "express", label: "Express", aliases: ["express", "express.js"] },
  { id: "graphql", label: "GraphQL", aliases: ["graphql", "apollo"] },
  { id: "rest", label: "REST APIs", aliases: ["rest", "rest api", "restful", "rest apis"] },
  { id: "html", label: "HTML", aliases: ["html", "html5"] },
  { id: "css", label: "CSS", aliases: ["css", "css3", "scss", "sass"], related: ["tailwind"] },
  { id: "tailwind", label: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"], related: ["css"] },
  { id: "accessibility", label: "Accessibility", aliases: ["accessibility", "a11y", "wcag", "aria"] },
  { id: "testing", label: "Testing", aliases: ["unit testing", "automated testing", "unit tests", "integration tests", "jest", "vitest", "playwright", "cypress", "pytest"] },
  { id: "playwright", label: "Playwright", aliases: ["playwright"], related: ["testing"] },
  { id: "jest", label: "Jest", aliases: ["jest"], related: ["testing"] },
  { id: "cicd", label: "CI/CD", aliases: ["ci/cd", "cicd", "continuous integration", "github actions", "gitlab ci"] },
  { id: "docker", label: "Docker", aliases: ["docker", "containers"] },
  { id: "kubernetes", label: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { id: "aws", label: "AWS", aliases: ["aws", "amazon web services", "s3", "lambda", "ec2"] },
  { id: "gcp", label: "GCP", aliases: ["gcp", "google cloud"] },
  { id: "azure", label: "Azure", aliases: ["azure"] },
  { id: "git", label: "Git", aliases: ["git", "github", "gitlab"] },
  { id: "redis", label: "Redis", aliases: ["redis"] },
  { id: "mongodb", label: "MongoDB", aliases: ["mongodb", "mongo"] },
  { id: "prisma", label: "Prisma", aliases: ["prisma"] },
  { id: "figma", label: "Figma", aliases: ["figma"] },
  { id: "product", label: "Product sense", aliases: ["product sense", "product thinking", "product engineer", "product engineering"] },
  { id: "abtesting", label: "A/B testing", aliases: ["a/b testing", "ab testing", "a/b tests", "experimentation"] },
  { id: "featureflags", label: "Feature flags", aliases: ["feature flags", "feature flag", "feature toggles"] },
  { id: "observability", label: "Observability", aliases: ["observability", "monitoring", "datadog", "sentry", "opentelemetry"] },
  { id: "performance", label: "Performance", aliases: ["performance", "web vitals", "core web vitals", "lighthouse"] },
  { id: "systemdesign", label: "System design", aliases: ["system design", "distributed systems", "architecture"] },
  { id: "llm", label: "LLMs", aliases: ["llm", "llms", "large language model", "large language models", "gpt", "claude"] },
  { id: "evaluation", label: "LLM evaluation", aliases: ["llm evaluation", "model evaluation", "ai evaluation", "eval", "evals", "evaluation"] },
  { id: "rubric", label: "Rubric design", aliases: ["rubric", "rubrics", "rubric design", "scoring rubric"] },
  { id: "factuality", label: "Factuality", aliases: ["factuality", "hallucination", "hallucinations", "groundedness"] },
  { id: "prompting", label: "Prompting", aliases: ["prompt", "prompts", "prompt engineering", "prompting"] },
  { id: "rag", label: "RAG", aliases: ["rag", "retrieval augmented", "retrieval-augmented"] },
  { id: "redteam", label: "Red teaming", aliases: ["red team", "red teaming", "red-teaming", "adversarial"] },
  { id: "iaa", label: "Inter-annotator agreement", aliases: ["inter-annotator", "interannotator", "cohen's kappa", "krippendorff", "iaa"] },
  { id: "annotation", label: "Data annotation", aliases: ["annotation", "annotator", "labeling", "labelling"] },
  { id: "nlp", label: "NLP", aliases: ["nlp", "natural language"] },
  { id: "pytorch", label: "PyTorch", aliases: ["pytorch"] },
  { id: "pandas", label: "Pandas", aliases: ["pandas"] },
  { id: "communication", label: "Written communication", aliases: ["written communication", "technical writing", "written feedback"] },
  { id: "agile", label: "Agile", aliases: ["agile", "scrum", "kanban"] },
  { id: "leadership", label: "Leadership", aliases: ["leadership", "mentoring", "tech lead", "team lead"] },
  { id: "ios", label: "iOS", aliases: ["ios", "iphone"] },
  { id: "android", label: "Android", aliases: ["android"] },
  { id: "supabase", label: "Supabase", aliases: ["supabase"] },
  { id: "firebase", label: "Firebase", aliases: ["firebase"] },
  { id: "webpack", label: "Webpack", aliases: ["webpack", "vite", "bundler"] },
  { id: "storybook", label: "Storybook", aliases: ["storybook"] },
  { id: "designsystems", label: "Design systems", aliases: ["design system", "design systems", "component library"] },
];

const SHORT_ALIASES = new Set(["js", "ts", "go", "r", "c", "ai", "eval", "evals", "sql"]);

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function termInText(text: string, term: string): boolean {
  const hay = text.toLowerCase();
  const needle = term.toLowerCase().trim();
  if (!needle) return false;
  if (needle.includes(" ") || /[+#/]/.test(needle)) {
    return hay.includes(needle);
  }
  if (needle.includes(".")) {
    return hay.includes(needle);
  }
  const boundary = SHORT_ALIASES.has(needle) || needle.length <= 3
    ? `[^a-z0-9.]`
    : `[^a-z0-9]`;
  const re = new RegExp(`(?:^|${boundary})${escapeRegExp(needle)}(?:$|${boundary})`, "i");
  return re.test(hay);
}

export function skillPresent(text: string, skill: SkillDef): boolean {
  return skill.aliases.some((alias) => termInText(text, alias));
}

export function findSkills(text: string): SkillDef[] {
  return SKILLS.filter((skill) => skillPresent(text, skill));
}

export function relatedHit(resume: string, skill: SkillDef): SkillDef | null {
  if (!skill.related?.length) return null;
  for (const rel of skill.related) {
    const found = SKILLS.find(
      (s) => s.id === rel || s.label.toLowerCase() === rel.toLowerCase() || s.aliases.includes(rel.toLowerCase()),
    );
    if (found && skillPresent(resume, found)) return found;
    if (termInText(resume, rel)) {
      return { id: rel, label: rel, aliases: [rel] };
    }
  }
  return null;
}

const PREFERRED_HEADING =
  /(?:^|\n)\s*(?:nice to have|nice-to-have|preferred(?: qualifications)?|bonus(?: points)?|pluses)\b/i;

export function splitJdSections(jd: string): { requiredText: string; preferredText: string } {
  const match = PREFERRED_HEADING.exec(jd);
  if (!match || match.index === undefined) {
    return { requiredText: jd, preferredText: "" };
  }
  return {
    requiredText: jd.slice(0, match.index),
    preferredText: jd.slice(match.index),
  };
}

export function classifyRequirement(jd: string, skill: SkillDef): boolean {
  const { requiredText, preferredText } = splitJdSections(jd);
  if (skillPresent(requiredText, skill)) return true;
  if (preferredText && skillPresent(preferredText, skill)) return false;
  return true;
}

export function extractJdSkills(jd: string): Array<SkillDef & { required: boolean }> {
  return findSkills(jd).map((skill) => ({
    ...skill,
    required: classifyRequirement(jd, skill),
  }));
}
