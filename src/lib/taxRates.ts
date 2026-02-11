// US State Sales Tax Rates (as of 2024)
// These are base state rates - actual rates may vary by locality
// Source: Tax Foundation and state revenue departments

export const STATE_TAX_RATES: Record<string, number> = {
  // States with no sales tax
  AK: 0,      // Alaska - no state sales tax (local taxes may apply)
  DE: 0,      // Delaware
  MT: 0,      // Montana
  NH: 0,      // New Hampshire
  OR: 0,      // Oregon
  
  // States with sales tax
  AL: 4.00,   // Alabama
  AZ: 5.60,   // Arizona
  AR: 6.50,   // Arkansas
  CA: 7.25,   // California
  CO: 2.90,   // Colorado
  CT: 6.35,   // Connecticut
  DC: 6.00,   // District of Columbia
  FL: 6.00,   // Florida
  GA: 4.00,   // Georgia
  HI: 4.00,   // Hawaii (General Excise Tax)
  ID: 6.00,   // Idaho
  IL: 6.25,   // Illinois
  IN: 7.00,   // Indiana
  IA: 6.00,   // Iowa
  KS: 6.50,   // Kansas
  KY: 6.00,   // Kentucky
  LA: 4.45,   // Louisiana
  ME: 5.50,   // Maine
  MD: 6.00,   // Maryland
  MA: 6.25,   // Massachusetts
  MI: 6.00,   // Michigan
  MN: 6.875,  // Minnesota
  MS: 7.00,   // Mississippi
  MO: 4.225,  // Missouri
  NE: 5.50,   // Nebraska
  NV: 6.85,   // Nevada
  NJ: 6.625,  // New Jersey
  NM: 4.875,  // New Mexico (Gross Receipts Tax)
  NY: 4.00,   // New York
  NC: 4.75,   // North Carolina
  ND: 5.00,   // North Dakota
  OH: 5.75,   // Ohio
  OK: 4.50,   // Oklahoma
  PA: 6.00,   // Pennsylvania
  RI: 7.00,   // Rhode Island
  SC: 6.00,   // South Carolina
  SD: 4.50,   // South Dakota
  TN: 7.00,   // Tennessee
  TX: 6.25,   // Texas
  UT: 6.10,   // Utah
  VT: 6.00,   // Vermont
  VA: 5.30,   // Virginia
  WA: 6.50,   // Washington
  WV: 6.00,   // West Virginia
  WI: 5.00,   // Wisconsin
  WY: 4.00,   // Wyoming
};

/**
 * Get the state sales tax rate for a given state abbreviation
 * @param stateCode - Two-letter state abbreviation (e.g., "CA", "NY")
 * @returns The state tax rate as a percentage, or 0 if not found
 */
export const getStateTaxRate = (stateCode: string | null | undefined): number => {
  if (!stateCode) return 0;
  const normalized = stateCode.toUpperCase().trim();
  return STATE_TAX_RATES[normalized] ?? 0;
};

/**
 * Format tax rate for display
 * @param rate - Tax rate as a percentage
 * @returns Formatted string (e.g., "6.25%")
 */
export const formatTaxRate = (rate: number): string => {
  return `${rate.toFixed(rate % 1 === 0 ? 0 : 2)}%`;
};
