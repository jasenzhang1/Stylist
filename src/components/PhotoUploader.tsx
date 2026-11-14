"use client";
import { useRef, useState } from "react";
import { api, resizeImage } from "@/lib/client";

/** Pick one or many photos, shrink them in the browser, and POST each to `endpoint`. */
export default function PhotoUploader({
  endpoint,
  label,
  hint,
  onUploaded,
}: {
  endpoint: string;
  label: string;
  hint: string;
  onUploaded: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = Array.from(files);
    setBusy({ done: 0, total: list.length });
    for (const [i, f] of list.entries()) {
      try {
        const image = await resizeImage(f);
        await api(endpoint, { method: "POST", json: { image } });
        onUploaded();
      } catch (e) {
        setError(`${f.name}: ${(e as Error).message}`);
      }
      setBusy({ done: i + 1, total: list.length });
    }
    setBusy(null);
    if (input.current) input.current.value = "";
  }

  return (
    <div
      className="card flex flex-col items-center gap-3 border-dashed px-6 py-8 text-center"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void upload(e.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => void upload(e.target.files)}
      />
      <button className="btn" disabled={!!busy} onClick={() => input.current?.click()}>
        {busy ? `Uploading ${busy.done + 1 > busy.total ? busy.total : busy.done + 1} of ${busy.total}…` : label}
      </button>
      <p className="max-w-sm text-sm text-muted">{hint}</p>
      {error && <p className="text-sm text-accent">{error}</p>}
    </div>
  );
}
