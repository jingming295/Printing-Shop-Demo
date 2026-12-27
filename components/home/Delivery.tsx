"use client";

import Image from "next/image";
import east from "@/assets/pictures/map-east.webp";
import west from "@/assets/pictures/map-west.webp";
import { AgentInfo } from "@/components/AgentInfo";
import { useLang, useWords } from "@/components/WordsProvider";
import { DOTS, EAST, WEST } from "@/constants/map";
import { isEast, POST_DAYS, postage, type State } from "@/constants/states";
import { StateSelect } from "@/components/site/StateSelect";
import { fill } from "@/lib/fill";
import { rm, workDays } from "@/lib/measure";
import { setState, useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

const HALVES = [
    { side: "west", shapes: WEST, dots: ["14", "16"], picture: west, box: [490, 570], width: "max-w-[344px] max-md:max-w-[286px]" },
    { side: "east", shapes: EAST, dots: ["15"], picture: east, box: [1000, 670], width: "max-w-[597px] max-md:max-w-[344px]" },
] as const;

export function Delivery()
{
    const t = useWords("home");
    const { states } = useWords("common");
    const lang = useLang();
    const state = useShop((shop) => shop.state);
    const far = isEast(state);

    return (
        <section id="delivery" className="px-8 pt-37.5 pb-37 max-md:px-5 max-sm:pt-26">
            {/* 点到的州缩一圈再印，看起来是压进纸里的 */}
            <svg width="0" height="0" aria-hidden="true" className="absolute">
                <filter id="press" filterUnits="userSpaceOnUse" x="-20" y="-20" width="1040" height="720" colorInterpolationFilters="sRGB">
                    <feMorphology in="SourceGraphic" operator="erode" radius="1.5" />
                </filter>
            </svg>
            <div className="mx-auto mb-12 flex max-w-[760px] flex-col items-center gap-3.5 text-center max-md:mb-8.5">
                <h2 className="text-[clamp(36px,4.2vw,60px)] leading-[1.1] tracking-[-0.022em]">{t.anywhere}</h2>
                <p className="font-medium text-balance">{t.anywhereLead}</p>
                <StateSelect label={t.state} className="mt-2.5 w-[min(360px,100%)] text-center max-sm:w-full" />
            </div>
            <div role="status" className="grid grid-cols-2 items-start gap-x-8 gap-y-11 max-md:grid-cols-1">
                {HALVES.map(({ side, shapes, dots, picture, box, width }) =>
                {
                    const picked = (side === "east") === far;
                    const place = picked ? states[state] : t[side];
                    const days = workDays(lang, POST_DAYS[side]);
                    const price = rm(postage(side === "east" ? "12" : "01"));
                    return (
                        <AgentInfo
                            key={side}
                            label={fill(t.postTo, place)}
                            value={`${days}, ${price}`}
                            className={cn("text-center", picked && "max-md:-order-1")}
                        >
                            <div className={cn("relative mx-auto mb-5.5 max-md:mb-3.5", width)}>
                                <Image src={picture} alt="" sizes="(max-width: 820px) 344px, 597px" className="block h-auto w-full" />
                                <svg viewBox={`0 0 ${box[0]} ${box[1]}`} aria-hidden="true" className="map-ink absolute inset-0 size-full overflow-visible">
                                    <g filter="url(#press)">
                                        {Object.entries(shapes).map(([id, d]) => (
                                            <path key={id} d={d} fillRule="evenodd" data-picked={id === state || undefined} onClick={() => setState(id as State)} />
                                        ))}
                                        {dots.map((id) => (
                                            <circle key={id} cx={DOTS[id][0]} cy={DOTS[id][1]} r={DOTS[id][2]} data-picked={id === state || undefined} onClick={() => setState(id)} />
                                        ))}
                                    </g>
                                </svg>
                            </div>
                            <h3 className={cn("text-[32px] leading-10 tracking-[-0.015em] max-md:text-[30px] max-md:leading-9", picked && "text-red")}>{place}</h3>
                            <p className="mt-1 font-medium">
                                {days}
                                <br />
                                {t.postage} {price}
                            </p>
                        </AgentInfo>
                    );
                })}
            </div>
            <p className="small-type mt-8.5 text-center font-medium text-balance">{t.sample}</p>
        </section>
    );
}
