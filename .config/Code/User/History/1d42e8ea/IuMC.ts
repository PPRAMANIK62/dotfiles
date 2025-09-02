import { env } from "~/env";

// Feature flags configuration
export const APP_MODE = env.VITE_APP_MODE || 'production';

export const isDemoMode = (): boolean => APP_MODE === 'demo';

export const isProductionMode = (): boolean => APP_MODE === 'production';
