import { getRoomBlackMarketPos } from './blackMarket';
import { Config } from './config';
import type { ContractModifiers } from './cursedContracts';
import type { MonsterDamageOpts } from './combatSystem';
import type { GridNav } from './nav';
import type { RaidZombieMeta } from './woodsSystem';
import { isPointInMansion } from './worldGeometry';
import { accountStorageService } from '../services/accountStorage';
import type { MonsterRaceEngine } from '../monster/monsterRaceEngine';
import type { MonsterSkillEngine } from '../monster/monsterSkillEngine';
import type {
  AudioPort,
  EventFeedTone,
  FloorStyle,
  GamePhase,
  MatchStats,
  Monster,
  NightEventState,
  Projectile,
  Room,
  Survivor,
  TurretEvolutionKind,
  UnclaimedRoomProp,
  WoodlandZombie,
} from './types';

// ============================================================================
// Room Setup, Income & Room-Defense Simulation Subsystem
// ============================================================================

export const TURRET_LOCK_DURATION = 0.32; // Visible lock-on telegraph before firing
export const TURRET_DOOR_PORCH_DEPTH = 96; // Exterior doorway porch covering full door-attack reach (strictly before corridor centerline)
export const TURRET_DOOR_PORCH_HALF_W = 94; // Lateral door-frame envelope covering angled corner door attackers
export const TURRET_HALLWAY_HALF_MARGIN = 4; // Strict corridor centerline guard preventing cross-hallway sniping
export const TURRET_DOOR_BOX_REACH = 80; // Max door-AABB distance for exterior door defenders (exceeds 74px monster & 54px zombie attack reach)

export const COMMAND_AURA_BASE_BONUS = 0.15;

export const TURRET_EVO_UNLOCK_ACCOUNT_LV = Config.TURRET_EVOLUTIONS.unlockAccountLv;
export const TURRET_SHOCK_SLOW_PCT = 0.25;
export const TURRET_SHOCK_SLOW_DUR = 2.0;
export const TURRET_SHOCK_STUN_INTERVAL = 5.0;
export const TURRET_SHOCK_STUN_DUR = 0.5;
export const TURRET_SHOCK_TRACER_COL = '#a855f7';
export const TURRET_EXECUTIONER_TRACER_COL = '#f43f5e';

const pendingTurretEvolutionBySlot = new Map<number, TurretEvolutionKind>();

export function isTurretEvolutionUnlocked(accountLevel?: number): boolean {
  const lv = accountLevel ?? accountStorageService.getProfile().level;
  return Math.max(1, Math.round(lv || 1)) >= TURRET_EVO_UNLOCK_ACCOUNT_LV;
}

export function queueTurretEvolutionForSlot(slotIdx: number, evo: TurretEvolutionKind): void {
  pendingTurretEvolutionBySlot.set(slotIdx, evo);
}

export function peekPendingTurretEvolutionForSlot(
  slotIdx: number,
): TurretEvolutionKind | undefined {
  return pendingTurretEvolutionBySlot.get(slotIdx);
}

export function consumePendingTurretEvolutionForSlot(
  slotIdx: number,
): TurretEvolutionKind | undefined {
  const evo = pendingTurretEvolutionBySlot.get(slotIdx);
  if (evo !== undefined) {
    pendingTurretEvolutionBySlot.delete(slotIdx);
  }
  return evo;
}

export function clearPendingTurretEvolutions(): void {
  pendingTurretEvolutionBySlot.clear();
}

export interface RoomDefenseContext {
  readonly audio: AudioPort;
  readonly nav: GridNav;
  readonly phase: GamePhase;
  readonly rooms: Room[];
  readonly survivors: Survivor[];
  readonly monster: Monster | null;
  readonly zombies: WoodlandZombie[];
  readonly unclaimedProps: UnclaimedRoomProp[];
  readonly projectiles: Projectile[];
  readonly nightEvent: NightEventState | null;
  readonly raidZombies: Map<number, RaidZombieMeta>;
  readonly stats: MatchStats & {
    cratesLooted: number;
    bloodBaitsUsed: number;
    doorsBreached: number;
    survivalSec: number;
    bountyActive: boolean;
  };
  readonly doorGrateProjectiles: WeakSet<Projectile>;
  readonly decoyShadowProjectiles: WeakSet<Projectile>;
  readonly alliedDemonProjectiles: WeakMap<Projectile, number>;
  readonly monsterSkillEngine: MonsterSkillEngine;
  readonly monsterRaceEngine: MonsterRaceEngine;
  readonly matchElapsedSec: number;
  readonly bedOverdriveT: number;
  prevDoorBraceWindow: boolean;
  forceHudSync: boolean;
  readonly onEventFeed: ((text: string, tone: EventFeedTone) => void) | null;
  getPlayerSurvivor(): Survivor | null;
  getPlayerContractModifiers(): ContractModifiers;
  getPlayerBedMasteryMult?(): number;
  getPlayerPrinterOverclockMult?(): number;
  hasPlayerContract(contractId: string): boolean;
  moveUnclaimedPropToRoom(prop: UnclaimedRoomProp, rm: Room): void;
  isDoorBraceWindowActive(rm: Room): boolean;
  inRoom(x: number, y: number, r: Room): boolean;
  distanceToDoorBox(rm: Room, x: number, y: number): number;
  spawnParticles(x: number, y: number, col: string, n: number, spd: number): void;
  spawnFloat(x: number, y: number, txt: string, col: string): void;
  applyDamageToMonster(amount: number, fromPlayer: boolean, opts?: MonsterDamageOpts): number;
  applyDamageToZombie(
    z: WoodlandZombie,
    amount: number,
    shooterId?: string,
    kbX?: number,
    kbY?: number,
    damageSource?: 'turret' | 'gun' | 'other',
  ): number;
}

/**
 * Pure spatial adjacency helper for each room's 2-column × 4-row floor slot grid:
 *   0 | 1
 *   2 | 3
 *   4 | 5
 *   6 | 7
 * Returns orthogonally adjacent (up/down/left/right) slot indices.
 */
export function getOrthogonalSlotIndices(slotIdx: number): number[] {
  if (slotIdx < 0 || slotIdx >= 8) return [];
  const col = slotIdx % 2;
  const row = Math.floor(slotIdx / 2);
  const neighbors: number[] = [];
  if (col > 0) neighbors.push(slotIdx - 1);
  if (col < 1) neighbors.push(slotIdx + 1);
  if (row > 0) neighbors.push(slotIdx - 2);
  if (row < 3) neighbors.push(slotIdx + 2);
  return neighbors;
}

/**
 * Computes total Overclock boost fraction (e.g. 0.35 for +35%) granted to a slot
 * by all orthogonally adjacent Overclock Nodes. Overclock Nodes do not boost themselves.
 */
export function getSlotOverclockBonus(room: Room, slotIdx: number, includeEmpty = false): number {
  const sl = room.slots[slotIdx];
  if (!sl || sl.locked) return 0;
  if (!includeEmpty && (!sl.building || sl.building.kind === 'overclock')) return 0;
  let bonus = 0;
  for (const nIdx of getOrthogonalSlotIndices(slotIdx)) {
    const nb = room.slots[nIdx]?.building;
    if (nb && nb.kind === 'overclock') {
      bonus += Config.OVERCLOCK_NODES[nb.lv]?.boost ?? Config.OVERCLOCK_NODES[0].boost;
    }
  }
  return bonus;
}

export function createRooms(): Room[] {
  clearPendingTurretEvolutions();
  const T = Config.TILE;
  // 6 equal 5x8 Survivor Rooms (North 0/1, Mid 2/3, South 4/5) flanking the central vertical corridor
  // with the Grand West-East Forest Corridor at rows 19..21 between Mid & South tiers.
  const defs: Array<{
    id: number;
    side: 'left' | 'right';
    floor: FloorStyle;
    c1: number;
    r1: number;
    c2: number;
    r2: number;
    doorCol: number;
    doorRows: [number, number];
    attackTile: { c: number; r: number };
    bedTile: { c: number; r: number };
    slotTiles: Array<[number, number]>;
  }> = [
    {
      id: 0,
      side: 'left',
      floor: 'wood',
      c1: 1,
      r1: 1,
      c2: 5,
      r2: 8,
      doorCol: 6,
      doorRows: [4, 5],
      attackTile: { c: 7, r: 4.5 },
      bedTile: { c: 2, r: 2.0 },
      slotTiles: [
        [2, 3.55],
        [4, 3.55],
        [2, 4.95],
        [4, 4.95],
        [2, 6.35],
        [4, 6.35],
        [2, 7.75],
        [4, 7.75],
      ],
    },
    {
      id: 1,
      side: 'right',
      floor: 'checker',
      c1: 12,
      r1: 1,
      c2: 16,
      r2: 8,
      doorCol: 11,
      doorRows: [4, 5],
      attackTile: { c: 10, r: 4.5 },
      bedTile: { c: 15, r: 2.0 },
      slotTiles: [
        [13, 3.55],
        [15, 3.55],
        [13, 4.95],
        [15, 4.95],
        [13, 6.35],
        [15, 6.35],
        [13, 7.75],
        [15, 7.75],
      ],
    },
    {
      id: 2,
      side: 'left',
      floor: 'slate',
      c1: 1,
      r1: 10,
      c2: 5,
      r2: 17,
      doorCol: 6,
      doorRows: [13, 14],
      attackTile: { c: 7, r: 13.5 },
      bedTile: { c: 2, r: 11.0 },
      slotTiles: [
        [2, 12.55],
        [4, 12.55],
        [2, 13.95],
        [4, 13.95],
        [2, 15.35],
        [4, 15.35],
        [2, 16.75],
        [4, 16.75],
      ],
    },
    {
      id: 3,
      side: 'right',
      floor: 'velvet',
      c1: 12,
      r1: 10,
      c2: 16,
      r2: 17,
      doorCol: 11,
      doorRows: [13, 14],
      attackTile: { c: 10, r: 13.5 },
      bedTile: { c: 15, r: 11.0 },
      slotTiles: [
        [13, 12.55],
        [15, 12.55],
        [13, 13.95],
        [15, 13.95],
        [13, 15.35],
        [15, 15.35],
        [13, 16.75],
        [15, 16.75],
      ],
    },
    {
      id: 4,
      side: 'left',
      floor: 'terra',
      c1: 1,
      r1: 23,
      c2: 5,
      r2: 30,
      doorCol: 6,
      doorRows: [26, 27],
      attackTile: { c: 7, r: 26.5 },
      bedTile: { c: 2, r: 28.9 },
      slotTiles: [
        [2, 23.25],
        [4, 23.25],
        [2, 24.65],
        [4, 24.65],
        [2, 26.05],
        [4, 26.05],
        [2, 27.45],
        [4, 27.45],
      ],
    },
    {
      id: 5,
      side: 'right',
      floor: 'rug',
      c1: 12,
      r1: 23,
      c2: 16,
      r2: 30,
      doorCol: 11,
      doorRows: [26, 27],
      attackTile: { c: 10, r: 26.5 },
      bedTile: { c: 15, r: 28.9 },
      slotTiles: [
        [13, 23.25],
        [15, 23.25],
        [13, 24.65],
        [15, 24.65],
        [13, 26.05],
        [15, 26.05],
        [13, 27.45],
        [15, 27.45],
      ],
    },
  ];

  return defs.map((d) => ({
    ...d,
    x: d.c1 * T,
    y: d.r1 * T,
    w: (d.c2 - d.c1 + 1) * T,
    h: (d.r2 - d.r1 + 1) * T,
    bed: { x: (d.bedTile.c + 0.5) * T, y: (d.bedTile.r + 0.5) * T },
    door: {
      x: (d.doorCol + 0.5) * T,
      y: (d.doorRows[0] + 1) * T,
      outX: (d.attackTile.c + 0.5) * T,
      outY: (d.attackTile.r + 0.5) * T,
    },
    ownerId: null,
    bedLv: 0,
    doorLv: 0,
    doorHp: Config.DOORS[0].hp,
    doorMaxHp: Config.DOORS[0].hp,
    doorBroken: false,
    doorFlash: 0,
    doorRecoil: 0,
    doorOpenAmt: 0,
    repairCd: 0,
    repairActiveT: 0,
    repairHealRemaining: 0,
    repairSparkT: 0,
    blackMarketRepaired: false,
    blackMarketPos: getRoomBlackMarketPos(d.id),
    powerCutT: 0,
    doorStressPulse: 0,
    doorZoneAlert: 0,
    doorSuppressedT: 0,
    doorBraceWarnT: 0,
    doorBraceArmed: false,
    doorBraceFlash: 0,
    tempClosedT: 0,
    unclaimedHideout: false,
    isRuined: false,
    sosActiveT: 0,
    sosLastAttackedT: 0,
    sosPlayerShotMonsterT: 0,
    sosRescueCdT: 0,
    slots: d.slotTiles.map(([c, r], idx) => ({
      x: (c + 0.5) * T,
      y: (r + 0.5) * T,
      building: null,
      locked: idx >= 6,
      unlockCost: idx >= 6 ? Config.SLOT_UNLOCK_EMERALD_COST : 0,
      unlockFlash: 0,
    })),
  }));
}

export function claimRoomForSurvivor(ctx: RoomDefenseContext, s: Survivor, rm: Room): void {
  rm.ownerId = s.id;
  rm.unclaimedHideout = false;
  rm.tempClosedT = 0;
  rm.isRuined = false;
  rm.doorOpenAmt = 0;
  const baseCfgHp = Config.DOORS[rm.doorLv].hp;
  rm.doorMaxHp = s.isPlayer
    ? Math.max(1, Math.round(baseCfgHp * ctx.getPlayerContractModifiers().doorHpMult))
    : baseCfgHp;
  rm.doorHp = rm.doorMaxHp;
  s.roomId = rm.id;

  // Relocate any unbroken abandoned crate / faulty generator to a remaining empty room
  for (let i = 0; i < ctx.unclaimedProps.length; i++) {
    const pr = ctx.unclaimedProps[i];
    if (!pr.broken && pr.roomId === rm.id) {
      const spare = ctx.rooms.find((cand) => cand.ownerId === null && !cand.isRuined);
      if (spare) {
        spare.unclaimedHideout = true;
        spare.doorMaxHp = 115;
        spare.doorHp = Math.min(spare.doorHp || 115, 115);
        ctx.moveUnclaimedPropToRoom(pr, spare);
      } else {
        pr.broken = true;
      }
    }
  }
}

export function getCommandAuraBonus(ctx: RoomDefenseContext, owner: Survivor): number {
  if (owner.isPlayer && ctx.hasPlayerContract('shadow_twin')) {
    return owner.isSleeping ? COMMAND_AURA_BASE_BONUS * 2 : COMMAND_AURA_BASE_BONUS;
  }
  return owner.isSleeping ? COMMAND_AURA_BASE_BONUS : 0;
}

export function getEffectiveBedIncome(
  ctx: RoomDefenseContext,
  s: Survivor,
  bedLv: number,
): number {
  const bedCfg = Config.BEDS[bedLv] ?? Config.BEDS[0];
  const bedActive = s.isSleeping || (s.isPlayer && ctx.hasPlayerContract('shadow_twin'));
  if (!bedActive) return 0;
  const bedMult = s.isPlayer ? (ctx.getPlayerBedMasteryMult?.() ?? 1) : 1;

  if (s.isPlayer && ctx.hasPlayerContract('shrine_addict')) {
    // Shrine Addict: Bed Overdrive = 3x income; without Overdrive base Bed income is $0/s
    return ctx.bedOverdriveT > 0 ? bedCfg.inc * 3 * bedMult : 0;
  }
  if (s.isPlayer && ctx.bedOverdriveT > 0) {
    return bedCfg.overdriveInc * bedMult;
  }
  return bedCfg.inc * bedMult;
}

export function getIncomeRate(ctx: RoomDefenseContext, s: Survivor): number {
  if (s.roomId === null) return 0;
  const r = ctx.rooms[s.roomId];
  let tot = getEffectiveBedIncome(ctx, s, r.bedLv);
  if (r.powerCutT <= 0) {
    const printerMult = s.isPlayer ? (ctx.getPlayerPrinterOverclockMult?.() ?? 1) : 1;
    for (let i = 0; i < r.slots.length; i++) {
      const sl = r.slots[i];
      if (sl.building && sl.building.kind === 'printer') {
        const boost = 1 + getSlotOverclockBonus(r, i);
        tot += Config.PRINTERS[sl.building.lv].inc * boost * printerMult;
      }
    }
  }
  if (s.isPlayer) {
    tot *= ctx.getPlayerContractModifiers().incomeMult;
    if (ctx.hasPlayerContract('grave_robber') && ctx.matchElapsedSec < 60) {
      tot *= 0.5;
    }
  }
  if (ctx.nightEvent?.id === 'blood_moon' && ctx.nightEvent.timer > 0) {
    tot *= 2;
  }
  tot *= ctx.monsterRaceEngine.getRoomIncomeMultiplier(s.roomId);
  return Math.round(tot * 10) / 10;
}

export function hasClearDoorWallLineOfSight(
  ctx: RoomDefenseContext,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist <= 6) return true;
  const steps = Math.max(4, Math.ceil(dist / 16));
  const T = Config.TILE;
  for (let s = 1; s <= steps; s++) {
    const frac = s / steps;
    const sx = x1 + (x2 - x1) * frac;
    const sy = y1 + (y2 - y1) * frac;
    if (!isPointInMansion(sx, sy)) return false;
    const c = Math.floor(sx / T);
    const r = Math.floor(sy / T);
    if (
      r < 0 ||
      r >= Config.ROWS ||
      c < 0 ||
      c >= Config.COLS ||
      ctx.nav.map[r][c] === 1
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Authoritative Own-Doorway & Room-Interior engagement volume shared by turrets, frost coils,
 * door-grate gunfire, and Canvas doorway danger-zone rendering.
 * Guarantees defenses freely engage targets inside their own room, inside their own doorway
 * threshold, or directly outside/attacking THAT room's closed or open door—never through solid
 * walls into adjacent rooms and never across the hallway at a different room's door.
 */
export function isPointInRoomKillZone(
  ctx: RoomDefenseContext,
  r: Room,
  tx: number,
  ty: number,
): boolean {
  if (ctx.inRoom(tx, ty, r)) {
    return true;
  }
  if (!isPointInMansion(tx, ty)) return false;

  for (let ri = 0; ri < ctx.rooms.length; ri++) {
    const other = ctx.rooms[ri];
    if (other.id !== r.id && ctx.inRoom(tx, ty, other)) {
      return false;
    }
  }

  const outwardNormal = r.side === 'left' ? 1 : -1;
  const outDepth = (tx - r.door.x) * outwardNormal;
  if (outDepth < -28 || outDepth > TURRET_DOOR_PORCH_DEPTH) {
    return false;
  }

  if (r.side === 'left') {
    if (tx > Config.CENTER_X - TURRET_HALLWAY_HALF_MARGIN) return false;
  } else {
    if (tx < Config.CENTER_X + TURRET_HALLWAY_HALF_MARGIN) return false;
  }

  if (Math.abs(ty - r.door.y) > TURRET_DOOR_PORCH_HALF_W) {
    return false;
  }

  // Reject if target is physically closer to a neighboring room's doorway
  const ownDoorDistSq = (tx - r.door.outX) * (tx - r.door.outX) + (ty - r.door.outY) * (ty - r.door.outY);
  for (let ri = 0; ri < ctx.rooms.length; ri++) {
    const other = ctx.rooms[ri];
    if (other.id === r.id) continue;
    const otherDistSq =
      (tx - other.door.outX) * (tx - other.door.outX) +
      (ty - other.door.outY) * (ty - other.door.outY);
    if (otherDistSq + 100 < ownDoorDistSq) {
      return false;
    }
  }

  return hasClearDoorWallLineOfSight(ctx, r.door.outX, r.door.outY, tx, ty);
}

export function canRoomDefenseTarget(
  ctx: RoomDefenseContext,
  r: Room,
  tx: number,
  ty: number,
  _baseCfgRng: number,
): boolean {
  if (!isPointInRoomKillZone(ctx, r, tx, ty)) return false;
  if (ctx.inRoom(tx, ty, r)) return true;

  return ctx.distanceToDoorBox(r, tx, ty) <= TURRET_DOOR_BOX_REACH;
}

export function isTurretProjectileTargetAllowed(
  ctx: RoomDefenseContext,
  srcRm: Room,
  tx: number,
  ty: number,
): boolean {
  if (ctx.inRoom(tx, ty, srcRm)) return true;
  if (!isPointInMansion(tx, ty)) return false;

  for (let ri = 0; ri < ctx.rooms.length; ri++) {
    const other = ctx.rooms[ri];
    if (other.id !== srcRm.id && ctx.inRoom(tx, ty, other)) {
      return false;
    }
  }

  if (srcRm.side === 'left' && tx > Config.CENTER_X) return false;
  if (srcRm.side === 'right' && tx < Config.CENTER_X) return false;

  const outNorm = srcRm.side === 'left' ? 1 : -1;
  const depth = (tx - srcRm.door.x) * outNorm;
  if (depth < -32 || depth > TURRET_DOOR_PORCH_DEPTH + 16) return false;
  if (Math.abs(ty - srcRm.door.y) > TURRET_DOOR_PORCH_HALF_W + 16) return false;

  return hasClearDoorWallLineOfSight(ctx, srcRm.door.outX, srcRm.door.outY, tx, ty);
}

export function findNearestRoomDefenseZombie(
  ctx: RoomDefenseContext,
  r: Room,
  sx: number,
  sy: number,
  baseCfgRng: number,
): WoodlandZombie | null {
  let best: WoodlandZombie | null = null;
  let bestD = Infinity;
  for (let i = 0; i < ctx.zombies.length; i++) {
    const z = ctx.zombies[i];
    if (!z.alive || z.hp <= 0) continue;
    const raidMeta = ctx.raidZombies.get(z.id);
    const attackingOwnDoor = Boolean(
      raidMeta &&
        raidMeta.targetRoomId === r.id &&
        raidMeta.attackingDoor &&
        isPointInRoomKillZone(ctx, r, z.x, z.y),
    );
    if (!attackingOwnDoor && !canRoomDefenseTarget(ctx, r, z.x, z.y, baseCfgRng)) continue;
    const d = Math.hypot(z.x - sx, z.y - sy);
    if (d < bestD) {
      bestD = d;
      best = z;
    }
  }
  return best;
}

export function updateRooms(ctx: RoomDefenseContext, dt: number): void {
  const m = ctx.monster;
  const pSurv = ctx.getPlayerSurvivor();
  const bloodMoonActive = Boolean(ctx.nightEvent?.id === 'blood_moon' && ctx.nightEvent.timer > 0);
  const doorRustActive = Boolean(ctx.nightEvent?.id === 'door_rust' && ctx.nightEvent.timer > 0);

  const braceWindowNow = Boolean(
    pSurv &&
      pSurv.roomId !== null &&
      ctx.rooms[pSurv.roomId] &&
      ctx.isDoorBraceWindowActive(ctx.rooms[pSurv.roomId]),
  );
  if (braceWindowNow !== ctx.prevDoorBraceWindow) {
    ctx.prevDoorBraceWindow = braceWindowNow;
    ctx.forceHudSync = true;
  }

  for (let ri = 0; ri < ctx.rooms.length; ri++) {
    const rm = ctx.rooms[ri];
    if (rm.doorFlash > 0) rm.doorFlash = Math.max(0, rm.doorFlash - dt * 5);
    if (rm.doorRecoil > 0) rm.doorRecoil = Math.max(0, rm.doorRecoil - dt * 5.2);
    if ((rm.doorStressPulse ?? 0) > 0) {
      rm.doorStressPulse = Math.max(0, (rm.doorStressPulse ?? 0) - dt * 2.2);
    }
    if ((rm.doorSuppressedT ?? 0) > 0) {
      rm.doorSuppressedT = Math.max(0, (rm.doorSuppressedT ?? 0) - dt);
    }
    if ((rm.doorBraceWarnT ?? 0) > 0) {
      rm.doorBraceWarnT = Math.max(0, (rm.doorBraceWarnT ?? 0) - dt);
    }
    if ((rm.doorBraceFlash ?? 0) > 0) {
      rm.doorBraceFlash = Math.max(0, (rm.doorBraceFlash ?? 0) - dt * 3.8);
    }
    if ((rm.tempClosedT ?? 0) > 0) {
      rm.tempClosedT = Math.max(0, (rm.tempClosedT ?? 0) - dt);
    }
    if ((rm.sosActiveT ?? 0) > 0) {
      rm.sosActiveT = Math.max(0, (rm.sosActiveT ?? 0) - dt);
    }
    if ((rm.sosLastAttackedT ?? 0) > 0) {
      rm.sosLastAttackedT = Math.max(0, (rm.sosLastAttackedT ?? 0) - dt);
    }
    if ((rm.sosPlayerShotMonsterT ?? 0) > 0) {
      rm.sosPlayerShotMonsterT = Math.max(0, (rm.sosPlayerShotMonsterT ?? 0) - dt);
    }
    if ((rm.sosRescueCdT ?? 0) > 0) {
      rm.sosRescueCdT = Math.max(0, (rm.sosRescueCdT ?? 0) - dt);
    }
    if (rm.repairCd > 0) rm.repairCd = Math.max(0, rm.repairCd - dt);
    if (rm.powerCutT > 0) rm.powerCutT = Math.max(0, rm.powerCutT - dt);

    // Active 1.2s Emergency Door Repair channel (+30% max HP + green sparks)
    if (rm.repairActiveT > 0) {
      if (rm.doorBroken) {
        rm.repairActiveT = 0;
        rm.repairHealRemaining = 0;
      } else {
        const repairSlowMult = ctx.monsterSkillEngine.getDoorRepairSpeedMultiplier(
          m,
          rm.door.x,
          rm.door.y,
        );
        const stepDt = Math.min(dt, rm.repairActiveT);
        const baseHealAmt =
          rm.repairActiveT <= stepDt
            ? rm.repairHealRemaining
            : (rm.repairHealRemaining / rm.repairActiveT) * stepDt;
        const healAmt = baseHealAmt * repairSlowMult;
        rm.doorHp = Math.min(rm.doorMaxHp, rm.doorHp + healAmt);
        rm.repairHealRemaining = Math.max(0, rm.repairHealRemaining - baseHealAmt);
        rm.repairActiveT = Math.max(0, rm.repairActiveT - dt);
        rm.repairSparkT -= dt;
        if (rm.repairSparkT <= 0) {
          rm.repairSparkT = 0.12;
          ctx.spawnParticles(rm.door.x, rm.door.y, '#4ade80', 3, 68);
        }
      }
    }

    const latchedClosed = rm.ownerId === null && (rm.tempClosedT ?? 0) > 0;
    let nearOwner = false;
    if (!latchedClosed) {
      for (let si = 0; si < ctx.survivors.length; si++) {
        const s = ctx.survivors[si];
        if (
          s.alive &&
          (rm.ownerId === null || rm.ownerId === s.id) &&
          (Math.hypot(s.x - rm.door.x, s.y - rm.door.y) < 46 ||
            (rm.ownerId === null && rm.unclaimedHideout && ctx.inRoom(s.x, s.y, rm)))
        ) {
          nearOwner = true;
          break;
        }
      }
    }
    const targetOpen = latchedClosed ? 0 : nearOwner ? 1 : 0;
    rm.doorOpenAmt += (targetOpen - rm.doorOpenAmt) * Math.min(1, dt * 12);

    let owner: Survivor | null = null;
    if (rm.ownerId !== null) {
      for (let si = 0; si < ctx.survivors.length; si++) {
        const sv = ctx.survivors[si];
        if (sv.id === rm.ownerId && sv.alive) {
          owner = sv;
          break;
        }
      }
    }

    // AI Bot SOS Rescue Bounty: Player shot the attacking Monster and drove it off their door
    if (
      owner &&
      !owner.isPlayer &&
      !rm.doorBroken &&
      !rm.isRuined &&
      (rm.sosPlayerShotMonsterT ?? 0) > 0 &&
      (rm.sosRescueCdT ?? 0) <= 0 &&
      pSurv &&
      pSurv.alive
    ) {
      const doorDist =
        m && m.hp > 0 ? ctx.distanceToDoorBox(rm, m.x, m.y) : 999;
      const monsterDrivenOff =
        !m ||
        m.hp <= 0 ||
        doorDist >= 180 ||
        Boolean(m.woundedEscapeActive) ||
        (m.atkTargetType === 'door' && m.atkTargetId !== rm.id && doorDist >= 125);
      if (monsterDrivenOff) {
        const bounty = 65;
        pSurv.cash += bounty;
        pSurv.carriedLoot += bounty;
        ctx.stats.cash += bounty;
        rm.sosPlayerShotMonsterT = 0;
        rm.sosActiveT = 0;
        rm.sosRescueCdT = 14.0;
        ctx.audio.play('cash', 1.0);
        ctx.spawnParticles(rm.door.x, rm.door.y, '#4ade80', 10, 95);
        ctx.spawnFloat(rm.door.x, rm.door.y - 30, 'SAVED!', '#4ade80');
        ctx.spawnFloat(pSurv.x, pSurv.y - 34, `RESCUE BOUNTY +$${bounty}!`, '#38bdf8');
        ctx.onEventFeed?.(`Drove Monster off ${owner.name}'s door — RESCUE BOUNTY +$${bounty}!`, 'info');
        ctx.forceHudSync = true;
      }
    }
    if (!owner) {
      rm.doorZoneAlert = Math.max(0, (rm.doorZoneAlert ?? 0) - dt * 4);
      continue;
    }

    const powerCutActive = rm.powerCutT > 0;

    // Smooth doorway danger-zone floor telegraph intensity (only when room has armed defenses)
    let hasArmedDefense = false;
    if (!powerCutActive && ctx.phase !== 'PREP') {
      for (let si = 0; si < rm.slots.length; si++) {
        const sb = rm.slots[si].building;
        if (sb && (sb.kind === 'turret' || sb.kind === 'frost') && sb.stun <= 0) {
          hasArmedDefense = true;
          break;
        }
      }
    }
    let targetZoneAlert = 0;
    if (hasArmedDefense && m && m.hp > 0 && ctx.phase === 'NIGHT') {
      if (isPointInRoomKillZone(ctx, rm, m.x, m.y)) {
        targetZoneAlert = 1.0;
      } else if (Math.hypot(m.x - rm.door.outX, m.y - rm.door.outY) <= 165) {
        targetZoneAlert = 0.42;
      }
    }
    const curAlert = rm.doorZoneAlert ?? 0;
    rm.doorZoneAlert = curAlert + (targetZoneAlert - curAlert) * Math.min(1, dt * (targetZoneAlert > curAlert ? 7.5 : 4.2));

    for (let slotIdx = 0; slotIdx < rm.slots.length; slotIdx++) {
      const sl = rm.slots[slotIdx];
      if ((sl.unlockFlash ?? 0) > 0) {
        sl.unlockFlash = Math.max(0, (sl.unlockFlash ?? 0) - dt * 2.2);
      }
      const b = sl.building;
      if (!b) continue;
      if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 8);
      if (b.buildAnim > 0) b.buildAnim = Math.max(0, b.buildAnim - dt * 3.8);
      if (b.pulseAnim > 0) b.pulseAnim = Math.max(0, b.pulseAnim - dt * 4.5);
      if (b.muzzleT > 0) b.muzzleT = Math.max(0, b.muzzleT - dt);
      if (b.beamT > 0) b.beamT = Math.max(0, b.beamT - dt);

      const boostMult = 1 + getSlotOverclockBonus(rm, slotIdx);

      if (b.kind === 'printer') {
        if (powerCutActive) continue;
        b.printT += dt;
        if (b.printT >= 1.15) {
          b.printT = 0;
          b.pulseAnim = 1.0;
          ctx.spawnParticles(sl.x, sl.y - 12, boostMult > 1 ? '#fde047' : '#4ade80', 3, 38);
          if (owner.isPlayer) {
            const bloodMoonMult = bloodMoonActive ? 2 : 1;
            const graveRobberMult =
              ctx.hasPlayerContract('grave_robber') && ctx.matchElapsedSec < 60 ? 0.5 : 1;
            const incVal =
              Math.round(
                Config.PRINTERS[b.lv].inc *
                  boostMult *
                  (ctx.getPlayerPrinterOverclockMult?.() ?? 1) *
                  ctx.getPlayerContractModifiers().incomeMult *
                  graveRobberMult *
                  bloodMoonMult *
                  10,
              ) / 10;
            ctx.spawnFloat(
              sl.x + (Math.random() - 0.5) * 10,
              sl.y - 20,
              `+$${incVal}`,
              boostMult > 1 ? '#fde047' : '#4ade80',
            );
          }
        }
      } else if (b.kind === 'overclock') {
        // Pure synergy pylon: subtle ambient pulse when boosting at least one orthogonal neighbor
        b.printT += dt;
        if (b.printT >= 1.6) {
          b.printT = 0;
          const neighbors = getOrthogonalSlotIndices(slotIdx);
          let hasTarget = false;
          for (let ni = 0; ni < neighbors.length; ni++) {
            const nb = rm.slots[neighbors[ni]]?.building;
            if (nb && nb.kind !== 'overclock') {
              hasTarget = true;
              break;
            }
          }
          if (hasTarget) {
            b.pulseAnim = 1.0;
            ctx.spawnParticles(sl.x, sl.y - 10, '#facc15', 2, 28);
          }
        }
      } else if (b.kind === 'drone') {
        // Repair Drone: passively sends glowing cyan beam to heal intact damaged door (50% during Door Rust)
        if (!rm.doorBroken && rm.doorHp < rm.doorMaxHp) {
          const cfg = Config.REPAIR_DRONES[b.lv];
          const rustMult = doorRustActive ? 0.5 : 1;
          const cursedAuraMult = ctx.monsterSkillEngine.getDoorRepairSpeedMultiplier(
            m,
            rm.door.x,
            rm.door.y,
          );
          const siegeSuppressedMult = (rm.doorSuppressedT ?? 0) > 0 ? 0.45 : 1;
          const hps = cfg.hps * boostMult * rustMult * cursedAuraMult * siegeSuppressedMult;
          rm.doorHp = Math.min(rm.doorMaxHp, rm.doorHp + hps * dt);
          b.beamT = 0.22;
          b.beamTx = rm.door.x;
          b.beamTy = rm.door.y;
          b.printT += dt;
          if (b.printT >= 0.45) {
            b.printT = 0;
            b.pulseAnim = 0.7;
            ctx.spawnParticles(rm.door.x, rm.door.y, '#22d3ee', 2, 48);
          }
        }
      } else if (b.kind === 'frost') {
        if (b.stun > 0) {
          b.stun = Math.max(0, b.stun - dt);
          continue;
        }
        if (b.cd > 0) b.cd -= dt;
        if (ctx.phase !== 'PREP' && b.cd <= 0) {
          const cfg = Config.FROST_COILS[b.lv];
          const effectiveSlow = Math.min(
            Config.FROST_MAX_SLOW,
            cfg.slow * (1 + (boostMult - 1) * 0.4),
          );
          const monsterInRange =
            m && m.hp > 0 && canRoomDefenseTarget(ctx, rm, m.x, m.y, cfg.rng);
          if (monsterInRange && m) {
            b.cd = cfg.cd / boostMult;
            b.pulseAnim = 1.0;
            b.beamT = 0.32;
            b.beamTx = m.x;
            b.beamTy = m.y - 16;

            m.slowPct = Math.max(m.slowPct, effectiveSlow);
            m.slowT = Math.max(m.slowT, cfg.dur);

            const pulseDmg = cfg.dps * cfg.cd * boostMult;
            ctx.applyDamageToMonster(pulseDmg, owner.isPlayer, {
              particleCol: '#7dd3fc',
              fromTurretOrGun: true,
            });
            ctx.spawnParticles(m.x, m.y - 14, '#bae6fd', 4, 65);
            if (owner.isPlayer) ctx.audio.play('laser', 0.65);
          } else {
            const nearZ = findNearestRoomDefenseZombie(ctx, rm, sl.x, sl.y, cfg.rng);
            if (nearZ) {
              b.cd = cfg.cd / boostMult;
              b.pulseAnim = 1.0;
              b.beamT = 0.32;
              b.beamTx = nearZ.x;
              b.beamTy = nearZ.y - 10;
              const pulseDmg = cfg.dps * cfg.cd * boostMult;
              const slowAmt = nearZ.archetype === 'brute' ? effectiveSlow * 0.72 : effectiveSlow;
              nearZ.slowPct = Math.max(nearZ.slowPct ?? 0, slowAmt);
              nearZ.slowT = Math.max(nearZ.slowT ?? 0, cfg.dur);
              ctx.applyDamageToZombie(nearZ, pulseDmg, owner.id, 0, 0, 'turret');
              ctx.spawnParticles(nearZ.x, nearZ.y - 10, '#bae6fd', 4, 65);
              if (owner.isPlayer) ctx.audio.play('laser', 0.65);
            }
          }
        }
      } else {
        // Auto Turret (strict own-room & doorway porch kill-zone + 0.32s lock-on telegraph)
        if (b.lv >= 4 && !b.turretEvo) {
          if (owner.isPlayer) {
            const pendingEvo = consumePendingTurretEvolutionForSlot(slotIdx);
            if (pendingEvo) {
              b.turretEvo = pendingEvo;
              b.shockStunCd = 0;
              const evoCol =
                pendingEvo === 'shock' ? TURRET_SHOCK_TRACER_COL : TURRET_EXECUTIONER_TRACER_COL;
              const evoLabel = pendingEvo === 'shock' ? 'SHOCK TURRET!' : 'EXECUTIONER!';
              ctx.spawnParticles(sl.x, sl.y - 8, evoCol, 14, 96);
              ctx.spawnFloat(sl.x, sl.y - 24, evoLabel, evoCol);
            } else if (isTurretEvolutionUnlocked()) {
              b.turretEvo = 'executioner';
            }
          } else if (isTurretEvolutionUnlocked()) {
            b.turretEvo = 'executioner';
          }
        }
        const activeTurretEvo = b.lv >= 4 ? b.turretEvo : undefined;
        if (b.stun > 0) {
          b.stun = Math.max(0, b.stun - dt);
          b.lockActive = false;
          b.lockT = Math.max(0, (b.lockT ?? 0) - dt * 2.5);
          b.lockChirpDone = false;
          continue;
        }
        if (b.cd > 0) b.cd -= dt;
        if (powerCutActive || ctx.phase === 'PREP') {
          b.lockActive = false;
          b.lockT = Math.max(0, (b.lockT ?? 0) - dt * 2.5);
          b.lockChirpDone = false;
          continue;
        }
        if (activeTurretEvo === 'shock' && (b.shockStunCd ?? 0) > 0) {
          b.shockStunCd = Math.max(0, (b.shockStunCd ?? 0) - dt);
        }
        const cfg = Config.TURRETS[b.lv] ?? Config.TURRETS[Config.TURRETS.length - 1];
        const roomDefenseSearchRng = Math.max(cfg.rng, 340);
        const rawDecoy = ctx.monsterRaceEngine.findDecoyShadowInRange(
          sl.x,
          sl.y,
          roomDefenseSearchRng,
        );
        const nearDecoy =
          rawDecoy && canRoomDefenseTarget(ctx, rm, rawDecoy.x, rawDecoy.y, cfg.rng)
            ? rawDecoy
            : null;
        const rawDemon = nearDecoy
          ? null
          : ctx.monsterSkillEngine.findNearestAlliedDemon(sl.x, sl.y, roomDefenseSearchRng);
        const nearAlliedDemon =
          rawDemon && canRoomDefenseTarget(ctx, rm, rawDemon.x, rawDemon.y, cfg.rng)
            ? rawDemon
            : null;
        const monsterAttackingOwnDoor = Boolean(
          m &&
            !rm.doorBroken &&
            m.atkTargetType === 'door' &&
            m.atkTargetId === rm.id &&
            m.atkPhase &&
            m.atkPhase !== 'idle',
        );
        const monsterCanBeTargeted =
          m &&
          m.hp > 0 &&
          !ctx.monsterRaceEngine.isMonsterInvisible() &&
          (canRoomDefenseTarget(ctx, rm, m.x, m.y, cfg.rng) ||
            (monsterAttackingOwnDoor && isPointInRoomKillZone(ctx, rm, m.x, m.y)));
        const monsterDist =
          monsterCanBeTargeted && m ? Math.hypot(m.x - sl.x, m.y - sl.y) : Infinity;
        const monsterInRange = Boolean(monsterCanBeTargeted);
        const nearZombie = findNearestRoomDefenseZombie(ctx, rm, sl.x, sl.y, cfg.rng);
        const targetIsDecoy = nearDecoy !== null;
        const targetIsAlliedDemon = !targetIsDecoy && nearAlliedDemon !== null;
        const targetIsZombie =
          !targetIsDecoy &&
          !targetIsAlliedDemon &&
          nearZombie !== null &&
          (!monsterInRange ||
            Math.hypot(nearZombie.x - sl.x, nearZombie.y - sl.y) < monsterDist);

        if (targetIsDecoy || targetIsAlliedDemon || monsterInRange || targetIsZombie) {
          const tx =
            targetIsDecoy && nearDecoy
              ? nearDecoy.x
              : targetIsAlliedDemon && nearAlliedDemon
                ? nearAlliedDemon.x
                : targetIsZombie && nearZombie
                  ? nearZombie.x
                  : m!.x;
          const ty =
            targetIsDecoy && nearDecoy
              ? nearDecoy.y - 6
              : targetIsAlliedDemon && nearAlliedDemon
                ? nearAlliedDemon.y - 6
                : targetIsZombie && nearZombie
                  ? nearZombie.y - 8
                  : m!.y - 14;
          const targetAng = Math.atan2(ty - sl.y, tx - sl.x);
          let diff = targetAng - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.angle += diff * Math.min(1, dt * 11.5);

          b.lockActive = true;
          b.lockMaxT = TURRET_LOCK_DURATION;
          b.lockTx = tx;
          b.lockTy = ty;
          b.lockT = Math.min(TURRET_LOCK_DURATION, (b.lockT ?? 0) + dt);

          if (!b.lockChirpDone && b.lockT >= 0.04) {
            b.lockChirpDone = true;
            if (monsterInRange && (m?.isPlayer || owner.isPlayer)) {
              ctx.audio.play('turretLock', 0.45);
            }
          }

          if (b.lockT >= TURRET_LOCK_DURATION && b.cd <= 0) {
            const targetIsBoss =
              !targetIsDecoy && !targetIsAlliedDemon && !targetIsZombie && monsterInRange && Boolean(m);
            const targetIsBrute =
              targetIsZombie && Boolean(nearZombie && nearZombie.archetype === 'brute');
            const bossBelowHalfHp = Boolean(
              targetIsBoss &&
                m &&
                m.hp / Math.max(1, m.maxHp) <
                  Config.TURRET_EVOLUTIONS.executioner.lowHpThresholdPct,
            );

            let effectiveDps: number = cfg.dps;
            let effectiveCd: number = cfg.cd;
            let tracerCol = cfg.laser ? '#38bdf8' : '#facc15';
            let stunDur: number | undefined;

            if (activeTurretEvo === 'shock') {
              effectiveDps = Config.TURRET_EVOLUTIONS.shock.dps;
              effectiveCd = Config.TURRET_EVOLUTIONS.shock.cd;
              tracerCol = TURRET_SHOCK_TRACER_COL;
              if (targetIsBoss && m && (m.dodgeIframeT ?? 0) <= 0 && m.phantomStepT <= 0) {
                m.slowPct = Math.max(m.slowPct, TURRET_SHOCK_SLOW_PCT);
                m.slowT = Math.max(m.slowT, TURRET_SHOCK_SLOW_DUR);
              } else if (targetIsZombie && nearZombie) {
                nearZombie.slowPct = Math.max(nearZombie.slowPct ?? 0, TURRET_SHOCK_SLOW_PCT);
                nearZombie.slowT = Math.max(nearZombie.slowT ?? 0, TURRET_SHOCK_SLOW_DUR);
              }
              if ((targetIsBoss || targetIsBrute) && (b.shockStunCd ?? 0) <= 0) {
                b.shockStunCd = TURRET_SHOCK_STUN_INTERVAL;
                stunDur = TURRET_SHOCK_STUN_DUR;
                if (targetIsBoss && m) {
                  ctx.spawnParticles(m.x, m.y - 14, TURRET_SHOCK_TRACER_COL, 6, 85);
                  ctx.spawnFloat(m.x, m.y - 32, '⚡ SHOCK 0.5s', '#d8b4fe');
                } else if (targetIsBrute && nearZombie) {
                  ctx.spawnParticles(nearZombie.x, nearZombie.y - 10, TURRET_SHOCK_TRACER_COL, 5, 75);
                  ctx.spawnFloat(nearZombie.x, nearZombie.y - 24, '⚡ STUN', '#d8b4fe');
                }
              }
            } else if (activeTurretEvo === 'executioner') {
              effectiveDps = bossBelowHalfHp
                ? Config.TURRET_EVOLUTIONS.executioner.lowHpDps
                : Config.TURRET_EVOLUTIONS.executioner.dps;
              effectiveCd = Config.TURRET_EVOLUTIONS.executioner.cd;
              tracerCol = bossBelowHalfHp ? '#ff1744' : TURRET_EXECUTIONER_TRACER_COL;
            }

            const bloodMoonFireMult = bloodMoonActive ? 1.2 : 1;
            const commandAuraMult = 1 + getCommandAuraBonus(ctx, owner);
            const hasMercenaryGuns = owner.isPlayer && ctx.hasPlayerContract('mercenary_guns');
            const contractFireRateMult = hasMercenaryGuns ? 1.35 : 1;
            const contractTurretDmgMult = hasMercenaryGuns ? 1.65 : 1;
            const shotCd =
              effectiveCd /
              (boostMult * bloodMoonFireMult * contractFireRateMult * commandAuraMult);
            b.cd = shotCd;
            b.recoil = 1;
            b.muzzleT = 0.11;
            const mx = sl.x + Math.cos(b.angle) * 16;
            const my = sl.y - 10 + Math.sin(b.angle) * 16;
            const turretDmgMult =
              (owner.isPlayer ? ctx.getPlayerContractModifiers().damageMult : 1) *
              contractTurretDmgMult *
              commandAuraMult;
            const proj: Projectile = {
              x: mx,
              y: my,
              px: mx,
              py: my,
              tx,
              ty,
              speed: cfg.laser ? 780 : 560,
              dmg: effectiveDps * effectiveCd * turretDmgMult,
              col: tracerCol,
              isPlayer: owner.isPlayer,
              laser: cfg.laser,
              knockback: 0,
              source: 'turret',
              targetZombieId: targetIsZombie && nearZombie ? nearZombie.id : undefined,
              shooterId: targetIsZombie ? owner.id : undefined,
              sourceRoomId: rm.id,
              sourceSlotIdx: slotIdx,
              stunDur,
              turretEvo: activeTurretEvo,
            };
            // Room turret bolts fire out of their own doorway lane and must never be absorbed by their own closed door.
            ctx.doorGrateProjectiles.add(proj);
            if (targetIsDecoy) {
              ctx.decoyShadowProjectiles.add(proj);
            } else if (targetIsAlliedDemon && nearAlliedDemon) {
              ctx.alliedDemonProjectiles.set(proj, nearAlliedDemon.id);
            }
            ctx.projectiles.push(proj);
            ctx.spawnParticles(
              mx,
              my,
              activeTurretEvo ? tracerCol : cfg.laser ? '#7dd3fc' : '#fde047',
              3,
              70,
            );
            if (owner.isPlayer || (monsterInRange && m?.isPlayer)) {
              ctx.audio.play(cfg.laser ? 'laser' : 'turret', owner.isPlayer ? 0.9 : 0.55);
            }
          }
        } else {
          b.lockActive = false;
          b.lockT = Math.max(0, (b.lockT ?? 0) - dt * 1.9);
          if (b.lockT <= 0.02) b.lockChirpDone = false;
        }
      }
    }
  }
}
