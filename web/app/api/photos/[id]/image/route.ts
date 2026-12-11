import { pool } from "@/lib/db";
import { readPhotoFile } from "@/lib/storage";
import { CONTENT_TYPES, extensionOf } from "@/lib/uploads";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response("Not found", { status: 404 });

  const { rows } = await pool.query<{ filename: string }>(
    "SELECT filename FROM images WHERE id = $1",
    [id]
  );
  const ext = rows[0] && extensionOf(rows[0].filename);
  if (!ext) return new Response("Not found", { status: 404 });

  const data = await readPhotoFile(`${id}${ext}`);
  if (!data) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": CONTENT_TYPES[ext],
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}