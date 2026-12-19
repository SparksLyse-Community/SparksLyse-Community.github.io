import { Check, ChevronDown, Copy, Pencil, RefreshCw, TriangleAlert } from "lucide-react";
import { memo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { TOOLS, stringify, truncate } from "@/lib/chat/tools";
import type { ChatMessage, ToolRun } from "@/lib/chat/types";
import { useT } from "./i18n";

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = (text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return { copied, copy };
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node)
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  return "";
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const { t } = useT();
  const { copied, copy } = useCopy();
  const child = Array.isArray(children) ? children[0] : children;
  const className: string =
    (child && typeof child === "object" && "props" in child && (child.props as { className?: string }).className) || "";
  const lang = /language-(\w+)/.exec(className)?.[1] ?? "";
  return (
    <div className="chat-code">
      <div className="chat-code-head">
        <span>{lang || "code"}</span>
        <button type="button" onClick={() => copy(textOf(children))} className="chat-code-copy">
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? t("chat.copied") : t("chat.copy")}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

const Markdown = memo(function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeHighlight, { detect: true }]]}
      components={{
        pre: CodeBlock,
        a: (props) => <a {...props} target="_blank" rel="noreferrer" />,
      }}
    >
      {text}
    </ReactMarkdown>
  );
});

function ActionButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className="chat-icon-btn">
      {children}
    </button>
  );
}

function ToolCard({ tool }: { tool: ToolRun }) {
  const { t, lang } = useT();
  const label = TOOLS[tool.name]?.label[lang] ?? tool.name;

  let args: unknown = tool.args;
  try {
    args = JSON.parse(tool.args);
  } catch {}
  const values = args && typeof args === "object" ? Object.values(args as object) : [args];
  const preview = truncate(values.map((v) => stringify(v)).join(", "), 48);

  return (
    <details className="tool-card" data-status={tool.status}>
      <summary>
        <span className="tool-status" aria-hidden="true" />
        <span className="tool-title">
          {t("chat.toolUsing")} · {label}
        </span>
        <span className="tool-preview">{preview}</span>
        <ChevronDown className="tool-chevron" aria-hidden="true" />
      </summary>
      <div className="tool-body">
        <div>
          <span className="tool-label">{t("chat.toolArgs")}</span>
          <pre>{stringify(args, true)}</pre>
        </div>
        {tool.display !== undefined && (
          <div className="tool-result">
            <span className="tool-label">{t("chat.toolResult")}</span>
            <pre>{tool.display}</pre>
          </div>
        )}
      </div>
    </details>
  );
}

type Props = {
  message: ChatMessage;
  isLast: boolean;
  streaming: boolean;
  onRegenerate: () => void;
  onEdit: (text: string) => void;
};

export function Message({ message, isLast, streaming, onRegenerate, onEdit }: Props) {
  const { t } = useT();
  const { copied, copy } = useCopy();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const isUser = message.role === "user";
  const live = isLast && streaming && !isUser;
  const copyLabel = copied ? t("chat.copied") : t("chat.copy");
  const copyIcon = copied ? <Check size={17} /> : <Copy size={17} />;

  if (isUser) {
    return (
      <div className="msg user">
        {editing ? (
          <div className="msg-edit">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEditing(false);
              }}
              rows={Math.min(10, draft.split("\n").length + 1)}
              aria-label={t("chat.edit")}
              autoFocus
            />
            <div className="msg-edit-actions">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraft(message.content);
                }}
                className="btn btn-secondary"
              >
                {t("chat.cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  onEdit(draft);
                }}
                className="btn btn-primary"
              >
                {t("chat.save")}
              </button>
            </div>
          </div>
        ) : (
          <div className="msg-bubble">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        )}
        {!editing && (
          <div className="msg-actions">
            <ActionButton label={copyLabel} onClick={() => copy(message.content)}>
              {copyIcon}
            </ActionButton>
            {!streaming && (
              <ActionButton
                label={t("chat.edit")}
                onClick={() => {
                  setDraft(message.content);
                  setEditing(true);
                }}
              >
                <Pencil size={17} />
              </ActionButton>
            )}
          </div>
        )}
      </div>
    );
  }

  const steps = message.steps ?? [];
  const pending = live && !message.content && steps.every((s) => s.tools.every((tool) => tool.status !== "running"));

  return (
    <div className={`msg assistant ${live ? "is-live" : ""}`}>
      {steps.map((step, i) => (
        <div key={i} className="msg-steps">
          {step.content.trim() && (
            <div className="msg-bubble">
              <div className="chat-prose">
                <Markdown text={step.content} />
              </div>
            </div>
          )}
          {step.tools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      ))}

      {(message.content || pending) && (
        <div className={`msg-bubble ${pending ? "is-pending" : ""}`}>
          {message.content ? (
            <div className="chat-prose">
              <Markdown text={message.content} />
            </div>
          ) : (
            <span className="msg-thinking" aria-hidden="true" />
          )}
        </div>
      )}

      {message.error && (
        <div className="msg-error" role="alert">
          <TriangleAlert size={18} aria-hidden="true" />
          <span>
            {t("chat.errorPrefix")} {message.error}
          </span>
        </div>
      )}

      {!live && (
        <div className={`msg-actions ${isLast ? "is-visible" : ""}`}>
          {message.content && (
            <ActionButton label={copyLabel} onClick={() => copy(message.content)}>
              {copyIcon}
            </ActionButton>
          )}
          {isLast && !streaming && (
            <ActionButton label={message.error ? t("chat.retry") : t("chat.regenerate")} onClick={onRegenerate}>
              <RefreshCw size={17} />
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}
