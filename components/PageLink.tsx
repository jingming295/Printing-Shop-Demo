"use client";

import Link from "next/link";
import { Button } from "@ui-sdk/react/button";
import { transitionTypes, useNavigate } from "@/hooks/useNavigate";
import { useLang } from "@/components/WordsProvider";
import { link } from "@/lib/lang";

type PageLinkProps = Omit<React.ComponentProps<typeof Button>, "render" | "type"> &
{
    href: string; // 不带语言的地址，例如 /products
    prefetch?: boolean;
    download?: string;
};

// 站内链接。渲染成 UI SDK 按钮，AI 才能看到并点击；真人点击照常走 Link，AI 点击则等新页面显示后再告诉它完成
export function PageLink({ href, prefetch, onClick, ...props }: PageLinkProps)
{
    const navigate = useNavigate();
    const target = link(useLang(), href);
    return (
        <Button
            render={<Link href={target} prefetch={prefetch} transitionTypes={transitionTypes(href)} />}
            onClick={(event, details) =>
            {
                const first = onClick?.(event, details);
                if (details.source !== "agent" || event.defaultPrevented) return first;
                event.preventDefault();
                return Promise.resolve(first).then(() => navigate(target));
            }}
            {...props}
        />
    );
}
