export type Match = { 
    id: number; 
    filename: string; 
    score: number 
};

export type SearchResult = {
    previewUrl: string;
    fileName: string;
    faces: number;
    matches: Match[];
    total: number;
};