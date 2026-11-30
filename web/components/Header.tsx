import FaceIcon from "@/components/FaceIcon";
import { AddPhotosButton } from "@/components/AddPhotosButton";

export function Header() {
    return (
        <div className="flex justify-between items-center  text-ink px-8 py-3 border-b border-line">
            <div className="flex gap-2 items-center">
                <FaceIcon className="h-6 w-6 text-accent"/>
                <p className="font-bold">
                    Face Search
                </p>
            </div>
            <AddPhotosButton />
        </div>
    )
}