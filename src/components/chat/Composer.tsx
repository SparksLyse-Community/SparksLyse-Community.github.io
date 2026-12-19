import { ArrowUp, Image, Mic, Paperclip } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "./i18n";

type Props = {
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  focusKey: string | null;
  /** Sélecteur de modèle, à gauche de la barre d'outils. */
  model?: ReactNode;
  /** Éléments à droite sous la zone de saisie (jauge, neige). */
  children?: ReactNode;
};

export function Composer({ streaming, onSend, onStop, focusKey, model, children }: Props) {
  const { t } = useT();
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, [focusKey]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const submit = () => {
    if (streaming || !text.trim()) return;
    onSend(text);
    setText("");
  };

  return (
    <div className="chat-composer">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="composer-card">
          <label className="sr-only" htmlFor="composer-input">
            {t("chat.promptLabel")}
          </label>
          <textarea
            id="composer-input"
            ref={ref}
            value={text}
            rows={1}
            autoComplete="off"
            placeholder={t("chat.promptPlaceholder")}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
          />

          <div className="composer-toolbar">
            <div className="composer-tools">
              {model}
              <button className="tool-icon" type="button" title={t("future")} disabled>
                <Paperclip aria-hidden="true" />
              </button>
              <button className="tool-icon" type="button" title={t("future")} disabled>
                <Image aria-hidden="true" />
              </button>
              <button className="tool-icon" type="button" title={t("future")} disabled>
                <Mic aria-hidden="true" />
              </button>
            </div>

            {streaming ? (
              <button className="send-btn is-stop" type="button" onClick={onStop} aria-label={t("chat.stop")} title={t("chat.stop")}>
                <span className="stop-icon" aria-hidden="true" />
              </button>
            ) : (
              <button className="send-btn" type="submit" aria-label={t("chat.send")} disabled={!text.trim()}>
                <ArrowUp className="send-icon" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </form>

      <div className="composer-hint">
        <span className="composer-hint-keys">{t("chat.composerHint")}</span>
        <div className="composer-hint-side">{children}</div>
      </div>
    </div>
  );
}
