import { PageLink } from "@/components/PageLink";
import { ShopPicture } from "@/components/product/ShopPicture";
import { buttonVariants } from "@/components/ui/button";
import { GOATS } from "@/constants/goats";
import { PRODUCTS } from "@/constants/products";
import type { Texts } from "@/i18n";
import { fill } from "@/lib/fill";
import type { Lang } from "@/lib/lang";

export function Goats({ t, common, lang }: { t: Texts["home"]; common: Texts["common"]; lang: Lang })
{
    const names = common.goats, packets = PRODUCTS.find(({ id }) => id === "angpao")!.name[lang];
    return (
        <section id="goats" className="px-6 pt-28 max-md:px-5 max-sm:pt-23">
            <div className="mx-auto mb-8.5 flex max-w-[760px] flex-col items-center gap-3.5 text-center max-sm:mb-6.5">
                <h2 className="text-[clamp(36px,4.2vw,60px)] leading-[1.1] tracking-[-0.022em]">{t.goats}</h2>
                <p className="font-medium text-balance">{t.goatsLead}</p>
            </div>
            <div className="relative left-[5px] grid grid-cols-6 gap-y-3 max-md:grid-cols-3 max-sm:left-0 max-sm:-mx-2 max-sm:gap-y-1">
                {GOATS.map((goat) => (
                    <PageLink key={goat} href={`/products/red-packets?goat=${goat}`} aria-label={names[goat]} className="lift block">
                        <ShopPicture id={`goat-${goat}`} alt={fill(common.templatePicture, names[goat], packets)} quiet sizes="(max-width: 820px) 33vw, 16vw" />
                    </PageLink>
                ))}
            </div>
            <div className="mt-6.5 flex justify-center">
                <PageLink href="/editor?product=angpao" className={buttonVariants()}>
                    {t.goatsGo}
                </PageLink>
            </div>
        </section>
    );
}
