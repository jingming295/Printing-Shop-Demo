import Image from "next/image";
import seal from "@/assets/pictures/seal.webp";
import { PageLink } from "@/components/PageLink";
import { AnalyticsSettings } from "@/components/site/Analytics";
import { Brand } from "@/components/site/Brand";
import type { Texts } from "@/i18n";
import { fill } from "@/lib/fill";

export function Footer({ t }: { t: Texts["common"] })
{
    const links = [
        { href: "/products", label: t.products },
        { href: "/templates", label: t.templates },
        { href: "/editor", label: t.editor },
        { href: "/#how", label: t.how },
        { href: "/#delivery", label: t.delivery },
    ];

    return (
        <footer className="seam relative px-8 pt-[122px] pb-11 max-md:px-5">
            <Image src={seal} alt="" width={196} height={196} className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            <div className="mx-auto flex max-w-[640px] flex-col items-center gap-2.5 text-center">
                <Brand label={fill(t.inFooter, t.home)} />
                <p className="small-type text-balance">{t.foot}</p>
                <nav aria-label={t.footLinks} className="mt-3 flex flex-wrap justify-center gap-x-6.5 max-xs:grid max-xs:grid-cols-[repeat(2,minmax(0,140px))] max-xs:gap-x-3">
                    {links.map(({ href, label }) => (
                        <PageLink
                            key={href}
                            href={href}
                            aria-label={fill(t.inFooter, label)}
                            className="under min-w-11 text-[16px] leading-11 font-semibold text-ink no-underline"
                        >
                            {label}
                        </PageLink>
                    ))}
                </nav>
                <AnalyticsSettings />
            </div>
        </footer>
    );
}
