import { extractBullets, collapseSpaces } from "./text";
import { extractJdSkills, skillPresent } from "./skills";

const WEAK_OPENERS: Array<[RegExp, string]> = [
  [/^responsible for maintaining\s+/i, "Maintained "],
  [/^responsible for building\s+/i, "Built "],
  [/^responsible for shipping\s+/i, "Shipped "],
  [/^responsible for\s+/i, "Handled "],
  [/^helped the team\s+/i, "Partnered with the team to "],
  [/^helped with\s+/i, "Supported "],
  [/^worked on\s+/i, "Improved "],
  [/^involved in\s+/i, "Contributed to "],
  [/^assisted with\s+/i, "Supported "],
  [/^assisted\s+/i, "Supported "],
  [/^duties included\s+/i, "Delivered "],
  [/^tasked with\s+/i, "Handled "],
  [/^participated in\s+/i, "Contributed to "],
];

const VAGUE_RE =
  /\b(responsible for|helped|worked on|various|several|stuff|things|etc\.?|successfully|passionate|team player|hard[- ]working)\b/i;

const ACTION_RE =
  /^(shipped|built|designed|led|owned|reduced|increased|improved|launched|implemented|created|wrote|evaluated|scored|cut|grew|migrated|automated|delivered|analyzed|reviewed|maintained|handled|supported|partnered|contributed)\b/i;

const METRIC_RE =
  /(\d+(\.\d+)?\s*%|\$\s*\d|\d+\s*(x|k|m|hrs?|hours|users|customers|ms|s|days|weeks|months|years)|\b\d{2,}\b)/i;

export type RewriteCandidate = {
  bullet: string;
  weakness: number;
  reasons: string[];
};

export function scoreBulletWeakness(bullet: string): RewriteCandidate {
  const reasons: string[] = [];
  let weakness = 0;
  if (!METRIC_RE.test(bullet)) {
    weakness += 3;
    reasons.push("no measurable outcome");
  }
  if (VAGUE_RE.test(bullet)) {
    weakness += 2;
    reasons.push("vague or responsibility-only phrasing");
  }
  if (!ACTION_RE.test(bullet)) {
    weakness += 1;
    reasons.push("no concrete opening verb");
  }
  const words = bullet.split(/\s+/).length;
  if (words > 36) {
    weakness += 1;
    reasons.push("overlong bullet");
  }
  if (words < 6) {
    weakness += 1;
    reasons.push("too thin to evaluate");
  }
  return { bullet, weakness, reasons };
}

function applyOpener(bullet: string): string {
  const helpedVerb = bullet.match(/^helped\s+(?:to\s+)?([a-z]+)\b(.*)$/i);
  if (helpedVerb) {
    const verb = helpedVerb[1].toLowerCase();
    const rest = helpedVerb[2] ?? "";
    if (/^(implement|build|ship|design|write|create|fix|test|launch|improve)$/i.test(verb)) {
      const past: Record<string, string> = {
        implement: "Implemented",
        build: "Built",
        ship: "Shipped",
        design: "Designed",
        write: "Wrote",
        create: "Created",
        fix: "Fixed",
        test: "Tested",
        launch: "Launched",
        improve: "Improved",
      };
      return `${past[verb]}${rest}`;
    }
  }
  for (const [re, replacement] of WEAK_OPENERS) {
    if (re.test(bullet)) return bullet.replace(re, replacement);
  }
  if (/^helped\s+/i.test(bullet)) {
    return bullet.replace(/^helped\s+/i, "Supported ");
  }
  return bullet.charAt(0).toUpperCase() + bullet.slice(1);
}

function missingKeywordsForBullet(bullet: string, jd: string, resume: string): string[] {
  const jdSkills = extractJdSkills(jd);
  return jdSkills
    .filter((skill) => skill.required && !skillPresent(resume, skill))
    .map((skill) => skill.label)
    .filter((label) => {
      const token = label.toLowerCase().split(" ")[0] ?? "";
      return token.length > 3 && bullet.toLowerCase().includes(token.slice(0, 4));
    })
    .slice(0, 2);
}

export function rewriteBullet(
  bullet: string,
  jd: string,
  resume: string,
): { after: string; placeholders: string[]; reason: string } {
  const cleaned = collapseSpaces(bullet.replace(/^[-*•]\s*/, ""));
  let after = applyOpener(cleaned).replace(/\.$/, "");
  after = after
    .replace(/\band collaborating\b/gi, "and collaborated")
    .replace(/\band helping\b/gi, "and helped")
    .replace(/\band working\b/gi, "and worked");
  const placeholders: string[] = [];
  const missing = missingKeywordsForBullet(cleaned, jd, resume);

  if (!METRIC_RE.test(cleaned)) {
    after += ", with a result of [add your metric]";
    placeholders.push("[add your metric]");
  }

  if (missing.length > 0) {
    after += `. Add ${missing.join(" and ")} only if that work was real`;
  }

  after = after.replace(/\s+/g, " ").trim();
  if (!/[.!?]$/.test(after)) after += ".";

  const weakness = scoreBulletWeakness(cleaned);
  const reason =
    weakness.reasons.length > 0
      ? `Flagged for ${weakness.reasons.join("; ")}. The rewrite keeps the original claim and uses a placeholder instead of an invented number.`
      : "Tightens phrasing and keeps claims interview-safe.";

  return { after, placeholders, reason };
}

export function suggestRewrites(resume: string, jd: string, limit = 4) {
  const bullets = extractBullets(resume);
  const ranked = bullets
    .map(scoreBulletWeakness)
    .filter((item) => item.weakness >= 3)
    .sort((a, b) => b.weakness - a.weakness)
    .slice(0, limit);

  return ranked.map((item) => {
    const rewritten = rewriteBullet(item.bullet, jd, resume);
    return {
      before: item.bullet,
      after: rewritten.after,
      reason: rewritten.reason,
      placeholders: rewritten.placeholders,
    };
  });
}
