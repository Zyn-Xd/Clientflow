import "server-only";
import { randomUUID } from "node:crypto";
import { UserError } from "@/lib/action";
import type { Supabase } from "@/lib/supabase/server";

const TYPES = {
  "image/png": { ext: "png", test: (b: Uint8Array) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x) },
  "image/jpeg": { ext: "jpg", test: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": { ext: "webp", test: (b: Uint8Array) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP" },
  "application/pdf": { ext: "pdf", test: (b: Uint8Array) => ascii(b, 0, 5) === "%PDF-" },
} as const;
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.slice(from, to));

const BUCKETS = {
  receipts: { max: 4 * 1024 * 1024, types: ["image/png", "image/jpeg", "image/webp", "application/pdf"], hint: "Upload a PNG, JPG, WebP or PDF up to 4 MB." },
  branding: { max: 2 * 1024 * 1024, types: ["image/png", "image/jpeg"], hint: "Upload a PNG or JPG up to 2 MB." },
  avatars: { max: 2 * 1024 * 1024, types: ["image/png", "image/jpeg"], hint: "Upload a PNG or JPG up to 2 MB." },
} as const;

/** The type comes from the file's own bytes, never from its name or the browser's claim. */
export async function readUpload(bucket: keyof typeof BUCKETS, form: FormData | null | undefined, field = "file") {
  const file = form?.get(field);
  if (!(file instanceof File) || file.size === 0) return null;
  const rules = BUCKETS[bucket];
  if (file.size > rules.max) throw new UserError(rules.hint);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = rules.types.find((t) => TYPES[t].test(bytes));
  if (!type) throw new UserError(rules.hint);
  return { bucket, bytes, type, ext: TYPES[type].ext };
}

/** Uploads as the signed-in user, so storage policies decide whether it is allowed. */
export async function storeUpload(supabase: Supabase, folder: string, upload: NonNullable<Awaited<ReturnType<typeof readUpload>>>) {
  const path = `${folder}/${randomUUID()}.${upload.ext}`;
  const { error } = await supabase.storage.from(upload.bucket).upload(path, upload.bytes, { contentType: upload.type });
  if (error) {
    console.error("[storage] upload failed", upload.bucket);
    throw new UserError("The file could not be uploaded. Please try again.");
  }
  return path;
}

export async function removeUpload(supabase: Supabase, bucket: keyof typeof BUCKETS, path: string | null | undefined) {
  if (path) await supabase.storage.from(bucket).remove([path]);
}
