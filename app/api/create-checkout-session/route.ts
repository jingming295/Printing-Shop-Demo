import { NextResponse } from "next/server";
import { PRODUCTS } from "@/constants/products";
import { productPath } from "@/lib/product";
import { getStripe } from "@/lib/stripe";

export async function POST(req: Request)
{
    try
    {
        const body = await req.json().catch(() => null);
        const quantity = body?.quantity;

        // 品名和价格一律以服务端商品表为准，不信任浏览器传来的值
        const product = PRODUCTS.find((p) => p.id === body?.productId);
        if (!product)
        {
            return NextResponse.json({ error: "Unknown product" }, { status: 400 });
        }

        if (!Number.isInteger(quantity) || quantity < product.least)
        {
            return NextResponse.json(
                { error: `Quantity must be a whole number of at least ${product.least}` },
                { status: 400 }
            );
        }

        // 没配 CLIENT_URL 时跳回发起请求的站点
        const YOUR_DOMAIN =
            process.env.CLIENT_URL || req.headers.get("origin") || new URL(req.url).origin;

        const session = await getStripe().checkout.sessions.create({
            allowed_payment_method_types: ["card"], // 建议显式加上
            line_items: [
                {
                    price_data: {
                        currency: "myr",
                        product_data: {
                            name: product.name.en,
                        },
                        unit_amount: Math.round(product.price * 100),
                    },
                    quantity,
                },
            ],
            mode: "payment",
            // 确保这里的 URL 拼接出来是绝对路径
            success_url: `${YOUR_DOMAIN}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: YOUR_DOMAIN + productPath(product),
        });

        return NextResponse.json({ url: session.url });
    } catch (error)
    {
        console.error("Stripe Error Details:", (error as Error).message);
        return NextResponse.json({ error: (error as Error).message }, { status: 500 });
    }
}