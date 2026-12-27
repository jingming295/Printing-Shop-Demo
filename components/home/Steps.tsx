import { DesignDrawing, KeepDrawing, OrderDrawing, PickDrawing, SellerDrawing } from "@/components/site/drawings";
import type { Texts } from "@/i18n";

// 折页的五折，颜色比墨色浅一点
const PANELS = [
    { Drawing: PickDrawing, className: "bg-[#e8cd9c]" },
    { Drawing: DesignDrawing, className: "bg-[#f6cdbf]" },
    { Drawing: OrderDrawing, className: "bg-[#bfd0c2]" },
    { Drawing: KeepDrawing, className: "bg-[#d9422d] text-white" },
    { Drawing: SellerDrawing, className: "bg-[#235342] text-paper" },
];

export function Steps({ t }: { t: Texts["home"] })
{
    return (
        <section id="how" className="px-8 pt-32 max-md:px-5 max-sm:pt-24">
            <h2 className="mb-11.5 text-center text-[clamp(36px,4.2vw,60px)] leading-[1.1] tracking-[-0.022em] max-sm:mb-8">{t.how}</h2>
            <ol className="leaflet">
                {PANELS.map(({ Drawing, className }, i) => (
                    <li key={i} className={`panel ${className}`}>
                        <div className="panel-in">
                            <Drawing />
                            <div>
                                <h3>{t.steps[i].name}</h3>
                                <p className="lines-pre">{t.steps[i].text}</p>
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
