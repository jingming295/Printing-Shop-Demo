// 一份设计。单位全部是毫米，原点在成品（裁好之后）的左上角
export interface Doc
{
    width: number;
    height: number;
    bleed: number; // 裁切线外多印多少
    safe: number; // 字离裁切线至少多远
    pages: Page[];
}

export interface Page
{
    ground: string; // 底色
    items: Item[]; // 从下到上
}

interface Base
{
    id: string;
    x: number; // 中心
    y: number;
    turn: number; // 顺时针，度
    fade?: number; // 0 到 1，不写就是 1
    flip?: boolean;
    hidden?: boolean;
    locked?: boolean;
    group?: string;
    label?: string;
}

export interface TextItem extends Base
{
    kind: "text";
    text: string;
    font: string;
    weight: number;
    size: number; // 字高，毫米
    color: string;
    align: "left" | "center" | "right";
    width: number; // 文字框宽度
    leading: number; // 行距倍数
    spacing: number; // 字距，字高的千分之几
    italic?: boolean;
    underline?: boolean;
    upper?: boolean;
    curve?: number; // 弯成弧形，-100 到 100
    fit?: number; // 自动缩放到框里，值是框的高度
    role?: "name" | "line" | "phone"; // name 会跟着店名变
}

export interface ShapeItem extends Base
{
    kind: "shape";
    shape: "rect" | "oval" | "line" | "triangle" | "star" | "burst" | "bubble" | "ribbon" | "heart" | "arrow";
    width: number;
    height: number;
    color: string;
    line?: number; // 只画边框时的线宽
    round?: number; // 圆角
}

export interface PictureItem extends Base
{
    kind: "picture";
    file: string; // files 表里的 id
    width: number;
    height: number;
    crop: [number, number, number, number]; // 原图里取哪一块，0 到 1：左、上、宽、高
}

export interface StickerItem extends Base
{
    kind: "sticker";
    art: string; // public/art 里的图
    width: number;
    height: number;
    colors?: Record<string, string>; // 换掉的颜色
}

export interface CodeItem extends Base
{
    kind: "code";
    text: string;
    width: number;
    color: string;
    ground?: string;
}

export type Item = TextItem | ShapeItem | PictureItem | StickerItem | CodeItem;
