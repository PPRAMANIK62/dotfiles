/**
 * Pure calculation functions for Kaplan Turbine
 */

import { KAPLAN_CONSTANTS, g, gamma } from "../../shared/constants";

export interface KaplanResults {
  Ha: number;
  N1: number;
  Q1: number;
  T1: number;
  Pt1: number;
  Pa: number;
  eta: number;
}

/**
 * Calculate available head (Ha)
 */
export const calculateHa = (pressureGaugeReadingPositive: number) => {
  const { vertical_height_pressure_gauge, h0 } = KAPLAN_CONSTANTS;
  return (
    (pressureGaugeReadingPositive * 10000 * g) / gamma +
    vertical_height_pressure_gauge +
    h0
  );
};

/**
 * Calculate discharge (Q) iteratively
 */
export const calculateQ = (h: number, H: number, Va: number): { Q: number; Va1: number } => {
  const { B } = KAPLAN_CONSTANTS;
  const a = Math.pow(Va, 2);
  const b = 2 * g;
  const part1 = h + a / b;
  const part2 = a / b;
  const combined = Math.pow(part1, 2.5) - Math.pow(part2, 2.5);

  const Q = (8 / 15) * Cd * Math.sqrt(2 * g) * combined;
  const Va1 = Q / (B * H);

  return { Q: Number(Q.toFixed(6)), Va1 };
};
