"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { DropCover } from "@/components/DropCover";
import { Icon } from "@/components/Icon";
import { ProductPicture } from "@/components/product/ProductPicture";
import { AlertDialog, AlertDialogClose, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { createFileInputController, FileInput, FileInputTrigger } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { PRODUCTS, TONES, type Product, type Tone } from "@/constants/products";
import { ACCEPT, FILE_LIMIT, FileTrouble } from "@/lib/design/files";
import { fill } from "@/lib/fill";
import { HTML_LANG, LANGS } from "@/lib/lang";
import { perWhat, pieceName, rm, workDays, type Pack, type Piece } from "@/lib/measure";
import { isPreset, TONE_CLASS } from "@/lib/product";
import { readProductPicture } from "@/lib/productPicture";
import { useShop } from "@/lib/store/shop";
import { fileOf } from "@/lib/store/types";
import { cn } from "@/lib/utils";
import { change, dropDraft, isDirty, NEW, saveDraft, useDesk } from "./desk";
import { AskBox, LABEL, Panel, WorkSelect } from "./parts";

const MOST = 1_000_000; // 件
const SHORT = { en: "EN", ms: "BM", zh: "中文" };
// 怎么卖：单卖、几件一包、几件一盒
const UNITS: [Pack, number][] = [["single", 1], ["pack", 5], ["pack", 10], ["pack", 20], ["pack", 25], ["pack", 50], ["box", 50], ["box", 100], ["box", 200], ["box", 500]];
const KINDS = ["card", "flyer", "poster", "piece"] as const satisfies Piece[];
const PAPERS = PRODUCTS.map(({ paper }) => paper);
const DAYS: [number, number][] = [[1, 2], [2, 3], [3, 5], [5, 7], [7, 10]];
const PICTURES_ONLY = ACCEPT.filter((type) => !type.includes("pdf"));
const TILE = "grid h-16.5 place-items-center rounded-work bg-work-tile p-[5px] hover:bg-[#e3e5e9]";

type Trouble = "type" | "size" | "broken";
type Change = (part: Partial<Product>) => void;

// 预设的七张，加上卖家自己的那一张
function Pictures({ product, own, onChange }: { product: Product; own?: string; onChange: Change })
{
    const t = useWords("seller"), lang = useLang();
    const [controller] = useState(createFileInputController), [reading, setReading] = useState(false), [trouble, setTrouble] = useState<Trouble | null>(null);
    const read = async (file: File) =>
    {
        setTrouble(null);
        setReading(true);
        try
        {
            const { id } = await readProductPicture(file);
            onChange({ picture: `file:${id}` });
        }
        catch (error)
        {
            const kind = error instanceof FileTrouble ? error.kind : "broken";
            setTrouble(kind === "type" || kind === "size" ? kind : "broken");
        }
        setReading(false);
    };
    const tiles = [...PRODUCTS.map(({ picture, name }) => ({ picture, name: name[lang] })), ...own ? [{ picture: own, name: t.own }] : []];

    return (
        <FileInput
            controller={controller}
            accept={PICTURES_ONLY}
            maxSize={FILE_LIMIT}
            announcement={() => null}
            className="contents"
            onValueChange={(_, { added: [file] }) =>
            {
                if (!file) return;
                read(file);
                queueMicrotask(() => controller.clear());
            }}
            onReject={([{ reasons }]) => setTrouble(reasons.includes("file-too-large") ? "size" : "type")}
        >
            <OneOf aria-label={t.picture} value={product.picture} onValueChange={(picture) => onChange({ picture })} className="grid grid-cols-4 gap-1.5">
                {tiles.map(({ picture, name }) => (
                    <Toggle key={picture} value={picture} aria-label={fill(t.pictureThis, name)} className={cn(TILE, "aria-pressed:shadow-[inset_0_0_0_2px_var(--color-work-blue)]")}>
                        <span className="grid h-14 w-full place-items-center [container-type:size]"><ProductPicture box picture={picture} sizes="90px" /></span>
                    </Toggle>
                ))}
                <FileInputTrigger
                    aria-label={own ? undefined : t.uploadPicture}
                    className={cn(TILE, "border border-dashed border-work-off text-[13px] leading-4 font-semibold", own && "col-span-full h-11 grid-flow-col justify-center gap-2 text-[14px] leading-5")}
                >
                    {own ? <><Icon name="upload" size={18} />{t.uploadOther}</> : <span className="grid justify-items-center gap-1"><Icon name="upload" />{t.upload}</span>}
                </FileInputTrigger>
            </OneOf>
            <DropCover text={t.drop} />
            {reading && <p role="status" className="mt-2 text-work-soft">{t.reading}</p>}
            {trouble && <p role="alert" className="mt-2 font-semibold text-red-small">{t.errors[trouble]}</p>}
        </FileInput>
    );
}

function Names({ product, wrong, onChange }: { product: Product; wrong: boolean; onChange: Change })
{
    const t = useWords("seller");
    return (
        <div className="grid gap-1.5">
            {LANGS.map((code) => (
                <label key={code} className={cn("flex h-11 items-center gap-2 rounded-work bg-work-tile px-3 text-work-soft focus-within:shadow-[inset_0_0_0_2px_var(--color-work-blue)]", wrong && "shadow-[inset_0_0_0_2px_var(--color-red)]")}>
                    <span aria-hidden="true" className="w-8.5 flex-none">{SHORT[code]}</span>
                    <Input
                        variant="bare"
                        lang={HTML_LANG[code]}
                        aria-label={t.nameIn[code]}
                        aria-invalid={wrong || undefined}
                        maxLength={40}
                        autoComplete="off"
                        value={product.name[code]}
                        onValueChange={(value) => onChange({ name: { ...product.name, [code]: value } })}
                        className="h-full border-0 bg-transparent p-0 text-[15px] leading-[22px] font-semibold text-work-ink outline-none"
                    />
                </label>
            ))}
            {wrong && <p role="alert" className="font-semibold text-red-small">{t.needName}</p>}
        </div>
    );
}

// 左右两格
const Two = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-x-2.5">{children}</div>;

function Field({ label, children }: { label: string; children: React.ReactNode })
{
    return <div className="min-w-0"><p aria-hidden="true" className={LABEL}>{label}</p>{children}</div>;
}

function Selling({ product, onChange }: { product: Product; onChange: Change })
{
    const t = useWords("seller"), { price: priceName, least: leastName, paper, ready } = useWords("common"), lang = useLang();
    const categories = useShop((shop) => shop.categories);
    const { price, per, pack, piece, least } = product, count = least * per;
    const units = UNITS.some(([kind, size]) => kind === pack && size === per) ? UNITS : [...UNITS, [pack, per] as [Pack, number]];
    const days = DAYS.some((some) => String(some) === String(product.days)) ? DAYS : [...DAYS, product.days];
    const size = { min: 20, max: 3000, step: 1, largeStep: 10, suffix: "mm" };

    return (
        <>
            <Two>
                <Field label={priceName}>
                    <NumberInput aria-label={priceName} prefix="RM" min={0.01} max={99999} step={0.01} largeStep={1} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }} value={price} onValueChange={(value) => { if (value) onChange({ price: value }); }} />
                </Field>
                <Field label={t.per}>
                    <WorkSelect
                        label={t.per}
                        value={`${pack}-${per}`}
                        items={units.map(([kind, size]) => ({ value: `${kind}-${size}`, label: perWhat(lang, { pack: kind, per: size, piece }) }))}
                        onChange={(next) =>
                        {
                            const [kind, size] = next.split("-"), per = Number(size);
                            // 换了包装，最少还是差不多那么多件
                            onChange({ pack: kind as Pack, per, least: Math.ceil(count / per) });
                        }}
                    />
                </Field>
            </Two>
            <Two>
                <Field label={leastName}>
                    <NumberInput aria-label={leastName} suffix={pieceName(lang, piece, count)} min={per} max={MOST} step={per} value={count} onValueChange={(value) => { if (value) onChange({ least: Math.ceil(value / per) }); }} />
                </Field>
                <Field label={t.category}>
                    <WorkSelect label={t.category} value={product.category} items={categories.map(({ id, name }) => ({ value: id, label: name[lang] }))} onChange={(category) => onChange({ category })} />
                </Field>
            </Two>
            {!isPreset(product) && (
                <>
                    <Field label={t.kind}>
                        <WorkSelect label={t.kind} value={piece} items={KINDS.map((kind) => ({ value: kind, label: t.kinds[kind] }))} onChange={(next) => onChange({ piece: next as Piece })} />
                    </Field>
                    <Two>
                        <Field label={t.width}><NumberInput aria-label={t.width} {...size} value={product.width} onValueChange={(width) => { if (width) onChange({ width }); }} /></Field>
                        <Field label={t.height}><NumberInput aria-label={t.height} {...size} value={product.height} onValueChange={(height) => { if (height) onChange({ height }); }} /></Field>
                    </Two>
                    <Field label={paper}>
                        <WorkSelect label={paper} value={product.paper.en} items={PAPERS.map((words) => ({ value: words.en, label: words[lang] }))} onChange={(next) => onChange({ paper: PAPERS.find(({ en }) => en === next)! })} />
                    </Field>
                    <Field label={ready}>
                        <WorkSelect label={ready} value={String(product.days)} items={days.map((some) => ({ value: String(some), label: workDays(lang, some) }))} onChange={(next) => onChange({ days: next.split(",").map(Number) as [number, number] })} />
                    </Field>
                </>
            )}
        </>
    );
}

interface ProductPanelProps extends Pick<React.ComponentProps<typeof Panel>, "open" | "onClose" | "heading">
{
    saved: Product; // 店里现在的样子
    onSaved: (id: string) => void;
    onDelete: () => void;
}

// 右边改一个产品。这里马上看得到，按了保存才进网店
export function ProductPanel({ saved, onSaved, onDelete, ...panel }: ProductPanelProps)
{
    const t = useWords("seller"), lang = useLang(), desk = useDesk(), { id } = saved;
    const mine = desk.draft?.base.id === id, dirty = mine && isDirty(desk);
    const product = { ...saved, ...mine && desk.draft!.changes }, { tone, picture } = product;
    const name = product.name[lang].trim() || saved.name[lang] || t.fresh, price = `${rm(product.price, true)}`, unit = perWhat(lang, product);
    // 换回预设的图以后，自己上传的那张还留在格子里，直到保存
    const [last, setLast] = useState<string>(), own = fileOf(picture) ? picture : last ?? (fileOf(saved.picture) ? saved.picture : undefined);
    const done = desk.done === id && !dirty;
    const onChange: Change = (part) =>
    {
        if (fileOf(part.picture ?? "")) setLast(part.picture);
        else if (part.picture && own) setLast(own);
        change(id, part);
    };
    const save = () =>
    {
        const next = saveDraft();
        if (!next) return;
        setLast(undefined);
        onSaved(next);
    };

    return (
        <Panel
            {...panel}
            label={name}
            action={id !== NEW && (
                <AlertDialog>
                    <AlertDialogTrigger aria-label={fill(t.delete, name)} className={buttonVariants({ variant: "work-ghost", size: "icon" })}><Icon name="trash" /></AlertDialogTrigger>
                    <AskBox title={fill(t.deleteAsk, name)} text={t.deleteText}>
                        <AlertDialogClose variant="work" size="work" data-agent-confirm={`${fill(t.deleteAsk, name)} ${t.deleteText}`} onClick={onDelete}>{t.deleteYes}</AlertDialogClose>
                        <AlertDialogClose variant="work-outline" size="work">{t.deleteNo}</AlertDialogClose>
                    </AskBox>
                </AlertDialog>
            )}
            foot={(
                <div className="flex flex-none justify-end gap-2 border-t border-work-line bg-white px-5 py-3 max-xl:sticky max-xl:bottom-0 max-xl:pb-[max(12px,env(safe-area-inset-bottom))]">
                    <Button variant="work" size="work" focusableWhenDisabled disabled={!dirty} onClick={save} className="flex-1 font-bold md:max-xl:max-w-70 data-disabled:bg-work-tile data-disabled:text-work-soft data-disabled:opacity-100">{done ? <><Icon name="check" size={18} weight={2.4} />{t.saved}</> : t.save}</Button>
                    <Button variant="work-outline" size="work" focusableWhenDisabled disabled={!dirty} onClick={dropDraft} className="text-[14px]">{t.undo}</Button>
                </div>
            )}
        >
            <div className="grid gap-x-10 @min-[660px]/panel:grid-cols-2">
                <div>
                    <AgentInfo label={t.preview} value={`${name}, ${price} ${unit}, ${fill(t.colorThis, t.tones[tone])}`}>
                        <div className={cn("ink relative h-59 overflow-hidden rounded-paper", TONE_CLASS[tone])}>
                            <span className="absolute top-4.5 right-5 bottom-4.5 left-[42%] grid place-items-center [container-type:size]"><ProductPicture box picture={picture} sizes="230px" /></span>
                            <p className="figures absolute bottom-4 left-4.5 w-[38%] text-[15px] leading-[21px] font-medium"><b className="block text-[19px] leading-6 break-words">{name}</b>{price}<br />{unit}</p>
                        </div>
                    </AgentInfo>
                    <p aria-hidden="true" className={LABEL}>{t.picture}</p>
                    <Pictures product={product} own={own} onChange={onChange} />
                    <p aria-hidden="true" className={LABEL}>{t.color}</p>
                    <OneOf aria-label={t.color} value={tone} onValueChange={(next) => onChange({ tone: next as Tone })} className="grid grid-cols-7 gap-0.5">
                        {TONES.map((each) => <Toggle key={each} value={each} aria-label={fill(t.colorThis, t.tones[each])} title={t.tones[each]} className={cn("h-11 rounded-work border-3 border-white aria-pressed:shadow-[0_0_0_2px_var(--color-work-blue)]", TONE_CLASS[each])} />)}
                    </OneOf>
                </div>
                <div>
                    <p aria-hidden="true" className={cn(LABEL, "@min-[660px]/panel:mt-0")}>{t.name}</p>
                    <Names product={product} wrong={mine && desk.needName} onChange={onChange} />
                    <Selling product={product} onChange={onChange} />
                </div>
            </div>
        </Panel>
    );
}
