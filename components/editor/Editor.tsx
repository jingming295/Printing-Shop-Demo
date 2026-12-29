"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLang, useWords } from "@/components/WordsProvider";
import { useQuery } from "@/hooks/useQuery";
import { useShopName } from "@/hooks/useShopName";
import { EditorContext, EditorStore, inkOn, TOOLS, useEditor, useStore, type Drawer, type Tool } from "@/lib/design/editor";
import { cn } from "@/lib/utils";
import { getShop, useShop } from "@/lib/store/shop";
import { Foot, MorePanel, PhoneTools, PhoneTop, Rail, Save, Sides, TopBar } from "./Bars";
import { CheckPanel } from "./CheckPanel";
import { DesignPicker } from "./DesignPicker";
import { plainText, useKeys } from "./keys";
import { LayersPanel } from "./LayersPanel";
import { ObjectBar, PhoneBar } from "./ObjectBar";
import { Heading, ObjectPanel } from "./ObjectPanel";
import { BackgroundPanel, CodePanel, FilesPanel, PhotosPanel, ShapesPanel, StickersPanel, TemplatesPanel, TextPanel, type PanelProps } from "./panels";
import { Dialogs } from "./Preview";
import { Stage } from "./Stage";
import { Uploads } from "./Uploads";

const PANELS: Record<Tool, React.ComponentType<PanelProps>> = {
    templates: TemplatesPanel, text: TextPanel, photos: PhotosPanel, stickers: StickersPanel,
    shapes: ShapesPanel, code: CodePanel, background: BackgroundPanel, files: FilesPanel,
};

const isTool = (drawer: Drawer | null): drawer is Tool => TOOLS.some((tool) => tool === drawer);

const LEAVING = ["beforeunload", "pagehide"] as const;

function useMedia(query: string)
{
    return useSyncExternalStore((changed) =>
    {
        const media = window.matchMedia(query);
        media.addEventListener("change", changed);
        return () => media.removeEventListener("change", changed);
    }, () => window.matchMedia(query).matches, () => false);
}

interface LayoutProps
{
    packs: number;
    visits: Map<string, string>;
}

function Desk({ packs, visits }: LayoutProps)
{
    const t = useWords("editor"), drawer = useEditor((state) => state.drawer), tool = isTool(drawer) ? drawer : "templates", Panel = PANELS[tool];
    const nothing = useEditor((state) => !state.picked.length);
    const side = "thin-scroll min-h-0 overflow-y-auto overscroll-contain bg-white px-4 pt-4.5 pb-6";
    return (
        <div className="grid h-full grid-cols-[84px_292px_minmax(0,1fr)_300px] grid-rows-[64px_minmax(0,1fr)_52px] max-2xl:grid-cols-[80px_272px_minmax(0,1fr)_296px]">
            <div className="col-span-4 grid"><TopBar packs={packs} /></div>
            <div className="row-span-2 grid min-h-0"><Rail tool={tool} /></div>
            <section aria-label={t.tool[tool]} className={cn(side, "row-span-2 border-r border-work-line")}>
                <h2 className="mb-3 font-sans text-[18px] leading-6 font-bold">{t.tool[tool]}</h2>
                {tool === "templates" && <DesignPicker visits={visits} />}
                <Panel phone={false} />
            </section>
            <Stage phone={false} pad={[97, 36, 42, 58]}><ObjectBar /></Stage>
            <aside aria-label={t.settings} className={cn(side, "row-span-2 border-l border-work-line")}>
                <ObjectPanel phone={false} />
                <Heading className={nothing ? "mt-0" : undefined}>{t.layers}</Heading>
                <LayersPanel phone={false} />
                <Heading>{t.check}</Heading>
                <CheckPanel phone={false} />
            </aside>
            <Foot />
        </div>
    );
}

// 手机和平板：工具从下面拉出来；横着拿时，工具在左边，抽屉在右边
function Phone({ packs, visits }: LayoutProps)
{
    const store = useStore(), t = useWords("editor"), drawer = useEditor((state) => state.drawer), nothing = useEditor((state) => !state.picked.length);
    const twoSides = useEditor((state) => state.doc.pages.length > 1);
    const side = useMedia("(orientation: landscape) and (max-height: 540px), (orientation: landscape) and (min-width: 821px)");
    // 键盘弹出来以后只剩一小块，先让出地方
    const tight = useMedia("(max-height: 520px)") && !side;
    const open = drawer === "object" && nothing ? null : drawer;
    const names: Record<Exclude<Drawer, Tool>, string> = { object: t.adjust, layers: t.layers, check: t.check, more: t.more };
    const Panel = isTool(open) ? PANELS[open] : null;
    const back = open && !["templates", "text", "photos", "stickers", "more", "object"].includes(open);
    return (
        <div className="flex h-full flex-col">
            <PhoneTop packs={packs} />
            <div className={cn("flex min-h-0 flex-1", side ? "flex-row" : "flex-col")}>
                {side && <PhoneTools side />}
                <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
                    <Stage phone pad={[twoSides ? 62 : side ? 14 : 12, 24, side ? 14 : 12, 24]} className="flex-1" />
                    <div className="pointer-events-none absolute inset-x-0 top-2.5 flex justify-center *:pointer-events-auto"><Sides phone /></div>
                    {(!open || side) && <PhoneBar />}
                </div>
                {open && (
                    <section aria-label={isTool(open) ? t.tool[open] : names[open]} className={cn("relative flex flex-none flex-col bg-white", side ? "w-75 border-l border-work-line" : cn("rounded-t-drawer border-t border-work-line shadow-drawer", tight ? "h-52" : "h-83"))}>
                        <div className={cn("flex flex-none items-center justify-between pr-1.5", side ? "h-12" : "h-14", back ? "pl-1.5" : "pl-4.5")}>
                            {back && <Button variant="work-ghost" size="icon" aria-label={t.backTools} onClick={() => store.set({ drawer: "more" })}><Icon name="back" weight={2} /></Button>}
                            <h2 className="flex-1 font-sans text-[18px] leading-6 font-bold">{isTool(open) ? t.tool[open] : names[open]}</h2>
                            {open === "more" && <Save />}
                            <Button variant="work-ghost" size="icon" aria-label={t.close} onClick={() => store.set({ drawer: null })}><Icon name="close" size={22} weight={2} /></Button>
                        </div>
                        <div key={open} className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4.5 pb-4.5">
                            {open === "templates" && <DesignPicker visits={visits} phone />}
                            {Panel ? <Panel phone /> : open === "object" ? <ObjectPanel phone /> : open === "layers" ? <LayersPanel phone /> : open === "check" ? <CheckPanel phone /> : <MorePanel />}
                        </div>
                    </section>
                )}
                {!side && !tight && <PhoneTools side={false} />}
            </div>
        </div>
    );
}

function Opened({ store, packs, visits }: LayoutProps & { store: EditorStore })
{
    // 跟 globals.css 里的 desk 一样宽
    const wide = useMedia("(min-width: 1261px)"), lang = useLang();
    const addText = useMemo(() => (text: string) =>
    {
        const { width, height } = store.state.doc;
        return plainText(width, height, inkOn(store.page.ground))(text);
    }, [store]);
    useKeys(store, addText);

    // 第一次存好以后，网址换成这份设计的，刷新或收藏都回得来
    const [id, setId] = useState(store.state.id);
    useEffect(() => store.subscribe(() => setId(store.state.id)), [store]);
    useEffect(() =>
    {
        const now = new URLSearchParams(window.location.search);
        if (id && now.get("design") !== id) window.history.replaceState(null, "", `${window.location.pathname}?design=${id}&packs=${packs}`);
    }, [id, packs]);

    useEffect(() =>
    {
        const keep = () => { store.flush(); };
        const hidden = () => { if (document.visibilityState === "hidden") keep(); };
        // 换到别的网站时，Safari 只有 beforeunload 还来得及写进去；手机上关掉要靠另外两个
        for (const leaving of LEAVING) window.addEventListener(leaving, keep);
        document.addEventListener("visibilitychange", hidden);
        return () =>
        {
            for (const leaving of LEAVING) window.removeEventListener(leaving, keep);
            document.removeEventListener("visibilitychange", hidden);
            keep();
        };
    }, [store]);

    return (
        <EditorContext value={store}>
            <Uploads>
                {/* 换语言、换宽度时，画布重新量一次大小 */}
                <div key={`${lang} ${wide}`} className="h-full">{wide ? <Desk packs={packs} visits={visits} /> : <Phone packs={packs} visits={visits} />}</div>
                <Dialogs />
            </Uploads>
        </EditorContext>
    );
}

function Gone({ title, text }: { title: string; text: string })
{
    const t = useWords("editor");
    return (
        <div className="grid h-full place-items-center bg-white px-6 text-center">
            <div className="max-w-[520px] pb-16">
                <h2 className="font-sans text-[24px] leading-8 font-bold">{title}</h2>
                <p className="mt-2 text-[16px] leading-6 text-balance text-work-soft">{text}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <PageLink href="/editor" className={buttonVariants({ variant: "work", size: "work" })}>{t.startNew}</PageLink>
                    <PageLink href="/products" className={buttonVariants({ variant: "work-outline", size: "work" })}>{t.seeProducts}</PageLink>
                </div>
            </div>
        </div>
    );
}

interface Start
{
    asked: string;
    store: EditorStore | null;
    gone?: "design" | "product";
}

// 网址说要开什么：?design= 是存过的，?product=&template= 是新的，什么都没有就是海报
export function Editor()
{
    const t = useWords("editor"), lang = useLang(), shopName = useShopName(), ready = useShop((shop) => shop.ready);
    const [design, product, template, upload, amount] = [useQuery("design"), useQuery("product"), useQuery("template"), useQuery("upload"), useQuery("packs")];
    const [start, setStart] = useState<Start | null>(null);
    // 只记住这次打开编辑器后用过的产品，不自动改到上次的稿子。
    const [visits] = useState(() => new Map<string, string>());
    const asked = design ? `design ${design}` : `new ${product ?? ""} ${template ?? ""} ${upload ?? ""}`;

    if (ready && start?.asked !== asked && !(design && start?.store?.state.id === design))
    {
        const { designs, products } = getShop(), kept = designs.find(({ id }) => id === design);
        const wanted = products.find(({ id }) => id === (kept?.product ?? product ?? "posters"));
        const gone = design && !kept ? "design" : !wanted ? "product" : undefined;
        const store = gone ? null : new EditorStore({ product: wanted!, lang, shopName, blank: t.blank, design: kept, template: upload ? null : template });
        if (store && upload && !kept) store.state.drawer = "files";
        else if (store && start?.store?.state.drawer === "templates") store.state.drawer = "templates";
        setStart({ asked, store, gone });
    }

    if (!start) return <div role="status" className="grid h-full place-items-center text-[16px] font-semibold text-work-soft">{t.loading}</div>;
    if (!start.store) return start.gone === "design" ? <Gone title={t.noDesign} text={t.noDesignText} /> : <Gone title={t.noProduct} text={t.noProductText} />;
    const { least } = start.store.product, packs = Math.max(least, Math.round(Number(amount)) || least);
    return <Opened key={start.asked} store={start.store} packs={packs} visits={visits} />;
}
