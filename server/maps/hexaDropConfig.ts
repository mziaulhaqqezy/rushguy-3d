export interface HexTileDef {
  id: string;
  layer: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
}

export const HEXA_LAYER_HEIGHTS = [9, 3, -3, -9];
const LAYER_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6'];

export function generateHexaDropTiles(): HexTileDef[] {
  const tiles: HexTileDef[] = [];
  const hexRadius = 1.85;
  const dx = hexRadius * 1.82;
  const dz = hexRadius * 1.58;
  const gridRadius = 4; // 61 tiles per layer x 4 layers = 244 tiles

  for (let layer = 0; layer < HEXA_LAYER_HEIGHTS.length; layer++) {
    const y = HEXA_LAYER_HEIGHTS[layer];
    const color = LAYER_COLORS[layer];
    for (let q = -gridRadius; q <= gridRadius; q++) {
      const r1 = Math.max(-gridRadius, -q - gridRadius);
      const r2 = Math.min(gridRadius, -q + gridRadius);
      for (let r = r1; r <= r2; r++) {
        const x = dx * (q + r / 2);
        const z = dz * r;
        tiles.push({
          id: `hex_${layer}_${q}_${r}`,
          layer,
          x,
          y,
          z,
          radius: hexRadius,
          color,
        });
      }
    }
  }
  return tiles;
}

export const HEXA_DROP_TILES = generateHexaDropTiles();
