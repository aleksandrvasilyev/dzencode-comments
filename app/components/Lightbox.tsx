import { useEffect, useState } from "react";

export interface LightboxSource {
  kind: "image" | "text";
  url: string;
  title: string;
}

interface LightboxProps {
  source: LightboxSource | null;
  onClose: () => void;
}

/** Lightbox-style overlay (à la lightbox2) for images and text files. */
export function Lightbox({ source, onClose }: LightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [textBody, setTextBody] = useState<string | null>(null);

  useEffect(() => {
    if (!source) return;
    setMounted(false);
    // next frame -> trigger the fade/zoom-in transition
    const raf = requestAnimationFrame(() => setMounted(true));

    setTextBody(null);
    if (source.kind === "text") {
      fetch(source.url)
        .then((r) => r.text())
        .then(setTextBody)
        .catch(() => setTextBody("Could not load file."));
    }

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [source, onClose]);

  if (!source) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 transition-opacity duration-300 ${
        mounted ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[90vh] max-w-3xl overflow-auto rounded-lg bg-white shadow-2xl transition-all duration-300 ${
          mounted ? "scale-100 opacity-100" : "scale-95 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-2">
          <span className="truncate text-sm font-medium text-slate-700">
            {source.title}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded px-2 text-xl leading-none text-slate-500 hover:text-slate-900"
          >
            ×
          </button>
        </div>
        <div className="p-4">
          {source.kind === "image" ? (
            <img
              src={source.url}
              alt={source.title}
              className="mx-auto max-h-[75vh] w-auto rounded"
            />
          ) : (
            <pre className="max-h-[75vh] overflow-auto whitespace-pre-wrap break-words text-sm text-slate-800">
              {textBody ?? "Loading…"}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
