import { ArrowUpRight, History, Trash2 } from "lucide-react";
import type { SavedSession } from "../types/interview";

interface HistoryViewProps {
  sessions: SavedSession[];
  onLoadSession: (session: SavedSession) => void;
  onDeleteSession: (id: string) => void;
  onStartNew: () => void;
}

export function HistoryView({
  sessions,
  onLoadSession,
  onDeleteSession,
  onStartNew,
}: HistoryViewProps) {
  if (sessions.length === 0) {
    return (
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-2xl mx-auto my-8">
        <History className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No Saved Sessions Yet
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
          Completed and active mock interviews are saved automatically in your
          browser so you can revisit feedback and track score progression.
        </p>
        <button
          type="button"
          onClick={onStartNew}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
        >
          Start First Mock Interview
        </button>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Saved Interview Sessions
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Stored locally in this browser · {sessions.length}{" "}
            {sessions.length === 1 ? "session" : "sessions"}
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {sessions.map((session) => {
          const avg =
            session.turns.length > 0
              ? session.turns.reduce((s, t) => s + t.feedback.score, 0) /
                session.turns.length
              : null;

          const dateLabel = new Date(session.createdAt).toLocaleDateString(
            undefined,
            {
              month: "short",
              day: "numeric",
              year: "numeric",
            }
          );

          return (
            <div
              key={session.id}
              className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {session.config.level} {session.config.role}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span>{session.config.style}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dateLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {session.turns.length}/{session.config.totalQuestions} answered
                  </span>
                  {avg !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                        Avg {avg.toFixed(1)}/10
                      </span>
                    </>
                  )}
                  {session.debrief && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-teal-800 dark:text-teal-300">
                        {session.debrief.recommendation} ({session.debrief.overallScore}/100)
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadSession(session)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open Session
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSession(session.id)}
                  aria-label="Delete saved session"
                  className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
