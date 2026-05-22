import { useState } from "react";
import { X } from "lucide-react";
import { DatestampPill } from "./DatestampPill";
import { accentHex, useCreateList, type ListAccent } from "@/hooks/useSavedLists";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated?: (listId: string) => void;
}

const ACCENTS: ListAccent[] = ["acid", "mixed", "sky"];

export function NewCollectionModal({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [accent, setAccent] = useState<ListAccent>("acid");
  const create = useCreateList();

  if (!open) return null;

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      const list = await create.mutateAsync({ name: trimmed, accent_color: accent });
      toast.success(`Created "${list.name}"`);
      setName("");
      setAccent("acid");
      onCreated?.(list.id);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create list");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="relative w-[320px] max-w-full"
        style={{
          background: "#0D1829",
          border: "2px solid rgba(255,255,255,0.07)",
          borderTop: "2px solid #e8ff00",
          padding: "24px",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 text-muted-foreground hover:text-foreground"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <DatestampPill>New Collection</DatestampPill>
        <h2 className="font-display italic font-black text-[24px] text-foreground mt-2 leading-tight">
          Name your collection.
        </h2>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. weekend with mom"
          autoFocus
          maxLength={40}
          className="w-full mt-4 px-3 py-2 font-serif text-[14px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          style={{
            background: "#040A14",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />

        <div className="mt-4 flex items-center gap-3">
          <span className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
            Accent
          </span>
          <div className="flex gap-2">
            {ACCENTS.map((a) => {
              const selected = accent === a;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAccent(a)}
                  aria-label={a}
                  className="rounded-full transition-colors"
                  style={{
                    width: 32,
                    height: 32,
                    background: accentHex[a],
                    border: `2px solid ${selected ? "#FFFFFF" : "transparent"}`,
                  }}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={submit}
            disabled={!name.trim() || create.isPending}
            className="w-full font-mono uppercase tracking-[0.14em] text-[12px] py-3 disabled:opacity-50"
            style={{
              background: "#e8ff00",
              color: "#000",
              border: "2px solid #e8ff00",
              boxShadow: "4px 4px 0 rgba(232,255,0,0.4)",
            }}
          >
            {create.isPending ? "Creating…" : "Create list"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full font-mono uppercase tracking-[0.14em] text-[11px] py-2 text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
