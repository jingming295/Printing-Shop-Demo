import type { Words } from "@/lib/lang";
import type { Sold } from "@/lib/measure";
import type { State } from "@/constants/states";
import type { Doc } from "@/lib/design/types";

// 五个步骤：已收到、检查文件、印刷中、寄出了、送到了
export const STATUSES = ["received", "checked", "printing", "posted", "delivered"] as const;
export type Status = (typeof STATUSES)[number];

export interface Design
{
    id: string;
    product: string;
    title: string;
    doc: Doc;
    preview?: string; // 正面的小图（data URL）
    made: number;
    changed: number;
}

export interface StoredFile
{
    id: string;
    name: string;
    type: string;
    data: Blob;
    width?: number;
    height?: number;
    use?: "shop"; // 卖家给产品换的图，编辑器的“我的文件”里不列出来
    made: number;
}

export type NewFile = Omit<StoredFile, "id" | "made">;

// 卖家自己上传的产品图写成 file:<id>
export const fileOf = (picture: string) => (picture.startsWith("file:") ? picture.slice(5) : undefined);

export interface BasketLine
{
    id: string;
    product: string;
    design?: string;
    packs: number;
    made: number;
}

// 订单是下单那一刻的快照，之后改价钱、改产品都不影响它
export interface OrderLine extends Sold
{
    id: string;
    product: string;
    name: Words;
    design?: string; // 从哪个设计来的，那个设计后来可能改了或删了
    title: string; // 设计的名字，没有设计时是空的
    picture: string;
    packs: number;
    amount: number;
    doc?: Doc;
    preview?: string;
    template?: string; // 示范订单没有存设计，要看的时候照这个模板做一份
}

export interface Order
{
    no: string;
    date: string; // ISO
    person: string;
    state: State;
    postage: number;
    lines: OrderLine[];
    goods: number;
    total: number;
    status: Status;
    sample?: boolean;
}
