import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

// 返回的 Promise 在新页面显示后才完成，按钮把它交给 UI SDK，AI 就不会以为点击没反应
export function useNavigate()
{
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const finish = useRef<(() => void) | null>(null);

    useEffect(() =>
    {
        if (isPending) return;
        finish.current?.();
        finish.current = null;
    }, [isPending]);

    // 按钮随旧页面一起消失，也说明新页面已经显示
    useEffect(() => () => finish.current?.(), []);

    return (href: string) => new Promise<void>((resolve) =>
    {
        finish.current?.();
        finish.current = resolve;
        startTransition(() => router.push(href));
    });
}
