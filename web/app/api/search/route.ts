import { pool } from "@/lib/db";
import { extensionOf } from "@/lib/uploads";
import type { Match } from "@/lib/search-types";

export async function POST(request: Request) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
        return Response.json({ error: "No photo was sent" }, { status: 400 });
    }
    if (!extensionOf(file.name)) {
        return Response.json({ error: "Only JPG, PNG or WebP files" }, { status: 400 });
    }

    const body = new FormData();
    body.append("file", file);
    const res = await fetch(`${process.env.FACE_SERVICE_URL}/embed`, { method: "POST", body });
    if (res.status === 422) {
        return Response.json({ error: "No face found in this photo" }, { status: 422 });
    }
    if (!res.ok) {
        return Response.json({ error: "The face service could not read this photo" }, { status: 502 });
    }
    const { embeddings }: { embeddings: number[][] } = await res.json();


    const best = new Map<number, Match>();
    for (const embedding of embeddings) {
        const { rows } = await pool.query<Match>(
        `SELECT i.id, i.filename, max(1 - (f.embedding <=> $1::vector)) AS score
        FROM faces f JOIN images i ON i.id = f.image_id
        GROUP BY i.id, i.filename`,
        [JSON.stringify(embedding)]
        );
        for (const row of rows) {
            const previous = best.get(row.id);
            if (!previous || row.score > previous.score) best.set(row.id, row);
        }
    }
    const matches = [...best.values()].sort((a, b) => b.score - a.score);

    const { rows } = await pool.query<{ total: number }>(
        "SELECT count(*)::int AS total FROM images"
    );

    return Response.json({ faces: embeddings.length, matches, total: rows[0].total });
}