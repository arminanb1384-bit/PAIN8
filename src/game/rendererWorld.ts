import { Config } from './config';
import { isRectInFrustum, type CameraFrustum } from './rendererVfx';
import { FOREST_ZONE_1_MAX_DEPTH, FOREST_ZONE_2_MAX_DEPTH } from './woodsSystem';
import type { FloorStyle, Room } from './types';

const MAX_TERRAIN_CACHE_DIM = 4096;
const DASH_8_8: number[] = [8, 8];
const DASH_6_6: number[] = [6, 6];
const TWO_PI = 6.2831853;

const ROOM_FLOOR_FILL: Record<FloorStyle, string> = {
  wood: '#211c18',
  checker: '#1c2029',
  slate: '#1a222b',
  velvet: '#241925',
  terra: '#241c1a',
  rug: '#192320',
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

function drawNorthForestWing(ctx: CanvasRenderingContext2D, f: CameraFrustum): void {
  const ww = Config.WOODS_MAX_X - Config.WOODS_MIN_X;
  const northH = Config.WOODS_MAX_Y - Config.WOODS_MIN_Y;
  if (!isRectInFrustum(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, northH, f)) return;

  const z1Y = -FOREST_ZONE_1_MAX_DEPTH;
  const z2Y = -FOREST_ZONE_2_MAX_DEPTH;
  ctx.fillStyle = '#0c1510';
  ctx.fillRect(Config.WOODS_MIN_X, Config.WOODS_MIN_Y, ww, z2Y - Config.WOODS_MIN_Y);
  ctx.fillStyle = '#101d16';
  ctx.fillRect(Config.WOODS_MIN_X, z2Y, ww, z1Y - z2Y);
  ctx.fillStyle = '#15251c';
  ctx.fillRect(Config.WOODS_MIN_X, z1Y, ww, Config.WOODS_MAX_Y - z1Y);

  // Flagstone forest entry path out of North Gate
  ctx.fillStyle = 'rgba(148, 163, 184, 0.11)';
  ctx.fillRect(Config.WOODS_GATE_X - 42, -140, 84, 140);

  ctx.save();
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.24)';
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH_8_8);
  ctx.beginPath();
  ctx.moveTo(Config.WOODS_MIN_X, z1Y);
  ctx.lineTo(Config.WOODS_MAX_X, z1Y);
  ctx.moveTo(Config.WOODS_MIN_X, z2Y);
  ctx.lineTo(Config.WOODS_MAX_X, z2Y);
  ctx.stroke();
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(134, 239, 172, 0.58)';
  ctx.fillText('N · WHISPERING CANOPY', 24, z1Y + 14);
  ctx.fillStyle = 'rgba(94, 234, 212, 0.55)';
  ctx.fillText('ZONE 2 · MID CANOPY', 24, z2Y + 14);
  ctx.fillStyle = 'rgba(192, 132, 252, 0.62)';
  ctx.fillText('ZONE 3 · DEEP CANOPY', 24, Config.WOODS_MIN_Y + 18);
}

function drawWestForestWing(ctx: CanvasRenderingContext2D, f: CameraFrustum): void {
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const westW = -Config.WOODS_MIN_X;
  if (!isRectInFrustum(Config.WOODS_MIN_X, 0, westW, flankH, f)) return;

  const z1X = -FOREST_ZONE_1_MAX_DEPTH;
  const z2X = -FOREST_ZONE_2_MAX_DEPTH;
  ctx.fillStyle = '#10140f';
  ctx.fillRect(Config.WOODS_MIN_X, 0, z2X - Config.WOODS_MIN_X, flankH);
  ctx.fillStyle = '#151c14';
  ctx.fillRect(z2X, 0, z1X - z2X, flankH);
  ctx.fillStyle = '#1a2318';
  ctx.fillRect(z1X, 0, 0 - z1X, flankH);

  // Stone approach trail from West Gate
  ctx.fillStyle = 'rgba(217, 119, 6, 0.11)';
  ctx.fillRect(-150, Config.WEST_GATE_Y - 38, 150, 76);

  ctx.save();
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
  ctx.lineWidth = 1;
  ctx.setLineDash(DASH_8_8);
  ctx.beginPath();
  ctx.moveTo(z1X, 0);
  ctx.lineTo(z1X, flankH);
  ctx.moveTo(z2X, 0);
  ctx.lineTo(z2X, flankH);
  ctx.stroke();
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.58)';
  ctx.fillText('W · BRAMBLE HOLLOW', Config.WOODS_MIN_X + 14, 24);
}

function drawEastForestWing(ctx: CanvasRenderingContext2D, f: CameraFrustum): void {
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const eastW = Config.WOODS_MAX_X - Config.WORLD_W;
  if (!isRectInFrustum(Config.WORLD_W, 0, eastW, flankH, f)) return;

  const z1X = Config.WORLD_W + FOREST_ZONE_1_MAX_DEPTH;
  const z2X = Config.WORLD_W + FOREST_ZONE_2_MAX_DEPTH;
  ctx.fillStyle = '#0d1920';
  ctx.fillRect(Config.WORLD_W, 0, z1X - Config.WORLD_W, flankH);
  ctx.fillStyle = '#0a141a';
  ctx.fillRect(z1X, 0, z2X - z1X, flankH);
  ctx.fillStyle = '#081016';
  ctx.fillRect(z2X, 0, Config.WOODS_MAX_X - z2X, flankH);

  // Stone approach trail from East Gate + open glade kiting stone ring landmark
  ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
  ctx.fillRect(Config.WORLD_W, Config.EAST_GATE_Y - 38, 150, 76);
  ctx.save();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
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
  ctx.restore();

  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(94, 234, 212, 0.62)';
  ctx.fillText('E · SUNKEN GLADE', Config.WORLD_W + 16, 24);
}

function drawSouthernForestCliffs(ctx: CanvasRenderingContext2D, f: CameraFrustum): void {
  const ww = Config.WOODS_MAX_X - Config.WOODS_MIN_X;
  const flankH = Config.WOODS_FLANK_MAX_Y;
  const westW = -Config.WOODS_MIN_X;
  const eastW = Config.WOODS_MAX_X - Config.WORLD_W;
  if (!isRectInFrustum(Config.WOODS_MIN_X, flankH - 20, ww, 48, f)) return;

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(Config.WOODS_MIN_X, flankH, westW, 20);
  ctx.fillRect(Config.WORLD_W, flankH, eastW, 20);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(Config.WOODS_MIN_X, flankH);
  ctx.lineTo(0, flankH);
  ctx.moveTo(Config.WORLD_W, flankH);
  ctx.lineTo(Config.WOODS_MAX_X, flankH);
  ctx.stroke();
}

function drawMansionInteriorAndWalls(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  rooms: readonly Room[],
  navMap: readonly ArrayLike<number>[],
): void {
  if (!isRectInFrustum(0, 0, Config.WORLD_W, Config.WORLD_H, f)) return;

  ctx.fillStyle = '#181c24';
  ctx.fillRect(0, 0, Config.WORLD_W, Config.WORLD_H);

  // Subtle distinct floor tint per room so all 6 rooms read uniquely
  for (let i = 0; i < rooms.length; i++) {
    const rm = rooms[i];
    if (!isRectInFrustum(rm.x, rm.y, rm.w, rm.h, f)) continue;
    ctx.fillStyle = ROOM_FLOOR_FILL[rm.floor] ?? '#1e2430';
    ctx.fillRect(rm.x, rm.y, rm.w, rm.h);
  }

  // Highlight the Grand West-East Forest Corridor (rows 19..21)
  ctx.fillStyle = 'rgba(34, 197, 94, 0.05)';
  ctx.fillRect(0, 19 * Config.TILE, Config.WORLD_W, 3 * Config.TILE);

  const T = Config.TILE;
  const c0 = Math.max(0, Math.floor(f.minX / T));
  const c1 = Math.min(Config.COLS - 1, Math.floor(f.maxX / T));
  const r0 = Math.max(0, Math.floor(f.minY / T));
  const r1 = Math.min(Config.ROWS - 1, Math.floor(f.maxY / T));
  ctx.fillStyle = '#334155';
  for (let r = r0; r <= r1; r++) {
    const row = navMap[r];
    if (!row) continue;
    for (let c = c0; c <= c1; c++) {
      if (row[c] === 1) ctx.fillRect(c * T, r * T, T, T);
    }
  }
}

function drawStaticGates(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  westUnlocked: boolean,
  eastUnlocked: boolean,
  hellUnlocked: boolean,
  hb: HellGateRenderBounds,
): void {
  ctx.save();
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 2;
  ctx.setLineDash(DASH_6_6);

  // North Gate (always unlocked)
  if (isRectInFrustum(Config.WOODS_GATE_X - 100, -30, 200, 60, f)) {
    ctx.beginPath();
    ctx.moveTo(Config.WOODS_GATE_X - Config.WOODS_GATE_HALF_W, 0);
    ctx.lineTo(Config.WOODS_GATE_X + Config.WOODS_GATE_HALF_W, 0);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲ N · FOREST GATE', Config.WOODS_GATE_X, -9);
  }

  // West Gate (Unlocks Lv.6)
  if (isRectInFrustum(-80, Config.WEST_GATE_Y - 85, 160, 170, f)) {
    if (westUnlocked) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_6_6);
      ctx.beginPath();
      ctx.moveTo(0, Config.WEST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(0, Config.WEST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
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
      ctx.fillText('🔒 LV.6', 30, Config.WEST_GATE_Y + 4);
    }
  }

  // East Gate (Unlocks Lv.10)
  if (isRectInFrustum(Config.WORLD_W - 80, Config.EAST_GATE_Y - 85, 160, 170, f)) {
    if (eastUnlocked) {
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2;
      ctx.setLineDash(DASH_6_6);
      ctx.beginPath();
      ctx.moveTo(Config.WORLD_W, Config.EAST_GATE_Y - Config.SIDE_GATE_HALF_H);
      ctx.lineTo(Config.WORLD_W, Config.EAST_GATE_Y + Config.SIDE_GATE_HALF_H);
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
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
      ctx.fillText('🔒 LV.10', Config.WORLD_W - 32, Config.EAST_GATE_Y + 4);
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
    ctx.fillText('🔒 LV.10', hb.gateX, hb.gateY - 14);
  }
  ctx.restore();
}

export function drawStaticWorldTerrainDirect(
  ctx: CanvasRenderingContext2D,
  f: CameraFrustum,
  input: WorldTerrainRenderInput,
): void {
  drawNorthForestWing(ctx, f);
  drawWestForestWing(ctx, f);
  drawEastForestWing(ctx, f);
  drawSouthernForestCliffs(ctx, f);
  drawMansionInteriorAndWalls(ctx, f, input.rooms, input.navMap);

  const westUnlocked = input.matchAccountLevel >= 6;
  const eastUnlocked = input.matchAccountLevel >= 10;
  const hellUnlocked = input.matchAccountLevel >= 10;
  drawStaticGates(ctx, f, westUnlocked, eastUnlocked, hellUnlocked, input.hellGate);
}

/**
 * Offscreen static world terrain cache for mobile Canvas 2D performance.
 * Bakes all static forest ground, rocky cliffs, mansion floors, corridors, tile walls,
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
  private gateX = 0;
  private gateY = 0;
  private gateHalfW = 0;
  private roomHash = 0;
  private navMapRef: readonly ArrayLike<number>[] | null = null;

  invalidate(): void {
    this.valid = false;
  }

  private ensureCache(input: WorldTerrainRenderInput): boolean {
    if (typeof document === 'undefined') return false;

    const originX = Config.WOODS_MIN_X;
    const originY = Config.WOODS_MIN_Y;
    const maxX = Config.WOODS_MAX_X;
    const maxY = Math.max(Config.WORLD_H, Config.WOODS_FLANK_MAX_Y + 24, input.hellGate.gateY + 4);
    const worldW = Math.max(1, maxX - originX);
    const worldH = Math.max(1, maxY - originY);
    const westUnlocked = input.matchAccountLevel >= 6;
    const eastUnlocked = input.matchAccountLevel >= 10;
    const hellUnlocked = input.matchAccountLevel >= 10;
    const roomHash = computeRoomLayoutHash(input.rooms);

    if (
      this.valid &&
      this.canvas !== null &&
      this.ctx !== null &&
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

    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
    }
    if (!this.canvas || !this.ctx) {
      this.valid = false;
      return false;
    }

    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }

    const offCtx = this.ctx;
    offCtx.setTransform(1, 0, 0, 1, 0, 0);
    offCtx.clearRect(0, 0, pixelW, pixelH);
    offCtx.save();
    offCtx.scale(cacheScale, cacheScale);
    offCtx.translate(-originX, -originY);

    const fullFrustum: CameraFrustum = {
      minX: originX - 32,
      maxX: originX + worldW + 32,
      minY: originY - 32,
      maxY: originY + worldH + 32,
    };
    drawStaticWorldTerrainDirect(offCtx, fullFrustum, input);
    offCtx.restore();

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
    if (this.ensureCache(input) && this.canvas) {
      if (isRectInFrustum(this.originX, this.originY, this.worldW, this.worldH, f)) {
        ctx.drawImage(this.canvas, this.originX, this.originY, this.worldW, this.worldH);
      }
      return;
    }

    // Headless/non-DOM fallback
    drawStaticWorldTerrainDirect(ctx, f, input);
  }
}
