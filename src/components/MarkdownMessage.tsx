import { useState } from "react";
import type { ReactNode } from "react";
import { Check, Copy } from "lucide-react";

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-200/80 dark:bg-slate-900/90 text-violet-800 dark:text-cyan-300 font-mono text-[0.85em] border border-slate-300/60 dark:border-slate-700/70"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return token;
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700/80 bg-slate-900 text-slate-100">
      <div className="px-3.5 py-1.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-sm leading-relaxed break-words">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const language =
            firstNewline !== -1 ? inner.slice(0, firstNewline).trim() : "";
          const code =
            firstNewline !== -1
              ? inner.slice(firstNewline + 1).replace(/\n$/, "")
              : inner.trim();
          return <CodeBlock key={segIdx} language={language} code={code} />;
        }

        const lines = segment.split("\n");
        const blocks: ReactNode[] = [];
        let listItems: string[] = [];
        let orderedItems: string[] = [];

        const flushLists = (keyPrefix: string) => {
          if (listItems.length > 0) {
            blocks.push(
              <ul
                key={`${keyPrefix}-ul`}
                className="list-disc pl-5 space-y-1 my-1.5"
              >
                {listItems.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ul>
            );
            listItems = [];
          }
          if (orderedItems.length > 0) {
            blocks.push(
              <ol
                key={`${keyPrefix}-ol`}
                className="list-decimal pl-5 space-y-1 my-1.5"
              >
                {orderedItems.map((item, i) => (
                  <li key={i}>{renderInline(item)}</li>
                ))}
              </ol>
            );
            orderedItems = [];
          }
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();
          const key = `${segIdx}-${lineIdx}`;

          if (!trimmed) {
            flushLists(key);
            return;
          }

          if (trimmed.startsWith("### ")) {
            flushLists(key);
            blocks.push(
              <h4
                key={key}
                className="text-sm font-semibold text-slate-950 dark:text-white pt-1"
              >
                {renderInline(trimmed.slice(4))}
              </h4>
            );
            return;
          }

          if (trimmed.startsWith("## ")) {
            flushLists(key);
            blocks.push(
              <h3
                key={key}
                className="text-base font-semibold text-slate-950 dark:text-white pt-1.5"
              >
                {renderInline(trimmed.slice(3))}
              </h3>
            );
            return;
          }

          if (trimmed.startsWith("# ")) {
            flushLists(key);
            blocks.push(
              <h2
                key={key}
                className="text-lg font-semibold text-slate-950 dark:text-white pt-1.5"
              >
                {renderInline(trimmed.slice(2))}
              </h2>
            );
            return;
          }

          if (/^[-*]\s+/.test(trimmed)) {
            if (orderedItems.length > 0) flushLists(key);
            listItems.push(trimmed.replace(/^[-*]\s+/, ""));
            return;
          }

          if (/^\d+\.\s+/.test(trimmed)) {
            if (listItems.length > 0) flushLists(key);
            orderedItems.push(trimmed.replace(/^\d+\.\s+/, ""));
            return;
          }

          flushLists(key);
          blocks.push(<p key={key}>{renderInline(trimmed)}</p>);
        });

        flushLists(`${segIdx}-end`);
        return <div key={segIdx} className="space-y-1.5">{blocks}</div>;
      })}
    </div>
  );
}
