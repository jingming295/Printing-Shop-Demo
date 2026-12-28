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
            <div className="pb-37.5 max-md:pb-35">
                <Shelf />
                <PriceList />
            </div>
        </WordsProvider>
    );
}
