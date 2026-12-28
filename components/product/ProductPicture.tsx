"use client";

import Image from "next/image";
import { ShopPicture } from "@/components/product/ShopPicture";
import { PICTURES } from "@/constants/pictures";
import { useStoredFile } from "@/hooks/useStoredFile";
import { ratioOf } from "@/lib/product";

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
    return <StoredPicture file={picture.replace(/^file:/, "")} alt={props.alt} box={box} />;
}

export function StoredPicture({ file, alt = "", box, className }: { file: string; alt?: string; box?: boolean; className?: string })
{
    const stored = useStoredFile(file);
    const { width = 4, height = 3 } = stored ?? {};
    return (
        <span className="block w-full" style={{ aspectRatio: `${width} / ${height}`, ...box && inBox(width / height) }}>
            {stored && <Image src={stored.url} alt={alt} width={width} height={height} unoptimized className={className ?? "block size-full object-contain"} />}
        </span>
    );
}
