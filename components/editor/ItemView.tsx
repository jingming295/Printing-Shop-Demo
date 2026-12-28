"use client";

import { memo, useEffect, useSyncExternalStore } from "react";
import { useArt } from "@/lib/design/art";
import { groundMarks, heightOf, itemMatrix, marksOf, SLANT, type LettersMark, type Mark, type PictureMark } from "@/lib/design/marks";
import { usePicture } from "@/lib/design/pictures";
import { fontStack, lettersVersion, readyLetters, watchLetters } from "@/lib/design/text";
import type { Doc, Item, Page } from "@/lib/design/types";

const PEN = 100; // 字先按 100 写，再缩放，浏览器的“最小字号”才不会插手

function Letters({ letters, y, font, weight, size, color, slant }: LettersMark)
{
    return (
        <g
            fill={color}
            fontFamily={fontStack(font)}
            fontWeight={weight}
            fontSize={PEN}
            style={{ fontSynthesis: "none" }}
            transform={slant ? `matrix(1 0 ${-SLANT} 1 ${SLANT * y} 0)` : undefined}
        >
            {letters.map(({ char, at, x, y: down, turn }) => char.trim() && (
                <text key={at} transform={`translate(${x} ${down})${turn ? ` rotate(${turn})` : ""} scale(${size / PEN})`}>{char}</text>
            ))}
        </g>
    );
}

function Photo({ file, width, height, crop: [left, top, wide, high], look }: PictureMark)
{
    const url = usePicture(file, look);
    const place = { x: -width / 2, y: -height / 2, width, height };
    // 照片还没到，或者不在这个浏览器里
    if (!url) return <rect {...place} fill="#D9DBDF" />;
    return (
        <svg {...place} viewBox={`${left} ${top} ${wide} ${high}`} preserveAspectRatio="none">
            <image href={url} width={1} height={1} preserveAspectRatio="none" />
        </svg>
    );
}

function MarkView({ mark }: { mark: Mark })
{
    if (mark.kind === "letters") return <Letters {...mark} />;
    if (mark.kind === "picture") return <Photo {...mark} />;
    const ends = mark.round ? "round" : undefined;
    return (
        <path
            d={mark.d}
            transform={mark.at && `matrix(${mark.at.join(" ")})`}
            fill={mark.fill ?? "none"}
            fillRule={mark.even ? "evenodd" : undefined}
            stroke={mark.stroke}
            strokeWidth={mark.stroke && mark.width}
            strokeLinecap={ends}
            strokeLinejoin={ends}
            strokeDasharray={mark.dash?.join(" ")}
        />
    );
}

// 文字、线和二维码不容易点中，另外垫一块透明的
function HitArea({ item }: { item: Item })
{
    if (item.kind === "sticker" || (item.kind === "shape" && item.shape !== "line")) return null;
    const height = Math.max(heightOf(item), item.kind === "shape" ? item.width / 20 : 0);
    return <rect x={-item.width / 2} y={-height / 2} width={item.width} height={height} fill="transparent" />;
}

export const ItemView = memo(function ItemView({ item }: { item: Item })
{
    const art = useArt(item.kind === "sticker" ? item.art : undefined);
    const text = item.kind === "text" ? item : null;
    useSyncExternalStore(watchLetters, () => (text ? lettersVersion() : 0), () => 0);
    useEffect(() => { if (text) readyLetters(text); }, [text]);
    if (item.hidden) return null;
    return (
        <g data-item={item.id} transform={`matrix(${itemMatrix(item).join(" ")})`} opacity={item.fade} pointerEvents={item.locked ? "none" : undefined}>
            <HitArea item={item} />
            {marksOf(item, art).map((mark, i) => <MarkView key={i} mark={mark} />)}
        </g>
    );
});

type Paper = Pick<Doc, "width" | "height" | "bleed" | "safe" | "cut">;

export const GroundView = memo(function GroundView({ width, height, bleed, safe, cut, ground, pattern }: Paper & Pick<Page, "ground" | "pattern">)
{
    return <g pointerEvents="none">{groundMarks({ width, height, bleed, safe, cut, pages: [] }, { ground, pattern, items: [] }).map((mark, i) => <MarkView key={i} mark={mark} />)}</g>;
});
