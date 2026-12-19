import { Download, Settings, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { endpointOf, getModel } from "@/lib/chat/config";
import type { Conversation } from "@/lib/chat/types";
import { Dialog } from "./Dialog";
import { useT } from "./i18n";

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="chat-settings-row">
      <div>
        <div className="chat-settings-title">{title}</div>
        {hint && <div className="chat-settings-hint">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  modelId: string;
  conversations: Conversation[];
  onDeleteAll: () => void;
};

export function SettingsDialog({ open, onClose, modelId, conversations, onDeleteAll }: Props) {
  const { t } = useT();
  const count = conversations.length;

  const exportAll = () => {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkslyse-conversations-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onClose={onClose} title={t("chat.settings")} icon={<Settings size={22} className="text-accent" />}>
      <div className="chat-settings">
        <Row
          title={t("chat.exportTitle")}
          hint={
            count > 1
              ? t("chat.conversationCountN", { n: count })
              : count === 1
                ? t("chat.conversationCount1")
                : t("chat.conversationCount0")
          }
        >
          <button type="button" onClick={exportAll} disabled={!count} className="btn btn-secondary">
            <Download size={17} aria-hidden="true" /> {t("chat.exportButton")}
          </button>
        </Row>
        <Row title={t("chat.deleteAllTitle")} hint={t("chat.deleteAllHint")}>
          <button
            type="button"
            onClick={() => confirm(t("chat.confirmDeleteAll")) && onDeleteAll()}
            disabled={!count}
            className="btn chat-btn-danger"
          >
            <Trash2 size={17} aria-hidden="true" /> {t("chat.deleteAllButton")}
          </button>
        </Row>
        <Row title={t("chat.endpoint")} hint={t("chat.endpointHint")}>
          <code className="chat-endpoint">{endpointOf(getModel(modelId))}</code>
        </Row>
      </div>
    </Dialog>
  );
}
