export const payment = {
    title: "Payment",
    checking: "Checking the payment",
    paid: "The payment went through",
    paidText: "# from @. Stripe has confirmed it.",
    failed: "There is no payment to show",
    failedText: "This page only shows a payment that Stripe has confirmed. The demo shop itself never charges anybody.",
    status: "Payment status",
};

export type Payment = typeof payment;
