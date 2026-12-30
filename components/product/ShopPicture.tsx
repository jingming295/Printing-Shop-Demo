"use client";

import Image, { type StaticImageData } from "next/image";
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

interface PictureProps
{
    sizes: string;
    alt?: string;
    quiet?: boolean; // 说明只给搜索用，读屏不念：外面的链接或按钮已经有名字
    eager?: boolean; // 第一屏的图
    className?: string;
    style?: React.CSSProperties;
}

export function NamedPicture({ src, names, sizes, alt = "", quiet, eager, className, style }: PictureProps & { src: StaticImageData; names: NameSpot[] })
{
    return (
        <span aria-hidden={quiet || undefined} className={cn("relative block w-full", className)} style={{ aspectRatio: `${src.width} / ${src.height}`, ...style }}>
            <Image src={src} alt={alt} sizes={sizes} quality={85} loading={eager ? "eager" : "lazy"} className="block size-full" />
            <LiveName names={names} width={src.width} height={src.height} />
        </span>
    );
}

// id 是 constants/pictures.ts 里的名字
export function ShopPicture({ id, ...props }: PictureProps & { id: string })
{
    const { src, names } = PICTURES[id];
    return <NamedPicture src={src} names={names} {...props} />;
}
