import { useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  buildAppPromptForAIStudio,
  buildSystemPromptForAIStudio,
} from "../data/presets";
import type { InterviewConfig } from "../types/interview";

interface PromptViewProps {
  config: InterviewConfig;
}

export function PromptView({ config }: PromptViewProps) {
  const [copiedKey, setCopiedKey] = useState<"system" | "app" | null>(null);

  const systemPrompt = buildSystemPromptForAIStudio(config);
  const appPrompt = buildAppPromptForAIStudio(config);

  function copyBlock(key: "system" | "app", text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Google AI Studio Prompts
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Prompts below dynamically reflect your selected track ({config.level}{" "}
          {config.role} · {config.style} · {config.totalQuestions} questions).
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              01. Chatbox System Instruction (Google AI Studio Chat Prompt)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Paste into the System Instructions field of a Google AI Studio Chat
              prompt to run the mock interviewer directly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyBlock("system", systemPrompt)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedKey === "system" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy System Prompt
              </>
            )}
          </button>
        </div>

        <pre className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {systemPrompt}
        </pre>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              02. Full App Build Prompt (Google AI Studio Build)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Use this prompt in Google AI Studio Build to generate or customize an
              interactive AI Interview Chatbox web application.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyBlock("app", appPrompt)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedKey === "app" ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy App Prompt
              </>
            )}
          </button>
        </div>

        <pre className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {appPrompt}
        </pre>
      </div>
    </section>
  );
}
