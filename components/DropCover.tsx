"use client";

import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { FileInputDropzone } from "@/components/ui/file-input";

// 把文件拖进窗口时，盖住整页的提示。放在最外层，页面上别的东西就不会盖在它上面。
// 要用在 FileInput 里面，也只能在浏览器里画出来以后用
export function DropCover({ text }: { text: string })
{
    return createPortal(
        <FileInputDropzone
            target="document"
            pasteTarget="document"
            className="pointer-events-none fixed inset-3 z-40 grid place-items-center border-2 border-work-blue text-[18px] leading-6 font-bold text-work-ink not-data-dragging:hidden data-dragging:bg-white/80 data-drag-reject:bg-white/80"
        >
            <span className="flex items-center gap-3 rounded-work bg-white px-6 py-4 shadow-panel"><Icon name="upload" size={26} />{text}</span>
        </FileInputDropzone>,
        document.body
    );
}
