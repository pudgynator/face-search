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
            <p className="uppercase text-muted text-xs font-semibold tracking-wider">
                your photo
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={result.previewUrl}
                alt="The photo you searched with"
                className="aspect-square w-full rounded-lg bg-card object-cover"
            />
            <div className="flex justify-between items-center py-4 border-b border-line-strong">
                <span className="font-semibold text-ink">
                    {result.faces} {result.faces === 1 ? "face" : "faces"} detected
                </span>
                <span className="truncate font-mono text-xs text-muted">
                    {result.fileName}
                </span>
            </div>
            <p className="text-muted text-sm font-semibold">
                Lower shows more photos, with more wrong matches.
            </p>
            <button className="w-full rounded-lg bg-accent p-3 text-sm font-bold text-background transition-colors hover:bg-accent/80">
                Search with another photo
            </button>
            <button className="border border-line-strong w-full rounded-lg bg-transparent p-3 text-sm font-bold text-ink transition-colors hover:bg-accent/80">
                Clear with another photo
            </button>
        </aside>
    )
}