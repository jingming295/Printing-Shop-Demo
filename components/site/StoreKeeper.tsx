"use client";

import { useEffect } from "react";
import { useWords } from "@/components/WordsProvider";
import { loadShop, useShop } from "@/lib/store/shop";

// 页面打开后读一次浏览器里的资料；存不进去时说一声，其他照常
export function StoreKeeper()
{
    const t = useWords("common");
    const trouble = useShop((shop) => shop.trouble);

    useEffect(() => { loadShop(); }, []);

    return (
        <div role="status" className="fixed inset-x-0 bottom-0 z-40 print:hidden">
            {trouble && (
                <p className="mx-auto mb-3 w-fit max-w-[min(720px,calc(100%-24px))] rounded-paper bg-ink px-5 py-3 text-[16px] leading-6 font-medium text-paper">
                    {trouble === "full" ? t.full : t.memory}
                </p>
            )}
        </div>
    );
}
