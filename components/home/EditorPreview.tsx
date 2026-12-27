import Image from "next/image";
import phone from "@/assets/pictures/editor-phone.webp";
import wide from "@/assets/pictures/editor-wide.webp";
import { PageLink } from "@/components/PageLink";
import { LiveName } from "@/components/product/ShopPicture";
import { buttonVariants } from "@/components/ui/button";
import type { NameSpot } from "@/constants/pictures";
import type { Texts } from "@/i18n";
import { cn } from "@/lib/utils";

const POSTER = { width: 1880, height: 800, lines: 2, fill: "#1E1C1A" } as const;
const WIDE: NameSpot[] = [{ ...POSTER, at: "translate(541.25 162.25) scale(0.2169) translate(1050 2440)" }];
const PHONE: NameSpot[] = [{ ...POSTER, at: "translate(68.8 70.52) scale(0.12019) translate(1050 2440)" }];

// 编辑器的真实画面，海报上的店名也跟着变
export function EditorPreview({ t }: { t: Texts["home"] })
{
    return (
        <section id="editor" className="on-black ink ink-black mx-8 overflow-hidden bg-ink px-8 pt-21 pb-18 text-paper max-md:mx-5 max-md:px-5 max-md:pt-15 max-md:pb-10 max-sm:mt-2 max-sm:pb-0">
            <div className="mx-auto mb-10 flex max-w-[760px] flex-col items-center gap-3.5 text-center">
                <h2 className="text-[clamp(36px,4.2vw,60px)] leading-[1.1] tracking-[-0.022em]">{t.editor}</h2>
                <p className="font-medium text-balance">{t.editorLead}</p>
                <PageLink href="/editor" aria-label={`${t.open}, ${t.editor}`} className={cn(buttonVariants({ variant: "red" }), "mt-2.5")}>
                    {t.open}
                </PageLink>
            </div>
            <PageLink
                href="/editor?product=posters&template=kite"
                aria-label={t.openPicture}
                className="relative mx-auto block max-w-[1240px] overflow-hidden rounded-[5px] max-sm:rounded-b-none"
            >
                <span className="relative block max-sm:hidden">
                    <Image src={wide} alt={t.editorPicture} sizes="(max-width: 1300px) 92vw, 1240px" quality={85} className="block h-auto w-full" />
                    <LiveName names={WIDE} width={1440} height={900} />
                </span>
                <span className="relative block sm:hidden">
                    <Image src={phone} alt={t.editorPicture} sizes="88vw" quality={85} className="block h-auto w-full" />
                    <LiveName names={PHONE} width={390} height={684} />
                </span>
            </PageLink>
        </section>
    );
}
