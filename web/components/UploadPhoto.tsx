"use client"

import UploadIcon from "@/components/UploadIcon";
import { useRef, useState } from "react";

type Props = {
    onFile: (file: File) => void;
    busy: boolean;
    error: string | null;
};

export function UploadPhoto({ onFile, busy, error }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    return (
        <aside className="flex flex-col w-full shrink-0 gap-5 md:w-[300px]">
            <p className="tracking-wider uppercase font-semibold text-muted text-xs">
                find a person
            </p>
            <div 
                onDragOver={(e => {
                    e.preventDefault();
                    setDragging(true);
                })}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const file = e.dataTransfer.files[0];
                    if (file) onFile(file);
                }}
                className={`flex flex-col items-center gap-4 p-8 rounded-lg text-center bg-panel border border-dashed ${
                    dragging ? "border-accent" : "border-line-strong"
                  }`}
            >
                <UploadIcon className="h-11 w-11 text-accent"/>
                <p className="font-semibold text-ink text-lg leading-none">Drop a photo of a face here</p>
                <p className="text-sm text-muted">JPG, PNG, or WebP</p>
                <input 
                    ref={inputRef}
                    type="file" 
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onFile(file);
                        e.target.value = ""
                    }}
                />
                <button 
                    type="button" 
                    disabled={busy}
                    onClick={() => inputRef.current?.click()}
                    className="w-full text-lg bg-accent text-panel font-bold  rounded-lg py-2 px-4 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                >
                    {busy ? "Searching…" : "Choose a photo"}
                </button>
            </div>
            {error && (
                <p role="alert" className="text-sm text-red-400">
                    {error}
                </p>
            )}
        </aside>
    )
}