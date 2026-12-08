import { CURSED_CONTRACTS, type ContractRarity, type CursedContract } from './cursedContracts';
import type { MatchEndResult, Role, WeaponId } from './types';

export type LoadoutSlot = 'survivorPerk' | 'monsterRelic';
export type LoadoutItemId = 'vulture' | 'night_owl' | 'bloodhound';
export type BloodOfferingId = 'cursed_reroll_plus';
export type CosmeticCategory = 'doorSkin' | 'bloodBaitTrail' | 'monsterAura' | 'prestigeTag';
export type RewardedAdReason = 'keep_streak' | 'double_rewards' | 'soul_shards_ad';

// ============================================================================
// Core Economy Types: Currencies, Weapons, Talents, Contraband, Daily Missions
// ============================================================================

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type PurchasableCardRarity = 'rare' | 'epic' | 'legendary';
export type GachaCrateId = 'wooden' | 'iron' | 'blood';

export type RoomUpgradeItemId = 'bed' | 'door';
export type RoomUpgradeLevels = Record<RoomUpgradeItemId, number>;

export type EmeraldConversionId =
  | 'emerald_to_shards'
  | 'emerald_to_xp'
  | 'emerald_to_blood_key';

export type BlackMarketGearSlot = 'weapon' | 'wearable';
export type BlackMarketGearId = 'speed_boots' | 'armored_vest' | 'shotgun' | 'rifle';

export interface EquippedBlackMarketGear {
  weapon: BlackMarketGearId | null;
  wearable: BlackMarketGearId | null;
}

export type PassiveGearId = 'armored_vest' | 'swift_boots';
export type PassiveGearLevels = Record<PassiveGearId, number>;
export type PassiveGearEquippedState = Record<PassiveGearId, boolean>;

export interface PassiveGearTierDef {
  level: number;
  shardCost: number;
  bonusValue: number;
  bonusLabel: string;
}

export interface PassiveGearDef {
  id: PassiveGearId;
  name: string;
  maxLevel: number;
  description: string;
  accentColor: string;
  statUnit: 'hp' | 'speed_pct';
  tiers: readonly PassiveGearTierDef[];
}

export type SurvivalTalentId =
  | 'starting_cash'
  | 'fast_hands'
  | 'night_vision'
  | 'deep_sleep'
  | 'quick_reflexes'
  | 'smuggler_pocket'
  | 'bedMastery'
  | 'printerOverclock';

export type SurvivalTalentLevels = Record<SurvivalTalentId, number>;

export type ContrabandId = 'safe_pouch' | 'contract_reroll' | 'pocket_flare';
export type ContrabandStash = Record<ContrabandId, number>;

export type DailyMissionMetric =
  | 'survive_2m_matches'
  | 'bed_cash_earned'
  | 'door_upgrades'
  | 'boss_damage'
  | 'wins'
  | 'forest_crates_broken'
  | 'shrines_lit'
  | 'z1_zombies_killed'
  | 'handheld_kills'
  | 'emeralds_extracted_win'
  | 'bm_items_used'
  | 'boss_kills'
  | 'emerald_stalkers_killed'
  | 'night3_raid_survived'
  | 'zone2_monsters_killed';

export interface PermanentWeaponDef {
  id: WeaponId;
  name: string;
  requiredAccountLevel: number;
  shardCost: number;
  emeraldCost: number;
  unlockedByDefault: boolean;
  autoUnlockAtLevel?: number;
  summary: string;
  accentColor: string;
}

export interface PermanentWeaponUpgradeTierDef {
  targetLevel: number;
  shardCost: number;
}

export interface SurvivalTalentTierDef {
  level: number;
  shardCost: number;
  emeraldCost: number;
  requiredAccountLevel: number;
  bonusLabel: string;
}

export interface SurvivalTalentDef {
  id: SurvivalTalentId;
  name: string;
  maxLevel: number;
  totalShardCost: number;
  description: string;
  accentColor: string;
  tiers: readonly SurvivalTalentTierDef[];
}

export interface ContrabandDef {
  id: ContrabandId;
  name: string;
  emeraldCost: number;
  description: string;
  accentColor: string;
}

export interface DailyMissionDef {
  id: string;
  title: string;
  description: string;
  metric: DailyMissionMetric;
  target: number;
  minAccountLevel: number;
  shardReward: number;
}

export interface ActiveDailyMissionState {
  missionId: string;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyMissionsState {
  dateKey: string;
  rerollsRemaining: number;
  missions: ActiveDailyMissionState[];
  weekKey: string;
  weeklyCompleted: number;
  weeklyChestClaimed: boolean;
}

export interface ExtendedMatchStats {
  bossDmg?: number;
  bossKilled?: boolean;
  miniBossKilled?: boolean;
  cratesLooted?: number;
  forestCratesBroken?: number;
  shrinesLit?: number;
  z1ZombiesKilled?: number;
  handheldKills?: number;
  emeraldStalkersKilled?: number;
  zone2MonstersKilled?: number;
  bmItemsUsed?: number;
  doorUpgrades?: number;
  bedCashEarned?: number;
  night3RaidSurvived?: boolean;
  bloodKeysAlreadyCredited?: number;
  carriedInEmeralds?: number;
  emeraldsLooted?: number;
  safePouchActive?: boolean;
}

export interface GachaCrateDef {
  id: GachaCrateId;
  name: string;
  bloodKeyCost: number;
  odds: Record<CardRarity, number>;
  description: string;
  accentColor: string;
}

export interface GachaRollResult {
  crateId: GachaCrateId;
  bloodKeyCost: number;
  rolledRarity: CardRarity;
  card: CursedContract;
  isDuplicate: boolean;
  duplicateSoulShards: number;
}

export interface RoomUpgradeTierDef {
  targetLevel: number;
  shardCost: number;
  requiredAccountLevel: number;
}

export interface RoomUpgradeItemDef {
  id: RoomUpgradeItemId;
  name: string;
  description: string;
  maxLevel: number;
  accentColor: string;
}

export interface RoomUpgradeNextInfo {
  currentLevel: number;
  maxLevel: number;
  maxAllowedByAccount: number;
  nextLevel: number | null;
  shardCost: number | null;
  requiredAccountLevel: number | null;
  cappedByMaxLevel: boolean;
  cappedByAccountLevel: boolean;
  canUpgrade: boolean;
}

export interface SoulShardSkinDef {
  id: string;
  name: string;
  category: Exclude<CosmeticCategory, 'prestigeTag'>;
  shardCost: number;
  accentColor: string;
  styleTag: string;
  description: string;
}

export interface SoulShardIapPackDef {
  id: string;
  name: string;
  shards: number;
  priceUsd: string;
  bonusLabel?: string;
  placeholder: true;
}

export interface EmeraldConversionDef {
  id: EmeraldConversionId;
  label: string;
  emeraldCost: number;
  rewardType: 'soulShards' | 'xp' | 'bloodKeys';
  rewardAmount: number;
  description: string;
}

export interface BlackMarketGearDef {
  id: BlackMarketGearId;
  name: string;
  slot: BlackMarketGearSlot;
  emeraldCost: number;
  summary: string;
  stats: {
    moveSpeedMult?: number;
    maxHpMult?: number;
    weaponProfile?: 'shotgun' | 'rifle';
    closeDmgBonus?: boolean;
    knockback?: boolean;
    rapidFire?: boolean;
  };
  accentColor: string;
}

export interface MatchExtractionInput {
  won: boolean;
  matchEmeralds: number;
  lootedSoulShards: number;
  carriedInEmeralds?: number;
  lootedEmeralds?: number;
  safePouchActive?: boolean;
}

export interface MatchExtractionResult {
  emeraldsBanked: number;
  emeraldsLost: number;
  emeraldsSavedBySafePouch: number;
  soulShardsPersisted: number;
}

export interface MatchRiskStats {
  lootCratesOpened: number;
  bloodBaitOrbsThrown: number;
  doorBreachesOrKills: number;
  matchEmeralds?: number;
  lootedSoulShards?: number;
  bossKilled?: boolean;
  miniBossKilled?: boolean;
  carriedInEmeralds?: number;
  emeraldsLooted?: number;
  safePouchActive?: boolean;
  bloodKeysAlreadyCredited?: number;
}

export interface SoulShardsCalculationInput extends Partial<MatchRiskStats> {
  survivalTimeSec: number;
  won: boolean;
  role: Role;
  winStreak?: number;
  bossKilled?: boolean;
}

export interface SoulShardsBreakdownItem {
  id:
    | 'survival'
    | 'loot_crates'
    | 'blood_bait'
    | 'breaches_kills'
    | 'victory_bonus'
    | 'boss_kill_bonus'
    | 'streak_bonus'
    | 'in_match_loot';
  label: string;
  countLabel: string;
  shards: number;
}

export interface SoulShardsRewardResult {
  items: SoulShardsBreakdownItem[];
  baseShards: number;
  lootedShards: number;
  streakBonusShards: number;
  totalShards: number;
}

export interface LoadoutItemDef {
  id: LoadoutItemId;
  name: string;
  role: Role;
  slot: LoadoutSlot;
  shardCost: number;
  summary: string;
  effectTag: string;
  accentColor: string;
}

export interface VictoryVaultItemDef {
  id: string;
  name: string;
  kind: 'contract' | 'prestige_tag';
  targetId: string;
  bloodKeyCost: number;
  description: string;
  accentColor: string;
}

export interface BloodOfferingDef {
  id: BloodOfferingId;
  name: string;
  bloodKeyCost: number;
  description: string;
  minRarity: 'rare';
}

export interface NightmareCosmeticDef {
  id: string;
  name: string;
  category: Exclude<CosmeticCategory, 'prestigeTag'>;
  unlockLevel: number;
  accentColor: string;
  styleTag: string;
  description: string;
  vaultCrateOnly?: boolean;
}

export interface NightmareLevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  progress01: number;
}

export interface WinStreakBounty {
  winStreak: number;
  isFlameStreak: boolean;
  isBountyActive: boolean;
  shardMult: number;
  xpMult: number;
  bloodKeyMult: number;
  badgeLabel: string | null;
}

// ============================================================================
// Account Level XP Curve (Lv.1->30 = 14,750 XP across rising 5-level tiers)
// ============================================================================

export const MAX_ACCOUNT_LEVEL = 30;

/**
 * Exact XP required to advance from level `L` to `L + 1` (indices 1..29):
 * - Tier 1 (Lv.1–5): 100, 150, 200, 250, 300   = 1,000 XP
 * - Tier 2 (Lv.6–10): 350 x 5                  = 1,750 XP
 * - Tier 3 (Lv.11–15): 450 x 5                 = 2,250 XP
 * - Tier 4 (Lv.16–20): 550 x 5                 = 2,750 XP
 * - Tier 5 (Lv.21–25): 700 x 5                 = 3,500 XP
 * - Tier 6 (Lv.26–29): 875 x 4                 = 3,500 XP
 * Total Lv.1->30 = 14,750 XP exact.
 */
export const ACCOUNT_XP_TO_NEXT: readonly number[] = [
  0, // index 0 unused
  100, // 1 -> 2
  150, // 2 -> 3
  200, // 3 -> 4
  250, // 4 -> 5
  300, // 5 -> 6
  350, // 6 -> 7
  350, // 7 -> 8
  350, // 8 -> 9
  350, // 9 -> 10
  350, // 10 -> 11
  450, // 11 -> 12
  450, // 12 -> 13
  450, // 13 -> 14
  450, // 14 -> 15
  450, // 15 -> 16
  550, // 16 -> 17
  550, // 17 -> 18
  550, // 18 -> 19
  550, // 19 -> 20
  550, // 20 -> 21
  700, // 21 -> 22
  700, // 22 -> 23
  700, // 23 -> 24
  700, // 24 -> 25
  700, // 25 -> 26
  875, // 26 -> 27
  875, // 27 -> 28
  875, // 28 -> 29
  875, // 29 -> 30
] as const;

export const TOTAL_XP_LV1_TO_30 = 14_750;

export function getAccountXpForNextLevel(level: number): number {
  const safeLv = Math.max(1, Math.floor(level));
  if (safeLv < ACCOUNT_XP_TO_NEXT.length) {
    return ACCOUNT_XP_TO_NEXT[safeLv];
  }
  return 1000;
}

// ============================================================================
// Layer 1: Soul Shards, Level-Up Rewards, Room Upgrades & Skins
// ============================================================================

export const MATCH_XP_VALUES = {
  WIN_BASE: 100,
  BOSS_KILL_BONUS: 25,
  LOOT_BONUS: 10,
  LOSS_MIN: 35,
  LOSS_MAX: 65,
  FULL_MATCH_SEC: 240,
} as const;

export const SOUL_SHARD_VALUES = {
  LOSS_MIN: 45,
  LOSS_MAX: 70,
  LOSS_FULL_SURVIVAL_SEC: 240,
  WIN_MIN: 110,
  WIN_MAX: 155,
  BOSS_KILL_BONUS: 45,
  NORMAL_LEVEL_UP_SS: 80,
  MILESTONE_LEVEL_UP_SS: 250,
  MILESTONE_LEVEL_UP_BK: 2,
  WATCH_AD_REWARD: 40,
  WATCH_AD_DAILY_LIMIT: 5,
} as const;

export const MILESTONE_LEVELS: readonly number[] = [5, 10, 15, 20, 25, 30] as const;
const MILESTONE_LEVEL_SET = new Set<number>(MILESTONE_LEVELS);

export function getLevelUpRewards(
  beforeLevel: number,
  afterLevel: number,
): { soulShards: number; bloodKeys: number; reachedMilestones: number[] } {
  const start = Math.max(1, Math.floor(beforeLevel));
  const end = Math.min(MAX_ACCOUNT_LEVEL, Math.floor(afterLevel));
  let soulShards = 0;
  let bloodKeys = 0;
  const reachedMilestones: number[] = [];

  for (let lv = start + 1; lv <= end; lv++) {
    if (MILESTONE_LEVEL_SET.has(lv)) {
      soulShards += SOUL_SHARD_VALUES.MILESTONE_LEVEL_UP_SS;
      bloodKeys += SOUL_SHARD_VALUES.MILESTONE_LEVEL_UP_BK;
      reachedMilestones.push(lv);
    } else {
      soulShards += SOUL_SHARD_VALUES.NORMAL_LEVEL_UP_SS;
    }
  }
  return { soulShards, bloodKeys, reachedMilestones };
}

export const SOUL_SHARD_ALLOWED_USES = [
  'room_upgrade',
  'weapon_unlock',
  'weapon_level',
  'passive_gear',
  'talent',
  'skin',
] as const;

export const LOADOUT_CATALOG: readonly LoadoutItemDef[] = [] as const;

const LOADOUT_MAP = new Map<string, LoadoutItemDef>(LOADOUT_CATALOG.map((item) => [item.id, item]));

export function getLoadoutItemById(id: string): LoadoutItemDef | null {
  return LOADOUT_MAP.get(id) ?? null;
}

export function getLoadoutItemsForRole(role: Role): LoadoutItemDef[] {
  return LOADOUT_CATALOG.filter((item) => item.role === role);
}

// ============================================================================
// Permanent Weapons, 2nd Slot Unlock & Menu Weapon Level Upgrades
// ============================================================================

export const SECOND_WEAPON_SLOT_UNLOCK = {
  requiredAccountLevel: 8,
  shardCost: 500,
  emeraldCost: 3,
} as const;

export const PERMANENT_WEAPON_MAX_LEVEL = 4;

export const PERMANENT_WEAPON_UPGRADE_TIERS: readonly PermanentWeaponUpgradeTierDef[] = [
  { targetLevel: 2, shardCost: 900 },
  { targetLevel: 3, shardCost: 2400 },
  { targetLevel: 4, shardCost: 5500 },
] as const;

export const PERMANENT_WEAPON_CATALOG: readonly PermanentWeaponDef[] = [
  {
    id: 'pistol',
    name: 'Starter Pistol',
    requiredAccountLevel: 1,
    shardCost: 0,
    emeraldCost: 0,
    unlockedByDefault: true,
    summary: 'Reliable sidearm unlocked from Lv.1.',
    accentColor: '#cbd5e1',
  },
  {
    id: 'shotgun',
    name: 'Shotgun',
    requiredAccountLevel: 3,
    shardCost: 0,
    emeraldCost: 0,
    unlockedByDefault: false,
    autoUnlockAtLevel: 3,
    summary: '3-pellet burst with heavy knockback (Free at Lv.3).',
    accentColor: '#fbbf24',
  },
  {
    id: 'rifle',
    name: 'Rifle',
    requiredAccountLevel: 5,
    shardCost: 350,
    emeraldCost: 0,
    unlockedByDefault: false,
    summary: 'High-velocity rapid-fire carbine.',
    accentColor: '#fb7185',
  },
  {
    id: 'barbed_whip',
    name: 'Barbed Whip',
    requiredAccountLevel: 8,
    shardCost: 600,
    emeraldCost: 3,
    unlockedByDefault: false,
    summary: 'Silent tether that latches, slows & ramps up DPS.',
    accentColor: '#f43f5e',
  },
  {
    id: 'devils_roulette',
    name: "Devil's Roulette",
    requiredAccountLevel: 12,
    shardCost: 900,
    emeraldCost: 6,
    unlockedByDefault: false,
    summary: '6-chamber revolver with 1 Blood Bullet (3.2x crit + stun).',
    accentColor: '#c084fc',
  },
  {
    id: 'flamethrower',
    name: 'Flamethrower',
    requiredAccountLevel: 15,
    shardCost: 1200,
    emeraldCost: 10,
    unlockedByDefault: false,
    summary: 'Cone inferno burning $15/s for relentless AoE melt.',
    accentColor: '#fb923c',
  },
] as const;

const PERMANENT_WEAPON_MAP = new Map<WeaponId, PermanentWeaponDef>(
  PERMANENT_WEAPON_CATALOG.map((w) => [w.id, w]),
);

export function getPermanentWeaponById(id: string): PermanentWeaponDef | null {
  return PERMANENT_WEAPON_MAP.get(id as WeaponId) ?? null;
}

export function getPermanentWeaponUpgradeCost(targetLevel: number): number | null {
  for (let i = 0; i < PERMANENT_WEAPON_UPGRADE_TIERS.length; i++) {
    if (PERMANENT_WEAPON_UPGRADE_TIERS[i].targetLevel === targetLevel) {
      return PERMANENT_WEAPON_UPGRADE_TIERS[i].shardCost;
    }
  }
  return null;
}

// ============================================================================
// Upgradable Passive Gear (Lv.1-5 Armored Vest & Swift Boots, Zero HUD Slots)
// ============================================================================

export const PASSIVE_GEAR_MAX_LEVEL = 5;

export const PASSIVE_GEAR_CATALOG: readonly PassiveGearDef[] = [
  {
    id: 'armored_vest',
    name: 'Armored Vest',
    maxLevel: PASSIVE_GEAR_MAX_LEVEL,
    description: 'Reinforced vest granting +30 to +70 bonus Max HP at match start.',
    accentColor: '#10b981',
    statUnit: 'hp',
    tiers: [
      { level: 1, shardCost: 250, bonusValue: 30, bonusLabel: '+30 HP' },
      { level: 2, shardCost: 500, bonusValue: 40, bonusLabel: '+40 HP' },
      { level: 3, shardCost: 850, bonusValue: 50, bonusLabel: '+50 HP' },
      { level: 4, shardCost: 1300, bonusValue: 60, bonusLabel: '+60 HP' },
      { level: 5, shardCost: 1900, bonusValue: 70, bonusLabel: '+70 HP' },
    ],
  },
  {
    id: 'swift_boots',
    name: 'Swift Boots',
    maxLevel: PASSIVE_GEAR_MAX_LEVEL,
    description: 'Lightweight boots granting +4% to +15% passive move speed.',
    accentColor: '#38bdf8',
    statUnit: 'speed_pct',
    tiers: [
      { level: 1, shardCost: 250, bonusValue: 4, bonusLabel: '+4% Spd' },
      { level: 2, shardCost: 500, bonusValue: 7, bonusLabel: '+7% Spd' },
      { level: 3, shardCost: 850, bonusValue: 10, bonusLabel: '+10% Spd' },
      { level: 4, shardCost: 1300, bonusValue: 13, bonusLabel: '+13% Spd' },
      { level: 5, shardCost: 1900, bonusValue: 15, bonusLabel: '+15% Spd' },
    ],
  },
] as const;

const PASSIVE_GEAR_MAP = new Map<PassiveGearId, PassiveGearDef>(
  PASSIVE_GEAR_CATALOG.map((g) => [g.id, g]),
);

export function getPassiveGearById(id: string): PassiveGearDef | null {
  return PASSIVE_GEAR_MAP.get(id as PassiveGearId) ?? null;
}

export function createDefaultPassiveGearLevels(): PassiveGearLevels {
  return {
    armored_vest: 0,
    swift_boots: 0,
  };
}

export function createDefaultPassiveGearEquipped(): PassiveGearEquippedState {
  return {
    armored_vest: false,
    swift_boots: false,
  };
}

export function getPassiveGearBonusHp(level: number, equipped = true): number {
  if (!equipped) return 0;
  const lv = Number.isFinite(level) ? Math.max(0, Math.min(PASSIVE_GEAR_MAX_LEVEL, Math.floor(level))) : 0;
  if (lv <= 0) return 0;
  const def = PASSIVE_GEAR_MAP.get('armored_vest');
  return def?.tiers[lv - 1]?.bonusValue ?? 0;
}

export function getPassiveGearSpeedMult(level: number, equipped = true): number {
  if (!equipped) return 1;
  const lv = Number.isFinite(level) ? Math.max(0, Math.min(PASSIVE_GEAR_MAX_LEVEL, Math.floor(level))) : 0;
  if (lv <= 0) return 1;
  const def = PASSIVE_GEAR_MAP.get('swift_boots');
  const pct = def?.tiers[lv - 1]?.bonusValue ?? 0;
  return 1 + pct / 100;
}

// ============================================================================
// 6 Permanent Survival Talents (Zero raw turret/weapon damage boosts)
// ============================================================================

export const SURVIVAL_TALENT_CATALOG: readonly SurvivalTalentDef[] = [
  {
    id: 'starting_cash',
    name: 'Starting Cash',
    maxLevel: 5,
    totalShardCost: 2800,
    description: 'Begin every match with +$10 to +$50 extra Starting Cash.',
    accentColor: '#4ade80',
    tiers: [
      { level: 1, shardCost: 200, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+$10' },
      { level: 2, shardCost: 350, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+$20' },
      { level: 3, shardCost: 550, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+$30' },
      { level: 4, shardCost: 750, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+$40' },
      { level: 5, shardCost: 950, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+$50' },
    ],
  },
  {
    id: 'fast_hands',
    name: 'Fast Hands',
    maxLevel: 5,
    totalShardCost: 2210,
    description: 'Break forest crates & light Warding Shrines +5% to +25% faster.',
    accentColor: '#fbbf24',
    tiers: [
      { level: 1, shardCost: 160, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+5%' },
      { level: 2, shardCost: 280, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+10%' },
      { level: 3, shardCost: 440, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+15%' },
      { level: 4, shardCost: 600, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+20%' },
      { level: 5, shardCost: 730, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+25%' },
    ],
  },
  {
    id: 'night_vision',
    name: 'Night Vision',
    maxLevel: 5,
    totalShardCost: 2210,
    description: 'Expand personal vision halo radius by +4% to +20%.',
    accentColor: '#38bdf8',
    tiers: [
      { level: 1, shardCost: 160, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+4%' },
      { level: 2, shardCost: 280, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+8%' },
      { level: 3, shardCost: 440, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+12%' },
      { level: 4, shardCost: 600, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+16%' },
      { level: 5, shardCost: 730, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+20%' },
    ],
  },
  {
    id: 'deep_sleep',
    name: 'Deep Sleep',
    maxLevel: 5,
    totalShardCost: 2000,
    description: 'Increase Bed HP healing speed by +6% to +30%.',
    accentColor: '#818cf8',
    tiers: [
      { level: 1, shardCost: 150, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+6%' },
      { level: 2, shardCost: 250, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+12%' },
      { level: 3, shardCost: 400, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+18%' },
      { level: 4, shardCost: 525, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+24%' },
      { level: 5, shardCost: 675, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+30%' },
    ],
  },
  {
    id: 'quick_reflexes',
    name: 'Quick Reflexes',
    maxLevel: 5,
    totalShardCost: 2800,
    description: 'Reduce Dodge Dash cooldown by -3% to -15%.',
    accentColor: '#22d3ee',
    tiers: [
      { level: 1, shardCost: 200, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '-3% CD' },
      { level: 2, shardCost: 350, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '-6% CD' },
      { level: 3, shardCost: 550, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '-9% CD' },
      { level: 4, shardCost: 750, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '-12% CD' },
      { level: 5, shardCost: 950, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '-15% CD' },
    ],
  },
  {
    id: 'smuggler_pocket',
    name: 'Smuggler Pocket',
    maxLevel: 3,
    totalShardCost: 1300,
    description: 'Carry 1 / 2 / 3 saved Emeralds into the next match (lost forever on defeat).',
    accentColor: '#10b981',
    tiers: [
      { level: 1, shardCost: 0, emeraldCost: 0, requiredAccountLevel: 5, bonusLabel: 'Cap 1E' },
      { level: 2, shardCost: 400, emeraldCost: 4, requiredAccountLevel: 12, bonusLabel: 'Cap 2E' },
      { level: 3, shardCost: 900, emeraldCost: 10, requiredAccountLevel: 22, bonusLabel: 'Cap 3E' },
    ],
  },
  {
    id: 'bedMastery',
    name: 'Bed Mastery',
    maxLevel: 5,
    totalShardCost: 2800,
    description: 'Increase Bed passive & Overdrive Cash income by +6% to +30%.',
    accentColor: '#facc15',
    tiers: [
      { level: 1, shardCost: 150, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+6%' },
      { level: 2, shardCost: 300, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+12%' },
      { level: 3, shardCost: 500, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+18%' },
      { level: 4, shardCost: 750, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+24%' },
      { level: 5, shardCost: 1100, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+30%' },
    ],
  },
  {
    id: 'printerOverclock',
    name: 'Printer Overclock',
    maxLevel: 5,
    totalShardCost: 2800,
    description: 'Increase Money Printer Cash income by +6% to +30%.',
    accentColor: '#34d399',
    tiers: [
      { level: 1, shardCost: 150, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+6%' },
      { level: 2, shardCost: 300, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+12%' },
      { level: 3, shardCost: 500, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+18%' },
      { level: 4, shardCost: 750, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+24%' },
      { level: 5, shardCost: 1100, emeraldCost: 0, requiredAccountLevel: 1, bonusLabel: '+30%' },
    ],
  },
] as const;

const SURVIVAL_TALENT_MAP = new Map<SurvivalTalentId, SurvivalTalentDef>(
  SURVIVAL_TALENT_CATALOG.map((t) => [t.id, t]),
);

export function getSurvivalTalentById(id: string): SurvivalTalentDef | null {
  return SURVIVAL_TALENT_MAP.get(id as SurvivalTalentId) ?? null;
}

export function createDefaultSurvivalTalents(accountLevel = 1): SurvivalTalentLevels {
  return {
    starting_cash: 0,
    fast_hands: 0,
    night_vision: 0,
    deep_sleep: 0,
    quick_reflexes: 0,
    smuggler_pocket: accountLevel >= 5 ? 1 : 0,
    bedMastery: 0,
    printerOverclock: 0,
  };
}

export function getSmugglerPocketCap(
  talents: Partial<SurvivalTalentLevels> | undefined,
  accountLevel = 1,
): number {
  const lv = Math.max(accountLevel >= 5 ? 1 : 0, Math.min(3, Math.floor(talents?.smuggler_pocket ?? 0)));
  if (accountLevel < 5 && lv <= 0) return 0;
  return Math.max(0, Math.min(3, lv));
}

export function getTalentStartingCashBonus(talents?: Partial<SurvivalTalentLevels>): number {
  const lv = Math.max(0, Math.min(5, Math.floor(talents?.starting_cash ?? 0)));
  return lv * 10;
}

export function getTalentFastHandsBonusPct(talents?: Partial<SurvivalTalentLevels>): number {
  const lv = Math.max(0, Math.min(5, Math.floor(talents?.fast_hands ?? 0)));
  return lv * 0.05;
}

export function getTalentNightVisionMult(talents?: Partial<SurvivalTalentLevels>): number {
  const lv = Math.max(0, Math.min(5, Math.floor(talents?.night_vision ?? 0)));
  return 1 + lv * 0.04;
}

export function getTalentDeepSleepMult(talents?: Partial<SurvivalTalentLevels>): number {
  const lv = Math.max(0, Math.min(5, Math.floor(talents?.deep_sleep ?? 0)));
  return 1 + lv * 0.06;
}

export function getTalentQuickReflexesCdMult(talents?: Partial<SurvivalTalentLevels>): number {
  const lv = Math.max(0, Math.min(5, Math.floor(talents?.quick_reflexes ?? 0)));
  return Math.max(0.85, 1 - lv * 0.03);
}

export function getTalentBedMasteryMult(talents?: Partial<SurvivalTalentLevels>): number {
  const raw = talents?.bedMastery ?? 0;
  const lv = Number.isFinite(raw) ? Math.max(0, Math.min(5, Math.floor(raw))) : 0;
  return 1 + lv * 0.06;
}

export function getTalentPrinterOverclockMult(talents?: Partial<SurvivalTalentLevels>): number {
  const raw = talents?.printerOverclock ?? 0;
  const lv = Number.isFinite(raw) ? Math.max(0, Math.min(5, Math.floor(raw))) : 0;
  return 1 + lv * 0.06;
}

// ============================================================================
// Single-Use Contraband (Max 1 active per match)
// ============================================================================

export const CONTRABAND_CATALOG: readonly ContrabandDef[] = [
  {
    id: 'safe_pouch',
    name: 'Safe Pouch',
    emeraldCost: 2,
    description: 'Single-use: Protects up to 2 looted Emeralds on defeat.',
    accentColor: '#10b981',
  },
  {
    id: 'contract_reroll',
    name: 'Contract Reroll',
    emeraldCost: 1,
    description: 'Single-use: Grants 1 free Cursed Contract reroll at match start.',
    accentColor: '#c084fc',
  },
  {
    id: 'pocket_flare',
    name: 'Pocket Flare',
    emeraldCost: 1,
    description: 'Single-use: Start the match with 1 Flare in Pocket Slot 1.',
    accentColor: '#fb923c',
  },
] as const;

const CONTRABAND_MAP = new Map<ContrabandId, ContrabandDef>(
  CONTRABAND_CATALOG.map((c) => [c.id, c]),
);

export function getContrabandById(id: string): ContrabandDef | null {
  return CONTRABAND_MAP.get(id as ContrabandId) ?? null;
}

export function createDefaultContrabandStash(): ContrabandStash {
  return {
    safe_pouch: 0,
    contract_reroll: 0,
    pocket_flare: 0,
  };
}

// ============================================================================
// Room Upgrades (Legacy Meta Upgrades Preserved)
// ============================================================================

export const ROOM_UPGRADE_MAX_LEVEL = 5;

export const ROOM_UPGRADE_TIERS: readonly RoomUpgradeTierDef[] = [
  { targetLevel: 2, shardCost: 150, requiredAccountLevel: 2 },
  { targetLevel: 3, shardCost: 400, requiredAccountLevel: 4 },
  { targetLevel: 4, shardCost: 900, requiredAccountLevel: 7 },
  { targetLevel: 5, shardCost: 1800, requiredAccountLevel: 10 },
] as const;

export const ROOM_UPGRADE_CATALOG: readonly RoomUpgradeItemDef[] = [
  {
    id: 'bed',
    name: 'Starting Bed',
    description: 'Permanently increases starting Bed level inside your room.',
    maxLevel: ROOM_UPGRADE_MAX_LEVEL,
    accentColor: '#38bdf8',
  },
  {
    id: 'door',
    name: 'Starting Door',
    description: 'Permanently increases starting Door level and fortification.',
    maxLevel: ROOM_UPGRADE_MAX_LEVEL,
    accentColor: '#f59e0b',
  },
] as const;

const ROOM_UPGRADE_MAP = new Map<RoomUpgradeItemId, RoomUpgradeItemDef>(
  ROOM_UPGRADE_CATALOG.map((item) => [item.id, item]),
);

export function getRoomUpgradeItemById(id: string): RoomUpgradeItemDef | null {
  return ROOM_UPGRADE_MAP.get(id as RoomUpgradeItemId) ?? null;
}

export function getRoomUpgradeTier(targetLevel: number): RoomUpgradeTierDef | null {
  for (let i = 0; i < ROOM_UPGRADE_TIERS.length; i++) {
    if (ROOM_UPGRADE_TIERS[i].targetLevel === targetLevel) {
      return ROOM_UPGRADE_TIERS[i];
    }
  }
  return null;
}

export function getRoomUpgradeMaxAllowedLevel(accountLevel: number): number {
  const safeAccountLv = Math.max(1, Math.floor(accountLevel));
  let maxAllowed = 1;
  for (let i = 0; i < ROOM_UPGRADE_TIERS.length; i++) {
    const tier = ROOM_UPGRADE_TIERS[i];
    if (
      tier.targetLevel <= ROOM_UPGRADE_MAX_LEVEL &&
      tier.targetLevel <= safeAccountLv &&
      safeAccountLv >= tier.requiredAccountLevel
    ) {
      maxAllowed = tier.targetLevel;
    }
  }
  return Math.min(ROOM_UPGRADE_MAX_LEVEL, safeAccountLv, maxAllowed);
}

export function getNextRoomUpgradeInfo(
  currentItemLevel: number,
  accountLevel: number,
  soulShards: number = Number.POSITIVE_INFINITY,
): RoomUpgradeNextInfo {
  const safeCurrent = Math.max(1, Math.min(ROOM_UPGRADE_MAX_LEVEL, Math.floor(currentItemLevel)));
  const safeAccount = Math.max(1, Math.floor(accountLevel));
  const maxAllowedByAccount = getRoomUpgradeMaxAllowedLevel(safeAccount);

  if (safeCurrent >= ROOM_UPGRADE_MAX_LEVEL) {
    return {
      currentLevel: safeCurrent,
      maxLevel: ROOM_UPGRADE_MAX_LEVEL,
      maxAllowedByAccount,
      nextLevel: null,
      shardCost: null,
      requiredAccountLevel: null,
      cappedByMaxLevel: true,
      cappedByAccountLevel: false,
      canUpgrade: false,
    };
  }

  const nextLevel = safeCurrent + 1;
  const tier = getRoomUpgradeTier(nextLevel);
  if (!tier) {
    return {
      currentLevel: safeCurrent,
      maxLevel: ROOM_UPGRADE_MAX_LEVEL,
      maxAllowedByAccount,
      nextLevel: null,
      shardCost: null,
      requiredAccountLevel: null,
      cappedByMaxLevel: true,
      cappedByAccountLevel: false,
      canUpgrade: false,
    };
  }

  const requiredAccountLevel = Math.max(nextLevel, tier.requiredAccountLevel);
  const cappedByAccountLevel = safeAccount < requiredAccountLevel || nextLevel > maxAllowedByAccount;
  const canUpgrade = !cappedByAccountLevel && soulShards >= tier.shardCost;

  return {
    currentLevel: safeCurrent,
    maxLevel: ROOM_UPGRADE_MAX_LEVEL,
    maxAllowedByAccount,
    nextLevel,
    shardCost: tier.shardCost,
    requiredAccountLevel,
    cappedByMaxLevel: false,
    cappedByAccountLevel,
    canUpgrade,
  };
}

export const SOUL_SHARD_SKINS: readonly SoulShardSkinDef[] = [
  {
    id: 'skin_door_ironclad',
    name: 'Ironclad Barricade',
    category: 'doorSkin',
    shardCost: 250,
    accentColor: '#94a3b8',
    styleTag: 'ironclad_barricade',
    description: 'Riveted steel door finish purchased with Soul Shards.',
  },
  {
    id: 'skin_trail_ashen_spark',
    name: 'Ashen Spark Trail',
    category: 'bloodBaitTrail',
    shardCost: 300,
    accentColor: '#fb923c',
    styleTag: 'ashen_spark',
    description: 'Smoldering cinder ribbon behind thrown Blood Bait orbs.',
  },
  {
    id: 'skin_aura_crimson_mist',
    name: 'Crimson Mist Aura',
    category: 'monsterAura',
    shardCost: 450,
    accentColor: '#f43f5e',
    styleTag: 'crimson_mist',
    description: 'Blood-red mist shroud trailing the Monster.',
  },
] as const;

const SOUL_SHARD_SKIN_MAP = new Map<string, SoulShardSkinDef>(
  SOUL_SHARD_SKINS.map((skin) => [skin.id, skin]),
);

export function getSoulShardSkinById(id: string): SoulShardSkinDef | null {
  return SOUL_SHARD_SKIN_MAP.get(id) ?? null;
}

export const SOUL_SHARD_IAP_PACKS: readonly SoulShardIapPackDef[] = [
  {
    id: 'iap_shards_500',
    name: 'Handful of Shards',
    shards: 500,
    priceUsd: '$1.99',
    placeholder: true,
  },
  {
    id: 'iap_shards_1500',
    name: 'Crypt Casket',
    shards: 1500,
    priceUsd: '$4.99',
    bonusLabel: '+15% VALUE',
    placeholder: true,
  },
  {
    id: 'iap_shards_4000',
    name: 'Nightmare Hoard',
    shards: 4000,
    priceUsd: '$9.99',
    bonusLabel: 'BEST VALUE',
    placeholder: true,
  },
] as const;

export function getSoulShardIapPackById(id: string): SoulShardIapPackDef | null {
  for (let i = 0; i < SOUL_SHARD_IAP_PACKS.length; i++) {
    if (SOUL_SHARD_IAP_PACKS[i].id === id) return SOUL_SHARD_IAP_PACKS[i];
  }
  return null;
}

export function extractMatchRiskStats(
  result: MatchEndResult,
  overrides?: Partial<MatchRiskStats>,
): MatchRiskStats {
  const ext = result.stats as ExtendedMatchStats;
  const defaultKills = Math.max(0, Math.floor(result.stats.kills ?? 0));
  return {
    lootCratesOpened: Math.max(0, Math.floor(overrides?.lootCratesOpened ?? ext.cratesLooted ?? 0)),
    bloodBaitOrbsThrown: Math.max(0, Math.floor(overrides?.bloodBaitOrbsThrown ?? 0)),
    doorBreachesOrKills: Math.max(0, Math.floor(overrides?.doorBreachesOrKills ?? defaultKills)),
    matchEmeralds: Math.max(0, Math.floor(overrides?.matchEmeralds ?? 0)),
    lootedSoulShards: Math.max(0, Math.floor(overrides?.lootedSoulShards ?? 0)),
    bossKilled: overrides?.bossKilled ?? Boolean(ext.bossKilled),
    miniBossKilled: overrides?.miniBossKilled ?? Boolean(ext.miniBossKilled),
    carriedInEmeralds: Math.max(
      0,
      Math.floor(overrides?.carriedInEmeralds ?? ext.carriedInEmeralds ?? 0),
    ),
    emeraldsLooted: Math.max(
      0,
      Math.floor(overrides?.emeraldsLooted ?? ext.emeraldsLooted ?? 0),
    ),
    safePouchActive: overrides?.safePouchActive ?? Boolean(ext.safePouchActive),
    bloodKeysAlreadyCredited: Math.max(
      0,
      Math.floor(overrides?.bloodKeysAlreadyCredited ?? ext.bloodKeysAlreadyCredited ?? 0),
    ),
  };
}

/**
 * Computes Soul Shards earned from a completed match:
 * - Loss: 45–70 scaled strictly by survival time (over 240s)
 * - Win: 110 base
 * - Boss Kill bonus: +45 Soul Shards
 * - Plus any in-match looted Soul Shards (persisted even on death)
 */
export function calculateSoulShardsReward(
  input: SoulShardsCalculationInput,
): SoulShardsRewardResult {
  const survivalSec = Math.max(0, Math.floor(input.survivalTimeSec));
  const lootedShards = Math.max(0, Math.floor(input.lootedSoulShards ?? 0));
  const survivalRatio = Math.max(
    0,
    Math.min(1, survivalSec / SOUL_SHARD_VALUES.LOSS_FULL_SURVIVAL_SEC),
  );

  let baseShards: number;
  const items: SoulShardsBreakdownItem[] = [];

  if (input.won) {
    baseShards = SOUL_SHARD_VALUES.WIN_MIN;
    items.push({
      id: 'victory_bonus',
      label: 'Victory Payout',
      countLabel: `${survivalSec}s survived`,
      shards: baseShards,
    });
    if (input.bossKilled) {
      baseShards += SOUL_SHARD_VALUES.BOSS_KILL_BONUS;
      items.push({
        id: 'boss_kill_bonus',
        label: 'Boss Kill Bonus',
        countLabel: 'Main Boss Slain',
        shards: SOUL_SHARD_VALUES.BOSS_KILL_BONUS,
      });
    }
  } else {
    const survivalBonus = Math.round(
      survivalRatio * (SOUL_SHARD_VALUES.LOSS_MAX - SOUL_SHARD_VALUES.LOSS_MIN),
    );
    baseShards = SOUL_SHARD_VALUES.LOSS_MIN + survivalBonus;

    items.push({
      id: 'survival',
      label: 'Survival Payout',
      countLabel: `${survivalSec}s`,
      shards: baseShards,
    });
  }

  if (lootedShards > 0) {
    items.push({
      id: 'in_match_loot',
      label: 'In-Match Looted Shards',
      countLabel: 'Kept on death',
      shards: lootedShards,
    });
  }

  return {
    items,
    baseShards,
    lootedShards,
    streakBonusShards: 0,
    totalShards: baseShards + lootedShards,
  };
}

// ============================================================================
// Layer 2: Blood Keys, Zero-Duplicate Blood Vault & Milestone Auto-Grants
// ============================================================================

export const BLOOD_KEY_BASE_REWARD = 1;
export const BLOOD_KEY_WIN_REWARDS: Record<Role, number> = {
  survivor: 1,
  monster: 2,
} as const;

export const BLOOD_VAULT_PRICES = {
  CONTRACT_CRATE: 3,
  DIRECT_CONTRACT_BUY: 5,
  COSMETIC_CRATE: 4,
} as const;

export const BLOOD_OFFERING_COST = 1;

export const DIRECT_CARD_BLOOD_KEY_PRICES: Record<PurchasableCardRarity, number> = {
  rare: BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY,
  epic: BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY,
  legendary: BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY,
} as const;

export const DUPLICATE_CARD_SHARD_CONVERSION: Record<CardRarity, number> = {
  common: 0,
  rare: 0,
  epic: 0,
  legendary: 0,
} as const;

export interface MilestoneContractGrantRule {
  level: number;
  rarity: PurchasableCardRarity;
  count: number;
}

export const MILESTONE_AUTO_CONTRACT_GRANTS: readonly MilestoneContractGrantRule[] = [
  { level: 10, rarity: 'rare', count: 2 },
  { level: 20, rarity: 'epic', count: 2 },
  { level: 25, rarity: 'legendary', count: 1 },
] as const;

export const GACHA_CRATES: Record<GachaCrateId, GachaCrateDef> = {
  wooden: {
    id: 'wooden',
    name: 'Contract Crate',
    bloodKeyCost: BLOOD_VAULT_PRICES.CONTRACT_CRATE,
    odds: { common: 0, rare: 60, epic: 30, legendary: 10 },
    description: '0% Duplicates — guaranteed unowned Rare, Epic, or Legendary Contract (3 BK).',
    accentColor: '#b45309',
  },
  iron: {
    id: 'iron',
    name: 'Contract Crate',
    bloodKeyCost: BLOOD_VAULT_PRICES.CONTRACT_CRATE,
    odds: { common: 0, rare: 50, epic: 38, legendary: 12 },
    description: '0% Duplicates — unowned Rare, Epic, or Legendary Contract (3 BK).',
    accentColor: '#94a3b8',
  },
  blood: {
    id: 'blood',
    name: 'Contract Crate',
    bloodKeyCost: BLOOD_VAULT_PRICES.CONTRACT_CRATE,
    odds: { common: 0, rare: 45, epic: 40, legendary: 15 },
    description: '0% Duplicates — unowned Rare, Epic, or Legendary Contract (3 BK).',
    accentColor: '#e11d48',
  },
} as const;

export const GACHA_CRATE_LIST: readonly GachaCrateDef[] = [GACHA_CRATES.blood] as const;

export function mapContractRarityToCardRarity(rarity: ContractRarity | CardRarity): CardRarity {
  switch (rarity) {
    case 'common':
    case 'uncommon':
      return 'common';
    case 'rare':
      return 'rare';
    case 'very_rare':
    case 'epic':
      return 'epic';
    case 'legendary':
      return 'legendary';
  }
}

export function getDirectCardBloodKeyPrice(rarity: ContractRarity | CardRarity): number | null {
  const mapped = mapContractRarityToCardRarity(rarity);
  if (mapped === 'common') return null;
  return DIRECT_CARD_BLOOD_KEY_PRICES[mapped];
}

export function getDuplicateCardShardValue(_rarity: ContractRarity | CardRarity): number {
  return 0;
}

export function getUnownedVaultContracts(unlockedContractIds: readonly string[]): CursedContract[] {
  const owned = new Set(unlockedContractIds);
  return CURSED_CONTRACTS.filter((c) => !c.unlockedByDefault && !owned.has(c.id));
}

export function rollGachaRarity(
  crateId: GachaCrateId,
  rng: () => number = Math.random,
): CardRarity {
  const crate = GACHA_CRATES[crateId];
  const roll = Math.max(0, Math.min(99.999999, rng() * 100));
  const order: readonly CardRarity[] = ['common', 'rare', 'epic', 'legendary'];
  let acc = 0;
  for (let i = 0; i < order.length; i++) {
    const rarity = order[i];
    acc += crate.odds[rarity];
    if (roll < acc && crate.odds[rarity] > 0) {
      return rarity;
    }
  }
  return 'rare';
}

export function rollGachaCrate(
  crateId: GachaCrateId,
  unlockedContractIds: readonly string[],
  rng: () => number = Math.random,
): GachaRollResult {
  const crate = GACHA_CRATES[crateId];
  const unownedPool = getUnownedVaultContracts(unlockedContractIds);
  const rolledRarity = rollGachaRarity(crateId, rng);
  const unownedOfRarity = unownedPool.filter(
    (c) => mapContractRarityToCardRarity(c.rarity) === rolledRarity,
  );
  const pool =
    unownedOfRarity.length > 0
      ? unownedOfRarity
      : unownedPool.length > 0
        ? unownedPool
        : CURSED_CONTRACTS.filter((c) => !c.unlockedByDefault);
  const pickIdx = Math.min(
    pool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length),
  );
  const card = pool[pickIdx];
  const actualRarity = mapContractRarityToCardRarity(card.rarity);
  const isDuplicate = card.unlockedByDefault || unlockedContractIds.includes(card.id);

  return {
    crateId,
    bloodKeyCost: crate.bloodKeyCost,
    rolledRarity: actualRarity,
    card,
    isDuplicate,
    duplicateSoulShards: 0,
  };
}

export const BLOOD_OFFERINGS: Record<BloodOfferingId, BloodOfferingDef> = {
  cursed_reroll_plus: {
    id: 'cursed_reroll_plus',
    name: 'Blood Offering',
    bloodKeyCost: BLOOD_OFFERING_COST,
    description: 'Burn 1 Blood Key pre-match to guarantee at least a Rare+ Cursed Contract.',
    minRarity: 'rare',
  },
} as const;

export const VICTORY_VAULT_ITEMS: readonly VictoryVaultItemDef[] = [
  {
    id: 'vault_vampires_pact',
    name: "Vampire's Pact",
    kind: 'contract',
    targetId: 'vampires_pact',
    bloodKeyCost: BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY,
    description: 'Unlock Legendary Contract (+45% Weapon DMG & lifesteal on kills).',
    accentColor: '#f59e0b',
  },
  {
    id: 'prestige_blood_marked',
    name: 'Blood Marked',
    kind: 'prestige_tag',
    targetId: 'prestige_blood_marked',
    bloodKeyCost: 2,
    description: 'Crimson prestige nameplate tag forged in the Victory Vault.',
    accentColor: '#ef4444',
  },
  {
    id: 'prestige_apex_prey',
    name: 'Apex Prey',
    kind: 'prestige_tag',
    targetId: 'prestige_apex_prey',
    bloodKeyCost: 4,
    description: 'Gilded survivor prestige tag awarded to relentless escapees.',
    accentColor: '#eab308',
  },
  {
    id: 'prestige_nightmare_sovereign',
    name: 'Nightmare Sovereign',
    kind: 'prestige_tag',
    targetId: 'prestige_nightmare_sovereign',
    bloodKeyCost: 6,
    description: 'Abyssal prestige title reserved for streak hunters.',
    accentColor: '#c084fc',
  },
] as const;

const VICTORY_VAULT_MAP = new Map<string, VictoryVaultItemDef>(
  VICTORY_VAULT_ITEMS.map((item) => [item.id, item]),
);

export function getVictoryVaultItemById(id: string): VictoryVaultItemDef | null {
  return VICTORY_VAULT_MAP.get(id) ?? null;
}

export interface BloodKeyMatchInput {
  won: boolean;
  role?: Role;
  bossKilled?: boolean;
  miniBossKilled?: boolean;
  winsWithoutBossKillBefore?: number;
}

export interface BloodKeyMatchResult {
  fromBossKill: number;
  fromMiniBossKill: number;
  fromThreeWinStreak: number;
  totalFromMatch: number;
  nextWinsWithoutBossKill: number;
}

export function calculateBloodKeyMatchBreakdown(input: BloodKeyMatchInput): BloodKeyMatchResult {
  const fromBossKill = input.won && input.bossKilled ? 1 : 0;
  const fromMiniBossKill = input.miniBossKilled ? 1 : 0;
  let nextWinsWithoutBossKill = Math.max(0, Math.floor(input.winsWithoutBossKillBefore ?? 0));
  let fromThreeWinStreak = 0;

  if (input.won && !input.bossKilled) {
    nextWinsWithoutBossKill += 1;
    if (nextWinsWithoutBossKill >= 3) {
      fromThreeWinStreak = Math.floor(nextWinsWithoutBossKill / 3);
      nextWinsWithoutBossKill = nextWinsWithoutBossKill % 3;
    }
  }

  return {
    fromBossKill,
    fromMiniBossKill,
    fromThreeWinStreak,
    totalFromMatch: fromBossKill + fromMiniBossKill + fromThreeWinStreak,
    nextWinsWithoutBossKill,
  };
}

/**
 * Legacy-compatible helper + Phase 7A Blood Key calculation:
 * - Boss Kill: +1 Blood Key
 * - Lv.30 Mini-Boss Kill: +1 Blood Key
 * - Every 3 wins without Boss Kill: +1 Blood Key
 */
export function calculateBloodKeysReward(
  won: boolean,
  roleOrOpts: Role | number | Omit<BloodKeyMatchInput, 'won'> = 'survivor',
): number {
  if (typeof roleOrOpts === 'object' && roleOrOpts !== null) {
    return calculateBloodKeyMatchBreakdown({ won, ...roleOrOpts }).totalFromMatch;
  }
  if (!won) return 0;
  const role: Role = roleOrOpts === 'monster' ? 'monster' : 'survivor';
  return BLOOD_KEY_WIN_REWARDS[role];
}

// ============================================================================
// Layer 3: Emeralds, Menu Exchange (1E->40 SS, 4E->1 BK), Permanent Gear & Extraction
// ============================================================================

export const BLACK_MARKET_MAX_EQUIPPED_SLOTS = 2;

export const MENU_BLACK_MARKET_CONVERSIONS: Record<EmeraldConversionId, EmeraldConversionDef> = {
  emerald_to_shards: {
    id: 'emerald_to_shards',
    label: '1 Emerald → 40 Soul Shards',
    emeraldCost: 1,
    rewardType: 'soulShards',
    rewardAmount: 40,
    description: 'Exchange 1 banked Emerald for 40 Soul Shards.',
  },
  emerald_to_xp: {
    id: 'emerald_to_xp',
    label: '1 Emerald → 60 XP',
    emeraldCost: 1,
    rewardType: 'xp',
    rewardAmount: 60,
    description: 'Exchange 1 banked Emerald for 60 Account XP.',
  },
  emerald_to_blood_key: {
    id: 'emerald_to_blood_key',
    label: '4 Emeralds → 1 Blood Key',
    emeraldCost: 4,
    rewardType: 'bloodKeys',
    rewardAmount: 1,
    description: 'Exchange 4 banked Emeralds for 1 Blood Key.',
  },
} as const;

export const MENU_BLACK_MARKET_CONVERSION_LIST: readonly EmeraldConversionDef[] = [
  MENU_BLACK_MARKET_CONVERSIONS.emerald_to_shards,
  MENU_BLACK_MARKET_CONVERSIONS.emerald_to_blood_key,
] as const;

export const BLACK_MARKET_GEAR_CATALOG: readonly BlackMarketGearDef[] = [
  {
    id: 'speed_boots',
    name: 'Speed Boots',
    slot: 'wearable',
    emeraldCost: 15,
    summary: '+10% movement speed.',
    stats: { moveSpeedMult: 1.1 },
    accentColor: '#38bdf8',
  },
  {
    id: 'armored_vest',
    name: 'Armored Vest',
    slot: 'wearable',
    emeraldCost: 20,
    summary: '+30% max HP.',
    stats: { maxHpMult: 1.3 },
    accentColor: '#10b981',
  },
  {
    id: 'shotgun',
    name: 'Shotgun',
    slot: 'weapon',
    emeraldCost: 35,
    summary: 'High close-range damage + knockback.',
    stats: { weaponProfile: 'shotgun', closeDmgBonus: true, knockback: true },
    accentColor: '#f59e0b',
  },
  {
    id: 'rifle',
    name: 'Rifle',
    slot: 'weapon',
    emeraldCost: 50,
    summary: 'Rapid-fire sustained damage.',
    stats: { weaponProfile: 'rifle', rapidFire: true },
    accentColor: '#e11d48',
  },
] as const;

const BLACK_MARKET_GEAR_MAP = new Map<string, BlackMarketGearDef>(
  BLACK_MARKET_GEAR_CATALOG.map((item) => [item.id, item]),
);

export function getBlackMarketGearById(id: string): BlackMarketGearDef | null {
  return BLACK_MARKET_GEAR_MAP.get(id) ?? null;
}

export function getBlackMarketGearBySlot(slot: BlackMarketGearSlot): BlackMarketGearDef[] {
  return BLACK_MARKET_GEAR_CATALOG.filter((item) => item.slot === slot);
}

/**
 * Extraction rule:
 * - Victory: ALL unspent Emeralds extract to meta stash.
 * - Defeat: Carried-in Emeralds are ALWAYS lost forever.
 *   Looted Emeralds are lost unless Safe Pouch Contraband is active (protects up to 2 looted Emeralds).
 * - Soul Shards looted in-match ALWAYS persist even on death.
 */
export function resolveMatchExtraction(input: MatchExtractionInput): MatchExtractionResult {
  const safeEmeralds = Math.max(0, Math.floor(input.matchEmeralds));
  const safeShards = Math.max(0, Math.floor(input.lootedSoulShards));
  if (input.won) {
    return {
      emeraldsBanked: safeEmeralds,
      emeraldsLost: 0,
      emeraldsSavedBySafePouch: 0,
      soulShardsPersisted: safeShards,
    };
  }

  const carried = Math.max(0, Math.floor(input.carriedInEmeralds ?? 0));
  const inferredLooted =
    input.lootedEmeralds !== undefined
      ? Math.min(safeEmeralds, Math.max(0, Math.floor(input.lootedEmeralds)))
      : Math.max(0, safeEmeralds - carried);
  const protectedBySafePouch = input.safePouchActive ? Math.min(2, inferredLooted) : 0;

  return {
    emeraldsBanked: protectedBySafePouch,
    emeraldsLost: Math.max(0, safeEmeralds - protectedBySafePouch),
    emeraldsSavedBySafePouch: protectedBySafePouch,
    soulShardsPersisted: safeShards,
  };
}

// ============================================================================
// Nightmare Cosmetics (Milestones + 4 BK Zero-Duplicate Cosmetics Crate)
// ============================================================================

export const NIGHTMARE_COSMETIC_MILESTONES: readonly NightmareCosmeticDef[] = [
  {
    id: 'door_rusted_iron',
    name: 'Rusted Iron Door',
    category: 'doorSkin',
    unlockLevel: 3,
    accentColor: '#b45309',
    styleTag: 'rusted_iron',
    description: 'Weathered iron barricade plates with heavy rivets.',
  },
  {
    id: 'trail_crimson_embers',
    name: 'Crimson Embers Trail',
    category: 'bloodBaitTrail',
    unlockLevel: 6,
    accentColor: '#ef4444',
    styleTag: 'crimson_embers',
    description: 'Glowing ember sparks trailing behind thrown Blood Bait orbs.',
  },
  {
    id: 'aura_void_smoke',
    name: 'Void Smoke Aura',
    category: 'monsterAura',
    unlockLevel: 10,
    accentColor: '#6366f1',
    styleTag: 'void_smoke',
    description: 'Coiling dark mist enveloping the Monster in the corridor.',
  },
  {
    id: 'door_obsidian_vault',
    name: 'Obsidian Vault Door',
    category: 'doorSkin',
    unlockLevel: 14,
    accentColor: '#38bdf8',
    styleTag: 'obsidian_vault',
    description: 'Reinforced obsidian bulkhead etched with ward runes.',
  },
  {
    id: 'trail_ichor_wisp',
    name: 'Ichor Wisp Trail',
    category: 'bloodBaitTrail',
    unlockLevel: 18,
    accentColor: '#10b981',
    styleTag: 'ichor_wisp',
    description: 'Spectral emerald wisps lingering along Blood Bait arcs.',
  },
  {
    id: 'aura_blood_eclipse',
    name: 'Blood Eclipse Aura',
    category: 'monsterAura',
    unlockLevel: 22,
    accentColor: '#dc2626',
    styleTag: 'blood_eclipse',
    description: 'Crimson eclipse halo pulsing around high-level stalkers.',
  },
  {
    id: 'door_bone_cathedral',
    name: 'Bone Cathedral Door',
    category: 'doorSkin',
    unlockLevel: 27,
    accentColor: '#e2e8f0',
    styleTag: 'bone_cathedral',
    description: 'Pale ossuary lattice reinforced for final-night stands.',
  },
  {
    id: 'aura_abyssal_crown',
    name: 'Abyssal Crown Aura',
    category: 'monsterAura',
    unlockLevel: 32,
    accentColor: '#f59e0b',
    styleTag: 'abyssal_crown',
    description: 'Gilded abyssal sigils orbiting the apex predator.',
  },
] as const;

export const NIGHTMARE_VAULT_COSMETICS: readonly NightmareCosmeticDef[] = [
  {
    id: 'vault_door_blood_cathedral',
    name: 'Blood Cathedral Door',
    category: 'doorSkin',
    unlockLevel: 1,
    accentColor: '#e11d48',
    styleTag: 'blood_cathedral',
    description: 'Crimson-etched gothic bulkhead from the Blood Key Vault.',
    vaultCrateOnly: true,
  },
  {
    id: 'vault_door_emerald_seal',
    name: 'Emerald Seal Door',
    category: 'doorSkin',
    unlockLevel: 1,
    accentColor: '#10b981',
    styleTag: 'emerald_seal',
    description: 'Warded jade-steel barricade pulsing with forest runes.',
    vaultCrateOnly: true,
  },
  {
    id: 'vault_trail_hellfire',
    name: 'Hellfire Ash Trail',
    category: 'bloodBaitTrail',
    unlockLevel: 1,
    accentColor: '#f97316',
    styleTag: 'hellfire_ash',
    description: 'Blazing brimstone sparks trailing thrown bait & grenades.',
    vaultCrateOnly: true,
  },
  {
    id: 'vault_trail_lunar_frost',
    name: 'Lunar Frost Trail',
    category: 'bloodBaitTrail',
    unlockLevel: 1,
    accentColor: '#38bdf8',
    styleTag: 'lunar_frost',
    description: 'Frozen moonlight shards drifting behind thrown orbs.',
    vaultCrateOnly: true,
  },
  {
    id: 'vault_aura_spectral_shroud',
    name: 'Spectral Shroud Aura',
    category: 'monsterAura',
    unlockLevel: 1,
    accentColor: '#a855f7',
    styleTag: 'spectral_shroud',
    description: 'Eldritch violet mist swirling around the night stalker.',
    vaultCrateOnly: true,
  },
  {
    id: 'vault_aura_obsidian_halo',
    name: 'Obsidian Halo Aura',
    category: 'monsterAura',
    unlockLevel: 1,
    accentColor: '#f43f5e',
    styleTag: 'obsidian_halo',
    description: 'Shattered obsidian runes orbiting the apex hunter.',
    vaultCrateOnly: true,
  },
] as const;

const COSMETIC_MAP = new Map<string, NightmareCosmeticDef>(
  [...NIGHTMARE_COSMETIC_MILESTONES, ...NIGHTMARE_VAULT_COSMETICS].map((c) => [c.id, c]),
);

export function getNightmareCosmeticById(id: string): NightmareCosmeticDef | null {
  return COSMETIC_MAP.get(id) ?? null;
}

export function getUnownedVaultCosmetics(
  unlockedCosmeticIds: readonly string[],
): NightmareCosmeticDef[] {
  const owned = new Set(unlockedCosmeticIds);
  const all = [...NIGHTMARE_VAULT_COSMETICS, ...NIGHTMARE_COSMETIC_MILESTONES];
  return all.filter((c) => !owned.has(c.id));
}

export function getNightmareXpForNextLevel(level: number): number {
  return getAccountXpForNextLevel(level);
}

export function getNightmareProgress(totalXpInput: number): NightmareLevelProgress {
  const totalXp = Math.max(0, Math.floor(totalXpInput));
  let level = 1;
  let remaining = totalXp;

  while (level < MAX_ACCOUNT_LEVEL) {
    const req = getNightmareXpForNextLevel(level);
    if (remaining < req) {
      return {
        level,
        totalXp,
        currentLevelXp: remaining,
        xpForNextLevel: req,
        progress01: req > 0 ? Math.min(1, remaining / req) : 1,
      };
    }
    remaining -= req;
    level += 1;
  }

  const maxReq = getNightmareXpForNextLevel(MAX_ACCOUNT_LEVEL);
  return {
    level: MAX_ACCOUNT_LEVEL,
    totalXp,
    currentLevelXp: 0,
    xpForNextLevel: maxReq,
    progress01: 1,
  };
}

export function getUnlockedCosmeticsForLevel(level: number): NightmareCosmeticDef[] {
  const safeLv = Math.max(1, Math.floor(level));
  return NIGHTMARE_COSMETIC_MILESTONES.filter((c) => safeLv >= c.unlockLevel);
}

export function calculateNightmareXpReward(
  result: MatchEndResult,
  winStreakAfterMatch: number = 0,
): number {
  const survivalSec = Math.max(0, Math.floor(result.stats.time ?? 0));
  const ext = result.stats as ExtendedMatchStats;
  const hasLoot =
    (ext.cratesLooted ?? 0) > 0 ||
    (ext.forestCratesBroken ?? 0) > 0 ||
    (ext.emeraldsLooted ?? 0) > 0 ||
    (result.stats.dmg ?? 0) >= 150;

  if (result.won) {
    const base =
      MATCH_XP_VALUES.WIN_BASE +
      (ext.bossKilled ? MATCH_XP_VALUES.BOSS_KILL_BONUS : 0) +
      (hasLoot ? MATCH_XP_VALUES.LOOT_BONUS : 0);
    const bounty = getWinStreakBounty(winStreakAfterMatch);
    return Math.round(base * bounty.xpMult);
  }

  const ratio = Math.max(0, Math.min(1, survivalSec / MATCH_XP_VALUES.FULL_MATCH_SEC));
  return Math.round(
    MATCH_XP_VALUES.LOSS_MIN + ratio * (MATCH_XP_VALUES.LOSS_MAX - MATCH_XP_VALUES.LOSS_MIN),
  );
}

// ============================================================================
// 15 Level-Gated Daily Missions (Zero Parry / Perfect Brace Missions)
// ============================================================================

export const DAILY_MISSION_COUNT = 3;
export const DAILY_MISSION_REWARD_SS = 120;
export const DAILY_MISSION_FREE_REROLLS_PER_DAY = 1;
export const WEEKLY_MISSION_CHEST_TARGET = 15;
export const WEEKLY_MISSION_CHEST_REWARD = {
  soulShards: 500,
  bloodKeys: 2,
} as const;

export const DAILY_MISSION_CATALOG: readonly DailyMissionDef[] = [
  // Lv.1+ (5 missions)
  {
    id: 'dm_survive_2m_x2',
    title: 'Midnight Survivor',
    description: 'Survive past 2:00 in 2 matches.',
    metric: 'survive_2m_matches',
    target: 2,
    minAccountLevel: 1,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_earn_bed_350',
    title: 'Sleeper Income',
    description: 'Earn $350 total from your Bed.',
    metric: 'bed_cash_earned',
    target: 350,
    minAccountLevel: 1,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_upgrade_door_5',
    title: 'Fortify the Gate',
    description: 'Upgrade your Room Door 5 times.',
    metric: 'door_upgrades',
    target: 5,
    minAccountLevel: 1,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_boss_dmg_1200',
    title: 'Beast Hunter',
    description: 'Deal 1,200 damage to the Main Boss.',
    metric: 'boss_damage',
    target: 1200,
    minAccountLevel: 1,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_win_1',
    title: 'First Light',
    description: 'Win 1 match.',
    metric: 'wins',
    target: 1,
    minAccountLevel: 1,
    shardReward: DAILY_MISSION_REWARD_SS,
  },

  // Lv.3+ (4 missions)
  {
    id: 'dm_break_crates_5',
    title: 'Timber Scavenger',
    description: 'Break 5 forest crates.',
    metric: 'forest_crates_broken',
    target: 5,
    minAccountLevel: 3,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_light_shrines_3',
    title: 'Sacred Beacon',
    description: 'Light 3 Warding Shrines.',
    metric: 'shrines_lit',
    target: 3,
    minAccountLevel: 3,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_kill_z1_zombies_10',
    title: 'Forest Purge',
    description: 'Kill 10 Zone 1 zombies.',
    metric: 'z1_zombies_killed',
    target: 10,
    minAccountLevel: 3,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_kill_handheld_6',
    title: 'Trigger Finger',
    description: 'Kill 6 enemies with handheld weapons.',
    metric: 'handheld_kills',
    target: 6,
    minAccountLevel: 3,
    shardReward: DAILY_MISSION_REWARD_SS,
  },

  // Lv.5+ (3 missions)
  {
    id: 'dm_extract_emeralds_3',
    title: 'Emerald Courier',
    description: 'Extract 3 Emeralds on wins.',
    metric: 'emeralds_extracted_win',
    target: 3,
    minAccountLevel: 5,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_use_bm_items_3',
    title: 'Back-Alley Tactics',
    description: 'Use 3 Black Market items.',
    metric: 'bm_items_used',
    target: 3,
    minAccountLevel: 5,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_kill_main_boss_1',
    title: 'Slay the Nightmare',
    description: 'Kill the Main Boss 1 time.',
    metric: 'boss_kills',
    target: 1,
    minAccountLevel: 5,
    shardReward: DAILY_MISSION_REWARD_SS,
  },

  // Lv.7–10+ (2 missions)
  {
    id: 'dm_kill_emerald_stalkers_2',
    title: 'Jade Ambush',
    description: 'Kill 2 Emerald Stalkers.',
    metric: 'emerald_stalkers_killed',
    target: 2,
    minAccountLevel: 7,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
  {
    id: 'dm_survive_night3_raid_1',
    title: 'Last Dawn Stand',
    description: 'Survive Night 3 Zombie Raid.',
    metric: 'night3_raid_survived',
    target: 1,
    minAccountLevel: 10,
    shardReward: DAILY_MISSION_REWARD_SS,
  },

  // Lv.15+ (1 mission)
  {
    id: 'dm_kill_zone2_monster_1',
    title: 'Deep Forest Trophy',
    description: 'Kill 1 Zone 2 Deep Forest monster.',
    metric: 'zone2_monsters_killed',
    target: 1,
    minAccountLevel: 15,
    shardReward: DAILY_MISSION_REWARD_SS,
  },
] as const;

const DAILY_MISSION_MAP = new Map<string, DailyMissionDef>(
  DAILY_MISSION_CATALOG.map((m) => [m.id, m]),
);

export function getDailyMissionById(id: string): DailyMissionDef | null {
  return DAILY_MISSION_MAP.get(id) ?? null;
}

export function getEligibleDailyMissions(accountLevel: number): DailyMissionDef[] {
  const safeLv = Math.max(1, Math.floor(accountLevel));
  return DAILY_MISSION_CATALOG.filter((m) => safeLv >= m.minAccountLevel);
}

export function getUtcWeekKey(now: number = Date.now()): string {
  const d = new Date(now);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function hashStringSeed(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickDailyMissionsForLevel(
  accountLevel: number,
  dateKey: string,
  excludeIds: readonly string[] = [],
  seedSalt = '',
): ActiveDailyMissionState[] {
  const excludeSet = new Set(excludeIds);
  const eligible = getEligibleDailyMissions(accountLevel).filter((m) => !excludeSet.has(m.id));
  const pool = eligible.length >= DAILY_MISSION_COUNT ? eligible : getEligibleDailyMissions(accountLevel);
  const copy = [...pool];
  let seed = hashStringSeed(`${dateKey}:${accountLevel}:${seedSalt}`);

  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  return copy.slice(0, DAILY_MISSION_COUNT).map((def) => ({
    missionId: def.id,
    progress: 0,
    target: def.target,
    completed: false,
    claimed: false,
  }));
}

export function createDefaultDailyMissionsState(
  accountLevel: number = 1,
  now: number = Date.now(),
  seedSalt = '',
): DailyMissionsState {
  const dateKey = getUtcDateKey(now);
  return {
    dateKey,
    rerollsRemaining: DAILY_MISSION_FREE_REROLLS_PER_DAY,
    missions: pickDailyMissionsForLevel(accountLevel, dateKey, [], seedSalt),
    weekKey: getUtcWeekKey(now),
    weeklyCompleted: 0,
    weeklyChestClaimed: false,
  };
}

// ============================================================================
// Win Streak Bounty, Daily Date Helper, Rewarded Ad & IAP Placeholders
// ============================================================================

export function getWinStreakBounty(winStreakInput: number): WinStreakBounty {
  const winStreak = Math.max(0, Math.floor(winStreakInput));
  const isFlameStreak = winStreak >= 2;
  const isBountyActive = winStreak >= 3;

  return {
    winStreak,
    isFlameStreak,
    isBountyActive,
    shardMult: 1.0,
    xpMult: isBountyActive ? 1.35 : isFlameStreak ? 1.15 : 1.0,
    bloodKeyMult: 1,
    badgeLabel: isBountyActive ? 'BOUNTY ACTIVE' : isFlameStreak ? 'FLAME STREAK' : null,
  };
}

export function getUtcDateKey(now: number = Date.now()): string {
  const d = new Date(now);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const REWARDED_AD_DURATION_MS = 1200;

export function requestRewardedAd(_reason: RewardedAdReason): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, REWARDED_AD_DURATION_MS);
  });
}

export function requestSoulShardIapPlaceholder(
  packId: string,
): Promise<{ ok: false; status: 'placeholder'; pack: SoulShardIapPackDef | null; message: string }> {
  const pack = getSoulShardIapPackById(packId);
  return Promise.resolve({
    ok: false,
    status: 'placeholder',
    pack,
    message: pack
      ? `Store billing placeholder for ${pack.name} (${pack.shards} Soul Shards, ${pack.priceUsd}).`
      : 'Unknown Soul Shard IAP pack.',
  });
}
