"use client";

import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select";
import { useWords } from "@/components/WordsProvider";
import { STATES, type State } from "@/constants/states";
import { setState, useShop } from "@/lib/store/shop";

// 选州属。首页和购物篮用的是同一个答案
export function StateSelect({ label, className }: { label: string; className?: string })
{
    const { states } = useWords("common");
    const state = useShop((shop) => shop.state);
    const items = STATES.map((id) => ({ value: id as string, label: states[id] }));

    return (
        <div className={className}>
            <Select items={items} value={state as string} onValueChange={(value) => { if (value) setState(value as State); }}>
                <SelectLabel>{label}</SelectLabel>
                <SelectTrigger />
                <SelectContent>
                    {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
    );
}
