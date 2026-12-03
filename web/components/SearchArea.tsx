"use client";

import { useState, type ReactNode } from "react";
import { UploadPhoto } from "@/components/UploadPhoto";
import { SearchPanel } from "./SearchPanel";
import { SearchResults } from "@/components/SearchResults";
import type { Match, SearchResult } from "@/lib/search-types";

type SearchResponse = { 
    error?: string; 
    faces: number; 
    matches: Match[]; 
    total: number 
};

export function SearchArea({ children } : { children: ReactNode }) {
    const [result, setResult] = useState<SearchResult | null>(null);
    const [threshold, setThreshold] = useState(0.4);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showAll, setShowAll] = useState(false);

    async function handleNewPhoto(file: File) {
        setBusy(true);
        setError(null);
        const form = new FormData();
        form.append("file", file);

        try {
            const res = await fetch('/api/search', { method: "POST", body: form});
            const data:  SearchResponse = await res.json()

            if (!res.ok) {
                setError(data.error || "Search failed");
                return;
            };

            if (result) {
                URL.revokeObjectURL(result.previewUrl);
            };

            setShowAll(false);
            setResult({
                previewUrl: URL.createObjectURL(file),
                fileName: file.name,
                faces: data.faces,
                matches: data.matches,
                total: data.total,
            });
        } catch {
            setError("Search failed. Is the face service running?");
        } finally {
            setBusy(false);
        }
    }

    function handleClear() {
        if (result) URL.revokeObjectURL(result.previewUrl);
        setShowAll(false);
        setResult(null);
        setError(null);
    }

    return (
        <div className="flex flex-col gap-8 p-8 md:flex-row">
            { result ? (
                <SearchPanel
                    result={result}
                    threshold={threshold}
                    onThresholdChange={(value => {
                        setThreshold(value);
                        setShowAll(false);
                    })}
                    onNewPhoto={handleNewPhoto}
                    onClear={handleClear}
                    busy={busy}
                    error={error}
                />
            ) : (
                <UploadPhoto onFile={handleNewPhoto} busy={busy} error={error} />
            )}
            {result ? 
                <SearchResults 
                    result={result} 
                    threshold={threshold} 
                    showAll={showAll}
                    onToggleShowAll={() => setShowAll((current) => !current)}
                /> 
                : children}
        </div>
    )
}