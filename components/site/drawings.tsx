// 说明用的小图，全部是平涂，颜色见设计规范

function Kite({ at, inks: [top, wings, middle, tail, dots] }: { at: string; inks: [string, string, string, string, string] })
{
    return (
        <g transform={at}>
            <path d="M0 -600C80 -520 100 -430 70 -330H-70C-100 -430 -80 -520 0 -600Z" fill={top} />
            <path d="M-900 -330C-640 -470 -260 -440 0 -350C260 -440 640 -470 900 -330C760 -60 380 60 0 60C-380 60 -760 -60 -900 -330Z" fill={wings} />
            <path d="M0 40C74 160 74 300 0 420C-74 300 -74 160 0 40Z" fill={middle} />
            <path d="M-560 300C-520 640 -270 800 0 800C270 800 520 640 560 300C440 500 240 566 0 566C-240 566 -440 500 -560 300Z" fill={tail} />
            <g fill={dots}>
                <circle cy="-160" r="120" />
                <circle cx="-440" cy="-230" r="62" />
                <circle cx="440" cy="-230" r="62" />
                <circle cy="680" r="56" />
            </g>
        </g>
    );
}

export function PickDrawing()
{
    return (
        <svg viewBox="0 0 240 190" aria-hidden="true">
            <rect x="66" y="4" width="104" height="146" fill="#F1D3C6" />
            <Kite at="translate(118 66) scale(0.046)" inks={["#1F4A3C", "#CB3B27", "#1F4A3C", "#1E1C1A", "#E0AE48"]} />
            <path d="M84 126H152" stroke="#1E1C1A" strokeWidth="12" />
            <g transform="rotate(-9 70 132)">
                <rect x="8" y="96" width="122" height="74" fill="#1F4A3C" />
                <path d="M24 148H84" stroke="#F6F0E4" strokeWidth="11" />
                <circle cx="106" cy="118" r="12" fill="#E0AE48" />
            </g>
            <circle cx="178" cy="132" r="48" fill="#F6F0E4" />
            <circle cx="178" cy="132" r="40" fill="#CB3B27" />
            <Kite at="translate(178 132) scale(0.03)" inks={["#F6F0E4", "#E0AE48", "#F6F0E4", "#F1D3C6", "#CB3B27"]} />
            <path d="M188 128L188 184L202 171L212 190L224 184L214 165L232 163Z" fill="#1E1C1A" stroke="#F6F0E4" strokeWidth="4" strokeLinejoin="round" />
        </svg>
    );
}

export function DesignDrawing()
{
    return (
        <svg viewBox="0 0 240 190" aria-hidden="true">
            <path d="M34 2V16M34 174V188M174 2V16M174 174V188M18 18H32M18 172H32M176 18H190M176 172H190" stroke="#1E1C1A" strokeWidth="3" />
            <rect x="36" y="20" width="136" height="150" fill="#F6F0E4" />
            <path d="M54 118C72 76 92 74 100 104C106 130 124 132 134 104" fill="none" stroke="#1F4A3C" strokeWidth="10" strokeLinecap="round" />
            <circle cx="72" cy="54" r="17" fill="#CB3B27" />
            <path d="M104 38H152V70H104Z" fill="#E0AE48" />
            <g transform="translate(134 104) rotate(38)">
                <path d="M0 0L-15 -34H15Z" fill="#E8CFA2" />
                <path d="M0 0L-6 -13H6Z" fill="#1E1C1A" />
                <rect x="-15" y="-116" width="30" height="82" fill="#1F4A3C" />
                <path d="M-5 -116V-34M5 -116V-34" stroke="#153629" strokeWidth="3" />
                <rect x="-15" y="-126" width="30" height="11" fill="#CFC9BC" />
                <path d="M-15 -126V-132A9 9 0 0 1 -6 -141H6A9 9 0 0 1 15 -132V-126Z" fill="#CB3B27" />
            </g>
        </svg>
    );
}

export function OrderDrawing()
{
    return (
        <svg viewBox="0 0 240 190" aria-hidden="true">
            <g transform="rotate(14 150 60)">
                <rect x="134" y="0" width="30" height="112" fill="#F6F0E4" />
                <ellipse cx="149" cy="0" rx="15" ry="6" fill="#DDD3C0" />
                <path d="M134 40H164M134 58H164" stroke="#CB3B27" strokeWidth="7" />
            </g>
            <g transform="rotate(-8 92 60)">
                <rect x="66" y="14" width="56" height="100" fill="#CB3B27" />
                <circle cx="94" cy="52" r="18" fill="#E0AE48" />
                <path d="M78 88H110" stroke="#E0AE48" strokeWidth="7" />
            </g>
            <path d="M22 86H218L198 180A10 10 0 0 1 188 188H52A10 10 0 0 1 42 180Z" fill="#1F4A3C" />
            <path d="M76 108V166M108 108V166M140 108V166M170 108V166" stroke="#A9BFB0" strokeWidth="8" strokeLinecap="round" />
            <rect x="12" y="74" width="216" height="24" rx="4" fill="#1E1C1A" />
        </svg>
    );
}

export function KeepDrawing()
{
    return (
        <svg viewBox="0 0 240 190" aria-hidden="true">
            <g transform="rotate(-7 86 100)">
                <path d="M34 10H138V176L125 166L112 176L99 166L86 176L73 166L60 176L47 166L34 176Z" fill="#F6F0E4" />
                <path d="M50 36H98M50 58H122M50 76H122M50 94H122" stroke="#1E1C1A" strokeWidth="7" />
                <path d="M50 124H78M96 124H122" stroke="#E0AE48" strokeWidth="12" />
            </g>
            <g transform="rotate(7 176 112)">
                <path d="M128 44H196L222 70V178H128Z" fill="#1E1C1A" />
                <path d="M196 44V70H222Z" fill="#DDC08A" />
                <text x="175" y="136" textAnchor="middle" className="font-sans" fontWeight="900" fontSize="38" fill="#fff">PDF</text>
            </g>
        </svg>
    );
}

export function SellerDrawing()
{
    return (
        <svg viewBox="0 0 240 190" aria-hidden="true">
            <path d="M34 78H206V186H34Z" fill="#F6F0E4" />
            <rect x="52" y="104" width="72" height="54" fill="#A9BFB0" />
            <Kite at="translate(88 130) scale(0.03)" inks={["#1F4A3C", "#CB3B27", "#1F4A3C", "#1E1C1A", "#E0AE48"]} />
            <path d="M142 104H190V186H142Z" fill="#5E1C19" />
            <circle cx="152" cy="146" r="5" fill="#E0AE48" />
            <path d="M28 14H212L230 70H10Z" fill="#E0AE48" />
            <path d="M58 14H89L84 70H47Z" fill="#CB3B27" />
            <path d="M111.3 14H142.3L149 70H112Z" fill="#CB3B27" />
            <path d="M164.6 14H195.6L214 70H177Z" fill="#CB3B27" />
            <path d="M10 70H230V78A14 14 0 0 1 202.5 78A14 14 0 0 1 175 78A14 14 0 0 1 147.5 78A14 14 0 0 1 120 78A14 14 0 0 1 92.5 78A14 14 0 0 1 65 78A14 14 0 0 1 37.5 78A14 14 0 0 1 10 78Z" fill="#F1D3C6" />
            <g transform="translate(182 128) rotate(12)">
                <path d="M0 0L18 -20H74V22H18Z" fill="#CB3B27" transform="translate(-24 0)" />
                <circle cx="-4" cy="1" r="5" fill="#F6F0E4" />
                <text x="24" y="9" textAnchor="middle" className="font-sans" fontWeight="900" fontSize="22" fill="#fff">RM</text>
            </g>
        </svg>
    );
}

export function WindowDrawing()
{
    return (
        <svg viewBox="0 0 480 348" aria-hidden="true">
            <defs>
                <clipPath id="win">
                    <rect x="0" y="0" width="480" height="348" rx="12" />
                </clipPath>
            </defs>
            <g clipPath="url(#win)">
                <path d="M0 0H480V348H0Z" fill="#F1D3C6" />
                <path d="M0 0H480V44H0Z" fill="#1E1C1A" />
                <circle cx="24" cy="22" r="7" fill="#CB3B27" />
                <circle cx="46" cy="22" r="7" fill="#E0AE48" />
                <circle cx="68" cy="22" r="7" fill="#A9BFB0" />
                <rect x="92" y="10" width="366" height="24" rx="12" fill="#F6F0E4" />
                <text x="108" y="27" className="font-sans" fontWeight="600" fontSize="14" fill="#1E1C1A">printingdemo.bytespheres.com</text>
                <path d="M0 290H480V348H0Z" fill="#DDC08A" />
                <path d="M90 122C104 214 176 196 219 100" fill="none" stroke="#1E1C1A" strokeWidth="1.6" />
                <Kite at="translate(88 116) rotate(-14) scale(.07)" inks={["#1F4A3C", "#CB3B27", "#1F4A3C", "#1E1C1A", "#E0AE48"]} />
                <g transform="translate(186 82) scale(1.12)">
                    <path d="M34 78H206V186H34Z" fill="#F6F0E4" />
                    <rect x="52" y="104" width="72" height="54" fill="#A9BFB0" />
                    <Kite at="translate(88 130) scale(0.03)" inks={["#1F4A3C", "#CB3B27", "#1F4A3C", "#1E1C1A", "#E0AE48"]} />
                    <path d="M142 104H190V186H142Z" fill="#5E1C19" />
                    <circle cx="152" cy="146" r="5" fill="#E0AE48" />
                    <path d="M28 14H212L230 70H10Z" fill="#E0AE48" />
                    <path d="M58 14H89L84 70H47Z" fill="#CB3B27" />
                    <path d="M111.3 14H142.3L149 70H112Z" fill="#CB3B27" />
                    <path d="M164.6 14H195.6L214 70H177Z" fill="#CB3B27" />
                    <path d="M10 70H230V78A14 14 0 0 1 202.5 78A14 14 0 0 1 175 78A14 14 0 0 1 147.5 78A14 14 0 0 1 120 78A14 14 0 0 1 92.5 78A14 14 0 0 1 65 78A14 14 0 0 1 37.5 78A14 14 0 0 1 10 78Z" fill="#FBFAF6" />
                    <g transform="translate(182 128) rotate(12)">
                        <path d="M0 0L18 -20H74V22H18Z" fill="#CB3B27" transform="translate(-24 0)" />
                        <circle cx="-4" cy="1" r="5" fill="#F6F0E4" />
                        <text x="24" y="9" textAnchor="middle" className="font-sans" fontWeight="900" fontSize="22" fill="#fff">RM</text>
                    </g>
                </g>
            </g>
        </svg>
    );
}
