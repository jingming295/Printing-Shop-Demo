// "Remove #" + "the posters"。第二个空位写成 @
export const fill = (text: string, first: string | number, second?: string | number) =>
    text.replace("#", () => String(first)).replace("@", () => String(second ?? "@"));
