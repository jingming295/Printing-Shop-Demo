// 马来西亚的州和直辖区。东马邮费贵、送得慢
export const STATES = ["01", "02", "03", "14", "15", "04", "05", "06", "07", "08", "09", "16", "12", "13", "10", "11"] as const;
export type State = (typeof STATES)[number];

const EAST: readonly State[] = ["12", "13", "15"];
export const isEast = (state: State) => EAST.includes(state);
export const postage = (state: State) => (isEast(state) ? 15 : 8);

export const POST_DAYS: Record<"west" | "east", [number, number]> = { west: [1, 3], east: [3, 7] };
