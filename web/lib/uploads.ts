import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export const CONTENT_TYPES: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
};

export function extensionOf(filename: string): string | null {
    const ext = path.extname(filename).toLowerCase();
    return ext in CONTENT_TYPES ? ext : null;
}