const BULLET_RE = /^\s*(?:[-*•●▪‣]|\d+[.)])\s+/;

export function normalizeWhitespace(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();
}

export function collapseSpaces(text: string): string {
  return text.replace(/[ \t]+/g, " ").trim();
}

export function wordCount(text: string): number {
  const words = text.trim().match(/[A-Za-z0-9][A-Za-z0-9+'’./-]*/g);
  return words?.length ?? 0;
}

export function linesOf(text: string): string[] {
  return normalizeWhitespace(text)
    .split("\n")
    .map((line) => line.trimEnd());
}

export function extractBullets(text: string): string[] {
  const bullets: string[] = [];
  for (const raw of linesOf(text)) {
    const line = raw.trim();
    if (!line) continue;
    if (BULLET_RE.test(line)) {
      bullets.push(collapseSpaces(line.replace(BULLET_RE, "")));
    }
  }
  if (bullets.length >= 3) return bullets;

  const fallback: string[] = [];
  for (const raw of linesOf(text)) {
    const line = collapseSpaces(raw);
    if (line.length < 40 || line.length > 280) continue;
    if (/^(experience|education|skills|projects|summary|work)/i.test(line)) continue;
    if (/@|https?:/i.test(line)) continue;
    fallback.push(line);
  }
  return fallback.slice(0, 24);
}

export function headingLike(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (trimmed.length > 48) return false;
  if (/[:：]$/.test(trimmed)) return true;
  return /^(experience|work experience|professional experience|employment|education|skills|technical skills|projects|summary|profile|certifications|publications|awards)$/i.test(
    trimmed.replace(/[:：]$/, ""),
  );
}

export function detectSections(text: string): string[] {
  const found = new Set<string>();
  const lower = text.toLowerCase();
  const checks: Array<[string, RegExp]> = [
    ["experience", /\b(experience|employment|work history|professional experience)\b/],
    ["education", /\b(education|university|bachelor|b\.?sc|master|degree)\b/],
    ["skills", /\b(skills|technologies|tech stack|tools)\b/],
    ["projects", /\b(projects|selected work|portfolio)\b/],
    ["summary", /\b(summary|profile|about|objective)\b/],
  ];
  for (const [name, re] of checks) {
    if (re.test(lower)) found.add(name);
  }
  return [...found];
}

export function hasEmail(text: string): boolean {
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
}

export function hasPhone(text: string): boolean {
  return /(?:\+?\d[\d\s().-]{7,}\d)/.test(text);
}

export function extractYears(text: string): number | null {
  const matches = [...text.matchAll(/(\d{1,2})\s*\+?\s*(?:\+|plus)?\s*(?:years?|yrs?)\b/gi)];
  const values = matches
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n > 0 && n < 40);

  const years = [...text.matchAll(/\b(20\d{2}|19\d{2})\b/g)].map((m) => Number(m[1]));
  const hasPresent = /\b(present|current|now)\b/i.test(text);
  if (years.length > 0) {
    const start = Math.min(...years);
    const end = hasPresent ? new Date().getFullYear() : Math.max(...years);
    const span = end - start;
    if (span > 0 && span < 40) values.push(span);
  }

  if (values.length === 0) return null;
  return Math.max(...values);
}

export function extractHours(text: string): number | null {
  const matches = [...text.matchAll(/(\d{2,5})\s*\+?\s*(?:hours?|hrs?)\b/gi)];
  const values = matches
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 40 && n < 20000);
  if (values.length === 0) return null;
  return Math.max(...values);
}

export function firstMeaningfulLine(text: string): string {
  for (const line of linesOf(text)) {
    const trimmed = collapseSpaces(line);
    if (trimmed.length >= 4) return trimmed.slice(0, 120);
  }
  return "Untitled role";
}

export function guessJobTitle(jd: string): string {
  const labeled = jd.match(
    /(?:job title|role|position|title)\s*[:\-–]\s*([^\n]{3,80})/i,
  );
  if (labeled?.[1]) return collapseSpaces(labeled[1]);

  const lines = linesOf(jd)
    .map((line) => collapseSpaces(line))
    .filter(Boolean);
  for (const line of lines.slice(0, 6)) {
    if (line.length > 64 || /[.!?]$/.test(line)) continue;
    if (/\b(engineer|developer|specialist|designer|manager|analyst|scientist|evaluator)\b/i.test(line)) {
      return line;
    }
  }

  const first = firstMeaningfulLine(jd);
  if (first.length <= 64 && !/[.!?]$/.test(first)) return first;

  const role = jd.match(
    /\b((?:Senior|Staff|Lead|Principal|Junior)\s+)?(?:Product|Frontend|Backend|Full[- ]Stack|AI|Data)?\s*(?:Engineer|Developer|Specialist|Analyst|Designer|Manager)\b/i,
  );
  if (role?.[0]) return collapseSpaces(role[0]);
  return "Untitled role";
}

export function guessResumeTitle(resume: string): string | null {
  const lines = linesOf(resume)
    .map((l) => collapseSpaces(l))
    .filter(Boolean);
  for (const line of lines.slice(0, 8)) {
    if (hasEmail(line) || hasPhone(line)) continue;
    if (line.length > 70) continue;
    if (/\b(engineer|developer|specialist|designer|manager|analyst|scientist|evaluator)\b/i.test(line)) {
      return line;
    }
  }
  return lines[1] && lines[1].length <= 70 ? lines[1] : lines[0] ?? null;
}

export function hashText(text: string): string {
  let h = 2166136261;
  const input = text.trim().toLowerCase().replace(/\s+/g, " ");
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function roundScore(n: number): number {
  return Math.round(clamp(n, 0, 20));
}

export function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z0-9+#.]{1,}/g) ?? []).filter(
    (w) => w.length > 2,
  );
}
