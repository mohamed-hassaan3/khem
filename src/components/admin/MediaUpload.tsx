"use client";

/**
 * Drop photos or a film here — Stage 8.3 (prompts/admin-catalogue-redesign.md).
 *
 * Checks each file **before** sending it (type, size — Cloudinary's Free plan
 * accepts images up to 10 MB and films up to 100 MB), asks the server to sign
 * the upload (`signMediaUpload`), sends the file straight to Cloudinary with a
 * progress bar, then checks what arrived (size and shape) and hands back the
 * address. Warnings never block: a small or landscape photo is still added,
 * with a note saying why it may look weak.
 *
 * The address is exactly what the paste field used to take, so every save
 * path, preview and storefront reader is unchanged.
 */

import { ImageUp, Loader2 } from "lucide-react";
import { useId, useRef, useState } from "react";

import { signMediaUpload } from "@/src/actions/admin/media";

export interface UploadedMedia {
  url: string;
  width: number | null;
  height: number | null;
  /** Shape/size notes for the editor; never a reason to refuse. */
  warnings: string[];
}

type Kind = "image" | "video";

const LIMITS: Record<Kind, { types: readonly string[]; maxBytes: number; label: string }> = {
  image: { types: ["image/jpeg", "image/png", "image/webp", "image/avif"], maxBytes: 10 * 1024 * 1024, label: "JPG, PNG, WebP or AVIF, up to 10 MB" },
  video: { types: ["video/mp4", "video/webm", "video/quicktime"], maxBytes: 100 * 1024 * 1024, label: "MP4, WebM or MOV, up to 100 MB" },
};

interface Job {
  id: string;
  name: string;
  progress: number;
  error: string | null;
  done: boolean;
}

function sendToCloudinary(
  file: File,
  signed: Extract<Awaited<ReturnType<typeof signMediaUpload>>, { ok: true }>,
  onProgress: (fraction: number) => void,
): Promise<{ secure_url: string; width?: number; height?: number }> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", signed.apiKey);
    body.append("timestamp", String(signed.timestamp));
    body.append("signature", signed.signature);
    body.append("folder", signed.folder);
    body.append("allowed_formats", signed.allowedFormats);

    const request = new XMLHttpRequest();
    request.open("POST", signed.uploadUrl);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => {
      try {
        const data = JSON.parse(request.responseText) as { secure_url?: string; width?: number; height?: number; error?: { message?: string } };
        if (request.status >= 200 && request.status < 300 && data.secure_url) resolve({ secure_url: data.secure_url, width: data.width, height: data.height });
        else reject(new Error(data.error?.message ?? `Cloudinary refused the file (${request.status}).`));
      } catch {
        reject(new Error("Cloudinary sent an answer the Desk could not read."));
      }
    };
    request.onerror = () => reject(new Error("The upload could not reach Cloudinary. Check the connection and try again."));
    request.send(body);
  });
}

function shapeWarnings(kind: Kind, purpose: "gallery" | "cutout" | "film", width?: number, height?: number): string[] {
  if (kind !== "image" || !width || !height) return [];
  const notes: string[] = [];
  const longest = Math.max(width, height);
  if (longest < 1200) notes.push(`Small (${width}×${height}) — 1600 px or more looks sharp on large screens.`);
  if (purpose === "gallery" && width > height) notes.push("Landscape — the product page frames photos in portrait (4:5).");
  return notes;
}

export default function MediaUpload({
  kind,
  folder,
  purpose,
  multiple = false,
  compact = false,
  onUploaded,
}: {
  kind: Kind;
  /** Under `khem/`, e.g. `khem/products/amber`. */
  folder: string;
  purpose: "gallery" | "cutout" | "film";
  multiple?: boolean;
  /** A single button instead of a drop area (film, cut-out). */
  compact?: boolean;
  onUploaded: (media: UploadedMedia) => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [over, setOver] = useState(false);
  const limits = LIMITS[kind];
  const busy = jobs.some((job) => !job.done && !job.error);

  function patch(id: string, change: Partial<Job>) {
    setJobs((current) => current.map((job) => (job.id === id ? { ...job, ...change } : job)));
  }

  async function handle(files: FileList | File[]) {
    const list = Array.from(files).slice(0, multiple ? 12 : 1);
    for (const file of list) {
      const id = `${file.name}-${file.size}-${Date.now()}-${Math.random()}`;
      setJobs((current) => [...current, { id, name: file.name, progress: 0, error: null, done: false }]);

      if (!limits.types.includes(file.type)) {
        patch(id, { error: `Not a supported file — ${limits.label}.` });
        continue;
      }
      if (file.size > limits.maxBytes) {
        patch(id, { error: `Too large (${(file.size / 1024 / 1024).toFixed(1)} MB) — ${limits.label}.` });
        continue;
      }

      const signed = await signMediaUpload({ kind, folder });
      if (!signed.ok) {
        patch(id, { error: signed.message });
        continue;
      }

      try {
        const result = await sendToCloudinary(file, signed, (fraction) => patch(id, { progress: fraction }));
        patch(id, { progress: 1, done: true });
        onUploaded({
          url: result.secure_url,
          width: result.width ?? null,
          height: result.height ?? null,
          warnings: shapeWarnings(kind, purpose, result.width, result.height),
        });
      } catch (error) {
        patch(id, { error: error instanceof Error ? error.message : "The upload failed." });
      }
    }
  }

  const picker = (
    <input
      ref={input}
      id={inputId}
      type="file"
      accept={limits.types.join(",")}
      multiple={multiple}
      className="sr-only"
      onChange={(event) => {
        if (event.target.files) void handle(event.target.files);
        event.target.value = "";
      }}
    />
  );

  return (
    <div className="space-y-2">
      {compact ? (
        <label
          htmlFor={inputId}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-ground-border px-3.5 text-[13px] text-ground transition-colors duration-300 hover:border-gold/40"
        >
          {busy ? <Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <ImageUp size={14} strokeWidth={1.5} aria-hidden="true" />}
          {kind === "video" ? "Upload a film" : "Upload a file"}
          {picker}
        </label>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            if (event.dataTransfer.files.length > 0) void handle(event.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed px-5 py-7 text-center transition-colors duration-300 ${
            over ? "border-gold bg-gold/10" : "border-gold/40 bg-gold/5 hover:bg-gold/10"
          }`}
        >
          <ImageUp size={20} strokeWidth={1.25} aria-hidden="true" className="text-ground-accent" />
          <span className="text-[14px] text-ground">
            Drop {multiple ? "photos" : kind === "video" ? "a film" : "a photo"} here, or <span className="text-ground-accent underline underline-offset-4">choose {multiple ? "files" : "a file"}</span>
          </span>
          <span className="text-[12px] text-ground-muted">
            {limits.label}
            {purpose === "gallery" ? " · portrait 4:5 or 3:4 · 1600 px or more" : ""}
          </span>
          {picker}
        </label>
      )}

      {jobs.length > 0 ? (
        <ul className="space-y-1.5">
          {jobs.map((job) => (
            <li key={job.id} className="text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-ground">{job.name}</span>
                <span className={job.error ? "text-danger" : job.done ? "text-success" : "text-ground-muted"}>
                  {job.error ? "Not uploaded" : job.done ? "Added" : `${Math.round(job.progress * 100)}%`}
                </span>
              </div>
              {job.error ? (
                <p className="text-danger">{job.error}</p>
              ) : !job.done ? (
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ground-border">
                  <span className="block h-full bg-gold transition-[width] duration-300" style={{ width: `${Math.round(job.progress * 100)}%` }} />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
