// 图标：24 × 24，只有线条，颜色跟着文字
const ICONS = {
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    close: '<path d="M6 6 18 18M18 6 6 18"/>',
    warn: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/>',
    templates: '<rect x="3.5" y="3.5" width="7" height="17"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="13.5" y="13.5" width="7" height="7"/>',
    text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    photo: '<rect x="3.5" y="4.5" width="17" height="15"/><circle cx="9" cy="9.8" r="1.7"/><path d="m4 17.5 5-4.8 3.6 3.3 3.2-3 4.7 4.4"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
    save: '<path d="M4 3.5h12l4.5 4.6v12.4h-17v-17zM8 3.5v6h7v-6M7.5 20.5v-7h9v7"/>',
    shapes: '<circle cx="8" cy="8" r="4.5"/><rect x="12.5" y="12.5" width="8" height="8"/>',
    sticker: '<path d="M20 13A8 8 0 1 0 11 20.5c4-1 8-4 9-7.5Z"/><path d="M11 20.5c0-4.5 3-7.5 9-7.5"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM18 18h2v2h-2zM18.5 14H20M14 20h1.5"/>',
    background: '<rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 12.5 12.5 3.5M3.5 20.5l17-17M11.5 20.5l9-9"/>',
    layers: '<path d="m12 4 9 5-9 5-9-5z"/><path d="m3 14 9 5 9-5"/>',
    basket: '<path d="M4 9h16l-1.6 11H5.6zM8.5 9 11 3.5M15.5 9 13 3.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-4 3.6-6.2 7.5-6.2s6.9 2.2 7.5 6.2"/>',
    swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    lock: '<rect x="5" y="11" width="14" height="9"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12"/><path d="M15.5 5.5v-2h-12v12h2"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13.5h9l1-13.5"/>',
    "align-left": '<path d="M4 6h16M4 12h10M4 18h13"/>',
    "align-center": '<path d="M4 6h16M7 12h10M5.5 18h13"/>',
    "align-right": '<path d="M4 6h16M10 12h10M7 18h13"/>',
    bold: '<path d="M7 4.5h6a3.7 3.7 0 0 1 0 7.4H7zM7 11.9h7a3.8 3.8 0 0 1 0 7.6H7z"/>',
    italic: '<path d="M10 4.5h7M7 19.5h7M14 4.5l-4 15"/>',
    underline: '<path d="M7 4v7a5 5 0 0 0 10 0V4M6 20h12"/>',
    curve: '<path d="M3.5 17C6 9 18 9 20.5 17"/><path d="M12 7V3.5M10 5.2 12 3l2 2.2"/>',
    spacing: '<path d="M4 5v14M20 5v14M9 16l3-8 3 8M10 13.5h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.3 2"/>',
    pin: '<path d="M12 21c4.6-5.2 7-8.7 7-11.7A7 7 0 0 0 5 9.3C5 12.3 7.4 15.8 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    foil: '<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z"/>',
    drag: '<path d="M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1"/>',
    spark: '<path d="M12 4v16M4 12h16"/>',
    "left-edge": '<path d="M4 4v16"/><rect x="7.5" y="6" width="12" height="4.5"/><rect x="7.5" y="13.5" width="7" height="4.5"/>',
    "center-line": '<path d="M12 4v16"/><rect x="5.5" y="6" width="13" height="4.5"/><rect x="8" y="13.5" width="8" height="4.5"/>',
    "right-edge": '<path d="M20 4v16"/><rect x="4.5" y="6" width="12" height="4.5"/><rect x="9.5" y="13.5" width="7" height="4.5"/>',
    "top-edge": '<path d="M4 4h16"/><rect x="6" y="7.5" width="4.5" height="12"/><rect x="13.5" y="7.5" width="4.5" height="7"/>',
    "middle-line": '<path d="M4 12h16"/><rect x="6" y="5.5" width="4.5" height="13"/><rect x="13.5" y="8" width="4.5" height="8"/>',
    "bottom-edge": '<path d="M4 20h16"/><rect x="6" y="4.5" width="4.5" height="12"/><rect x="13.5" y="9.5" width="4.5" height="7"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    flip: '<path d="M12 3v18" stroke-dasharray="2.5 2.5"/><path d="M9 7v10H3.5zM15 7v10h5.5z"/>',
    front: '<rect x="9" y="9" width="11" height="11" fill="currentColor"/><path d="M4 15V4h11"/>',
    behind: '<rect x="4" y="4" width="11" height="11"/><path d="M20 9v11H9v-2.5" /><path d="M15 9h5" />',
    group: '<rect x="6.5" y="6.5" width="7" height="7"/><rect x="10.5" y="10.5" width="7" height="7"/><path d="M3 6V3h3M18 3h3v3M21 18v3h-3M6 21H3v-3"/>',
    ungroup: '<rect x="4" y="4" width="8" height="8"/><rect x="12" y="12" width="8" height="8"/><path d="M16 4h4v4M8 20H4v-4" stroke-dasharray="2 2.4"/>',
    up: '<rect x="5" y="12" width="14" height="8"/><path d="M12 9V3M9 5.8 12 3l3 2.8"/>',
    "down-one": '<rect x="5" y="4" width="14" height="8"/><path d="M12 15v6M9 18.2 12 21l3-2.8"/>',
    crop: '<path d="M7 2.5V17h14.5M2.5 7H17v14.5"/>',
    pages: '<rect x="4" y="4" width="11" height="14"/><path d="M18.5 7v13.5H8"/>',
    pencil: '<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/><path d="m14 6.5 3.5 3.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>',
    file: '<path d="M6 3.5h8l4.5 4.5v12.5H6zM14 3.5V8h4.5"/>',
    "eye-off": '<path d="M4 4l16 16M9.5 6.1A9.5 9.5 0 0 1 21.5 12a13 13 0 0 1-2.7 3.4M6 8a13 13 0 0 0-3.5 4c2 3.5 5.5 6 9.5 6 1.3 0 2.6-.3 3.7-.8"/>',
    color: '<path d="M12 3.5C8.6 7.6 6 11 6 14.4a6 6 0 0 0 12 0C18 11 15.4 7.6 12 3.5Z"/><path d="M9.3 14.6a2.8 2.8 0 0 0 2.7 2.7"/>',
    guides: '<path d="M4 3H20V21H4Z"/><path d="M8 7H16V17H8Z" stroke-dasharray="2 2.4"/>',
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, weight = 1.6, className }: { name: IconName; size?: number; weight?: number; className?: string })
{
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={weight}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`block flex-none ${className ?? ""}`}
            dangerouslySetInnerHTML={{ __html: ICONS[name] }}
        />
    );
}
