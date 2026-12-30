import { NamedPicture } from "@/components/product/ShopPicture";
import type { Product } from "@/constants/products";
import type { Design } from "@/lib/designs";
import { cn } from "@/lib/utils";

// 左、上、宽，单位是色块宽度的百分之几；最后是转几度
type Spot = [left: number, top: number, width: number, turn?: number];

interface Hero
{
    height: number;
    main: Spot;
    before: Spot;
    after: Spot;
}

const PACKET: Hero = { height: 81.5, main: [27.3, -6.2, 45.4], before: [2.5, 6.5, 38, -8], after: [59.5, 6.5, 38, 8] };
const SHEET: Hero = { height: 75.5, main: [18, -10, 64], before: [1.6, 8.2, 46, -8], after: [52.4, 8.2, 46, 8] };
const CARD: Hero = { height: 83, main: [11.5, 13.5, 77], before: [-2, -8.5, 68, -8], after: [35.5, 40, 68, 8] };
const STICKER: Hero = { height: 75, main: [17, -11, 66], before: [-1, 27, 46, -10], after: [55, 27, 46, 10] };
const STAND: Hero = { height: 77, main: [32, -9.5, 36], before: [6.5, 4.8, 28.5], after: [65, 4.8, 28.5] };
const HEROES: Record<Product["piece"], Hero> = { sheet: STICKER, card: CARD, packet: PACKET, flyer: SHEET, poster: SHEET, standee: STAND, piece: SHEET };

// 三张叠着放：中间是挑中的，后面露出前后两张，读屏只念中间的。手机上整组放大一点
export function DesignHero({ designs, at, piece, alt }: { designs: Design[]; at: number; piece: Product["piece"]; alt: (design: Design) => string })
{
    const { height, main, before, after } = HEROES[piece];
    const near = (step: number) => designs[(at + step + designs.length) % designs.length];
    const place = (design: Design, [left, top, width, turn]: Spot, front = false) => (
        <NamedPicture
            src={design.src}
            names={design.names}
            alt={alt(design)}
            quiet={!front}
            sizes={`(max-width: 1060px) ${Math.round(width * 0.94)}vw, ${Math.round(width * 0.54)}vw`}
            eager
            className="absolute"
            style={{ left: `${left}%`, top: `${top / height * 100}%`, width: `${width}%`, rotate: turn ? `${turn}deg` : undefined }}
        />
    );
    return (
        <div className={cn("relative mx-auto max-w-[900px] max-lg:max-w-[760px]", piece !== "card" && "max-xs:-mx-[4%]")} style={{ aspectRatio: `100 / ${height}` }}>
            {place(near(-1), before)}
            {place(near(1), after)}
            {place(designs[at], main, true)}
        </div>
    );
}
