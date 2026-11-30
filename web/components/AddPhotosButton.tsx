"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type UploadResult = { 
    name: string; 
    id?: number; 
    faces?: number; 
    error?: string 
};

export function AddPhotosButton() {
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const [uploading, setUploading] = useState(false); 

    async function upload(files: FileList | null) {
        if (!files || files.length === 0) return;
        setUploading(true);

        const form = new FormData();
        for (const file of Array.from(files)) {
            form.append("files", file);
        }

        try {
            const res = await fetch("/api/photos", { method: "POST", body: form });
            if (!res.ok) throw new Error();
            const { results }: { results: UploadResult[] } = await res.json();
            const failed = results.filter((r) => r.error);
            if (failed.length > 0) {
                alert(failed.map((r) => `${r.name}: ${r.error}`).join("\n"));
            }
      router.refresh();
        } catch {
            alert("Upload failed. Is the face service running?");
        } finally {
            setUploading(false);
            if (inputRef.current) {
                inputRef.current.value = '';
            }
        }
    }

    return (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(e) => upload(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="h-11 cursor-pointer rounded-lg border border-line-strong bg-transparent py-2 px-4 text-sm font-semibold hover:bg-line disabled:cursor-wait disabled:opacity-60"
          >
            {uploading ? "Uploading…" : "+ Add photos to collection"}
          </button>
        </>
    );
}
