export const about = {
    title: "About this demo print shop | ByteSphere",
    description: "What works in this demo print shop and what never happens: the editor, the PDF, the bill and the seller view are real, printing, payment and delivery are not. Everything stays in your browser.",
    heading: "A print shop that prints nothing",
    lead: "ByteSphere built it to show what an online print shop can do.",
    play: "Try every button. You can't break anything.",
    works: "What works",
    worksList: [
        { name: "The editor", text: "Templates, stickers, words, layers, photos." },
        { name: "The PDF", text: "Print size, with cut marks. Any print shop can use it." },
        { name: "The bill", text: "Prices and postage are added up as in a real shop." },
        { name: "The seller view", text: "Add products, change prices, swap pictures." },
    ],
    never: "What never happens",
    neverList: [
        { name: "Printing", text: "No paper, no ink, no machine." },
        { name: "Payment", text: "There is no card form. You always pay RM 0." },
        { name: "Delivery", text: "No parcel is sent. The days shown are sample figures." },
        { name: "Kedai Wau and Kopitiam Selera", text: "Made-up shops, so the pages have something to show." },
    ],
    keeps: "It all stays in your browser",
    keepsText: "Your designs, orders and changes are kept in this browser, on this device. They are never sent to us. On another phone, the shop starts fresh.",
    reset: "Reset the demo",
    resetText: "Products, prices, pictures, categories and orders go back to how they were on your first visit. This can't be undone.",
    resetYes: "Reset everything",
    resetNo: "Keep my changes",
    resetDone: "Done. The shop is back to how you first found it.",
    drawn: "Drawn for this shop",
    drawnText: "The goats, kites, stickers and product pictures were all made for this demo. The map shapes come from Natural Earth.",
};

export type About = typeof about;
