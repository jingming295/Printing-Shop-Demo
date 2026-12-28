import type { Metadata } from "next";
import { Basket } from "@/components/order/Basket";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/basket">): Promise<Metadata>
{
    return privateMetadata(getTexts((await params).lang as Lang).basket.title);
}

export default async function BasketPage({ params }: PageProps<"/[lang]/basket">)
{
    const { basket } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ basket }}>
            <Basket />
        </WordsProvider>
    );
}
