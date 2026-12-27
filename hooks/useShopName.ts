"use client";

import { useEffect } from "react";
import { useWords } from "@/components/WordsProvider";
import { loadLetters } from "@/lib/letters";
import { useShop } from "@/lib/store/shop";

// 访客打的店名；清空时显示“你的店名”
export function useShopName()
{
    const { yourName } = useWords("common");
    const name = useShop((shop) => shop.name).trim() || yourName;

    // 店名的字体没有中文字，要用到才去拿
    useEffect(() => { loadLetters("Noto Serif SC", 900, name); }, [name]);

    return name;
}
