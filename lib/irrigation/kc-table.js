// Crop coefficient (Kc) by stage (MVP values — tune with agronomy data)
export const KC_TABLE = {
  rice:      { establish: 1.05, vegetative: 1.15, flowering: 1.20, maturity: 0.95 },
  pumpkin:   { establish: 0.70, vegetative: 0.95, flowering: 1.05, maturity: 0.90 },
  wheat:     { establish: 0.50, vegetative: 0.85, flowering: 1.05, maturity: 0.80 },
  maize:     { establish: 0.70, vegetative: 1.00, flowering: 1.15, maturity: 0.90 },
  potato:    { establish: 0.60, vegetative: 0.95, flowering: 1.10, maturity: 0.85 },
  corn:      { establish: 0.70, vegetative: 1.00, flowering: 1.15, maturity: 0.90 },
  cabbage:   { establish: 0.60, vegetative: 0.95, flowering: 1.05, maturity: 0.90 },
  cucumber:  { establish: 0.65, vegetative: 0.95, flowering: 1.05, maturity: 0.90 },
  eggplant:  { establish: 0.65, vegetative: 0.95, flowering: 1.05, maturity: 0.95 },
  carrot:    { establish: 0.55, vegetative: 0.85, flowering: 0.95, maturity: 0.85 },
  default:   { establish: 0.60, vegetative: 0.95, flowering: 1.05, maturity: 0.90 }
};
