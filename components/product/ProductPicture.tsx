"use client";

import Image from "next/image";
import { ShopPicture } from "@/components/product/ShopPicture";
import { PICTURES } from "@/constants/pictures";
import { useStoredFile } from "@/hooks/useStoredFile";

interface ProductPictureProps
{
    picture: string;
    sizes: string;
    alt?: string;
    eager?: boolean;
}

// 预设的图，或卖家自己上传的图
export function ProductPicture({ picture, ...props }: ProductPictureProps)
{
    if (PICTURES[picture]) return <ShopPicture id={picture} {...props} />;
    return <StoredPicture file={picture.replace(/^file:/, "")} alt={props.alt} />;
}

export function StoredPicture({ file, alt = "", className }: { file: string; alt?: string; className?: string })
{
    const stored = useStoredFile(file);
    const { width = 4, height = 3 } = stored ?? {};
    return (
        <span className="block w-full" style={{ aspectRatio: `${width} / ${height}` }}>
            {stored && <Image src={stored.url} alt={alt} width={width} height={height} unoptimized className={className ?? "block size-full object-contain"} />}
        </span>
    );
}
