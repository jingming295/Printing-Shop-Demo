"use client";

import { Button, ButtonProps } from "@/components/ui/button";
import { useNavigate } from "@/hooks/useNavigate";

interface NavButtonProps extends ButtonProps
{
    href: string;
    children: React.ReactNode;
}

export function NavButton({ href, children, ...props }: NavButtonProps)
{
    const navigate = useNavigate();
    return (
        <Button {...props} onClick={() => navigate(href)}>
            {children}
        </Button>
    );
}