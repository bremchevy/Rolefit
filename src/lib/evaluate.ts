import {
  clamp,
  detectSections,
  extractBullets,
  extractHours,
  extractYears,
  guessJobTitle,
  guessResumeTitle,
  hasEmail,
  hashText,
  roundScore,
  tokenizeWords,
  unique,
  wordCount,
} from "./text";
import {
  extractJdSkills,
  relatedHit,
  skillPresent,
  type SkillDef,
} from "./skills";
import { suggestRewrites } from "./rewrites";
import type {
  AnalysisReport,
  DimensionResult,
  SkillMatch,
  Verdict,
} from "./types";

const ACTION_VERBS = [
  "shipped",
  "built",
  "designed",
  "led",
  "owned",
  "reduced",
  "increased",
  "improved",
  "launched",
  "implemented",
  "created",
  "wrote",
  "evaluated",
  "scored",
  "cut",
  "grew",
  "migrated",
  "automated",
  "delivered",
  "analyzed",
  "reviewed",
  "developed",
  "architected",
];

const VAGUE_PHRASES = [
  "responsible for",
  "helped with",
  "worked on",
  "involved in",
  "duties included",
  "various tasks",
  "team player",
  "hard working",
  "hard-working",
  "passionate about",
];

const FILLER = [
  "very",
  "really",
  "successfully",
  "various",
  "several",
  "basically",
  "actually",
  "just",
  "quite",
  "things",
  "stuff",
  "etc",
];

const OWNERSHIP = [
  "owned",
  "led",
  "drove",
  "architected",
  "founded",
  "headed",
  "managed",
  "directed",
  "accountable",
];

const SUPPORT = ["assisted", "helped", "supported", "shadowed", "observed"];

const METRIC_RE =
  /(\d+(\.\d+)?\s*%|\$\s*\d|\d+\s*(x|k|m|\+|hrs?|hours|users|customers|ms|days|weeks)|\b\d{2,}\b)/i;

function startsWithAction(bullet: string): boolean {
  const first = bullet.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") ?? "";
  return ACTION_VERBS.includes(first);
}

function hasVague(bullet: string): boolean {
  const lower = bullet.toLowerCase();
  return VAGUE_PHRASES.some((phrase) => lower.includes(phrase));
}

function verdictFor(score: number): { verdict: Verdict; label: string } {
  if (score >= 85) return { verdict: "strong", label: "Strong fit" };
  if (score >= 72) return { verdict: "promising", label: "Promising fit" };
  if (score >= 58) return { verdict: "partial", label: "Partial fit" };
  return { verdict: "weak", label: "Needs work" };
}

function matchSkills(resume: string, jd: string): SkillMatch[] {
  const jdSkills = extractJdSkills(jd);
  return jdSkills.map((skill) => {
    if (skillPresent(resume, skill)) {
      return {
        term: skill.label,
        kind: "exact" as const,
        required: skill.required,
        evidence: `Resume mentions ${skill.label} or a direct alias.`,
      };
    }
    const related = relatedHit(resume, skill);
    if (related) {
      return {
        term: skill.label,
        kind: "partial" as const,
        required: skill.required,
        related: related.label,
        evidence: `Resume shows related experience (${related.label}), not a direct ${skill.label} match.`,
      };
    }
    return {
      term: skill.label,
      kind: "missing" as const,
      required: skill.required,
      evidence: skill.required
        ? `${skill.label} appears as a must-have in the job description and is absent from the resume.`
        : `${skill.label} is listed as preferred and is absent from the resume.`,
    };
  });
}

function scoreSkills(matches: SkillMatch[]): DimensionResult {
  const required = matches.filter((m) => m.required);
  const preferred = matches.filter((m) => !m.required);
  const pool = required.length > 0 ? required : matches;

  const coverage = (items: SkillMatch[]) => {
    if (items.length === 0) return 0.55;
    const points = items.reduce((sum, item) => {
      if (item.kind === "exact") return sum + 1;
      if (item.kind === "partial") return sum + 0.5;
      return sum;
    }, 0);
    return points / items.length;
  };

  const requiredCoverage = coverage(pool);
  const preferredCoverage = preferred.length > 0 ? coverage(preferred) : requiredCoverage;
  const score = roundScore(20 * (0.78 * requiredCoverage + 0.22 * preferredCoverage));

  const exact = matches.filter((m) => m.kind === "exact").map((m) => m.term);
  const partial = matches.filter((m) => m.kind === "partial");
  const missingRequired = matches.filter((m) => m.kind === "missing" && m.required).map((m) => m.term);
  const missingPreferred = matches.filter((m) => m.kind === "missing" && !m.required).map((m) => m.term);

  const evidence = [
    matches.length === 0
      ? "The job description did not yield a clear technical skill list, so this dimension uses a conservative baseline."
      : `Checked ${matches.length} JD skills: ${exact.length} exact, ${partial.length} partial, ${matches.filter((m) => m.kind === "missing").length} missing.`,
    ...partial.map((m) => `${m.term}: partial via ${m.related}.`),
    ...missingRequired.map((term) => `Missing must-have: ${term}.`),
  ];

  const suggestions: string[] = [];
  if (missingRequired.length > 0) {
    suggestions.push(
      `Add truthful evidence for must-haves you actually have: ${missingRequired.slice(0, 5).join(", ")}.`,
    );
  }
  if (partial.length > 0) {
    suggestions.push(
      "Where a related skill is standing in for a required one, name the required tool explicitly if you have used it.",
    );
  }
  if (exact.length === 0 && matches.length > 0) {
    suggestions.push("Mirror the job description's concrete stack names in a Skills line and in experience bullets.");
  }

  return {
    id: "skills",
    name: "Required Skills & Technical Coverage",
    score,
    max: 20,
    summary:
      missingRequired.length === 0 && exact.length > 0
        ? "Core technical requirements are largely covered."
        : missingRequired.length > 0
          ? `${missingRequired.length} must-have skill${missingRequired.length === 1 ? "" : "s"} still missing.`
          : "Skill overlap is thin relative to the job description.",
    evidence,
    matched: exact,
    missing: [...missingRequired, ...missingPreferred],
    suggestions,
  };
}

function scoreImpact(resume: string, bullets: string[]): DimensionResult {
  const quantified = bullets.filter((b) => METRIC_RE.test(b));
  const action = bullets.filter(startsWithAction);
  const vague = bullets.filter(hasVague);
  const n = Math.max(bullets.length, 1);
  const quantifiedRatio = quantified.length / n;
  const actionRatio = action.length / n;
  const vagueRatio = vague.length / n;
  const proseMetrics = METRIC_RE.test(resume) ? 0.08 : 0;

  let raw = 20 * (0.5 * quantifiedRatio + 0.32 * actionRatio + 0.18 * (1 - vagueRatio) + proseMetrics);
  if (bullets.length < 3) raw -= 3;
  const score = roundScore(raw);

  const evidence = [
    `${quantified.length} of ${bullets.length} detected bullets include a number, percentage, or scale figure.`,
    `${action.length} bullets open with a concrete action verb.`,
    `${vague.length} bullets read as responsibility-only or vague.`,
  ];
  if (quantified[0]) evidence.push(`Example quantified line: “${quantified[0]}”`);
  if (vague[0]) evidence.push(`Example vague line: “${vague[0]}”`);

  const suggestions: string[] = [];
  if (quantifiedRatio < 0.4) {
    suggestions.push("Add one real metric to each major bullet: volume, latency, conversion, hours saved, or quality lift.");
  }
  if (vague.length > 0) {
    suggestions.push("Replace “responsible for” and “worked on” with the action you took and the result.");
  }
  suggestions.push("Never invent numbers. Use [add your metric] until you can defend the figure.");

  return {
    id: "impact",
    name: "Measurable Impact & Quantification",
    score,
    max: 20,
    summary:
      quantifiedRatio >= 0.5
        ? "A solid share of bullets already carry measurable outcomes."
        : "Too many bullets describe duties without a measurable result.",
    evidence,
    matched: quantified.slice(0, 6),
    missing: vague.slice(0, 6),
    suggestions,
  };
}

function scoreSeniority(resume: string, jd: string): DimensionResult {
  const jdYears = extractYears(jd);
  const resumeYears = extractYears(resume);
  const jdTitle = guessJobTitle(jd).toLowerCase();
  const resumeTitle = (guessResumeTitle(resume) ?? "").toLowerCase();
  const titleTokens = tokenizeWords(jdTitle).filter((t) => t.length > 3);
  const titleHits = titleTokens.filter((t) => resumeTitle.includes(t) || resume.toLowerCase().includes(t));
  const resumeLower = resume.toLowerCase();
  const ownershipHits = OWNERSHIP.filter((w) => resumeLower.includes(w));
  const supportHits = SUPPORT.filter((w) => resumeLower.includes(w));
  const hours = extractHours(resume);

  let raw = 10;
  const evidence: string[] = [];

  if (jdYears && resumeYears) {
    const gap = resumeYears - jdYears;
    if (gap >= 0) raw += 4;
    else if (gap >= -1) raw += 2;
    else raw -= 2;
    evidence.push(`JD asks for about ${jdYears}+ years; resume signals about ${resumeYears} years.`);
  } else if (resumeYears) {
    raw += 2;
    evidence.push(`Resume signals about ${resumeYears} years of experience; the JD does not state a clear year bar.`);
  } else {
    evidence.push("Neither document states years clearly, so seniority is inferred from titles and ownership language.");
  }

  if (hours && hours >= 400) {
    raw += 2;
    evidence.push(`Resume cites ${hours}+ hours of specialist practice.`);
  }

  if (titleHits.length > 0) {
    raw += Math.min(3, titleHits.length);
    evidence.push(`Title/scope overlap: ${titleHits.slice(0, 5).join(", ")}.`);
  } else {
    raw -= 1;
    evidence.push("Resume title language does not clearly echo the target role.");
  }

  if (ownershipHits.length > 0) {
    raw += Math.min(3, ownershipHits.length);
    evidence.push(`Ownership language present: ${ownershipHits.join(", ")}.`);
  }
  if (supportHits.length >= 2 && supportHits.length > ownershipHits.length) {
    raw -= 2;
    evidence.push(`Support language outweighs ownership language (${supportHits.join(", ")}).`);
  } else if (supportHits.length === 1 && ownershipHits.length === 0) {
    raw -= 1;
    evidence.push(`Resume leans on support language (${supportHits.join(", ")}) without a clear ownership verb.`);
  }

  const seniorJd = /\b(senior|staff|lead|principal|manager)\b/i.test(jd);
  const seniorResume = /\b(senior|staff|lead|principal|manager)\b/i.test(resume);
  if (seniorJd && !seniorResume) {
    raw -= 2;
    evidence.push("JD reads senior or lead; resume does not claim that scope.");
  }
  if (!seniorJd && seniorResume) {
    raw += 1;
    evidence.push("Resume shows senior signals against a non-senior JD.");
  }

  const score = roundScore(raw);
  const suggestions: string[] = [];
  if (jdYears && (!resumeYears || resumeYears < jdYears)) {
    suggestions.push("State years of relevant experience in the summary if the figure is accurate.");
  }
  if (ownershipHits.length === 0) {
    suggestions.push("Name the scope you owned: system, surface, evaluation set, or launch.");
  }
  if (titleHits.length === 0) {
    suggestions.push("Align the headline title with the target role when that title is honest.");
  }

  return {
    id: "seniority",
    name: "Role & Seniority Alignment",
    score,
    max: 20,
    summary:
      score >= 15
        ? "Scope, title, and ownership language line up with the role."
        : jdYears && resumeYears && resumeYears >= jdYears
          ? "Years meet the bar, but ownership language is thinner than the role implies."
          : "Seniority or ownership signals are weaker than the job description implies.",
    evidence,
    matched: [...titleHits, ...ownershipHits],
    missing: seniorJd && !seniorResume ? ["senior/lead scope"] : [],
    suggestions,
  };
}

function scoreAts(resume: string, jd: string, matches: SkillMatch[]): DimensionResult {
  const sections = detectSections(resume);
  const words = wordCount(resume);
  const jdTokens = unique(tokenizeWords(jd)).filter((t) => t.length > 4);
  const resumeLower = resume.toLowerCase();
  const overlap = jdTokens.filter((t) => resumeLower.includes(t));
  const overlapRatio = jdTokens.length === 0 ? 0.4 : overlap.length / Math.min(jdTokens.length, 80);
  const exactSkills = matches.filter((m) => m.kind === "exact").length;
  const skillRatio = matches.length === 0 ? 0.5 : exactSkills / matches.length;

  let raw = 0;
  const evidence: string[] = [];
  const missing: string[] = [];

  if (hasEmail(resume)) {
    raw += 2;
    evidence.push("Contact email detected.");
  } else {
    missing.push("email");
    evidence.push("No email address detected.");
  }

  for (const needed of ["experience", "education", "skills"]) {
    if (sections.includes(needed)) {
      raw += 2;
      evidence.push(`Section present: ${needed}.`);
    } else {
      missing.push(needed);
      evidence.push(`Section missing or unlabeled: ${needed}.`);
    }
  }

  if (words >= 280 && words <= 900) {
    raw += 3;
    evidence.push(`Resume length is in a typical ATS range (${words} words).`);
  } else if (words >= 160 && words < 280) {
    raw += 2;
    evidence.push(`Resume is compact (${words} words); still parseable, but thinner than a full one-page CV.`);
  } else if (words > 900 && words <= 1300) {
    raw += 1.5;
    evidence.push(`Resume is long (${words} words); ATS parsers still work, recruiters may skim.`);
  } else {
    evidence.push(`Resume length is atypical (${words} words).`);
  }

  raw += 5 * clamp(overlapRatio, 0, 1);
  raw += 4 * skillRatio;
  evidence.push(
    `Keyword overlap with the JD is about ${Math.round(overlapRatio * 100)}% of distinctive JD terms.`,
  );

  if (/[|]{2,}|\t{2,}/.test(resume)) {
    raw -= 1.5;
    evidence.push("Dense table-like separators can confuse some ATS parsers.");
  }
  if ((resume.match(/[^\x09\x0A\x0D\x20-\x7E]/g) ?? []).length > 40) {
    raw -= 1;
    evidence.push("Unusual symbols or icon fonts may not survive ATS parsing.");
  }

  const score = roundScore(raw);
  const suggestions: string[] = [];
  if (missing.length > 0) {
    suggestions.push(`Label standard sections and contact details: ${missing.join(", ")}.`);
  }
  if (overlapRatio < 0.25) {
    suggestions.push("Reuse the job description's exact phrasing for skills you truly have.");
  }
  suggestions.push("Keep headings conventional: Experience, Education, Skills.");

  return {
    id: "ats",
    name: "ATS & Keyword Readiness",
    score,
    max: 20,
    summary:
      score >= 15
        ? "Structure and keyword overlap look parser-friendly."
        : missing.length > 0
          ? `ATS readiness is held back by missing ${missing.join(", ")}.`
          : words < 280
            ? "Structure is sound, but the resume is shorter than a typical one-page CV."
            : "ATS readiness is held back by keyword overlap with the job description.",
    evidence,
    matched: overlap.slice(0, 12),
    missing,
    suggestions,
  };
}

function scoreClarity(resume: string, bullets: string[]): DimensionResult {
  const lengths = bullets.map((b) => b.split(/\s+/).length);
  const avg = lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0;
  const long = bullets.filter((b) => b.split(/\s+/).length > 36);
  const short = bullets.filter((b) => b.split(/\s+/).length < 7);
  const lower = resume.toLowerCase();
  const fillerHits = FILLER.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(lower));
  const words = tokenizeWords(resume);
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
  const repeated = [...freq.entries()]
    .filter(([w, n]) => n >= 6 && w.length > 5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  let raw = 12;
  const evidence: string[] = [];

  if (avg >= 8 && avg <= 28) {
    raw += 4;
    evidence.push(`Average bullet length is ${avg.toFixed(1)} words, inside a tight editorial range.`);
  } else if (avg > 0) {
    raw += 1;
    evidence.push(`Average bullet length is ${avg.toFixed(1)} words.`);
  } else {
    evidence.push("Few discrete bullets were detected, so clarity is judged from prose.");
  }

  if (long.length === 0) raw += 2;
  else {
    raw -= Math.min(3, long.length);
    evidence.push(`${long.length} bullets run longer than 36 words.`);
  }

  if (short.length > 2) {
    raw -= 1;
    evidence.push(`${short.length} bullets are too thin to carry a result.`);
  }

  if (fillerHits.length === 0) raw += 2;
  else {
    raw -= Math.min(3, fillerHits.length * 0.6);
    evidence.push(`Filler detected: ${fillerHits.join(", ")}.`);
  }

  if (repeated.length === 0) raw += 1;
  else evidence.push(`Repeated terms: ${repeated.map(([w, n]) => `${w}×${n}`).join(", ")}.`);

  const score = roundScore(raw);
  const suggestions: string[] = [];
  if (long.length > 0) suggestions.push("Cut long bullets to one action, one scope, and one result.");
  if (fillerHits.length > 0) suggestions.push("Delete filler such as “successfully”, “various”, and “passionate”.");
  if (repeated.length > 0) suggestions.push("Vary repeated verbs and nouns so each bullet earns its place.");
  if (suggestions.length === 0) suggestions.push("Keep the current tightness; edit only for JD-specific nouns.");

  return {
    id: "clarity",
    name: "Clarity & Conciseness",
    score,
    max: 20,
    summary:
      score >= 15
        ? "Bullets are tight enough for a recruiter skim."
        : "Clarity is diluted by length, filler, or repetition.",
    evidence,
    matched: bullets.filter((b) => {
      const n = b.split(/\s+/).length;
      return n >= 12 && n <= 28;
    }).slice(0, 4),
    missing: [...long.slice(0, 3), ...fillerHits],
    suggestions,
  };
}

function buildSummary(
  overall: number,
  dimensions: DimensionResult[],
  matches: SkillMatch[],
): string {
  const weakest = [...dimensions].sort((a, b) => a.score - b.score)[0];
  const missing = matches.filter((m) => m.kind === "missing" && m.required).map((m) => m.term);
  const { label } = verdictFor(overall);
  const missText =
    missing.length > 0
      ? ` Must-have gaps: ${missing.slice(0, 4).join(", ")}.`
      : " No must-have skill gaps were detected from the extracted JD terms.";
  return `${label} at ${overall}/100. Weakest dimension: ${weakest.name} (${weakest.score}/20).${missText} Scores are rubric-based and deterministic; they are not a hiring decision.`;
}

export function evaluateResume(resumeRaw: string, jdRaw: string, id = crypto.randomUUID()): AnalysisReport {
  const resume = resumeRaw.trim();
  const jd = jdRaw.trim();
  const bullets = extractBullets(resume);
  const matches = matchSkills(resume, jd);
  const dimensions = [
    scoreSkills(matches),
    scoreImpact(resume, bullets),
    scoreSeniority(resume, jd),
    scoreAts(resume, jd, matches),
    scoreClarity(resume, bullets),
  ];
  const overallScore = dimensions.reduce((sum, d) => sum + d.score, 0);
  const { verdict, label } = verdictFor(overallScore);
  const quantifiedBullets = bullets.filter((b) => METRIC_RE.test(b)).length;

  return {
    id,
    createdAt: new Date().toISOString(),
    overallScore,
    verdict,
    verdictLabel: label,
    summary: buildSummary(overallScore, dimensions, matches),
    dimensions,
    skills: matches,
    bulletRewrites: suggestRewrites(resume, jd),
    meta: {
      resumeWords: wordCount(resume),
      jdWords: wordCount(jd),
      resumeBullets: bullets.length,
      quantifiedBullets,
      jdTitle: guessJobTitle(jd),
      resumeTitle: guessResumeTitle(resume),
    },
    methodology:
      "RoleFit scores five dimensions on a 0–20 rubric and sums them to 0–100. Skills distinguish exact, partial, and missing matches. Impact looks for metrics and action verbs. Seniority reads years, titles, and ownership language. ATS checks structure, length, and keyword overlap. Clarity checks bullet tightness, filler, and repetition. Rewrites never invent statistics.",
  };
}

export function reportFingerprint(resume: string, jd: string): { resumeHash: string; jdHash: string } {
  return { resumeHash: hashText(resume), jdHash: hashText(jd) };
}

export type { SkillDef };
