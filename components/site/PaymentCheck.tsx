"use client";

import { useEffect, useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { PageLink } from "@/components/PageLink";
import { buttonVariants } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { fill } from "@/lib/fill";
import { rm } from "@/lib/measure";

interface Paid
{
    status: string;
    customer?: string | null;
    amount: number;
}

export function PaymentCheck()
{
    const t = useWords("payment");
    const { toProducts } = useWords("common");
    const [found, setFound] = useState<Paid | "nothing" | null>(null);

    useEffect(() =>
    {
        let here = true;
        const session = new URLSearchParams(window.location.search).get("session_id");
        const answer: Promise<Paid | null> = session
            ? fetch(`/api/check-session?session_id=${encodeURIComponent(session)}`).then((res) => res.json())
            : Promise.resolve(null);
        answer.catch(() => null).then((data) => { if (here) setFound(data?.status === "paid" ? data : "nothing"); });
        return () => { here = false; };
    }, []);

    const paid = found && found !== "nothing" ? found : null;
    const title = paid ? t.paid : found ? t.failed : t.checking;
    const text = paid ? fill(t.paidText, rm(paid.amount, true), paid.customer ?? "Stripe") : found ? t.failedText : "";

    return (
        <section className="mx-auto max-w-[760px] px-8 pt-30 pb-55 text-center max-md:px-5 max-md:pt-20 max-md:pb-45">
            <AgentInfo label={t.status} value={text ? `${title}. ${text}` : title}>
                <div role="status" className="flex flex-col items-center gap-3.5">
                    <h1 className="text-title">{title}</h1>
                    <p className="min-h-[54px] font-medium text-balance">{text}</p>
                </div>
            </AgentInfo>
            <PageLink href="/products" className={buttonVariants({ className: "mt-4" })}>{toProducts}</PageLink>
        </section>
    );
}
