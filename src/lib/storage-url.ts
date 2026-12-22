/** Public URL for an object in one of the public buckets (logos and avatars). */
export const publicUrl = (bucket: "branding" | "avatars", path: string | null | undefined) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` : null;
