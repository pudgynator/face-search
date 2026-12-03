"use client";

import { PhotoCard } from "@/components/PhotoCard";
import type { SearchResult } from "@/lib/search-types";

type Props = { 
    result: SearchResult; 
    threshold: number; 
    showAll: boolean;
    onToggleShowAll: () => void;
};

export function SearchResults({ result, threshold, showAll, onToggleShowAll }: Props) {
    const passing = result.matches.filter(m => m.score >= threshold);
    const shown = showAll ? result.matches : passing;
    const hidden = result.matches.length - passing.length;


    return (
        <section className="flex-1 min-w-0">
            <div className="flex items-center justify-between pb-4">
                <h2 className="text-3xl text-ink font-bold tracking-tight">
                    {shown.length === 0 
                        ? "No matching photos"
                        : `${shown.length} ${shown.length === 1 
                            ? "photo" 
                            : "photos"} with this face`
                    }
                </h2>
                <p className="text-sm leading-none text-muted">Most similar first</p>
            </div>

            { shown.length === 0 ? (
               <p className="mt-5 text-muted">Try lowering the minimum similarity.</p>
            ) : (
                <div className="py-4 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 mb-4">
                    {shown.map((match )=> (
                        <PhotoCard key={match.id} photo={match} score={match.score} />
                    ))}
                </div>
            )}

            {hidden > 0 && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line-strong py-4">
                    <span className="text-sm text-muted">
                    {showAll
                        ? `Showing every photo, including ${hidden} below the minimum similarity.`
                        : `${hidden} other ${hidden === 1 ? "photo is" : "photos are"} below the minimum similarity.`}
                    </span>
                    <button
                        type="button"
                        onClick={onToggleShowAll}
                        className="cursor-pointer py-3 text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent"
                    >
                        {showAll ? "Hide weak matches" : `Show all ${result.matches.length} photos`}
                    </button>
                </div>
            )}
        </section>
    )
}