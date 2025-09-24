export const CROPS = [
  "rice", "pumpkin", "wheat", "maize", "potato",
  "corn", "cabbage", "cucumber", "eggplant", "carrot"
];

export function normalizeCrop(name = "") {
  return String(name).trim().toLowerCase();
}
