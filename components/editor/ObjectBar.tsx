"use client";

import { Icon, type IconName } from "@/components/Icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Tip } from "@/components/ui/tooltip";
import { useWords } from "@/components/WordsProvider";
import { getArt } from "@/lib/design/art";
import { useEditor, usePicked, useStore } from "@/lib/design/editor";
import { colorsIn, inOneInk } from "@/lib/design/recolor";
import type { Item } from "@/lib/design/types";
import { cn } from "@/lib/utils";
import { Inks } from "./Colors";
import { usePickedName } from "./names";
import { Curve, FONT_LIST, fontLook, setFont, SizeField, Spacing, useTexts } from "./text";

export const artOf = (item: Item) => (item.kind === "sticker" ? getArt(item.art) : undefined);

// 带提示的图标按钮
export function IconButton({ icon, label, side = "bottom", weight, ...props }: { icon: IconName; label: string; side?: "top" | "bottom" | "left" | "right"; weight?: number } & Omit<React.ComponentProps<typeof Button>, "children">)
{
    return (
        <Tip text={label} side={side}>
            <Button variant="work-ghost" size="icon" aria-label={label} focusableWhenDisabled {...props}><Icon name={icon} weight={weight} /></Button>
        </Tip>
    );
}

function BarPopover({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode })
{
    return (
        <Popover>
            <Tip text={label}>
                <PopoverTrigger aria-label={label} className={buttonVariants({ variant: "work-ghost", size: "icon", className: "data-open:bg-work-pick data-open:text-work-blue" })}><Icon name={icon} /></PopoverTrigger>
            </Tip>
            <PopoverContent className="w-72">
                <PopoverTitle className="sr-only">{label}</PopoverTitle>
                {children}
            </PopoverContent>
        </Popover>
    );
}

// 整个对象只用一种颜色，也可以换回来
function OneInk()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), ids = picked.map(({ id }) => id);
    const changed = picked.some((item) => (item.kind === "sticker" && item.colors) || (item.kind === "picture" && item.look?.ink));
    const [first] = picked, colors = first && colorsIn(first, artOf(first));
    return (
        <>
            <p aria-hidden="true" className="mb-3 text-[16px] leading-6 font-bold">{t.oneInk}</p>
            <Inks label={t.oneInk} value={colors?.length === 1 ? colors[0].color : undefined} onChange={(ink) => store.changeItems(ids, (item) => inOneInk(item, ink, artOf(item)))} />
            {changed && (
                <Button variant="work-outline" size="work" className="mt-3 w-full" onClick={() => store.changeItems(ids, (item) => (item.kind === "sticker" ? { ...item, colors: undefined } : item.kind === "picture" ? { ...item, look: { ...item.look, ink: undefined } } : item))}>
                    {t.oneInkOff}
                </Button>
            )}
        </>
    );
}

function FontSelect()
{
    const t = useWords("editor"), { texts, change } = useTexts();
    return (
        <Select value={texts[0].font} onValueChange={(family) => { if (family) change(setFont(family)); }}>
            <SelectTrigger variant="work" aria-label={t.font} className="w-32 bg-white hover:bg-work-tile 2xl:w-38" />
            <SelectContent className="w-60 rounded-work border-work-line bg-white">
                {FONT_LIST.map(({ family, name }) => <SelectItem key={family} value={family} className="rounded-work data-highlighted:bg-work-tile data-highlighted:text-work-ink"><span style={fontLook(family)} className="text-[18px]">{name}</span></SelectItem>)}
            </SelectContent>
        </Select>
    );
}

const Line = () => <span aria-hidden="true" className="mx-1 h-5.5 w-px flex-none bg-work-line" />;

// 画面上方的工具条，跟着选中的东西变
export function ObjectBar()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), name = usePickedName();
    const cropping = useEditor((state) => state.cropping), typing = useEditor((state) => state.typing);
    if (!picked.length) return null;

    const locked = picked.every((item) => item.locked), allText = picked.every(({ kind }) => kind === "text");
    const ids = picked.map(({ id }) => id);
    return (
        <div className="@container pointer-events-none absolute top-8.5 right-3 left-8.5 flex justify-center">
            <div
                role="toolbar"
                aria-label={name}
                // 正在打字时按工具条，键盘不离开画面
                onMouseDown={(event) => { if (typing && !(event.target as Element).closest("input")) event.preventDefault(); }}
                className="pointer-events-auto flex min-h-12 max-w-full items-center justify-center rounded-[6px] border border-work-line bg-white px-1 py-px text-[14px] leading-5 shadow-work"
            >
                {cropping ? (
                    <>
                        <span className="px-3 font-semibold">{t.cropHelp}</span>
                        <Button variant="work" size="work" className="my-0.5 min-h-10" onClick={() => store.set({ cropping: null })}>{t.cropDone}</Button>
                    </>
                ) : (
                    <>
                        <span className="hidden max-w-40 min-w-0 truncate px-2.5 font-semibold @min-[640px]:block">{name}</span>
                        <span className="hidden @min-[640px]:contents"><Line /></span>
                        {!locked && (allText ? (
                            <>
                                <FontSelect />
                                <SizeField />
                                <BarPopover icon="spacing" label={t.spacing}><Spacing /></BarPopover>
                                <BarPopover icon="curve" label={t.curve}><Curve /></BarPopover>
                            </>
                        ) : (
                            <>
                                <IconButton icon="flip" label={t.flip} onClick={() => store.changeItems(ids, (item) => ({ ...item, flip: !item.flip }))} />
                                <IconButton icon="front" label={t.toFront} onClick={() => store.order("front")} />
                                <BarPopover icon="color" label={t.oneInk}><OneInk /></BarPopover>
                            </>
                        ))}
                        {!locked && <Line />}
                        {!locked && <IconButton icon="copy" label={t.copy} onClick={store.duplicate} />}
                        <IconButton icon="lock" label={locked ? t.unlock : t.lock} aria-pressed={locked} onClick={() => store.changeItems(ids, (item) => ({ ...item, locked: locked ? undefined : true }))} />
                        {!locked && <IconButton icon="trash" label={t.del} onClick={() => store.remove()} />}
                    </>
                )}
            </div>
        </div>
    );
}

// 手机上选中一个东西时，画面下面的一排按钮
export function PhoneBar()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), name = usePickedName();
    const cropping = useEditor((state) => state.cropping);
    if (!picked.length) return null;

    const ids = picked.map(({ id }) => id), locked = picked.every((item) => item.locked), hasText = picked.some(({ kind }) => kind === "text");
    const button = { variant: "work-ghost", size: "icon" } as const;
    return (
        <div role="toolbar" aria-label={name} className="flex h-15 flex-none items-center border-t border-work-line bg-white px-2">
            {cropping ? (
                <>
                    <span className="min-w-0 flex-1 pr-2 pl-2.5 text-[14px] leading-5">{t.cropHelp}</span>
                    <Button variant="work" size="work" onClick={() => store.set({ cropping: null })}>{t.cropDone}</Button>
                </>
            ) : (
                <>
                    <Button {...button} aria-label={`${name}, ${t.settings}`} onClick={() => store.set({ drawer: "object" })} className="h-11 w-auto min-w-0 flex-1 justify-start gap-1 px-2.5 text-[15px] leading-5 font-bold">
                        <span className="truncate">{name}</span><Icon name="right" size={16} weight={2} className="rotate-90 text-work-soft" />
                    </Button>
                    {locked ? <Button {...button} aria-label={t.unlock} aria-pressed onClick={() => store.changeItems(ids, (item) => ({ ...item, locked: undefined }))}><Icon name="lock" /></Button> : (
                        <>
                            {hasText
                                ? <Button {...button} aria-label={t.edit} onClick={() => store.set({ drawer: "text" })}><Icon name="pencil" /></Button>
                                : <Button {...button} aria-label={t.flip} onClick={() => store.changeItems(ids, (item) => ({ ...item, flip: !item.flip }))}><Icon name="flip" /></Button>}
                            <Button {...button} aria-label={t.colors} onClick={() => store.set({ drawer: "object" })}><Icon name="color" /></Button>
                            <Button {...button} aria-label={t.toFront} onClick={() => store.order("front")} className={cn("max-[359px]:hidden")}><Icon name="front" /></Button>
                            <Button {...button} aria-label={t.copy} onClick={store.duplicate}><Icon name="copy" /></Button>
                            <Button {...button} aria-label={t.del} onClick={() => store.remove()}><Icon name="trash" /></Button>
                        </>
                    )}
                </>
            )}
        </div>
    );
}
