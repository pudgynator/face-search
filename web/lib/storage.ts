import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { UPLOAD_DIR } from "@/lib/uploads";

// With R2 settings present (in production) photos go to R2.
// Without them (on your Mac) they go to the uploads folder as before.
const bucket = process.env.R2_BUCKET;

const r2 = bucket
  ? new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    })
  : null;

export async function savePhotoFile(name: string, data: Buffer, contentType: string) {
  if (r2) {
    await r2.send(
      new PutObjectCommand({ Bucket: bucket, Key: name, Body: data, ContentType: contentType })
    );
  } else {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), data);
  }
}

export async function readPhotoFile(name: string): Promise<Uint8Array | null> {
  try {
    if (r2) {
      const res = await r2.send(new GetObjectCommand({ Bucket: bucket, Key: name }));
      return res.Body ? await res.Body.transformToByteArray() : null;
    }
    return await readFile(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}

export async function deletePhotoFile(name: string) {
  try {
    if (r2) {
      await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: name }));
    } else {
      await unlink(path.join(UPLOAD_DIR, name));
    }
  } catch {
    // nothing to clean up
  }
}