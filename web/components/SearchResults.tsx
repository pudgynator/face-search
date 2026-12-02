import type { SearchResult } from "@/lib/search-types";

type Props = { 
    result: SearchResult; 
    threshold: number; 
    onClear: () => void 
};

export function SearchResults({ result, threshold, onClear }: Props) {
    return (
        <div>

        </div>
    )
}