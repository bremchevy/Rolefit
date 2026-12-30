export type Verdict = "strong" | "promising" | "partial" | "weak";

export type MatchKind = "exact" | "partial" | "missing";

export type SkillMatch = {
  term: string;
  kind: MatchKind;
  required: boolean;
  evidence?: string;
  related?: string;
};

export type DimensionId =
  | "skills"
  | "impact"
  | "seniority"
  | "ats"
  | "clarity";

export type DimensionResult = {
  id: DimensionId;
  name: string;
  score: number;
  max: 20;
  summary: string;
  evidence: string[];
  matched: string[];
  missing: string[];
  suggestions: string[];
};

export type BulletRewrite = {
  before: string;
  after: string;
  reason: string;
  placeholders: string[];
};

export type AnalysisMeta = {
  resumeWords: number;
  jdWords: number;
  resumeBullets: number;
  quantifiedBullets: number;
  jdTitle: string;
  resumeTitle: string | null;
};

export type AnalysisReport = {
  id: string;
  createdAt: string;
  overallScore: number;
  verdict: Verdict;
  verdictLabel: string;
  summary: string;
  dimensions: DimensionResult[];
  skills: SkillMatch[];
  bulletRewrites: BulletRewrite[];
  meta: AnalysisMeta;
  methodology: string;
};

export type AnalyzeInput = {
  resume: string;
  jobDescription: string;
  presetId?: string | null;
};

export type HistorySummary = {
  id: string;
  createdAt: string;
  overallScore: number;
  verdict: Verdict;
  verdictLabel: string;
  jobTitle: string;
  presetId: string | null;
  jdHash: string;
  resumeHash: string;
};

export type HistoryRecord = HistorySummary & {
  resume: string;
  jobDescription: string;
  report: AnalysisReport;
};

export type ScoreDelta = {
  overall: number;
  dimensions: { id: DimensionId; name: string; delta: number }[];
};
