"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { resetShop } from "@/lib/store/shop";

// 还原示范店：先问一次，再清空这个浏览器里的资料
export function Reset()
{
    const t = useWords("about");
    const [step, setStep] = useState<"calm" | "asking" | "done">("calm");
    const first = useRef<HTMLButtonElement>(null);

    if (step === "asking")
    {
        return (
            <div>
                <p className="mt-5.5 font-bold text-pretty" role="alert">{t.resetText}</p>
                <div className="mt-4 flex flex-wrap gap-3 max-md:justify-center">
                    <Button data-agent-confirm={t.resetText} onClick={() => resetShop().then(() => setStep("done"))}>{t.resetYes}</Button>
                    <Button
                        autoFocus
                        variant="outline"
                        onClick={() =>
                        {
                            setStep("calm");
                            requestAnimationFrame(() => first.current?.focus());
                        }}
                    >
                        {t.resetNo}
                    </Button>
                </div>
            </div>
        );
    }

    if (step === "done")
    {
        return <p ref={(node) => { node?.focus(); }} tabIndex={-1} role="status" className="mt-5.5 font-bold outline-none">{t.resetDone}</p>;
    }

    return (
        <div className="mt-6 flex max-md:justify-center">
            <Button ref={first} variant="outline" onClick={() => setStep("asking")}>
                <Icon name="undo" weight={2} />
                {t.reset}
            </Button>
        </div>
    );
}
