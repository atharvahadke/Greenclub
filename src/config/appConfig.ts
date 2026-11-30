/**
 * Default electricity tariff in INR per kWh (1 unit = 1 kWh).
 * Update this value to match your local area's electricity slab rate.
 */
export const DEFAULT_ELECTRICITY_RATE_INR_PER_KWH = 5;

/**
 * Nominal Lithium-Ion phone battery voltage (V) used to convert mAh -> Wh.
 */
export const NOMINAL_BATTERY_VOLTAGE = 3.85;

/**
 * Typical adapter + cable + battery charging efficiency (~85%).
 */
export const CHARGING_EFFICIENCY = 0.85;

/**
 * Average CC-CV charger draw factor across a 0-100% charge cycle (~72% of rated peak W).
 */
export const CC_CV_CYCLE_FACTOR = 0.72;

/**
 * Grid emission factor (~0.82 kg CO2 per kWh).
 */
export const CO2_GRAMS_PER_KWH = 820;
