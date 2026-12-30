"use client";

import { useEffect, useRef, useState } from "react";
import { UploadedResumeCard, type UploadedResumeFile } from "@/components/UploadedResumeCard";
import { downloadJson, downloadText, reportToMarkdown } from "@/lib/export-report";
import { PRESETS } from "@/lib/presets";
import type {
  AnalysisReport,
  DimensionId,
  HistoryRecord,
  HistorySummary,
} from "@/lib/types";

const SESSION_KEY = "rolefit.session";
const LOCAL_HISTORY_KEY = "rolefit.history";

function getSessionId(): string {
  const existing = window.localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  window.localStorage.setItem(SESSION_KEY, id);
  return id;
}

function scoreClass(score: number): string {
  if (score >= 16) return "rf-verdict-strong";
  if (score >= 12) return "rf-verdict-promising";
  return "rf-verdict-weak";
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function RoleFitApp() {
  const [resume, setResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [presetId, setPresetId] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [openDim, setOpenDim] = useState<DimensionId | null>("skills");
  const [busy, setBusy] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [history, setHistory] = useState<HistorySummary[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareNote, setCompareNote] = useState<string | null>(null);
  const [jdAuto, setJdAuto] = useState(false);
  const [inferring, setInferring] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<UploadedResumeFile | null>(null);
  const [showExtracted, setShowExtracted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const inferTimer = useRef<number | null>(null);

  async function refreshHistory() {
    try {
      const res = await fetch("/api/history", { headers: { "x-rolefit-session": getSessionId() } });
      if (!res.ok) return;
      const data = (await res.json()) as { items: HistorySummary[] };
      setHistory(data.items);
      window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(data.items));
    } catch {
      const cached = window.localStorage.getItem(LOCAL_HISTORY_KEY);
      if (cached) setHistory(JSON.parse(cached) as HistorySummary[]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/history", {
          headers: { "x-rolefit-session": getSessionId() },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { items: HistorySummary[] };
        if (cancelled) return;
        setHistory(data.items);
        window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(data.items));
      } catch {
        if (cancelled) return;
        const cached = window.localStorage.getItem(LOCAL_HISTORY_KEY);
        if (cached) setHistory(JSON.parse(cached) as HistorySummary[]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function applyPreset(id: string) {
    const preset = PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setPresetId(id);
    setResume(preset.resume);
    setJobDescription(preset.jobDescription);
    setUploadedFile(null);
    setShowExtracted(false);
    setJdAuto(false);
    setError(null);
    setStatus(`Loaded sample: ${preset.label}`);
    setReport(null);
  }

  function clearUploadedResume() {
    if (inferTimer.current) window.clearTimeout(inferTimer.current);
    setUploadedFile(null);
    setShowExtracted(false);
    setResume("");
    setPresetId(null);
    setReport(null);
    setError(null);
    setStatus(null);
    if (jdAuto) {
      setJobDescription("");
      setJdAuto(false);
    }
  }

  async function inferJd(nextResume = resume, announce = true): Promise<string | null> {
    if (nextResume.trim().length < 80) {
      setError("Paste or upload a fuller resume before inferring a job description.");
      return null;
    }
    setInferring(true);
    setError(null);
    try {
      const res = await fetch("/api/infer-jd", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resume: nextResume }),
      });
      const data = (await res.json()) as { jobDescription?: string; title?: string; error?: string };
      if (!res.ok || !data.jobDescription) {
        throw new Error(data.error || "Could not infer a job description.");
      }
      setJobDescription(data.jobDescription);
      setJdAuto(true);
      setPresetId(null);
      if (announce) {
        setStatus(`Inferred target role: ${data.title ?? "matched role"}.`);
      }
      return data.jobDescription;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not infer a job description.");
      return null;
    } finally {
      setInferring(false);
    }
  }

  function scheduleInfer(nextResume: string, jdEmpty: boolean, autoJd: boolean) {
    if (inferTimer.current) window.clearTimeout(inferTimer.current);
    if (!jdEmpty && !autoJd) return;
    if (nextResume.trim().length < 80) return;
    inferTimer.current = window.setTimeout(() => {
      void inferJd(nextResume, true);
    }, 700);
  }

  async function parseFile(file: File) {
    setParsing(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch("/api/parse-pdf", { method: "POST", body: form });
      const data = (await res.json()) as {
        text?: string;
        error?: string;
        filename?: string;
        size?: number;
        pages?: number;
        kind?: UploadedResumeFile["kind"];
        previewDataUrl?: string | null;
      };
      if (!res.ok || !data.text) {
        throw new Error(data.error || "Could not parse that file.");
      }
      const kind = data.kind ?? (file.name.toLowerCase().endsWith(".pdf") ? "pdf" : file.name.toLowerCase().endsWith(".md") ? "md" : "txt");
      setResume(data.text);
      setUploadedFile({
        filename: data.filename ?? file.name,
        size: data.size ?? file.size,
        kind,
        pages: data.pages ?? 1,
        previewDataUrl: data.previewDataUrl ?? null,
      });
      setShowExtracted(false);
      setPresetId(null);
      setStatus(`Parsed ${data.filename ?? file.name} on the server.`);
      if (!jobDescription.trim() || jdAuto) {
        await inferJd(data.text, true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse that file.");
    } finally {
      setParsing(false);
    }
  }

  async function runAnalysis(nextResume = resume, nextJd = jobDescription, nextPreset = presetId) {
    if (inferTimer.current) window.clearTimeout(inferTimer.current);
    setBusy(true);
    setError(null);
    setStatus(nextJd.trim() ? "Scoring on the server…" : "Inferring a target job description, then scoring…");
    try {
      let jd = nextJd;
      if (!jd.trim() && nextResume.trim()) {
        const inferred = await inferJd(nextResume, false);
        if (!inferred) {
          setBusy(false);
          return;
        }
        jd = inferred;
      }
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-rolefit-session": getSessionId(),
        },
        body: JSON.stringify({
          resume: nextResume,
          jobDescription: jd,
          presetId: nextPreset,
        }),
      });
      const data = (await res.json()) as {
        report?: AnalysisReport;
        error?: string;
        jobDescription?: string;
        inferred?: boolean;
      };
      if (!res.ok || !data.report) {
        throw new Error(data.error || "Evaluation failed.");
      }
      if (data.inferred && data.jobDescription) {
        setJobDescription(data.jobDescription);
        setJdAuto(true);
      }
      setReport(data.report);
      setOpenDim(data.report.dimensions.slice().sort((a, b) => a.score - b.score)[0]?.id ?? "skills");
      setStatus(`Scored ${data.report.overallScore}/100 · ${data.report.verdictLabel}`);
      await refreshHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  async function runPreset(id: string) {
    const preset = PRESETS.find((item) => item.id === id);
    if (!preset) return;
    applyPreset(id);
    await runAnalysis(preset.resume, preset.jobDescription, id);
  }

  async function loadHistoryItem(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/history/${id}`, {
        headers: { "x-rolefit-session": getSessionId() },
      });
      const data = (await res.json()) as { item?: HistoryRecord; error?: string };
      if (!res.ok || !data.item) throw new Error(data.error || "Could not load that analysis.");
      setResume(data.item.resume);
      setJobDescription(data.item.jobDescription);
      setUploadedFile(null);
      setShowExtracted(false);
      setJdAuto(false);
      setReport(data.item.report);
      setPresetId(data.item.presetId);
      setStatus(`Restored analysis from ${formatWhen(data.item.createdAt)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load that analysis.");
    }
  }

  async function compareSelected() {
    if (compareIds.length !== 2) return;
    setCompareNote(null);
    try {
      const headers = { "x-rolefit-session": getSessionId() };
      const loaded = await Promise.all(
        compareIds.map(async (id) => {
          const res = await fetch(`/api/history/${id}`, { headers });
          const data = (await res.json()) as { item?: HistoryRecord; error?: string };
          if (!res.ok || !data.item) throw new Error(data.error || "Compare failed.");
          return data.item;
        }),
      );
      const [earlier, later] = loaded.sort(
        (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
      );
      const delta = later.report.overallScore - earlier.report.overallScore;
      const sameJd = earlier.jdHash === later.jdHash;
      const dimLines = earlier.report.dimensions
        .map((dim) => {
          const other = later.report.dimensions.find((item) => item.id === dim.id);
          const change = (other?.score ?? 0) - dim.score;
          const sign = change > 0 ? "+" : "";
          return `${dim.name}: ${sign}${change}`;
        })
        .join(" · ");
      setCompareNote(
        `${sameJd ? "Same job description." : "Different job descriptions — treat the delta as directional."} Earlier ${earlier.report.overallScore} → later ${later.report.overallScore} (${delta > 0 ? "+" : ""}${delta}). ${dimLines}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compare failed.");
    }
  }

  async function clearHistory() {
    await fetch("/api/history", {
      method: "DELETE",
      headers: { "x-rolefit-session": getSessionId() },
    });
    setHistory([]);
    setCompareIds([]);
    setCompareNote(null);
  }

  async function copyMarkdown() {
    if (!report) return;
    await navigator.clipboard.writeText(reportToMarkdown(report));
    setStatus("Copied Markdown report.");
  }

  const selectedDim = report?.dimensions.find((dim) => dim.id === openDim) ?? null;

  return (
    <div className="rf-shell">
      <header className="rf-header">
        <div className="rf-wrap rf-header-inner">
          <div>
            <p className="rf-kicker">Job match grader · resume rubric</p>
            <h1 className="rf-brand">RoleFit</h1>
            <p className="rf-lede">
              Paste or upload a resume. RoleFit can infer a target job description, then score five
              rubric dimensions on the server and show the evidence behind every mark.
            </p>
          </div>
          <p className="rf-header-meta">
            No API key. Deterministic rubric. Built to show product engineering and evaluation craft.
          </p>
        </div>
      </header>

      <main className="rf-wrap">
        <section className="rf-presets no-print" aria-label="Sample presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="rf-preset"
              aria-pressed={presetId === preset.id}
              onClick={() => void runPreset(preset.id)}
            >
              <strong>{preset.label}</strong>
              <span>{preset.blurb}</span>
            </button>
          ))}
        </section>

        <section className="rf-grid no-print">
          <article
            className="rf-pane"
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              const file = event.dataTransfer.files[0];
              if (file) void parseFile(file);
            }}
          >
            <div className="rf-pane-head">
              <h2>Resume</h2>
              <p>{resume.trim() ? `${resume.trim().split(/\s+/).length} words` : "Paste or upload"}</p>
            </div>
            <input
              ref={fileRef}
              className="rf-file-input"
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void parseFile(file);
                event.target.value = "";
              }}
            />
            {uploadedFile ? (
              <>
                <UploadedResumeCard
                  key={`${uploadedFile.filename}-${uploadedFile.size}`}
                  file={uploadedFile}
                  wordCount={resume.trim() ? resume.trim().split(/\s+/).length : 0}
                  onReplace={() => fileRef.current?.click()}
                  onRemove={clearUploadedResume}
                />
                <button
                  type="button"
                  className="rf-extract-toggle"
                  aria-expanded={showExtracted}
                  onClick={() => setShowExtracted((open) => !open)}
                >
                  {showExtracted ? "Hide extracted text" : "View / edit extracted text"}
                </button>
                {showExtracted ? (
                  <textarea
                    className="rf-textarea rf-textarea-extracted"
                    value={resume}
                    onChange={(event) => {
                      const next = event.target.value;
                      setResume(next);
                      setPresetId(null);
                      scheduleInfer(next, !jobDescription.trim(), jdAuto);
                    }}
                    placeholder="Extracted resume text."
                    aria-label="Extracted resume text"
                  />
                ) : null}
              </>
            ) : (
              <>
                <div
                  className={`rf-drop ${dragOver ? "is-over" : ""}`}
                  onClick={() => fileRef.current?.click()}
                >
                  Drop a .pdf, .txt, or .md resume, or{" "}
                  <button
                    type="button"
                    className="rf-btn-ghost"
                    onClick={(event) => {
                      event.stopPropagation();
                      fileRef.current?.click();
                    }}
                  >
                    choose a file
                  </button>
                </div>
                <textarea
                  className="rf-textarea"
                  value={resume}
                  onChange={(event) => {
                    const next = event.target.value;
                    setResume(next);
                    setPresetId(null);
                    scheduleInfer(next, !jobDescription.trim(), jdAuto);
                  }}
                  placeholder="Paste resume text here."
                  aria-label="Resume text"
                />
              </>
            )}
          </article>

          <article className="rf-pane">
            <div className="rf-pane-head">
              <h2>Job description</h2>
              <div className="rf-pane-tools">
                <p>
                  {jobDescription.trim()
                    ? `${jobDescription.trim().split(/\s+/).length} words`
                    : "Paste the role"}
                </p>
                <button
                  type="button"
                  className="rf-btn-ghost rf-btn-small"
                  disabled={inferring || busy || parsing}
                  onClick={() => void inferJd()}
                >
                  {inferring ? "Inferring…" : "Infer JD from resume"}
                </button>
              </div>
            </div>
            {jdAuto ? (
              <p className="rf-auto-note">
                Auto-generated from your resume — edit or paste a specific posting anytime
              </p>
            ) : null}
            <textarea
              className="rf-textarea"
              value={jobDescription}
              onChange={(event) => {
                if (inferTimer.current) window.clearTimeout(inferTimer.current);
                setJobDescription(event.target.value);
                setJdAuto(false);
                setPresetId(null);
              }}
              placeholder="Paste the job description here, or infer one from the resume."
              aria-label="Job description text"
            />
          </article>
        </section>

        <div className="rf-actions no-print">
          <button
            type="button"
            className="rf-btn"
            disabled={busy || parsing || inferring}
            onClick={() => void runAnalysis()}
          >
            {busy ? "Evaluating…" : "Run evaluation"}
          </button>
          <button
            type="button"
            className="rf-btn-ghost"
            onClick={() => {
              setResume("");
              setJobDescription("");
              setUploadedFile(null);
              setShowExtracted(false);
              setJdAuto(false);
              setReport(null);
              setPresetId(null);
              setStatus(null);
              setError(null);
            }}
          >
            Clear
          </button>
          {parsing ? <span className="rf-status">Parsing file on the server…</span> : null}
          {inferring ? <span className="rf-status">Inferring a job description from the resume…</span> : null}
          {status ? <span className="rf-status">{status}</span> : null}
          {error ? <span className="rf-error">{error}</span> : null}
        </div>

        {report ? (
          <section className="rf-results" id="report">
            <div className="rf-print-only">
              <p className="rf-kicker">RoleFit evaluation report</p>
              <h1 className="rf-brand">RoleFit</h1>
            </div>
            <div className="rf-score-row">
              <div className="rf-score">
                <b>{report.overallScore}</b>
                <span className={`rf-verdict-${report.verdict}`}>{report.verdictLabel}</span>
              </div>
              <div>
                <p className="rf-summary">{report.summary}</p>
                <p className="rf-status">
                  {[report.meta.jdTitle, report.meta.resumeTitle]
                    .filter((value, index, all): value is string => Boolean(value) && all.indexOf(value) === index)
                    .join(" · ")}
                  {` · ${report.meta.resumeBullets} bullets · ${report.meta.quantifiedBullets} quantified`}
                </p>
                <div className="rf-actions no-print">
                  <button type="button" className="rf-btn-ghost" onClick={() => void copyMarkdown()}>
                    Copy Markdown
                  </button>
                  <button
                    type="button"
                    className="rf-btn-ghost"
                    onClick={() => downloadJson(`rolefit-${report.id}.json`, report)}
                  >
                    Download JSON
                  </button>
                  <button type="button" className="rf-btn-ghost" onClick={() => window.print()}>
                    Print report
                  </button>
                  <button
                    type="button"
                    className="rf-btn-ghost"
                    onClick={() => downloadText(`rolefit-${report.id}.md`, reportToMarkdown(report))}
                  >
                    Download Markdown
                  </button>
                </div>
              </div>
            </div>

            <div className="rf-chips" style={{ marginTop: 18 }}>
              {report.skills.map((skill) => (
                <span key={`${skill.term}-${skill.kind}`} className={`rf-chip ${skill.kind}`}>
                  {skill.term} · {skill.kind}
                  {skill.required ? "" : " · preferred"}
                </span>
              ))}
            </div>

            <div className="rf-dims">
              {report.dimensions.map((dim) => (
                <div key={dim.id}>
                  <button
                    type="button"
                    className="rf-dim"
                    aria-expanded={openDim === dim.id}
                    onClick={() => setOpenDim(openDim === dim.id ? null : dim.id)}
                  >
                    <h3>{dim.name}</h3>
                    <strong className={scoreClass(dim.score)}>
                      {dim.score}/{dim.max}
                    </strong>
                    <p>{dim.summary}</p>
                    <div className="rf-bar" aria-hidden="true">
                      <i style={{ width: `${(dim.score / dim.max) * 100}%` }} />
                    </div>
                  </button>
                  {openDim === dim.id && selectedDim ? (
                    <div className="rf-detail">
                      <h4>Evidence</h4>
                      <ul>
                        {selectedDim.evidence.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      {selectedDim.matched.length > 0 ? (
                        <>
                          <h4>Matched</h4>
                          <div className="rf-chips">
                            {selectedDim.matched.map((item) => (
                              <span key={item} className="rf-chip exact">
                                {item}
                              </span>
                            ))}
                          </div>
                        </>
                      ) : null}
                      {selectedDim.missing.length > 0 ? (
                        <>
                          <h4>Missing or weak</h4>
                          <div className="rf-chips">
                            {selectedDim.missing.map((item) => (
                              <span key={item} className="rf-chip missing">
                                {item}
                              </span>
                            ))}
                          </div>
                        </>
                      ) : null}
                      <h4>Suggestions</h4>
                      <ul>
                        {selectedDim.suggestions.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <section className="rf-rewrites">
              <h3>Rewritten bullets</h3>
              <p className="rf-status">
                Weak or generic lines, rewritten without invented statistics. Keep a placeholder until
                you can defend the number.
              </p>
              {report.bulletRewrites.length === 0 ? (
                <p>No weak bullets were flagged.</p>
              ) : (
                report.bulletRewrites.map((rewrite) => (
                  <article key={rewrite.before} className="rf-rewrite">
                    <small>Before</small>
                    <div>{rewrite.before}</div>
                    <small>After</small>
                    <div>{rewrite.after}</div>
                    <p className="rf-status">{rewrite.reason}</p>
                  </article>
                ))
              )}
            </section>

            <section className="rf-method">
              <h3>How the rubric works</h3>
              <p>{report.methodology}</p>
            </section>
          </section>
        ) : null}

        <section className="rf-history no-print">
          <h3>Saved analyses</h3>
          <p className="rf-status">
            Recent runs stay with this browser session so you can compare two resume versions against
            the same job description.
          </p>
          {history.length === 0 ? (
            <p>No saved evaluations yet.</p>
          ) : (
            <div className="rf-history-list">
              {history.map((item) => (
                <div key={item.id} className="rf-history-item">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(item.id)}
                    onChange={() => {
                      setCompareIds((current) => {
                        if (current.includes(item.id)) return current.filter((id) => id !== item.id);
                        if (current.length === 2) return [current[1], item.id];
                        return [...current, item.id];
                      });
                    }}
                    aria-label={`Select ${item.jobTitle} for comparison`}
                  />
                  <button type="button" className="rf-btn-ghost" onClick={() => void loadHistoryItem(item.id)}>
                    {item.overallScore}/100 · {item.jobTitle} · {formatWhen(item.createdAt)}
                  </button>
                  <span className={`rf-verdict-${item.verdict}`}>{item.verdictLabel}</span>
                </div>
              ))}
            </div>
          )}
          <div className="rf-actions">
            <button
              type="button"
              className="rf-btn-ghost"
              disabled={compareIds.length !== 2}
              onClick={() => void compareSelected()}
            >
              Compare selected
            </button>
            <button type="button" className="rf-btn-ghost" onClick={() => void clearHistory()}>
              Clear history
            </button>
          </div>
          {compareNote ? <div className="rf-delta">{compareNote}</div> : null}
        </section>
      </main>

      <footer className="rf-footer">
        <div className="rf-wrap">
          Built by Raji Ayatullah ·{" "}
          <a href="https://ayatullahraji.is-a.dev/" target="_blank" rel="noopener noreferrer">
            ayatullahraji.is-a.dev
          </a>
        </div>
      </footer>
    </div>
  );
}
