import type { Metadata } from "next";
import { PriceList } from "@/components/products/PriceList";
import { Shelf } from "@/components/products/Shelf";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/products">): Promise<Metadata>
{
    const lang = (await params).lang as Lang;
    return pageMetadata(lang, "/products", getTexts(lang).products);
}

export default async function ProductsPage({ params }: PageProps<"/[lang]/products">)
{
    const { products: t } = getTexts((await params).lang as Lang);

    return (
        <WordsProvider words={{ products: t }}>
            <Shelf />
            <section className="px-8 pt-32 pb-37.5 max-md:px-5 max-md:pt-19 max-md:pb-35">
                <div className="mx-auto mb-11 flex max-w-[760px] flex-col items-center gap-3.5 text-center">
                    <h2 className="text-section">{t.prices}</h2>
                    <p className="font-medium text-balance">{t.pricesLead}</p>
                </div>
                <PriceList />
            </section>
        </WordsProvider>
    );
}
