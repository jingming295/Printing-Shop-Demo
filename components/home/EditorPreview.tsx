import Image from "next/image";
import phoneEn from "@/assets/pictures/editor-phone-en.webp";
import phoneMs from "@/assets/pictures/editor-phone-ms.webp";
import phoneZh from "@/assets/pictures/editor-phone-zh.webp";
import wideEn from "@/assets/pictures/editor-wide-en.webp";
import wideMs from "@/assets/pictures/editor-wide-ms.webp";
import wideZh from "@/assets/pictures/editor-wide-zh.webp";
import { PageLink } from "@/components/PageLink";
import { LiveName } from "@/components/product/ShopPicture";
import { buttonVariants } from "@/components/ui/button";
import type { NameSpot } from "@/constants/pictures";
import type { Texts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";

const WIDE = { en: wideEn, ms: wideMs, zh: wideZh };
const PHONE = { en: phoneEn, ms: phoneMs, zh: phoneZh };

// 店名在海报上的位置（毫米），前半段是海报在截图里的位置和大小。截图里的店名是藏起来的
const POSTER = { width: 376, height: 160, lines: 2, fill: "#1E1C1A" } as const;
const ON_WIDE: NameSpot[] = [{ ...POSTER, at: "translate(543.25 164.225) scale(1.075) translate(210 488)" }];
const ON_PHONE: NameSpot[] = [{ ...POSTER, at: "translate(70.75 73.775) scale(0.59167) translate(210 488)" }];

// 编辑器的真实画面，海报上的店名也跟着变
export function EditorPreview({ t, lang }: { t: Texts["home"]; lang: Lang })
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
                    <Image src={WIDE[lang]} alt={t.editorPicture} sizes="(max-width: 1300px) 92vw, 1240px" quality={85} className="block h-auto w-full" />
                    <LiveName names={ON_WIDE} width={1440} height={900} />
                </span>
                <span className="relative block sm:hidden">
                    <Image src={PHONE[lang]} alt={t.editorPhonePicture} sizes="88vw" quality={85} className="block h-auto w-full" />
                    <LiveName names={ON_PHONE} width={390} height={684} />
                </span>
            </PageLink>
        </section>
    );
}
