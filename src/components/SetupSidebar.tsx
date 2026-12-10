import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  MessageSquare,
  Moon,
  Play,
  RotateCcw,
  Search,
  Sun,
  Trash2,
} from "lucide-react";
import {
  EXPERIENCE_LEVELS,
  INTERVIEW_STYLES,
  PRESET_ROLES,
  QUESTION_COUNTS,
} from "../data/presets";
import type { InterviewConfig, SavedSession, ThemeMode } from "../types/interview";

interface SetupSidebarProps {
  config: InterviewConfig;
  onChangeConfig: (next: InterviewConfig) => void;
  sessionStarted: boolean;
  sessionCompleted: boolean;
  currentQuestionNumber: number;
  answeredCount: number;
  averageScore: number | null;
  elapsedSeconds: number;
  isBusy: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  savedSessions: SavedSession[];
  activeSessionId: string;
  onLoadSession: (session: SavedSession) => void;
  onClearHistory: () => void;
  onStartInterview: () => void;
  onGenerateDebrief: () => void;
  onResetSession: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SetupSidebar({
  config,
  onChangeConfig,
  sessionStarted,
  sessionCompleted,
  currentQuestionNumber,
  answeredCount,
  averageScore,
  elapsedSeconds,
  isBusy,
  theme,
  onToggleTheme,
  savedSessions,
  activeSessionId,
  onLoadSession,
  onClearHistory,
  onStartInterview,
  onGenerateDebrief,
  onResetSession,
}: SetupSidebarProps) {
  const [showJdInput, setShowJdInput] = useState(Boolean(config.jobDescription));
  const [historyQuery, setHistoryQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const isCustomRole = !PRESET_ROLES.includes(config.role);

  const filteredSessions = savedSessions.filter((s) => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return true;
    const title = `${s.config.level} ${s.config.role} ${s.config.style}`.toLowerCase();
    const firstMsg = s.messages[0]?.text.toLowerCase() || "";
    return title.includes(q) || firstMsg.includes(q);
  });

  return (
    <aside className="w-full lg:w-[300px] shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-5 h-fit">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Interview Setup
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {sessionStarted
              ? "Session active · settings locked"
              : "Tailor role, depth, and format"}
          </p>
        </div>
        {sessionStarted && (
          <button
            type="button"
            onClick={onResetSession}
            disabled={isBusy}
            title="Reset interview setup"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {sessionStarted && (
        <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Progress
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {Math.min(currentQuestionNumber, config.totalQuestions)}/
              {config.totalQuestions}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Avg Score
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {averageScore !== null ? `${averageScore.toFixed(1)}/10` : "—"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Time
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums mt-0.5">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label
            htmlFor="role-select"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Target Role
          </label>
          <select
            id="role-select"
            disabled={sessionStarted || isBusy}
            value={isCustomRole ? "__custom__" : config.role}
            onChange={(e) => {
              const val = e.target.value;
              onChangeConfig({
                ...config,
                role: val === "__custom__" ? "" : val,
              });
            }}
            className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white dark:focus:bg-slate-800 disabled:opacity-60"
          >
            {PRESET_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
            <option value="__custom__">Custom role...</option>
          </select>

          {isCustomRole && (
            <input
              type="text"
              disabled={sessionStarted || isBusy}
              value={config.role}
              onChange={(e) =>
                onChangeConfig({ ...config, role: e.target.value })
              }
              placeholder="e.g., Solutions Architect"
              className="mt-2 w-full h-10 px-3 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
            />
          )}
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Experience Level
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {EXPERIENCE_LEVELS.map((level) => {
              const active = config.level === level;
              return (
                <button
                  key={level}
                  type="button"
                  disabled={sessionStarted || isBusy}
                  onClick={() => onChangeConfig({ ...config, level })}
                  className={`py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Interview Format
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {INTERVIEW_STYLES.map((style) => {
              const active = config.style === style;
              return (
                <button
                  key={style}
                  type="button"
                  disabled={sessionStarted || isBusy}
                  onClick={() => onChangeConfig({ ...config, style })}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  {style}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Questions per Session
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {QUESTION_COUNTS.map((count) => {
              const active = config.totalQuestions === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={sessionStarted || isBusy}
                  onClick={() =>
                    onChangeConfig({ ...config, totalQuestions: count })
                  }
                  className={`py-1.5 px-2 text-xs font-medium font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  {count} Qs
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowJdInput((v) => !v)}
            className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <span>Job description or focus notes</span>
            {showJdInput ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showJdInput && (
            <textarea
              rows={3}
              disabled={sessionStarted || isBusy}
              value={config.jobDescription}
              onChange={(e) =>
                onChangeConfig({ ...config, jobDescription: e.target.value })
              }
              placeholder="Optional: paste key requirements, stack, or leadership themes..."
              className="mt-1.5 w-full p-2.5 text-xs leading-relaxed bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white dark:focus:bg-slate-800 resize-none disabled:opacity-60"
            />
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
        {!sessionStarted ? (
          <button
            type="button"
            disabled={isBusy || !config.role.trim()}
            onClick={onStartInterview}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            Start Mock Interview
          </button>
        ) : (
          <button
            type="button"
            disabled={isBusy || answeredCount === 0}
            onClick={onGenerateDebrief}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
              sessionCompleted
                ? "text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                : "text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            {sessionCompleted ? "View Hiring Debrief" : "End & Get Debrief"}
          </button>
        )}
      </div>

      {/* Recent Conversations Search & List */}
      {savedSessions.length > 0 && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Recent History
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {savedSessions.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full h-8 pl-8 pr-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
            {filteredSessions.slice(0, 8).map((s) => {
              const isCurrent = s.id === activeSessionId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onLoadSession(s)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">
                    {s.config.level} {s.config.role}
                  </span>
                </button>
              );
            })}
            {filteredSessions.length === 0 && (
              <div className="text-xs text-slate-400 py-2 text-center">
                No matching conversations
              </div>
            )}
          </div>
        </div>
      )}

      {/* Workspace Appearance & Clear Controls */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            {theme === "dark" ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            {theme === "dark" ? "Dark" : "Light"}
          </span>
        </button>

        {savedSessions.length > 0 && (
          <div className="flex items-center justify-between">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full flex items-center gap-2 px-2 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Chat History</span>
              </button>
            ) : (
              <div className="w-full flex items-center justify-between gap-2 px-2 py-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg text-xs">
                <span className="text-rose-800 dark:text-rose-200 font-medium">
                  Clear all?
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="px-2 py-1 bg-rose-600 text-white rounded text-[11px] font-medium hover:bg-rose-700 cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
