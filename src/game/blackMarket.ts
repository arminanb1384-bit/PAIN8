import { Config } from './config';
import type { GridNav } from './nav';
import { isPointInForest, pickBestTransitionGate } from './worldGeometry';
import type {
  ActiveBearTrap,
  ActiveBloodGrenade,
  ActiveFlareZone,
  ActiveSoundDecoy,
  AudioPort,
  BlackMarketMutateOption,
  BlackMarketRivalTarget,
  BlackMarketToolInfo,
  BloodBaitOrb,
  BloodBaitState,
  BmItemDef,
  BmItemId,
  Building,
  BuildingKind,
  DrawerActionItem,
  DrawerViewModel,
  EventFeedTone,
  GameCommand,
  MimicCrate,
  Monster,
  MutationToast,
  MutationTrait,
  Room,
  Shockwave,
  SlashArc,
  Survivor,
  Vec2,
  WoodlandZombie,
  WoodsEmerald,
} from './types';

export interface MutationTraitMeta {
  id: MutationTrait;
  icon: string;
  name: string;
  color: string;
  bg: string;
  desc: string;
}

export const MUTATION_TRAITS: Record<MutationTrait, MutationTraitMeta> = {
  inferno: {
    id: 'inferno',
    icon: '🔥',
    name: 'INFERNO',
    color: '#fb923c',
    bg: '#431407',
    desc: 'Ignites Monster: 10 dmg/s burn for 4s',
  },
  cryo: {
    id: 'cryo',
    icon: '❄️',
    name: 'CRYO-CORE',
    color: '#38bdf8',
    bg: '#082f49',
    desc: 'Shots slow Monster -30% for 2s',
  },
  volt: {
    id: 'volt',
    icon: '⚡',
    name: 'VOLT-ARC',
    color: '#facc15',
    bg: '#422006',
    desc: 'Every 4th hit: +45 dmg & 0.35s stun',
  },
  siphon: {
    id: 'siphon',
    icon: '💰',
    name: 'SIPHON',
    color: '#4ade80',
    bg: '#052e16',
    desc: 'Hits steal +$3; Printer/Drone +45%',
  },
  exec: {
    id: 'exec',
    icon: '💀',
    name: 'EXECUTIONER',
    color: '#fb7185',
    bg: '#4c0519',
    desc: '25% chance for 2.2x crit + slash VFX',
  },
};

export const ALL_MUTATION_TRAITS: readonly MutationTrait[] = [
  'inferno',
  'cryo',
  'volt',
  'siphon',
  'exec',
];

export type BlackMarketCurrency = 'cash' | 'emerald';

export type InMatchBlackMarketItemId =
  | 'bm_door_boost'
  | 'bm_bed_boost'
  | 'bm_turret_kit'
  | 'bm_blood_cannon'
  | 'bm_door_shield'
  | 'bm_power_boost'
  | 'bm_omega_frost'
  | 'bm_aegis_defense';

export interface InMatchBlackMarketLevelDef {
  level: 1 | 2 | 3 | 4;
  upgradeCost: number;
  emeraldCap: number;
  emeraldRate: number;
  unlockSummary: string;
}

export interface InMatchBlackMarketItemDef {
  id: InMatchBlackMarketItemId;
  minLevel: 1 | 2 | 3 | 4;
  name: string;
  desc: string;
  cashCost: number;
  emeraldCost: number;
  accent: string;
}

export interface InMatchBlackMarketState {
  level: number; // 0 = Ruined, 1..4 = Active Market Level
  emeraldsExchanged: number;
}

export const BM_MIN_ACCOUNT_LEVEL = 5;
export const BM_UNLOCK_BASE_COST = 60;
export const BM_POCKET_SLOT_COUNT = 2;

export const BM_BLOOD_GRENADE_LURE_DUR = 5.0;
export const BM_BLOOD_GRENADE_LURE_RADIUS = 340;
export const BM_BLOOD_GRENADE_BLAST_RADIUS = 155;
export const BM_BLOOD_GRENADE_BLAST_DMG = 260;

export interface BloodGrenadeTaunt {
  readonly grenadeId: number;
  x: number;
  y: number;
  lureRadius: number;
  remainingT: number;
  staleT: number;
}

const BLOOD_GRENADE_TAUNT_STALE_SEC = 0.25;
const zombieBloodGrenadeTaunts = new WeakMap<WoodlandZombie, BloodGrenadeTaunt>();

export function getZombieBloodGrenadeTaunt(z: WoodlandZombie): BloodGrenadeTaunt | null {
  const taunt = zombieBloodGrenadeTaunts.get(z);
  if (!taunt || taunt.staleT <= 0) {
    if (taunt) zombieBloodGrenadeTaunts.delete(z);
    return null;
  }
  return taunt;
}

export function clearZombieBloodGrenadeTaunt(z: WoodlandZombie): void {
  zombieBloodGrenadeTaunts.delete(z);
}

export function syncBloodGrenadeTaunts(
  activeBloodGrenades: readonly ActiveBloodGrenade[] | undefined,
  zombies: readonly WoodlandZombie[] | undefined,
): void {
  if (!zombies || zombies.length === 0) return;

  for (let zi = 0; zi < zombies.length; zi++) {
    const z = zombies[zi];
    if (!z.alive || z.hp <= 0) {
      zombieBloodGrenadeTaunts.delete(z);
      continue;
    }

    let bestG: ActiveBloodGrenade | null = null;
    let bestDistSq = Infinity;
    if (activeBloodGrenades && activeBloodGrenades.length > 0) {
      for (let gi = 0; gi < activeBloodGrenades.length; gi++) {
        const g = activeBloodGrenades[gi];
        if (!g.landed || g.lureT <= 0) continue;
        const dx = g.x - z.x;
        const dy = g.y - z.y;
        const dSq = dx * dx + dy * dy;
        if (dSq <= g.lureRadius * g.lureRadius && dSq < bestDistSq) {
          bestDistSq = dSq;
          bestG = g;
        }
      }
    }

    if (bestG) {
      const existing = zombieBloodGrenadeTaunts.get(z);
      if (existing && existing.grenadeId === bestG.id) {
        existing.x = bestG.x;
        existing.y = bestG.y;
        existing.lureRadius = bestG.lureRadius;
        existing.remainingT = bestG.lureT;
        existing.staleT = BLOOD_GRENADE_TAUNT_STALE_SEC;
      } else {
        zombieBloodGrenadeTaunts.set(z, {
          grenadeId: bestG.id,
          x: bestG.x,
          y: bestG.y,
          lureRadius: bestG.lureRadius,
          remainingT: bestG.lureT,
          staleT: BLOOD_GRENADE_TAUNT_STALE_SEC,
        });
      }
      // Immediately drop player aggro & interrupt any attack windup on the same tick
      z.ambushActive = false;
      z.aggroNoiseT = 0;
      z.noiseTargetX = undefined;
      z.noiseTargetY = undefined;
      if (z.atkPhase && z.atkPhase !== 'idle') {
        z.atkPhase = 'idle';
        z.atkPhaseT = 0;
      }
    } else {
      zombieBloodGrenadeTaunts.delete(z);
    }
  }
}

export const BM_BEAR_TRAP_ROOT_DUR = 3.5;
export const BM_BEAR_TRAP_VULN_MULT = 1.35;

export const BM_SYRINGE_DUR = 8.0;
export const BM_SYRINGE_SPEED_MULT = 1.45;
export const BM_SYRINGE_DODGE_CD_MULT = 0.5;
export const BM_SYRINGE_CRASH_DMG = 15;
export const BM_SYRINGE_BLUR_DUR = 2.0;

export const BM_FLARE_DUR = 18.0;
export const BM_FLARE_RADIUS = 230;

export const BM_ALL_SEEING_PULSE_DUR = 12.0;

export const BM_SOUND_DECOY_DUR = 10.0;

export const BM_POCKET_ITEMS: readonly BmItemDef[] = [
  {
    id: 'blood_grenade',
    name: 'Blood Grenade',
    desc: 'Draws nearby zombies for 5s, then blasts 260 AoE dmg',
    cashCost: 85,
    emeraldCost: 1,
    accent: '#ef4444',
  },
  {
    id: 'cursed_bear_trap',
    name: 'Cursed Bear Trap',
    desc: 'Roots Boss/monster 3.5s & +35% dmg taken while trapped',
    cashCost: 90,
    emeraldCost: 1,
    accent: '#f59e0b',
  },
  {
    id: 'black_heart_syringe',
    name: 'Black Heart Syringe',
    desc: '8s +45% speed & half Dodge CD; crash: -15 HP & 2s blur',
    cashCost: 75,
    emeraldCost: 0,
    accent: '#c084fc',
  },
  {
    id: 'flare',
    name: 'Flare',
    desc: '18s bright light zone; counters Lantern Wraith',
    cashCost: 45,
    emeraldCost: 0,
    accent: '#fbbf24',
  },
  {
    id: 'all_seeing_pulse',
    name: 'All-Seeing Pulse',
    desc: '12s wallhack & full-map enemy reveal',
    cashCost: 60,
    emeraldCost: 0,
    accent: '#38bdf8',
  },
  {
    id: 'sound_decoy',
    name: 'Sound Decoy',
    desc: 'Strong acoustic lure pulling Main Boss for 10s',
    cashCost: 70,
    emeraldCost: 0,
    accent: '#2dd4bf',
  },
] as const;

export function getBmItemById(itemId: BmItemId): BmItemDef | undefined {
  return BM_POCKET_ITEMS.find((entry) => entry.id === itemId);
}

export function getBlackMarketUnlockCost(contractFeeMult = 1): number {
  const safeMult = Number.isFinite(contractFeeMult) ? Math.max(0.5, contractFeeMult) : 1;
  return Math.round(BM_UNLOCK_BASE_COST * safeMult);
}

export function ensurePocketSlots(s: Survivor): [BmItemId | null, BmItemId | null] {
  if (!s.pocketItems) {
    s.pocketItems = [null, null];
  }
  return s.pocketItems;
}

export const IN_MATCH_BM_LEVELS: readonly InMatchBlackMarketLevelDef[] = [
  {
    level: 1,
    upgradeCost: BM_UNLOCK_BASE_COST,
    emeraldCap: 1,
    emeraldRate: 100,
    unlockSummary: 'Unlock Black Market · 6 Tactical Pocket Items (2 Slots)',
  },
  {
    level: 2,
    upgradeCost: 500,
    emeraldCap: 3,
    emeraldRate: 150,
    unlockSummary: 'Cap 3 Emeralds @ $150 · Blood Cannon',
  },
  {
    level: 3,
    upgradeCost: 1300,
    emeraldCap: 6,
    emeraldRate: 250,
    unlockSummary: 'Cap 6 Emeralds @ $250 · Door Shield & Power Boost',
  },
  {
    level: 4,
    upgradeCost: 3000,
    emeraldCap: 10,
    emeraldRate: 400,
    unlockSummary: 'Cap 10 Emeralds @ $400 · Top-tier room defenses',
  },
] as const;

export const IN_MATCH_BM_ITEMS: readonly InMatchBlackMarketItemDef[] = [
  {
    id: 'bm_door_boost',
    minLevel: 1,
    name: 'Reinforce Door',
    desc: '+1 Door Lv & restore full HP',
    cashCost: 60,
    emeraldCost: 1,
    accent: '#38bdf8',
  },
  {
    id: 'bm_bed_boost',
    minLevel: 1,
    name: 'Bed Boost',
    desc: '+1 Bed Lv for faster cash',
    cashCost: 70,
    emeraldCost: 1,
    accent: '#60a5fa',
  },
  {
    id: 'bm_turret_kit',
    minLevel: 1,
    name: 'Auto-Turret Kit',
    desc: 'Deploy or upgrade a room turret',
    cashCost: 90,
    emeraldCost: 1,
    accent: '#34d399',
  },
  {
    id: 'bm_blood_cannon',
    minLevel: 2,
    name: 'Blood Cannon',
    desc: 'Omega Laser + Executioner 2.2x Crit',
    cashCost: 1500,
    emeraldCost: 4,
    accent: '#f43f5e',
  },
  {
    id: 'bm_door_shield',
    minLevel: 3,
    name: 'Emergency Door Shield',
    desc: 'Full heal +600 Max Door HP & reset CD',
    cashCost: 450,
    emeraldCost: 2,
    accent: '#22d3ee',
  },
  {
    id: 'bm_power_boost',
    minLevel: 3,
    name: 'Room Power Boost',
    desc: 'Deploy/upgrade Overclock & clear Cut',
    cashCost: 550,
    emeraldCost: 2,
    accent: '#fbbf24',
  },
  {
    id: 'bm_omega_frost',
    minLevel: 4,
    name: 'Omega Frost Spire',
    desc: 'Max Lv.4 Absolute Zero Cryo Coil',
    cashCost: 1800,
    emeraldCost: 5,
    accent: '#38bdf8',
  },
  {
    id: 'bm_aegis_defense',
    minLevel: 4,
    name: 'Aegis Nano-Swarm',
    desc: 'Max Lv.4 Repair Drone +1000 Door HP',
    cashCost: 2200,
    emeraldCost: 6,
    accent: '#a78bfa',
  },
] as const;

export function getInMatchBlackMarketLevelDef(level: number): InMatchBlackMarketLevelDef {
  const idx = Math.max(0, Math.min(IN_MATCH_BM_LEVELS.length - 1, level - 1));
  return IN_MATCH_BM_LEVELS[idx];
}

export function getInMatchBlackMarketNextLevelDef(
  level: number,
): InMatchBlackMarketLevelDef | null {
  return level < IN_MATCH_BM_LEVELS.length ? IN_MATCH_BM_LEVELS[level] : null;
}

export function getInMatchBlackMarketItemById(
  itemId: InMatchBlackMarketItemId,
): InMatchBlackMarketItemDef | undefined {
  return IN_MATCH_BM_ITEMS.find((entry) => entry.id === itemId);
}

export interface BlackMarketHooks {
  audio: AudioPort;
  addPlayerCashStat: (amount: number) => void;
  spawnParticles: (x: number, y: number, col: string, n: number, spd: number) => void;
  spawnFloat: (x: number, y: number, txt: string, col: string) => void;
  addShockwave: (sw: Shockwave) => void;
  addSlashArc?: (arc: SlashArc) => void;
  addShake: (amount: number) => void;
  onEventFeed: ((text: string, tone: EventFeedTone) => void) | null;
  setMutationToast?: (toast: MutationToast) => void;
  getBuildingName?: (kind: BuildingKind, lv: number) => string;
  rooms: readonly Room[];
  survivors: readonly Survivor[];
  bloodBaitOrbs: BloodBaitOrb[];
  bloodBait: BloodBaitState;
  sabotageUnlocked?: boolean;
  mimicCrates?: MimicCrate[];
  nextMimicCrateId?: () => number;
  unlockFeeMult?: number;
  activeBloodGrenades?: ActiveBloodGrenade[];
  activeBearTraps?: ActiveBearTrap[];
  activeFlares?: ActiveFlareZone[];
  activeSoundDecoys?: ActiveSoundDecoy[];
  nextBmEntityId?: () => number;
  emitNoiseRipple?: (x: number, y: number, loudness: number, col: string, sourceId?: string) => void;
  zombies?: WoodlandZombie[];
  monster?: Monster | null;
  applyDamageToZombie?: (
    z: WoodlandZombie,
    amount: number,
    shooterId?: string,
    kbX?: number,
    kbY?: number,
    damageSource?: 'turret' | 'gun' | 'other',
  ) => number;
  applyDamageToMonster?: (
    amount: number,
    fromPlayer: boolean,
    opts?: { knockbackX?: number; knockbackY?: number; particleCol?: string },
  ) => number;
  nav?: GridNav;
  onForceHudSync?: () => void;
}

export interface MutationHitHooks {
  applyDamageToMonster: (
    amount: number,
    fromPlayer: boolean,
    opts?: { knockbackX?: number; knockbackY?: number; particleCol?: string },
  ) => number;
  addPlayerCashStat: (amount: number) => void;
  spawnParticles: (x: number, y: number, col: string, n: number, spd: number) => void;
  spawnFloat: (x: number, y: number, txt: string, col: string) => void;
  addShockwave: (sw: Shockwave) => void;
  addSlashArc: (arc: SlashArc) => void;
}

/**
 * Curated deep-forest clearings spanning ALL 3 wings of the Cursed Forest
 * (North Whispering Canopy, West Bramble Hollow, East Sunken Glade),
 * spaced cleanly away from trees, gates, and shrines.
 */
const DEEP_WOODS_EMERALD_SPOTS: ReadonlyArray<Vec2> = [
  // North Wing (Whispering Canopy)
  { x: 215, y: -330 },
  { x: 505, y: -330 },
  { x: 360, y: -445 },
  // West Wing (Bramble Hollow)
  { x: -375, y: 245 },
  { x: -365, y: 615 },
  { x: -345, y: 1055 },
  // East Wing (Sunken Glade)
  { x: 1085, y: 245 },
  { x: 1075, y: 615 },
  { x: 1055, y: 1055 },
];

export function createEmptyBloodBaitState(): BloodBaitState {
  return {
    roomId: null,
    timer: 0,
    duration: Config.BLOOD_BAIT_DURATION,
    targetName: '',
  };
}

export function getBloodBaitCost(uses: number): number {
  return Config.BLOOD_BAIT_BASE_COST + Math.max(0, uses) * Config.BLOOD_BAIT_COST_STEP;
}

export const POWER_CUT_BASE_COST = 75;
export const POWER_CUT_COST_STEP = 25;
export const POWER_CUT_CD = 20;
export const POWER_CUT_DURATION = 6;
export const MIMIC_CRATE_COST = 1;
export const MIMIC_CRATE_CD = 35;

const MIMIC_CORRIDOR_SPOTS: ReadonlyArray<Vec2> = [
  { x: Config.CENTER_X, y: 460 },
  { x: Config.CENTER_X, y: 820 },
  { x: Config.CENTER_X, y: 260 },
  { x: 200, y: 640 },
  { x: 520, y: 640 },
];

export function getPowerCutCost(uses: number): number {
  return POWER_CUT_BASE_COST + Math.max(0, uses) * POWER_CUT_COST_STEP;
}

export function getSiphonOutputMultiplier(building: Building | null | undefined): number {
  if (!building || building.mutation !== 'siphon') return 1;
  return 1 + Config.MUTATION_SIPHON_OUTPUT_BOOST;
}

/**
 * Picks a random MutationTrait guaranteed to differ from `current` (if any).
 */
export function rollRandomMutationTrait(
  current: MutationTrait | null | undefined,
  rng: () => number = Math.random,
): MutationTrait {
  const candidates = current
    ? ALL_MUTATION_TRAITS.filter((t) => t !== current)
    : [...ALL_MUTATION_TRAITS];
  const idx = Math.floor(rng() * candidates.length);
  return candidates[idx] ?? candidates[0];
}

/**
 * Returns the dedicated non-overlapping corner coordinates for each of the 6 rooms'
 * Ruined Black Market (clear of Bed, Door, and all 6 floor build slots).
 */
export function getRoomBlackMarketPos(roomId: number): Vec2 {
  const T = Config.TILE;
  switch (roomId) {
    case 0: // North-Left (rows 1..8)
      return { x: (4.35 + 0.5) * T, y: (1.9 + 0.5) * T };
    case 1: // North-Right (rows 1..8)
      return { x: (12.65 + 0.5) * T, y: (1.9 + 0.5) * T };
    case 2: // Mid-Left (rows 10..17)
      return { x: (4.35 + 0.5) * T, y: (10.9 + 0.5) * T };
    case 3: // Mid-Right (rows 10..17)
      return { x: (12.65 + 0.5) * T, y: (10.9 + 0.5) * T };
    case 4: // South-Left (rows 23..30)
      return { x: (4.35 + 0.5) * T, y: (28.9 + 0.5) * T };
    case 5: // South-Right (rows 23..30)
    default:
      return { x: (12.65 + 0.5) * T, y: (28.9 + 0.5) * T };
  }
}

/**
 * Spawns 3–4 glowing Cursed Emeralds distributed across North, West, and East Cursed Forest wings.
 */
export function spawnCursedEmeralds(
  nextId: () => number,
  rng: () => number = Math.random,
): WoodsEmerald[] {
  const north = DEEP_WOODS_EMERALD_SPOTS.slice(0, 3);
  const west = DEEP_WOODS_EMERALD_SPOTS.slice(3, 6);
  const east = DEEP_WOODS_EMERALD_SPOTS.slice(6, 9);

  // Guarantee at least 1 Emerald in each of the 3 forest wings, plus an optional 4th bonus emerald
  const picked: Vec2[] = [
    north[Math.floor(rng() * north.length)],
    west[Math.floor(rng() * west.length)],
    east[Math.floor(rng() * east.length)],
  ];
  if (Config.WOODS_EMERALD_MAX_COUNT > 3 && rng() < 0.65) {
    const remaining = DEEP_WOODS_EMERALD_SPOTS.filter((s) => !picked.includes(s));
    if (remaining.length > 0) {
      picked.push(remaining[Math.floor(rng() * remaining.length)]);
    }
  }

  return picked.map((spot, idx) => ({
    id: nextId(),
    x: spot.x,
    y: spot.y,
    collected: false,
    collectAnim: 0,
    pulseSeed: idx * 1.93 + 0.4,
  }));
}

/**
 * Updates Emerald collection animations and grants +1 Emerald when an alive survivor walks over one.
 */
export function updateCursedEmeralds(
  emeralds: WoodsEmerald[],
  survivors: readonly Survivor[],
  dt: number,
  hooks: Pick<BlackMarketHooks, 'audio' | 'spawnParticles' | 'spawnFloat' | 'onEventFeed'>,
): void {
  for (let i = 0; i < emeralds.length; i++) {
    const em = emeralds[i];
    if (em.collected) {
      if (em.collectAnim > 0) {
        em.collectAnim = Math.max(0, em.collectAnim - dt * 3.0);
      }
      continue;
    }

    for (let si = 0; si < survivors.length; si++) {
      const s = survivors[si];
      if (!s.alive) continue;
      if (Math.hypot(s.x - em.x, s.y - em.y) <= 32) {
        em.collected = true;
        em.collectAnim = 1.0;
        s.emeralds += 1;
        if (s.isPlayer) {
          hooks.audio.play('cash');
          hooks.onEventFeed?.('Collected a Cursed Emerald (+1 💎)!', 'info');
        }
        hooks.spawnParticles(em.x, em.y - 8, '#34d399', 14, 115);
        hooks.spawnParticles(em.x, em.y - 10, '#a7f3d0', 7, 85);
        hooks.spawnFloat(em.x, em.y - 26, '+1 💎', '#34d399');
        break;
      }
    }
  }
}

/**
 * Builds the room drawer view model for either the Ruined Black Market ($120 repair)
 * or the repaired Black Market Terminal (Sell Emeralds, Blood Bait Orb, Mutate Structure).
 */
export function getBlackMarketDrawerViewModel(
  room: Room,
  survivor: Survivor,
  rooms: readonly Room[],
  survivors: readonly Survivor[],
  bloodBait: BloodBaitState,
  getBuildingName: (kind: BuildingKind, lv: number) => string,
  opts?: {
    sabotageUnlocked?: boolean;
    mimicCrates?: readonly MimicCrate[];
    unlockFeeMult?: number;
  },
): DrawerViewModel {
  const unlockCost = getBlackMarketUnlockCost(opts?.unlockFeeMult ?? 1);
  if (!room.blackMarketRepaired) {
    const items: DrawerActionItem[] = [
      {
        id: 'unlock-black-market',
        title: 'UNLOCK BLACK MARKET',
        subtitle: 'Open underground contraband shop (6 items · 2 pocket slots)',
        costLabel: `$${unlockCost}`,
        enabled: survivor.cash >= unlockCost,
        command: { type: 'unlockBlackMarket' },
        icon: 'market',
        tone: 'emerald',
      },
    ];

    return {
      title: 'Black Market (Locked)',
      badge: `OPEN $${unlockCost}`,
      layout: 'actions',
      items,
    };
  }

  const rivals: BlackMarketRivalTarget[] = [];
  for (let ri = 0; ri < rooms.length; ri++) {
    const rm = rooms[ri];
    if (rm.id === room.id || rm.ownerId === null) continue;
    let owner: Survivor | null = null;
    for (let si = 0; si < survivors.length; si++) {
      const sv = survivors[si];
      if (sv.id === rm.ownerId && sv.alive) {
        owner = sv;
        break;
      }
    }
    if (!owner) continue;
    rivals.push({
      roomId: rm.id,
      ownerName: owner.name,
      doorLv: rm.doorLv + 1,
      doorBroken: rm.doorBroken,
      isBaited: bloodBait.roomId === rm.id && bloodBait.timer > 0,
      powerCutT: rm.powerCutT > 0 ? Math.ceil(rm.powerCutT) : 0,
    });
  }

  const structures: BlackMarketMutateOption[] = [];
  for (let i = 0; i < room.slots.length; i++) {
    const b = room.slots[i]?.building;
    if (!b) continue;
    structures.push({
      slotIdx: i,
      kind: b.kind,
      name: getBuildingName(b.kind, b.lv),
      lv: b.lv + 1,
      mutation: b.mutation ?? null,
    });
  }

  const sellCash = Config.EMERALD_SELL_CASH;
  const baitCost = getBloodBaitCost(survivor.bloodBaitUses);
  const baitCd = Math.max(0, Math.ceil(survivor.bloodBaitCd));
  const sabotageUnlocked = Boolean(opts?.sabotageUnlocked);
  const powerCutCost = getPowerCutCost(survivor.powerCutUses);
  const powerCutCd = Math.max(0, Math.ceil(survivor.powerCutCd));
  const mimicCrateCd = Math.max(0, Math.ceil(survivor.mimicCrateCd));
  let mimicCrateActive = false;
  if (opts?.mimicCrates) {
    for (let i = 0; i < opts.mimicCrates.length; i++) {
      if (opts.mimicCrates[i].ownerId === survivor.id) {
        mimicCrateActive = true;
        break;
      }
    }
  }
  let anyPowerCutActive = false;
  for (let i = 0; i < rivals.length; i++) {
    if ((rivals[i].powerCutT ?? 0) > 0) {
      anyPowerCutActive = true;
      break;
    }
  }

  const tools: BlackMarketToolInfo[] = [
    {
      id: 'blood_bait',
      name: 'Blood Bait Orb',
      unlocked: true,
      costLabel: `$${baitCost}`,
      cd: baitCd,
      active: bloodBait.timer > 0,
    },
    {
      id: 'power_cut',
      name: 'Power Cut',
      unlocked: sabotageUnlocked,
      costLabel: `$${powerCutCost}`,
      cd: powerCutCd,
      active: anyPowerCutActive,
    },
    {
      id: 'mimic_crate',
      name: 'Mimic Crate',
      unlocked: sabotageUnlocked,
      costLabel: `${MIMIC_CRATE_COST} 💎`,
      cd: mimicCrateCd,
      active: mimicCrateActive,
    },
  ];

  const pocketSlots: [BmItemId | null, BmItemId | null] = survivor.pocketItems
    ? [survivor.pocketItems[0], survivor.pocketItems[1]]
    : [null, null];
  const hasFreePocket = pocketSlots[0] === null || pocketSlots[1] === null;
  const pocketCatalogItems: DrawerActionItem[] = BM_POCKET_ITEMS.map((item) => {
    const canAfford = survivor.cash >= item.cashCost && survivor.emeralds >= item.emeraldCost;
    const costLabel =
      item.emeraldCost > 0 ? `$${item.cashCost} + ${item.emeraldCost}💎` : `$${item.cashCost}`;
    return {
      id: `bm-buy-${item.id}`,
      title: item.name,
      subtitle: hasFreePocket ? item.desc : 'Pockets full (2/2) — use an item first',
      costLabel,
      enabled: canAfford && hasFreePocket,
      allowInsufficientTap: true,
      command: { type: 'buyBmItem', itemId: item.id },
      icon: item.emeraldCost > 0 ? 'emerald' : 'market',
      tone: item.emeraldCost > 0 ? 'emerald' : 'default',
    };
  });

  return {
    title: 'Black Market Terminal',
    badge: `💎 ${survivor.emeralds} · ${(pocketSlots[0] ? 1 : 0) + (pocketSlots[1] ? 1 : 0)}/2 POCKETS`,
    layout: 'blackMarket',
    items: [
      ...pocketCatalogItems,
      {
        id: 'sell-emerald',
        title: 'Sell 1 Emerald',
        subtitle: `Exchange 1 💎 for +$${sellCash} Cash`,
        costLabel: `+$${sellCash}`,
        enabled: survivor.emeralds >= 1,
        command: { type: 'blackMarketTrade', action: 'sellEmerald' },
        icon: 'emerald',
        tone: 'emerald',
      },
    ],
    blackMarket: {
      emeralds: survivor.emeralds,
      cash: Math.floor(survivor.cash),
      sellCash,
      baitCost,
      baitCd,
      baitActiveRoomId: bloodBait.timer > 0 ? bloodBait.roomId : null,
      baitActiveTimer: Math.max(0, Math.ceil(bloodBait.timer)),
      sabotageUnlocked,
      powerCutCost,
      powerCutCd,
      powerCutDur: POWER_CUT_DURATION,
      mimicCrateCost: MIMIC_CRATE_COST,
      mimicCrateCd,
      mimicCrateActive,
      tools,
      rivals,
      structures,
      unlockCost,
      pocketItems: pocketSlots,
      pocketCatalog: [...BM_POCKET_ITEMS],
    },
  };
}

/**
 * Validates and launches a Blood Bait Orb from the caster's room to a specific alive rival room.
 * Cost starts at $110 (+$40 per subsequent use) with a 25s cooldown.
 * Returns true if the orb was launched, false otherwise.
 */
export function launchBloodBaitOrb(
  survivor: Survivor,
  room: Room | null,
  targetRoomId: number,
  hooks: Pick<
    BlackMarketHooks,
    'audio' | 'spawnParticles' | 'spawnFloat' | 'rooms' | 'survivors' | 'bloodBaitOrbs'
  >,
): boolean {
  if (!room || !room.blackMarketRepaired) return false;
  if (survivor.bloodBaitCd > 0) return false;
  const targetRoom = hooks.rooms[targetRoomId];
  if (!targetRoom || targetRoom.id === room.id || targetRoom.ownerId === null) return false;
  const owner = hooks.survivors.find((s) => s.id === targetRoom.ownerId && s.alive);
  if (!owner) return false;

  const cost = getBloodBaitCost(survivor.bloodBaitUses);
  if (survivor.cash < cost) return false;

  survivor.cash -= cost;
  survivor.bloodBaitUses += 1;
  survivor.bloodBaitCd = Config.BLOOD_BAIT_CD;

  const sx = room.blackMarketPos.x;
  const sy = room.blackMarketPos.y - 18;
  const tx = targetRoom.x + targetRoom.w * 0.5;
  const ty = targetRoom.y + targetRoom.h * 0.48;

  hooks.bloodBaitOrbs.push({
    sx,
    sy,
    tx,
    ty,
    x: sx,
    y: sy,
    t: 0,
    duration: Config.BLOOD_BAIT_ORB_FLIGHT,
    targetRoomId: targetRoom.id,
    targetName: owner.name,
    casterId: survivor.id,
  });

  if (survivor.isPlayer) {
    hooks.audio.play('click');
  }
  hooks.spawnParticles(sx, sy, '#e11d48', 12, 110);
  hooks.spawnFloat(sx, sy - 14, 'BLOOD BAIT!', '#fb7185');
  return true;
}

export function executePowerCut(
  survivor: Survivor,
  room: Room | null,
  targetRoomId: number,
  hooks: Pick<
    BlackMarketHooks,
    | 'audio'
    | 'spawnParticles'
    | 'spawnFloat'
    | 'addShockwave'
    | 'onEventFeed'
    | 'rooms'
    | 'survivors'
    | 'sabotageUnlocked'
  >,
): boolean {
  if (!hooks.sabotageUnlocked || !room || !room.blackMarketRepaired) return false;
  if (survivor.powerCutCd > 0) return false;
  const targetRoom = hooks.rooms[targetRoomId];
  if (!targetRoom || targetRoom.id === room.id || targetRoom.ownerId === null) return false;

  let owner: Survivor | null = null;
  for (let i = 0; i < hooks.survivors.length; i++) {
    const sv = hooks.survivors[i];
    if (sv.id === targetRoom.ownerId && sv.alive) {
      owner = sv;
      break;
    }
  }
  if (!owner) return false;

  const cost = getPowerCutCost(survivor.powerCutUses);
  if (survivor.cash < cost) return false;

  survivor.cash -= cost;
  survivor.powerCutUses += 1;
  survivor.powerCutCd = POWER_CUT_CD;
  targetRoom.powerCutT = POWER_CUT_DURATION;

  const cx = targetRoom.x + targetRoom.w * 0.5;
  const cy = targetRoom.y + targetRoom.h * 0.5;
  if (survivor.isPlayer || owner.isPlayer) {
    hooks.audio.play('click');
  }
  hooks.spawnParticles(cx, cy, '#38bdf8', 14, 110);
  hooks.addShockwave({
    x: cx,
    y: cy,
    r: 12,
    maxR: 96,
    col: '#38bdf8',
    a: 0.9,
  });
  hooks.spawnFloat(cx, cy - 20, `POWER CUT ${POWER_CUT_DURATION}s!`, '#38bdf8');
  hooks.onEventFeed?.(
    `${survivor.name} triggered POWER CUT on ${owner.name}'s room (${POWER_CUT_DURATION}s)!`,
    'warn',
  );
  return true;
}

export function deployMimicCrate(
  survivor: Survivor,
  room: Room | null,
  x: number | undefined,
  y: number | undefined,
  hooks: Pick<
    BlackMarketHooks,
    | 'audio'
    | 'spawnParticles'
    | 'spawnFloat'
    | 'onEventFeed'
    | 'sabotageUnlocked'
    | 'mimicCrates'
    | 'nextMimicCrateId'
  >,
): boolean {
  if (!hooks.sabotageUnlocked || !room || !room.blackMarketRepaired) return false;
  if (!hooks.mimicCrates || !hooks.nextMimicCrateId) return false;
  if (survivor.mimicCrateCd > 0 || survivor.emeralds < MIMIC_CRATE_COST) return false;

  for (let i = 0; i < hooks.mimicCrates.length; i++) {
    if (hooks.mimicCrates[i].ownerId === survivor.id) {
      return false;
    }
  }

  let px = x;
  let py = y;
  if (px === undefined || py === undefined) {
    let chosen = MIMIC_CORRIDOR_SPOTS[0];
    for (let si = 0; si < MIMIC_CORRIDOR_SPOTS.length; si++) {
      const spot = MIMIC_CORRIDOR_SPOTS[si];
      let occupied = false;
      for (let ci = 0; ci < hooks.mimicCrates.length; ci++) {
        if (Math.hypot(hooks.mimicCrates[ci].x - spot.x, hooks.mimicCrates[ci].y - spot.y) < 40) {
          occupied = true;
          break;
        }
      }
      if (!occupied) {
        chosen = spot;
        break;
      }
    }
    px = chosen.x;
    py = chosen.y;
  }

  survivor.emeralds -= MIMIC_CRATE_COST;
  survivor.mimicCrateCd = MIMIC_CRATE_CD;
  hooks.mimicCrates.push({
    id: hooks.nextMimicCrateId(),
    ownerId: survivor.id,
    x: px,
    y: py,
  });

  if (survivor.isPlayer) {
    hooks.audio.play('build');
  }
  hooks.spawnParticles(px, py, '#f59e0b', 10, 85);
  hooks.spawnFloat(px, py - 22, 'MIMIC CRATE SET!', '#fbbf24');
  hooks.onEventFeed?.(`${survivor.name} planted a Mimic Crate in the corridor!`, 'warn');
  return true;
}

export function buyBlackMarketPocketItem(
  survivor: Survivor,
  room: Room | null,
  itemId: BmItemId,
  explicitSlot: 0 | 1 | undefined,
  hooks: BlackMarketHooks,
): boolean {
  if (!survivor.alive || !room || !room.blackMarketRepaired) return false;
  const item = getBmItemById(itemId);
  if (!item) return false;

  const slots = ensurePocketSlots(survivor);
  let targetSlot: 0 | 1 | null = null;
  if (explicitSlot !== undefined) {
    if (slots[explicitSlot] === null) targetSlot = explicitSlot;
  } else if (slots[0] === null) {
    targetSlot = 0;
  } else if (slots[1] === null) {
    targetSlot = 1;
  }

  if (targetSlot === null) {
    if (survivor.isPlayer) {
      hooks.audio.play('click', 0.6);
      hooks.spawnFloat(survivor.x, survivor.y - 26, 'POCKETS FULL (2/2)', '#fb7185');
      hooks.onEventFeed?.('Both pocket slots are full (2/2)!', 'warn');
    }
    return false;
  }

  if (survivor.cash < item.cashCost || survivor.emeralds < item.emeraldCost) {
    if (survivor.isPlayer) {
      hooks.audio.play('click', 0.6);
      const missing =
        survivor.emeralds < item.emeraldCost
          ? `NEED ${item.emeraldCost}💎`
          : `NEED $${item.cashCost}`;
      hooks.spawnFloat(survivor.x, survivor.y - 26, missing, '#fbbf24');
    }
    return false;
  }

  survivor.cash -= item.cashCost;
  survivor.emeralds -= item.emeraldCost;
  slots[targetSlot] = item.id;

  if (survivor.isPlayer) {
    hooks.audio.play('build');
    hooks.onEventFeed?.(`Bought ${item.name} → Pocket ${targetSlot + 1}`, 'info');
  }
  hooks.spawnParticles(room.blackMarketPos.x, room.blackMarketPos.y - 6, item.accent, 10, 95);
  hooks.spawnFloat(survivor.x, survivor.y - 26, `${item.name.toUpperCase()}`, item.accent);
  hooks.onForceHudSync?.();
  return true;
}

export function triggerPocketItem(
  survivor: Survivor,
  room: Room | null,
  slot: 0 | 1,
  targetX: number | undefined,
  targetY: number | undefined,
  hooks: BlackMarketHooks,
): boolean {
  if (!survivor.alive) return false;
  const slots = ensurePocketSlots(survivor);
  const itemId = slots[slot];
  if (!itemId) return false;

  const nextId = hooks.nextBmEntityId ?? (() => Math.floor(Math.random() * 1e9));
  slots[slot] = null;

  switch (itemId) {
    case 'blood_grenade': {
      const ang = Number.isFinite(survivor.aimAngle)
        ? survivor.aimAngle
        : survivor.facing >= 0
          ? 0
          : Math.PI;
      let tx = targetX ?? survivor.x + Math.cos(ang) * 120;
      let ty = targetY ?? survivor.y + Math.sin(ang) * 120;
      const dist = Math.hypot(tx - survivor.x, ty - survivor.y);
      if (dist > 165) {
        tx = survivor.x + ((tx - survivor.x) / dist) * 165;
        ty = survivor.y + ((ty - survivor.y) / dist) * 165;
      }
      hooks.activeBloodGrenades?.push({
        id: nextId(),
        ownerId: survivor.id,
        sx: survivor.x,
        sy: survivor.y - 10,
        tx,
        ty,
        x: survivor.x,
        y: survivor.y - 10,
        flightT: 0,
        flightDur: 0.34,
        landed: false,
        lureT: BM_BLOOD_GRENADE_LURE_DUR,
        maxLureT: BM_BLOOD_GRENADE_LURE_DUR,
        lureRadius: BM_BLOOD_GRENADE_LURE_RADIUS,
        blastRadius: BM_BLOOD_GRENADE_BLAST_RADIUS,
        blastDmg: BM_BLOOD_GRENADE_BLAST_DMG,
        pulseAcc: 0,
      });
      if (survivor.isPlayer) {
        hooks.audio.play('click', 0.85);
        hooks.onEventFeed?.('Blood Grenade thrown! Luring zombies for 5s...', 'info');
      }
      hooks.spawnParticles(survivor.x, survivor.y - 10, '#ef4444', 8, 90);
      hooks.spawnFloat(survivor.x, survivor.y - 26, 'BLOOD GRENADE!', '#ef4444');
      break;
    }

    case 'cursed_bear_trap': {
      let px = targetX;
      let py = targetY;
      if (px === undefined || py === undefined) {
        const insideOwn =
          room !== null &&
          survivor.x >= room.x &&
          survivor.x <= room.x + room.w &&
          survivor.y >= room.y &&
          survivor.y <= room.y + room.h;
        if (insideOwn && room) {
          // Place right behind room door threshold
          const inward = room.side === 'left' ? -18 : 18;
          px = room.door.x + inward;
          py = room.door.y;
        } else {
          px = survivor.x;
          py = survivor.y;
        }
      }
      hooks.activeBearTraps?.push({
        id: nextId(),
        ownerId: survivor.id,
        x: px,
        y: py,
        armDelay: 0.25,
        armed: false,
        rootDur: BM_BEAR_TRAP_ROOT_DUR,
        vulnMult: BM_BEAR_TRAP_VULN_MULT,
      });
      if (survivor.isPlayer) {
        hooks.audio.play('build', 0.85);
        hooks.onEventFeed?.('Cursed Bear Trap placed!', 'info');
      }
      hooks.spawnParticles(px, py, '#f59e0b', 10, 75);
      hooks.spawnFloat(px, py - 22, 'BEAR TRAP SET!', '#f59e0b');
      break;
    }

    case 'black_heart_syringe': {
      survivor.syringeBuffT = BM_SYRINGE_DUR;
      survivor.syringeCrashPending = true;
      if ((survivor.dodgeCd ?? 0) > 0) {
        survivor.dodgeCd = (survivor.dodgeCd ?? 0) * BM_SYRINGE_DODGE_CD_MULT;
      }
      if (survivor.isPlayer) {
        hooks.audio.play('perfectDodge', 0.85);
        hooks.onEventFeed?.('Black Heart Syringe active: +45% speed & half Dodge CD (8s)!', 'info');
      }
      hooks.addShockwave({
        x: survivor.x,
        y: survivor.y - 8,
        r: 8,
        maxR: 64,
        col: '#c084fc',
        a: 0.9,
      });
      hooks.spawnParticles(survivor.x, survivor.y - 8, '#c084fc', 14, 120);
      hooks.spawnFloat(survivor.x, survivor.y - 30, 'BLACK HEART +45% SPD (8s)!', '#c084fc');
      break;
    }

    case 'flare': {
      const fx = targetX ?? survivor.x;
      const fy = targetY ?? survivor.y;
      hooks.activeFlares?.push({
        id: nextId(),
        ownerId: survivor.id,
        x: fx,
        y: fy,
        timer: BM_FLARE_DUR,
        duration: BM_FLARE_DUR,
        radius: BM_FLARE_RADIUS,
        countersLanternWraith: true,
      });
      if (survivor.isPlayer) {
        hooks.audio.play('build', 0.8);
        hooks.onEventFeed?.('Flare deployed! Bright light zone active (18s).', 'info');
      }
      hooks.addShockwave({
        x: fx,
        y: fy,
        r: 10,
        maxR: 96,
        col: '#fbbf24',
        a: 0.92,
      });
      hooks.spawnParticles(fx, fy, '#fde047', 16, 115);
      hooks.spawnFloat(fx, fy - 24, 'FLARE LIT (18s)!', '#fde047');
      break;
    }

    case 'all_seeing_pulse': {
      survivor.allSeeingPulseT = BM_ALL_SEEING_PULSE_DUR;
      if (survivor.isPlayer) {
        hooks.audio.play('slotUnlock', 0.9);
        hooks.onEventFeed?.('All-Seeing Pulse active: full-map enemy reveal (12s)!', 'info');
      }
      hooks.addShockwave({
        x: survivor.x,
        y: survivor.y - 8,
        r: 12,
        maxR: 260,
        col: '#38bdf8',
        a: 0.95,
      });
      hooks.spawnParticles(survivor.x, survivor.y - 8, '#38bdf8', 14, 130);
      hooks.spawnFloat(survivor.x, survivor.y - 30, 'ALL-SEEING PULSE (12s)!', '#38bdf8');
      break;
    }

    case 'sound_decoy': {
      const dx = targetX ?? survivor.x;
      const dy = targetY ?? survivor.y;
      hooks.activeSoundDecoys?.push({
        id: nextId(),
        ownerId: survivor.id,
        x: dx,
        y: dy,
        timer: BM_SOUND_DECOY_DUR,
        duration: BM_SOUND_DECOY_DUR,
        pulseAcc: 0,
      });
      hooks.emitNoiseRipple?.(dx, dy, 340, '#2dd4bf', survivor.id);
      if (survivor.isPlayer) {
        hooks.audio.play('click', 0.9);
        hooks.onEventFeed?.('Sound Decoy active! Pulling Main Boss for 10s.', 'info');
      }
      hooks.addShockwave({
        x: dx,
        y: dy,
        r: 10,
        maxR: 120,
        col: '#2dd4bf',
        a: 0.9,
      });
      hooks.spawnParticles(dx, dy, '#2dd4bf', 12, 95);
      hooks.spawnFloat(dx, dy - 24, 'SOUND DECOY (10s)!', '#2dd4bf');
      break;
    }
  }

  hooks.onForceHudSync?.();
  return true;
}

export function isPointInFlareLight(
  x: number,
  y: number,
  flares: readonly ActiveFlareZone[],
): boolean {
  for (let i = 0; i < flares.length; i++) {
    const f = flares[i];
    if (f.timer <= 0) continue;
    const dx = x - f.x;
    const dy = y - f.y;
    if (dx * dx + dy * dy <= f.radius * f.radius) return true;
  }
  return false;
}

/**
 * Updates all 6 active Black Market pocket item world entities & survivor buffs/side-effects:
 * - Blood Grenade 5s zombie lure + 260 AoE blast
 * - Cursed Bear Trap trigger (3.5s root + 35% damage vulnerability on Boss or monster)
 * - Black Heart Syringe 8s buff expiry -> -15 HP (min 1 HP) + 2s vision blur flag
 * - Flare 18s light zones, All-Seeing Pulse 12s timer, Sound Decoy 10s acoustic pulse
 */
export function updateBlackMarketConsumables(dt: number, hooks: BlackMarketHooks): void {
  // 1. Blood Grenades (arc flight -> 5s Priority-1 zombie AI taunt -> 260 AoE detonation)
  if (hooks.activeBloodGrenades) {
    for (let i = hooks.activeBloodGrenades.length - 1; i >= 0; i--) {
      const g = hooks.activeBloodGrenades[i];
      if (!g.landed) {
        g.flightT += dt;
        const u = Math.min(1, g.flightT / Math.max(0.05, g.flightDur));
        g.x = g.sx + (g.tx - g.sx) * u;
        g.y = g.sy + (g.ty - g.sy) * u;
        if (Math.random() < 0.65) {
          const arcZ = Math.sin(u * Math.PI) * 52;
          hooks.spawnParticles(g.x, g.y - arcZ, '#ef4444', 1, 35);
        }
        if (u >= 1) {
          g.landed = true;
          hooks.addShockwave({
            x: g.x,
            y: g.y,
            r: 8,
            maxR: 68,
            col: '#ef4444',
            a: 0.88,
          });
          hooks.emitNoiseRipple?.(g.x, g.y, g.lureRadius, '#ef4444', 'decoy');
        }
        continue;
      }

      g.lureT = Math.max(0, g.lureT - dt);
      g.pulseAcc += dt;
      if (g.pulseAcc >= 0.7) {
        g.pulseAcc -= 0.7;
        hooks.addShockwave({
          x: g.x,
          y: g.y,
          r: 8,
          maxR: 78,
          col: '#ef4444',
          a: 0.65,
        });
        hooks.emitNoiseRipple?.(g.x, g.y, g.lureRadius, '#ef4444', 'decoy');
      }

      if (g.lureT <= 0) {
        // Detonate for 260 AoE damage!
        const owner = hooks.survivors.find((sv) => sv.id === g.ownerId);
        const fromPlayer = Boolean(owner?.isPlayer);
        hooks.audio.play('breach', 0.95);
        hooks.addShake(8.5);
        hooks.addShockwave({
          x: g.x,
          y: g.y,
          r: 14,
          maxR: g.blastRadius,
          col: '#ef4444',
          a: 0.98,
        });
        hooks.spawnParticles(g.x, g.y, '#ef4444', 22, 165);
        hooks.spawnParticles(g.x, g.y, '#fbbf24', 10, 130);
        hooks.spawnFloat(g.x, g.y - 26, `BLOOD BLAST ${g.blastDmg}!`, '#ef4444');

        if (hooks.zombies && hooks.applyDamageToZombie) {
          for (let zi = 0; zi < hooks.zombies.length; zi++) {
            const z = hooks.zombies[zi];
            if (!z.alive || z.hp <= 0) continue;
            const dx = z.x - g.x;
            const dy = z.y - g.y;
            const d = Math.hypot(dx, dy);
            if (d <= g.blastRadius + z.radius) {
              const kd = Math.max(1, d);
              hooks.applyDamageToZombie(
                z,
                g.blastDmg,
                g.ownerId,
                (dx / kd) * 26,
                (dy / kd) * 26,
                'other',
              );
            }
          }
        }

        const m = hooks.monster;
        if (m && m.hp > 0 && hooks.applyDamageToMonster) {
          const md = Math.hypot(m.x - g.x, m.y - g.y);
          if (md <= g.blastRadius + m.radius) {
            const kd = Math.max(1, md);
            hooks.applyDamageToMonster(g.blastDmg, fromPlayer, {
              knockbackX: ((m.x - g.x) / kd) * 16,
              knockbackY: ((m.y - g.y) / kd) * 16,
              particleCol: '#ef4444',
            });
          }
        }

        hooks.activeBloodGrenades.splice(i, 1);
      }
    }
  }
  // Sync Priority-1 Blood Grenade AI taunt across all living Zone 1 zombies (no conflicting artificial pull)
  syncBloodGrenadeTaunts(hooks.activeBloodGrenades, hooks.zombies);

  // 2. Cursed Bear Traps (arm -> snap Boss or Zombie for 3.5s root & +35% damage taken!)
  if (hooks.activeBearTraps) {
    for (let i = hooks.activeBearTraps.length - 1; i >= 0; i--) {
      const trap = hooks.activeBearTraps[i];
      if (!trap.armed) {
        trap.armDelay = Math.max(0, trap.armDelay - dt);
        if (trap.armDelay <= 0) trap.armed = true;
        continue;
      }

      let snapped = false;
      const m = hooks.monster;
      if (m && m.hp > 0 && Math.hypot(m.x - trap.x, m.y - trap.y) <= m.radius + 18) {
        m.bearTrapRootT = Math.max(m.bearTrapRootT ?? 0, trap.rootDur);
        m.bearTrapVulnT = Math.max(m.bearTrapVulnT ?? 0, trap.rootDur);
        m.stunT = Math.max(m.stunT, trap.rootDur);
        m.vx = 0;
        m.vy = 0;
        snapped = true;
        hooks.audio.play('bang', 0.95);
        hooks.addShake(6.0);
        hooks.addShockwave({
          x: trap.x,
          y: trap.y,
          r: 10,
          maxR: 72,
          col: '#f59e0b',
          a: 0.95,
        });
        hooks.spawnParticles(trap.x, trap.y, '#f59e0b', 16, 130);
        hooks.spawnFloat(m.x, m.y - 38, 'BEAR TRAP! ROOTED 3.5s (+35% DMG)', '#f59e0b');
        hooks.onEventFeed?.('Main Boss snared in Cursed Bear Trap (3.5s root · +35% dmg)!', 'info');
      } else if (hooks.zombies) {
        for (let zi = 0; zi < hooks.zombies.length; zi++) {
          const z = hooks.zombies[zi];
          if (!z.alive || z.hp <= 0) continue;
          if (Math.hypot(z.x - trap.x, z.y - trap.y) <= z.radius + 18) {
            z.bearTrapRootT = Math.max(z.bearTrapRootT ?? 0, trap.rootDur);
            z.bearTrapVulnT = Math.max(z.bearTrapVulnT ?? 0, trap.rootDur);
            z.stunT = Math.max(z.stunT ?? 0, trap.rootDur);
            snapped = true;
            hooks.audio.play('bang', 0.8);
            hooks.addShockwave({
              x: trap.x,
              y: trap.y,
              r: 8,
              maxR: 56,
              col: '#f59e0b',
              a: 0.9,
            });
            hooks.spawnParticles(trap.x, trap.y, '#f59e0b', 12, 110);
            hooks.spawnFloat(z.x, z.y - 28, 'TRAPPED 3.5s (+35% DMG)', '#f59e0b');
            break;
          }
        }
      }

      if (snapped) {
        hooks.activeBearTraps.splice(i, 1);
      }
    }
  }

  // 3. Flares (18s bright light zones)
  if (hooks.activeFlares) {
    for (let i = hooks.activeFlares.length - 1; i >= 0; i--) {
      const f = hooks.activeFlares[i];
      f.timer = Math.max(0, f.timer - dt);
      if (Math.random() < 0.25) {
        hooks.spawnParticles(f.x, f.y - 4, '#fde047', 1, 32);
      }
      if (f.timer <= 0) {
        hooks.activeFlares.splice(i, 1);
      }
    }
  }

  // 4. Sound Decoys (10s Boss lure acoustic pulse)
  if (hooks.activeSoundDecoys) {
    for (let i = hooks.activeSoundDecoys.length - 1; i >= 0; i--) {
      const d = hooks.activeSoundDecoys[i];
      d.timer = Math.max(0, d.timer - dt);
      d.pulseAcc += dt;
      if (d.pulseAcc >= 0.95) {
        d.pulseAcc -= 0.95;
        hooks.emitNoiseRipple?.(d.x, d.y, 330, '#2dd4bf', d.ownerId);
        hooks.addShockwave({
          x: d.x,
          y: d.y,
          r: 8,
          maxR: 86,
          col: '#2dd4bf',
          a: 0.72,
        });
      }
      if (d.timer <= 0) {
        hooks.activeSoundDecoys.splice(i, 1);
      }
    }
  }

  // 5. Survivor Black Heart Syringe buff/crash & All-Seeing Pulse / Vision Blur decay
  for (let si = 0; si < hooks.survivors.length; si++) {
    const s = hooks.survivors[si];
    if (!s.alive) continue;
    if ((s.visionBlurT ?? 0) > 0) {
      s.visionBlurT = Math.max(0, (s.visionBlurT ?? 0) - dt);
    }
    if ((s.allSeeingPulseT ?? 0) > 0) {
      s.allSeeingPulseT = Math.max(0, (s.allSeeingPulseT ?? 0) - dt);
    }
    if ((s.syringeBuffT ?? 0) > 0) {
      s.syringeBuffT = Math.max(0, (s.syringeBuffT ?? 0) - dt);
      if ((s.syringeBuffT ?? 0) <= 0 && s.syringeCrashPending) {
        s.syringeCrashPending = false;
        // Strict side effect: -15 HP (non-lethal, min 1 HP) + 2s vision blur flag
        s.hp = Math.max(1, s.hp - BM_SYRINGE_CRASH_DMG);
        s.hitT = Math.max(s.hitT, 0.28);
        s.visionBlurT = Math.max(s.visionBlurT ?? 0, BM_SYRINGE_BLUR_DUR);
        hooks.spawnParticles(s.x, s.y - 8, '#c084fc', 10, 95);
        if (s.isPlayer) {
          hooks.audio.play('bang', 0.6);
          hooks.spawnFloat(s.x, s.y - 30, `SYRINGE CRASH! -${BM_SYRINGE_CRASH_DMG} HP · BLUR`, '#f43f5e');
          hooks.onEventFeed?.('Black Heart Syringe wore off: -15 HP & 2s vision blur!', 'warn');
          hooks.onForceHudSync?.();
        }
      }
    }
  }

  // 6. Decay Bear Trap root & vulnerability timers on Boss & Zombies
  const m = hooks.monster;
  if (m) {
    if ((m.bearTrapRootT ?? 0) > 0) m.bearTrapRootT = Math.max(0, (m.bearTrapRootT ?? 0) - dt);
    if ((m.bearTrapVulnT ?? 0) > 0) m.bearTrapVulnT = Math.max(0, (m.bearTrapVulnT ?? 0) - dt);
  }
  if (hooks.zombies) {
    for (let zi = 0; zi < hooks.zombies.length; zi++) {
      const z = hooks.zombies[zi];
      if ((z.bearTrapRootT ?? 0) > 0) z.bearTrapRootT = Math.max(0, (z.bearTrapRootT ?? 0) - dt);
      if ((z.bearTrapVulnT ?? 0) > 0) z.bearTrapVulnT = Math.max(0, (z.bearTrapVulnT ?? 0) - dt);
    }
  }
}

export interface DecoyNavCache {
  path: Vec2[];
  repathT: number;
  decoyId: number | null;
}

/**
 * Strongly lures the AI Main Boss toward the nearest active Sound Decoy for its full 10s duration.
 */
export function steerMonsterToSoundDecoy(
  dt: number,
  m: Monster,
  decoys: readonly ActiveSoundDecoy[],
  rooms: readonly Room[],
  nav: GridNav,
  cache: DecoyNavCache,
): boolean {
  if (m.isPlayer || m.hp <= 0 || m.stunT > 0 || (m.bearTrapRootT ?? 0) > 0) return false;
  if (decoys.length === 0) {
    cache.path = [];
    cache.decoyId = null;
    return false;
  }

  let best: ActiveSoundDecoy | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < decoys.length; i++) {
    const d = decoys[i];
    if (d.timer <= 0) continue;
    const dist = Math.hypot(d.x - m.x, d.y - m.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  if (!best) return false;

  const monsterInForest = isPointInForest(m.x, m.y);
  const decoyInForest = isPointInForest(best.x, best.y);
  if (monsterInForest !== decoyInForest) {
    cache.path = [];
    const gate = pickBestTransitionGate(m.x, m.y, best.x, best.y);
    const gx = decoyInForest ? gate.outsideX : gate.insideX;
    const gy = decoyInForest ? gate.outsideY : gate.insideY;
    const gdx = gx - m.x;
    const gdy = gy - m.y;
    const gd = Math.max(0.001, Math.hypot(gdx, gdy));
    m.vx = gdx / gd;
    m.vy = gdy / gd;
    if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
    return true;
  }

  if (bestDist <= 22) {
    m.vx = 0;
    m.vy = 0;
    return true;
  }

  if (!decoyInForest) {
    cache.repathT -= dt;
    if (cache.decoyId !== best.id || cache.path.length === 0 || cache.repathT <= 0) {
      cache.decoyId = best.id;
      cache.repathT = 0.45;
      cache.path = nav.findPath(m.x, m.y, best.x, best.y, rooms, m, true);
    }
    while (cache.path.length > 0 && Math.hypot(cache.path[0].x - m.x, cache.path[0].y - m.y) < 14) {
      cache.path.shift();
    }
    if (cache.path.length > 0) {
      const wp = cache.path[0];
      const dx = wp.x - m.x;
      const dy = wp.y - m.y;
      const d = Math.max(0.001, Math.hypot(dx, dy));
      m.vx = dx / d;
      m.vy = dy / d;
      if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
      return true;
    }
  }

  m.vx = (best.x - m.x) / Math.max(1, bestDist);
  m.vy = (best.y - m.y) / Math.max(1, bestDist);
  if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
  return true;
}

/**
 * Executes Black Market commands (unlock $60, buy/use 2-slot pocket items, sell emerald, Blood Bait, sabotage).
 * Returns true if the command was handled.
 */
export function executeBlackMarketCommand(
  cmd: GameCommand,
  survivor: Survivor,
  room: Room | null,
  hooks: BlackMarketHooks,
): boolean {
  if (cmd.type === 'repairBlackMarket' || cmd.type === 'unlockBlackMarket') {
    if (!room || room.blackMarketRepaired) return true;
    const cost = getBlackMarketUnlockCost(hooks.unlockFeeMult ?? 1);
    if (survivor.cash < cost) {
      if (survivor.isPlayer) {
        hooks.audio.play('click', 0.6);
        hooks.spawnFloat(room.blackMarketPos.x, room.blackMarketPos.y - 24, `NEED $${cost}`, '#fbbf24');
      }
      return true;
    }

    survivor.cash -= cost;
    room.blackMarketRepaired = true;
    if (survivor.isPlayer) {
      hooks.audio.play('build');
      hooks.onEventFeed?.(`Black Market unlocked for $${cost}!`, 'info');
    }
    hooks.spawnParticles(room.blackMarketPos.x, room.blackMarketPos.y - 6, '#34d399', 16, 115);
    hooks.spawnParticles(room.blackMarketPos.x, room.blackMarketPos.y - 10, '#a7f3d0', 8, 80);
    hooks.spawnFloat(room.blackMarketPos.x, room.blackMarketPos.y - 24, 'MARKET UNLOCKED!', '#34d399');
    hooks.onForceHudSync?.();
    return true;
  }

  if (cmd.type === 'buyBmItem') {
    buyBlackMarketPocketItem(survivor, room, cmd.itemId, cmd.slot, hooks);
    return true;
  }

  if (cmd.type === 'usePocketItem') {
    triggerPocketItem(survivor, room, cmd.slot, cmd.x, cmd.y, hooks);
    return true;
  }

  if (cmd.type === 'blackMarketTrade' && cmd.action === 'sellEmerald') {
    if (!room || !room.blackMarketRepaired) return true;
    if (survivor.emeralds < 1) return true;

    const payout = Config.EMERALD_SELL_CASH;
    survivor.emeralds -= 1;
    survivor.cash += payout;
    if (survivor.isPlayer) {
      hooks.addPlayerCashStat(payout);
      hooks.audio.play('cash');
      hooks.onEventFeed?.(`Sold 1 💎 Emerald for +$${payout} Cash!`, 'info');
    }
    hooks.spawnParticles(room.blackMarketPos.x, room.blackMarketPos.y - 8, '#4ade80', 12, 95);
    hooks.spawnParticles(room.blackMarketPos.x, room.blackMarketPos.y - 8, '#fde047', 6, 85);
    hooks.spawnFloat(room.blackMarketPos.x, room.blackMarketPos.y - 24, `+$${payout} CASH`, '#4ade80');
    return true;
  }

  if (cmd.type === 'throwBloodBait') {
    launchBloodBaitOrb(survivor, room, cmd.targetRoomId, hooks);
    return true;
  }

  if (cmd.type === 'sabotagePowerCut') {
    executePowerCut(survivor, room, cmd.targetRoomId, hooks);
    return true;
  }

  if (cmd.type === 'sabotageMimicCrate') {
    deployMimicCrate(survivor, room, cmd.x, cmd.y, hooks);
    return true;
  }

  return false;
}

/**
 * Updates arcing Blood Bait Orbs in flight and ticks active Blood Bait duration.
 * On orb impact: splashes target room, activates 16s bait, and triggers immediate Monster roar.
 */
export function updateBloodBaitSystem(
  dt: number,
  orbs: BloodBaitOrb[],
  bloodBait: BloodBaitState,
  monster: Monster | null,
  rooms: readonly Room[],
  survivors: readonly Survivor[],
  hooks: Pick<
    BlackMarketHooks,
    'audio' | 'spawnParticles' | 'spawnFloat' | 'addShockwave' | 'addShake' | 'onEventFeed'
  >,
): boolean {
  let activatedImpact = false;

  // 1. Flight of arcing crimson Blood Bait Orbs
  for (let i = orbs.length - 1; i >= 0; i--) {
    const orb = orbs[i];
    orb.t += dt;
    const u = Math.min(1, orb.t / Math.max(0.05, orb.duration));
    orb.x = orb.sx + (orb.tx - orb.sx) * u;
    orb.y = orb.sy + (orb.ty - orb.sy) * u;

    if (Math.random() < 0.65) {
      const arcZ = Math.sin(u * Math.PI) * 95;
      hooks.spawnParticles(orb.x, orb.y - arcZ, '#f43f5e', 1, 38);
    }

    if (u >= 1) {
      orbs.splice(i, 1);
      const rm = rooms[orb.targetRoomId];
      const ownerAlive = Boolean(
        rm && rm.ownerId !== null && survivors.some((s) => s.id === rm.ownerId && s.alive),
      );
      hooks.spawnParticles(orb.tx, orb.ty, '#e11d48', 18, 130);
      hooks.spawnParticles(orb.tx, orb.ty, '#fda4af', 8, 90);
      hooks.addShockwave({
        x: orb.tx,
        y: orb.ty,
        r: 12,
        maxR: 110,
        col: '#e11d48',
        a: 0.95,
      });
      hooks.spawnFloat(orb.tx, orb.ty - 20, 'BLOOD BAIT!', '#fb7185');
      hooks.addShake(6.5);

      if (ownerAlive) {
        bloodBait.roomId = orb.targetRoomId;
        bloodBait.timer = Config.BLOOD_BAIT_DURATION;
        bloodBait.duration = Config.BLOOD_BAIT_DURATION;
        bloodBait.targetName = orb.targetName;
        activatedImpact = true;

        hooks.onEventFeed?.(`BLOOD BAIT THROWN AT ${orb.targetName}'s ROOM!`, 'danger');

        // Monster immediately roars and drops current target
        if (monster && monster.hp > 0) {
          monster.roarT = Math.max(monster.roarT, 0.65);
          hooks.audio.play('roar', 0.95);
          hooks.addShockwave({
            x: monster.x,
            y: monster.y,
            r: 14,
            maxR: 140,
            col: '#e11d48',
            a: 0.92,
          });
          hooks.spawnFloat(monster.x, monster.y - 38, 'BAITED!', '#fb7185');
        }
      }
    }
  }

  // 2. Active Blood Bait timer & validity check
  if (bloodBait.timer > 0 && bloodBait.roomId !== null) {
    bloodBait.timer = Math.max(0, bloodBait.timer - dt);
    const rm = rooms[bloodBait.roomId];
    const ownerAlive = Boolean(
      rm && rm.ownerId !== null && survivors.some((s) => s.id === rm.ownerId && s.alive),
    );
    if (bloodBait.timer <= 0 || !ownerAlive) {
      bloodBait.roomId = null;
      bloodBait.timer = 0;
      bloodBait.targetName = '';
    }
  }

  return activatedImpact;
}

export interface BaitNavCache {
  path: Vec2[];
  repathT: number;
  roomId: number | null;
}

/**
 * Relentlessly overrides AI Monster steering toward ONLY the Blood-Baited rival room during NIGHT
 * (yields whenever an exposed survivor is in the open via m.hunterChaseActive).
 * Zero modifications to bots.ts required.
 */
export function steerMonsterToBaitedRoom(
  dt: number,
  m: Monster,
  rooms: readonly Room[],
  survivors: readonly Survivor[],
  bloodBait: BloodBaitState,
  nav: GridNav,
  cache: BaitNavCache,
): boolean {
  if (m.isPlayer || m.hunterChaseActive) return false;
  if (bloodBait.roomId === null || bloodBait.timer <= 0) {
    cache.path = [];
    cache.roomId = null;
    return false;
  }

  const rm = rooms[bloodBait.roomId];
  if (!rm || rm.ownerId === null) return false;
  const owner = survivors.find((s) => s.id === rm.ownerId && s.alive);
  if (!owner) return false;

  const tx = rm.doorBroken ? owner.x : rm.door.outX;
  const ty = rm.doorBroken ? owner.y : rm.door.outY;

  // If Monster is currently out in any wing of the 3-sided Cursed Forest, cross back through the nearest gate
  if (isPointInForest(m.x, m.y)) {
    cache.path = [];
    const gate = pickBestTransitionGate(m.x, m.y, tx, ty);
    const gdx = gate.insideX - m.x;
    const gdy = gate.insideY - m.y;
    const gd = Math.max(0.001, Math.hypot(gdx, gdy));
    m.vx = gdx / gd;
    m.vy = gdy / gd;
    if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
    return true;
  }

  const distTarget = Math.hypot(tx - m.x, ty - m.y);
  if (!rm.doorBroken && distTarget <= 18) {
    m.vx = 0;
    m.vy = 0;
    m.facing = rm.door.x >= m.x ? 1 : -1;
    if (m.skills.frenzy.cd <= 0 && m.skills.frenzy.act <= 0) {
      m.skills.frenzy.cd = Config.SKILLS.frenzy.cd;
      m.skills.frenzy.act = Config.SKILLS.frenzy.dur;
    }
    return true;
  }

  cache.repathT -= dt;
  if (cache.roomId !== rm.id || cache.path.length === 0 || cache.repathT <= 0) {
    cache.roomId = rm.id;
    cache.repathT = 0.4;
    cache.path = nav.findPath(m.x, m.y, tx, ty, rooms, m, true);
  }

  while (cache.path.length > 0 && Math.hypot(cache.path[0].x - m.x, cache.path[0].y - m.y) < 14) {
    cache.path.shift();
  }

  if (cache.path.length > 0) {
    const wp = cache.path[0];
    const dx = wp.x - m.x;
    const dy = wp.y - m.y;
    const d = Math.max(0.001, Math.hypot(dx, dy));
    m.vx = dx / d;
    m.vy = dy / d;
    if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
    return true;
  }

  if (distTarget > 4) {
    m.vx = (tx - m.x) / distTarget;
    m.vy = (ty - m.y) / distTarget;
    if (Math.abs(m.vx) > 0.1) m.facing = m.vx > 0 ? 1 : -1;
  } else {
    m.vx = 0;
    m.vy = 0;
  }
  return true;
}

/**
 * Applies Structure Mutation on-hit combat effects when a mutated Turret or Frost Coil damages the Monster.
 * Returns the final primary hit damage (adjusted for Executioner 2.2x crits).
 */
export function applyMutationOnMonsterHit(
  mutation: MutationTrait | null | undefined,
  baseDamage: number,
  monster: Monster,
  owner: Survivor | null,
  building: Building | null,
  hooks: MutationHitHooks,
  rng: () => number = Math.random,
): number {
  if (!mutation || monster.hp <= 0) return baseDamage;

  let finalDmg = baseDamage;
  const fromPlayer = Boolean(owner?.isPlayer);

  switch (mutation) {
    case 'inferno': {
      monster.burnT = Math.max(monster.burnT, Config.MUTATION_INFERNO_DUR);
      monster.burnDps = Config.MUTATION_INFERNO_DPS;
      monster.burnFromPlayer = monster.burnFromPlayer || fromPlayer;
      hooks.spawnParticles(monster.x, monster.y - 14, '#fb923c', 4, 85);
      break;
    }
    case 'cryo': {
      monster.slowPct = Math.max(monster.slowPct, Config.MUTATION_CRYO_SLOW);
      monster.slowT = Math.max(monster.slowT, Config.MUTATION_CRYO_DUR);
      hooks.spawnParticles(monster.x, monster.y - 14, '#7dd3fc', 4, 72);
      break;
    }
    case 'volt': {
      if (building) {
        building.voltHits = (building.voltHits ?? 0) + 1;
        if (building.voltHits % Config.MUTATION_VOLT_EVERY === 0) {
          hooks.applyDamageToMonster(Config.MUTATION_VOLT_DMG, fromPlayer, {
            particleCol: '#facc15',
          });
          monster.stunT = Math.max(monster.stunT, Config.MUTATION_VOLT_STUN);
          monster.voltFxT = 0.28;
          hooks.addShockwave({
            x: monster.x,
            y: monster.y - 12,
            r: 8,
            maxR: 46,
            col: '#facc15',
            a: 0.9,
          });
          hooks.spawnParticles(monster.x, monster.y - 14, '#fef08a', 9, 115);
          hooks.spawnFloat(monster.x, monster.y - 34, `⚡ +${Config.MUTATION_VOLT_DMG}`, '#fde047');
        }
      }
      break;
    }
    case 'siphon': {
      if (owner && owner.alive) {
        const stolen = Config.MUTATION_SIPHON_CASH;
        owner.cash += stolen;
        if (owner.isPlayer) {
          hooks.addPlayerCashStat(stolen);
          hooks.spawnFloat(monster.x + (rng() - 0.5) * 14, monster.y - 28, `+$${stolen}`, '#4ade80');
        }
        hooks.spawnParticles(monster.x, monster.y - 12, '#4ade80', 3, 72);
      }
      break;
    }
    case 'exec': {
      if (rng() < Config.MUTATION_EXEC_CHANCE) {
        finalDmg = baseDamage * Config.MUTATION_EXEC_MULT;
        hooks.addSlashArc({
          x: monster.x,
          y: monster.y - 14,
          ang: (rng() - 0.5) * 1.8,
          life: 0.24,
          maxLife: 0.24,
        });
        hooks.spawnParticles(monster.x, monster.y - 14, '#f43f5e', 9, 118);
        hooks.spawnFloat(monster.x, monster.y - 36, `💀 CRIT -${Math.round(finalDmg)}`, '#fb7185');
      }
      break;
    }
  }

  return finalDmg;
}

/**
 * Ticks Inferno burning DoT and orange embers on the Monster.
 */
export function updateMonsterMutationEffects(
  dt: number,
  monster: Monster,
  hooks: Pick<MutationHitHooks, 'applyDamageToMonster' | 'spawnParticles'>,
): void {
  if (monster.voltFxT > 0) {
    monster.voltFxT = Math.max(0, monster.voltFxT - dt);
  }
  if (monster.stunT > 0) {
    monster.stunT = Math.max(0, monster.stunT - dt);
  }
  if (monster.burnT > 0) {
    monster.burnT = Math.max(0, monster.burnT - dt);
    hooks.applyDamageToMonster(monster.burnDps * dt, monster.burnFromPlayer);
    monster.burnFxT -= dt;
    if (monster.burnFxT <= 0) {
      monster.burnFxT = 0.14;
      hooks.spawnParticles(
        monster.x + (Math.random() - 0.5) * 16,
        monster.y - 14 + (Math.random() - 0.5) * 12,
        Math.random() < 0.5 ? '#fb923c' : '#f97316',
        2,
        48,
      );
    }
    if (monster.burnT <= 0) {
      monster.burnFromPlayer = false;
    }
  }
}
