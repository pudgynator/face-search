import { pool } from "@/lib/db";
import { deletePhotoFile, savePhotoFile } from "@/lib/storage";
import { CONTENT_TYPES, extensionOf } from "@/lib/uploads";

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(request: Request) {
  const form = await request.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return Response.json({ error: "No files were sent" }, { status: 400 });
  }

  const results = [];
  for (const file of files) {
    results.push(await savePhoto(file));
  }
  return Response.json({ results });
}

async function savePhoto(file: File) {
  const ext = extensionOf(file.name);
  if (!ext) return { name: file.name, error: "Only JPG, PNG or WebP files" };
  if (file.size > MAX_BYTES) return { name: file.name, error: "Larger than 15 MB" };

  // 1. Ask the Python service for one embedding per face
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${process.env.FACE_SERVICE_URL}/embed`, { method: "POST", body });

  let embeddings: number[][] = [];
  if (res.ok) {
    embeddings = (await res.json()).embeddings;
  } else if (res.status !== 422) {
    return { name: file.name, error: "The face service could not read this file" };
  }

  // 2. Save the rows and the file together
  const bytes = Buffer.from(await file.arrayBuffer());
  const client = await pool.connect();
  let storedName: string | undefined;

  try {
    await client.query("BEGIN");

    const { rows } = await client.query<{ id: number }>(
      "INSERT INTO images (filename) VALUES ($1) RETURNING id",
      [file.name]
    );
    const id = rows[0].id;

    for (const embedding of embeddings) {
      await client.query(
        "INSERT INTO faces (image_id, embedding) VALUES ($1, $2)",
        [id, JSON.stringify(embedding)]
      );
    }

    storedName = `${id}${ext}`;
    await savePhotoFile(storedName, bytes, CONTENT_TYPES[ext]);

    await client.query("COMMIT");
    return { name: file.name, id, faces: embeddings.length };
  } catch (err) {
    await client.query("ROLLBACK");
    if (storedName) await deletePhotoFile(storedName);
    throw err;
  } finally {
    client.release();
  }
}