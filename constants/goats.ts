// 六只羊，按海报墙上的次序
export const GOATS = ["papercut", "window", "ram", "word", "seal", "three"] as const;
export type Goat = (typeof GOATS)[number];
