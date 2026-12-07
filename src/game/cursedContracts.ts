export type ContractRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'very_rare' | 'legendary';

export type ContractAuraStyle = 'smoke' | 'ember' | 'frost' | 'lightning' | 'abyss';

export interface ContractRarityMeta {
  id: ContractRarity;
  label: string;
  weight: number;
  accentColor: string;
  auraStyle: ContractAuraStyle;
  minAccountLevel: number;
}

export interface ContractModifiers {
  startCashBonus: number;
  incomeMult: number;
  moveSpeedMult: number;
  doorHpMult: number;
  damageMult: number;
  /** Optional multiplier on personal vision halo radius (e.g. 0.65 for Shadow Walker -35%). */
  visionRadiusMult?: number;
}

export type ContractUnlockCurrency = 'soulShards' | 'bloodKeys';

export interface CursedContract {
  id: string;
  name: string;
  subtitleFa?: string;
  rarity: ContractRarity;
  minAccountLevel: number;
  /** Per-card relative draft weight multiplier within its rarity tier (default 1.0; Mercenary Guns = 0.45). */
  draftWeightMult?: number;
  boonText: string;
  curseText: string;
  modifiers: ContractModifiers;
  unlockedByDefault: boolean;
  unlockCurrency?: ContractUnlockCurrency;
  unlockCost?: number;
  imageKey?: string;
  sfxKey?: string;
}

export interface DrawContractsOptions {
  unlockedIds?: readonly string[];
  accountLevel?: number;
  guaranteeRarePlus?: boolean;
  rng?: () => number;
}

export const MERCENARY_GUNS_MAX_TURRETS = 3;
export const MERCENARY_GUNS_DRAFT_WEIGHT_MULT = 0.45;
export const LEGENDARY_MIN_ACCOUNT_LEVEL = 25;
export const LEGENDARY_PEAK_ACCOUNT_LEVEL = 30;
export const LEGENDARY_WEIGHT_AT_LV25 = 2.5;
export const LEGENDARY_WEIGHT_AT_LV30 = 12.0;

export const CONTRACT_RARITIES: Record<ContractRarity, ContractRarityMeta> = {
  common: {
    id: 'common',
    label: 'COMMON',
    weight: 44,
    accentColor: '#94a3b8',
    auraStyle: 'smoke',
    minAccountLevel: 1,
  },
  uncommon: {
    id: 'uncommon',
    label: 'UNCOMMON',
    weight: 28,
    accentColor: '#34d399',
    auraStyle: 'ember',
    minAccountLevel: 1,
  },
  rare: {
    id: 'rare',
    label: 'RARE',
    weight: 28,
    accentColor: '#38bdf8',
    auraStyle: 'frost',
    minAccountLevel: 10,
  },
  epic: {
    id: 'epic',
    label: 'EPIC',
    weight: 18,
    accentColor: '#c084fc',
    auraStyle: 'lightning',
    minAccountLevel: 20,
  },
  very_rare: {
    id: 'very_rare',
    label: 'EPIC',
    weight: 18,
    accentColor: '#c084fc',
    auraStyle: 'lightning',
    minAccountLevel: 20,
  },
  legendary: {
    id: 'legendary',
    label: 'LEGENDARY',
    weight: LEGENDARY_WEIGHT_AT_LV30,
    accentColor: '#f59e0b',
    auraStyle: 'abyss',
    minAccountLevel: LEGENDARY_MIN_ACCOUNT_LEVEL,
  },
} as const;

export const CURSED_CONTRACTS: readonly CursedContract[] = [
  // =========================================================================
  // COMMON (Account Lv.1+) — Simple stat cards
  // =========================================================================
  {
    id: 'iron_nerves',
    name: 'Iron Nerves',
    rarity: 'common',
    minAccountLevel: 1,
    boonText: '+$60 Starting Cash',
    curseText: '-10% Move Speed',
    modifiers: {
      startCashBonus: 60,
      incomeMult: 1,
      moveSpeedMult: 0.9,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: true,
    imageKey: 'contract_iron_nerves',
    sfxKey: 'contract_common',
  },
  {
    id: 'glass_barricade',
    name: 'Glass Barricade',
    rarity: 'common',
    minAccountLevel: 1,
    boonText: '+25% Income',
    curseText: '-20% Door HP',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1.25,
      moveSpeedMult: 1,
      doorHpMult: 0.8,
      damageMult: 1,
    },
    unlockedByDefault: true,
    imageKey: 'contract_glass_barricade',
    sfxKey: 'contract_common',
  },
  {
    id: 'scavengers_greed',
    name: "Scavenger's Greed",
    rarity: 'common',
    minAccountLevel: 1,
    boonText: '+$110 Starting Cash',
    curseText: '-15% Door HP',
    modifiers: {
      startCashBonus: 110,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 0.85,
      damageMult: 1,
    },
    unlockedByDefault: true,
    imageKey: 'contract_scavengers_greed',
    sfxKey: 'contract_common',
  },
  {
    id: 'adrenaline_rush',
    name: 'Adrenaline Rush',
    rarity: 'common',
    minAccountLevel: 1,
    boonText: '+18% Move Speed',
    curseText: '-15% Income',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 0.85,
      moveSpeedMult: 1.18,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: true,
    imageKey: 'contract_adrenaline_rush',
    sfxKey: 'contract_common',
  },

  // =========================================================================
  // RARE (Account Lv.10+) — 4 Build-Defining Cards
  // =========================================================================
  {
    id: 'phantom_step',
    name: 'Phantom Step',
    subtitleFa: 'گامِ شبح',
    rarity: 'rare',
    minAccountLevel: 10,
    boonText: 'Perfect Dodge triggers 1.2s shockwave stun, halves Dodge CD & drops bonus cash',
    curseText: 'Mistimed Dodge causes +35% damage taken for 1.5s',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 140,
    imageKey: 'contract_phantom_step',
    sfxKey: 'contract_rare',
  },
  {
    id: 'shrine_addict',
    name: 'Shrine Addict',
    subtitleFa: 'معتادِ محراب',
    rarity: 'rare',
    minAccountLevel: 10,
    boonText: 'Shrine channel 2x faster, full HP heal on lighting & Bed Overdrive = 3x income for 50s',
    curseText: 'Base Bed income without Overdrive is $0/s',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 150,
    imageKey: 'contract_shrine_addict',
    sfxKey: 'contract_rare',
  },
  {
    id: 'shadow_walker',
    name: 'Shadow Walker',
    subtitleFa: 'سایه‌رو',
    rarity: 'rare',
    minAccountLevel: 10,
    boonText: 'Running outside emits 0 Sound Ripples & +15% Move Speed',
    curseText: 'Personal Vision Halo radius -35%',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1.15,
      doorHpMult: 1,
      damageMult: 1,
      visionRadiusMult: 0.65,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 150,
    imageKey: 'contract_shadow_walker',
    sfxKey: 'contract_rare',
  },
  {
    id: 'grave_robber',
    name: 'Grave Robber',
    subtitleFa: 'نبش‌قبرکن',
    rarity: 'rare',
    minAccountLevel: 10,
    boonText: 'Breaking forest crates is 2x faster, silent & grants +60% Cash',
    curseText: 'Total player income is halved during Minute 1 (first 60s)',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 160,
    imageKey: 'contract_grave_robber',
    sfxKey: 'contract_rare',
  },

  // =========================================================================
  // EPIC (Account Lv.20+) — 4 Build-Defining Cards
  // =========================================================================
  {
    id: 'executioners_oath',
    name: "Executioner's Oath",
    subtitleFa: 'سوگندِ جلاد',
    rarity: 'epic',
    minAccountLevel: 20,
    boonText: 'Weapons +50% DMG to Boss; Boss <30% HP grants +25% Speed & +4 HP per hit',
    curseText: 'Room turrets deal -40% DMG to Main Boss',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 240,
    imageKey: 'contract_executioners_oath',
    sfxKey: 'contract_epic',
  },
  {
    id: 'contraband_junkie',
    name: 'Contraband Junkie',
    subtitleFa: 'قاچاقچیِ معتاد',
    rarity: 'epic',
    minAccountLevel: 20,
    boonText: 'Black Market items cost -50% Cash, 0 Emeralds & start with 1 free random BM item',
    curseText: 'Black Market unlock fee is doubled ($120 instead of $60)',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 240,
    imageKey: 'contract_contraband_junkie',
    sfxKey: 'contract_epic',
  },
  {
    id: 'abyssal_poacher',
    name: 'Abyssal Poacher',
    subtitleFa: 'شکارچیِ عمق',
    rarity: 'epic',
    minAccountLevel: 20,
    boonText: 'Zone 2 monsters -25% HP, drop +2 bonus Emeralds & +1 extra Zone 2 monster spawns',
    curseText: 'Zone 1 zombies and crates drop 0 Emeralds',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 250,
    imageKey: 'contract_abyssal_poacher',
    sfxKey: 'contract_epic',
  },
  {
    id: 'mercenary_guns',
    name: 'Mercenary Guns',
    subtitleFa: 'برجک‌های مزدور',
    rarity: 'epic',
    minAccountLevel: 20,
    draftWeightMult: MERCENARY_GUNS_DRAFT_WEIGHT_MULT,
    boonText: 'All room turrets gain +65% DMG & +35% fire rate',
    curseText: 'Strict maximum of 3 turrets total in your room',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'soulShards',
    unlockCost: 280,
    imageKey: 'contract_mercenary_guns',
    sfxKey: 'contract_epic',
  },

  // =========================================================================
  // LEGENDARY (Account Lv.25–30) — 3 Build-Defining Cards
  // =========================================================================
  {
    id: 'vampires_pact',
    name: "Vampire's Pact",
    subtitleFa: 'پیمانِ خون‌آشام',
    rarity: 'legendary',
    minAccountLevel: LEGENDARY_MIN_ACCOUNT_LEVEL,
    boonText: 'Weapons +45% DMG, +12% Move Speed; kills heal +18 HP (Zone 1) / +45 HP (Zone 2)',
    curseText: 'Bed no longer heals player HP',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1.12,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'bloodKeys',
    unlockCost: 2,
    imageKey: 'contract_vampires_pact',
    sfxKey: 'contract_legendary',
  },
  {
    id: 'shadow_twin',
    name: 'Shadow Twin',
    subtitleFa: 'همزادِ تخت',
    rarity: 'legendary',
    minAccountLevel: LEGENDARY_MIN_ACCOUNT_LEVEL,
    boonText:
      'Leaving bed leaves a spectral twin keeping Bed income, Overdrive & Command Aura active (sleeping doubles Aura)',
    curseText: 'All room buildings and upgrades cost +20%',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'bloodKeys',
    unlockCost: 2,
    imageKey: 'contract_shadow_twin',
    sfxKey: 'contract_legendary',
  },
  {
    id: 'phoenix_pact',
    name: 'Phoenix Pact',
    subtitleFa: 'پیمانِ ققنوس',
    rarity: 'legendary',
    minAccountLevel: LEGENDARY_MIN_ACCOUNT_LEVEL,
    boonText:
      'Once/match: lethal hit or door breach explodes, stuns foes, revives 100% Player & Door HP & grants +20% perm DMG',
    curseText: 'Player Max HP reduced by 35% (65 HP instead of 100 HP)',
    modifiers: {
      startCashBonus: 0,
      incomeMult: 1,
      moveSpeedMult: 1,
      doorHpMult: 1,
      damageMult: 1,
    },
    unlockedByDefault: false,
    unlockCurrency: 'bloodKeys',
    unlockCost: 2,
    imageKey: 'contract_phoenix_pact',
    sfxKey: 'contract_legendary',
  },
] as const;

const CONTRACT_MAP = new Map<string, CursedContract>(CURSED_CONTRACTS.map((c) => [c.id, c]));

const RARE_PLUS_RARITIES: ReadonlySet<ContractRarity> = new Set([
  'rare',
  'epic',
  'very_rare',
  'legendary',
]);

const RARITY_COUNTS = CURSED_CONTRACTS.reduce<Record<ContractRarity, number>>(
  (acc, c) => {
    acc[c.rarity] += 1;
    return acc;
  },
  { common: 0, uncommon: 0, rare: 0, epic: 0, very_rare: 0, legendary: 0 },
);

/**
 * Computes Legendary tier pool weight as a function of Account Level:
 * - Below Lv.25: 0 (locked)
 * - Lv.25: low initial weight (2.5)
 * - Lv.25 -> Lv.30: scales linearly up to peak weight (12.0) at Lv.30.
 */
export function getLegendaryTierWeight(accountLevel = LEGENDARY_PEAK_ACCOUNT_LEVEL): number {
  const lv = Math.max(1, Math.min(30, Math.round(accountLevel || 1)));
  if (lv < LEGENDARY_MIN_ACCOUNT_LEVEL) return 0;
  const span = Math.max(1, LEGENDARY_PEAK_ACCOUNT_LEVEL - LEGENDARY_MIN_ACCOUNT_LEVEL);
  const t = Math.max(0, Math.min(1, (lv - LEGENDARY_MIN_ACCOUNT_LEVEL) / span));
  return LEGENDARY_WEIGHT_AT_LV25 + t * (LEGENDARY_WEIGHT_AT_LV30 - LEGENDARY_WEIGHT_AT_LV25);
}

/**
 * Computes a single contract's draft weight at a given Account Level.
 * Respects per-tier unlock thresholds, Legendary Lv.25->30 weight ramp,
 * and individual card lottery multipliers (e.g. Mercenary Guns = 0.45x of normal Epic).
 */
export function getContractDraftWeight(
  contract: CursedContract,
  accountLevel = LEGENDARY_PEAK_ACCOUNT_LEVEL,
): number {
  const lv = Math.max(1, Math.min(30, Math.round(accountLevel || 1)));
  if (lv < contract.minAccountLevel) return 0;

  const tier = CONTRACT_RARITIES[contract.rarity];
  const tierWeight =
    contract.rarity === 'legendary' ? getLegendaryTierWeight(lv) : tier.weight;
  const count = Math.max(1, RARITY_COUNTS[contract.rarity]);
  const perCardBase = tierWeight / count;
  const cardMult = contract.draftWeightMult ?? 1;
  return Math.max(0, perCardBase * cardMult);
}

function pickWeightedIndex(
  pool: readonly CursedContract[],
  rng: () => number,
  accountLevel: number,
): number {
  let totalWeight = 0;
  for (const c of pool) {
    totalWeight += getContractDraftWeight(c, accountLevel);
  }
  if (totalWeight <= 0) {
    return Math.min(pool.length - 1, Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length));
  }
  let roll = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    roll -= getContractDraftWeight(pool[i], accountLevel);
    if (roll <= 0) return i;
  }
  return pool.length - 1;
}

export function getContractById(id: string): CursedContract | null {
  return CONTRACT_MAP.get(id) ?? null;
}

export function isContractUnlocked(
  contract: CursedContract,
  unlockedIds?: readonly string[],
  accountLevel?: number,
): boolean {
  if (accountLevel !== undefined && accountLevel < contract.minAccountLevel) {
    return false;
  }
  if (contract.unlockedByDefault) return true;
  return Boolean(unlockedIds && unlockedIds.includes(contract.id));
}

export function getUnlockedContracts(
  unlockedIds?: readonly string[],
  accountLevel?: number,
): CursedContract[] {
  return CURSED_CONTRACTS.filter((c) => isContractUnlocked(c, unlockedIds, accountLevel));
}

export function getContractsEligibleAtAccountLevel(accountLevel: number): CursedContract[] {
  const lv = Math.max(1, Math.min(30, Math.round(accountLevel || 1)));
  return CURSED_CONTRACTS.filter((c) => c.minAccountLevel <= lv);
}

export function drawTwoUniqueContracts(
  options?: DrawContractsOptions,
): [CursedContract, CursedContract] {
  const rng = options?.rng ?? Math.random;
  const effectiveLevel =
    options?.accountLevel !== undefined
      ? Math.max(1, Math.min(30, Math.round(options.accountLevel || 1)))
      : LEGENDARY_PEAK_ACCOUNT_LEVEL;

  // When accountLevel is provided, unlock progression follows the locked Lv.1/10/20/25–30 milestones
  // so players draft from all tiers unlocked at their Account Level.
  // When accountLevel is omitted, fall back to unlockedIds ownership filtering for legacy callers.
  let pool: CursedContract[];
  if (options?.accountLevel !== undefined) {
    pool = getContractsEligibleAtAccountLevel(effectiveLevel);
  } else {
    const unlocked = getUnlockedContracts(options?.unlockedIds);
    pool = unlocked.length >= 2 ? unlocked : [...CURSED_CONTRACTS];
  }

  if (pool.length < 2) {
    pool = CURSED_CONTRACTS.filter((c) => c.rarity === 'common');
  }

  if (options?.guaranteeRarePlus) {
    const rarePlusPool = pool.filter((c) => RARE_PLUS_RARITIES.has(c.rarity));
    if (rarePlusPool.length > 0) {
      const guaranteedIdx = pickWeightedIndex(rarePlusPool, rng, effectiveLevel);
      const first = rarePlusPool[guaranteedIdx];
      const remainingPool = pool.filter((c) => c.id !== first.id);
      const secondIdx = pickWeightedIndex(remainingPool, rng, effectiveLevel);
      const second = remainingPool[secondIdx];
      return [first, second];
    }
  }

  const draftPool = [...pool];
  const firstIdx = pickWeightedIndex(draftPool, rng, effectiveLevel);
  const [first] = draftPool.splice(firstIdx, 1);
  const secondIdx = pickWeightedIndex(draftPool, rng, effectiveLevel);
  const [second] = draftPool.splice(secondIdx, 1);
  return [first, second];
}
