import { Config } from './config';
import { isRectInFrustum, type CameraFrustum } from './rendererVfx';
import { FOREST_ZONE_1_MAX_DEPTH, FOREST_ZONE_2_MAX_DEPTH } from './woodsSystem';
import {
  EAST_WING_UNLOCK_LEVEL,
  FOREST_CORNER_PASSAGES,
  HELL_ZONE_UNLOCK_LEVEL,
  MINI_BOSS_MIN_ACCOUNT_LEVEL,
  ROOM_BACK_DOORS,
  WEST_WING_UNLOCK_LEVEL,
  ZONE2_INNER_DEPTH,
  ZONE2_MIN_ACCOUNT_LEVEL,
} from './worldGeometry';
import type { FloorStyle, Room } from './types';

const MAX_TERRAIN_CACHE_DIM = 2048;

type Context2DWithLoss = CanvasRenderingContext2D & {
  isContextLost?: () => boolean;
};

function isOffscreenContextLost(ctx: CanvasRenderingContext2D | null): boolean {
  if (!ctx) return true;
  const maybe = ctx as Context2DWithLoss;
  return typeof maybe.isContextLost === 'function' ? maybe.isContextLost() : false;
}
const DASH_8_8: number[] = [8, 8];
const DASH_6_6: number[] = [6, 6];
const DASH_12_6: number[] = [12, 6];
const TWO_PI = 6.2831853;

export type MapVisualTier = 0 | 1 | 2;

export function getMapVisualTier(matchAccountLevel: number): MapVisualTier {
  if (matchAccountLevel >= MINI_BOSS_MIN_ACCOUNT_LEVEL) return 2;
  if (matchAccountLevel >= ZONE2_MIN_ACCOUNT_LEVEL) return 1;
  return 0;
}

const ROOM_FLOOR_FILL_T0: Record<FloorStyle, string> = {
  wood: '#211c18',
  checker: '#1c2029',
  slate: '#1a222b',
  velvet: '#241925',
  terra: '#241c1a',
  rug: '#192320',
};

const ROOM_FLOOR_FILL_T1: Record<FloorStyle, string> = {
  wood: '#1b1822',
  checker: '#171c29',
  slate: '#151e2c',
  velvet: '#201629',
  terra: '#1f1821',
  rug: '#141f23',
};

const ROOM_FLOOR_FILL_T2: Record<FloorStyle, string> = {
  wood: '#1d141c',
  checker: '#191623',
  slate: '#171825',
  velvet: '#261423',
  terra: '#24151b',
  rug: '#161b20',
};

export interface HellGateRenderBounds {
  readonly gateX: number;
  readonly gateY: number;
  readonly gateHalfW: number;
}

export interface WorldTerrainRenderInput {
  readonly rooms: readonly Room[];
  readonly navMap: readonly ArrayLike<number>[];
  readonly matchAccountLevel: number;
  readonly hellGate: HellGateRenderBounds;
}

function floorStyleCode(style: FloorStyle): number {
  switch (style) {
    case 'wood':
      return 1;
    case 'checker':
      return 2;
    case 'slate':
      return 3;
    case 'velvet':
      return 4;
    case 'terra':
      return 5;
    case 'rug':
      return 6;
    default:
      return 0;
  }
}

function computeRoomLayoutHash(rooms: readonly Room[]): number {
  let h = rooms.length | 0;
  for (let i = 0; i < rooms.length; i++) {
    const rm = rooms[i];
    h = (Math.imul(h, 31) + (rm.id | 0)) | 0;
    h = (Math.imul(h, 31) + (rm.x | 0)) | 0;
    h = (Math.imul(h, 31) + (rm.y | 0)) | 0;
    h = (Math.imul(h, 31) + (rm.w | 0)) | 0;
    h = (Math.imul(h, 31) + (rm.h | 0)) | 0;
    h = (Math.imul(h, 31) + floorStyleCode(rm.floor)) | 0;
  }
  return h;
}

function drawBoundaryCairnsHorizontal(
  ctx: CanvasRenderingContext2D,
  y: number,
  minX: number,
  maxX: number,
  tier: MapVisualTier,
): void {
  const runeCol = tier === 2 ? 'rgba(244, 63, 94, 0.62)' : 'rgba(168, 85, 247, 0.56)';
  for (let x = minX + 90; x <= maxX - 90; x += 175) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = runeCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = runeCol;
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
}

function drawBoundaryCairnsVertical(
  ctx: CanvasRenderingContext2D,
  x: number,
  minY: number,
  maxY: number,
  tier: MapVisualTier,
): void {
  const runeCol = tier === 2 ? 'rgba(244, 63, 94, 0.62)' : 'rgba(168, 85, 247, 0.56)';
  for (let y = minY + 95; y <= maxY - 95; y += 175) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = runeCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = runeCol;
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
}

function drawNorthForestWing(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  tier: MapVisualTier,
  zone2Unlocked: boolean,
): void {
  const ww = Config.WOODS_MAX_X - Config.WOODS_MIN_X;
  const northH = Config.WOODS_MAX_Y - Config.WOODS_MIN_Y;
  if (!isRectInFrustum(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, northH, f)) return;

  const z1Y = -FOREST_ZONE_1_MAX_DEPTH;
  const z2Y = -FOREST_ZONE_2_MAX_DEPTH;
  const deepY = -ZONE2_INNER_DEPTH;

  // Base terrain bands tailored by visual overhaul tier
  ctx.fillStyle = tier === 2 ? '#120a14' : tier === 1 ? '#0a0f18' : '#0c1510';
  ctx.fillRect(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, z2Y - Config.WOODS_MIN_Y);
  ctx.fillStyle = tier === 2 ? '#14111c' : tier === 1 ? '#0e1722' : '#101d16';
  ctx.fillRect(Config.WOODS_MIN_X, z2Y, ww, z1Y - z2Y);
  ctx.fillStyle = tier === 2 ? '#181822' : tier === 1 ? '#122026' : '#15251c';
  ctx.fillRect(Config.WOODS_MIN_X, z1Y, ww, Config.WOODS_MAX_Y - z1Y);

  // Zone 2 Deep Forest outer ring (Lv.15+): distinct dark eldritch ground tint & sparse open-field markers
  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(69, 10, 32, 0.44)' : 'rgba(30, 18, 54, 0.46)';
    ctx.fillRect(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, deepY - Config.WOODS_MIN_Y);

    // Subtle eldritch open-field ground rings for spatial orientation while dodging
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.14)' : 'rgba(168, 85, 247, 0.14)';
    ctx.lineWidth = 1.5;
    for (let cx = -280; cx <= 1000; cx += 320) {
      ctx.beginPath();
      ctx.arc(cx, -420, 56, 0, TWO_PI);
      ctx.stroke();
    }
  }

  // Overhaul #1/#2 richer forest shadows & moonlight mist bands
  if (tier >= 1) {
    ctx.fillStyle = tier === 2 ? 'rgba(159, 18, 57, 0.08)' : 'rgba(56, 189, 248, 0.05)';
    ctx.fillRect(Config.WOODS_MIN_X, -295, ww, 58);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
    ctx.fillRect(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, 42);
  }

  // Flagstone forest entry path out of North Gate
  ctx.fillStyle = tier === 2 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(148, 163, 184, 0.11)';
  ctx.fillRect(Config.WOODS_GATE_X - 42, -140, 84, 140);

  ctx.save();
  ctx.strokeStyle = tier === 2 ? 'rgba(251, 113, 133, 0.25)' : 'rgba(74, 222, 128, 0.24)';
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH_8_8);
  ctx.beginPath();
  ctx.moveTo(Config.WOODS_MIN_X, z1Y);
  ctx.lineTo(Config.WOODS_MAX_X, z1Y);
  ctx.moveTo(Config.WOODS_MIN_X, z2Y);
  ctx.lineTo(Config.WOODS_MAX_X, z2Y);
  ctx.stroke();

  // Clear subtle Zone 1 / Zone 2 boundary line & stone ward cairns
  if (zone2Unlocked) {
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.48)' : 'rgba(192, 132, 252, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_12_6);
    ctx.beginPath();
    ctx.moveTo(Config.WOODS_MIN_X, deepY);
    ctx.lineTo(Config.WOODS_MAX_X, deepY);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBoundaryCairnsHorizontal(ctx, deepY, Config.WOODS_MIN_X, Config.WOODS_MAX_X, tier);
  }
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = tier === 2 ? 'rgba(253, 164, 175, 0.62)' : 'rgba(134, 239, 172, 0.58)';
  ctx.fillText('N · WHISPERING CANOPY', 24, z1Y + 14);
  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(251, 113, 133, 0.72)' : 'rgba(216, 180, 254, 0.72)';
    ctx.fillText('ZONE 2 · DEEP FOREST (OPEN FIELD)', 24, deepY - 8);
  } else {
    ctx.fillStyle = 'rgba(94, 234, 212, 0.55)';
    ctx.fillText('ZONE 2 · MID CANOPY', 24, z2Y + 14);
    ctx.fillStyle = 'rgba(192, 132, 252, 0.62)';
    ctx.fillText('ZONE 3 · DEEP CANOPY', 24, Config.WOODS_MIN_Y + 18);
  }
}

function drawWestForestWing(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  tier: MapVisualTier,
  zone2Unlocked: boolean,
): void {
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const westW = -Config.WOODS_MIN_X;
  if (!isRectInFrustum(Config.WOODS_MIN_X, 0, westW, flankH, f)) return;

  const z1X = -FOREST_ZONE_1_MAX_DEPTH;
  const z2X = -FOREST_ZONE_2_MAX_DEPTH;
  const deepX = -ZONE2_INNER_DEPTH;

  ctx.fillStyle = tier === 2 ? '#140b14' : tier === 1 ? '#0c1118' : '#10140f';
  ctx.fillRect(Config.WOODS_MIN_X, 0, z2X - Config.WOODS_MIN_X, flankH);
  ctx.fillStyle = tier === 2 ? '#18121b' : tier === 1 ? '#111820' : '#151c14';
  ctx.fillRect(z2X, 0, z1X - z2X, flankH);
  ctx.fillStyle = tier === 2 ? '#1d161d' : tier === 1 ? '#152024' : '#1a2318';
  ctx.fillRect(z1X, 0, 0 - z1X, flankH);

  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(69, 10, 32, 0.42)' : 'rgba(30, 18, 54, 0.46)';
    ctx.fillRect(Config.WOODS_MIN_X, 0, deepX - Config.WOODS_MIN_X, flankH);
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.14)' : 'rgba(168, 85, 247, 0.14)';
    ctx.lineWidth = 1.5;
    for (let cy = 180; cy <= 1060; cy += 290) {
      ctx.beginPath();
      ctx.arc(-420, cy, 52, 0, TWO_PI);
      ctx.stroke();
    }
  }

  if (tier >= 1) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
    ctx.fillRect(Config.WOODS_MIN_X, 0, 38, flankH);
  }

  // Stone approach trail from West Gate
  ctx.fillStyle = tier === 2 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(217, 119, 6, 0.11)';
  ctx.fillRect(-150, Config.WEST_GATE_Y - 38, 150, 76);

  ctx.save();
  ctx.strokeStyle = tier === 2 ? 'rgba(251, 113, 133, 0.24)' : 'rgba(217, 119, 6, 0.22)';
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH_8_8);
  ctx.beginPath();
  ctx.moveTo(z1X, 0);
  ctx.lineTo(z1X, flankH);
  ctx.moveTo(z2X, 0);
  ctx.lineTo(z2X, flankH);
  ctx.stroke();

  if (zone2Unlocked) {
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.48)' : 'rgba(192, 132, 252, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_12_6);
    ctx.beginPath();
    ctx.moveTo(deepX, 0);
    ctx.lineTo(deepX, flankH);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBoundaryCairnsVertical(ctx, deepX, 0, flankH, tier);
  }
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = tier === 2 ? 'rgba(253, 164, 175, 0.62)' : 'rgba(251, 191, 36, 0.58)';
  ctx.fillText('W · BRAMBLE HOLLOW', Config.WOODS_MIN_X + 14, 24);
  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(251, 113, 133, 0.72)' : 'rgba(216, 180, 254, 0.72)';
    ctx.fillText('ZONE 2 · WEST DEEP', Config.WOODS_MIN_X + 14, 40);
  }
}

function drawEastForestWing(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  tier: MapVisualTier,
  zone2Unlocked: boolean,
): void {
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const eastW = Config.WOODS_MAX_X - Config.WORLD_W;
  if (!isRectInFrustum(Config.WORLD_W, 0, eastW, flankH, f)) return;

  const z1X = Config.WORLD_W + FOREST_ZONE_1_MAX_DEPTH;
  const z2X = Config.WORLD_W + FOREST_ZONE_2_MAX_DEPTH;
  const deepX = Config.WORLD_W + ZONE2_INNER_DEPTH;

  ctx.fillStyle = tier === 2 ? '#17121e' : tier === 1 ? '#0c1622' : '#0d1920';
  ctx.fillRect(Config.WORLD_W, 0, z1X - Config.WORLD_W, flankH);
  ctx.fillStyle = tier === 2 ? '#130e19' : tier === 1 ? '#09121d' : '#0a141a';
  ctx.fillRect(z1X, 0, z2X - z1X, flankH);
  ctx.fillStyle = tier === 2 ? '#110812' : tier === 1 ? '#070e18' : '#081016';
  ctx.fillRect(z2X, 0, Config.WOODS_MAX_X - z2X, flankH);

  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(88, 12, 36, 0.48)' : 'rgba(30, 18, 54, 0.44)';
    ctx.fillRect(deepX, 0, Config.WOODS_MAX_X - deepX, flankH);
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.18)' : 'rgba(168, 85, 247, 0.15)';
    ctx.lineWidth = 1.5;
    for (let cy = 180; cy <= 1060; cy += 290) {
      ctx.beginPath();
      ctx.arc(Config.WORLD_W + 420, cy, 52, 0, TWO_PI);
      ctx.stroke();
    }

    // Lv.30 East Mini-Boss Lair ancient crimson arena sigil
    if (tier === 2) {
      const lx = Config.WORLD_W + 420;
      const ly = 560;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(lx, ly, 86, 0, TWO_PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lx, ly, 68, 0, TWO_PI);
      ctx.stroke();
      // 8 radial rune notches
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(lx + Math.cos(a) * 68, ly + Math.sin(a) * 68);
        ctx.lineTo(lx + Math.cos(a) * 86, ly + Math.sin(a) * 86);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (tier >= 1) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
    ctx.fillRect(Config.WOODS_MAX_X - 38, 0, 38, flankH);
  }

  // Stone approach trail from East Gate + open glade kiting stone ring landmark
  ctx.fillStyle = tier === 2 ? 'rgba(244, 63, 94, 0.12)' : 'rgba(56, 189, 248, 0.10)';
  ctx.fillRect(Config.WORLD_W, Config.EAST_GATE_Y - 38, 150, 76);
  ctx.save();
  ctx.strokeStyle = tier === 2 ? 'rgba(251, 113, 133, 0.26)' : 'rgba(45, 212, 191, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(Config.WORLD_W + 255, 560, 74, 0, TWO_PI);
  ctx.stroke();
  ctx.setLineDash(DASH_8_8);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(z1X, 0);
  ctx.lineTo(z1X, flankH);
  ctx.moveTo(z2X, 0);
  ctx.lineTo(z2X, flankH);
  ctx.stroke();

  if (zone2Unlocked) {
    ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.52)' : 'rgba(192, 132, 252, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(DASH_12_6);
    ctx.beginPath();
    ctx.moveTo(deepX, 0);
    ctx.lineTo(deepX, flankH);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBoundaryCairnsVertical(ctx, deepX, 0, flankH, tier);
  }
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = tier === 2 ? 'rgba(253, 164, 175, 0.68)' : 'rgba(94, 234, 212, 0.62)';
  ctx.fillText('E · SUNKEN GLADE', Config.WORLD_W + 16, 24);
  if (zone2Unlocked) {
    ctx.fillStyle = tier === 2 ? 'rgba(244, 63, 94, 0.78)' : 'rgba(216, 180, 254, 0.72)';
    ctx.fillText(
      tier === 2 ? 'ZONE 2 · WARDEN LAIR (LV.30)' : 'ZONE 2 · EAST DEEP',
      deepX + 12,
      24,
    );
  }
}

function drawSouthernForestCliffs(ctx: CanvasRenderingContext2D, f: CameraFrustum, tier: MapVisualTier): void {
  const ww = Config.WOODS_MAX_X - Config.WOODS_MIN_X;
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const westW = -Config.WOODS_MIN_X;
  const eastW = Config.WOODS_MAX_X - Config.WORLD_W;
  if (!isRectInFrustum(Config.WOODS_MIN_X, flankH - 20, ww, 48, f)) return;

  ctx.fillStyle = tier === 2 ? '#231521' : tier === 1 ? '#182030' : '#1f2937';
  ctx.fillRect(Config.WOODS_MIN_X, flankH, westW, 20);
  ctx.fillRect(Config.WORLD_W, flankH, eastW, 20);
  ctx.strokeStyle = tier === 2 ? '#9f1239' : tier === 1 ? '#64748b' : '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(Config.WOODS_MIN_X, flankH);
  ctx.lineTo(0, flankH);
  ctx.moveTo(Config.WORLD_W, flankH);
  ctx.lineTo(Config.WOODS_MAX_X, flankH);
  ctx.stroke();
}

function drawCrackedStoneDetails(
  ctx: CanvasRenderingContext2D,
  tier: MapVisualTier,
): void {
  // Deterministic cracked stone tile seams & gothic fracture veins (baked once into offscreen cache)
  const T = Config.TILE;
  ctx.save();
  ctx.strokeStyle = tier === 2 ? 'rgba(244, 63, 94, 0.11)' : 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  for (let r = 1; r < Config.ROWS - 1; r += 2) {
    for (let c = 1; c < Config.COLS - 1; c += 2) {
      const seed = (r * 37 + c * 17) % 11;
      if (seed > 4) continue;
      const x = c * T;
      const y = r * T;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8);
      ctx.lineTo(x + 17, y + 16);
      ctx.lineTo(x + 28, y + 11);
      if (seed <= 2) {
        ctx.moveTo(x + 17, y + 16);
        ctx.lineTo(x + 22, y + 29);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAncientRunePerimeterTrim(ctx: CanvasRenderingContext2D): void {
  // Map Visual Overhaul #2 (Account Lv.30): Blood-moon ancient rune trim along mansion outer frame & gates
  ctx.save();
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, Config.WORLD_W - 6, Config.WORLD_H - 6);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.34)';
  ctx.lineWidth = 1;
  ctx.setLineDash([10, 14]);
  ctx.strokeRect(10, 10, Config.WORLD_W - 20, Config.WORLD_H - 20);
  ctx.setLineDash([]);

  // Corner blood-moon rune medallions
  const corners = [
    [22, 22],
    [Config.WORLD_W - 22, 22],
    [22, Config.WORLD_H - 22],
    [Config.WORLD_W - 22, Config.WORLD_H - 22],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy] = corners[i];
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, TWO_PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 5);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Ancient rune pillars flanking North, West, and East gates
  const pillars: Array<[number, number]> = [
    [Config.WOODS_GATE_X - Config.WOODS_GATE_HALF_W - 8, 8],
    [Config.WOODS_GATE_X + Config.WOODS_GATE_HALF_W + 8, 8],
    [8, Config.WEST_GATE_Y - Config.SIDE_GATE_HALF_H - 8],
    [8, Config.WEST_GATE_Y + Config.SIDE_GATE_HALF_H + 8],
    [Config.WORLD_W - 8, Config.EAST_GATE_Y - Config.SIDE_GATE_HALF_H - 8],
    [Config.WORLD_W - 8, Config.EAST_GATE_Y + Config.SIDE_GATE_HALF_H + 8],
  ];
  ctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
  for (let i = 0; i < pillars.length; i++) {
    const [px, py] = pillars[i];
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawMansionInteriorAndWalls(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  rooms: readonly Room[],
  navMap: readonly ArrayLike<number>[],
  tier: MapVisualTier,
): void {
  if (!isRectInFrustum(0, 0, Config.WORLD_W, Config.WORLD_H, f)) return;

  ctx.fillStyle = tier === 2 ? '#16111a' : tier === 1 ? '#121826' : '#181c24';
  ctx.fillRect(0, 0, Config.WORLD_W, Config.WORLD_H);

  const floorPalette =
    tier === 2 ? ROOM_FLOOR_FILL_T2 : tier === 1 ? ROOM_FLOOR_FILL_T1 : ROOM_FLOOR_FILL_T0;

  // Subtle distinct floor tint per room so all 6 rooms read uniquely
  for (let i = 0; i < rooms.length; i++) {
    const rm = rooms[i];
    if (!isRectInFrustum(rm.x, rm.y, rm.w, rm.h, f)) continue;
    ctx.fillStyle = floorPalette[rm.floor] ?? '#1e2430';
    ctx.fillRect(rm.x, rm.y, rm.w, rm.h);
  }

  // Highlight the Grand West-East Forest Corridor (rows 19..21)
  ctx.fillStyle =
    tier === 2
      ? 'rgba(225, 29, 72, 0.06)'
      : tier === 1
        ? 'rgba(56, 189, 248, 0.05)'
        : 'rgba(34, 197, 94, 0.05)';
  ctx.fillRect(0, 19 * Config.TILE, Config.WORLD_W, 3 * Config.TILE);

  // Overhaul #1 (Lv.15+) & #2 (Lv.30): Gothic cracked stone floor tiles
  if (tier >= 1) {
    drawCrackedStoneDetails(ctx, tier);
  }

  const T = Config.TILE;
  const c0 = Math.max(0, Math.floor(f.minX / T));
  const c1 = Math.min(Config.COLS - 1, Math.floor(f.maxX / T));
  const r0 = Math.max(0, Math.floor(f.minY / T));
  const r1 = Math.min(Config.ROWS - 1, Math.floor(f.maxY / T));
  ctx.fillStyle = tier === 2 ? '#2c1e2a' : tier === 1 ? '#263248' : '#334155';
  const bevelCol = tier === 2 ? 'rgba(244, 63, 94, 0.24)' : tier === 1 ? 'rgba(148, 163, 184, 0.18)' : null;
  for (let r = r0; r <= r1; r++) {
    const row = navMap[r];
    if (!row) continue;
    for (let c = c0; c <= c1; c++) {
      if (row[c] === 1) {
        const tx = c * T;
        const ty = r * T;
        ctx.fillRect(tx, ty, T, T);
        if (bevelCol) {
          ctx.fillStyle = bevelCol;
          ctx.fillRect(tx + 2, ty + 2, T - 4, 2);
          ctx.fillStyle = tier === 2 ? '#2c1e2a' : '#263248';
        }
      }
    }
  }

  // Overhaul #2 (Lv.30): Ancient rune trim around mansion & gates
  if (tier === 2) {
    drawAncientRunePerimeterTrim(ctx);
  }
}

function drawStaticGates(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  westUnlocked: boolean,
  eastUnlocked: boolean,
  hellUnlocked: boolean,
  hb: HellGateRenderBounds,
  tier: MapVisualTier,
): void {
  ctx.save();
  ctx.strokeStyle = tier === 2 ? '#fb7185' : '#4ade80';
  ctx.lineWidth = 2;
  ctx.setLineDash(DASH_6_6);

  // North Gate (always unlocked)
  if (isRectInFrustum(Config.WOODS_GATE_X - 100, -30, 200, 60, f)) {
    ctx.beginPath();
    ctx.moveTo(Config.WOODS_GATE_X - Config.WOODS_GATE_HALF_W, 0);
    ctx.lineTo(Config.WOODS_GATE_X + Config.WOODS_GATE_HALF_W, 0);
    ctx.stroke();
    ctx.fillStyle = tier === 2 ? '#fda4af' : '#4ade80';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲ N · FOREST GATE', Config.WOODS_GATE_X, -9);
  }

  // West Gate (Unlocks Lv.6)
  if (isRectInFrustum(-80, Config.WEST_GATE_Y - 85, 160, 170, f)) {
    if (westUnlocked) {
      ctx.strokeStyle = tier === 2 ? '#fb7185' : '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_6_6);
      ctx.beginPath();
      ctx.moveTo(0, Config.WEST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(0, Config.WEST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = tier === 2 ? '#fda4af' : '#fbbf24';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('◀ W · BRAMBLE', -8, Config.WEST_GATE_Y + 3);
    } else {
      ctx.setLineDash([]);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, Config.WEST_GATE_Y - Config.SIDE_GATE_HALF_H, 40, Config.SIDE_GATE_HALF_H * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(2, Config.WEST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(2, Config.WEST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(4, Config.WEST_GATE_Y - 11, 52, 22);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(4, Config.WEST_GATE_Y - 11, 52, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 LV.${WEST_WING_UNLOCK_LEVEL}`, 30, Config.WEST_GATE_Y + 4);
    }
  }

  // East Gate (Unlocks Lv.10)
  if (isRectInFrustum(Config.WORLD_W - 80, Config.EAST_GATE_Y - 85, 160, 170, f)) {
    if (eastUnlocked) {
      ctx.strokeStyle = tier === 2 ? '#fb7185' : '#5eead4';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_6_6);
      ctx.beginPath();
      ctx.moveTo(Config.WORLD_W, Config.EAST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(Config.WORLD_W, Config.EAST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = tier === 2 ? '#fda4af' : '#5eead4';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('E · GLADE ▶', Config.WORLD_W + 8, Config.EAST_GATE_Y + 3);
    } else {
      ctx.setLineDash([]);
      ctx.fillStyle = '#334155';
      ctx.fillRect(
        Config.WORLD_W - 40,
        Config.EAST_GATE_Y - Config.SIDE_GATE_HALF_H,
        40,
        Config.SIDE_GATE_HALF_H * 2,
      );
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Config.WORLD_W - 2, Config.EAST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(Config.WORLD_W - 2, Config.EAST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(Config.WORLD_W - 60, Config.EAST_GATE_Y - 11, 56, 22);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Config.WORLD_W - 60, Config.EAST_GATE_Y - 11, 56, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 LV.${EAST_WING_UNLOCK_LEVEL}`, Config.WORLD_W - 32, Config.EAST_GATE_Y + 4);
    }
  }

  // Southern Hell Zone Gate Barrier (Unlocks Lv.10)
  if (
    !hellUnlocked &&
    isRectInFrustum(hb.gateX - hb.gateHalfW - 20, hb.gateY - 50, hb.gateHalfW * 2 + 40, 80, f)
  ) {
    ctx.setLineDash([]);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(hb.gateX - hb.gateHalfW, hb.gateY - 38, hb.gateHalfW * 2, 38);
    // Heavy iron vertical bars across the Hell archway
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    for (let bx = hb.gateX - hb.gateHalfW + 14; bx <= hb.gateX + hb.gateHalfW - 14; bx += 22) {
      ctx.beginPath();
      ctx.moveTo(bx, hb.gateY - 36);
      ctx.lineTo(bx, hb.gateY - 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(hb.gateX - hb.gateHalfW, hb.gateY - 38, hb.gateHalfW * 2, 38);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(hb.gateX - 42, hb.gateY - 29, 84, 22);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hb.gateX - 42, hb.gateY - 29, 84, 22);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`🔒 LV.${HELL_ZONE_UNLOCK_LEVEL}`, hb.gateX, hb.gateY - 14);
  }
  ctx.restore();
}

function drawForestCornerPassages(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  westUnlocked: boolean,
  eastUnlocked: boolean,
  tier: MapVisualTier,
): void {
  ctx.save();
  for (let i = 0; i < FOREST_CORNER_PASSAGES.length; i++) {
    const cp = FOREST_CORNER_PASSAGES[i];
    const isWest = cp.wing === 'west';
    const unlocked = isWest ? westUnlocked : eastUnlocked;
    const seamMinX = isWest ? Config.WOODS_MIN_X : Config.WORLD_W;
    const seamMaxX = isWest ? 0 : Config.WOODS_MAX_X;
    const seamW = seamMaxX - seamMinX;

    if (!isRectInFrustum(seamMinX - 16, -96, seamW + 32, 192, f)) continue;

    if (unlocked) {
      // Seamless flagstone trail & flanking stone cairns bridging North <-> West / East
      const trailW = 78;
      const trailX = cp.x - trailW * 0.5;
      ctx.fillStyle =
        tier === 2
          ? 'rgba(244, 63, 94, 0.13)'
          : isWest
            ? 'rgba(251, 191, 36, 0.11)'
            : 'rgba(45, 212, 191, 0.11)';
      ctx.fillRect(trailX, -86, trailW, 172);

      // Stepping flagstones across the y = 0 corner threshold
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      for (let sy = -64; sy <= 64; sy += 26) {
        const offset = (Math.abs(sy) % 52 === 12 ? -7 : 7);
        ctx.fillRect(cp.x - 16 + offset, sy - 6, 32, 12);
      }

      // Flanking stone guide cairns
      const cairnCol = tier === 2 ? '#fb7185' : isWest ? '#fbbf24' : '#5eead4';
      const cairnXs = [trailX - 8, trailX + trailW + 8];
      for (let ci = 0; ci < cairnXs.length; ci++) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(cairnXs[ci], 0, 7, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = cairnCol;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.strokeStyle = tier === 2 ? 'rgba(251, 113, 133, 0.32)' : isWest ? 'rgba(251, 191, 36, 0.30)' : 'rgba(94, 234, 212, 0.30)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash(DASH_6_6);
      ctx.beginPath();
      ctx.moveTo(trailX, 0);
      ctx.lineTo(trailX + trailW, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = cairnCol;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cp.label, cp.x, -10);
    } else {
      // Strictly sealed locked wing corner barrier along y = 0
      const unlockLv = isWest ? WEST_WING_UNLOCK_LEVEL : EAST_WING_UNLOCK_LEVEL;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(seamMinX, -12, seamW, 24);

      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 2;
      for (let bx = seamMinX + 18; bx < seamMaxX - 10; bx += 28) {
        ctx.beginPath();
        ctx.moveTo(bx - 6, -10);
        ctx.lineTo(bx + 6, 10);
        ctx.stroke();
      }

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(seamMinX, 0);
      ctx.lineTo(seamMaxX, 0);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(cp.x - 44, -11, 88, 22);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cp.x - 44, -11, 88, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒 ${isWest ? 'W' : 'E'} · LV.${unlockLv}`, cp.x, 4);
    }
  }
  ctx.restore();
}

function drawRoomBackDoors(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  westUnlocked: boolean,
  eastUnlocked: boolean,
  tier: MapVisualTier,
): void {
  const T = Config.TILE;
  ctx.save();
  for (let i = 0; i < ROOM_BACK_DOORS.length; i++) {
    const bd = ROOM_BACK_DOORS[i];
    const isWest = bd.wing === 'west';
    const unlocked = isWest ? westUnlocked : eastUnlocked;
    const wx = bd.wallCol * T;
    const wy = bd.rows[0] * T;
    const ww = T;
    const wh = T * 2;

    if (!isRectInFrustum(wx - 36, wy - 16, ww + 72, wh + 32, f)) continue;

    if (unlocked) {
      // Subtle forest-side stepping apron so roaming survivors spot their hatch immediately
      const apronX = isWest ? wx - 28 : wx + ww;
      ctx.fillStyle = tier === 2 ? 'rgba(45, 212, 191, 0.16)' : 'rgba(52, 211, 153, 0.15)';
      ctx.fillRect(apronX, wy + 8, 28, wh - 16);

      // Recessed dark survivor-hatch portal frame over the outer wall segment
      ctx.fillStyle = '#09151d';
      ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);

      // Soft emerald/cyan outer glow halo
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.30)';
      ctx.lineWidth = 5;
      ctx.strokeRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Crisp inner steel threshold rails + glowing emerald/cyan portal trim
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Interior hatch ribs to distinguish from standard wooden front doors
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.42)';
      ctx.lineWidth = 1.4;
      for (let hy = wy + 16; hy <= wy + wh - 16; hy += 16) {
        ctx.beginPath();
        ctx.moveTo(wx + 7, hy);
        ctx.lineTo(wx + ww - 7, hy);
        ctx.stroke();
      }

      // Centered survivor-hatch pass-through glyph + subtle forest-facing chevron
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⇄', bd.x, bd.y + 4);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(isWest ? '◀' : '▶', isWest ? wx - 11 : wx + ww + 11, bd.y + 3);
    } else {
      // Locked Survivor Back Door bulkhead with clear level indicator
      const unlockLv = isWest ? WEST_WING_UNLOCK_LEVEL : EAST_WING_UNLOCK_LEVEL;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);

      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 1.5;
      for (let hy = wy + 12; hy <= wy + wh - 12; hy += 14) {
        ctx.beginPath();
        ctx.moveTo(wx + 6, hy);
        ctx.lineTo(wx + ww - 6, hy);
        ctx.stroke();
      }

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx + 3, wy + 3, ww - 6, wh - 6);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.fillRect(wx + 3, bd.y - 10, ww - 6, 20);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(wx + 3, bd.y - 10, ww - 6, 20);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🔒L${unlockLv}`, bd.x, bd.y + 3);
    }
  }
  ctx.restore();
}

export function drawStaticWorldTerrainDirect(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  input: WorldTerrainRenderInput,
): void {
  const tier = getMapVisualTier(input.matchAccountLevel);
  const zone2Unlocked = input.matchAccountLevel >= ZONE2_MIN_ACCOUNT_LEVEL;
  const westUnlocked = input.matchAccountLevel >= WEST_WING_UNLOCK_LEVEL;
  const eastUnlocked = input.matchAccountLevel >= EAST_WING_UNLOCK_LEVEL;
  const hellUnlocked = input.matchAccountLevel >= HELL_ZONE_UNLOCK_LEVEL;

  drawNorthForestWing(ctx, f, tier, zone2Unlocked);
  drawWestForestWing(ctx, f, tier, zone2Unlocked);
  drawEastForestWing(ctx, f, tier, zone2Unlocked);
  drawForestCornerPassages(ctx, f, westUnlocked, eastUnlocked, tier);
  drawSouthernForestCliffs(ctx, f, tier);
  drawMansionInteriorAndWalls(ctx, f, input.rooms, input.navMap, tier);
  drawRoomBackDoors(ctx, f, westUnlocked, eastUnlocked, tier);
  drawStaticGates(ctx, f, westUnlocked, eastUnlocked, hellUnlocked, input.hellGate, tier);
}

/**
 * Offscreen static world terrain cache for mobile Canvas 2D performance.
 * Bakes all static forest ground, Zone 2 Deep Forest outer ring, Map Visual Overhaul #1 (Lv.15+)
 * and #2 (Lv.30) stone/rune details, rocky cliffs, mansion floors, corridors, tile walls,
 * and static gate states once into a GPU-safe (<=4096px per axis) offscreen canvas and
 * blits it with a single drawImage call per frame.
 */
export class WorldTerrainCache {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private valid = false;

  private originX = 0;
  private originY = 0;
  private worldW = 0;
  private worldH = 0;
  private cols = 0;
  private rows = 0;
  private tileSize = 0;
  private westUnlocked = false;
  private eastUnlocked = false;
  private hellUnlocked = false;
  private zone2Unlocked = false;
  private visualTier: MapVisualTier = 0;
  private gateX = 0;
  private gateY = 0;
  private gateHalfW = 0;
  private roomHash = 0;
  private navMapRef: readonly ArrayLike<number>[] | null = null;

  invalidate(): void {
    this.valid = false;
  }

  dispose(): void {
    this.valid = false;
    if (this.canvas) {
      this.canvas.width = 0;
      this.canvas.height = 0;
    }
    this.canvas = null;
    this.ctx = null;
    this.navMapRef = null;
  }

  private ensureCache(input: WorldTerrainRenderInput): boolean {
    if (typeof document === 'undefined') return false;

    const originX = Config.WOODS_MIN_X;
    const originY = Config.WOODS_MIN_Y;
    const maxX = Config.WOODS_MAX_X;
    const maxY = Math.max(Config.WORLD_H, Config.WOODS_FLANK_MAX_Y + 24, input.hellGate.gateY + 4);
    const worldW = Math.max(1, maxX - originX);
    const worldH = Math.max(1, maxY - originY);
    const westUnlocked = input.matchAccountLevel >= WEST_WING_UNLOCK_LEVEL;
    const eastUnlocked = input.matchAccountLevel >= EAST_WING_UNLOCK_LEVEL;
    const hellUnlocked = input.matchAccountLevel >= HELL_ZONE_UNLOCK_LEVEL;
    const zone2Unlocked = input.matchAccountLevel >= ZONE2_MIN_ACCOUNT_LEVEL;
    const visualTier = getMapVisualTier(input.matchAccountLevel);
    const roomHash = computeRoomLayoutHash(input.rooms);

    if (
      this.valid &&
      this.canvas !== null &&
      this.ctx !== null &&
      this.canvas.width > 0 &&
      this.canvas.height > 0 &&
      !isOffscreenContextLost(this.ctx) &&
      this.originX === originX &&
      this.originY === originY &&
      this.worldW === worldW &&
      this.worldH === worldH &&
      this.cols === Config.COLS &&
      this.rows === Config.ROWS &&
      this.tileSize === Config.TILE &&
      this.westUnlocked === westUnlocked &&
      this.eastUnlocked === eastUnlocked &&
      this.hellUnlocked === hellUnlocked &&
      this.zone2Unlocked === zone2Unlocked &&
      this.visualTier === visualTier &&
      this.gateX === input.hellGate.gateX &&
      this.gateY === input.hellGate.gateY &&
      this.gateHalfW === input.hellGate.gateHalfW &&
      this.roomHash === roomHash &&
      this.navMapRef === input.navMap
    ) {
      return true;
    }

    const cacheScale = Math.min(1, MAX_TERRAIN_CACHE_DIM / worldW, MAX_TERRAIN_CACHE_DIM / worldH);
    const pixelW = Math.max(1, Math.min(MAX_TERRAIN_CACHE_DIM, Math.ceil(worldW * cacheScale)));
    const pixelH = Math.max(1, Math.min(MAX_TERRAIN_CACHE_DIM, Math.ceil(worldH * cacheScale)));

    if (this.ctx && isOffscreenContextLost(this.ctx)) {
      this.dispose();
    }

    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
    }
    if (!this.canvas || !this.ctx || isOffscreenContextLost(this.ctx)) {
      this.dispose();
      return false;
    }

    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
    if (this.canvas.width <= 0 || this.canvas.height <= 0 || isOffscreenContextLost(this.ctx)) {
      this.dispose();
      return false;
    }

    const offCtx = this.ctx;
    offCtx.setTransform(1, 0, 0, 1, 0, 0);
    offCtx.globalAlpha = 1;
    offCtx.globalCompositeOperation = 'source-over';
    offCtx.clearRect(0, 0, pixelW, pixelH);
    offCtx.save();
    try {
      offCtx.scale(cacheScale, cacheScale);
      offCtx.translate(-originX, -originY);

      const fullFrustum: CameraFrustum = {
        minX: originX - 32,
        maxX: originX + worldW + 32,
        minY: originY - 32,
        maxY: originY + worldH + 32,
      };
      drawStaticWorldTerrainDirect(offCtx, fullFrustum, input);
    } finally {
      offCtx.restore();
    }

    if (isOffscreenContextLost(offCtx)) {
      this.dispose();
      return false;
    }

    this.originX = originX;
    this.originY = originY;
    this.worldW = worldW;
    this.worldH = worldH;
    this.cols = Config.COLS;
    this.rows = Config.ROWS;
    this.tileSize = Config.TILE;
    this.westUnlocked = westUnlocked;
    this.eastUnlocked = eastUnlocked;
    this.hellUnlocked = hellUnlocked;
    this.zone2Unlocked = zone2Unlocked;
    this.visualTier = visualTier;
    this.gateX = input.hellGate.gateX;
    this.gateY = input.hellGate.gateY;
    this.gateHalfW = input.hellGate.gateHalfW;
    this.roomHash = roomHash;
    this.navMapRef = input.navMap;
    this.valid = true;
    return true;
  }

  render(
    ctx: CanvasRenderingContext2D,
    f: CameraFrustum,
    input: WorldTerrainRenderInput,
  ): void {
    if (
      this.ensureCache(input) &&
      this.canvas &&
      this.canvas.width > 0 &&
      this.canvas.height > 0 &&
      !isOffscreenContextLost(this.ctx)
    ) {
      if (isRectInFrustum(this.originX, this.originY, this.worldW, this.worldH, f)) {
        try {
          ctx.drawImage(this.canvas, this.originX, this.originY, this.worldW, this.worldH);
          return;
        } catch {
          this.dispose();
        }
      } else {
        return;
      }
    }

    // Headless/non-DOM or GPU-evicted fallback
    drawStaticWorldTerrainDirect(ctx, f, input);
  }
}
