import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Loader2,
  MessageSquare,
} from "lucide-react";
import type {
  CompletedTurn,
  DebriefReport,
  InterviewConfig,
} from "../types/interview";

interface RubricReportViewProps {
  config: InterviewConfig;
  turns: CompletedTurn[];
  debrief: DebriefReport | null;
  isBusy: boolean;
  onGenerateDebrief: () => void;
  onBackToChat: () => void;
}

function buildMarkdownReport(
  config: InterviewConfig,
  turns: CompletedTurn[],
  debrief: DebriefReport | null
): string {
  const lines: string[] = [
    `# Mock Interview Report — ${config.level} ${config.role}`,
    `Format: ${config.style}`,
    "",
  ];

  if (debrief) {
    lines.push(
      `## Final Hiring Debrief`,
      `- Overall Score: ${debrief.overallScore}/100`,
      `- Recommendation: ${debrief.recommendation}`,
      `- Communication: ${debrief.categoryScores.communication}/100`,
      `- Role / Technical Depth: ${debrief.categoryScores.technicalOrRoleDepth}/100`,
      `- Problem Solving: ${debrief.categoryScores.problemSolving}/100`,
      `- Structure & Conciseness: ${debrief.categoryScores.structureAndConciseness}/100`,
      "",
      `### Executive Summary`,
      debrief.executiveSummary,
      "",
      `### Top Strengths`,
      ...debrief.topStrengths.map((s) => `- ${s}`),
      "",
      `### Priority Improvements`,
      ...debrief.priorityImprovements.map((s) => `- ${s}`),
      "",
      `### Recommended Practice Plan`,
      ...debrief.practicePlan.map((s, i) => `${i + 1}. ${s}`),
      ""
    );
  }

  lines.push(`## Question-by-Question Transcript & Critiques`);
  for (const turn of turns) {
    lines.push(
      `### Q${turn.questionNumber}: ${turn.topic} (${turn.feedback.score}/10 — ${turn.feedback.verdict})`,
      `**Question:** ${turn.question}`,
      `**Your Answer:** ${turn.answer}`,
      `**Strengths:** ${turn.feedback.strengths.join("; ")}`,
      `**To Sharpen:** ${turn.feedback.improvements.join("; ")}`,
      `**Stronger Phrasing:** ${turn.feedback.sampleUpgrade}`,
      ""
    );
  }

  return lines.join("\n");
}

export function RubricReportView({
  config,
  turns,
  debrief,
  isBusy,
  onGenerateDebrief,
  onBackToChat,
}: RubricReportViewProps) {
  const [copied, setCopied] = useState(false);

  if (turns.length === 0) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-2xl mx-auto my-8">
        <FileCheck2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No Evaluated Answers Yet
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
          Answer at least one question in the interview chatbox to see your live
          rubric scores, turn-by-turn critiques, and hiring debrief.
        </p>
        <button
          type="button"
          onClick={onBackToChat}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          Return to Chatbox
        </button>
      </section>
    );
  }

  const avgScore =
    turns.reduce((sum, t) => sum + t.feedback.score, 0) / turns.length;

  function handleCopyMarkdown() {
    const md = buildMarkdownReport(config, turns, debrief);
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadMarkdown() {
    const md = buildMarkdownReport(config, turns, debrief);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prepbench-${config.role.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const recDisplay = debrief
    ? debrief.recommendation === "Strong Hire" || debrief.recommendation === "Lean Hire"
      ? {
          icon: CheckCircle2,
          textColor: "text-emerald-700 dark:text-emerald-300",
          bgColor:
            "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800",
        }
      : {
          icon: AlertCircle,
          textColor: "text-amber-700 dark:text-amber-300",
          bgColor:
            "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800",
        }
    : null;

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {config.level} {config.role} · {config.style} · {turns.length} of{" "}
            {config.totalQuestions} questions answered
          </div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
            Interview Rubric &amp; Debrief
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Report
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .md
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={onGenerateDebrief}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Synthesizing Debrief...
              </>
            ) : (
              <>
                <FileCheck2 className="w-3.5 h-3.5" />
                {debrief ? "Refresh Final Debrief" : "Generate Final Debrief"}
              </>
            )}
          </button>
        </div>
      </div>

      {debrief && recDisplay && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Overall Committee Signal
                </div>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-4xl font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                    {debrief.overallScore}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400 font-mono">
                    / 100
                  </span>
                </div>
              </div>

              <div
                className={`mt-4 inline-flex items-center gap-2 px-3 py-1.5 border rounded-lg text-xs font-semibold w-fit ${recDisplay.bgColor} ${recDisplay.textColor}`}
              >
                <recDisplay.icon className="w-4 h-4" />
                <span>{debrief.recommendation}</span>
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Executive Summary
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {debrief.executiveSummary}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                {[
                  {
                    label: "Communication",
                    val: debrief.categoryScores.communication,
                  },
                  {
                    label: "Role Depth",
                    val: debrief.categoryScores.technicalOrRoleDepth,
                  },
                  {
                    label: "Problem Solving",
                    val: debrief.categoryScores.problemSolving,
                  },
                  {
                    label: "Structure",
                    val: debrief.categoryScores.structureAndConciseness,
                  },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                      <span>{metric.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {metric.val}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full"
                        style={{ width: `${metric.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Top Strengths
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
                {debrief.topStrengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Priority Gaps
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
                {debrief.priorityImprovements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Next Practice Plan
              </h3>
              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-decimal pl-4">
                {debrief.practicePlan.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Question-by-Question Evaluation
          </h2>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Session Mean: {avgScore.toFixed(1)} / 10
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {turns.map((turn) => (
            <div key={turn.questionNumber} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 font-semibold">
                    Q{turn.questionNumber}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{turn.topic}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{turn.feedback.verdict}</span>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  <span>Clarity {turn.feedback.clarityScore}</span>
                  <span>Depth {turn.feedback.technicalDepthScore}</span>
                  <span>Structure {turn.feedback.structureScore}</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Total {turn.feedback.score}/10
                  </span>
                </div>
              </div>

              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {turn.question}
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-lg p-3 leading-relaxed">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Your Answer:{" "}
                </span>
                {turn.answer}
              </div>

              {turn.feedback.sampleUpgrade && (
                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Stronger phrasing:{" "}
                  </span>
                  {turn.feedback.sampleUpgrade}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
