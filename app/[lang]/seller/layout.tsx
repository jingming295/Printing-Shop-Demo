import { SellerFrame } from "@/components/seller/SellerFrame";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";

export default async function SellerLayout({ children, params }: LayoutProps<"/[lang]/seller">)
{
    const { seller, bill, reset } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ seller, bill, reset }}>
            <SellerFrame>{children}</SellerFrame>
        </WordsProvider>
    );
}
