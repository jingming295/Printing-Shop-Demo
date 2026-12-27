"use client";

import { useEffect, useState } from "react";
import { readFile } from "@/lib/store/shop";
import type { StoredFile } from "@/lib/store/types";

export type OpenFile = Omit<StoredFile, "data"> & { data: Blob; url: string };

// 同一个文件只开一个地址，关掉页面时浏览器自己收回
const opened = new Map<string, Promise<OpenFile | undefined>>();

export function openFile(id: string)
{
    if (!opened.has(id))
    {
        opened.set(id, readFile(id).then((file) =>
        {
            if (file) return { ...file, url: URL.createObjectURL(file.data) };
            opened.delete(id);
        }));
    }
    return opened.get(id)!;
}

export function useStoredFile(id: string | undefined)
{
    const [file, setFile] = useState<OpenFile>();
    useEffect(() =>
    {
        if (!id) return;
        let here = true;
        openFile(id).then((found) => { if (here) setFile(found); });
        return () => { here = false; };
    }, [id]);
    return file?.id === id ? file : undefined;
}
