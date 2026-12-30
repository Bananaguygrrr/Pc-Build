"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { clearSettings } from "@/components/settings";
import { legal } from "@/i18n/de/legal";

export function DeleteData() {
  const [deleted, setDeleted] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn text-ink"
        onClick={() => {
          clearSettings();
          setDeleted(true);
        }}
      >
        <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
        {legal.privacy.delete}
      </button>
      <p role="status" className="text-sm text-ink">
        {deleted && legal.privacy.deleted}
      </p>
    </div>
  );
}
