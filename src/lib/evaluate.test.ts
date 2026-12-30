import { evaluateResume } from "./evaluate";
import { inferJobDescription } from "./infer-jd";
import { PRESETS } from "./presets";
import { reportToMarkdown } from "./export-report";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const weakResume = `Alex Doe
alex@example.com

Experience
- Responsible for various tasks
- Worked on the website
- Helped with meetings

Education
Some college

Skills
Office`;

const strongJd = `Frontend Engineer
Requirements
- React
- TypeScript
- Accessibility
- Testing
- 3+ years`;

for (const preset of PRESETS) {
  const report = evaluateResume(preset.resume, preset.jobDescription, `preset-${preset.id}`);
  assert(report.overallScore >= 0 && report.overallScore <= 100, `${preset.id} overall range`);
  assert(report.dimensions.length === 5, `${preset.id} five dimensions`);
  for (const dim of report.dimensions) {
    assert(dim.score >= 0 && dim.score <= 20, `${preset.id} ${dim.id} range`);
  }
  assert(report.summary.includes("/100"), `${preset.id} summary`);
  const md = reportToMarkdown(report);
  assert(md.includes("RoleFit evaluation"), `${preset.id} markdown`);
  console.log(
    `${preset.label}: ${report.overallScore}/100 (${report.verdictLabel}) · rewrites ${report.bulletRewrites.length}`,
  );
}

const weak = evaluateResume(weakResume, strongJd, "weak");
const product = evaluateResume(PRESETS[0].resume, PRESETS[0].jobDescription, "product");
assert(product.overallScore > weak.overallScore, "matched resume should beat a weak unrelated resume");
assert(
  weak.bulletRewrites.every((r) => !/\b\d{2,}%\b/.test(r.after) || r.before.includes("%")),
  "rewrites must not invent percentages",
);
assert(
  weak.bulletRewrites.some((r) => r.after.includes("[add your metric]")),
  "rewrites should use metric placeholders",
);
assert(
  product.bulletRewrites.every((r) => !/Owned maintaining|Shipped onboarding/i.test(r.after)),
  "rewrites should not produce broken or overclaimed openers",
);
assert(
  evaluateResume(PRESETS[2].resume, PRESETS[2].jobDescription, "frontend-rewrite")
    .bulletRewrites.every((r) => !/Supported implement/i.test(r.after)),
  "helped-implement bullets should rewrite to Implemented",
);

const ai = evaluateResume(PRESETS[1].resume, PRESETS[1].jobDescription, "ai");
assert(
  ai.skills.some((s) => s.term === "Rubric design" && s.kind === "exact"),
  "AI preset should exact-match rubric design",
);
assert(
  ai.skills.some((s) => s.kind === "missing"),
  "AI preset should surface preferred gaps",
);

for (const preset of PRESETS) {
  const inferred = inferJobDescription(preset.resume);
  assert(inferred.jobDescription.includes("Role Overview"), `${preset.id} inferred overview`);
  assert(inferred.jobDescription.includes("Key Responsibilities"), `${preset.id} inferred responsibilities`);
  assert(inferred.jobDescription.includes("Required Qualifications"), `${preset.id} inferred required`);
  assert(inferred.jobDescription.includes("Preferred Qualifications"), `${preset.id} inferred preferred`);
  const inferredReport = evaluateResume(preset.resume, inferred.jobDescription, `inferred-${preset.id}`);
  assert(inferredReport.overallScore < 100, `${preset.id} inferred JD should not yield a perfect score`);
  assert(
    inferredReport.skills.some((skill) => skill.kind === "missing") ||
      inferredReport.bulletRewrites.length > 0,
    `${preset.id} inferred JD should leave honest gaps or rewrite targets`,
  );
  console.log(
    `Inferred ${preset.label}: ${inferred.title} · ${inferredReport.overallScore}/100 · missing ${inferredReport.skills.filter((s) => s.kind === "missing").length}`,
  );
}

const productFamily = inferJobDescription(PRESETS[0].resume);
assert(productFamily.domain === "product", "product resume should infer a product role");
const aiFamily = inferJobDescription(PRESETS[1].resume);
assert(aiFamily.domain === "ai-evaluation", "eval resume should infer an evaluation role");
const frontendFamily = inferJobDescription(PRESETS[2].resume);
assert(frontendFamily.domain === "frontend", "frontend resume should infer a frontend role");

console.log("evaluate.test.ts: all assertions passed");
