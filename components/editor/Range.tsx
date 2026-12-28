import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface RangeProps
{
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    show?: string; // 数字怎么写，不写就是数字本身
    onChange: (value: number) => void;
    className?: string;
}

// 一条滑杆，上面写着名字和现在的数字
export function Range({ label, value, min, max, step = 1, show, onChange, className }: RangeProps)
{
    return (
        <div className={cn("pt-1.5", className)}>
            <div aria-hidden="true" className="figures flex justify-between text-[14px] leading-5"><span>{label}</span><span className="text-work-soft">{show ?? value}</span></div>
            <Slider aria-label={label} value={value} min={min} max={max} step={step} middle={min < 0} onValueChange={onChange} className="-my-1" />
        </div>
    );
}
