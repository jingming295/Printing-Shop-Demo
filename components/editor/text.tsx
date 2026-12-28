"use client";

import { useMemo } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { NumberInput } from "@/components/ui/number-input";
import { Textarea } from "@/components/ui/textarea";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useWords } from "@/components/WordsProvider";
import { letteringOf, LETTERINGS, nearWeight } from "@/constants/lettering";
import { usePicked, useStore } from "@/lib/design/editor";
import { keepTop } from "@/lib/design/geometry";
import { heightOf } from "@/lib/design/marks";
import { fontStack, layoutText, withSize } from "@/lib/design/text";
import type { TextItem } from "@/lib/design/types";
import { cn } from "@/lib/utils";
import { Range } from "./Range";

export const POINT = 25.4 / 72; // 一点几毫米

const CHOICE = "grid size-11 place-items-center rounded-work hover:bg-work-tile aria-pressed:bg-work-pick aria-pressed:text-work-blue";

export function useTexts()
{
    const store = useStore(), picked = usePicked();
    const texts = useMemo(() => picked.filter((item): item is TextItem => item.kind === "text"), [picked]);
    const ids = texts.map(({ id }) => id);
    // 改了以后上边不动
    const change = (make: (item: TextItem) => TextItem, tag?: string) =>
        store.changeItems(ids, (item) => (item.kind === "text" ? keepTop(item, make(item)) : item), tag && `${tag} ${ids.join()}`);
    return { texts, change };
}

export const setFont = (family: string) => (item: TextItem): TextItem => ({ ...item, font: family, weight: nearWeight(letteringOf(family).weights, item.weight) });

// 选中的字可以在这里改，一组里有几段就给几格
export function WordsFields({ big }: { big?: boolean })
{
    const store = useStore(), t = useWords("editor"), { texts } = useTexts();
    return texts.slice(0, 4).map((item, i) => (
        <Textarea
            key={item.id}
            aria-label={i ? `${t.words} ${i + 1}` : t.words}
            placeholder={t.wordsPlace}
            rows={Math.min(4, Math.max(big ? 1 : 2, item.text.split("\n").length))}
            value={item.text}
            onValueChange={(text) => store.patch({ text }, "words", [item.id])}
            onBlur={() => { if (!item.text.trim()) store.remove([item.id]); }}
            disabled={item.locked}
            className={cn("mb-1.5", big && "text-[17px] font-semibold")}
        />
    ));
}

export function SizeField({ className }: { className?: string })
{
    const t = useWords("editor"), { texts, change } = useTexts();
    if (!texts.length) return null;
    const size = Math.round(layoutText(texts[0]).size / POINT * 10) / 10;
    const set = (points: number) => change((item) => withSize(item, Math.max(1, points) * POINT), "size");
    const step = size >= 100 ? 10 : size >= 40 ? 4 : size >= 16 ? 2 : 1;
    return (
        <div className={cn("flex items-center", className)}>
            <Button variant="work-ghost" size="icon" aria-label={t.smaller} onClick={() => set(size - step)}><Icon name="minus" size={16} /></Button>
            <NumberInput aria-label={t.size} value={size} min={1} max={4000} step={0.1} largeStep={10} format={{ maximumFractionDigits: 1, useGrouping: false }} onValueChange={(value) => { if (value) set(value); }} className="w-16 [&_input]:px-1 [&_input]:text-center" />
            <Button variant="work-ghost" size="icon" aria-label={t.bigger} onClick={() => set(size + step)}><Icon name="plus" size={16} /></Button>
        </div>
    );
}

// 对齐、粗细、斜体这些。电脑上字体、字号、字距和弯曲在画面上方的工具条里，手机上全放在这里
export function TextSettings({ phone }: { phone: boolean })
{
    const t = useWords("editor"), { texts, change } = useTexts();
    if (!texts.length) return null;
    const [first] = texts, { weights } = letteringOf(first.font);
    const styles = [["italic", t.italic, "italic"], ["underline", t.underline, "underline"]] as const;
    return (
        <>
            {phone && <SizeField className="mt-2" />}
            <div className="mt-2 flex flex-wrap justify-between gap-y-1">
                <OneOf aria-label={t.textAlign} value={first.align} onValueChange={(align) => change((item) => ({ ...item, align: align as TextItem["align"] }))} className="flex">
                    <Toggle value="left" aria-label={t.textLeft} className={CHOICE}><Icon name="align-left" /></Toggle>
                    <Toggle value="center" aria-label={t.textCenter} className={CHOICE}><Icon name="align-center" /></Toggle>
                    <Toggle value="right" aria-label={t.textRight} className={CHOICE}><Icon name="align-right" /></Toggle>
                </OneOf>
                <div role="group" aria-label={t.style} className="flex">
                    {styles.map(([key, label, icon]) => (
                        <Toggle key={key} aria-label={label} pressed={!!first[key]} onPressedChange={(on) => change((item) => ({ ...item, [key]: on || undefined }))} className={CHOICE}><Icon name={icon} /></Toggle>
                    ))}
                    <Toggle aria-label={t.capitals} pressed={!!first.upper} onPressedChange={(on) => change((item) => ({ ...item, upper: on || undefined }))} className={cn(CHOICE, "text-[15px] font-bold")}>AA</Toggle>
                </div>
            </div>
            {weights.length > 1 && (
                <OneOf aria-label={t.weight} value={String(first.weight)} onValueChange={(weight) => change((item) => ({ ...item, weight: Number(weight) }))} className="mt-1.5 grid auto-cols-fr grid-flow-col gap-1.5">
                    {weights.map((weight) => (
                        <Toggle key={weight} value={String(weight)} style={{ fontWeight: weight }} className="h-11 rounded-work bg-work-tile px-1 text-[14px] leading-5 aria-pressed:bg-work-pick aria-pressed:text-work-blue">
                            {t.weights[weight as keyof typeof t.weights]}
                        </Toggle>
                    ))}
                </OneOf>
            )}
            {phone && <Spacing className="mt-2" />}
            {!first.fit && <Range label={t.leading} value={first.leading} min={0.7} max={2.4} step={0.05} show={first.leading.toFixed(2)} onChange={(leading) => change((item) => ({ ...item, leading }), "leading")} className="mt-1" />}
            {phone && <Curve />}
            <Checkbox checked={!!first.fit} onCheckedChange={(on) => change((item) => (on ? { ...item, fit: heightOf(item), curve: undefined } : withSize(item, layoutText(item).size)))}>{t.fitBox}</Checkbox>
        </>
    );
}

export function Spacing({ className }: { className?: string })
{
    const t = useWords("editor"), { texts, change } = useTexts();
    return texts.length > 0 && <Range label={t.spacing} value={texts[0].spacing} min={-100} max={500} step={5} onChange={(spacing) => change((item) => ({ ...item, spacing }), "spacing")} className={className} />;
}

export function Curve({ className }: { className?: string })
{
    const t = useWords("editor"), { texts, change } = useTexts();
    return texts.length > 0 && (
        <Range
            label={t.curve}
            value={texts[0].curve ?? 0}
            min={-100}
            max={100}
            onChange={(curve) => change((item) => ({ ...(item.fit ? withSize(item, layoutText(item).size) : item), curve: Math.abs(curve) < 3 ? undefined : curve }), "curve")}
            className={className}
        />
    );
}

// 用自己的样子写出每个字体的名字
export const fontLook = (family: string): React.CSSProperties =>
{
    const { weights } = letteringOf(family);
    return { fontFamily: fontStack(family), fontWeight: weights.at(-1) };
};

export const FONT_LIST = LETTERINGS.map(({ family, name, han }) => ({ family, name, lang: family === han ? "zh" : undefined }));
