import type { Payment } from "../en/payment";

export const payment: Payment = {
    title: "付款",
    checking: "正在核对付款",
    paid: "付款成功",
    paidText: "# 来自 @，Stripe 已经确认。",
    failed: "这里没有付款记录",
    failedText: "这一页只显示 Stripe 确认过的付款。示范网店本身从不收钱。",
    status: "付款状态",
};
