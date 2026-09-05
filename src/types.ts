export type BackgroundType = 'webcam' | 'rainy_city' | 'forest_mist' | 'neon_night' | 'custom';

export type WipeTool = 'finger' | 'palm' | 'sponge' | 'squeegee';

export type FogEffect = 'steamy_mirror' | 'rainy_window' | 'winter_frost';

export interface HandPoint {
  x: number; // 0 to 1 normalized
  y: number;
  z?: number;
  isWiping: boolean;
}

export interface WipeStroke {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  radius: number;
  opacity: number;
}
