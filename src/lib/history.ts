import { sql } from "./db";
import { HISTORY_LIMIT } from "./limits";
import type { AnalysisReport, HistoryRecord, HistorySummary, Verdict } from "./types";

type AnalysisRow = {
  id: string;
  session_id: string;
  created_at: string | Date;
  preset_id: string | null;
  job_title: string;
  overall_score: number;
  verdict: Verdict;
  resume_hash: string;
  jd_hash: string;
  resume_text: string;
  jd_text: string;
  report: AnalysisReport | string;
};

function asIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function parseReport(value: AnalysisReport | string): AnalysisReport {
  return typeof value === "string" ? (JSON.parse(value) as AnalysisReport) : value;
}

function verdictLabel(verdict: Verdict): string {
  if (verdict === "strong") return "Strong fit";
  if (verdict === "promising") return "Promising fit";
  if (verdict === "partial") return "Partial fit";
  return "Needs work";
}

function toSummary(row: AnalysisRow): HistorySummary {
  return {
    id: row.id,
    createdAt: asIso(row.created_at),
    overallScore: row.overall_score,
    verdict: row.verdict,
    verdictLabel: verdictLabel(row.verdict),
    jobTitle: row.job_title,
    presetId: row.preset_id,
    jdHash: row.jd_hash,
    resumeHash: row.resume_hash,
  };
}

export async function saveAnalysis(input: {
  sessionId: string;
  presetId?: string | null;
  resume: string;
  jobDescription: string;
  resumeHash: string;
  jdHash: string;
  report: AnalysisReport;
}): Promise<void> {
  await sql(
    `insert into analyses (
      id, session_id, preset_id, job_title, overall_score, verdict,
      resume_hash, jd_hash, resume_text, jd_text, report
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)`,
    [
      input.report.id,
      input.sessionId,
      input.presetId ?? null,
      input.report.meta.jdTitle,
      input.report.overallScore,
      input.report.verdict,
      input.resumeHash,
      input.jdHash,
      input.resume,
      input.jobDescription,
      JSON.stringify(input.report),
    ],
  );

  await sql(
    `delete from analyses
     where session_id = $1
       and id not in (
         select id from (
           select id from analyses
           where session_id = $1
           order by created_at desc
           limit $2
         ) keep_rows
       )`,
    [input.sessionId, HISTORY_LIMIT],
  );
}

export async function listHistory(sessionId: string): Promise<HistorySummary[]> {
  const rows = await sql<AnalysisRow>(
    `select id, session_id, created_at, preset_id, job_title, overall_score, verdict,
            resume_hash, jd_hash, resume_text, jd_text, report
     from analyses
     where session_id = $1
     order by created_at desc
     limit $2`,
    [sessionId, HISTORY_LIMIT],
  );
  return rows.map(toSummary);
}

export async function getHistoryItem(
  sessionId: string,
  id: string,
): Promise<HistoryRecord | null> {
  const rows = await sql<AnalysisRow>(
    `select id, session_id, created_at, preset_id, job_title, overall_score, verdict,
            resume_hash, jd_hash, resume_text, jd_text, report
     from analyses
     where session_id = $1 and id = $2
     limit 1`,
    [sessionId, id],
  );
  const row = rows[0];
  if (!row) return null;
  const report = parseReport(row.report);
  return {
    ...toSummary(row),
    resume: row.resume_text,
    jobDescription: row.jd_text,
    report,
  };
}

export async function clearHistory(sessionId: string): Promise<void> {
  await sql(`delete from analyses where session_id = $1`, [sessionId]);
}
