"use client";

import { useEffect, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useLang, useWords } from "@/components/WordsProvider";
import { templatesFor } from "@/constants/templates";
import { useEditor, useStore } from "@/lib/design/editor";
import { getShop, useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

const LIST = "rounded-work border-work-line bg-white";
const ROW = "rounded-work text-[15px] data-highlighted:bg-work-pick data-highlighted:text-work-blue";

// 每种产品各用一份稿。切回去时，数量和模板也按刚才那份打开。
export function DesignPicker({ visits, phone = false }: { visits: Map<string, string>; phone?: boolean })
{
    const store = useStore(), t = useWords("editor"), lang = useLang();
    const products = useShop((shop) => shop.products), designs = useShop((shop) => shop.designs);
    const current = store.product.id, id = useEditor((state) => state.id);
    const options = products.filter((product) => product.shown || product.id === current);
    const names = new Map(options.filter((product) => product.shown).map((product) => [product.id, product.name[lang]]));
    const drafts = designs.filter((design) => design.id !== id && names.has(design.product));
    const numbered = new Map<string, number>();
    const [opening, setOpening] = useState<string | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() =>
    {
        if (visits.size) trigger.current?.focus({ preventScroll: true });
    }, [visits]);

    async function open(product: string, design?: string)
    {
        if (opening || (!design && product === current)) return;
        setOpening(product);
        const source = trigger.current;
        await store.flush();
        // 保存期间可能又改了字、离开了页面，或在另一个标签页下架了产品。
        const { saving } = store.state, shop = getShop();
        const next = shop.products.find((item) => item.id === product && item.shown);
        const available = (key: string) => shop.designs.some((item) => item.id === key && item.product === product);
        if (!source?.isConnected || !next || saving === "failed" || saving === "waiting" || (design && !available(design)))
        {
            setOpening(null);
            return;
        }

        visits.set(current, window.location.search);
        const last = visits.get(product);
        const previous = new URLSearchParams(last).get("design");
        let search = last;
        if (design && design !== previous)
        {
            const packs = shop.basket.find((line) => line.design === design)?.packs ?? next.least;
            search = `?design=${design}&packs=${packs}`;
        }
        else if (last === undefined || (previous && !available(previous)))
        {
            search = `?product=${next.id}&template=${templatesFor(next)[0].id}`;
        }
        window.history.pushState(null, "", window.location.pathname + search);
    }

    return (
        <div className={cn("mb-3 grid gap-2", phone && drafts.length && "grid-cols-[minmax(0,1fr)_auto]")}>
            <Select value={opening ?? current} disabled={!!opening} onValueChange={(value) => { if (value) return open(value); }}>
                <SelectTrigger ref={trigger} variant="work" aria-label={t.productType} className="border border-work-edge bg-white hover:bg-work-tile" />
                <SelectContent className={LIST}>
                    {options.map((product) => <SelectItem key={product.id} value={product.id} className={ROW}>{product.name[lang]}</SelectItem>)}
                </SelectContent>
            </Select>
            {drafts.length > 0 && (
                <Select<string> value={null} disabled={!!opening} placeholder={phone ? t.drafts : t.openDesign} onValueChange={(value) =>
                {
                    const draft = drafts.find((item) => item.id === value);
                    if (draft) return open(draft.product, draft.id);
                }}>
                    <SelectTrigger variant="work" aria-label={t.openDesign} className="text-work-blue max-desk:gap-1 max-desk:px-2" />
                    <SelectContent className={`${LIST} w-64`}>
                        {drafts.map((draft) =>
                        {
                            const name = names.get(draft.product), key = `${draft.title} · ${name}`;
                            const number = (numbered.get(key) ?? 0) + 1;
                            numbered.set(key, number);
                            const title = number === 1 ? draft.title : `${draft.title} (${number})`;
                            return (
                                <SelectItem key={draft.id} value={draft.id} label={`${title} · ${name}`} className={ROW}>
                                    {draft.preview && <span aria-hidden="true" className="h-10 w-8 flex-none bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${draft.preview})` }} />}
                                    <span className="min-w-0 flex-1 break-words">
                                        {title}
                                        <span className="block text-[13px] font-medium text-work-soft">{name}</span>
                                    </span>
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
            )}
        </div>
    );
}
