"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/measure";
import { cn } from "@/lib/utils";

const MOST = 1_000_000;

interface StepperProps
{
    label: string; // 每个控件的名字都不能重复
    fewer: string;
    more: string;
    value: number; // 多少件，不是多少包
    least: number;
    per: number; // 一包几件
    step: number;
    onChange: (value: number) => void;
    small?: boolean;
    className?: string;
}

// 数量。打的数字不满一包就往上补齐，离开输入框时才改掉他打的字
export function Stepper({ label, fewer, more, value, least, per, step, onChange, small, className }: StepperProps)
{
    const [typed, setTyped] = useState<string | null>(null);
    const fix = (n: number) => Math.min(MOST, Math.max(least, Math.ceil(n / per) * per));
    const go = (n: number) =>
    {
        setTyped(null);
        onChange(fix(n));
    };
    const button = cn("grid h-full place-items-center text-ink hover:bg-ink hover:text-white focus-visible:-outline-offset-4", small ? "w-11" : "w-[52px]");

    return (
        <div className={cn("grid overflow-hidden rounded-paper border-2 border-ink bg-field", small ? "h-12 w-[178px] grid-cols-[44px_1fr_44px]" : "h-14 grid-cols-[52px_1fr_52px]", className)}>
            <Button variant="bare" size="bare" aria-label={fewer} disabled={value <= least} onClick={() => go(value - step)} className={button}>
                <Icon name="minus" weight={2.4} />
            </Button>
            <Input
                variant="bare"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="done"
                aria-label={label}
                value={typed ?? num(value)}
                onValueChange={(text, { source }) =>
                {
                    const digits = text.replace(/\D/g, "").slice(0, 7);
                    onChange(fix(Number(digits)));
                    setTyped(source === "agent" ? null : digits);
                }}
                onFocus={(event) => event.currentTarget.select()}
                onBlur={() => setTyped(null)}
                onKeyDown={(event) =>
                {
                    if (event.key === "Enter") setTyped(null);
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    go(value + (event.key === "ArrowUp" ? step : -step));
                }}
                className={cn("figures border-0 bg-transparent text-center font-bold text-ink focus-visible:-outline-offset-2", small ? "text-[17px]" : "text-[20px]")}
            />
            <Button variant="bare" size="bare" aria-label={more} disabled={value >= MOST} onClick={() => go(value + step)} className={button}>
                <Icon name="plus" weight={2.4} />
            </Button>
        </div>
    );
}
