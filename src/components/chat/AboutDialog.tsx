import { ExternalLink } from "lucide-react";
import { LINKS, MODELS } from "@/lib/chat/config";
import { Dialog } from "./Dialog";
import { useT } from "./i18n";

export function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useT();

  const links: [string, string][] = [
    ["GitHub", LINKS.github],
    ["Hugging Face", LINKS.huggingface],
    [t("chat.linkTraining"), LINKS.training],
    [t("chat.linkSource"), LINKS.source],
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="SparksLyse Community"
      icon={<img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width={32} height={32} className="size-8" />}
    >
      <p className="chat-about-text">{t("chat.aboutIntro")}</p>
      <p className="chat-about-text">{t("chat.aboutStatus")}</p>

      <h3 className="chat-about-heading">{t("chat.models")}</h3>
      <div className="chat-table-wrap">
        <table className="chat-table">
          <thead>
            <tr>
              <th>{t("chat.model")}</th>
              <th className="num">{t("chat.params")}</th>
              <th className="num">{t("chat.contextCol")}</th>
              <th className="num">{t("chat.vocab")}</th>
            </tr>
          </thead>
          <tbody>
            {MODELS.map((m) => (
              <tr key={m.id}>
                <td>
                  {m.url ? (
                    <a href={m.url} target="_blank" rel="noreferrer" className="link">
                      {m.name}
                    </a>
                  ) : (
                    <span className="font-medium">{m.name}</span>
                  )}
                  {!m.available && <span className="chat-badge">{t("chat.soon")}</span>}
                  <div className="chat-table-desc">{m.description[lang]}</div>
                </td>
                <td className="num">{m.params ?? "—"}</td>
                <td className="num">{m.contextTokens ?? "—"}</td>
                <td className="num">{m.vocab ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="chat-about-meta">
        <div>
          <dt>{t("chat.license")}</dt>
          <dd>Apache 2.0</dd>
        </div>
        <div>
          <dt>{t("chat.languages")}</dt>
          <dd>Français, English</dd>
        </div>
      </dl>

      <h3 className="chat-about-heading">{t("chat.links")}</h3>
      <ul className="chat-about-links">
        {links.map(([label, href]) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noreferrer" className="link">
              {label} <ExternalLink size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
