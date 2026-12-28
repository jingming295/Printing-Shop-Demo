"use client";

import { Icon } from "@/components/Icon";
import { ColorPicker } from "@/components/ui/color-picker";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { FOIL_INK, inkName, INKS, type Ink } from "@/constants/inks";
import { useStore } from "@/lib/design/editor";
import { cn } from "@/lib/utils";

const same = (a: string | undefined, b: string) => a?.toLowerCase() === b.toLowerCase();

export const SWATCH = "h-11 min-w-0 rounded-work shadow-[inset_0_0_0_1px_rgb(22_24_29/0.16)] aria-pressed:shadow-[inset_0_0_0_1px_rgb(22_24_29/0.16),0_0_0_2px_#fff,0_0_0_4px_var(--color-work-blue)]";

// 店里的墨色。红包和青包先给烫金
export function Inks({ value, onChange, label, first = [], className }: { value?: string; onChange: (color: string) => void; label: string; first?: string[]; className?: string })
{
    const lang = useLang(), { product } = useStore();
    const inks: Ink[] = [...(product.piece === "packet" ? [FOIL_INK] : []), ...INKS];
    const sorted = [...first.map((color) => inks.find((ink) => same(ink.color, color))).filter((ink): ink is Ink => !!ink), ...inks.filter(({ color }) => !first.includes(color))];
    return (
        <OneOf aria-label={label} value={sorted.find(({ color }) => same(value, color))?.color ?? ""} onValueChange={onChange} className={cn("grid grid-cols-6 gap-1.5", className)}>
            {sorted.map(({ color, name }) => <Toggle key={color} value={color} aria-label={name[lang]} style={{ background: color }} className={SWATCH} />)}
        </OneOf>
    );
}

export function ColorChoice({ value, onChange, label }: { value: string; onChange: (color: string) => void; label: string })
{
    const t = useWords("editor"), { product } = useStore();
    return (
        <>
            <Inks label={label} value={value} onChange={onChange} />
            {product.piece === "packet" && <p className="mt-2 text-[13px] leading-[18px] text-work-soft">{t.foilNote}</p>}
            <h3 className="mt-4 mb-2 font-sans text-[13px] leading-[18px] font-semibold text-work-soft">{t.anyColor}</h3>
            <ColorPicker code={t.code} value={value} onValueChange={onChange} />
        </>
    );
}

// 一格颜色，按下去换
export function ColorSwatch({ value, onChange, label, side = "left" }: { value: string; onChange: (color: string) => void; label: string; side?: "left" | "bottom" })
{
    const lang = useLang(), t = useWords("editor");
    return (
        <Popover>
            <PopoverTrigger aria-label={`${label}, ${inkName(value)?.[lang] ?? t.ownColor}`} style={{ background: value }} className={cn(SWATCH, "cursor-pointer data-open:shadow-[inset_0_0_0_1px_rgb(22_24_29/0.16),0_0_0_2px_#fff,0_0_0_4px_var(--color-work-blue)]")} />
            <PopoverContent side={side} align="start" className="w-80">
                <PopoverTitle className="mb-3">{label}</PopoverTitle>
                <ColorChoice label={label} value={value} onChange={onChange} />
            </PopoverContent>
        </Popover>
    );
}

// 任何颜色，给已经排出墨色的面板用
export function AnyColor({ value, onChange, label }: { value: string; onChange: (color: string) => void; label: string })
{
    const t = useWords("editor");
    return (
        <Popover>
            <PopoverTrigger aria-label={`${label}: ${t.anyColor}`} className="mt-2 flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-work border border-work-line bg-white px-3 text-left font-semibold hover:bg-work-tile">
                <span aria-hidden="true" className="size-5 rounded-[2px] shadow-[inset_0_0_0_1px_rgb(22_24_29/0.16)]" style={{ background: value }} />
                <span className="flex-1">{t.anyColor}</span>
                <Icon name="right" size={16} />
            </PopoverTrigger>
            <PopoverContent side="right" align="start" className="w-80">
                <PopoverTitle className="mb-3">{label}</PopoverTitle>
                <ColorPicker code={t.code} value={value} onValueChange={onChange} />
            </PopoverContent>
        </Popover>
    );
}
