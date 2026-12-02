import FaceIcon from "@/components/FaceIcon";
import { AddPhotosButton } from "@/components/AddPhotosButton";
import Link from "next/link";

export function Header() {
    return (
        <div className="flex justify-between items-center  text-ink px-8 py-3 border-b border-line">
            <Link href="/" className="flex items-center gap-2 rounded-md">
                <FaceIcon className="h-6 w-6 text-accent" />
                <span className="font-bold">Face Search</span>
            </Link>
            <AddPhotosButton />
        </div>
    )
}