import { Check, Info, Pencil, Search, Settings, SquarePen, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { Conversation } from "@/lib/chat/types";
import { useT } from "./i18n";

type Props = {
  conversations: Conversation[];
  activeId: string | null;
  open: boolean;
  onClose: () => void;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onAbout: () => void;
  onSettings: () => void;
};

function Item({
  conv,
  active,
  onSelect,
  onRename,
  onDelete,
}: {
  conv: Conversation;
  active: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const { t } = useT();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(conv.title);

  if (editing) {
    const commit = () => {
      setEditing(false);
      onRename(title);
    };
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
        className="chat-history-item is-editing"
      >
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
          aria-label={t("chat.rename")}
          autoFocus
        />
        <button type="submit" aria-label={t("chat.rename")} className="chat-icon-btn">
          <Check size={16} />
        </button>
      </form>
    );
  }

  return (
    <div className={`chat-history-item ${active ? "is-active" : ""}`}>
      <button type="button" onClick={onSelect} className="chat-history-title" aria-current={active ? "true" : undefined}>
        {conv.title}
      </button>
      <div className="chat-history-actions">
        <button
          type="button"
          title={t("chat.rename")}
          aria-label={t("chat.rename")}
          onClick={() => {
            setTitle(conv.title);
            setEditing(true);
          }}
          className="chat-icon-btn"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          title={t("chat.delete")}
          aria-label={t("chat.delete")}
          onClick={() => confirm(t("chat.confirmDelete")) && onDelete()}
          className="chat-icon-btn is-danger"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}

export function Sidebar(props: Props) {
  const { t } = useT();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return props.conversations;
    return props.conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [props.conversations, query]);

  return (
    <>
      {props.open && <div className="chat-scrim" onClick={props.onClose} aria-hidden="true" />}
      <aside className={`chat-sidebar ${props.open ? "is-open" : ""}`} aria-label={t("chat.history")}>
        <div className="chat-sidebar-top">
          <button type="button" onClick={props.onNew} className="btn btn-secondary w-full">
            <SquarePen size={18} aria-hidden="true" />
            {t("chat.newChat")}
          </button>
          <button type="button" onClick={props.onClose} className="chat-icon-btn chat-sidebar-close" aria-label={t("chat.close")}>
            <X size={20} />
          </button>
        </div>

        <label className="chat-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("chat.search")}
            aria-label={t("chat.search")}
          />
        </label>

        <p className="chat-sidebar-label">{t("chat.history")}</p>
        <nav className="chat-history">
          {filtered.length === 0 ? (
            <p className="chat-history-empty">{t("chat.noConversations")}</p>
          ) : (
            filtered.map((c) => (
              <Item
                key={c.id}
                conv={c}
                active={c.id === props.activeId}
                onSelect={() => props.onSelect(c.id)}
                onRename={(title) => props.onRename(c.id, title)}
                onDelete={() => props.onDelete(c.id)}
              />
            ))
          )}
        </nav>

        <div className="chat-sidebar-foot">
          <button type="button" onClick={props.onSettings} className="chat-foot-btn">
            <Settings size={18} aria-hidden="true" /> {t("chat.settings")}
          </button>
          <button type="button" onClick={props.onAbout} className="chat-foot-btn">
            <Info size={18} aria-hidden="true" /> {t("chat.about")}
          </button>
        </div>
      </aside>
    </>
  );
}
