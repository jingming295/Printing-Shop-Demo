import Stripe from "stripe";

// 用到时才创建：没配密钥也能正常构建，只有付款相关接口会报错
export function getStripe()
{
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key)
    {
        throw new Error("STRIPE_SECRET_KEY is not configured");
    }

    return new Stripe(key, {
        apiVersion: "2026-12-16.endive", // 确保版本一致
    });
}
