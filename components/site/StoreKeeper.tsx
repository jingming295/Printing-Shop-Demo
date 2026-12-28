"use client";

import { useEffect } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { closeTrouble, loadShop, useShop } from "@/lib/store/shop";

// 页面打开后读一次浏览器里的资料；存不进去时说一声，其他照常
export function StoreKeeper()
{
    const t = useWords("common");
    const trouble = useShop((shop) => shop.trouble);

    useEffect(() => { loadShop(); }, []);

    return (
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 print:hidden">
            {trouble && (
                <div className="pointer-events-auto mx-auto mb-3 flex w-fit max-w-[min(760px,calc(100%-24px))] items-center gap-2 rounded-paper bg-ink py-1.5 pr-1.5 pl-5 text-[16px] leading-6 font-medium text-paper">
                    <p className="py-1.5">{trouble === "full" ? t.full : t.memory}</p>
                    <Button variant="bare" size="icon" aria-label={t.closeNote} onClick={closeTrouble} className="rounded-paper hover:bg-white/15"><Icon name="close" weight={2} /></Button>
                </div>
            )}
        </div>
    );
}
