export const product = {
    pick: "Pick a design",
    pickGoat: "Pick a goat",
    many: "How many # do you want",
    manyShort: "How many",
    fewer: "# fewer",
    more: "# more",
    total: "Total",
    design: "Design it here",
    file: "Use my own file",
    demo: "This is a demo, so nothing is printed and nobody is charged.",
    change: "You can change every word, colour and picture.",
    facts: "Facts",
    inPacks: "#, in packs of @",
    inBoxes: "#, in boxes of @",
    inks: {
        papercut: "Gold foil on wine red",
        window: "Red ink on pink",
        ram: "Pressed in, no ink",
        word: "Red ink on yellow",
        seal: "Red ink on sand",
        three: "Gold foil on red",
    },
    guide: "Sending your own file?",
    guideLead: "PDF, PNG, JPG or SVG, up to 50 MB. The editor checks these four things for you.",
    guides: [
        { name: "The cut", text: "#. The paper is cut along this line." },
        { name: "Colour past the cut", text: "Let the background run # mm over, so no white edge shows." },
        { name: "Words inside", text: "Keep names and faces # mm away from the cut." },
        { name: "Sharp pictures", text: "A photo that fills the front needs about # pixels." },
    ],
    questions: "Good to know",
    asks: {
        real: { ask: "Is this a real order?", answer: "No. The shop is a demo. Your order stays in this browser, and nothing is ever printed." },
        get: { ask: "What do I get, then?", answer: "A bill and a PDF of your design, ready for print. Any print shop can use the PDF." },
        change: { ask: "Can I change it later?", answer: "Yes. Your design saves itself in this browser. Open it again from the basket or from the bill." },
    },
    others: "More to print",
    notForSale: "This product is not for sale right now.",
    deleted: "This product is no longer in the shop",
    deletedText: "The seller of this browser took it out, or it was added in another browser.",
    mineAbout: "Added by the seller of this shop, in this browser.",
    mineAsk: { ask: "Who added this product?", answer: "You did, in the seller view. It can only be seen in this browser." },
};

export type Product = typeof product;

// 每个产品自己的文字。只在服务端用，页面只拿自己那一份
export const items = {
    stickers: {
        title: "Custom stickers with your shop name | ByteSphere demo print shop",
        description: "Waterproof vinyl stickers on A3 sheets, #. Design one sticker in the browser and see how many fit on a sheet. Demo shop for all of Malaysia, nothing is charged.",
        about: "Design one sticker, and it repeats until the A3 sheet is full. Waterproof vinyl, good for jars, bottles and windows.",
        ask: "How many stickers are on a sheet?",
        answer: "At 60 × 60 mm, 24 stickers fit on one A3 sheet. Every sticker is cut out lightly, so you peel them off one by one.",
    },
    cards: {
        title: "Business cards with your own design | ByteSphere demo print shop",
        description: "Business cards, 90 × 54 mm on 260 gsm art card, #. Pick a design, change the words in the browser and keep the PDF. Demo shop for all of Malaysia, nothing is charged.",
        about: "Front and back on thick 260 gsm card, in boxes of 100. Start from a ready design and change the words.",
        ask: "Can the two sides be different?",
        answer: "Yes. The editor has a front and a back. Leave the back empty if you don't need it.",
    },
    angpao: {
        title: "Custom red packets (ang pow) for the Year of the Goat | ByteSphere demo print shop",
        description: "Red packets with your name, 80 × 155 mm, #. Six goats for Chinese New Year 2027, from papercut to gold foil. Design them in the browser. Demo shop for all of Malaysia.",
        about: "Six goats for the Year of the Goat, with your name on the front. A new RM 100 note goes in without folding.",
        ask: "Can I print on the back?",
        answer: "Yes. The editor has a front and a back, and shows where the flap folds.",
    },
    "sampul-raya": {
        title: "Custom Raya packets (sampul raya) | ByteSphere demo print shop",
        description: "Raya packets with your name, 79 × 154 mm on linen paper, #. Lanterns, ketupat and your own words, designed in the browser. Demo shop for all of Malaysia.",
        about: "An arch, lanterns and ketupat, with your name at the foot. Linen paper that you can feel between your fingers.",
        ask: "When should I order for Raya?",
        answer: "Raya 2027 falls around 10 March. A real shop would want your design about three weeks before.",
    },
    a4: {
        title: "A4 flyers with your own design | ByteSphere demo print shop",
        description: "A4 flyers on 128 gsm art paper, #. Pick a design, put in your offer and your photo, and keep the PDF. Demo shop for all of Malaysia, nothing is charged.",
        about: "For the opening, the sale or the Sunday market. 128 gsm art paper, from 500, so the whole neighbourhood gets one.",
        ask: "Can I print on both sides?",
        answer: "Yes. The editor has a front and a back, and the sample price is the same.",
    },
    posters: {
        title: "A2 posters with your own design | ByteSphere demo print shop",
        description: "A2 posters, 420 × 594 mm on 180 gsm photo paper, #. Start from a kite or a goat poster, change the words in the browser and keep the PDF. Demo shop for all of Malaysia.",
        about: "Big enough to read from across the street. 180 gsm photo paper, so the colours stay deep.",
        ask: "How big does a photo have to be?",
        answer: "For the whole poster, about 2,520 × 3,540 pixels. Most phones take bigger photos. The editor warns you when one is too small.",
    },
    rollup: {
        title: "Roll-up standees with your own design | ByteSphere demo print shop",
        description: "Roll-up standees (roll-up bunting), 2.5 × 6.5 ft, #. Put your shop name on top, design the rest in the browser and keep the PDF. Demo shop for all of Malaysia.",
        about: "Two metres tall, up in a minute, and it rolls away into its own foot. For fairs, doorways and counters.",
        ask: "What is the strip at the bottom for?",
        answer: "The last 10 cm stay inside the foot. The editor marks them, so that no words end up in there.",
    },
};

export type Items = typeof items;
