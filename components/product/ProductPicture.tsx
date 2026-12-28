"use client";

import Image from "next/image";
import { ShopPicture } from "@/components/product/ShopPicture";
import { PICTURES } from "@/constants/pictures";
import { useStoredFile } from "@/hooks/useStoredFile";
import { ratioOf } from "@/lib/product";
import { fileOf } from "@/lib/store/types";
import { cn } from "@/lib/utils";

interface ProductPictureProps
{
    picture: string;
    sizes: string;
    alt?: string;
    eager?: boolean;
    box?: boolean; // 外面是一个 container-type: size 的框，再高的图也缩到框里
}

const inBox = (ratio: number) => ({ width: `min(100cqw, ${ratio * 100}cqh)` });

// 预设的图，或卖家自己上传的图
export function ProductPicture({ picture, box, ...props }: ProductPictureProps)
{
    if (PICTURES[picture]) return <ShopPicture id={picture} style={box ? inBox(ratioOf(picture)) : undefined} {...props} />;
    return <OwnPicture file={fileOf(picture)} alt={props.alt} box={box} />;
}

const TALLEST = 0.62; // 卖家自己的图最高就这么高（宽除以高），再高的缩小了站在底边上

function OwnPicture({ file, alt = "", box }: { file?: string; alt?: string; box?: boolean })
{
    const stored = useStoredFile(file);
    const { width = 4, height = 3 } = stored ?? {}, ratio = box ? width / height : Math.max(width / height, TALLEST);
    return (
        <span className={cn("mx-auto block", !box && "drop-shadow-[0_3px_5px_rgb(60_42_22/0.24)]")} style={{ aspectRatio: ratio, ...box ? inBox(ratio) : { width: `min(100%, ${ratio} * var(--tallest, 9999px))` } }}>
            {stored && <Image src={stored.url} alt={alt} width={width} height={height} unoptimized className="block size-full object-contain object-bottom" />}
        </span>
    );
}
