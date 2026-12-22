"use client";
import { useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, X } from "lucide-react";
import { Button } from "./button";

/** Picks one file and previews it. The server checks type and size again. */
export function FileInput({ id, label, accept, maxBytes, hint, onChange, "aria-describedby": describedBy }: {
  id?: string; label: string; accept: string; maxBytes: number; hint: string; onChange: (file: File | null) => void; "aria-describedby"?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  function choose(next: File | null) {
    if (next && (next.size > maxBytes || !accept.split(",").includes(next.type))) {
      if (input.current) input.current.value = "";
      return setError(hint);
    }
    setError(null);
    setFile(next);
    setPreview(next?.type.startsWith("image/") ? URL.createObjectURL(next) : null);
    if (!next && input.current) input.current.value = "";
    onChange(next);
  }
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-gray-50 text-muted">
          {/* local object URL */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="size-full object-contain" /> : file ? <FileText className="size-5" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => input.current?.click()}>{file ? "Replace" : label}</Button>
            {file && <Button variant="ghost" size="sm" onClick={() => choose(null)} aria-label="Remove file"><X /></Button>}
          </div>
          <p className="mt-1 truncate text-[13px] text-muted">{file ? file.name : hint}</p>
        </div>
      </div>
      <input ref={input} id={id} aria-describedby={describedBy} type="file" aria-label={label} accept={accept} className="sr-only" tabIndex={-1} onChange={(e) => choose(e.target.files?.[0] ?? null)} />
      {error && <p role="alert" className="mt-1.5 text-[13px] text-red-700">{error}</p>}
    </div>
  );
}
