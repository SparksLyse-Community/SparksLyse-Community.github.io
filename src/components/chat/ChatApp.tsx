import { ChevronDown, Menu, Snowflake } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslations as translationsFor, type Lang } from "@/i18n/ui";
import { contextBudget, getModel, MODELS } from "@/lib/chat/config";
import { buildContext } from "@/lib/chat/context";
import { useChat } from "@/lib/chat/useChat";
import { AboutDialog } from "./AboutDialog";
import { Composer } from "./Composer";
import { ChatI18n, useT } from "./i18n";
import { Message } from "./Message";
import { SettingsDialog } from "./SettingsDialog";
import { Sidebar } from "./Sidebar";
import { isSnowSeason, startSnow } from "./snow";

function ModelSelect({ value, onChange, disabled }: { value: string; onChange: (id: string) => void; disabled: boolean }) {
  const { t } = useT();
  return (
    <label className="chat-model">
      <span className="sr-only">{t("chat.model")}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        {MODELS.map((m) => (
          <option key={m.id} value={m.id} disabled={!m.available}>
            {m.name}
            {m.available ? "" : ` (${t("chat.soon")})`}
          </option>
        ))}
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </label>
  );
}

function ContextGauge({ used, budget, dropped }: { used: number; budget: number; dropped: number }) {
  const { t } = useT();
  const ratio = Math.min(1, used / budget);
  const hint = [t("chat.contextHint", { used, budget }), dropped ? t("chat.contextDropped", { dropped }) : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="chat-gauge" title={hint} data-level={dropped ? "over" : ratio > 0.75 ? "high" : "ok"}>
      <span className="chat-gauge-label">{t("chat.context")}</span>
      <div className="chat-gauge-track">
        <div style={{ width: `${ratio * 100}%` }} />
      </div>
      <span className="tabular-nums">
        {used}/{budget}
      </span>
    </div>
  );
}

function useHour() {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    // Met à jour la salutation si la page reste ouverte au changement d'heure.
    const id = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(id);
  }, []);
  return hour;
}

function Welcome({ onPick }: { onPick: (text: string) => void }) {
  const { t } = useT();
  const hour = useHour();
  const greeting =
    hour >= 5 && hour < 12 ? t("chat.greetMorning") : hour >= 12 && hour < 18 ? t("chat.greetAfternoon") : t("chat.greetEvening");
  const suggestions = [t("chat.suggestion1"), t("chat.suggestion2"), t("chat.suggestion3"), t("chat.suggestion4")];

  return (
    <div className="chat-welcome">
      <h1 className="t-title">
        {greeting}, {t("chat.welcomeIam")} <span className="text-ink-mute">SparksLyse</span>
      </h1>
      <p className="t-lead">{t("chat.welcomeText")}</p>
      <ul className="chat-suggestions" aria-label={t("chat.suggestionsLabel")}>
        {suggestions.map((s) => (
          <li key={s}>
            <button type="button" onClick={() => onPick(s)}>
              <span className="spark" aria-hidden="true" />
              {s}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SnowToggle({ clipRef }: { clipRef: RefObject<HTMLElement | null> }) {
  const { t } = useT();
  const [season] = useState(isSnowSeason);
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!on) return;
    return startSnow(() => clipRef.current);
  }, [on, clipRef]);

  if (!season) return null;
  return (
    <button type="button" className="clear-btn snow-btn" aria-pressed={on} onClick={() => setOn((v) => !v)}>
      <Snowflake size={14} strokeWidth={1.5} aria-hidden="true" />
      {t("chat.snow")}
    </button>
  );
}

type Props = { lang: Lang; privacyHref: string };

export default function ChatApp({ lang, privacyHref }: Props) {
  const value = useMemo(() => ({ lang, t: translationsFor(lang) }), [lang]);
  return (
    <ChatI18n.Provider value={value}>
      <App privacyHref={privacyHref} />
    </ChatI18n.Provider>
  );
}

function App({ privacyHref }: { privacyHref: string }) {
  const { t } = useT();
  const chat = useChat({
    emptyReply: t("chat.emptyReply"),
    tooManyTools: t("chat.tooManyTools"),
    unknownTool: t("chat.unknownTool"),
    badArgs: t("chat.badArgs"),
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const queryHandled = useRef(false);

  const messages = chat.active?.messages ?? [];
  const currentModelId = chat.active?.modelId ?? chat.modelId;
  const budget = contextBudget(getModel(currentModelId));
  const ctx = budget ? buildContext(messages, budget) : null;

  // Suit le flux tant que l'utilisateur n'a pas remonté la conversation.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    stickRef.current = true;
  }, [chat.active?.id]);

  // `?q=...` (formulaire de la page d'accueil) : envoie la question une fois l'historique chargé.
  useEffect(() => {
    if (!chat.loaded || queryHandled.current) return;
    queryHandled.current = true;
    const query = new URLSearchParams(window.location.search).get("q")?.trim();
    if (!query) return;
    window.history.replaceState({}, "", window.location.pathname);
    chat.send(query);
  }, [chat.loaded, chat.send]);

  const closeOnMobile = () => setSidebarOpen(false);

  return (
    <div className="chat-app">
      <Sidebar
        conversations={chat.conversations}
        activeId={chat.active?.id ?? null}
        open={sidebarOpen}
        onClose={closeOnMobile}
        onNew={() => {
          chat.newChat();
          closeOnMobile();
        }}
        onSelect={(id) => {
          chat.select(id);
          closeOnMobile();
        }}
        onRename={chat.rename}
        onDelete={chat.remove}
        onAbout={() => setAboutOpen(true)}
        onSettings={() => setSettingsOpen(true)}
      />

      <section className="chat-main" aria-label={t("chat.title")}>
        <div className="chat-mobilebar">
          <button type="button" onClick={() => setSidebarOpen(true)} className="chat-foot-btn" aria-label={t("chat.menu")}>
            <Menu size={18} aria-hidden="true" /> {t("chat.history")}
          </button>
        </div>

        <div
          ref={scrollRef}
          className="chat-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          onScroll={(e) => {
            const el = e.currentTarget;
            stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          onPointerMove={(e) => {
            const bubble = (e.target as HTMLElement | null)?.closest<HTMLElement>(".msg-bubble");
            if (!bubble) return;
            const rect = bubble.getBoundingClientRect();
            bubble.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
            bubble.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
          }}
        >
          {messages.length === 0 ? (
            <Welcome onPick={chat.send} />
          ) : (
            <div className="chat-thread">
              {messages.map((m, i) => (
                <Message
                  key={m.id}
                  message={m}
                  isLast={i === messages.length - 1}
                  streaming={chat.streaming}
                  onRegenerate={chat.regenerate}
                  onEdit={(text) => chat.editAndResend(m.id, text)}
                />
              ))}
            </div>
          )}
        </div>

        <Composer
          streaming={chat.streaming}
          onSend={(text) => {
            stickRef.current = true;
            chat.send(text);
          }}
          onStop={chat.stop}
          focusKey={chat.active?.id ?? null}
          model={
            <ModelSelect value={currentModelId} onChange={chat.setModelId} disabled={!!chat.active || chat.streaming} />
          }
        >
          {ctx && messages.length > 0 && <ContextGauge used={ctx.usedTokens} budget={ctx.budget} dropped={ctx.dropped} />}
          <SnowToggle clipRef={scrollRef} />
        </Composer>
        <p className="privacy-note">
          {t("chat.privacyNote")} <a href={privacyHref}>{t("chat.privacyPolicy")}</a>
        </p>
      </section>

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        modelId={currentModelId}
        conversations={chat.conversations}
        onDeleteAll={chat.removeAll}
      />
    </div>
  );
}
