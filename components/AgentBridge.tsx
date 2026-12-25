"use client";

import { useEffect, useState } from "react";
import { createConfirm } from "@ui-sdk/react/alert-dialog";
import { createAgent, registerTools } from "@ui-sdk/react/agent";
import
{
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

declare global
{
    interface Window
    {
        agent?: ReturnType<typeof createAgent>;
    }
}

export function AgentBridge()
{
    const [confirm] = useState(() => createConfirm<{ message: string }>());

    useEffect(() =>
    {
        // createAgent 没有销毁方法，整个页面只建一次
        window.agent ??= createAgent({
            // 带 data-agent-confirm 标记的操作（付款）必须由真人点头
            allow: (step, { signal }) =>
                step.confirm ? confirm({ message: step.confirm }, { signal }) : true,
        });

        // WebMCP 还是实验性接口，浏览器实现不一致时会抛错，不能让整个页面跟着崩溃
        try
        {
            // 确认已在上面统一处理，这里放行，避免重复询问
            return registerTools(window.agent, { allow: () => true });
        } catch (error)
        {
            console.warn("WebMCP tools are unavailable:", error);
        }
    }, [confirm]);

    return (
        <AlertDialog controller={confirm.controller}>
            {/* 对 AI 隐藏，防止它自己点“同意” */}
            <AlertDialogContent data-agent-hidden>
                {(state) => (
                    <>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Allow the AI assistant to continue?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {(state.payload as { message: string } | undefined)?.message}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogCancel variant="default" value="confirm">Allow</AlertDialogCancel>
                        </AlertDialogFooter>
                    </>
                )}
            </AlertDialogContent>
        </AlertDialog>
    );
}
