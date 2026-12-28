"use client";

import { useEffect, useRef, useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { DesignThumb } from "@/components/order/DesignThumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLang, useWords } from "@/components/WordsProvider";
import { fill } from "@/lib/fill";
import { LANGS } from "@/lib/lang";
import { perWhat, pieces, rm } from "@/lib/measure";
import { addCategory, deleteCategory, deleteProduct, saveProduct, useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";
import { isWide, useChosen } from "./chosen";
import { dropDraft, isDirty, leave, leaveCategory, NEW, savedProduct, say, startNew, useDesk } from "./desk";
import { Middle, OUTLINE, Rail } from "./parts";
import { ProductPanel } from "./ProductPanel";

const ALL = "all";

// 六栏。窄一点时收起品类；手机上只留图、名称和开关
const COLUMNS = "grid grid-cols-[60px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,.9fr)_52px] items-center gap-x-4.5 px-4 @max-[690px]/list:grid-cols-[60px_minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,.9fr)_52px]";

// 左栏最后的“加新品类”
function NewCategory({ onAdd }: { onAdd: (name: string) => void })
{
    const t = useWords("seller"), [typed, setTyped] = useState<string | null>(null), button = useRef<HTMLButtonElement>(null);
    const stop = () =>
    {
        setTyped(null);
        requestAnimationFrame(() => button.current?.focus());
    };
    const add = () =>
    {
        if (!typed?.trim()) return stop();
        setTyped(null);
        onAdd(typed.trim());
    };
    if (typed === null) return <Button ref={button} variant="bare" size="bare" onClick={() => setTyped("")} className={cn(OUTLINE, "mt-2.5 flex-none max-md:mx-4 max-md:self-start")}><Icon name="plus" size={16} weight={2} />{t.newCategory}</Button>;
    return (
        <div className="mt-2.5 flex gap-1.5 max-md:mx-4">
            <Input
                variant="work"
                autoFocus
                aria-label={t.categoryName}
                placeholder={t.categoryName}
                maxLength={24}
                autoComplete="off"
                enterKeyHint="done"
                value={typed}
                onValueChange={setTyped}
                onKeyDown={(event) =>
                {
                    if (event.key === "Escape") stop();
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault(); // 不然这一下回车会接着按到刚出现的按钮
                    add();
                }}
            />
            <Button variant="work" size="work" onClick={add}>{t.add}</Button>
        </div>
    );
}

export function Products()
{
    const t = useWords("seller"), { price, least } = useWords("common"), lang = useLang(), desk = useDesk();
    const { ready, products, categories } = useShop((shop) => shop);
    const [wanted, setWanted] = useState(ALL), [added, setAdded] = useState("");
    const { asked, open, close, heading } = useChosen("id");

    const kind = categories.some(({ id }) => id === wanted) ? wanted : ALL;
    const rows = products.filter(({ category }) => kind === ALL || category === kind);
    const kinds = [{ id: ALL, name: t.allProducts, count: products.length }, ...categories.map(({ id, name }) => ({ id, name: name[lang], count: products.filter(({ category }) => category === id).length }))];
    // 网址里没有写：上次没改完的那个，不然就是第一个
    const found = asked === NEW || products.some(({ id }) => id === asked) ? asked : null;
    const chosen = found ?? desk.draft?.base.id ?? products[0]?.id, saved = chosen ? savedProduct(chosen) ?? products[0] : undefined;

    // 有改动没保存，先问一声再换
    const then = (next: () => void) => { leave().then((go) => { if (go) next(); }); };
    const add = () => then(() =>
    {
        startNew(kind === ALL ? categories[0]?.id ?? "" : kind);
        open(NEW);
        if (isWide()) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-panel] input[lang^="${lang}"]`)?.focus());
    });
    const addKind = (name: string) =>
    {
        const same = categories.find((category) => LANGS.some((code) => category.name[code].toLowerCase() === name.toLowerCase()));
        const { id } = same ?? addCategory(name);
        setWanted(id);
        setAdded(id);
    };
    const removeKind = () =>
    {
        leaveCategory(kind, categories.find(({ id }) => id !== kind)!.id);
        deleteCategory(kind);
    };
    const remove = async () =>
    {
        dropDraft();
        if (chosen) await deleteProduct(chosen);
        close();
        if (isWide()) requestAnimationFrame(() => heading.current?.focus());
    };

    // 小屏上按了浏览器的返回键，可是改动还没保存：补问一次
    const before = useRef(asked);
    useEffect(() =>
    {
        const from = before.current;
        before.current = asked;
        if (from && !asked && isDirty()) leave().then((go) => { if (!go) open(from); });
    });

    return (
        <>
            <Rail title={t.categories} value={kind} onChange={setWanted} items={kinds}><NewCategory onAdd={addKind} /></Rail>
            <Middle>
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <h1 className="min-w-0 font-sans text-[22px] leading-[30px] font-bold tracking-[-0.01em] break-words">{kinds.find(({ id }) => id === kind)!.name}</h1>
                    <Button variant="work" size="work" onClick={add} className="px-4.5 font-bold"><Icon name="plus" size={18} weight={2.4} />{t.addProduct}</Button>
                </div>
                <div className="@container/list overflow-hidden rounded-work border border-work-line bg-white">
                    <div aria-hidden="true" className={cn(COLUMNS, "h-10 text-[13px] leading-[18px] font-semibold text-work-soft @max-[500px]/list:hidden")}>
                        <span />
                        <span>{t.name}</span>
                        <span className="@max-[690px]/list:hidden">{t.category}</span>
                        <span>{price}</span>
                        <span>{least}</span>
                        <span>{t.shown}</span>
                    </div>
                    <ul className="min-h-20 @min-[500px]/list:border-t @min-[500px]/list:border-work-line">
                        {ready && rows.map((product) =>
                        {
                            const { id, tone, picture, shown } = product, name = product.name[lang], on = id === chosen;
                            const category = kinds.find((item) => item.id === product.category)?.name ?? "", cost = rm(product.price, true), unit = perWhat(lang, product), amount = pieces(lang, product.piece, product.least * product.per);
                            return (
                                <li key={id} className="border-t border-work-line first:border-t-0">
                                    <AgentInfo
                                        label={`${name}, ${t.category}`}
                                        value={`${category}. ${cost} ${unit}. ${least}: ${amount}. ${shown ? t.isShown : t.notShown}`}
                                        className={cn(COLUMNS, "relative min-h-20 @max-[500px]/list:min-h-25 @max-[500px]/list:grid-cols-[60px_minmax(0,1fr)_auto] @max-[500px]/list:gap-x-3.5 @max-[500px]/list:px-3", on ? "xl:bg-work-pick" : "hover:bg-[#f7f7f8]")}
                                    >
                                        <DesignThumb tone={tone} picture={picture} className="size-15 overflow-hidden rounded-paper" />
                                        <span className="min-w-0">
                                            <Button
                                                variant="bare"
                                                size="bare"
                                                data-row={id}
                                                aria-current={on ? "true" : undefined}
                                                onClick={() => (id === found ? undefined : then(() => open(id)))}
                                                className={cn("-my-2.75 max-w-full justify-start py-2.75 text-left text-[16px] leading-[22px] font-bold break-words after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-work-blue)]", on && "xl:text-work-blue")}
                                            >
                                                {name}
                                            </Button>
                                            <span className="figures hidden text-work-soft @max-[500px]/list:block">{cost} <span className="inline-block">{unit}</span></span>
                                        </span>
                                        <span className="min-w-0 break-words @max-[690px]/list:hidden">{category}</span>
                                        <span className="figures min-w-0 @max-[500px]/list:hidden"><b className="block font-semibold">{cost}</b><span className="text-work-soft">{unit}</span></span>
                                        <span className="figures min-w-0 @max-[500px]/list:hidden">{amount}</span>
                                        <Switch aria-label={fill(t.shownThis, name)} checked={shown} onCheckedChange={(next) => { saveProduct({ ...product, shown: next }); }} className="relative z-1" />
                                    </AgentInfo>
                                </li>
                            );
                        })}
                        {ready && !rows.length && (
                            <li className="flex flex-col items-center gap-4 px-4 py-14 text-center">
                                <p className="text-[16px] leading-6 font-semibold">{kind === ALL ? t.noProducts : t.empty}</p>
                                <span className="flex flex-wrap justify-center gap-2">
                                    <Button variant="work-outline" size="work" autoFocus={added === kind} aria-label={`${t.addProduct}, ${kinds.find(({ id }) => id === kind)!.name}`} onClick={add}><Icon name="plus" size={18} weight={2} />{t.addProduct}</Button>
                                    {kind !== ALL && categories.length > 1 && <Button variant="work-ghost" size="work" data-agent-confirm={fill(t.deleteCategoryAsk, kinds.find(({ id }) => id === kind)!.name)} onClick={removeKind}><Icon name="trash" size={18} />{t.deleteCategory}</Button>}
                                </span>
                            </li>
                        )}
                    </ul>
                </div>
            </Middle>
            {ready && saved && (
                <ProductPanel
                    key={saved.id}
                    saved={saved}
                    open={!!found}
                    onClose={() => then(() => close())}
                    heading={heading}
                    onDelete={remove}
                    onSaved={(id) =>
                    {
                        say(t.savedNow);
                        if (!isWide()) return close(id);
                        if (saved.id !== NEW) return;
                        open(id);
                        requestAnimationFrame(() => heading.current?.focus());
                    }}
                />
            )}
        </>
    );
}
