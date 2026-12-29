export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const range = ([a, b]: [number, number] | readonly [number, number], unit = "") =>
  a === b ? `${a}${unit}` : `${a}–${b}${unit}`;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const spaceLabel = { rooftop: "Rooftop", terrace: "Terrace", balcony: "Balcony" } as const;
export const roleLabel = { shade: "Shade and screen", cover: "Ground cover", edible: "Herbs and food", accent: "Accents" } as const;
