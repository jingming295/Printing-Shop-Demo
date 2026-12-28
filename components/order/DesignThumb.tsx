"use client";

import { ProductPicture } from "@/components/product/ProductPicture";
import type { Tone } from "@/constants/products";
import { TONE_CLASS } from "@/lib/product";
import type { Design } from "@/lib/store/types";
import { cn } from "@/lib/utils";

interface DesignThumbProps
{
    tone?: Tone;
    design?: Partial<Pick<Design, "doc" | "preview">>;
    picture?: string; // 没有设计时放的产品图
    className?: string;
}

// 墨色块上放着访客自己的设计，竖的探出上边一点
export function DesignThumb({ tone = "sand", design, picture, className }: DesignThumbProps)
{
    const { doc, preview } = design ?? {}, ratio = doc ? doc.width / doc.height : 1;
    return (
        <span aria-hidden="true" className={cn("ink relative block", TONE_CLASS[tone], className)}>
            {preview
                ? (
                    // eslint-disable-next-line @next/next/no-img-element -- 编辑器画好的小图，存在浏览器里
                    <img
                        src={preview}
                        alt=""
                        className={cn("resting absolute left-1/2 -translate-x-1/2 -rotate-3", ratio < 0.9 ? "bottom-[10%]" : "top-1/2 -translate-y-1/2")}
                        style={{ width: `${Math.min(ratio > 1.2 ? 90 : 80, ratio * 100)}%`, aspectRatio: ratio }}
                    />
                )
                : picture && <span className="absolute inset-[3%] grid place-items-center [container-type:size]"><ProductPicture box picture={picture} sizes="150px" /></span>}
        </span>
    );
}
