"use client";

import { definePrimitive } from "@ui-sdk/core";
import { createParts, type PartProps } from "@ui-sdk/react/primitive";

const info = definePrimitive({
    name: "info",
    options: { value: "string" },
    state: (options: { value?: string }) => ({ value: options.value ?? "" }),
    controlled: ["value"],
    sync: (options) => (options.value === undefined ? {} : { value: options.value }),
    api: () => ({}),
    slots: (slot) => ({
        root: slot({ attrs: () => ({ role: "group" }) }),
    }),
    agent: { actions: [] },
});

const { Root } = createParts(info, { root: "div" });

interface AgentInfoProps extends Omit<PartProps<"div">, "value">
{
    label: string;
    value: string;
}

// AI 只看得到 UI SDK 组件，看不到普通文字。用它包住内容，把价格、状态等信息告诉 AI，外观不变
export function AgentInfo({ label, value, ...props }: AgentInfoProps)
{
    return <Root aria-label={label} value={value} {...props} />;
}
