"use client";

import { Input } from "@/components/ui/input";
import { useWords } from "@/components/WordsProvider";
import { NAME_LIMIT, setName, useShop } from "@/lib/store/shop";
import { widthOf } from "@/lib/shopName";
import { cn } from "@/lib/utils";

// 标题里的红字，直接改。长名字自动缩小，longest 是最宽几个字高；inHeading 时叠放真实文本层，让搜索引擎也能读到完整主标题
export function ShopNameInput({ longest, inHeading, className, style }: { longest?: number; inHeading?: boolean; className?: string; style?: React.CSSProperties })
{
    const { yourName } = useWords("common");
    const name = useShop((shop) => shop.name);
    const width = widthOf(name || yourName);
    const fontSize = longest ? `${(Math.min(1, longest / width) * 0.98).toFixed(3)}em` : undefined;
    const wide = `${(width + 0.05).toFixed(3)}em`;

    const input = (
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
            className={cn("shop-name", !inHeading && "placeholder:text-red/45", !inHeading && className)}
            style={inHeading ? { width: wide } : { fontSize, width: wide, ...style }}
        />
    );

    if (!inHeading) return input;

    return (
        <span className={cn("shop-name-wrap", className)} style={{ fontSize, ...style }}>
            {input}
            <span aria-hidden="true" className={cn("shop-name shop-name-view", !name && "text-red/45")} style={{ width: wide }}>
                {name || yourName}
            </span>
        </span>
    );
}
