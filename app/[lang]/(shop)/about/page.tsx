import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import { Reset } from "@/components/about/Reset";
import { WindowDrawing } from "@/components/site/drawings";
import { WordsProvider } from "@/components/WordsProvider";
import papercut from "@/assets/pictures/drawing-papercut.webp";
import ram from "@/assets/pictures/drawing-ram.webp";
import seal from "@/assets/pictures/drawing-seal.webp";
import three from "@/assets/pictures/drawing-three.webp";
import window from "@/assets/pictures/drawing-window.webp";
import word from "@/assets/pictures/drawing-word.webp";
import { GOATS, type Goat } from "@/constants/goats";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { pageMetadata } from "@/lib/metadata";

const DRAWINGS: Record<Goat, StaticImageData> = { papercut, window, ram, word, seal, three };

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata>
{
    const lang = (await params).lang as Lang;
    return pageMetadata(lang, "/about", getTexts(lang).about, "about");
}

function List({ title, items }: { title: string; items: { name: string; text: string }[] })
{
    return (
        <section className="px-16 pt-14 pb-13.5 max-md:px-5.5 max-md:pt-9 max-md:pb-7.5 max-md:nth-2:border-t max-md:nth-2:border-hair">
            <h2 className="mb-5.5 text-[36px] leading-11 tracking-[-0.022em]">{title}</h2>
            {items.map(({ name, text }) => (
                <div key={name} className="border-t border-hair pt-3.5 pb-[15px] text-[17px] leading-[25px] font-medium text-pretty">
                    <h3 className="font-sans text-[18px] leading-[26px] font-bold">{name}</h3>
                    {text}
                </div>
            ))}
        </section>
    );
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">)
{
    const { common, about: t, reset } = getTexts((await params).lang as Lang);

    return (
        <WordsProvider words={{ reset }}>
            <div className="flex flex-col items-center gap-3.5 px-8 pt-12.5 pb-11.5 text-center max-md:px-5 max-md:pt-6.5">
                <h1 className="text-title lines-pre max-w-[900px]">{t.heading}</h1>
                <p className="max-w-[760px] font-medium text-balance">{t.lead} <span className="block text-balance">{t.play}</span></p>
            </div>
            <div className="px-8 max-md:px-5">
                <div className="sheet folded mx-auto grid max-w-[1120px] grid-cols-2 max-md:grid-cols-1">
                    <List title={t.works} items={t.worksList} />
                    <List title={t.never} items={t.neverList} />
                </div>
            </div>
            <section className="ink mx-8 mt-30 grid grid-cols-2 items-center gap-16 bg-celadon px-16 py-15 max-md:mx-5 max-md:mt-23 max-md:grid-cols-1 max-md:gap-7 max-md:px-5 max-md:pt-6.5 max-md:pb-9 max-md:text-center">
                <WindowDrawing />
                <div>
                    <h2 className="text-section lines-pre max-md:text-[34px]">{t.keeps}</h2>
                    <p className="lines-pre mt-3.5 font-medium text-pretty">{t.keepsText}</p>
                    <p className="mt-3.5 font-medium text-pretty max-md:text-balance">{t.counted}</p>
                    <Reset />
                </div>
            </section>
            <section className="px-8 pt-30 pb-37.5 text-center max-md:px-5 max-md:pt-23 max-md:pb-35">
                <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5">
                    <h2 className="text-section">{t.drawn}</h2>
                    <p className="lines-pre font-medium text-balance">{t.drawnText}</p>
                </div>
                <div className="mt-9.5 grid grid-cols-[repeat(6,minmax(0,104px))] justify-center gap-x-8.5 max-md:grid-cols-[repeat(3,minmax(0,84px))] max-md:gap-x-6.5 max-md:gap-y-4.5">
                    {GOATS.map((goat) => (
                        <Image key={goat} src={DRAWINGS[goat]} alt={common.goats[goat]} sizes="104px" className="aspect-square w-full object-contain" />
                    ))}
                </div>
            </section>
        </WordsProvider>
    );
}
