'use client'

import { Photo, PhotoCard } from "./PhotoCard";
import { useRef } from "react";
import type { SearchResult } from "@/lib/search-types";

type Props = {
    result: SearchResult;
    threshold: number;
    onThresholdChange: (value: number) => void;
    onNewPhoto: (file: File) => void;
    onClear: () => void;
    busy: boolean;
    error: string | null;
};
export function SearchPanel({ result, threshold, onThresholdChange, onNewPhoto, onClear, busy, error }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);

    return (
        <aside className="flex w-full shrink-0 flex-col gap-2 md:w-[300px]">
            <p className="uppercase text-muted text-xs font-semibold tracking-wider pb-3">
                your photo
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={result.previewUrl}
                alt="The photo you searched with"
                className="aspect-square w-full rounded-lg bg-card object-cover"
            />
            <div className="flex justify-between items-center py-4 border-b border-line">
                <span className="font-semibold text-ink">
                    {result.faces} {result.faces === 1 ? "face" : "faces"} detected
                </span>
                <span className="truncate font-mono text-xs text-muted">
                    {result.fileName}
                </span>
            </div>

            <div className="flex flex-col gap-2 py-4">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="threshold" className="text-sm font-semibold text-ink">
                        Minimum similarity
                    </label>
                    <span className="font-mono text-sm font-semibold text-accent">
                        {threshold.toFixed(2)}
                    </span>
                </div>

                <input 
                    id="threshold"
                    type="range" 
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={threshold}
                    onChange={(e) => onThresholdChange(Number(e.target.value))}
                    className="h-11 w-full accent-accent"
                />
                <p className="text-muted text-sm leading-snug font-semibold">
                    Lower shows more photos, with more wrong matches.
                </p>
            </div>

            <input 
                type="file" 
                ref={inputRef}
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                        onNewPhoto(file);
                        e.target.value = "";
                    }
                }}
            />

            <div className="flex flex-col gap-2.5">
                <button 
                    type="button"
                    disabled={busy}
                    onClick={() => inputRef.current?.click()}
                    className="cursor-pointer w-full rounded-lg bg-accent p-3 text-sm font-bold text-background transition-colors hover:bg-accent/80 disabled:cursor-wait disabled:opacity-60"
                >
                    {busy ? "Searching…" : "Search with another photo"}
                </button>

                <button 
                    type="button"
                    onClick={onClear}
                    className="cursor-pointer border border-line-strong w-full rounded-lg bg-transparent p-3 text-sm font-bold text-ink transition-colors hover:bg-line"
                >
                    Clear with another photo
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