export const FT_TO_M = 0.3048;

export function formatLength(feet, unitSystem, decimals = 1) {
  return unitSystem === 'si'
    ? `${(feet * FT_TO_M).toFixed(decimals)} m`
    : `${feet.toFixed(decimals)} ft`;
}

export function formatPct(pct) {
  return `${pct.toFixed(1)}%`;
}
