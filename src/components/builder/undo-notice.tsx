import { Undo2, X } from "lucide-react";
import { useId } from "react";
import { common } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";

interface Props {
  message: string;
  /** Nach einer eigenen Aktion bekommt «Rückgängig» den Fokus. */
  focus: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Bleibt stehen, bis man rückgängig macht, sie schliesst oder den Build anders ändert. */
export function UndoNotice({ message, focus, onUndo, onDismiss }: Props) {
  const id = useId();
  return (
    <div className="my-2 flex flex-wrap items-center gap-2 rounded-control border border-line-strong bg-raised py-1 pr-1 pl-3">
      <p id={id} className="min-w-0 flex-[1_1_8rem] py-1 text-sm">
        {message}
      </p>
      <div className="ml-auto flex gap-1">
        <button type="button" className="btn scroll-mt-24" autoFocus={focus} aria-describedby={id} onClick={onUndo}>
          <Undo2 aria-hidden size={16} strokeWidth={1.5} />
          {builder.undo}
        </button>
        <button type="button" className="btn w-11 px-0!" aria-label={common.close} onClick={onDismiss}>
          <X aria-hidden size={16} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
