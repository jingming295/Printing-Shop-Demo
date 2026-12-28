import type { Metadata } from "next";
import { Bill } from "@/components/order/Bill";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/bill">): Promise<Metadata>
{
    return privateMetadata(getTexts((await params).lang as Lang).bill.title);
}

export default async function BillPage({ params }: PageProps<"/[lang]/bill">)
{
    const { bill } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ bill }}>
            <Bill />
        </WordsProvider>
    );
}
