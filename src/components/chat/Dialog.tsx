import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "./i18n";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
};

export function Dialog({ open, onClose, title, icon, children }: Props) {
  const { t } = useT();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} className="chat-dialog">
      <div className="chat-dialog-body">
        <div className="chat-dialog-head">
          {icon}
          <h2 className="t-heading">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("chat.close")} className="chat-icon-btn ml-auto">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
