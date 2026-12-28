import type { ShapeName } from "./shapes";
import type { PatternName } from "./patterns";

// 一份设计。单位全部是毫米，原点在成品（裁好之后）的左上角
export interface Doc
{
    width: number;
    height: number;
    bleed: number; // 裁切线外多印多少
    safe: number; // 字离裁切线至少多远
    cut?: Cut; // 贴纸裁成什么形状，不写就是方的
    template?: string; // 从哪个模板开始的
    pages: Page[]; // 正面，也可以有背面
}

export type Cut = "round" | "soft"; // 圆形、圆角

export interface Page
{
    ground: string; // 底色
    pattern?: { name: PatternName; color: string };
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
    label?: string; // 访客改过的名字
    set?: boolean; // 模板带来的，换模板时会跟着走
}

export interface TextItem extends Base
{
    kind: "text";
    text: string;
    font: string; // constants/lettering.ts 里的字体
    weight: number;
    size: number; // 字高，毫米
    color: string;
    align: "left" | "center" | "right";
    width: number; // 文字框宽度
    leading: number; // 行距，字高的几倍
    spacing: number; // 字距，字高的千分之几
    italic?: boolean;
    underline?: boolean;
    upper?: boolean;
    curve?: number; // 弯成弧形，-100 到 100
    fit?: number; // 自动放大到框里，值是框的高度
    role?: Role; // 换模板时，同一种字会接过去
}

export type Role = "name" | "title" | "line" | "line2" | "phone";

export interface ShapeItem extends Base
{
    kind: "shape";
    shape: ShapeName;
    width: number;
    height: number;
    color: string;
    line?: number; // 只画边框时的线宽
    round?: number; // 方形的圆角
    dash?: "dash" | "dot";
}

// 照片怎么调：亮、对比、颜色都是 -100 到 100；ink 是整张只用一种颜色；clear 是去掉四周的纯色背景
export interface Look
{
    clear?: boolean;
    light?: number;
    contrast?: number;
    color?: number;
    ink?: string;
}

export interface PictureItem extends Base
{
    kind: "picture";
    file: string; // files 表里的 id
    width: number;
    height: number;
    crop: [number, number, number, number]; // 原图里取哪一块，0 到 1：左、上、宽、高
    look?: Look;
}

export interface StickerItem extends Base
{
    kind: "sticker";
    art: string; // public/art 里的图
    width: number;
    height: number;
    colors?: Record<string, string>; // 换掉的颜色，名字是图里每条路径的 class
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
