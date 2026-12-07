import { Config } from './config';
import type { GamePhase, Vec2, WoodsTree } from './types';

export type ForestWing = 'north' | 'west' | 'east';

export const WEST_WING_UNLOCK_LEVEL = 6;
export const EAST_WING_UNLOCK_LEVEL = 10;
export const HELL_ZONE_UNLOCK_LEVEL = 10;
export const ZONE2_MIN_ACCOUNT_LEVEL = 15;
export const MINI_BOSS_MIN_ACCOUNT_LEVEL = 30;
/** Radial depth outside the Mansion perimeter where Zone 2 (Deep Forest) begins. */
export const ZONE2_INNER_DEPTH = 320;

export interface ForestCornerPassageDef {
  readonly wing: 'west' | 'east';
  readonly x: number;
  readonly y: number;
  readonly clearMinX: number;
  readonly clearMaxX: number;
  readonly clearMinY: number;
  readonly clearMaxY: number;
  readonly label: string;
}

/**
 * Single Source of Truth for the seamless North <-> West and North <-> East
 * Forest-to-Forest corner passages across y = 0.
 */
export const FOREST_CORNER_PASSAGES: ReadonlyArray<ForestCornerPassageDef> = [
  {
    wing: 'west',
    x: -110,
    y: 0,
    clearMinX: -190,
    clearMaxX: -30,
    clearMinY: -130,
    clearMaxY: 95,
    label: '▲ N ⇄ W ▼',
  },
  {
    wing: 'east',
    x: Config.WORLD_W + 110,
    y: 0,
    clearMinX: Config.WORLD_W + 30,
    clearMaxX: Config.WORLD_W + 190,
    clearMinY: -130,
    clearMaxY: 95,
    label: '▲ N ⇄ E ▼',
  },
];

export interface RoomBackDoorDef {
  readonly roomId: number;
  readonly wing: 'west' | 'east';
  readonly wallCol: number;
  readonly rows: readonly [number, number];
  readonly x: number;
  readonly y: number;
  readonly insideX: number;
  readonly insideY: number;
  readonly outsideX: number;
  readonly outsideY: number;
}

/**
 * Single Source of Truth for the 4 Two-Door Mansion Rooms (Rooms 0, 1, 2, 3):
 * 2 West-facing Survivor Back Doors (Rooms 0 & 2 -> West Forest)
 * and 2 East-facing Survivor Back Doors (Rooms 1 & 3 -> East Forest).
 * Rooms 4 & 5 remain 1-door South bunker rooms adjacent to the Grand Forest Corridor.
 */
export const ROOM_BACK_DOORS: ReadonlyArray<RoomBackDoorDef> = [
  {
    roomId: 0,
    wing: 'west',
    wallCol: 0,
    rows: [4, 5],
    x: Config.TILE * 0.5,
    y: 5 * Config.TILE,
    insideX: 1.5 * Config.TILE,
    insideY: 5 * Config.TILE,
    outsideX: -26,
    outsideY: 5 * Config.TILE,
  },
  {
    roomId: 1,
    wing: 'east',
    wallCol: Config.COLS - 1,
    rows: [4, 5],
    x: (Config.COLS - 0.5) * Config.TILE,
    y: 5 * Config.TILE,
    insideX: (Config.COLS - 1.5) * Config.TILE,
    insideY: 5 * Config.TILE,
    outsideX: Config.WORLD_W + 26,
    outsideY: 5 * Config.TILE,
  },
  {
    roomId: 2,
    wing: 'west',
    wallCol: 0,
    rows: [13, 14],
    x: Config.TILE * 0.5,
    y: 14 * Config.TILE,
    insideX: 1.5 * Config.TILE,
    insideY: 14 * Config.TILE,
    outsideX: -26,
    outsideY: 14 * Config.TILE,
  },
  {
    roomId: 3,
    wing: 'east',
    wallCol: Config.COLS - 1,
    rows: [13, 14],
    x: (Config.COLS - 0.5) * Config.TILE,
    y: 14 * Config.TILE,
    insideX: (Config.COLS - 1.5) * Config.TILE,
    insideY: 14 * Config.TILE,
    outsideX: Config.WORLD_W + 26,
    outsideY: 14 * Config.TILE,
  },
];

export function getRoomBackDoorByRoomId(roomId: number): RoomBackDoorDef | null {
  for (let i = 0; i < ROOM_BACK_DOORS.length; i++) {
    if (ROOM_BACK_DOORS[i].roomId === roomId) return ROOM_BACK_DOORS[i];
  }
  return null;
}

export function getRoomBackDoorAtTile(col: number, row: number): RoomBackDoorDef | null {
  if (col !== 0 && col !== Config.COLS - 1) return null;
  for (let i = 0; i < ROOM_BACK_DOORS.length; i++) {
    const bd = ROOM_BACK_DOORS[i];
    if (bd.wallCol === col && (row === bd.rows[0] || row === bd.rows[1])) {
      return bd;
    }
  }
  return null;
}

export interface ForestGateDef {
  readonly id: ForestWing;
  readonly label: string;
  readonly wingTitle: string;
  readonly x: number;
  readonly y: number;
  readonly insideX: number;
  readonly insideY: number;
  readonly outsideX: number;
  readonly outsideY: number;
  readonly axis: 'horizontal' | 'vertical';
  readonly halfSpan: number;
}

/**
 * Single Source of Truth for the 3 Forest Gates connecting the 6-Room Mansion
 * to the 3-Sided Cursed Forest (North, West, East).
 * South Gate (x=360, y=1280) remains exclusively anchored to the Hell Zone.
 */
export const FOREST_GATES: ReadonlyArray<ForestGateDef> = [
  {
    id: 'north',
    label: 'N · CANOPY',
    wingTitle: 'Whispering Canopy',
    x: Config.WOODS_GATE_X,
    y: 0,
    insideX: Config.WOODS_GATE_X,
    insideY: 36,
    outsideX: Config.WOODS_GATE_X,
    outsideY: -36,
    axis: 'horizontal',
    halfSpan: Config.WOODS_GATE_HALF_W,
  },
  {
    id: 'west',
    label: 'W · BRAMBLE',
    wingTitle: 'Bramble Hollow',
    x: 0,
    y: Config.WEST_GATE_Y,
    insideX: 38,
    insideY: Config.WEST_GATE_Y,
    outsideX: -38,
    outsideY: Config.WEST_GATE_Y,
    axis: 'vertical',
    halfSpan: Config.SIDE_GATE_HALF_H,
  },
  {
    id: 'east',
    label: 'E · GLADE',
    wingTitle: 'Sunken Glade',
    x: Config.WORLD_W,
    y: Config.EAST_GATE_Y,
    insideX: Config.WORLD_W - 38,
    insideY: Config.EAST_GATE_Y,
    outsideX: Config.WORLD_W + 38,
    outsideY: Config.EAST_GATE_Y,
    axis: 'vertical',
    halfSpan: Config.SIDE_GATE_HALF_H,
  },
];

export const FOREST_WING_ZONE_1_DEPTH = 170;
export const FOREST_WING_ZONE_2_DEPTH = 345;

export function getForestGateById(id: ForestWing): ForestGateDef {
  return FOREST_GATES.find((g) => g.id === id) ?? FOREST_GATES[0];
}

export function isPointInMansion(x: number, y: number): boolean {
  return x >= 0 && x <= Config.WORLD_W && y >= 0 && y <= Config.WORLD_H;
}

/**
 * True anywhere in the 3-sided Cursed Forest (North, West, or East wings),
 * strictly excluding the Mansion interior and the South Hell Zone.
 */
export function isPointInForest(x: number, y: number): boolean {
  if (y < 0) {
    return x >= Config.WOODS_MIN_X && x <= Config.WOODS_MAX_X && y >= Config.WOODS_MIN_Y;
  }
  if (y <= Config.WOODS_FLANK_MAX_Y && (x < 0 || x > Config.WORLD_W)) {
    return x >= Config.WOODS_MIN_X && x <= Config.WOODS_MAX_X;
  }
  return false;
}

/**
 * Classifies a world point into one of the three Cursed Forest wings, or null if inside Mansion/Hell Zone.
 */
export function getForestWing(x: number, y: number): ForestWing | null {
  if (!isPointInForest(x, y)) return null;
  if (x < 0 && y >= -110) return 'west';
  if (x > Config.WORLD_W && y >= -110) return 'east';
  return 'north';
}

/**
 * Radial distance outside the Mansion's outer perimeter [0..720] x [0..1280].
 * Returns 0 inside the Mansion, increasing smoothly across North, West, and East wings.
 */
export function getForestDepth(x: number, y: number): number {
  const dx = x < 0 ? -x : x > Config.WORLD_W ? x - Config.WORLD_W : 0;
  const dy = y < 0 ? -y : 0;
  return Math.hypot(dx, dy);
}

/**
 * Maps any point in the 3-sided forest into Zone 1 (Near), Zone 2 (Mid), or Zone 3 (Deep).
 */
export function getForestZoneFromPos(x: number, y: number): 1 | 2 | 3 {
  const depth = getForestDepth(x, y);
  if (depth <= FOREST_WING_ZONE_1_DEPTH) return 1;
  if (depth <= FOREST_WING_ZONE_2_DEPTH) return 2;
  return 3;
}

/**
 * Returns the closest of the 3 Forest Gates (North, West, East) to a given world coordinate.
 */
export function getNearestForestGate(x: number, y: number): ForestGateDef {
  let best = FOREST_GATES[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < FOREST_GATES.length; i++) {
    const g = FOREST_GATES[i];
    const d = Math.hypot(g.x - x, g.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = g;
    }
  }
  return best;
}

/**
 * Estimates true navigable travel distance between two points in the 3-sided Cursed Forest,
 * accounting for Mansion corner detours when crossing between West, North, and East wings.
 */
export function estimateForestTravelDist(ax: number, ay: number, bx: number, by: number): number {
  const wa = getForestWing(ax, ay);
  const wb = getForestWing(bx, by);
  if (!wa || !wb || wa === wb) {
    return Math.hypot(bx - ax, by - ay);
  }
  const nwX = -110;
  const nwY = -95;
  const neX = Config.WORLD_W + 110;
  const neY = -95;
  if ((wa === 'west' && wb === 'north') || (wa === 'north' && wb === 'west')) {
    return Math.hypot(nwX - ax, nwY - ay) + Math.hypot(bx - nwX, by - nwY);
  }
  if ((wa === 'east' && wb === 'north') || (wa === 'north' && wb === 'east')) {
    return Math.hypot(neX - ax, neY - ay) + Math.hypot(bx - neX, by - neY);
  }
  if (wa === 'west' && wb === 'east') {
    return (
      Math.hypot(nwX - ax, nwY - ay) +
      Math.hypot(neX - nwX, neY - nwY) +
      Math.hypot(bx - neX, by - neY)
    );
  }
  return (
    Math.hypot(neX - ax, neY - ay) +
    Math.hypot(nwX - neX, nwY - neY) +
    Math.hypot(bx - nwX, by - nwY)
  );
}

/**
 * Picks the optimal Forest Gate for transitioning between a start point (sx, sy)
 * and target point (tx, ty) where one is inside the Mansion and one is in the 3-sided Forest.
 * Optionally penalizes gates close to a pursuing threat so fleeing bots pick safe escape routes.
 */
export function pickBestTransitionGate(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  avoidThreat?: { x: number; y: number; weight?: number },
): ForestGateDef {
  const startInForest = isPointInForest(sx, sy);
  const goalInForest = isPointInForest(tx, ty);
  let best = FOREST_GATES[0];
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = 0; i < FOREST_GATES.length; i++) {
    const g = FOREST_GATES[i];
    const leg1 = startInForest
      ? estimateForestTravelDist(sx, sy, g.outsideX, g.outsideY)
      : Math.hypot(g.insideX - sx, g.insideY - sy);
    const leg2 = goalInForest
      ? estimateForestTravelDist(g.outsideX, g.outsideY, tx, ty)
      : Math.hypot(tx - g.insideX, ty - g.insideY);
    let score = leg1 + leg2;
    if (avoidThreat) {
      const threatDistToGate = Math.hypot(g.x - avoidThreat.x, g.y - avoidThreat.y);
      const weight = avoidThreat.weight ?? 420;
      if (threatDistToGate < 260) {
        score += ((260 - threatDistToGate) / 260) * weight;
      }
      // Also penalize if threat lies directly between start and gate outside threshold
      const segDx = g.outsideX - sx;
      const segDy = g.outsideY - sy;
      const segLenSq = segDx * segDx + segDy * segDy;
      if (segLenSq > 400) {
        const t = Math.max(
          0,
          Math.min(1, ((avoidThreat.x - sx) * segDx + (avoidThreat.y - sy) * segDy) / segLenSq),
        );
        const px = sx + segDx * t;
        const py = sy + segDy * t;
        const perpDist = Math.hypot(avoidThreat.x - px, avoidThreat.y - py);
        if (perpDist < 120) {
          score += ((120 - perpDist) / 120) * (weight * 0.85);
        }
      }
    }
    if (score < bestScore) {
      bestScore = score;
      best = g;
    }
  }
  return best;
}

/**
 * Returns true if point (x, y) is near one of the 3 Forest Gate thresholds (for gate creak audio/VFX).
 */
export function getGateAtThreshold(x: number, y: number, pad = 22): ForestGateDef | null {
  for (let i = 0; i < FOREST_GATES.length; i++) {
    const g = FOREST_GATES[i];
    if (g.axis === 'horizontal') {
      if (Math.abs(y - g.y) <= pad && Math.abs(x - g.x) <= g.halfSpan) return g;
    } else {
      if (Math.abs(x - g.x) <= pad && Math.abs(y - g.y) <= g.halfSpan) return g;
    }
  }
  return null;
}

/**
 * Smooth dusk-to-night-to-dawn atmosphere factor in [0..1].
 * Eliminates jarring instant blackouts on phase transitions:
 * - PREP / DAY: 0 until final 6s -> smoothly ramps 0 -> 0.42 dusk warning
 * - NIGHT: eases 0.42 -> 1.0 over first 2.6s, then eases 1.0 -> 0.35 in final 2.5s before Dawn
 */
export function computeDuskNightFactor(phase: GamePhase, phaseTimer: number): number {
  if (phase === 'NIGHT') {
    const elapsed = Math.max(0, Config.NIGHT_TIME - phaseTimer);
    if (elapsed < 2.6) {
      const t = elapsed / 2.6;
      const smooth = t * t * (3 - 2 * t);
      return 0.42 + smooth * 0.58;
    }
    if (phaseTimer < 2.5) {
      const t = Math.max(0, phaseTimer / 2.5);
      const smooth = t * t * (3 - 2 * t);
      return 0.35 + smooth * 0.65;
    }
    return 1.0;
  }

  // PREP or DAY: calm daylight until the last 6s dusk ramp
  const duskWindow = 6.0;
  if (phaseTimer <= duskWindow) {
    const t = 1 - Math.max(0, phaseTimer) / duskWindow;
    const smooth = t * t * (3 - 2 * t);
    return smooth * 0.42;
  }
  return 0;
}

/**
 * Sawtooth night pacing curve: alternates high-pressure predator surges with brief 6s tactical breathers
 * so NIGHT feels tense and dramatic rather than flat or exhausting.
 */
export function computeSawtoothNightIntensity(
  elapsedInNight: number,
  nightCount: number,
): { surge: boolean; intensity01: number; speedMult: number } {
  const cycleLen = 15; // 9s SURGE + 6s PROWL breather
  const pos = ((elapsedInNight % cycleLen) + cycleLen) % cycleLen;
  const surge = pos < 9.0;
  const nightEscalation = Math.min(0.18, Math.max(0, nightCount - 1) * 0.05);
  if (surge) {
    const peak = Math.sin((pos / 9.0) * Math.PI);
    return {
      surge: true,
      intensity01: Math.min(1, 0.72 + peak * 0.28 + nightEscalation),
      speedMult: 1.04 + nightEscalation * 0.3,
    };
  }
  // Tactical breather: calmer prowling pace
  return {
    surge: false,
    intensity01: 0.32 + nightEscalation * 0.5,
    speedMult: 0.88,
  };
}

/**
 * Ensures any point spawned in the 3-sided forest stays clear of the Mansion footprint and within forest walls.
 */
export function clampToForestBounds(pt: Vec2, pad = 28): Vec2 {
  const x = Math.max(Config.WOODS_MIN_X + pad, Math.min(Config.WOODS_MAX_X - pad, pt.x));
  const maxY = x < 0 || x > Config.WORLD_W ? Config.WOODS_FLANK_MAX_Y - pad : Config.WOODS_MAX_Y - pad;
  const y = Math.max(Config.WOODS_MIN_Y + pad, Math.min(maxY, pt.y));
  return { x, y };
}

/**
 * True iff point (x, y) lies inside the Zone 2 Deep Forest outer ring (depth >= ZONE2_INNER_DEPTH).
 * Strictly excludes Zone 1 inner forest, the Mansion interior, and the South Hell Zone.
 */
export function isPointInZone2(x: number, y: number): boolean {
  return isPointInForest(x, y) && getForestDepth(x, y) >= ZONE2_INNER_DEPTH;
}

export interface Zone2SectorBounds {
  readonly wing: ForestWing;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

/**
 * Returns the navigable open-field bounding box for a Zone 2 sector (North, West, or East).
 */
export function getZone2SectorBounds(wing: ForestWing, pad = 32): Zone2SectorBounds {
  const innerOffset = ZONE2_INNER_DEPTH + Math.max(8, pad * 0.35);
  if (wing === 'north') {
    return {
      wing,
      minX: Config.WOODS_MIN_X + pad,
      maxX: Config.WOODS_MAX_X - pad,
      minY: Config.WOODS_MIN_Y + pad,
      maxY: -innerOffset,
    };
  }
  if (wing === 'west') {
    return {
      wing,
      minX: Config.WOODS_MIN_X + pad,
      maxX: -innerOffset,
      minY: -70,
      maxY: Config.WOODS_FLANK_MAX_Y - pad,
    };
  }
  return {
    wing,
    minX: Config.WORLD_W + innerOffset,
    maxX: Config.WOODS_MAX_X - pad,
    minY: -70,
    maxY: Config.WOODS_FLANK_MAX_Y - pad,
  };
}

/**
 * Clamps a world coordinate strictly inside Zone 2 (never crossing into Zone 1 or the Mansion).
 */
export function clampToZone2Bounds(pt: Vec2, wing?: ForestWing, pad = 28): Vec2 {
  const resolvedWing: ForestWing =
    wing ??
    getForestWing(pt.x, pt.y) ??
    (pt.y < 0 ? 'north' : pt.x < Config.CENTER_X ? 'west' : 'east');
  const b = getZone2SectorBounds(resolvedWing, pad);
  return {
    x: Math.max(b.minX, Math.min(b.maxX, pt.x)),
    y: Math.max(b.minY, Math.min(b.maxY, pt.y)),
  };
}

/**
 * Picks a random open-field spawn point strictly inside the requested Zone 2 wing.
 */
export function pickRandomZone2SpawnPoint(
  wing: ForestWing,
  rng: () => number = Math.random,
  pad = 44,
): Vec2 {
  const b = getZone2SectorBounds(wing, pad);
  const x = b.minX + rng() * Math.max(10, b.maxX - b.minX);
  const y = b.minY + rng() * Math.max(10, b.maxY - b.minY);
  return { x, y };
}

/**
 * Creates very sparse tree cover in Zone 2 (outer ring) for wide open-field dodging,
 * while preserving full tree density inside Zone 1.
 */
export function thinTreesForZone2(trees: WoodsTree[]): WoodsTree[] {
  const result: WoodsTree[] = [];
  let zone2Idx = 0;
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    if (!isPointInZone2(t.x, t.y)) {
      result.push(t);
      continue;
    }
    // Keep only ~25% of Zone 2 trees so outer-ring combat favors open-field dodging
    if (zone2Idx % 4 === 0) {
      result.push(t);
    }
    zone2Idx++;
  }
  return result;
}

/**
 * Keeps NW/NE Forest-to-Forest corner passages and all 4 Room Back Door exterior aprons
 * completely clear of tree trunks so movement stays snag-free in both collision and visuals.
 */
export function clearTreesForPassagesAndBackDoors(trees: WoodsTree[]): WoodsTree[] {
  const result: WoodsTree[] = [];
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    let obstructed = false;

    for (let pi = 0; pi < FOREST_CORNER_PASSAGES.length; pi++) {
      const cp = FOREST_CORNER_PASSAGES[pi];
      if (
        t.x + t.r >= cp.clearMinX &&
        t.x - t.r <= cp.clearMaxX &&
        t.y + t.r >= cp.clearMinY &&
        t.y - t.r <= cp.clearMaxY
      ) {
        obstructed = true;
        break;
      }
    }
    if (obstructed) continue;

    for (let bi = 0; bi < ROOM_BACK_DOORS.length; bi++) {
      const bd = ROOM_BACK_DOORS[bi];
      const clearR = 68 + t.r;
      const dx = t.x - bd.outsideX;
      const dy = t.y - bd.outsideY;
      if (dx * dx + dy * dy < clearR * clearR) {
        obstructed = true;
        break;
      }
    }
    if (!obstructed) {
      result.push(t);
    }
  }
  return result;
}

