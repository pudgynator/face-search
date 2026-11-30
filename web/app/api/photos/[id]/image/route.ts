import { readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "@/lib/db";
import { CONTENT_TYPES, UPLOAD_DIR, extensionOf } from "@/lib/uploads";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) return new Response("Not found", { status: 404 });

    const { rows } = await pool.query<{ filename: string }>(
        "SELECT filename FROM images WHERE id = $1",
        [id]
    );
    const ext = rows[0] && extensionOf(rows[0].filename);
    if (!ext) return new Response("Not found", { status: 404 });

    try {
        const data = await readFile(path.join(UPLOAD_DIR, `${id}${ext}`));
        return new Response(new Uint8Array(data), {
        headers: {
            "Content-Type": CONTENT_TYPES[ext],
            "Cache-Control": "public, max-age=31536000, immutable",
        },
        });
    } catch {
        return new Response("Not found", { status: 404 });
    }
    }