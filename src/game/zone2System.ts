import { BM_BEAR_TRAP_VULN_MULT, isPointInFlareLight } from './blackMarket';
import { getActiveWeaponId } from './combatSystem';
import { Config } from './config';
import type { BlackMarketGearId } from './metaProgression';
import type {
  ActiveBearTrap,
  ActiveBloodGrenade,
  ActiveFlareZone,
  AudioPort,
  EventFeedTone,
  MireAcidPool,
  Projectile,
  Survivor,
  Zone2Monster,
  Zone2MonsterKind,
} from './types';
import {
  type ForestWing,
  MINI_BOSS_MIN_ACCOUNT_LEVEL,
  ZONE2_INNER_DEPTH,
  ZONE2_MIN_ACCOUNT_LEVEL,
  clampToZone2Bounds,
  getForestDepth,
  isPointInZone2,
  pickRandomZone2SpawnPoint,
} from './worldGeometry';

export interface Zone2MonsterSpec {
  readonly kind: Zone2MonsterKind;
  readonly name: string;
  readonly maxHp: number;
  readonly radius: number;
  readonly speed: number;
  readonly aggroRange: number;
  readonly rewardEmeraldsMin: number;
  readonly rewardEmeraldsMax: number;
  readonly rewardCash: number;
  readonly dropsBloodKey: boolean;
  readonly isMiniBoss: boolean;
}

export const ZONE2_RANDOM_MONSTER_KINDS: readonly Exclude<Zone2MonsterKind, 'east_miniboss'>[] = [
  'hollow_lancer',
  'lantern_wraith',
  'iron_butcher',
  'mire_spitter',
];

export const ZONE2_WINGS: readonly ForestWing[] = ['north', 'west', 'east'];

export const ZONE2_MONSTER_SPECS: Readonly<Record<Zone2MonsterKind, Zone2MonsterSpec>> = {
  hollow_lancer: {
    kind: 'hollow_lancer',
    name: 'Hollow Lancer',
    maxHp: 680,
    radius: 18,
    speed: 78,
    aggroRange: 300,
    rewardEmeraldsMin: 3,
    rewardEmeraldsMax: 4,
    rewardCash: 160,
    dropsBloodKey: false,
    isMiniBoss: false,
  },
  lantern_wraith: {
    kind: 'lantern_wraith',
    name: 'Lantern Wraith',
    maxHp: 520,
    radius: 16,
    speed: 86,
    aggroRange: 310,
    rewardEmeraldsMin: 4,
    rewardEmeraldsMax: 5,
    rewardCash: 180,
    dropsBloodKey: false,
    isMiniBoss: false,
  },
  iron_butcher: {
    kind: 'iron_butcher',
    name: 'Iron Butcher',
    maxHp: 820,
    radius: 20,
    speed: 66,
    aggroRange: 295,
    rewardEmeraldsMin: 4,
    rewardEmeraldsMax: 5,
    rewardCash: 210,
    dropsBloodKey: false,
    isMiniBoss: false,
  },
  mire_spitter: {
    kind: 'mire_spitter',
    name: 'Mire Spitter',
    maxHp: 620,
    radius: 17,
    speed: 70,
    aggroRange: 315,
    rewardEmeraldsMin: 3,
    rewardEmeraldsMax: 4,
    rewardCash: 175,
    dropsBloodKey: false,
    isMiniBoss: false,
  },
  east_miniboss: {
    kind: 'east_miniboss',
    name: 'Abyssal Warden',
    maxHp: 2000,
    radius: 26,
    speed: 74,
    aggroRange: 330,
    rewardEmeraldsMin: 3,
    rewardEmeraldsMax: 4,
    rewardCash: 320,
    dropsBloodKey: true,
    isMiniBoss: true,
  },
};

// Tuning constants for Zone 2 monster signature mechanics
export const HOLLOW_LANCER_TELEGRAPH_SEC = 0.95;
export const HOLLOW_LANCER_CHARGE_SEC = 0.56;
export const HOLLOW_LANCER_CHARGE_SPEED = 560;
export const HOLLOW_LANCER_STUN_SEC = 2.0;
export const HOLLOW_LANCER_DAMAGE = 36;

export const LANTERN_WRAITH_VISION_SHRINK_SEC = 3.0;
export const LANTERN_WRAITH_TELEGRAPH_SEC = 0.9;
export const LANTERN_WRAITH_STRIKE_SEC = 0.42;
export const LANTERN_WRAITH_DAMAGE = 30;

export const IRON_BUTCHER_TELEGRAPH_SEC = 1.0;
export const IRON_BUTCHER_HOOK_SEC = 0.48;
export const IRON_BUTCHER_HOOK_RANGE = 250;
export const IRON_BUTCHER_SLAM_DAMAGE = 40;
export const IRON_BUTCHER_VULN_SEC = 2.5;

export const MIRE_SPITTER_TELEGRAPH_SEC = 1.2;
export const MIRE_SPITTER_WINDUP_DMG_MULT = 1.5;
export const MIRE_SPITTER_POOL_COUNT = 3;
export const MIRE_SPITTER_POOL_DURATION = 7.5;
export const MIRE_SPITTER_POOL_RADIUS = 46;
export const MIRE_SPITTER_POOL_SLOW_PCT = 0.42;
export const MIRE_SPITTER_POOL_DPS = 6;

export const EAST_MINIBOSS_TELEGRAPH_SEC = 1.25;
export const EAST_MINIBOSS_SLAM_RADIUS = 96;
export const EAST_MINIBOSS_SLAM_DAMAGE = 55;

export interface Zone2SystemContext {
  readonly audio: AudioPort;
  readonly matchAccountLevel: number;
  readonly survivors: Survivor[];
  readonly zone2Monsters: Zone2Monster[];
  readonly mireAcidPools: MireAcidPool[];
  readonly projectiles: Projectile[];
  readonly crateTargetedProjectiles: WeakSet<Projectile>;
  readonly pvpTargetedProjectiles: WeakSet<Projectile>;
  readonly activeBloodGrenades: ActiveBloodGrenade[];
  readonly activeBearTraps: ActiveBearTrap[];
  readonly activeFlares: ActiveFlareZone[];
  readonly playerAutoFire: boolean;
  readonly manualFireHeld: boolean;
  readonly activeEquippedWeapon: BlackMarketGearId | null;
  hasAbyssalPoacherContract: () => boolean;
  nextEntityId: () => number;
  getPlayerDamageMultiplier: () => number;
  applyDamageToSurvivor: (s: Survivor, dmg: number) => void;
  triggerPerfectDodge: (actor: Survivor) => void;
  awardBloodKey: (count: number) => void;
  addPlayerDamageStat: (dmg: number) => void;
  addPlayerCashStat: (cash: number) => void;
  addKillStat: () => void;
  spawnParticles: (x: number, y: number, col: string, count?: number, speed?: number) => void;
  spawnFloat: (x: number, y: number, txt: string, col: string) => void;
  spawnShockwave: (x: number, y: number, maxR: number, col: string) => void;
  spawnSlashArc: (
    x: number,
    y: number,
    ang: number,
    col?: string,
    radius?: number,
    spread?: number,
    kind?: 'claw' | 'sword' | 'thrust' | 'club' | 'perfect',
  ) => void;
  emitNoiseRipple: (x: number, y: number, loudness: number, col?: string, sourceId?: string) => void;
  triggerShake: (amount: number, dirX?: number, dirY?: number) => void;
  onBanner?: (text: string, tone: 'prep' | 'night' | 'day' | '') => void;
  onEventFeed?: (text: string, tone: EventFeedTone) => void;
}

function isSurvivorDodging(s: Survivor): boolean {
  return (s.dodgeT ?? 0) > 0 || (s.dodgeIframeT ?? 0) > 0;
}

function isPointStrictlyInsideZone2(x: number, y: number, innerMargin = 4): boolean {
  return isPointInZone2(x, y) && getForestDepth(x, y) >= ZONE2_INNER_DEPTH + innerMargin;
}

export function createZone2Monster(
  id: number,
  kind: Zone2MonsterKind,
  wing: ForestWing,
  x: number,
  y: number,
): Zone2Monster {
  const spec = ZONE2_MONSTER_SPECS[kind];
  const clamped = clampToZone2Bounds({ x, y }, wing, Math.max(30, spec.radius + 10));
  return {
    id,
    kind,
    name: spec.name,
    wing,
    isMiniBoss: spec.isMiniBoss,
    x: clamped.x,
    y: clamped.y,
    homeX: clamped.x,
    homeY: clamped.y,
    radius: spec.radius,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    speed: spec.speed,
    alive: true,
    facing: 1,
    walkPhase: 0,
    state: 'PATROL',
    stateT: 0,
    stateMaxT: 0,
    cooldownT: 0.6,
    hitT: 0,
    stunT: 0,
    damageTakenMult: 1,
    bearTrapRootT: 0,
    bearTrapVulnT: 0,
    burnT: 0,
    burnDps: 0,
    burnFromPlayer: false,
    burnTickAcc: 0,
    targetSurvivorId: null,
    patrolX: clamped.x,
    patrolY: clamped.y,
    telegraphAngle: 0,
    telegraphX: clamped.x,
    telegraphY: clamped.y,
    telegraphLen: 0,
    chargeVx: 0,
    chargeVy: 0,
    chargeHitDone: false,
    hookActive: false,
    hookX: clamped.x,
    hookY: clamped.y,
    hookHitDone: false,
    lanternActive: kind === 'lantern_wraith',
    rewardEmeraldsMin: spec.rewardEmeraldsMin,
    rewardEmeraldsMax: spec.rewardEmeraldsMax,
    rewardCash: spec.rewardCash,
    dropsBloodKey: spec.dropsBloodKey,
  };
}

/**
 * Spawns a 100% randomized Zone 2 Deep Forest encounter at match start (Account Lv.15+):
 * - 2–3 random Zone 2 monsters across random N/W/E sectors (+1 extra with Abyssal Poacher contract).
 * - At Account Lv.30, also spawns 1 East Forest Mini-Boss (2,000 HP, drops 3–4E + 1 Blood Key).
 */
export function spawnZone2Encounter(
  ctx: Zone2SystemContext,
  rng: () => number = Math.random,
): Zone2Monster[] {
  ctx.zone2Monsters.length = 0;
  ctx.mireAcidPools.length = 0;

  if (ctx.matchAccountLevel < ZONE2_MIN_ACCOUNT_LEVEL) {
    return ctx.zone2Monsters;
  }

  const baseCount = rng() < 0.5 ? 2 : 3;
  const extraPoacher = ctx.hasAbyssalPoacherContract() ? 1 : 0;
  const totalRegular = baseCount + extraPoacher;

  for (let i = 0; i < totalRegular; i++) {
    const kind =
      ZONE2_RANDOM_MONSTER_KINDS[Math.floor(rng() * ZONE2_RANDOM_MONSTER_KINDS.length) % ZONE2_RANDOM_MONSTER_KINDS.length];
    const wing = ZONE2_WINGS[Math.floor(rng() * ZONE2_WINGS.length) % ZONE2_WINGS.length];
    let pt = pickRandomZone2SpawnPoint(wing, rng, 46);
    // Keep spawns nicely spaced across open Zone 2 fields
    for (let attempt = 0; attempt < 8; attempt++) {
      let tooClose = false;
      for (let j = 0; j < ctx.zone2Monsters.length; j++) {
        const existing = ctx.zone2Monsters[j];
        if (Math.hypot(existing.x - pt.x, existing.y - pt.y) < 145) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) break;
      pt = pickRandomZone2SpawnPoint(wing, rng, 46);
    }
    const m = createZone2Monster(ctx.nextEntityId(), kind, wing, pt.x, pt.y);
    const firstPatrol = pickRandomZone2SpawnPoint(wing, rng, 52);
    m.patrolX = firstPatrol.x;
    m.patrolY = firstPatrol.y;
    ctx.zone2Monsters.push(m);
  }

  if (ctx.matchAccountLevel >= MINI_BOSS_MIN_ACCOUNT_LEVEL) {
    const bossPt = pickRandomZone2SpawnPoint('east', rng, 56);
    const miniBoss = createZone2Monster(ctx.nextEntityId(), 'east_miniboss', 'east', bossPt.x, bossPt.y);
    const bossPatrol = pickRandomZone2SpawnPoint('east', rng, 60);
    miniBoss.patrolX = bossPatrol.x;
    miniBoss.patrolY = bossPatrol.y;
    ctx.zone2Monsters.push(miniBoss);
  }

  return ctx.zone2Monsters;
}

function findNearestZone2Survivor(
  ctx: Zone2SystemContext,
  m: Zone2Monster,
  maxRange: number,
): Survivor | null {
  let best: Survivor | null = null;
  let bestD = maxRange;
  for (let i = 0; i < ctx.survivors.length; i++) {
    const s = ctx.survivors[i];
    if (!s.alive || s.isSleeping) continue;
    // STRICT BORDER RULE: Zone 2 monsters only aggro survivors inside Zone 2
    if (!isPointInZone2(s.x, s.y)) continue;
    const d = Math.hypot(s.x - m.x, s.y - m.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function getSurvivorById(ctx: Zone2SystemContext, id: string | null): Survivor | null {
  if (!id) return null;
  for (let i = 0; i < ctx.survivors.length; i++) {
    const s = ctx.survivors[i];
    if (s.id === id && s.alive) return s;
  }
  return null;
}

function forceTurnBackToZone2(m: Zone2Monster): void {
  const clamped = clampToZone2Bounds({ x: m.x, y: m.y }, m.wing, Math.max(30, m.radius + 10));
  m.x = clamped.x;
  m.y = clamped.y;
  m.state = 'RETURNING';
  m.stateT = 0;
  m.stateMaxT = 0;
  m.targetSurvivorId = null;
  m.damageTakenMult = 1;
  m.chargeVx = 0;
  m.chargeVy = 0;
  m.hookActive = false;
  m.telegraphLen = 0;
}

function moveMonsterWithinZone2(m: Zone2Monster, dx: number, dy: number): boolean {
  const nx = m.x + dx;
  const ny = m.y + dy;
  if (!isPointStrictlyInsideZone2(nx, ny, 4)) {
    forceTurnBackToZone2(m);
    return false;
  }
  const clamped = clampToZone2Bounds({ x: nx, y: ny }, m.wing, Math.max(28, m.radius + 8));
  // If clamping pushed it backward across the Zone 1 border, turn back immediately
  if (Math.hypot(clamped.x - nx, clamped.y - ny) > 3 && getForestDepth(nx, ny) < ZONE2_INNER_DEPTH + 10) {
    forceTurnBackToZone2(m);
    return false;
  }
  m.x = clamped.x;
  m.y = clamped.y;
  if (Math.abs(dx) > 0.1) m.facing = dx >= 0 ? 1 : -1;
  m.walkPhase += Math.hypot(dx, dy) * 0.085;
  return true;
}

function startTelegraph(ctx: Zone2SystemContext, m: Zone2Monster, target: Survivor): void {
  const ang = Math.atan2(target.y - m.y, target.x - m.x);
  m.targetSurvivorId = target.id;
  m.telegraphAngle = ang;
  m.facing = Math.cos(ang) >= 0 ? 1 : -1;
  m.state = 'TELEGRAPH';
  m.chargeHitDone = false;
  m.hookHitDone = false;
  m.hookActive = false;
  m.damageTakenMult = 1;

  if (m.kind === 'hollow_lancer') {
    m.stateT = HOLLOW_LANCER_TELEGRAPH_SEC;
    m.stateMaxT = HOLLOW_LANCER_TELEGRAPH_SEC;
    m.telegraphLen = 280;
    m.telegraphX = m.x + Math.cos(ang) * m.telegraphLen;
    m.telegraphY = m.y + Math.sin(ang) * m.telegraphLen;
    ctx.audio.play('swordWindup', 0.85);
    ctx.spawnParticles(m.x, m.y, '#ef4444', 6, 65);
    return;
  }

  if (m.kind === 'lantern_wraith') {
    m.stateT = LANTERN_WRAITH_TELEGRAPH_SEC;
    m.stateMaxT = LANTERN_WRAITH_TELEGRAPH_SEC;
    m.lanternActive = true;
    const behindPt = clampToZone2Bounds(
      {
        x: target.x - Math.cos(target.aimAngle) * 42,
        y: target.y - Math.sin(target.aimAngle) * 42,
      },
      m.wing,
      30,
    );
    m.telegraphX = behindPt.x;
    m.telegraphY = behindPt.y;
    m.telegraphLen = 46;

    // Lure lantern shrinks player vision for 3s unless countered by Flare light
    if (isPointInFlareLight(target.x, target.y, ctx.activeFlares)) {
      target.lanternVisionShrinkT = 0;
      ctx.spawnFloat(target.x, target.y - 24, 'FLARE COUNTER!', '#fde047');
    } else {
      target.lanternVisionShrinkT = Math.max(
        target.lanternVisionShrinkT ?? 0,
        LANTERN_WRAITH_VISION_SHRINK_SEC,
      );
      if (target.isPlayer) {
        ctx.spawnFloat(target.x, target.y - 24, 'LANTERN LURE -3s VISION', '#c084fc');
      }
    }
    ctx.audio.play('shrineIgnite', 0.75);
    ctx.emitNoiseRipple(m.x, m.y, 240, '#a855f7');
    ctx.spawnParticles(m.x, m.y, '#c084fc', 8, 70);
    return;
  }

  if (m.kind === 'iron_butcher') {
    m.stateT = IRON_BUTCHER_TELEGRAPH_SEC;
    m.stateMaxT = IRON_BUTCHER_TELEGRAPH_SEC;
    m.telegraphLen = IRON_BUTCHER_HOOK_RANGE;
    m.telegraphX = m.x + Math.cos(ang) * IRON_BUTCHER_HOOK_RANGE;
    m.telegraphY = m.y + Math.sin(ang) * IRON_BUTCHER_HOOK_RANGE;
    // Audible dragging-chain telegraph
    ctx.audio.play('doorGroan', 0.9);
    ctx.emitNoiseRipple(m.x, m.y, 270, '#f97316');
    ctx.spawnFloat(m.x, m.y - 28, 'CHAIN DRAG!', '#fb923c');
    return;
  }

  if (m.kind === 'mire_spitter') {
    m.stateT = MIRE_SPITTER_TELEGRAPH_SEC;
    m.stateMaxT = MIRE_SPITTER_TELEGRAPH_SEC;
    // Glowing sacs open during spit wind-up -> takes 1.5x damage
    m.damageTakenMult = MIRE_SPITTER_WINDUP_DMG_MULT;
    m.telegraphX = target.x;
    m.telegraphY = target.y;
    m.telegraphLen = MIRE_SPITTER_POOL_RADIUS;
    ctx.audio.play('clubWindup', 0.7);
    ctx.spawnParticles(m.x, m.y, '#84cc16', 8, 60);
    ctx.spawnFloat(m.x, m.y - 26, 'SACS OPEN 1.5x!', '#a3e635');
    return;
  }

  // east_miniboss
  m.stateT = EAST_MINIBOSS_TELEGRAPH_SEC;
  m.stateMaxT = EAST_MINIBOSS_TELEGRAPH_SEC;
  const slamTarget = clampToZone2Bounds(
    {
      x: m.x + Math.cos(ang) * Math.min(72, Math.hypot(target.x - m.x, target.y - m.y)),
      y: m.y + Math.sin(ang) * Math.min(72, Math.hypot(target.x - m.x, target.y - m.y)),
    },
    m.wing,
    36,
  );
  m.telegraphX = slamTarget.x;
  m.telegraphY = slamTarget.y;
  m.telegraphLen = EAST_MINIBOSS_SLAM_RADIUS;
  ctx.audio.play('clubWindup', 0.95);
  ctx.emitNoiseRipple(m.x, m.y, 300, '#ef4444');
  ctx.spawnFloat(m.x, m.y - 34, 'HEAVY SLAM!', '#f87171');
}

function enterAttackPhase(ctx: Zone2SystemContext, m: Zone2Monster): void {
  m.state = 'ATTACK';
  m.damageTakenMult = 1;

  if (m.kind === 'hollow_lancer') {
    m.stateT = HOLLOW_LANCER_CHARGE_SEC;
    m.stateMaxT = HOLLOW_LANCER_CHARGE_SEC;
    m.chargeVx = Math.cos(m.telegraphAngle) * HOLLOW_LANCER_CHARGE_SPEED;
    m.chargeVy = Math.sin(m.telegraphAngle) * HOLLOW_LANCER_CHARGE_SPEED;
    m.chargeHitDone = false;
    ctx.audio.play('swordSlash', 0.95);
    ctx.spawnSlashArc(m.x, m.y, m.telegraphAngle, '#ef4444', 56, 0.55, 'thrust');
    return;
  }

  if (m.kind === 'lantern_wraith') {
    const target = getSurvivorById(ctx, m.targetSurvivorId);
    let teleportPt = clampToZone2Bounds({ x: m.telegraphX, y: m.telegraphY }, m.wing, 30);
    if (target && isPointInZone2(target.x, target.y)) {
      teleportPt = clampToZone2Bounds(
        {
          x: target.x - Math.cos(target.aimAngle) * 38,
          y: target.y - Math.sin(target.aimAngle) * 38,
        },
        m.wing,
        30,
      );
    }
    ctx.spawnParticles(m.x, m.y, '#a855f7', 10, 95);
    m.x = teleportPt.x;
    m.y = teleportPt.y;
    ctx.spawnParticles(m.x, m.y, '#c084fc', 12, 105);
    if (target) {
      m.telegraphAngle = Math.atan2(target.y - m.y, target.x - m.x);
      m.facing = Math.cos(m.telegraphAngle) >= 0 ? 1 : -1;
    }
    m.stateT = LANTERN_WRAITH_STRIKE_SEC;
    m.stateMaxT = LANTERN_WRAITH_STRIKE_SEC;
    m.chargeHitDone = false;
    ctx.audio.play('clawWindup', 0.85);
    return;
  }

  if (m.kind === 'iron_butcher') {
    m.stateT = IRON_BUTCHER_HOOK_SEC;
    m.stateMaxT = IRON_BUTCHER_HOOK_SEC;
    m.hookActive = true;
    m.hookX = m.x;
    m.hookY = m.y;
    m.hookHitDone = false;
    ctx.audio.play('swordSlash', 0.85);
    return;
  }

  if (m.kind === 'mire_spitter') {
    m.stateT = 0.35;
    m.stateMaxT = 0.35;
    const baseAng = m.telegraphAngle;
    const offsets = [0, -0.48, 0.48];
    const baseDist = Math.min(185, Math.max(70, Math.hypot(m.telegraphX - m.x, m.telegraphY - m.y)));
    for (let i = 0; i < MIRE_SPITTER_POOL_COUNT; i++) {
      const ang = baseAng + offsets[i];
      const dist = i === 0 ? baseDist : baseDist * 0.92;
      const poolPt = clampToZone2Bounds(
        {
          x: m.x + Math.cos(ang) * dist,
          y: m.y + Math.sin(ang) * dist,
        },
        m.wing,
        36,
      );
      ctx.mireAcidPools.push({
        id: ctx.nextEntityId(),
        x: poolPt.x,
        y: poolPt.y,
        radius: MIRE_SPITTER_POOL_RADIUS,
        timer: MIRE_SPITTER_POOL_DURATION,
        maxTimer: MIRE_SPITTER_POOL_DURATION,
        slowPct: MIRE_SPITTER_POOL_SLOW_PCT,
        dps: MIRE_SPITTER_POOL_DPS,
      });
      ctx.spawnParticles(poolPt.x, poolPt.y, '#84cc16', 7, 75);
      ctx.spawnShockwave(poolPt.x, poolPt.y, MIRE_SPITTER_POOL_RADIUS, '#a3e635');
    }
    ctx.audio.play('spoilDrop', 0.8);
    return;
  }

  // east_miniboss heavy slam
  m.stateT = 0.35;
  m.stateMaxT = 0.35;
  m.chargeHitDone = false;
  ctx.audio.play('clubBonk', 1.0);
  ctx.triggerShake(11, 0, 1);
  ctx.spawnShockwave(m.telegraphX, m.telegraphY, EAST_MINIBOSS_SLAM_RADIUS, '#ef4444');
  ctx.spawnParticles(m.telegraphX, m.telegraphY, '#f87171', 18, 160);
  for (let i = 0; i < ctx.survivors.length; i++) {
    const s = ctx.survivors[i];
    if (!s.alive) continue;
    const d = Math.hypot(s.x - m.telegraphX, s.y - m.telegraphY);
    if (d <= EAST_MINIBOSS_SLAM_RADIUS + s.radius) {
      if (isSurvivorDodging(s)) {
        ctx.triggerPerfectDodge(s);
      } else {
        ctx.applyDamageToSurvivor(s, EAST_MINIBOSS_SLAM_DAMAGE);
        ctx.spawnFloat(s.x, s.y - 22, `-${EAST_MINIBOSS_SLAM_DAMAGE}`, '#ef4444');
      }
    }
  }
}

function enterVulnerable(ctx: Zone2SystemContext, m: Zone2Monster, dur: number, label: string): void {
  m.state = 'VULNERABLE';
  m.stateT = dur;
  m.stateMaxT = dur;
  m.stunT = Math.max(m.stunT, dur);
  m.chargeVx = 0;
  m.chargeVy = 0;
  m.hookActive = false;
  m.telegraphLen = 0;
  m.damageTakenMult = 1;
  ctx.spawnParticles(m.x, m.y, '#fde047', 10, 95);
  ctx.spawnFloat(m.x, m.y - 26, label, '#fde047');
}

export function applyDamageToZone2Monster(
  ctx: Zone2SystemContext,
  m: Zone2Monster,
  rawAmount: number,
  shooterId?: string,
  kbX = 0,
  kbY = 0,
): number {
  if (!m.alive || rawAmount <= 0) return 0;

  let mult = m.damageTakenMult > 0 ? m.damageTakenMult : 1;
  if (m.bearTrapVulnT > 0) {
    mult *= BM_BEAR_TRAP_VULN_MULT;
  }

  const dmg = Math.max(1, Math.round(rawAmount * mult));
  m.hp = Math.max(0, m.hp - dmg);
  m.hitT = 0.14;

  const shooter = shooterId ? getSurvivorById(ctx, shooterId) : null;
  if (shooter?.isPlayer) {
    ctx.addPlayerDamageStat(dmg);
  }

  if (kbX !== 0 || kbY !== 0) {
    const scale = m.isMiniBoss ? 0.2 : 0.65;
    const clamped = clampToZone2Bounds(
      { x: m.x + kbX * scale, y: m.y + kbY * scale },
      m.wing,
      Math.max(28, m.radius + 8),
    );
    m.x = clamped.x;
    m.y = clamped.y;
  }

  const floatCol = mult > 1.05 ? '#fde047' : '#f87171';
  ctx.spawnFloat(m.x + (Math.random() - 0.5) * 14, m.y - m.radius - 8, `-${dmg}`, floatCol);
  ctx.spawnParticles(m.x, m.y, mult > 1.05 ? '#a3e635' : '#ef4444', 4, 70);

  if (m.hp <= 0) {
    m.alive = false;
    m.hookActive = false;
    m.lanternActive = false;
    const emeraldsSpan = Math.max(0, m.rewardEmeraldsMax - m.rewardEmeraldsMin);
    const emeraldReward = m.rewardEmeraldsMin + (emeraldsSpan > 0 ? Math.floor(Math.random() * (emeraldsSpan + 1)) : 0);
    const cashReward = m.rewardCash;

    const beneficiary =
      shooter ??
      ctx.survivors.find((s) => s.isPlayer && s.alive) ??
      ctx.survivors.find((s) => s.alive) ??
      null;

    if (beneficiary) {
      beneficiary.emeralds += emeraldReward;
      beneficiary.cash += cashReward;
      if (beneficiary.isPlayer) {
        ctx.addPlayerCashStat(cashReward);
      }
    }

    ctx.addKillStat();
    ctx.spawnParticles(m.x, m.y, '#34d399', m.isMiniBoss ? 26 : 16, 150);
    ctx.spawnShockwave(m.x, m.y, m.isMiniBoss ? 110 : 72, '#34d399');
    ctx.audio.play(m.isMiniBoss ? 'win' : 'cash', 0.9);

    if (m.dropsBloodKey) {
      ctx.awardBloodKey(1);
      ctx.spawnFloat(m.x, m.y - 28, `+${emeraldReward}E +1 BLOOD KEY!`, '#f43f5e');
      ctx.onBanner?.(`EAST MINI-BOSS SLAIN! +${emeraldReward}E & +1 BLOOD KEY`, 'day');
      ctx.onEventFeed?.(
        `${m.name} defeated in East Deep Forest! Claimed ${emeraldReward} Emeralds, $${cashReward}, and 1 Blood Key!`,
        'warn',
      );
    } else {
      ctx.spawnFloat(m.x, m.y - 24, `+${emeraldReward}E +$${cashReward}`, '#34d399');
      ctx.onEventFeed?.(
        `${m.name} slain in Zone 2! Reward: +${emeraldReward} Emeralds & +$${cashReward}.`,
        'info',
      );
    }
  }

  return dmg;
}

/**
 * Steps all Zone 2 monsters and Mire Spitter acid pools with strict Zone 2 border enforcement.
 */
export function updateZone2System(ctx: Zone2SystemContext, dt: number): void {
  // 1. Flare light immediately counters Lantern Wraith 3s vision shrink
  for (let i = 0; i < ctx.survivors.length; i++) {
    const s = ctx.survivors[i];
    if (!s.alive) continue;
    if ((s.lanternVisionShrinkT ?? 0) > 0 && isPointInFlareLight(s.x, s.y, ctx.activeFlares)) {
      s.lanternVisionShrinkT = 0;
      ctx.spawnFloat(s.x, s.y - 24, 'FLARE CLEARED VISION!', '#fde047');
    }
  }

  // 2. Update Mire Spitter slowing acid pools
  for (let i = ctx.mireAcidPools.length - 1; i >= 0; i--) {
    const pool = ctx.mireAcidPools[i];
    pool.timer -= dt;
    if (pool.timer <= 0) {
      ctx.mireAcidPools.splice(i, 1);
      continue;
    }
    for (let si = 0; si < ctx.survivors.length; si++) {
      const s = ctx.survivors[si];
      if (!s.alive || s.isSleeping) continue;
      if (Math.hypot(s.x - pool.x, s.y - pool.y) <= pool.radius + s.radius * 0.5) {
        s.mireSlowT = Math.max(s.mireSlowT ?? 0, 0.35);
        if (!isSurvivorDodging(s) && pool.dps > 0) {
          const tickDmg = pool.dps * dt;
          if (tickDmg > 0) {
            s.hp = Math.max(1, s.hp - tickDmg);
          }
        }
      }
    }
  }

  // 3. Step every Zone 2 monster
  for (let i = 0; i < ctx.zone2Monsters.length; i++) {
    const m = ctx.zone2Monsters[i];
    if (!m.alive) continue;

    if (m.hitT > 0) m.hitT = Math.max(0, m.hitT - dt);
    if (m.cooldownT > 0) m.cooldownT = Math.max(0, m.cooldownT - dt);
    if (m.bearTrapRootT > 0) m.bearTrapRootT = Math.max(0, m.bearTrapRootT - dt);
    if (m.bearTrapVulnT > 0) m.bearTrapVulnT = Math.max(0, m.bearTrapVulnT - dt);

    // Burn DoT ticks
    if (m.burnT > 0) {
      m.burnT = Math.max(0, m.burnT - dt);
      m.burnTickAcc += dt;
      if (m.burnTickAcc >= 0.5) {
        m.burnTickAcc -= 0.5;
        applyDamageToZone2Monster(ctx, m, Math.max(1, Math.round(m.burnDps * 0.5)), m.burnShooterId);
        if (!m.alive) continue;
      }
    }

    // Strict border pre-check: if somehow outside Zone 2, snap back & return immediately
    if (!isPointStrictlyInsideZone2(m.x, m.y, 2)) {
      forceTurnBackToZone2(m);
    }

    // Bear Trap root or stun lock
    if (m.bearTrapRootT > 0) {
      m.chargeVx = 0;
      m.chargeVy = 0;
      m.hookActive = false;
      continue;
    }

    if (m.state === 'VULNERABLE') {
      m.stateT = Math.max(0, m.stateT - dt);
      m.stunT = Math.max(0, m.stunT - dt);
      if (m.stateT <= 0 && m.stunT <= 0) {
        m.state = 'PATROL';
        m.cooldownT = 1.0;
      }
      continue;
    }

    if (m.stunT > 0) {
      m.stunT = Math.max(0, m.stunT - dt);
      continue;
    }

    if (m.state === 'RETURNING') {
      const dx = m.homeX - m.x;
      const dy = m.homeY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 24) {
        m.state = 'PATROL';
        m.cooldownT = 0.7;
      } else {
        const step = m.speed * 1.25 * dt;
        const nx = m.x + (dx / dist) * step;
        const ny = m.y + (dy / dist) * step;
        const clamped = clampToZone2Bounds({ x: nx, y: ny }, m.wing, Math.max(28, m.radius + 8));
        m.x = clamped.x;
        m.y = clamped.y;
        m.facing = dx >= 0 ? 1 : -1;
        m.walkPhase += step * 0.085;
      }
      continue;
    }

    if (m.state === 'RECOVER') {
      m.stateT = Math.max(0, m.stateT - dt);
      if (m.stateT <= 0) {
        m.damageTakenMult = 1;
        m.state = 'PATROL';
        m.cooldownT = m.isMiniBoss ? 1.1 : 0.85;
      }
      continue;
    }

    if (m.state === 'TELEGRAPH') {
      m.stateT -= dt;
      const target = getSurvivorById(ctx, m.targetSurvivorId);
      // If target fled into Zone 1, abort immediately and turn back
      if (!target || !isPointInZone2(target.x, target.y)) {
        forceTurnBackToZone2(m);
        continue;
      }
      if (m.kind === 'mire_spitter') {
        m.damageTakenMult = MIRE_SPITTER_WINDUP_DMG_MULT;
        m.telegraphX = target.x;
        m.telegraphY = target.y;
        m.telegraphAngle = Math.atan2(target.y - m.y, target.x - m.x);
      }
      if (m.stateT <= 0) {
        enterAttackPhase(ctx, m);
      }
      continue;
    }

    if (m.state === 'ATTACK') {
      m.stateT -= dt;
      if (m.kind === 'hollow_lancer') {
        const stepX = m.chargeVx * dt;
        const stepY = m.chargeVy * dt;
        const stayedInZone2 = moveMonsterWithinZone2(m, stepX, stepY);
        if (!stayedInZone2) {
          continue;
        }
        // Check collision / dodge window along rocket spear path
        let dodgedCharge = false;
        for (let si = 0; si < ctx.survivors.length; si++) {
          const s = ctx.survivors[si];
          if (!s.alive) continue;
          const d = Math.hypot(s.x - m.x, s.y - m.y);
          if (d <= m.radius + s.radius + 16) {
            if (isSurvivorDodging(s)) {
              ctx.triggerPerfectDodge(s);
              dodgedCharge = true;
              break;
            } else if (!m.chargeHitDone) {
              m.chargeHitDone = true;
              ctx.applyDamageToSurvivor(s, HOLLOW_LANCER_DAMAGE);
              ctx.spawnFloat(s.x, s.y - 22, `-${HOLLOW_LANCER_DAMAGE}`, '#ef4444');
              ctx.triggerShake(7, Math.cos(m.telegraphAngle), Math.sin(m.telegraphAngle));
            }
          }
        }
        if (dodgedCharge) {
          // Spear sticks in ground for a 2s stun vulnerability window
          enterVulnerable(ctx, m, HOLLOW_LANCER_STUN_SEC, 'SPEAR STUCK! 2s');
          continue;
        }
        if (m.stateT <= 0) {
          const target = getSurvivorById(ctx, m.targetSurvivorId);
          if (!m.chargeHitDone && target && Math.hypot(target.x - m.x, target.y - m.y) <= 135) {
            enterVulnerable(ctx, m, HOLLOW_LANCER_STUN_SEC, 'SPEAR STUCK! 2s');
          } else {
            m.chargeVx = 0;
            m.chargeVy = 0;
            m.telegraphLen = 0;
            m.state = 'RECOVER';
            m.stateT = 0.7;
            m.stateMaxT = 0.7;
          }
        }
        continue;
      }

      if (m.kind === 'lantern_wraith') {
        const elapsed = m.stateMaxT - m.stateT;
        if (!m.chargeHitDone && elapsed >= 0.16) {
          m.chargeHitDone = true;
          ctx.spawnSlashArc(m.x, m.y, m.telegraphAngle, '#c084fc', 54, 1.35, 'claw');
          ctx.audio.play('swordSlash', 0.85);
          for (let si = 0; si < ctx.survivors.length; si++) {
            const s = ctx.survivors[si];
            if (!s.alive) continue;
            if (Math.hypot(s.x - m.x, s.y - m.y) <= 62 + s.radius) {
              if (isSurvivorDodging(s)) {
                ctx.triggerPerfectDodge(s);
              } else {
                ctx.applyDamageToSurvivor(s, LANTERN_WRAITH_DAMAGE);
                ctx.spawnFloat(s.x, s.y - 22, `-${LANTERN_WRAITH_DAMAGE}`, '#c084fc');
              }
            }
          }
        }
        if (m.stateT <= 0) {
          m.telegraphLen = 0;
          m.state = 'RECOVER';
          m.stateT = 1.05;
          m.stateMaxT = 1.05;
        }
        continue;
      }

      if (m.kind === 'iron_butcher') {
        const progress = Math.min(1, Math.max(0, 1 - m.stateT / Math.max(0.01, m.stateMaxT)));
        const hookDist = progress * IRON_BUTCHER_HOOK_RANGE;
        m.hookX = m.x + Math.cos(m.telegraphAngle) * hookDist;
        m.hookY = m.y + Math.sin(m.telegraphAngle) * hookDist;
        let dodgedHook = false;
        for (let si = 0; si < ctx.survivors.length; si++) {
          const s = ctx.survivors[si];
          if (!s.alive) continue;
          const d = Math.hypot(s.x - m.hookX, s.y - m.hookY);
          if (d <= s.radius + 20) {
            if (isSurvivorDodging(s)) {
              ctx.triggerPerfectDodge(s);
              dodgedHook = true;
              break;
            } else if (!m.hookHitDone) {
              m.hookHitDone = true;
              m.hookActive = false;
              // Pull survivor directly into Butcher slam (kept safely inside Zone 2)
              const pullPt = clampToZone2Bounds(
                {
                  x: m.x + Math.cos(m.telegraphAngle) * (m.radius + s.radius + 8),
                  y: m.y + Math.sin(m.telegraphAngle) * (m.radius + s.radius + 8),
                },
                m.wing,
                28,
              );
              s.x = pullPt.x;
              s.y = pullPt.y;
              ctx.applyDamageToSurvivor(s, IRON_BUTCHER_SLAM_DAMAGE);
              ctx.audio.play('clubBonk', 0.95);
              ctx.spawnShockwave(m.x, m.y, 68, '#f97316');
              ctx.spawnFloat(s.x, s.y - 24, `HOOK SLAM -${IRON_BUTCHER_SLAM_DAMAGE}`, '#ef4444');
              ctx.triggerShake(8, -Math.cos(m.telegraphAngle), -Math.sin(m.telegraphAngle));
              m.state = 'RECOVER';
              m.stateT = 1.25;
              m.stateMaxT = 1.25;
              break;
            }
          }
        }
        if (dodgedHook) {
          // Dodging the hook leaves a 2.5s chain-reel vulnerability window
          enterVulnerable(ctx, m, IRON_BUTCHER_VULN_SEC, 'CHAIN REEL! 2.5s');
          continue;
        }
        if (m.state === 'ATTACK' && m.stateT <= 0) {
          m.hookActive = false;
          // Missed hook leaves a 2.5s chain-reel vulnerability window
          enterVulnerable(ctx, m, IRON_BUTCHER_VULN_SEC, 'CHAIN REEL! 2.5s');
        }
        continue;
      }

      // mire_spitter & east_miniboss finish attack -> recover
      if (m.stateT <= 0) {
        m.telegraphLen = 0;
        m.state = 'RECOVER';
        m.stateT = m.isMiniBoss ? 1.6 : 1.35;
        m.stateMaxT = m.stateT;
        m.damageTakenMult = m.isMiniBoss ? 1.15 : 1;
      }
      continue;
    }

    // PATROL / STALK inside Zone 2 only
    const spec = ZONE2_MONSTER_SPECS[m.kind];
    const target = findNearestZone2Survivor(ctx, m, spec.aggroRange);
    if (target) {
      const dist = Math.hypot(target.x - m.x, target.y - m.y);
      const triggerRange =
        m.kind === 'hollow_lancer'
          ? 245
          : m.kind === 'iron_butcher'
            ? 225
            : m.kind === 'lantern_wraith'
              ? 235
              : m.kind === 'mire_spitter'
                ? 240
                : 118; // east_miniboss closes in before heavy slam
      if (dist <= triggerRange && m.cooldownT <= 0) {
        startTelegraph(ctx, m, target);
        continue;
      }
      if (dist > 28) {
        const step = m.speed * 1.12 * dt;
        moveMonsterWithinZone2(m, ((target.x - m.x) / dist) * step, ((target.y - m.y) / dist) * step);
      }
    } else {
      // Open-field Zone 2 patrol
      const dx = m.patrolX - m.x;
      const dy = m.patrolY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 22) {
        const nextPt = pickRandomZone2SpawnPoint(m.wing, Math.random, 50);
        m.patrolX = nextPt.x;
        m.patrolY = nextPt.y;
      } else {
        const step = m.speed * 0.65 * dt;
        moveMonsterWithinZone2(m, (dx / dist) * step, (dy / dist) * step);
      }
    }

    // Final hard invariant: strictly clamped inside Zone 2
    const safePt = clampToZone2Bounds({ x: m.x, y: m.y }, m.wing, Math.max(28, m.radius + 8));
    m.x = safePt.x;
    m.y = safePt.y;
  }
}

export function findNearestZone2Monster(
  zone2Monsters: readonly Zone2Monster[],
  x: number,
  y: number,
  maxRange: number,
): Zone2Monster | null {
  let best: Zone2Monster | null = null;
  let bestD = maxRange;
  for (let i = 0; i < zone2Monsters.length; i++) {
    const m = zone2Monsters[i];
    if (!m.alive) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}

/**
 * Resolves survivor weapons, projectiles, Flamethrower burn cones, Bear Traps,
 * and Blood Grenade blasts against Zone 2 monsters without modifying combatSystem.ts.
 */
export function resolveZone2CombatInteractions(ctx: Zone2SystemContext, dt: number): void {
  if (ctx.zone2Monsters.length === 0) return;

  // 1. Intersect live survivor projectiles with Zone 2 monsters
  for (let i = ctx.projectiles.length - 1; i >= 0; i--) {
    const p = ctx.projectiles[i];
    if (p.source === 'turret') continue;
    if (ctx.crateTargetedProjectiles.has(p) || ctx.pvpTargetedProjectiles.has(p)) continue;

    let hitMonster: Zone2Monster | null = null;
    for (let mi = 0; mi < ctx.zone2Monsters.length; mi++) {
      const m = ctx.zone2Monsters[mi];
      if (!m.alive) continue;
      if (Math.hypot(p.x - m.x, p.y - m.y) <= m.radius + 12) {
        hitMonster = m;
        break;
      }
    }
    if (hitMonster) {
      const ang = Math.atan2(p.ty - p.py, p.tx - p.px);
      const kb = p.knockback || 8;
      applyDamageToZone2Monster(
        ctx,
        hitMonster,
        p.dmg,
        p.shooterId,
        Math.cos(ang) * kb,
        Math.sin(ang) * kb,
      );
      if (p.stunDur && p.stunDur > 0 && hitMonster.alive) {
        hitMonster.stunT = Math.max(hitMonster.stunT, p.stunDur);
        ctx.spawnFloat(hitMonster.x, hitMonster.y - 26, 'BLOOD STUN!', '#f43f5e');
      }
      ctx.projectiles.splice(i, 1);
    }
  }

  // 2. Armed Cursed Bear Traps snap onto Zone 2 monsters (root 3.5s + +35% dmg taken)
  for (let ti = ctx.activeBearTraps.length - 1; ti >= 0; ti--) {
    const trap = ctx.activeBearTraps[ti];
    if (!trap.armed) continue;
    for (let mi = 0; mi < ctx.zone2Monsters.length; mi++) {
      const m = ctx.zone2Monsters[mi];
      if (!m.alive) continue;
      if (Math.hypot(m.x - trap.x, m.y - trap.y) <= m.radius + 16) {
        m.bearTrapRootT = Math.max(m.bearTrapRootT, trap.rootDur);
        m.bearTrapVulnT = Math.max(m.bearTrapVulnT, trap.rootDur);
        ctx.audio.play('breach', 0.8);
        ctx.spawnShockwave(trap.x, trap.y, 44, '#f97316');
        ctx.spawnFloat(m.x, m.y - 28, 'TRAPPED 3.5s (+35% DMG)', '#fb923c');
        ctx.activeBearTraps.splice(ti, 1);
        break;
      }
    }
  }

  // 3. Blood Grenade final detonation AoE (260 dmg) on Zone 2 monsters
  for (let gi = 0; gi < ctx.activeBloodGrenades.length; gi++) {
    const g = ctx.activeBloodGrenades[gi];
    if (g.landed && g.lureT > 0 && g.lureT <= dt + 0.001) {
      for (let mi = 0; mi < ctx.zone2Monsters.length; mi++) {
        const m = ctx.zone2Monsters[mi];
        if (!m.alive) continue;
        if (Math.hypot(m.x - g.x, m.y - g.y) <= g.blastRadius + m.radius) {
          applyDamageToZone2Monster(ctx, m, g.blastDmg, g.ownerId);
        }
      }
    }
  }

  // 4. Player weapons vs Zone 2 monsters (when no Zone 1 zombie/boss consumed the shot)
  for (let si = 0; si < ctx.survivors.length; si++) {
    const s = ctx.survivors[si];
    if (!s.isPlayer || !s.alive || s.isSleeping) continue;

    const weaponId = getActiveWeaponId(s, ctx.activeEquippedWeapon);
    const trackIdx = Math.max(0, Math.min(Config.WEAPON_UPGRADE_TRACK.length - 1, Math.max(1, s.gunLv) - 1));
    const dmgMult = Config.WEAPON_UPGRADE_TRACK[trackIdx].dmgMult * ctx.getPlayerDamageMultiplier();

    // Flamethrower continuous cone vs Zone 2 monsters
    if (weaponId === 'flamethrower' && (s.flameActiveT ?? 0) > 0) {
      const fCfg = Config.WEAPONS.flamethrower;
      const tickInterval = fCfg.tickInterval;
      for (let mi = 0; mi < ctx.zone2Monsters.length; mi++) {
        const m = ctx.zone2Monsters[mi];
        if (!m.alive) continue;
        const d = Math.hypot(m.x - s.x, m.y - s.y);
        if (d > fCfg.range + m.radius) continue;
        const angToM = Math.atan2(m.y - s.y, m.x - s.x);
        let diff = angToM - s.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= fCfg.coneHalfAngle + 0.12) {
          m.burnT = Math.max(m.burnT, fCfg.burnDur);
          m.burnDps = Math.max(m.burnDps, fCfg.burnDps);
          m.burnFromPlayer = true;
          m.burnShooterId = s.id;
          if ((s.flameTickAcc ?? 0) < dt) {
            applyDamageToZone2Monster(ctx, m, Math.round(fCfg.directDps * tickInterval * dmgMult), s.id);
          }
        }
      }
      continue;
    }

    // Discrete weapon fire assist against Zone 2 monsters when ready
    const wantsFire = ctx.playerAutoFire || ctx.manualFireHeld;
    if (!wantsFire || s.shootCd > 0 || (s.weaponLockT ?? 0) > 0) continue;
    const weaponRange =
      weaponId === 'barbed_whip'
        ? Config.WEAPONS.barbed_whip.latchRange
        : weaponId === 'flamethrower'
          ? Config.WEAPONS.flamethrower.range
          : ctx.manualFireHeld && !ctx.playerAutoFire
            ? Config.WEAPONS[weaponId].manualRange
            : Config.WEAPONS[weaponId].autoRange;
    const target = findNearestZone2Monster(ctx.zone2Monsters, s.x, s.y, weaponRange);
    if (!target) continue;

    const ang = Math.atan2(target.y - s.y, target.x - s.x);
    s.aimAngle = ang;
    s.facing = Math.cos(ang) >= 0 ? 1 : -1;
    s.fireT = 0.14;

    if (weaponId === 'barbed_whip') {
      const wCfg = Config.WEAPONS.barbed_whip;
      s.shootCd = wCfg.crateSnapCd;
      applyDamageToZone2Monster(
        ctx,
        target,
        Math.round(wCfg.baseDps * wCfg.crateSnapCd * dmgMult),
        s.id,
        Math.cos(ang) * 4,
        Math.sin(ang) * 4,
      );
      ctx.spawnSlashArc(s.x, s.y, ang, wCfg.col, wCfg.latchRange * 0.72, 0.7, 'thrust');
      ctx.audio.play('swordSlash', 0.8);
      continue;
    }

    if (weaponId === 'shotgun') {
      const shCfg = Config.WEAPONS.shotgun;
      s.shootCd = shCfg.cd;
      const dist = Math.hypot(target.x - s.x, target.y - s.y);
      const closeMult = dist <= shCfg.closeRange ? shCfg.closeMult : 1;
      const pelletDmg = Math.max(1, Math.round((shCfg.baseDmg / shCfg.pellets) * closeMult * dmgMult));
      for (let pIdx = 0; pIdx < shCfg.pellets; pIdx++) {
        const spread = (pIdx - (shCfg.pellets - 1) / 2) * 0.085;
        const pAng = ang + spread;
        ctx.projectiles.push({
          x: s.x,
          y: s.y,
          px: s.x,
          py: s.y,
          tx: s.x + Math.cos(pAng) * (shCfg.manualRange + 40),
          ty: s.y + Math.sin(pAng) * (shCfg.manualRange + 40),
          speed: shCfg.projSpeed,
          dmg: pelletDmg,
          col: shCfg.col,
          isPlayer: true,
          laser: false,
          knockback: shCfg.knockback,
          source: 'shotgun',
          shooterId: s.id,
          weaponId: 'shotgun',
        });
      }
      ctx.audio.play('shotgun', 0.85);
      continue;
    }

    if (weaponId === 'devils_roulette') {
      const rCfg = Config.WEAPONS.devils_roulette;
      if (!s.rouletteState || s.rouletteState.ammoLeft <= 0) {
        s.rouletteState = {
          ammoLeft: rCfg.cylinderSize,
          chamberIdx: 0,
          bloodIdx: Math.floor(Math.random() * rCfg.cylinderSize),
        };
      }
      const isBlood = s.rouletteState.chamberIdx === s.rouletteState.bloodIdx;
      s.rouletteState.chamberIdx = (s.rouletteState.chamberIdx + 1) % rCfg.cylinderSize;
      s.rouletteState.ammoLeft = Math.max(0, s.rouletteState.ammoLeft - 1);
      s.shootCd = rCfg.cd;
      const dmg = Math.round(rCfg.baseDmg * (isBlood ? rCfg.bloodDmgMult : 1) * dmgMult);
      ctx.projectiles.push({
        x: s.x,
        y: s.y,
        px: s.x,
        py: s.y,
        tx: target.x,
        ty: target.y,
        speed: rCfg.projSpeed,
        dmg,
        col: isBlood ? rCfg.bloodCol : rCfg.silverCol,
        isPlayer: true,
        laser: isBlood,
        knockback: isBlood ? rCfg.bloodKnockback : rCfg.silverKnockback,
        source: 'shotgun',
        shooterId: s.id,
        weaponId: 'devils_roulette',
        isBloodBullet: isBlood,
        stunDur: isBlood ? rCfg.bloodStunMonster : undefined,
      });
      if (isBlood) {
        s.weaponLockT = Math.max(s.weaponLockT ?? 0, rCfg.bloodLockDur);
      }
      ctx.audio.play('shotgun', isBlood ? 1.0 : 0.78);
      continue;
    }

    // Pistol or Rifle
    const wCfg = weaponId === 'rifle' ? Config.WEAPONS.rifle : Config.WEAPONS.pistol;
    s.shootCd = wCfg.cd;
    ctx.projectiles.push({
      x: s.x,
      y: s.y,
      px: s.x,
      py: s.y,
      tx: target.x,
      ty: target.y,
      speed: wCfg.projSpeed,
      dmg: Math.round(wCfg.baseDmg * dmgMult),
      col: wCfg.col,
      isPlayer: true,
      laser: false,
      knockback: wCfg.knockback,
      source: 'shotgun',
      shooterId: s.id,
      weaponId,
    });
    ctx.audio.play('turret', 0.75);
  }
}
