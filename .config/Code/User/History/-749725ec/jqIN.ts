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
 * Calculate discharge (Q)
 */
export const calculateQ = (h: number, H: number) => {
  const { Cd, d1, d2, Sm } = KAPLAN_CONSTANTS;
  
};
