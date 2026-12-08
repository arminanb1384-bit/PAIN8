import { CURSED_CONTRACTS, getContractById } from '../game/cursedContracts';
import type { MatchEndResult, Role, WeaponId } from '../game/types';
import {
  BLOOD_OFFERINGS,
  BLOOD_VAULT_PRICES,
  CONTRABAND_CATALOG,
  DAILY_MISSION_COUNT,
  DAILY_MISSION_FREE_REROLLS_PER_DAY,
  DAILY_MISSION_REWARD_SS,
  GACHA_CRATES,
  MAX_ACCOUNT_LEVEL,
  MENU_BLACK_MARKET_CONVERSIONS,
  MILESTONE_AUTO_CONTRACT_GRANTS,
  NIGHTMARE_COSMETIC_MILESTONES,
  PASSIVE_GEAR_MAX_LEVEL,
  PERMANENT_WEAPON_CATALOG,
  PERMANENT_WEAPON_MAX_LEVEL,
  ROOM_UPGRADE_MAX_LEVEL,
  SECOND_WEAPON_SLOT_UNLOCK,
  SOUL_SHARD_VALUES,
  SURVIVAL_TALENT_CATALOG,
  WEEKLY_MISSION_CHEST_REWARD,
  WEEKLY_MISSION_CHEST_TARGET,
  calculateBloodKeyMatchBreakdown,
  calculateNightmareXpReward,
  calculateSoulShardsReward,
  createDefaultContrabandStash,
  createDefaultDailyMissionsState,
  createDefaultPassiveGearEquipped,
  createDefaultPassiveGearLevels,
  createDefaultSurvivalTalents,
  extractMatchRiskStats,
  getAccountXpForNextLevel,
  getBlackMarketGearById,
  getContrabandById,
  getDailyMissionById,
  getDirectCardBloodKeyPrice,
  getEligibleDailyMissions,
  getLevelUpRewards,
  getLoadoutItemById,
  getNextRoomUpgradeInfo,
  getNightmareCosmeticById,
  getNightmareProgress,
  getNightmareXpForNextLevel,
  getPassiveGearById,
  getPermanentWeaponById,
  getPermanentWeaponUpgradeCost,
  getRoomUpgradeItemById,
  getRoomUpgradeMaxAllowedLevel,
  getSmugglerPocketCap,
  getSoulShardIapPackById,
  getSoulShardSkinById,
  getSurvivalTalentById,
  getUnlockedCosmeticsForLevel,
  getUnownedVaultContracts,
  getUnownedVaultCosmetics,
  getUtcDateKey,
  getUtcWeekKey,
  getVictoryVaultItemById,
  getWinStreakBounty,
  mapContractRarityToCardRarity,
  pickDailyMissionsForLevel,
  requestRewardedAd,
  resolveMatchExtraction,
  rollGachaCrate,
  type ActiveDailyMissionState,
  type BlackMarketGearId,
  type BlackMarketGearSlot,
  type BloodOfferingId,
  type ContrabandId,
  type ContrabandStash,
  type CosmeticCategory,
  type DailyMissionsState,
  type EmeraldConversionId,
  type EquippedBlackMarketGear,
  type ExtendedMatchStats,
  type GachaCrateId,
  type GachaRollResult,
  type MatchExtractionInput,
  type MatchExtractionResult,
  type MatchRiskStats,
  type NightmareCosmeticDef,
  type NightmareLevelProgress,
  type PassiveGearEquippedState,
  type PassiveGearId,
  type PassiveGearLevels,
  type RoomUpgradeItemId,
  type RoomUpgradeLevels,
  type SoulShardIapPackDef,
  type SoulShardsBreakdownItem,
  type SurvivalTalentId,
  type SurvivalTalentLevels,
  type WinStreakBounty,
} from '../game/metaProgression';

export const CURRENT_SAVE_VERSION = 2;

export type AvatarId =
  | 'plague-mask'
  | 'lantern-scout'
  | 'cursed-skull'
  | 'night-stalker'
  | 'iron-warden'
  | 'blood-hood';

export const VALID_AVATAR_IDS: readonly AvatarId[] = [
  'plague-mask',
  'lantern-scout',
  'cursed-skull',
  'night-stalker',
  'iron-warden',
  'blood-hood',
] as const;

export interface LifetimeStats {
  matchesPlayed: number;
  wins: number;
  nightsSurvived: number;
  zombiesKilled: number;
  totalDamageDealt: number;
  bestSurvivalTime: number;
}

export interface EquippedCosmetics {
  doorSkin: string | null;
  bloodBaitTrail: string | null;
  monsterAura: string | null;
  prestigeTag: string | null;
}

export interface DailyAdShardsState {
  dateKey: string;
  count: number;
}

export interface WatchAdShardsStatus {
  dateKey: string;
  used: number;
  remaining: number;
  limit: number;
  reward: number;
}

export interface LastMatchRewardSnapshot {
  soulShards: number;
  bloodKeys: number;
  nightmareXp: number;
  xp: number;
  emeraldsBanked?: number;
  emeraldsLost?: number;
  lootedSoulShardsPersisted?: number;
  doubled: boolean;
  won: boolean;
}

export interface MatchLaunchLoadout {
  weaponSlots: [WeaponId | null, WeaponId | null];
  weaponLevels: Partial<Record<WeaponId, number>>;
  carryInEmeralds: number;
  contraband: ContrabandId | null;
  talents: SurvivalTalentLevels;
  passiveGearLevels?: PassiveGearLevels;
  passiveGearEquipped?: PassiveGearEquippedState;
}

export interface PlayerProfile {
  version: 1 | 2;
  saveVersion: number;
  callsign: string;
  avatarId: AvatarId;
  xp: number;
  level: number;
  stats: LifetimeStats;
  updatedAt: number;
  soulShards: number;
  bloodKeys: number;
  emeralds: number;
  nightmareXp: number;
  winStreak: number;
  restorableWinStreak: number;
  winsWithoutBossKill: number;
  roomUpgrades: RoomUpgradeLevels;
  unlockedGearIds: BlackMarketGearId[];
  equippedGear: EquippedBlackMarketGear;
  passiveGearLevels: PassiveGearLevels;
  passiveGearEquipped: PassiveGearEquippedState;
  unlockedWeapons: WeaponId[];
  weaponLevels: Partial<Record<WeaponId, number>>;
  secondWeaponSlotUnlocked: boolean;
  equippedWeapons: [WeaponId | null, WeaponId | null];
  carryInEmeralds: number;
  talents: SurvivalTalentLevels;
  contrabandStash: ContrabandStash;
  equippedContraband: ContrabandId | null;
  grantedContractMilestones: number[];
  dailyMissions: DailyMissionsState;
  dailyAdShards: DailyAdShardsState;
  unlockedContractIds: string[];
  unlockedLoadoutIds: string[];
  equippedSurvivorPerk: string | null;
  equippedMonsterRelic: string | null;
  unlockedCosmeticIds: string[];
  equippedCosmetics: EquippedCosmetics;
  pendingBloodOffering: BloodOfferingId | null;
  lastMatchRewards: LastMatchRewardSnapshot | null;
}

export interface PostMatchMetaSummary {
  soulShardsEarned: number;
  shardBreakdown: SoulShardsBreakdownItem[];
  levelUpSoulShards: number;
  bloodKeysEarned: number;
  levelUpBloodKeys: number;
  emeraldsBanked: number;
  emeraldsLost: number;
  emeraldsSavedBySafePouch: number;
  lootedSoulShardsPersisted: number;
  nightmareXpEarned: number;
  beforeNightmare: NightmareLevelProgress;
  afterNightmare: NightmareLevelProgress;
  newlyUnlockedCosmeticIds: string[];
  newlyAutoGrantedContractIds: string[];
  winStreakBefore: number;
  winStreakAfter: number;
  bounty: WinStreakBounty;
  canKeepStreak: boolean;
  canDoubleRewards: boolean;
}

export interface XpBreakdownItem {
  id: 'nights' | 'damage' | 'zombies' | 'victory';
  label: string;
  detail: string;
  xp: number;
  accent?: 'crimson' | 'gold' | 'bone';
}

export interface MatchXpSummary {
  items: XpBreakdownItem[];
  totalXp: number;
  beforeLevel: number;
  beforeXp: number;
  beforeXpRequired: number;
  beforeRankTitle: string;
  afterLevel: number;
  afterXp: number;
  afterXpRequired: number;
  afterRankTitle: string;
  leveledUp: boolean;
  levelsGained: number;
  rankUnlocked: boolean;
}

export interface IAccountStorageAdapter {
  load(): string | null;
  save(serialized: string): void;
  clear(): void;
}

export const ACCOUNT_STORAGE_KEY = 'yna_survivor_account_v1';
export const SAVE_CODE_PREFIX = 'YNA1:';

export class LocalStorageAccountAdapter implements IAccountStorageAdapter {
  private readonly storageKey: string;

  constructor(storageKey: string = ACCOUNT_STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  load(): string | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage.getItem(this.storageKey);
    } catch {
      return null;
    }
  }

  save(serialized: string): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(this.storageKey, serialized);
    } catch {
      // Ignore quota / private mode failures without disrupting gameplay
    }
  }

  clear(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.removeItem(this.storageKey);
    } catch {
      // Ignore storage failures
    }
  }
}

export class MemoryAccountAdapter implements IAccountStorageAdapter {
  private value: string | null = null;

  load(): string | null {
    return this.value;
  }

  save(serialized: string): void {
    this.value = serialized;
  }

  clear(): void {
    this.value = null;
  }
}

export interface RankTier {
  minLevel: number;
  title: string;
}

export const RANK_TIERS: readonly RankTier[] = [
  { minLevel: 25, title: 'NIGHTMARE LEGEND' },
  { minLevel: 20, title: 'BLOOD WEAVER' },
  { minLevel: 15, title: 'APEX SURVIVOR' },
  { minLevel: 10, title: 'CURSE BREAKER' },
  { minLevel: 6, title: 'GRAVE KEEPER' },
  { minLevel: 3, title: 'NIGHT WATCH' },
  { minLevel: 1, title: 'FRESH MEAT' },
] as const;

export function getXpForNextLevel(level: number): number {
  return getAccountXpForNextLevel(level);
}

export function getRankTitle(level: number): string {
  const safeLv = Math.max(1, Math.floor(level));
  for (const tier of RANK_TIERS) {
    if (safeLv >= tier.minLevel) return tier.title;
  }
  return 'FRESH MEAT';
}

export function formatRankLabel(level: number): string {
  return `LV.${Math.max(1, Math.floor(level))} ${getRankTitle(level)}`;
}

export function sanitizeCallsign(raw: string, fallback?: string): string {
  const cleaned = raw
    .replace(/[^\w\s\-'.]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  if (cleaned.length >= 2) return cleaned;
  return fallback ?? generateDefaultCallsign();
}

export function generateDefaultCallsign(): string {
  const digits = Math.floor(100 + Math.random() * 900);
  return `Prey_${digits}`;
}

function getUnlockedWeaponsForLevel(
  level: number,
  ownedList: readonly WeaponId[],
): WeaponId[] {
  const set = new Set<WeaponId>(['pistol']);
  if (level >= 3) {
    set.add('shotgun');
  }
  for (let i = 0; i < ownedList.length; i++) {
    if (getPermanentWeaponById(ownedList[i])) {
      set.add(ownedList[i]);
    }
  }
  return Array.from(set);
}

function applyMilestoneAutoGrants(
  level: number,
  unlockedContractIds: readonly string[],
  grantedMilestones: readonly number[],
): {
  unlockedContractIds: string[];
  grantedMilestones: number[];
  newlyGrantedIds: string[];
} {
  const owned = new Set<string>(unlockedContractIds);
  const grantedSet = new Set<number>(grantedMilestones);
  const newlyGrantedIds: string[] = [];

  for (let i = 0; i < MILESTONE_AUTO_CONTRACT_GRANTS.length; i++) {
    const rule = MILESTONE_AUTO_CONTRACT_GRANTS[i];
    if (level < rule.level || grantedSet.has(rule.level)) continue;
    grantedSet.add(rule.level);

    let remaining = rule.count;
    for (let ci = 0; ci < CURSED_CONTRACTS.length && remaining > 0; ci++) {
      const c = CURSED_CONTRACTS[ci];
      if (c.unlockedByDefault) continue;
      if (mapContractRarityToCardRarity(c.rarity) !== rule.rarity) continue;
      if (owned.has(c.id)) continue;
      owned.add(c.id);
      newlyGrantedIds.push(c.id);
      remaining -= 1;
    }
  }

  return {
    unlockedContractIds: Array.from(owned),
    grantedMilestones: Array.from(grantedSet).sort((a, b) => a - b),
    newlyGrantedIds,
  };
}

export function createDefaultProfile(now: number = Date.now()): PlayerProfile {
  const callsign = generateDefaultCallsign();
  return {
    version: 2,
    saveVersion: CURRENT_SAVE_VERSION,
    callsign,
    avatarId: 'plague-mask',
    xp: 0,
    level: 1,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      nightsSurvived: 0,
      zombiesKilled: 0,
      totalDamageDealt: 0,
      bestSurvivalTime: 0,
    },
    updatedAt: now,
    soulShards: 0,
    bloodKeys: 0,
    emeralds: 0,
    nightmareXp: 0,
    winStreak: 0,
    restorableWinStreak: 0,
    winsWithoutBossKill: 0,
    roomUpgrades: {
      bed: 1,
      door: 1,
    },
    unlockedGearIds: [],
    equippedGear: {
      weapon: null,
      wearable: null,
    },
    passiveGearLevels: createDefaultPassiveGearLevels(),
    passiveGearEquipped: createDefaultPassiveGearEquipped(),
    unlockedWeapons: ['pistol'],
    weaponLevels: { pistol: 1 },
    secondWeaponSlotUnlocked: false,
    equippedWeapons: ['pistol', null],
    carryInEmeralds: 0,
    talents: createDefaultSurvivalTalents(1),
    contrabandStash: createDefaultContrabandStash(),
    equippedContraband: null,
    grantedContractMilestones: [],
    dailyMissions: createDefaultDailyMissionsState(1, now, callsign),
    dailyAdShards: {
      dateKey: getUtcDateKey(now),
      count: 0,
    },
    unlockedContractIds: [],
    unlockedLoadoutIds: [],
    equippedSurvivorPerk: null,
    equippedMonsterRelic: null,
    unlockedCosmeticIds: [],
    equippedCosmetics: {
      doorSkin: null,
      bloodBaitTrail: null,
      monsterAura: null,
      prestigeTag: null,
    },
    pendingBloodOffering: null,
    lastMatchRewards: null,
  };
}

function clampNonNegInt(value: unknown, max = 1_000_000_000): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.floor(value)));
}

function sanitizeStringArray(value: unknown, maxItems = 200): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= maxItems) break;
  }
  return result;
}

function sanitizeNullableId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLevelAndXp(levelInput: number, xpInput: number): { level: number; xp: number } {
  let level = Math.max(1, Math.min(MAX_ACCOUNT_LEVEL, Math.floor(levelInput)));
  let xp = Math.max(0, Math.floor(xpInput));
  let guard = 0;
  while (level < MAX_ACCOUNT_LEVEL && xp >= getXpForNextLevel(level) && guard < 100) {
    xp -= getXpForNextLevel(level);
    level += 1;
    guard += 1;
  }
  if (level >= MAX_ACCOUNT_LEVEL) {
    level = MAX_ACCOUNT_LEVEL;
    xp = 0;
  }
  return { level, xp };
}

function refreshDailyMissionsState(
  rawState: unknown,
  accountLevel: number,
  now: number,
  seedSalt: string,
): DailyMissionsState {
  const dateKey = getUtcDateKey(now);
  const weekKey = getUtcWeekKey(now);
  const eligibleIds = new Set(getEligibleDailyMissions(accountLevel).map((m) => m.id));

  if (!rawState || typeof rawState !== 'object') {
    return createDefaultDailyMissionsState(accountLevel, now, seedSalt);
  }
  const obj = rawState as Record<string, unknown>;
  const sameWeek = obj.weekKey === weekKey;
  const weeklyCompleted = sameWeek ? clampNonNegInt(obj.weeklyCompleted, 999) : 0;
  const weeklyChestClaimed = sameWeek ? Boolean(obj.weeklyChestClaimed) : false;

  if (obj.dateKey !== dateKey || !Array.isArray(obj.missions)) {
    return {
      dateKey,
      rerollsRemaining: DAILY_MISSION_FREE_REROLLS_PER_DAY,
      missions: pickDailyMissionsForLevel(accountLevel, dateKey, [], seedSalt),
      weekKey,
      weeklyCompleted,
      weeklyChestClaimed,
    };
  }

  const rerollsRemaining = clampNonNegInt(
    obj.rerollsRemaining,
    DAILY_MISSION_FREE_REROLLS_PER_DAY,
  );
  const validMissions: ActiveDailyMissionState[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < obj.missions.length && validMissions.length < DAILY_MISSION_COUNT; i++) {
    const rawM = obj.missions[i] as Record<string, unknown> | null;
    if (!rawM || typeof rawM !== 'object') continue;
    const id = typeof rawM.missionId === 'string' ? rawM.missionId : '';
    const def = getDailyMissionById(id);
    if (!def || !eligibleIds.has(def.id) || usedIds.has(def.id)) continue;
    usedIds.add(def.id);
    const progress = clampNonNegInt(rawM.progress, def.target);
    const completed = Boolean(rawM.completed) || progress >= def.target;
    const claimed = completed && Boolean(rawM.claimed);
    validMissions.push({
      missionId: def.id,
      progress: completed ? def.target : progress,
      target: def.target,
      completed,
      claimed,
    });
  }

  if (validMissions.length < DAILY_MISSION_COUNT) {
    const replacements = pickDailyMissionsForLevel(
      accountLevel,
      dateKey,
      Array.from(usedIds),
      `${seedSalt}:fill`,
    );
    for (let i = 0; i < replacements.length && validMissions.length < DAILY_MISSION_COUNT; i++) {
      if (!usedIds.has(replacements[i].missionId)) {
        usedIds.add(replacements[i].missionId);
        validMissions.push(replacements[i]);
      }
    }
  }

  return {
    dateKey,
    rerollsRemaining,
    missions: validMissions,
    weekKey,
    weeklyCompleted,
    weeklyChestClaimed,
  };
}

/**
 * Explicit save migration guard from v1 (or unversioned legacy saves) to CURRENT_SAVE_VERSION (v2).
 * Never throws or drops earned currencies, levels, stats, contracts, or unlocked gear.
 */
export function migrateProfilePayload(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawSaveVersion =
    typeof obj.saveVersion === 'number' && Number.isFinite(obj.saveVersion)
      ? Math.floor(obj.saveVersion)
      : typeof obj.version === 'number' && Number.isFinite(obj.version)
        ? Math.floor(obj.version)
        : 1;

  if (rawSaveVersion < 1 || rawSaveVersion > CURRENT_SAVE_VERSION) {
    return null;
  }

  if (rawSaveVersion === CURRENT_SAVE_VERSION) {
    return obj;
  }

  // Upgrade v1 -> v2 preserving all progress & migrating legacy weapon gear into permanent arsenal
  const legacyGear = sanitizeStringArray(obj.unlockedGearIds);
  const migratedWeapons = new Set<string>(sanitizeStringArray(obj.unlockedWeapons));
  migratedWeapons.add('pistol');
  if (legacyGear.includes('shotgun')) migratedWeapons.add('shotgun');
  if (legacyGear.includes('rifle')) migratedWeapons.add('rifle');

  const legacyEquipped =
    obj.equippedGear && typeof obj.equippedGear === 'object'
      ? (obj.equippedGear as Record<string, unknown>)
      : {};
  const legacyWeapon =
    legacyEquipped.weapon === 'rifle' || legacyEquipped.weapon === 'shotgun'
      ? (legacyEquipped.weapon as WeaponId)
      : 'pistol';

  return {
    ...obj,
    version: 2,
    saveVersion: CURRENT_SAVE_VERSION,
    unlockedWeapons:
      Array.isArray(obj.unlockedWeapons) && obj.unlockedWeapons.length > 0
        ? obj.unlockedWeapons
        : Array.from(migratedWeapons),
    equippedWeapons: Array.isArray(obj.equippedWeapons)
      ? obj.equippedWeapons
      : [legacyWeapon, null],
  };
}

export function validateAndNormalizeProfile(raw: unknown): PlayerProfile | null {
  const obj = migrateProfilePayload(raw);
  if (!obj) return null;

  const avatarId: AvatarId =
    typeof obj.avatarId === 'string' &&
    (VALID_AVATAR_IDS as readonly string[]).includes(obj.avatarId)
      ? (obj.avatarId as AvatarId)
      : 'plague-mask';

  const rawCallsign = typeof obj.callsign === 'string' ? obj.callsign : '';
  const callsign = sanitizeCallsign(rawCallsign);

  const rawLevel =
    typeof obj.level === 'number' && Number.isFinite(obj.level) ? obj.level : 1;
  const rawXp = typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? obj.xp : 0;
  const { level, xp } = normalizeLevelAndXp(rawLevel, rawXp);

  const s = (obj.stats && typeof obj.stats === 'object'
    ? obj.stats
    : {}) as Record<string, unknown>;

  const stats: LifetimeStats = {
    matchesPlayed: clampNonNegInt(s.matchesPlayed),
    wins: clampNonNegInt(s.wins),
    nightsSurvived: clampNonNegInt(s.nightsSurvived),
    zombiesKilled: clampNonNegInt(s.zombiesKilled),
    totalDamageDealt: clampNonNegInt(s.totalDamageDealt),
    bestSurvivalTime: clampNonNegInt(s.bestSurvivalTime),
  };

  if (stats.wins > stats.matchesPlayed) {
    stats.matchesPlayed = stats.wins;
  }

  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) && obj.updatedAt > 0
      ? Math.floor(obj.updatedAt)
      : Date.now();

  const soulShards = clampNonNegInt(obj.soulShards);
  const bloodKeys = clampNonNegInt(obj.bloodKeys);
  const emeralds = clampNonNegInt(obj.emeralds);
  const nightmareXp = clampNonNegInt(obj.nightmareXp);
  const winStreak = clampNonNegInt(obj.winStreak, 9999);
  const restorableWinStreak =
    winStreak === 0 ? clampNonNegInt(obj.restorableWinStreak, 9999) : 0;
  const winsWithoutBossKill = clampNonNegInt(obj.winsWithoutBossKill, 9999);

  const maxRoomUpgradeForAccount = getRoomUpgradeMaxAllowedLevel(level);
  const rawRoomUpgrades = (obj.roomUpgrades && typeof obj.roomUpgrades === 'object'
    ? obj.roomUpgrades
    : {}) as Record<string, unknown>;
  const clampRoomLv = (val: unknown): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return 1;
    return Math.max(1, Math.min(ROOM_UPGRADE_MAX_LEVEL, maxRoomUpgradeForAccount, Math.floor(val)));
  };
  const roomUpgrades: RoomUpgradeLevels = {
    bed: clampRoomLv(rawRoomUpgrades.bed),
    door: clampRoomLv(rawRoomUpgrades.door),
  };

  const unlockedGearIds = sanitizeStringArray(obj.unlockedGearIds).filter(
    (id): id is BlackMarketGearId => getBlackMarketGearById(id) !== null,
  );
  const rawEquippedGear = (obj.equippedGear && typeof obj.equippedGear === 'object'
    ? obj.equippedGear
    : {}) as Record<string, unknown>;
  const validateGearSlot = (
    val: unknown,
    slot: BlackMarketGearSlot,
  ): BlackMarketGearId | null => {
    const id = sanitizeNullableId(val);
    if (!id || !unlockedGearIds.includes(id as BlackMarketGearId)) return null;
    const def = getBlackMarketGearById(id);
    return def && def.slot === slot ? def.id : null;
  };
  const equippedGear: EquippedBlackMarketGear = {
    weapon: validateGearSlot(rawEquippedGear.weapon, 'weapon'),
    wearable: validateGearSlot(rawEquippedGear.wearable, 'wearable'),
  };

  // Upgradable Passive Gear (Armored Vest & Swift Boots) + safe legacy migration
  const hasLegacyArmoredVest =
    unlockedGearIds.includes('armored_vest') || equippedGear.wearable === 'armored_vest';
  const hasLegacySwiftBoots =
    unlockedGearIds.includes('speed_boots') || equippedGear.wearable === 'speed_boots';

  const rawPassiveLevels = (obj.passiveGearLevels && typeof obj.passiveGearLevels === 'object'
    ? obj.passiveGearLevels
    : {}) as Record<string, unknown>;
  const rawPassiveEquipped = (obj.passiveGearEquipped && typeof obj.passiveGearEquipped === 'object'
    ? obj.passiveGearEquipped
    : {}) as Record<string, unknown>;

  const parsePassiveGearLv = (rawVal: unknown, legacyOwned: boolean): number => {
    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
      return Math.max(0, Math.min(PASSIVE_GEAR_MAX_LEVEL, Math.floor(rawVal)));
    }
    return legacyOwned ? 1 : 0;
  };

  const armoredVestLv = parsePassiveGearLv(rawPassiveLevels.armored_vest, hasLegacyArmoredVest);
  const swiftBootsLv = parsePassiveGearLv(
    rawPassiveLevels.swift_boots ?? rawPassiveLevels.speed_boots,
    hasLegacySwiftBoots,
  );
  const passiveGearLevels: PassiveGearLevels = {
    armored_vest: armoredVestLv,
    swift_boots: swiftBootsLv,
  };

  const parsePassiveGearEq = (rawEqVal: unknown, lv: number, legacyOwned: boolean): boolean => {
    if (lv <= 0) return false;
    if (typeof rawEqVal === 'boolean') return rawEqVal;
    return legacyOwned || lv > 0;
  };

  const passiveGearEquipped: PassiveGearEquippedState = {
    armored_vest: parsePassiveGearEq(
      rawPassiveEquipped.armored_vest,
      armoredVestLv,
      hasLegacyArmoredVest,
    ),
    swift_boots: parsePassiveGearEq(
      rawPassiveEquipped.swift_boots ?? rawPassiveEquipped.speed_boots,
      swiftBootsLv,
      hasLegacySwiftBoots,
    ),
  };

  // Permanent Weapons, 2nd Slot & Weapon Levels
  const rawUnlockedWeapons = sanitizeStringArray(obj.unlockedWeapons).filter(
    (id): id is WeaponId => getPermanentWeaponById(id) !== null,
  );
  const unlockedWeapons = getUnlockedWeaponsForLevel(level, rawUnlockedWeapons);

  const rawWeaponLevels = (obj.weaponLevels && typeof obj.weaponLevels === 'object'
    ? obj.weaponLevels
    : {}) as Record<string, unknown>;
  const weaponLevels: Partial<Record<WeaponId, number>> = {};
  for (let i = 0; i < unlockedWeapons.length; i++) {
    const wId = unlockedWeapons[i];
    const lvVal = rawWeaponLevels[wId];
    weaponLevels[wId] =
      typeof lvVal === 'number' && Number.isFinite(lvVal)
        ? Math.max(1, Math.min(PERMANENT_WEAPON_MAX_LEVEL, Math.floor(lvVal)))
        : 1;
  }

  const secondWeaponSlotUnlocked = Boolean(obj.secondWeaponSlotUnlocked);
  const hasEqWeapons = Array.isArray(obj.equippedWeapons) && obj.equippedWeapons.length > 0;
  const rawEqWeapons = hasEqWeapons ? (obj.equippedWeapons as unknown[]) : [];
  const rawSlot0 = rawEqWeapons[0];
  const rawSlot1 = typeof rawEqWeapons[1] === 'string' ? (rawEqWeapons[1] as WeaponId) : null;
  const slot0: WeaponId | null = !hasEqWeapons
    ? 'pistol'
    : rawSlot0 === null
      ? null
      : typeof rawSlot0 === 'string' && unlockedWeapons.includes(rawSlot0 as WeaponId)
        ? (rawSlot0 as WeaponId)
        : 'pistol';
  const slot1: WeaponId | null =
    secondWeaponSlotUnlocked && rawSlot1 && unlockedWeapons.includes(rawSlot1) && rawSlot1 !== slot0
      ? rawSlot1
      : null;
  const equippedWeapons: [WeaponId | null, WeaponId | null] = [slot0, slot1];

  // Survival Talents (safe migration: default missing bedMastery / printerOverclock with ?? 0)
  const rawTalents = (obj.talents && typeof obj.talents === 'object'
    ? obj.talents
    : {}) as Record<string, unknown>;
  const talents: SurvivalTalentLevels = createDefaultSurvivalTalents(level);
  for (let i = 0; i < SURVIVAL_TALENT_CATALOG.length; i++) {
    const tDef = SURVIVAL_TALENT_CATALOG[i];
    const rawVal = rawTalents[tDef.id] ?? 0;
    const parsedLv =
      typeof rawVal === 'number' && Number.isFinite(rawVal) ? Math.floor(rawVal) : 0;
    const minLv = tDef.id === 'smuggler_pocket' && level >= 5 ? 1 : 0;
    talents[tDef.id] = Math.max(minLv, Math.min(tDef.maxLevel, parsedLv));
  }
  talents.bedMastery = talents.bedMastery ?? 0;
  talents.printerOverclock = talents.printerOverclock ?? 0;

  const smugglerCap = getSmugglerPocketCap(talents, level);
  const carryInEmeralds = Math.min(
    emeralds,
    smugglerCap,
    clampNonNegInt(obj.carryInEmeralds, 3),
  );

  // Contraband Stash & Active Selection
  const rawStash = (obj.contrabandStash && typeof obj.contrabandStash === 'object'
    ? obj.contrabandStash
    : {}) as Record<string, unknown>;
  const contrabandStash: ContrabandStash = createDefaultContrabandStash();
  for (let i = 0; i < CONTRABAND_CATALOG.length; i++) {
    const cDef = CONTRABAND_CATALOG[i];
    contrabandStash[cDef.id] = clampNonNegInt(rawStash[cDef.id], 999);
  }
  const rawEqContraband = sanitizeNullableId(obj.equippedContraband);
  const equippedContraband: ContrabandId | null =
    rawEqContraband &&
    getContrabandById(rawEqContraband) !== null &&
    contrabandStash[rawEqContraband as ContrabandId] > 0
      ? (rawEqContraband as ContrabandId)
      : null;

  const rawDailyAd = (obj.dailyAdShards && typeof obj.dailyAdShards === 'object'
    ? obj.dailyAdShards
    : {}) as Record<string, unknown>;
  const dailyAdDateKey =
    typeof rawDailyAd.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDailyAd.dateKey)
      ? rawDailyAd.dateKey
      : getUtcDateKey(updatedAt);
  const dailyAdShards: DailyAdShardsState = {
    dateKey: dailyAdDateKey,
    count: clampNonNegInt(rawDailyAd.count, SOUL_SHARD_VALUES.WATCH_AD_DAILY_LIMIT),
  };

  // Zero-Duplicate Auto-Grant Milestones (2 Rare @Lv.10, 2 Epic @Lv.20, 1 Legendary @Lv.25)
  const rawGrantedMilestones = Array.isArray(obj.grantedContractMilestones)
    ? obj.grantedContractMilestones
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
        .map((v) => Math.floor(v))
    : [];
  const rawContractIds = sanitizeStringArray(obj.unlockedContractIds).filter(
    (id) => getContractById(id) !== null,
  );
  const milestoneResult = applyMilestoneAutoGrants(level, rawContractIds, rawGrantedMilestones);
  const unlockedContractIds = milestoneResult.unlockedContractIds;
  const grantedContractMilestones = milestoneResult.grantedMilestones;

  const unlockedLoadoutIds = sanitizeStringArray(obj.unlockedLoadoutIds).filter(
    (id) => getLoadoutItemById(id) !== null,
  );

  const rawSurvivorPerk = sanitizeNullableId(obj.equippedSurvivorPerk);
  const survivorPerkDef = rawSurvivorPerk ? getLoadoutItemById(rawSurvivorPerk) : null;
  const equippedSurvivorPerk =
    survivorPerkDef &&
    survivorPerkDef.slot === 'survivorPerk' &&
    unlockedLoadoutIds.includes(survivorPerkDef.id)
      ? survivorPerkDef.id
      : null;

  const rawMonsterRelic = sanitizeNullableId(obj.equippedMonsterRelic);
  const monsterRelicDef = rawMonsterRelic ? getLoadoutItemById(rawMonsterRelic) : null;
  const equippedMonsterRelic =
    monsterRelicDef &&
    monsterRelicDef.slot === 'monsterRelic' &&
    unlockedLoadoutIds.includes(monsterRelicDef.id)
      ? monsterRelicDef.id
      : null;

  const nightmareProgress = getNightmareProgress(nightmareXp);
  const milestoneCosmetics = getUnlockedCosmeticsForLevel(Math.max(level, nightmareProgress.level)).map(
    (c) => c.id,
  );
  const unlockedCosmeticIds = Array.from(
    new Set([...sanitizeStringArray(obj.unlockedCosmeticIds), ...milestoneCosmetics]),
  );

  const rawEq = (obj.equippedCosmetics && typeof obj.equippedCosmetics === 'object'
    ? obj.equippedCosmetics
    : {}) as Record<string, unknown>;

  const validateCosmeticSlot = (
    idVal: unknown,
    category: CosmeticCategory,
  ): string | null => {
    const id = sanitizeNullableId(idVal);
    if (!id || !unlockedCosmeticIds.includes(id)) return null;
    if (category === 'prestigeTag') {
      const vaultItem = getVictoryVaultItemById(id);
      return vaultItem && vaultItem.kind === 'prestige_tag' ? id : null;
    }
    const def = getNightmareCosmeticById(id) ?? getSoulShardSkinById(id);
    return def && def.category === category ? id : null;
  };

  const equippedCosmetics: EquippedCosmetics = {
    doorSkin: validateCosmeticSlot(rawEq.doorSkin, 'doorSkin'),
    bloodBaitTrail: validateCosmeticSlot(rawEq.bloodBaitTrail, 'bloodBaitTrail'),
    monsterAura: validateCosmeticSlot(rawEq.monsterAura, 'monsterAura'),
    prestigeTag: validateCosmeticSlot(rawEq.prestigeTag, 'prestigeTag'),
  };

  const pendingBloodOffering: BloodOfferingId | null =
    obj.pendingBloodOffering === 'cursed_reroll_plus' ? 'cursed_reroll_plus' : null;

  let lastMatchRewards: LastMatchRewardSnapshot | null = null;
  if (obj.lastMatchRewards && typeof obj.lastMatchRewards === 'object') {
    const lmr = obj.lastMatchRewards as Record<string, unknown>;
    lastMatchRewards = {
      soulShards: clampNonNegInt(lmr.soulShards),
      bloodKeys: clampNonNegInt(lmr.bloodKeys),
      nightmareXp: clampNonNegInt(lmr.nightmareXp),
      xp: clampNonNegInt(lmr.xp),
      emeraldsBanked: clampNonNegInt(lmr.emeraldsBanked),
      emeraldsLost: clampNonNegInt(lmr.emeraldsLost),
      lootedSoulShardsPersisted: clampNonNegInt(lmr.lootedSoulShardsPersisted),
      doubled: Boolean(lmr.doubled),
      won: Boolean(lmr.won),
    };
  }

  const dailyMissions = refreshDailyMissionsState(obj.dailyMissions, level, Date.now(), callsign);

  return {
    version: 2,
    saveVersion: CURRENT_SAVE_VERSION,
    callsign,
    avatarId,
    xp,
    level,
    stats,
    updatedAt,
    soulShards,
    bloodKeys,
    emeralds,
    nightmareXp,
    winStreak,
    restorableWinStreak,
    winsWithoutBossKill,
    roomUpgrades,
    unlockedGearIds,
    equippedGear,
    passiveGearLevels,
    passiveGearEquipped,
    unlockedWeapons,
    weaponLevels,
    secondWeaponSlotUnlocked,
    equippedWeapons,
    carryInEmeralds,
    talents,
    contrabandStash,
    equippedContraband,
    grantedContractMilestones,
    dailyMissions,
    dailyAdShards,
    unlockedContractIds,
    unlockedLoadoutIds,
    equippedSurvivorPerk,
    equippedMonsterRelic,
    unlockedCosmeticIds,
    equippedCosmetics,
    pendingBloodOffering,
    lastMatchRewards,
  };
}

function toBase64Utf8(text: string): string {
  if (typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  return Buffer.from(text, 'utf-8').toString('base64');
}

function fromBase64Utf8(encoded: string): string {
  if (typeof atob === 'function') {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(encoded, 'base64').toString('utf-8');
}

export function calculateMatchXp(result: MatchEndResult): {
  items: XpBreakdownItem[];
  totalXp: number;
} {
  const survivalSec = Math.max(0, Math.floor(result.stats.time ?? 0));
  const ext = result.stats as ExtendedMatchStats;
  const bossKilled = Boolean(ext.bossKilled);
  const hasLoot =
    (ext.cratesLooted ?? 0) > 0 ||
    (ext.forestCratesBroken ?? 0) > 0 ||
    (ext.emeraldsLooted ?? 0) > 0 ||
    (result.stats.dmg ?? 0) >= 150;

  if (result.won) {
    const victoryXp = 100;
    const bossXp = bossKilled ? 25 : 0;
    const lootXp = hasLoot ? 10 : 0;
    const items: XpBreakdownItem[] = [
      {
        id: 'victory',
        label: 'Victory Base',
        detail: `${survivalSec}s survived`,
        xp: victoryXp,
        accent: 'gold',
      },
      {
        id: 'zombies',
        label: 'Boss Slain',
        detail: bossKilled ? 'Main Boss killed' : 'Dawn survival',
        xp: bossXp,
        accent: 'crimson',
      },
      {
        id: 'damage',
        label: 'Forest & Loot',
        detail: hasLoot ? 'Active run' : 'Passive run',
        xp: lootXp,
        accent: 'bone',
      },
    ];
    return { items, totalXp: victoryXp + bossXp + lootXp };
  }

  const ratio = Math.max(0, Math.min(1, survivalSec / 240));
  const survivalXp = Math.round(35 + ratio * (65 - 35));
  const items: XpBreakdownItem[] = [
    {
      id: 'nights',
      label: 'Survival Time',
      detail: `${survivalSec}s / 240s`,
      xp: survivalXp,
      accent: 'bone',
    },
  ];
  return { items, totalXp: survivalXp };
}

export class AccountStorageService {
  private adapter: IAccountStorageAdapter;
  private cached: PlayerProfile | null = null;

  constructor(adapter: IAccountStorageAdapter = new LocalStorageAccountAdapter()) {
    this.adapter = adapter;
  }

  setAdapter(adapter: IAccountStorageAdapter): void {
    this.adapter = adapter;
    this.cached = null;
  }

  ensureGuestProfile(): PlayerProfile {
    return this.getProfile();
  }

  getProfile(): PlayerProfile {
    if (this.cached) return this.cached;
    const raw = this.adapter.load();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const valid = validateAndNormalizeProfile(parsed);
        if (valid) {
          this.cached = valid;
          return valid;
        }
      } catch {
        // Corrupted payload falls through to a fresh silent guest profile
      }
    }
    const created = createDefaultProfile();
    this.saveProfile(created);
    return created;
  }

  saveProfile(profile: PlayerProfile): PlayerProfile {
    const normalized = validateAndNormalizeProfile(profile) ?? createDefaultProfile();
    const stamped: PlayerProfile = {
      ...normalized,
      saveVersion: CURRENT_SAVE_VERSION,
      version: 2,
      updatedAt: Date.now(),
    };
    this.cached = stamped;
    this.adapter.save(JSON.stringify(stamped));
    return stamped;
  }

  updateIdentity(patch: { callsign?: string; avatarId?: AvatarId }): PlayerProfile {
    const current = this.getProfile();
    const nextCallsign =
      patch.callsign !== undefined
        ? sanitizeCallsign(patch.callsign, current.callsign)
        : current.callsign;
    const nextAvatar =
      patch.avatarId && (VALID_AVATAR_IDS as readonly string[]).includes(patch.avatarId)
        ? patch.avatarId
        : current.avatarId;

    return this.saveProfile({
      ...current,
      callsign: nextCallsign,
      avatarId: nextAvatar,
    });
  }

  unlockLoadoutItem(
    _itemId: string,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    return {
      ok: false,
      error: 'Legacy loadout items are deprecated. Use Permanent Weapons & Survival Talents.',
    };
  }

  // ============================================================================
  // Permanent Weapons, 2nd Slot, Menu Weapon Levels, Talents, Carry-In & Contraband
  // ============================================================================

  unlockPermanentWeapon(
    weaponId: WeaponId,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const def = getPermanentWeaponById(weaponId);
    if (!def) {
      return { ok: false, error: 'Unknown weapon.' };
    }
    const current = this.getProfile();
    if (current.unlockedWeapons.includes(weaponId)) {
      return { ok: false, error: `${def.name} is already unlocked.` };
    }
    if (current.level < def.requiredAccountLevel) {
      return {
        ok: false,
        error: `Requires Account Lv.${def.requiredAccountLevel} to unlock ${def.name}.`,
      };
    }
    if (current.soulShards < def.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }
    if (current.emeralds < def.emeraldCost) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - def.shardCost,
      emeralds: current.emeralds - def.emeraldCost,
      unlockedWeapons: [...current.unlockedWeapons, weaponId],
      weaponLevels: {
        ...current.weaponLevels,
        [weaponId]: Math.max(1, current.weaponLevels[weaponId] ?? 1),
      },
    });
    return { ok: true, profile: updated };
  }

  upgradePermanentWeapon(
    weaponId: WeaponId,
  ): { ok: true; profile: PlayerProfile; newLevel: number; shardCost: number } | { ok: false; error: string } {
    const def = getPermanentWeaponById(weaponId);
    if (!def) {
      return { ok: false, error: 'Unknown weapon.' };
    }
    const current = this.getProfile();
    if (!current.unlockedWeapons.includes(weaponId)) {
      return { ok: false, error: `${def.name} must be unlocked first.` };
    }
    const curLv = Math.max(1, current.weaponLevels[weaponId] ?? 1);
    if (curLv >= PERMANENT_WEAPON_MAX_LEVEL) {
      return { ok: false, error: `${def.name} is already at max Lv.${PERMANENT_WEAPON_MAX_LEVEL}.` };
    }
    const targetLv = curLv + 1;
    const cost = getPermanentWeaponUpgradeCost(targetLv);
    if (cost === null) {
      return { ok: false, error: 'Weapon upgrade tier unavailable.' };
    }
    if (current.soulShards < cost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - cost,
      weaponLevels: {
        ...current.weaponLevels,
        [weaponId]: targetLv,
      },
    });
    return { ok: true, profile: updated, newLevel: targetLv, shardCost: cost };
  }

  unlockSecondWeaponSlot():
    | { ok: true; profile: PlayerProfile }
    | { ok: false; error: string } {
    const current = this.getProfile();
    if (current.secondWeaponSlotUnlocked) {
      return { ok: false, error: '2nd Weapon Slot is already unlocked.' };
    }
    if (current.level < SECOND_WEAPON_SLOT_UNLOCK.requiredAccountLevel) {
      return {
        ok: false,
        error: `Requires Account Lv.${SECOND_WEAPON_SLOT_UNLOCK.requiredAccountLevel} to unlock 2nd Weapon Slot.`,
      };
    }
    if (current.soulShards < SECOND_WEAPON_SLOT_UNLOCK.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }
    if (current.emeralds < SECOND_WEAPON_SLOT_UNLOCK.emeraldCost) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - SECOND_WEAPON_SLOT_UNLOCK.shardCost,
      emeralds: current.emeralds - SECOND_WEAPON_SLOT_UNLOCK.emeraldCost,
      secondWeaponSlotUnlocked: true,
    });
    return { ok: true, profile: updated };
  }

  equipWeaponSlot(
    slot: 0 | 1,
    weaponId: WeaponId | null,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const current = this.getProfile();
    if (slot === 1 && weaponId !== null && !current.secondWeaponSlotUnlocked) {
      return { ok: false, error: '2nd Weapon Slot is locked (unlocks at Lv.8 for 500 SS + 3E).' };
    }
    if (weaponId !== null && !current.unlockedWeapons.includes(weaponId)) {
      return { ok: false, error: 'Weapon is not unlocked yet.' };
    }

    const nextSlots: [WeaponId | null, WeaponId | null] = [
      current.equippedWeapons[0],
      current.equippedWeapons[1],
    ];
    if (slot === 0) {
      nextSlots[0] = weaponId;
      if (weaponId !== null && nextSlots[1] === weaponId) {
        nextSlots[1] = null;
      }
    } else {
      nextSlots[1] = weaponId !== null && weaponId === nextSlots[0] ? null : weaponId;
    }

    const updated = this.saveProfile({
      ...current,
      equippedWeapons: nextSlots,
    });
    return { ok: true, profile: updated };
  }

  unequipWeapon(
    target: 0 | 1 | WeaponId,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    if (target === 0 || target === 1) {
      return this.equipWeaponSlot(target, null);
    }
    const current = this.getProfile();
    const nextSlots: [WeaponId | null, WeaponId | null] = [
      current.equippedWeapons[0] === target ? null : current.equippedWeapons[0],
      current.equippedWeapons[1] === target ? null : current.equippedWeapons[1],
    ];
    const updated = this.saveProfile({
      ...current,
      equippedWeapons: nextSlots,
    });
    return { ok: true, profile: updated };
  }

  upgradeSurvivalTalent(
    talentId: SurvivalTalentId,
  ):
    | { ok: true; profile: PlayerProfile; newLevel: number }
    | { ok: false; error: string } {
    const def = getSurvivalTalentById(talentId);
    if (!def) {
      return { ok: false, error: 'Unknown survival talent.' };
    }
    const current = this.getProfile();
    const curLv = Math.max(0, current.talents[talentId] ?? 0);
    if (curLv >= def.maxLevel) {
      return { ok: false, error: `${def.name} is already maxed.` };
    }
    const nextTier = def.tiers[curLv];
    if (!nextTier) {
      return { ok: false, error: 'Talent tier unavailable.' };
    }
    if (current.level < nextTier.requiredAccountLevel) {
      return {
        ok: false,
        error: `Requires Account Lv.${nextTier.requiredAccountLevel} for ${def.name} Lv.${nextTier.level}.`,
      };
    }
    if (current.soulShards < nextTier.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }
    if (current.emeralds < nextTier.emeraldCost) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - nextTier.shardCost,
      emeralds: current.emeralds - nextTier.emeraldCost,
      talents: {
        ...current.talents,
        [talentId]: nextTier.level,
      },
    });
    return { ok: true, profile: updated, newLevel: nextTier.level };
  }

  upgradePassiveGear(
    gearId: PassiveGearId,
  ):
    | { ok: true; profile: PlayerProfile; newLevel: number; shardCost: number }
    | { ok: false; error: string } {
    const def = getPassiveGearById(gearId);
    if (!def) {
      return { ok: false, error: 'Unknown passive gear.' };
    }
    const current = this.getProfile();
    const curLv = Math.max(0, Math.min(def.maxLevel, current.passiveGearLevels[gearId] ?? 0));
    if (curLv >= def.maxLevel) {
      return { ok: false, error: `${def.name} is already at max Lv.${def.maxLevel}.` };
    }
    const nextTier = def.tiers[curLv];
    if (!nextTier) {
      return { ok: false, error: 'Passive gear tier unavailable.' };
    }
    if (current.soulShards < nextTier.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - nextTier.shardCost,
      passiveGearLevels: {
        ...current.passiveGearLevels,
        [gearId]: nextTier.level,
      },
      passiveGearEquipped: {
        ...current.passiveGearEquipped,
        [gearId]: curLv === 0 ? true : current.passiveGearEquipped[gearId],
      },
    });
    return { ok: true, profile: updated, newLevel: nextTier.level, shardCost: nextTier.shardCost };
  }

  togglePassiveGearEquip(
    gearId: PassiveGearId,
  ): { ok: true; profile: PlayerProfile; equipped: boolean } | { ok: false; error: string } {
    const def = getPassiveGearById(gearId);
    if (!def) {
      return { ok: false, error: 'Unknown passive gear.' };
    }
    const current = this.getProfile();
    const curLv = Math.max(0, current.passiveGearLevels[gearId] ?? 0);
    if (curLv <= 0) {
      return { ok: false, error: `Purchase ${def.name} first.` };
    }
    const nextEquipped = !current.passiveGearEquipped[gearId];
    const updated = this.saveProfile({
      ...current,
      passiveGearEquipped: {
        ...current.passiveGearEquipped,
        [gearId]: nextEquipped,
      },
    });
    return { ok: true, profile: updated, equipped: nextEquipped };
  }

  setCarryInEmeralds(
    rawAmount: number,
  ): { ok: true; profile: PlayerProfile; carryInEmeralds: number } | { ok: false; error: string } {
    const current = this.getProfile();
    const cap = getSmugglerPocketCap(current.talents, current.level);
    if (cap <= 0) {
      return {
        ok: false,
        error: 'Smuggler Pocket unlocks at Account Lv.5 to carry Emeralds into matches.',
      };
    }
    const safeReq = Math.max(0, Math.floor(Number.isFinite(rawAmount) ? rawAmount : 0));
    const maxAllowed = Math.min(cap, current.emeralds);
    const clamped = Math.min(maxAllowed, safeReq);
    const updated = this.saveProfile({
      ...current,
      carryInEmeralds: clamped,
    });
    return { ok: true, profile: updated, carryInEmeralds: clamped };
  }

  buyContraband(
    contrabandId: ContrabandId,
    autoEquip = true,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const def = getContrabandById(contrabandId);
    if (!def) {
      return { ok: false, error: 'Unknown Contraband item.' };
    }
    const current = this.getProfile();
    if (current.emeralds < def.emeraldCost) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }
    const nextCount = (current.contrabandStash[contrabandId] ?? 0) + 1;
    const updated = this.saveProfile({
      ...current,
      emeralds: current.emeralds - def.emeraldCost,
      contrabandStash: {
        ...current.contrabandStash,
        [contrabandId]: nextCount,
      },
      equippedContraband:
        autoEquip || current.equippedContraband === null
          ? contrabandId
          : current.equippedContraband,
    });
    return { ok: true, profile: updated };
  }

  equipContraband(
    contrabandId: ContrabandId | null,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const current = this.getProfile();
    if (contrabandId === null) {
      return {
        ok: true,
        profile: this.saveProfile({ ...current, equippedContraband: null }),
      };
    }
    if (!getContrabandById(contrabandId)) {
      return { ok: false, error: 'Unknown Contraband item.' };
    }
    if ((current.contrabandStash[contrabandId] ?? 0) <= 0) {
      return { ok: false, error: 'Out of stock. Purchase this Contraband with Emeralds first.' };
    }
    const updated = this.saveProfile({
      ...current,
      equippedContraband: contrabandId,
    });
    return { ok: true, profile: updated };
  }

  /**
   * Consumes single-use launch items (Carry-In Emeralds + active Contraband) at match start
   * and returns the authoritative launch loadout for GameEngine.startMatch().
   */
  consumeMatchLaunchLoadout(): MatchLaunchLoadout {
    const current = this.getProfile();
    const cap = getSmugglerPocketCap(current.talents, current.level);
    const actualCarryIn = Math.max(
      0,
      Math.min(cap, current.emeralds, current.carryInEmeralds),
    );

    let activeContraband: ContrabandId | null = current.equippedContraband;
    const nextStash: ContrabandStash = { ...current.contrabandStash };
    if (activeContraband && (nextStash[activeContraband] ?? 0) > 0) {
      nextStash[activeContraband] = Math.max(0, nextStash[activeContraband] - 1);
    } else {
      activeContraband = null;
    }

    const nextEquippedContraband =
      activeContraband && nextStash[activeContraband] > 0 ? activeContraband : null;

    if (actualCarryIn > 0 || activeContraband !== null) {
      const nextEmeralds = Math.max(0, current.emeralds - actualCarryIn);
      this.saveProfile({
        ...current,
        emeralds: nextEmeralds,
        carryInEmeralds: Math.min(current.carryInEmeralds, cap, nextEmeralds),
        contrabandStash: nextStash,
        equippedContraband: nextEquippedContraband,
      });
    }

    return {
      weaponSlots: [
        current.equippedWeapons[0],
        current.secondWeaponSlotUnlocked ? current.equippedWeapons[1] : null,
      ],
      weaponLevels: { ...current.weaponLevels },
      carryInEmeralds: actualCarryIn,
      contraband: activeContraband,
      talents: {
        ...createDefaultSurvivalTalents(current.level),
        ...current.talents,
        bedMastery: current.talents.bedMastery ?? 0,
        printerOverclock: current.talents.printerOverclock ?? 0,
      },
      passiveGearLevels: {
        armored_vest: current.passiveGearLevels.armored_vest ?? 0,
        swift_boots: current.passiveGearLevels.swift_boots ?? 0,
      },
      passiveGearEquipped: {
        armored_vest: Boolean(current.passiveGearEquipped.armored_vest),
        swift_boots: Boolean(current.passiveGearEquipped.swift_boots),
      },
    };
  }

  // ============================================================================
  // Blood Keys: Zero-Duplicate Vault (3 BK Crate, 5 BK Direct Buy, 4 BK Cosmetics Crate)
  // ============================================================================

  buyCardWithBloodKeys(
    cardId: string,
  ): { ok: true; profile: PlayerProfile; price: number } | { ok: false; error: string } {
    const card = getContractById(cardId);
    if (!card) {
      return { ok: false, error: 'Unknown card.' };
    }
    const current = this.getProfile();
    if (card.unlockedByDefault || current.unlockedContractIds.includes(card.id)) {
      return { ok: false, error: 'Card already unlocked.' };
    }
    const price = getDirectCardBloodKeyPrice(card.rarity);
    if (price === null) {
      return { ok: false, error: 'Common cards are not sold directly for Blood Keys.' };
    }
    if (current.bloodKeys < price) {
      return { ok: false, error: 'Not enough Blood Keys.' };
    }

    const updated = this.saveProfile({
      ...current,
      bloodKeys: current.bloodKeys - price,
      unlockedContractIds: [...current.unlockedContractIds, card.id],
    });
    return { ok: true, profile: updated, price };
  }

  openContractVaultCrate(
    rng: () => number = Math.random,
  ): { ok: true; profile: PlayerProfile; result: GachaRollResult } | { ok: false; error: string } {
    return this.openGachaCrate('blood', rng);
  }

  openCosmeticVaultCrate(
    rng: () => number = Math.random,
  ):
    | { ok: true; profile: PlayerProfile; cosmetic: NightmareCosmeticDef; bloodKeyCost: number }
    | { ok: false; error: string } {
    const cost = BLOOD_VAULT_PRICES.COSMETIC_CRATE;
    const current = this.getProfile();
    const unowned = getUnownedVaultCosmetics(current.unlockedCosmeticIds);
    if (unowned.length === 0) {
      return { ok: false, error: 'All Nightmare Cosmetics are already unlocked!' };
    }
    if (current.bloodKeys < cost) {
      return { ok: false, error: 'Not enough Blood Keys.' };
    }
    const idx = Math.min(
      unowned.length - 1,
      Math.floor(Math.max(0, Math.min(0.999999, rng())) * unowned.length),
    );
    const cosmetic = unowned[idx];
    const updated = this.saveProfile({
      ...current,
      bloodKeys: current.bloodKeys - cost,
      unlockedCosmeticIds: [...current.unlockedCosmeticIds, cosmetic.id],
    });
    return { ok: true, profile: updated, cosmetic, bloodKeyCost: cost };
  }

  openGachaCrate(
    crateId: GachaCrateId,
    rng: () => number = Math.random,
  ): { ok: true; profile: PlayerProfile; result: GachaRollResult } | { ok: false; error: string } {
    const crate = GACHA_CRATES[crateId];
    if (!crate) {
      return { ok: false, error: 'Unknown Gacha Crate.' };
    }
    const current = this.getProfile();
    const unowned = getUnownedVaultContracts(current.unlockedContractIds);
    if (unowned.length === 0) {
      return { ok: false, error: 'All Blood Key Vault contracts are already unlocked!' };
    }
    if (current.bloodKeys < crate.bloodKeyCost) {
      return { ok: false, error: 'Not enough Blood Keys.' };
    }

    const result = rollGachaCrate(crateId, current.unlockedContractIds, rng);
    const updated = this.saveProfile({
      ...current,
      bloodKeys: current.bloodKeys - crate.bloodKeyCost,
      unlockedContractIds: result.isDuplicate
        ? current.unlockedContractIds
        : [...current.unlockedContractIds, result.card.id],
    });
    return { ok: true, profile: updated, result };
  }

  // ============================================================================
  // Daily Missions (15 Level-Gated Missions, 120 SS each, 1 reroll/day, Weekly Chest)
  // ============================================================================

  getDailyMissionsStatus(now: number = Date.now()): DailyMissionsState {
    const current = this.getProfile();
    const refreshed = refreshDailyMissionsState(
      current.dailyMissions,
      current.level,
      now,
      current.callsign,
    );
    if (
      refreshed.dateKey !== current.dailyMissions.dateKey ||
      refreshed.weekKey !== current.dailyMissions.weekKey ||
      refreshed.missions.length !== current.dailyMissions.missions.length
    ) {
      const saved = this.saveProfile({ ...current, dailyMissions: refreshed });
      return saved.dailyMissions;
    }
    return current.dailyMissions;
  }

  rerollDailyMission(
    slotIdx: 0 | 1 | 2,
    now: number = Date.now(),
  ): { ok: true; profile: PlayerProfile; mission: ActiveDailyMissionState } | { ok: false; error: string } {
    const current = this.getProfile();
    const dm = refreshDailyMissionsState(
      current.dailyMissions,
      current.level,
      now,
      current.callsign,
    );
    if (dm.rerollsRemaining <= 0) {
      return { ok: false, error: 'Daily free mission reroll already used today.' };
    }
    const targetSlot = dm.missions[slotIdx];
    if (!targetSlot) {
      return { ok: false, error: 'Invalid mission slot.' };
    }
    if (targetSlot.claimed) {
      return { ok: false, error: 'Cannot reroll a claimed mission.' };
    }

    const activeIds = dm.missions.map((m) => m.missionId);
    const eligibleOthers = getEligibleDailyMissions(current.level).filter(
      (def) => !activeIds.includes(def.id),
    );
    if (eligibleOthers.length === 0) {
      return { ok: false, error: 'No other level-eligible missions available to swap in.' };
    }

    const picked = pickDailyMissionsForLevel(
      current.level,
      dm.dateKey,
      activeIds,
      `${current.callsign}:reroll:${slotIdx}:${dm.rerollsRemaining}`,
    )[0];
    if (!picked) {
      return { ok: false, error: 'Unable to pick a replacement mission.' };
    }

    const nextMissions = dm.missions.map((m, i) => (i === slotIdx ? picked : m));
    const updated = this.saveProfile({
      ...current,
      dailyMissions: {
        ...dm,
        rerollsRemaining: dm.rerollsRemaining - 1,
        missions: nextMissions,
      },
    });
    return { ok: true, profile: updated, mission: picked };
  }

  claimDailyMission(
    slotIdx: 0 | 1 | 2,
    now: number = Date.now(),
  ): { ok: true; profile: PlayerProfile; shardsAwarded: number } | { ok: false; error: string } {
    const current = this.getProfile();
    const dm = refreshDailyMissionsState(
      current.dailyMissions,
      current.level,
      now,
      current.callsign,
    );
    const slot = dm.missions[slotIdx];
    if (!slot) {
      return { ok: false, error: 'Invalid mission slot.' };
    }
    if (!slot.completed) {
      return { ok: false, error: 'Mission is not completed yet.' };
    }
    if (slot.claimed) {
      return { ok: false, error: 'Mission reward already claimed.' };
    }
    const def = getDailyMissionById(slot.missionId);
    const reward = def?.shardReward ?? DAILY_MISSION_REWARD_SS;
    const nextMissions = dm.missions.map((m, i) =>
      i === slotIdx ? { ...m, claimed: true } : m,
    );
    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards + reward,
      dailyMissions: {
        ...dm,
        missions: nextMissions,
      },
    });
    return { ok: true, profile: updated, shardsAwarded: reward };
  }

  claimWeeklyMissionChest(
    now: number = Date.now(),
  ):
    | { ok: true; profile: PlayerProfile; soulShards: number; bloodKeys: number }
    | { ok: false; error: string } {
    const current = this.getProfile();
    const dm = refreshDailyMissionsState(
      current.dailyMissions,
      current.level,
      now,
      current.callsign,
    );
    if (dm.weeklyChestClaimed) {
      return { ok: false, error: 'Weekly Mission Chest already claimed this week.' };
    }
    if (dm.weeklyCompleted < WEEKLY_MISSION_CHEST_TARGET) {
      return {
        ok: false,
        error: `Complete ${WEEKLY_MISSION_CHEST_TARGET - dm.weeklyCompleted} more missions for the Weekly Chest.`,
      };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards + WEEKLY_MISSION_CHEST_REWARD.soulShards,
      bloodKeys: current.bloodKeys + WEEKLY_MISSION_CHEST_REWARD.bloodKeys,
      dailyMissions: {
        ...dm,
        weeklyChestClaimed: true,
      },
    });
    return {
      ok: true,
      profile: updated,
      soulShards: WEEKLY_MISSION_CHEST_REWARD.soulShards,
      bloodKeys: WEEKLY_MISSION_CHEST_REWARD.bloodKeys,
    };
  }

  // ============================================================================
  // Soul Shards: Watch Ad (+40, max 5/day), IAP Placeholder, Room Upgrades & Skins
  // ============================================================================

  getWatchAdShardsStatus(now: number = Date.now()): WatchAdShardsStatus {
    const current = this.getProfile();
    const dateKey = getUtcDateKey(now);
    const used = current.dailyAdShards.dateKey === dateKey ? current.dailyAdShards.count : 0;
    const limit = SOUL_SHARD_VALUES.WATCH_AD_DAILY_LIMIT;
    return {
      dateKey,
      used,
      remaining: Math.max(0, limit - used),
      limit,
      reward: SOUL_SHARD_VALUES.WATCH_AD_REWARD,
    };
  }

  claimWatchAdSoulShards(
    now: number = Date.now(),
  ):
    | { ok: true; profile: PlayerProfile; shardsAwarded: number; status: WatchAdShardsStatus }
    | { ok: false; error: string; status: WatchAdShardsStatus } {
    const status = this.getWatchAdShardsStatus(now);
    if (status.remaining <= 0) {
      return {
        ok: false,
        error: `Daily Watch Ad limit reached (${status.limit}/${status.limit}).`,
        status,
      };
    }

    const current = this.getProfile();
    const nextCount = status.used + 1;
    const reward = SOUL_SHARD_VALUES.WATCH_AD_REWARD;
    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards + reward,
      dailyAdShards: {
        dateKey: status.dateKey,
        count: nextCount,
      },
    });
    return {
      ok: true,
      profile: updated,
      shardsAwarded: reward,
      status: {
        ...status,
        used: nextCount,
        remaining: Math.max(0, status.limit - nextCount),
      },
    };
  }

  async watchAdForSoulShards(
    now: number = Date.now(),
  ): Promise<
    | { ok: true; profile: PlayerProfile; shardsAwarded: number; status: WatchAdShardsStatus }
    | { ok: false; error: string; status: WatchAdShardsStatus }
  > {
    const status = this.getWatchAdShardsStatus(now);
    if (status.remaining <= 0) {
      return {
        ok: false,
        error: `Daily Watch Ad limit reached (${status.limit}/${status.limit}).`,
        status,
      };
    }
    const completed = await requestRewardedAd('soul_shards_ad');
    if (!completed) {
      return { ok: false, error: 'Rewarded ad was not completed.', status };
    }
    return this.claimWatchAdSoulShards(now);
  }

  purchaseSoulShardIapPlaceholder(
    packId: string,
    opts?: { simulateGrant?: boolean },
  ):
    | { ok: true; profile: PlayerProfile; pack: SoulShardIapPackDef; simulated: true }
    | { ok: false; error: string; status: 'placeholder' | 'invalid'; pack: SoulShardIapPackDef | null } {
    const pack = getSoulShardIapPackById(packId);
    if (!pack) {
      return { ok: false, error: 'Unknown Soul Shard IAP pack.', status: 'invalid', pack: null };
    }
    if (!opts?.simulateGrant) {
      return {
        ok: false,
        error: `Store IAP placeholder (${pack.name} · ${pack.priceUsd}) is not yet connected.`,
        status: 'placeholder',
        pack,
      };
    }
    const current = this.getProfile();
    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards + pack.shards,
    });
    return { ok: true, profile: updated, pack, simulated: true };
  }

  upgradeRoomItem(
    itemId: RoomUpgradeItemId,
  ):
    | { ok: true; profile: PlayerProfile; itemId: RoomUpgradeItemId; newLevel: number; shardCost: number }
    | { ok: false; error: string } {
    const def = getRoomUpgradeItemById(itemId);
    if (!def) {
      return { ok: false, error: 'Unknown room item.' };
    }
    const current = this.getProfile();
    const currentLv = current.roomUpgrades[itemId] ?? 1;
    const info = getNextRoomUpgradeInfo(currentLv, current.level, current.soulShards);

    if (info.cappedByMaxLevel || info.nextLevel === null || info.shardCost === null) {
      return { ok: false, error: `${def.name} is already at max Level ${ROOM_UPGRADE_MAX_LEVEL}.` };
    }
    if (info.cappedByAccountLevel) {
      return {
        ok: false,
        error: `Requires Account Level ${info.requiredAccountLevel} to upgrade ${def.name} to Lv.${info.nextLevel}.`,
      };
    }
    if (current.soulShards < info.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - info.shardCost,
      roomUpgrades: {
        ...current.roomUpgrades,
        [itemId]: info.nextLevel,
      },
    });
    return {
      ok: true,
      profile: updated,
      itemId,
      newLevel: info.nextLevel,
      shardCost: info.shardCost,
    };
  }

  buySkinWithSoulShards(
    skinId: string,
  ): { ok: true; profile: PlayerProfile; shardCost: number } | { ok: false; error: string } {
    const skin = getSoulShardSkinById(skinId);
    if (!skin) {
      return { ok: false, error: 'Unknown skin.' };
    }
    const current = this.getProfile();
    if (current.unlockedCosmeticIds.includes(skin.id)) {
      return { ok: false, error: 'Skin already unlocked.' };
    }
    if (current.soulShards < skin.shardCost) {
      return { ok: false, error: 'Not enough Soul Shards.' };
    }

    const updated = this.saveProfile({
      ...current,
      soulShards: current.soulShards - skin.shardCost,
      unlockedCosmeticIds: [...current.unlockedCosmeticIds, skin.id],
    });
    return { ok: true, profile: updated, shardCost: skin.shardCost };
  }

  // ============================================================================
  // Emeralds: Menu Exchange (1E->40 SS, 4E->1 BK), Gear & Extraction
  // ============================================================================

  convertEmeralds(
    conversionId: EmeraldConversionId,
    count: number = 1,
  ):
    | {
        ok: true;
        profile: PlayerProfile;
        emeraldsSpent: number;
        rewardType: 'soulShards' | 'xp' | 'bloodKeys';
        rewardAmount: number;
      }
    | { ok: false; error: string } {
    const def = MENU_BLACK_MARKET_CONVERSIONS[conversionId];
    if (!def) {
      return { ok: false, error: 'Unknown Black Market conversion.' };
    }
    const safeCount = Math.floor(count);
    if (!Number.isFinite(safeCount) || safeCount <= 0) {
      return { ok: false, error: 'Conversion quantity must be at least 1.' };
    }
    const emeraldsSpent = def.emeraldCost * safeCount;
    const rewardAmount = def.rewardAmount * safeCount;
    const current = this.getProfile();
    if (current.emeralds < emeraldsSpent) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }

    let nextSoulShards = current.soulShards;
    let nextBloodKeys = current.bloodKeys;
    let nextLevel = current.level;
    let nextXp = current.xp;
    let nextNightmareXp = current.nightmareXp;

    if (def.rewardType === 'soulShards') {
      nextSoulShards += rewardAmount;
    } else if (def.rewardType === 'bloodKeys') {
      nextBloodKeys += rewardAmount;
    } else if (def.rewardType === 'xp') {
      const normalized = normalizeLevelAndXp(current.level, current.xp + rewardAmount);
      nextLevel = normalized.level;
      nextXp = normalized.xp;
      nextNightmareXp = current.nightmareXp + rewardAmount;
      const lvRewards = getLevelUpRewards(current.level, nextLevel);
      nextSoulShards += lvRewards.soulShards;
      nextBloodKeys += lvRewards.bloodKeys;
    }

    const updated = this.saveProfile({
      ...current,
      emeralds: current.emeralds - emeraldsSpent,
      soulShards: nextSoulShards,
      bloodKeys: nextBloodKeys,
      level: nextLevel,
      xp: nextXp,
      nightmareXp: nextNightmareXp,
    });
    return {
      ok: true,
      profile: updated,
      emeraldsSpent,
      rewardType: def.rewardType,
      rewardAmount,
    };
  }

  buyBlackMarketGear(
    gearId: BlackMarketGearId,
  ): { ok: true; profile: PlayerProfile; emeraldCost: number } | { ok: false; error: string } {
    const gear = getBlackMarketGearById(gearId);
    if (!gear) {
      return { ok: false, error: 'Unknown Black Market gear.' };
    }
    const current = this.getProfile();
    if (current.unlockedGearIds.includes(gear.id)) {
      return { ok: false, error: `${gear.name} is already owned.` };
    }
    if (current.emeralds < gear.emeraldCost) {
      return { ok: false, error: 'Not enough Emeralds.' };
    }

    const updated = this.saveProfile({
      ...current,
      emeralds: current.emeralds - gear.emeraldCost,
      unlockedGearIds: [...current.unlockedGearIds, gear.id],
    });
    return { ok: true, profile: updated, emeraldCost: gear.emeraldCost };
  }

  equipBlackMarketGear(
    gearId: BlackMarketGearId,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const gear = getBlackMarketGearById(gearId);
    if (!gear) {
      return { ok: false, error: 'Unknown Black Market gear.' };
    }
    const current = this.getProfile();
    if (!current.unlockedGearIds.includes(gear.id)) {
      return { ok: false, error: `${gear.name} is locked.` };
    }

    const updated = this.saveProfile({
      ...current,
      equippedGear: {
        ...current.equippedGear,
        [gear.slot]: gear.id,
      },
    });
    return { ok: true, profile: updated };
  }

  unequipBlackMarketGearSlot(
    slot: BlackMarketGearSlot,
  ): { ok: true; profile: PlayerProfile } {
    const current = this.getProfile();
    const updated = this.saveProfile({
      ...current,
      equippedGear: {
        ...current.equippedGear,
        [slot]: null,
      },
    });
    return { ok: true, profile: updated };
  }

  applyMatchExtraction(
    input: MatchExtractionInput,
  ): { profile: PlayerProfile; extraction: MatchExtractionResult } {
    const current = this.getProfile();
    const extraction = resolveMatchExtraction(input);
    const updated = this.saveProfile({
      ...current,
      emeralds: current.emeralds + extraction.emeraldsBanked,
      soulShards: current.soulShards + extraction.soulShardsPersisted,
    });
    return { profile: updated, extraction };
  }

  equipLoadoutItem(
    itemId: string,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const item = getLoadoutItemById(itemId);
    if (!item) {
      return { ok: false, error: 'Unknown loadout item.' };
    }
    const current = this.getProfile();
    if (!current.unlockedLoadoutIds.includes(item.id)) {
      return { ok: false, error: 'Loadout item is locked.' };
    }

    const updated = this.saveProfile({
      ...current,
      equippedSurvivorPerk:
        item.slot === 'survivorPerk' ? item.id : current.equippedSurvivorPerk,
      equippedMonsterRelic:
        item.slot === 'monsterRelic' ? item.id : current.equippedMonsterRelic,
    });
    return { ok: true, profile: updated };
  }

  equipSurvivorPerk(
    perkId: string | null,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const current = this.getProfile();
    if (perkId === null) {
      return {
        ok: true,
        profile: this.saveProfile({ ...current, equippedSurvivorPerk: null }),
      };
    }
    const item = getLoadoutItemById(perkId);
    if (!item || item.slot !== 'survivorPerk') {
      return { ok: false, error: 'Invalid Survivor perk.' };
    }
    if (!current.unlockedLoadoutIds.includes(item.id)) {
      return { ok: false, error: 'Survivor perk is locked.' };
    }
    return {
      ok: true,
      profile: this.saveProfile({ ...current, equippedSurvivorPerk: item.id }),
    };
  }

  equipMonsterRelic(
    relicId: string | null,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const current = this.getProfile();
    if (relicId === null) {
      return {
        ok: true,
        profile: this.saveProfile({ ...current, equippedMonsterRelic: null }),
      };
    }
    const item = getLoadoutItemById(relicId);
    if (!item || item.slot !== 'monsterRelic') {
      return { ok: false, error: 'Invalid Monster relic.' };
    }
    if (!current.unlockedLoadoutIds.includes(item.id)) {
      return { ok: false, error: 'Monster relic is locked.' };
    }
    return {
      ok: true,
      profile: this.saveProfile({ ...current, equippedMonsterRelic: item.id }),
    };
  }

  unlockVictoryVaultItem(
    vaultItemId: string,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const item = getVictoryVaultItemById(vaultItemId);
    if (!item) {
      return { ok: false, error: 'Unknown Victory Vault item.' };
    }
    const current = this.getProfile();

    if (item.kind === 'contract' && current.unlockedContractIds.includes(item.targetId)) {
      return { ok: false, error: 'Contract already unlocked.' };
    }
    if (item.kind === 'prestige_tag' && current.unlockedCosmeticIds.includes(item.targetId)) {
      return { ok: false, error: 'Prestige tag already unlocked.' };
    }
    if (current.bloodKeys < item.bloodKeyCost) {
      return { ok: false, error: 'Not enough Blood Keys.' };
    }

    const updated = this.saveProfile({
      ...current,
      bloodKeys: current.bloodKeys - item.bloodKeyCost,
      unlockedContractIds:
        item.kind === 'contract'
          ? [...current.unlockedContractIds, item.targetId]
          : current.unlockedContractIds,
      unlockedCosmeticIds:
        item.kind === 'prestige_tag'
          ? [...current.unlockedCosmeticIds, item.targetId]
          : current.unlockedCosmeticIds,
    });
    return { ok: true, profile: updated };
  }

  equipCosmetic(
    category: CosmeticCategory,
    cosmeticId: string | null,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const current = this.getProfile();
    if (cosmeticId === null) {
      return {
        ok: true,
        profile: this.saveProfile({
          ...current,
          equippedCosmetics: {
            ...current.equippedCosmetics,
            [category]: null,
          },
        }),
      };
    }

    if (!current.unlockedCosmeticIds.includes(cosmeticId)) {
      return { ok: false, error: 'Cosmetic is locked.' };
    }

    if (category === 'prestigeTag') {
      const vaultTag = getVictoryVaultItemById(cosmeticId);
      if (!vaultTag || vaultTag.kind !== 'prestige_tag') {
        return { ok: false, error: 'Invalid prestige tag.' };
      }
    } else {
      const def = getNightmareCosmeticById(cosmeticId) ?? getSoulShardSkinById(cosmeticId);
      if (!def || def.category !== category) {
        return { ok: false, error: 'Cosmetic does not match slot.' };
      }
    }

    return {
      ok: true,
      profile: this.saveProfile({
        ...current,
        equippedCosmetics: {
          ...current.equippedCosmetics,
          [category]: cosmeticId,
        },
      }),
    };
  }

  activateBloodOffering(
    offeringId: BloodOfferingId = 'cursed_reroll_plus',
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const offering = BLOOD_OFFERINGS[offeringId];
    if (!offering) {
      return { ok: false, error: 'Unknown Blood Offering.' };
    }
    const current = this.getProfile();
    if (current.pendingBloodOffering !== null) {
      return { ok: false, error: 'A Blood Offering is already active.' };
    }
    if (current.bloodKeys < offering.bloodKeyCost) {
      return { ok: false, error: 'Not enough Blood Keys.' };
    }

    const updated = this.saveProfile({
      ...current,
      bloodKeys: current.bloodKeys - offering.bloodKeyCost,
      pendingBloodOffering: offering.id,
    });
    return { ok: true, profile: updated };
  }

  consumeBloodOffering(): { offeringId: BloodOfferingId | null; profile: PlayerProfile } {
    const current = this.getProfile();
    const offeringId = current.pendingBloodOffering;
    if (!offeringId) {
      return { offeringId: null, profile: current };
    }
    const updated = this.saveProfile({
      ...current,
      pendingBloodOffering: null,
    });
    return { offeringId, profile: updated };
  }

  private applyMatchProgressToDailyMissions(
    currentMissions: DailyMissionsState,
    accountLevelBeforeMatch: number,
    result: MatchEndResult,
    emeraldsBankedOnWin: number,
    now: number,
    seedSalt: string,
  ): DailyMissionsState {
    const dm = refreshDailyMissionsState(currentMissions, accountLevelBeforeMatch, now, seedSalt);
    const ext = result.stats as ExtendedMatchStats;
    const matchTimeSec = Math.max(0, Math.floor(result.stats.time ?? 0));

    const deltas: Record<string, number> = {
      survive_2m_matches: matchTimeSec >= 120 ? 1 : 0,
      bed_cash_earned: Math.max(0, Math.floor(ext.bedCashEarned ?? 0)),
      door_upgrades: Math.max(0, Math.floor(ext.doorUpgrades ?? 0)),
      boss_damage: Math.max(0, Math.round(ext.bossDmg ?? 0)),
      wins: result.won ? 1 : 0,
      forest_crates_broken: Math.max(
        0,
        Math.floor(ext.forestCratesBroken ?? ext.cratesLooted ?? 0),
      ),
      shrines_lit: Math.max(0, Math.floor(ext.shrinesLit ?? 0)),
      z1_zombies_killed: Math.max(0, Math.floor(ext.z1ZombiesKilled ?? 0)),
      handheld_kills: Math.max(0, Math.floor(ext.handheldKills ?? 0)),
      emeralds_extracted_win: result.won ? Math.max(0, Math.floor(emeraldsBankedOnWin)) : 0,
      bm_items_used: Math.max(0, Math.floor(ext.bmItemsUsed ?? 0)),
      boss_kills: ext.bossKilled ? 1 : 0,
      emerald_stalkers_killed: Math.max(0, Math.floor(ext.emeraldStalkersKilled ?? 0)),
      night3_raid_survived: ext.night3RaidSurvived ? 1 : 0,
      zone2_monsters_killed: Math.max(0, Math.floor(ext.zone2MonstersKilled ?? 0)),
    };

    let weeklyCompleted = dm.weeklyCompleted;
    const nextMissions = dm.missions.map((slot) => {
      const def = getDailyMissionById(slot.missionId);
      if (!def || slot.completed) return slot;
      const gain = deltas[def.metric] ?? 0;
      if (gain <= 0) return slot;
      const nextProgress = Math.min(slot.target, slot.progress + gain);
      const justCompleted = nextProgress >= slot.target;
      if (justCompleted) {
        weeklyCompleted += 1;
      }
      return {
        ...slot,
        progress: nextProgress,
        completed: justCompleted,
      };
    });

    return {
      ...dm,
      missions: nextMissions,
      weeklyCompleted,
    };
  }

  recordMatchResult(
    result: MatchEndResult,
    riskStats?: Partial<MatchRiskStats>,
  ): {
    profile: PlayerProfile;
    summary: MatchXpSummary;
    metaRewards: PostMatchMetaSummary;
  } {
    const now = Date.now();
    const current = this.getProfile();
    const beforeLevel = current.level;
    const beforeXp = current.xp;
    const beforeXpRequired = getXpForNextLevel(beforeLevel);
    const beforeRankTitle = getRankTitle(beforeLevel);

    const { items, totalXp } = calculateMatchXp(result);
    const { level: afterLevel, xp: afterXp } = normalizeLevelAndXp(
      beforeLevel,
      beforeXp + totalXp,
    );
    const afterXpRequired = getXpForNextLevel(afterLevel);
    const afterRankTitle = getRankTitle(afterLevel);

    const levelUpRewards = getLevelUpRewards(beforeLevel, afterLevel);

    const winStreakBefore = current.winStreak;
    const winStreakAfter = result.won ? winStreakBefore + 1 : 0;
    const restorableWinStreak = result.won ? 0 : winStreakBefore;
    const bounty = getWinStreakBounty(winStreakAfter);

    const resolvedRisk = extractMatchRiskStats(result, riskStats);
    const extraction = resolveMatchExtraction({
      won: result.won,
      matchEmeralds: resolvedRisk.matchEmeralds ?? 0,
      lootedSoulShards: resolvedRisk.lootedSoulShards ?? 0,
      carriedInEmeralds: resolvedRisk.carriedInEmeralds ?? 0,
      lootedEmeralds: resolvedRisk.emeraldsLooted,
      safePouchActive: resolvedRisk.safePouchActive,
    });

    const shardReward = calculateSoulShardsReward({
      survivalTimeSec: result.stats.time ?? 0,
      won: result.won,
      role: result.role,
      winStreak: winStreakAfter,
      bossKilled: resolvedRisk.bossKilled,
      ...resolvedRisk,
      lootedSoulShards: extraction.soulShardsPersisted,
    });

    const bkBreakdown = calculateBloodKeyMatchBreakdown({
      won: result.won,
      role: result.role,
      bossKilled: resolvedRisk.bossKilled,
      miniBossKilled: resolvedRisk.miniBossKilled,
      winsWithoutBossKillBefore: current.winsWithoutBossKill,
    });

    const totalSoulShardsEarned = shardReward.totalShards + levelUpRewards.soulShards;
    const totalBloodKeysEarned = bkBreakdown.totalFromMatch + levelUpRewards.bloodKeys;
    const alreadyCreditedBk = Math.min(
      bkBreakdown.fromMiniBossKill,
      resolvedRisk.bloodKeysAlreadyCredited ?? 0,
    );
    const bloodKeysToAdd = Math.max(0, totalBloodKeysEarned - alreadyCreditedBk);

    const nightmareXpEarned = calculateNightmareXpReward(result, winStreakAfter);
    const beforeNightmare = getNightmareProgress(current.nightmareXp);
    const nextNightmareXp = current.nightmareXp + nightmareXpEarned;
    const afterNightmare = getNightmareProgress(nextNightmareXp);

    const milestoneCosmetics = getUnlockedCosmeticsForLevel(
      Math.max(afterLevel, afterNightmare.level),
    ).map((c) => c.id);
    const existingCosmetics = new Set(current.unlockedCosmeticIds);
    const newlyUnlockedCosmeticIds = milestoneCosmetics.filter(
      (id) => !existingCosmetics.has(id),
    );
    const unlockedCosmeticIds = Array.from(
      new Set([...current.unlockedCosmeticIds, ...milestoneCosmetics]),
    );

    const milestoneGrants = applyMilestoneAutoGrants(
      afterLevel,
      current.unlockedContractIds,
      current.grantedContractMilestones,
    );

    const nextDailyMissions = this.applyMatchProgressToDailyMissions(
      current.dailyMissions,
      beforeLevel,
      result,
      result.won ? extraction.emeraldsBanked : 0,
      now,
      current.callsign,
    );

    const matchTimeSec = Math.max(0, Math.floor(result.stats.time ?? 0));
    const nights = Math.max(0, Math.floor(result.stats.nightsSurvived ?? 0));
    const zombies = Math.max(0, Math.floor(result.stats.zombiesKilled ?? 0));
    const dmg = Math.max(0, Math.round(result.stats.dmg ?? 0));

    const lastMatchRewards: LastMatchRewardSnapshot = {
      soulShards: totalSoulShardsEarned,
      bloodKeys: totalBloodKeysEarned,
      nightmareXp: nightmareXpEarned,
      xp: totalXp,
      emeraldsBanked: extraction.emeraldsBanked,
      emeraldsLost: extraction.emeraldsLost,
      lootedSoulShardsPersisted: extraction.soulShardsPersisted,
      doubled: false,
      won: result.won,
    };

    const updated = this.saveProfile({
      ...current,
      level: afterLevel,
      xp: afterXp,
      soulShards: current.soulShards + totalSoulShardsEarned,
      bloodKeys: current.bloodKeys + bloodKeysToAdd,
      emeralds: current.emeralds + extraction.emeraldsBanked,
      nightmareXp: nextNightmareXp,
      winStreak: winStreakAfter,
      restorableWinStreak,
      winsWithoutBossKill: bkBreakdown.nextWinsWithoutBossKill,
      unlockedContractIds: milestoneGrants.unlockedContractIds,
      grantedContractMilestones: milestoneGrants.grantedMilestones,
      unlockedCosmeticIds,
      dailyMissions: nextDailyMissions,
      lastMatchRewards,
      stats: {
        matchesPlayed: current.stats.matchesPlayed + 1,
        wins: current.stats.wins + (result.won ? 1 : 0),
        nightsSurvived: current.stats.nightsSurvived + nights,
        zombiesKilled: current.stats.zombiesKilled + zombies,
        totalDamageDealt: current.stats.totalDamageDealt + dmg,
        bestSurvivalTime: Math.max(current.stats.bestSurvivalTime, matchTimeSec),
      },
    });

    const summary: MatchXpSummary = {
      items,
      totalXp,
      beforeLevel,
      beforeXp,
      beforeXpRequired,
      beforeRankTitle,
      afterLevel,
      afterXp,
      afterXpRequired,
      afterRankTitle,
      leveledUp: afterLevel > beforeLevel,
      levelsGained: Math.max(0, afterLevel - beforeLevel),
      rankUnlocked: afterRankTitle !== beforeRankTitle,
    };

    const metaRewards: PostMatchMetaSummary = {
      soulShardsEarned: totalSoulShardsEarned,
      shardBreakdown: shardReward.items,
      levelUpSoulShards: levelUpRewards.soulShards,
      bloodKeysEarned: totalBloodKeysEarned,
      levelUpBloodKeys: levelUpRewards.bloodKeys,
      emeraldsBanked: extraction.emeraldsBanked,
      emeraldsLost: extraction.emeraldsLost,
      emeraldsSavedBySafePouch: extraction.emeraldsSavedBySafePouch,
      lootedSoulShardsPersisted: extraction.soulShardsPersisted,
      nightmareXpEarned,
      beforeNightmare,
      afterNightmare,
      newlyUnlockedCosmeticIds,
      newlyAutoGrantedContractIds: milestoneGrants.newlyGrantedIds,
      winStreakBefore,
      winStreakAfter,
      bounty,
      canKeepStreak: !result.won && winStreakBefore > 0,
      canDoubleRewards:
        totalSoulShardsEarned > 0 ||
        totalBloodKeysEarned > 0 ||
        nightmareXpEarned > 0 ||
        totalXp > 0,
    };

    return { profile: updated, summary, metaRewards };
  }

  applyPostMatchRewards(
    result: MatchEndResult,
    riskStats?: Partial<MatchRiskStats>,
  ): {
    profile: PlayerProfile;
    summary: MatchXpSummary;
    metaRewards: PostMatchMetaSummary;
  } {
    return this.recordMatchResult(result, riskStats);
  }

  keepStreak():
    | { ok: true; restoredStreak: number; profile: PlayerProfile }
    | { ok: false; error: string } {
    const current = this.getProfile();
    if (current.winStreak > 0 || current.restorableWinStreak <= 0) {
      return { ok: false, error: 'No broken win streak to restore.' };
    }
    const restoredStreak = current.restorableWinStreak;
    const updated = this.saveProfile({
      ...current,
      winStreak: restoredStreak,
      restorableWinStreak: 0,
    });
    return { ok: true, restoredStreak, profile: updated };
  }

  async keepStreakWithAd(): Promise<
    | { ok: true; restoredStreak: number; profile: PlayerProfile }
    | { ok: false; error: string }
  > {
    const current = this.getProfile();
    if (current.winStreak > 0 || current.restorableWinStreak <= 0) {
      return { ok: false, error: 'No broken win streak to restore.' };
    }
    const adCompleted = await requestRewardedAd('keep_streak');
    if (!adCompleted) {
      return { ok: false, error: 'Rewarded ad was not completed.' };
    }
    return this.keepStreak();
  }

  doubleLastMatchRewards():
    | {
        ok: true;
        profile: PlayerProfile;
        bonus: { soulShards: number; bloodKeys: number; nightmareXp: number; xp: number };
        newlyUnlockedCosmeticIds: string[];
      }
    | { ok: false; error: string } {
    const current = this.getProfile();
    const last = current.lastMatchRewards;
    if (!last) {
      return { ok: false, error: 'No recent match rewards to double.' };
    }
    if (last.doubled) {
      return { ok: false, error: 'Last match rewards have already been doubled.' };
    }

    const { level: nextLevel, xp: nextXp } = normalizeLevelAndXp(
      current.level,
      current.xp + last.xp,
    );
    const lvRewards = getLevelUpRewards(current.level, nextLevel);
    const nextNightmareXp = current.nightmareXp + last.nightmareXp;
    const afterNightmare = getNightmareProgress(nextNightmareXp);
    const milestoneCosmetics = getUnlockedCosmeticsForLevel(
      Math.max(nextLevel, afterNightmare.level),
    ).map((c) => c.id);
    const existingCosmetics = new Set(current.unlockedCosmeticIds);
    const newlyUnlockedCosmeticIds = milestoneCosmetics.filter(
      (id) => !existingCosmetics.has(id),
    );
    const unlockedCosmeticIds = Array.from(
      new Set([...current.unlockedCosmeticIds, ...milestoneCosmetics]),
    );

    const updated = this.saveProfile({
      ...current,
      level: nextLevel,
      xp: nextXp,
      soulShards: current.soulShards + last.soulShards + lvRewards.soulShards,
      bloodKeys: current.bloodKeys + last.bloodKeys + lvRewards.bloodKeys,
      nightmareXp: nextNightmareXp,
      unlockedCosmeticIds,
      lastMatchRewards: {
        ...last,
        doubled: true,
      },
    });

    return {
      ok: true,
      profile: updated,
      bonus: {
        soulShards: last.soulShards,
        bloodKeys: last.bloodKeys,
        nightmareXp: last.nightmareXp,
        xp: last.xp,
      },
      newlyUnlockedCosmeticIds,
    };
  }

  async doubleLastMatchRewardsWithAd(): Promise<
    | {
        ok: true;
        profile: PlayerProfile;
        bonus: { soulShards: number; bloodKeys: number; nightmareXp: number; xp: number };
        newlyUnlockedCosmeticIds: string[];
      }
    | { ok: false; error: string }
  > {
    const current = this.getProfile();
    if (!current.lastMatchRewards) {
      return { ok: false, error: 'No recent match rewards to double.' };
    }
    if (current.lastMatchRewards.doubled) {
      return { ok: false, error: 'Last match rewards have already been doubled.' };
    }
    const adCompleted = await requestRewardedAd('double_rewards');
    if (!adCompleted) {
      return { ok: false, error: 'Rewarded ad was not completed.' };
    }
    return this.doubleLastMatchRewards();
  }

  exportSaveCode(profile: PlayerProfile = this.getProfile()): string {
    const compact = {
      v: CURRENT_SAVE_VERSION,
      c: profile.callsign,
      a: profile.avatarId,
      l: profile.level,
      x: profile.xp,
      s: [
        profile.stats.matchesPlayed,
        profile.stats.wins,
        profile.stats.nightsSurvived,
        profile.stats.zombiesKilled,
        profile.stats.totalDamageDealt,
        profile.stats.bestSurvivalTime,
      ],
      m: {
        ss: profile.soulShards,
        bk: profile.bloodKeys,
        em: profile.emeralds,
        nx: profile.nightmareXp,
        ws: profile.winStreak,
        wwbk: profile.winsWithoutBossKill,
        ru: profile.roomUpgrades,
        ug: profile.unlockedGearIds,
        eg: profile.equippedGear,
        pgl: profile.passiveGearLevels,
        pge: profile.passiveGearEquipped,
        uw: profile.unlockedWeapons,
        wl: profile.weaponLevels,
        sws: profile.secondWeaponSlotUnlocked,
        ew: profile.equippedWeapons,
        cie: profile.carryInEmeralds,
        tl: profile.talents,
        cs: profile.contrabandStash,
        econt: profile.equippedContraband,
        gcm: profile.grantedContractMilestones,
        dm: profile.dailyMissions,
        da: profile.dailyAdShards,
        uc: profile.unlockedContractIds,
        ul: profile.unlockedLoadoutIds,
        esp: profile.equippedSurvivorPerk,
        emr: profile.equippedMonsterRelic,
        uco: profile.unlockedCosmeticIds,
        ec: profile.equippedCosmetics,
        pbo: profile.pendingBloodOffering,
      },
    };
    return `${SAVE_CODE_PREFIX}${toBase64Utf8(JSON.stringify(compact))}`;
  }

  importSaveCode(
    rawCode: string,
  ): { ok: true; profile: PlayerProfile } | { ok: false; error: string } {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      return { ok: false, error: 'Paste a save code first.' };
    }

    const payload = trimmed.startsWith(SAVE_CODE_PREFIX)
      ? trimmed.slice(SAVE_CODE_PREFIX.length)
      : trimmed;

    try {
      const jsonStr = fromBase64Utf8(payload);
      const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid save code format.' };
      }

      let candidate: unknown = parsed;
      const compactVersion =
        typeof parsed.v === 'number' && Number.isFinite(parsed.v) ? parsed.v : 0;
      if (
        (compactVersion === 1 || compactVersion === CURRENT_SAVE_VERSION) &&
        Array.isArray(parsed.s) &&
        parsed.s.length >= 6
      ) {
        const s = parsed.s as unknown[];
        const m =
          parsed.m && typeof parsed.m === 'object'
            ? (parsed.m as Record<string, unknown>)
            : null;
        candidate = {
          version: compactVersion,
          saveVersion: compactVersion,
          callsign: parsed.c,
          avatarId: parsed.a,
          level: parsed.l,
          xp: parsed.x,
          stats: {
            matchesPlayed: s[0],
            wins: s[1],
            nightsSurvived: s[2],
            zombiesKilled: s[3],
            totalDamageDealt: s[4],
            bestSurvivalTime: s[5],
          },
          ...(m
            ? {
                soulShards: m.ss,
                bloodKeys: m.bk,
                emeralds: m.em,
                nightmareXp: m.nx,
                winStreak: m.ws,
                winsWithoutBossKill: m.wwbk,
                roomUpgrades: m.ru,
                unlockedGearIds: m.ug,
                equippedGear: m.eg,
                passiveGearLevels: m.pgl,
                passiveGearEquipped: m.pge,
                unlockedWeapons: m.uw,
                weaponLevels: m.wl,
                secondWeaponSlotUnlocked: m.sws,
                equippedWeapons: m.ew,
                carryInEmeralds: m.cie,
                talents: m.tl,
                contrabandStash: m.cs,
                equippedContraband: m.econt,
                grantedContractMilestones: m.gcm,
                dailyMissions: m.dm,
                dailyAdShards: m.da,
                unlockedContractIds: m.uc,
                unlockedLoadoutIds: m.ul,
                equippedSurvivorPerk: m.esp,
                equippedMonsterRelic: m.emr,
                unlockedCosmeticIds: m.uco,
                equippedCosmetics: m.ec,
                pendingBloodOffering: m.pbo,
              }
            : {}),
        };
      } else if (
        (parsed.version !== 1 && parsed.version !== CURRENT_SAVE_VERSION) ||
        typeof parsed.callsign !== 'string'
      ) {
        return { ok: false, error: 'Unrecognized save code.' };
      }

      const valid = validateAndNormalizeProfile(candidate);
      if (!valid) {
        return { ok: false, error: 'Save data could not be verified.' };
      }

      const saved = this.saveProfile(valid);
      return { ok: true, profile: saved };
    } catch {
      return { ok: false, error: 'Corrupted or invalid save code.' };
    }
  }

  // ============================================================================
  // Playtest & Balance Sandbox Helpers (Lv.1–30, Currencies, Clean Lv.1 Reset)
  // ============================================================================

  setSandboxLevel(rawLevel: number): PlayerProfile {
    const current = this.getProfile();
    const targetLevel = Math.max(
      1,
      Math.min(MAX_ACCOUNT_LEVEL, Math.round(Number.isFinite(rawLevel) ? rawLevel : 1)),
    );

    let targetNightmareXp = 0;
    for (let lv = 1; lv < targetLevel; lv++) {
      targetNightmareXp += getNightmareXpForNextLevel(lv);
    }

    const milestoneIds = new Set(NIGHTMARE_COSMETIC_MILESTONES.map((c) => c.id));
    const unlockedMilestones = new Set(
      getUnlockedCosmeticsForLevel(targetLevel).map((c) => c.id),
    );
    const filteredCosmetics = current.unlockedCosmeticIds.filter(
      (id) => !milestoneIds.has(id) || unlockedMilestones.has(id),
    );
    const unlockedCosmeticIds = Array.from(
      new Set([...filteredCosmetics, ...unlockedMilestones]),
    );

    return this.saveProfile({
      ...current,
      level: targetLevel,
      xp: 0,
      nightmareXp: targetNightmareXp,
      unlockedCosmeticIds,
    });
  }

  adjustSandboxCurrency(
    currency: 'soulShards' | 'bloodKeys' | 'emeralds',
    delta: number,
  ): PlayerProfile {
    const current = this.getProfile();
    const safeDelta = Number.isFinite(delta) ? Math.round(delta) : 0;
    const nextValue = Math.max(0, Math.min(999_999, current[currency] + safeDelta));
    return this.saveProfile({
      ...current,
      [currency]: nextValue,
    });
  }

  resetSandboxProfile(): PlayerProfile {
    return this.resetAccountProgress();
  }

  /**
   * Completely wipes & re-initializes the main account save back to a fresh Lv.1 state
   * (preserving callsign if present). Strictly writes ONLY this.storageKey so
   * yna_match_logs_v1 and yna_ui_settings_v1 remain 100% untouched.
   */
  resetAccountProgress(): PlayerProfile {
    const current = this.getProfile();
    const now = Date.now();
    const fresh = createDefaultProfile(now);
    const preservedCallsign = current.callsign?.trim() ? current.callsign : fresh.callsign;
    return this.saveProfile({
      ...fresh,
      callsign: preservedCallsign,
      dailyMissions: createDefaultDailyMissionsState(1, now, preservedCallsign),
    });
  }
}

export const accountStorageService = new AccountStorageService();
