import { LiveName } from "@/components/product/ShopPicture";
import packet from "@/assets/pictures/packet-flat.webp";
import type { Product } from "@/constants/products";
import { designSize, FOOT, printRules } from "@/lib/print";

const INK = "#1E1C1A";
const GROUND: Record<Product["tone"], string> = {
    celadon: "#B4C4B5", sand: "#DDC08A", blush: "#EBBDAF", clay: "#CE9F78", red: "#CB3B27", pine: "#1F4A3C", ink: INK,
};

function Marks({ at }: { at: [number, number][] })
{
    return (
        <g className="font-sans" fontWeight="700" fontSize="15" textAnchor="middle">
            {at.map(([x, y], i) => (
                <g key={i}>
                    <circle cx={x} cy={y} r="14" fill={INK} stroke="#F4F1EB" strokeWidth="1.5" />
                    <text x={x} y={y + 5.5} fill="#fff">{i + 1}</text>
                </g>
            ))}
        </g>
    );
}

function PacketDrawing()
{
    return (
        <div className="relative mx-auto aspect-[340/560] w-full max-w-[340px] max-md:max-w-[236px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- 尺寸固定的小图，不用再压 */}
            <img src={packet.src} alt="" loading="lazy" className="absolute top-[15%] left-[15.294%] h-[81.607%] w-[69.412%]" />
            <svg viewBox="0 0 340 560" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <path d="M43 75H297V550H43ZM52 84V541H288V84Z" fill="#CB3B27" fillOpacity=".2" fillRule="evenodd" />
                <path d="M52 84L80 26H260L288 84" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="6 5" />
                <rect x="52" y="84" width="236" height="457" fill="none" stroke={INK} strokeWidth="2" />
                <rect x="64" y="96" width="212" height="433" fill="none" stroke="#F4F1EB" strokeWidth="1.5" strokeDasharray="6 5" />
                <Marks at={[[52, 200], [38, 420], [276, 200], [230, 290]]} />
            </svg>
            <LiveName names={[{ at: "translate(52 84) scale(0.295) translate(400 1440)", width: 690, height: 96, lines: 1, fill: "#E2B65A" }]} width={340} height={560} />
        </div>
    );
}

// 一张画着四个记号的纸：裁切线、出血、安全线、照片。形状照产品的比例
export function CutDrawing({ product }: { product: Product })
{
    if (product.picture === "red-packets") return <PacketDrawing />;

    const { width, height } = designSize(product);
    const { bleed, safe } = printRules(width, height);
    const scale = Math.min(300 / width, 440 / height, 5);
    const [w, h] = [width * scale, height * scale];
    // 实际只有几毫米，画大一点才看得到
    const over = Math.max(9, bleed * scale);
    const inside = Math.max(11, safe * scale);
    const flap = product.piece === "packet" ? 46 : 0;
    const [W, H] = [w + over * 2 + 30, h + over * 2 + 30 + flap];
    const [x, y] = [(W - w) / 2, (H - h + flap) / 2];
    const ground = GROUND[flap ? "pine" : product.tone];
    const dark = flap > 0 || ["red", "pine", "ink"].includes(product.tone);
    const line = dark ? "#F4F1EB" : INK;
    const foot = height > 1000 ? FOOT * scale : 0;
    const kite = Math.min(w * 0.36, h * 0.3) / 900;
    const across = w > h * 1.3;
    const middle = (h - foot) * (across ? 0.36 : 0.38);

    return (
        <div className="relative mx-auto w-full max-md:max-w-[260px]" style={{ maxWidth: W, aspectRatio: `${W} / ${H}` }}>
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <rect x={x - over} y={y - over} width={w + over * 2} height={h + over * 2} fill={ground} fillOpacity=".45" />
                <rect x={x} y={y} width={w} height={h} fill={ground} />
                {flap > 0 && <path d={`M${x} ${y}l${w * 0.12} ${-flap}H${x + w * 0.88}L${x + w} ${y}`} fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="6 5" />}
                <g transform={`translate(${W / 2} ${y + middle}) scale(${kite})`}>
                    <path d="M0 -600C80 -520 100 -430 70 -330H-70C-100 -430 -80 -520 0 -600Z" fill={dark ? "#F6F0E4" : "#1F4A3C"} />
                    <path d="M-900 -330C-640 -470 -260 -440 0 -350C260 -440 640 -470 900 -330C760 -60 380 60 0 60C-380 60 -760 -60 -900 -330Z" fill={product.tone === "red" ? "#E0AE48" : "#CB3B27"} />
                    <path d="M0 40C74 160 74 300 0 420C-74 300 -74 160 0 40Z" fill={dark ? "#F6F0E4" : "#1F4A3C"} />
                    <path d="M-560 300C-520 640 -270 800 0 800C270 800 520 640 560 300C440 500 240 566 0 566C-240 566 -440 500 -560 300Z" fill={dark ? "#F1D3C6" : INK} />
                    <circle cy="-160" r="120" fill="#F1D3C6" />
                </g>
                {foot > 0 && (
                    <>
                        <rect x={x} y={y + h - foot} width={w} height={foot} fill="#F4F1EB" fillOpacity=".3" />
                        <path d={`M${x} ${y + h - foot}H${x + w}`} stroke={line} strokeWidth="1.5" strokeDasharray="6 5" />
                    </>
                )}
                <rect x={x + inside} y={y + inside} width={w - inside * 2} height={h - inside * 2 - foot} fill="none" stroke={line} strokeWidth="1.5" strokeDasharray="6 5" />
                <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth="2" />
                <Marks at={[[x, y + h * 0.3], [x - over / 2, y + h * 0.78], [x + w - inside, y + h * 0.3], [W / 2 + (across ? w * 0.27 : 0), y + middle]]} />
            </svg>
            <LiveName
                names={[{ at: `translate(${W / 2} ${y + (h - foot) * (across ? 0.76 : 0.78)})`, width: w - inside * 2 - 24, height: Math.min(h * 0.2, 60), lines: across ? 1 : 2, fill: dark ? "#F6F0E4" : INK }]}
                width={W}
                height={H}
            />
        </div>
    );
}
