import type { AnalysisReport } from "./types";

export function reportToMarkdown(report: AnalysisReport): string {
  const lines: string[] = [
    `# RoleFit evaluation`,
    ``,
    `**${report.verdictLabel}** · ${report.overallScore}/100`,
    ``,
    report.summary,
    ``,
    `Target: ${report.meta.jdTitle}`,
    `Resume: ${report.meta.resumeTitle ?? "Untitled"}`,
    `Generated: ${report.createdAt}`,
    ``,
    `## Rubric`,
    ``,
  ];

  for (const dim of report.dimensions) {
    lines.push(`### ${dim.name} — ${dim.score}/${dim.max}`);
    lines.push(``);
    lines.push(dim.summary);
    lines.push(``);
    for (const item of dim.evidence) lines.push(`- ${item}`);
    if (dim.missing.length > 0) {
      lines.push(`- Gaps: ${dim.missing.join(", ")}`);
    }
    if (dim.suggestions.length > 0) {
      lines.push(`- Suggestions: ${dim.suggestions.join(" ")}`);
    }
    lines.push(``);
  }

  lines.push(`## Skill matches`);
  lines.push(``);
  for (const skill of report.skills) {
    const extra = skill.related ? ` (via ${skill.related})` : "";
    lines.push(`- ${skill.term}: ${skill.kind}${extra}${skill.required ? " · required" : " · preferred"}`);
  }
  lines.push(``);
  lines.push(`## Bullet rewrites`);
  lines.push(``);
  if (report.bulletRewrites.length === 0) {
    lines.push(`No weak bullets were flagged for rewrite.`);
  } else {
    for (const rewrite of report.bulletRewrites) {
      lines.push(`- Before: ${rewrite.before}`);
      lines.push(`  After: ${rewrite.after}`);
      lines.push(`  Why: ${rewrite.reason}`);
      lines.push(``);
    }
  }
  lines.push(`## Method`);
  lines.push(``);
  lines.push(report.methodology);
  lines.push(``);
  lines.push(`Built by Raji Ayatullah · ayatullahraji.is-a.dev`);
  return lines.join("\n");
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  triggerDownload(filename, blob);
}

export function downloadText(filename: string, text: string, type = "text/markdown") {
  const blob = new Blob([text], { type });
  triggerDownload(filename, blob);
}

function triggerDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
