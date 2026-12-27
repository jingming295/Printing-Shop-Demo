"use client";

import Image from "next/image";
import { useMemo } from "react";
import { PICTURES, type NameSpot } from "@/constants/pictures";
import { useShopName } from "@/hooks/useShopName";
import { fitName } from "@/lib/shopName";
import { cn } from "@/lib/utils";

// 图上的店名，跟着访客打的字变
export function LiveName({ names, width, height }: { names: NameSpot[]; width: number; height: number })
{
    const name = useShopName();
    const fits = useMemo(() => names.map((spot) => fitName(name, spot.width, spot.height, spot.lines)), [name, names]);

    return (
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible font-shop">
            {names.map((spot, i) => (
                <g key={i} transform={spot.at} fill={spot.fill} fontSize={fits[i].size} textAnchor={spot.start ? "start" : "middle"}>
                    {fits[i].lines.map(({ text, y }) => <text key={y} y={y}>{text}</text>)}
                </g>
            ))}
        </svg>
    );
}

interface ShopPictureProps
{
    id: string; // constants/pictures.ts 里的名字
    sizes: string;
    alt?: string;
    eager?: boolean; // 第一屏的图
    className?: string;
}

export function ShopPicture({ id, sizes, alt = "", eager, className }: ShopPictureProps)
{
    const { src, names } = PICTURES[id];
    return (
        <span className={cn("relative block w-full", className)} style={{ aspectRatio: `${src.width} / ${src.height}` }}>
            <Image src={src} alt={alt} sizes={sizes} quality={85} loading={eager ? "eager" : "lazy"} className="block size-full" />
            <LiveName names={names} width={src.width} height={src.height} />
        </span>
    );
}
