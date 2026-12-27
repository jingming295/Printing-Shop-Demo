import type { Metadata } from "next";
import { PaymentCheck } from "@/components/site/PaymentCheck";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/success">): Promise<Metadata>
{
    return privateMetadata(getTexts((await params).lang as Lang).payment.title);
}

// Stripe 付款后回到这一页。网店本身用的是模拟下单，不会走到这里
export default async function SuccessPage({ params }: PageProps<"/[lang]/success">)
{
    const { payment } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ payment }}>
            <PaymentCheck />
        </WordsProvider>
    );
}
