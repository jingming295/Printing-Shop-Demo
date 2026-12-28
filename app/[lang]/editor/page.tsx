import type { Metadata } from "next";
import { Editor } from "@/components/editor/Editor";
import { WordsProvider } from "@/components/WordsProvider";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/editor">): Promise<Metadata>
{
    const lang = (await params).lang as Lang;
    return pageMetadata(lang, "/editor", getTexts(lang).editor);
}

// 不带任何参数时，是一份新的 A2 海报
export default async function EditorPage({ params }: PageProps<"/[lang]/editor">)
{
    const { editor } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ editor }}>
            <main data-full-window className="work fixed inset-0 overflow-hidden bg-work-desk text-[15px] leading-5 text-work-ink">
                <h1 className="sr-only">{editor.heading}</h1>
                <Editor />
            </main>
        </WordsProvider>
    );
}
