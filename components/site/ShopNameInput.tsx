"use client";

import { Input } from "@/components/ui/input";
import { useWords } from "@/components/WordsProvider";
import { NAME_LIMIT, setName, useShop } from "@/lib/store/shop";
import { widthOf } from "@/lib/shopName";
import { cn } from "@/lib/utils";

// 标题里的红字，直接改。长名字自动缩小，longest 是最宽几个字高
export function ShopNameInput({ longest, className, style }: { longest?: number; className?: string; style?: React.CSSProperties })
{
    const { yourName } = useWords("common");
    const name = useShop((shop) => shop.name);
    const width = widthOf(name || yourName);

    return (
        <Input
            variant="bare"
            value={name}
            onValueChange={(value) => { setName(value); }}
            onFocus={(event) => event.currentTarget.select()}
            maxLength={NAME_LIMIT}
            placeholder={yourName}
            aria-label={yourName}
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="done"
            className={cn("shop-name placeholder:text-red/45", className)}
            style={{ fontSize: longest ? `${(Math.min(1, longest / width) * 0.98).toFixed(3)}em` : undefined, width: `${(width + 0.05).toFixed(3)}em`, ...style }}
        />
    );
}
