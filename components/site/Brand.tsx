import { PageLink } from "@/components/PageLink";
import { cn } from "@/lib/utils";

export function Mark({ size = 30 }: { size?: number })
{
    return (
        <svg width={size} height={size} viewBox="0 0 30 30" fill="none" aria-hidden="true" className="block flex-none">
            <path d="M14 14V5.5A8.5 8.5 0 0 1 22.5 14Z" fill="currentColor" />
            <circle cx="14" cy="14" r="8.5" stroke="currentColor" strokeWidth="2.2" />
            <path d="M14 0V28M0 14H28" stroke="currentColor" strokeWidth="2.2" />
            <rect x="25" y="1" width="4" height="4" fill="currentColor" />
        </svg>
    );
}

// 只是标志，不能点：账单上用
export function Sign({ className }: { className?: string })
{
    return (
        <span className={cn("flex items-center gap-2.5 text-[24px] leading-[30px] font-black tracking-[-0.02em] whitespace-nowrap", className)}>
            <Mark />
            ByteSphere
        </span>
    );
}

export function Brand({ label, className, onClick }: { label: string; className?: string; onClick?: React.ComponentProps<typeof PageLink>["onClick"] })
{
    return (
        <PageLink
            href="/"
            aria-label={label}
            onClick={onClick}
            className={cn("flex min-h-11 items-center gap-2.5 text-[24px] leading-[30px] font-black tracking-[-0.02em] text-ink no-underline", className)}
        >
            <Mark />
            <span>ByteSphere</span>
        </PageLink>
    );
}
