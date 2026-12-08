import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CURSED_CONTRACTS,
  isContractUnlocked,
  type CursedContract,
} from '../game/cursedContracts';
import {
  BLOOD_VAULT_PRICES,
  CONTRABAND_CATALOG,
  MENU_BLACK_MARKET_CONVERSION_LIST,
  NIGHTMARE_VAULT_COSMETICS,
  PASSIVE_GEAR_CATALOG,
  PASSIVE_GEAR_MAX_LEVEL,
  PERMANENT_WEAPON_CATALOG,
  PERMANENT_WEAPON_MAX_LEVEL,
  ROOM_UPGRADE_CATALOG,
  ROOM_UPGRADE_MAX_LEVEL,
  SECOND_WEAPON_SLOT_UNLOCK,
  SOUL_SHARD_SKINS,
  SURVIVAL_TALENT_CATALOG,
  getContrabandById,
  getDirectCardBloodKeyPrice,
  getNextRoomUpgradeInfo,
  getPassiveGearById,
  getPermanentWeaponById,
  getPermanentWeaponUpgradeCost,
  getSmugglerPocketCap,
  getUnownedVaultContracts,
  getUnownedVaultCosmetics,
  mapContractRarityToCardRarity,
  type CardRarity,
  type ContrabandId,
  type CosmeticCategory,
  type EmeraldConversionId,
  type GachaRollResult,
  type NightmareCosmeticDef,
  type PassiveGearId,
  type RoomUpgradeItemId,
  type SurvivalTalentId,
} from '../game/metaProgression';
import type { WeaponId } from '../game/types';
import { accountStorageService, type PlayerProfile } from '../services/accountStorage';

export type BlackMarketTabId = 'arsenal' | 'talents' | 'contraband' | 'vault';

const RARITY_STYLES: Record<
  CardRarity,
  { label: string; color: string; border: string; bg: string }
> = {
  common: {
    label: 'COMMON',
    color: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.35)',
    bg: 'rgba(148, 163, 184, 0.12)',
  },
  rare: {
    label: 'RARE',
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.5)',
    bg: 'rgba(56, 189, 248, 0.12)',
  },
  epic: {
    label: 'EPIC',
    color: '#c084fc',
    border: 'rgba(192, 132, 252, 0.55)',
    bg: 'rgba(192, 132, 252, 0.12)',
  },
  legendary: {
    label: 'LEGENDARY',
    color: '#f59e0b',
    border: 'rgba(245, 158, 11, 0.65)',
    bg: 'rgba(245, 158, 11, 0.14)',
  },
};

const SKIN_CATEGORY_LABELS: Record<Exclude<CosmeticCategory, 'prestigeTag'>, string> = {
  doorSkin: 'Door Skin',
  bloodBaitTrail: 'Bait Trail',
  monsterAura: 'Monster Aura',
};

// ============================================================================
// Minimalist Geometric Inline SVGs (Zero External Image Assets)
// ============================================================================

export function ShardGeomIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <polygon
        points="8,1 13.5,6.5 8,15 2.5,6.5"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M8 1V15M2.5 6.5H13.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
    </svg>
  );
}

export function KeyGeomIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="5.5" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8.7 8H14.5M12 8V10.5M14.2 8V10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EmeraldGeomIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <polygon
        points="5,1.5 11,1.5 14,5.5 14,10.5 11,14.5 5,14.5 2,10.5 2,5.5"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon
        points="6.2,4.2 9.8,4.2 11.2,6.5 11.2,9.5 9.8,11.8 6.2,11.8 4.8,9.5 4.8,6.5"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

function WeaponGeomIcon({ weaponId, color }: { weaponId: WeaponId; color: string }) {
  if (weaponId === 'shotgun') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <path
          d="M4 17H28V20H18L15 24H10L11 20H4V17Z"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
          fill={color}
          fillOpacity="0.16"
        />
        <path d="M10 14H25" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (weaponId === 'rifle') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <path
          d="M3 15H29V18H21L22 24H18L17 18H11L9 23H5L6 18H3V15Z"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
          fill={color}
          fillOpacity="0.16"
        />
        <path d="M13 12H20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (weaponId === 'barbed_whip') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <path
          d="M6 25C10 21 10 13 16 11C21 9 24 14 26 7"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M12 14L14 11M18 11L20 14M23 11L26 12"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (weaponId === 'devils_roulette') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <circle
          cx="16"
          cy="16"
          r="9"
          stroke={color}
          strokeWidth="1.8"
          fill={color}
          fillOpacity="0.14"
        />
        <circle cx="16" cy="10.5" r="1.5" fill={color} />
        <circle cx="20.8" cy="13.5" r="1.3" stroke={color} strokeWidth="1.2" />
        <circle cx="20.8" cy="19" r="1.3" stroke={color} strokeWidth="1.2" />
        <circle cx="16" cy="21.5" r="1.3" stroke={color} strokeWidth="1.2" />
        <circle cx="11.2" cy="19" r="1.3" stroke={color} strokeWidth="1.2" />
        <circle cx="11.2" cy="13.5" r="1.3" stroke={color} strokeWidth="1.2" />
      </svg>
    );
  }
  if (weaponId === 'flamethrower') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <path
          d="M4 18H19V22H10L8 25H5L6 22H4V18Z"
          stroke={color}
          strokeWidth="1.8"
          fill={color}
          fillOpacity="0.14"
        />
        <path
          d="M21 15C24 12 28 14 27 19C26 22 22 22 21 19C20 17 20 16 21 15Z"
          stroke={color}
          strokeWidth="1.6"
          fill={color}
          fillOpacity="0.28"
        />
      </svg>
    );
  }
  // Pistol
  return (
    <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
      <path
        d="M7 13H24V17H14L12 24H8L9.5 17H7V13Z"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={color}
        fillOpacity="0.14"
      />
    </svg>
  );
}

function RoomItemGeomIcon({ itemId, color }: { itemId: RoomUpgradeItemId; color: string }) {
  if (itemId === 'bed') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect x="3" y="14" width="26" height="10" rx="2" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.14" />
        <rect x="6" y="10" width="8" height="4" rx="1" stroke={color} strokeWidth="1.5" />
        <path d="M5 24V27M27 24V27" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect x="7" y="4" width="18" height="24" rx="2" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.14" />
      <path d="M7 11H25M7 21H25" stroke={color} strokeWidth="1.2" strokeOpacity="0.7" />
      <circle cx="21" cy="16" r="1.8" fill={color} />
    </svg>
  );
}

function PassiveGearGeomIcon({ gearId, color }: { gearId: PassiveGearId; color: string }) {
  if (gearId === 'armored_vest') {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
        <path
          d="M9 5H13L16 8L19 5H23L26 11L24 14V26H8V14L6 11L9 5Z"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
          fill={color}
          fillOpacity="0.16"
        />
        <path d="M16 9V22M11.5 14.5H20.5" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6 shrink-0" aria-hidden="true">
      <path
        d="M9 6H17V18L24 20.5V25H8V6H9Z"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={color}
        fillOpacity="0.16"
      />
      <path d="M19 9L25 7M20 13L26 11.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CrateGeomIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="w-9 h-9 shrink-0" aria-hidden="true">
      <polygon
        points="18,3 32,11 32,26 18,33 4,26 4,11"
        stroke={color}
        strokeWidth="2"
        fill={color}
        fillOpacity="0.16"
      />
      <polygon points="18,9 26,18 18,27 10,18" stroke={color} strokeWidth="1.5" fill={color} fillOpacity="0.25" />
      <circle cx="18" cy="18" r="2.5" fill={color} />
    </svg>
  );
}

function NoticeBanner({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="px-3 py-2 rounded-lg bg-[#0f172a] border border-white/15 text-[11px] font-semibold text-amber-300 flex items-center justify-between gap-2"
    >
      <span className="truncate">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="text-slate-400 hover:text-white text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
      >
        Dismiss
      </button>
    </div>
  );
}

interface ShopTabProps {
  profile: PlayerProfile;
  onProfileChange: (next: PlayerProfile) => void;
}

// ============================================================================
// TAB 1: ARSENAL & LOADOUT (Weapons, 2nd Slot Unlock, Weapon Levels, Room Start)
// ============================================================================

export function ArsenalLoadoutTab({ profile, onProfileChange }: ShopTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [showLegacyRoom, setShowLegacyRoom] = useState(false);

  const slot1Id = profile.equippedWeapons[0];
  const slot2Id = profile.equippedWeapons[1];
  const slot1Def = slot1Id ? getPermanentWeaponById(slot1Id) : null;
  const slot2Def = slot2Id ? getPermanentWeaponById(slot2Id) : null;
  const slot1Lv = slot1Id ? Math.max(1, profile.weaponLevels[slot1Id] ?? 1) : 1;
  const slot2Lv = slot2Id ? Math.max(1, profile.weaponLevels[slot2Id] ?? 1) : 1;

  const canUnlockSlot2 =
    !profile.secondWeaponSlotUnlocked &&
    profile.level >= SECOND_WEAPON_SLOT_UNLOCK.requiredAccountLevel &&
    profile.soulShards >= SECOND_WEAPON_SLOT_UNLOCK.shardCost &&
    profile.emeralds >= SECOND_WEAPON_SLOT_UNLOCK.emeraldCost;

  const handleUnlockSlot2 = () => {
    const res = accountStorageService.unlockSecondWeaponSlot();
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice('2nd Weapon Slot unlocked! Equip any 2 weapons below.');
  };

  const handleUnlockWeapon = (weaponId: WeaponId) => {
    const res = accountStorageService.unlockPermanentWeapon(weaponId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = getPermanentWeaponById(weaponId);
    setNotice(`${def?.name ?? weaponId} unlocked!`);
  };

  const handleEquipSlot = (slot: 0 | 1, weaponId: WeaponId | null) => {
    const res = accountStorageService.equipWeaponSlot(slot, weaponId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(null);
  };

  const handleUnequipWeapon = (target: 0 | 1 | WeaponId) => {
    const res = accountStorageService.unequipWeapon(target);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(null);
  };

  const handleUpgradeWeaponLevel = (weaponId: WeaponId) => {
    const res = accountStorageService.upgradePermanentWeapon(weaponId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = getPermanentWeaponById(weaponId);
    setNotice(`${def?.name ?? weaponId} permanently upgraded to Lv.${res.newLevel}!`);
  };

  const handleUpgradeRoom = (itemId: RoomUpgradeItemId) => {
    const res = accountStorageService.upgradeRoomItem(itemId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(`Starting ${itemId === 'bed' ? 'Bed' : 'Door'} upgraded to Lv.${res.newLevel}!`);
  };

  const handleUpgradePassiveGear = (gearId: PassiveGearId) => {
    const res = accountStorageService.upgradePassiveGear(gearId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = getPassiveGearById(gearId);
    setNotice(
      res.newLevel === 1
        ? `${def?.name ?? gearId} unlocked & equipped (Lv.1)!`
        : `${def?.name ?? gearId} upgraded to Lv.${res.newLevel}!`,
    );
  };

  const handleTogglePassiveGear = (gearId: PassiveGearId) => {
    const res = accountStorageService.togglePassiveGearEquip(gearId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = getPassiveGearById(gearId);
    setNotice(`${def?.name ?? gearId} ${res.equipped ? 'enabled' : 'disabled'} for next match.`);
  };

  return (
    <div className="flex flex-col gap-3.5 pb-2" data-testid="market-tab-arsenal">
      <NoticeBanner message={notice} onDismiss={() => setNotice(null)} />

      {/* Active 2-Slot Match Loadout */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">Active Loadout</h2>
          <span className="text-[10px] text-slate-400">2 Simultaneous Slots</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Slot 1 */}
          <div
            className={`p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 min-h-[82px] ${
              slot1Def
                ? 'bg-[#0e1a2b] border-sky-500/45'
                : 'bg-[#090f1d] border-dashed border-white/15'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-sky-300">SLOT 1</span>
              {slot1Def ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                    Lv.{slot1Lv}
                  </span>
                  <button
                    type="button"
                    data-testid="unequip-slot1"
                    aria-label="Unequip Slot 1"
                    onClick={() => handleUnequipWeapon(0)}
                    className="px-1.5 py-0.5 rounded bg-rose-950/75 hover:bg-rose-800/80 border border-rose-500/40 text-[10px] font-extrabold text-rose-200 leading-none cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <span className="text-[10px] font-semibold text-slate-500">Empty</span>
              )}
            </div>
            {slot1Def ? (
              <div className="flex items-center gap-2 min-w-0">
                <WeaponGeomIcon weaponId={slot1Def.id} color={slot1Def.accentColor} />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {slot1Def.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">Primary Weapon</div>
                </div>
              </div>
            ) : (
              <div className="text-[10.5px] text-slate-500 leading-snug">
                Empty (Starter Pistol fallback)
              </div>
            )}
          </div>

          {/* Slot 2 */}
          {profile.secondWeaponSlotUnlocked ? (
            <div
              className={`p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 min-h-[82px] ${
                slot2Def
                  ? 'bg-[#0e1a2b] border-emerald-500/45'
                  : 'bg-[#090f1d] border-dashed border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-emerald-300">SLOT 2</span>
                {slot2Def ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                      Lv.{slot2Lv}
                    </span>
                    <button
                      type="button"
                      data-testid="unequip-slot2"
                      aria-label="Unequip Slot 2"
                      onClick={() => handleUnequipWeapon(1)}
                      className="px-1.5 py-0.5 rounded bg-rose-950/75 hover:bg-rose-800/80 border border-rose-500/40 text-[10px] font-extrabold text-rose-200 leading-none cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] font-semibold text-slate-500">Empty</span>
                )}
              </div>
              {slot2Def ? (
                <div className="flex items-center gap-2 min-w-0">
                  <WeaponGeomIcon weaponId={slot2Def.id} color={slot2Def.accentColor} />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">
                      {slot2Def.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">Secondary Swap</div>
                  </div>
                </div>
              ) : (
                <div className="text-[10.5px] text-slate-500">Pick a 2nd weapon below</div>
              )}
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-[#090f1d] border border-amber-500/35 flex flex-col justify-between gap-1.5 min-h-[82px]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-300">SLOT 2 LOCKED</span>
                <span className="text-[10px] font-bold text-slate-400">
                  Lv.{SECOND_WEAPON_SLOT_UNLOCK.requiredAccountLevel}+
                </span>
              </div>
              <button
                type="button"
                data-testid="unlock-second-weapon-slot"
                disabled={!canUnlockSlot2}
                onClick={handleUnlockSlot2}
                className={`w-full min-h-[34px] px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1.5 transition-transform active:scale-95 tabular-nums ${
                  canUnlockSlot2
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ShardGeomIcon className="w-3 h-3" />
                <span>
                  {SECOND_WEAPON_SLOT_UNLOCK.shardCost} + {SECOND_WEAPON_SLOT_UNLOCK.emeraldCost}E
                </span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Passive Gear (Lv.1-5 Armored Vest & Swift Boots, Zero In-Match HUD Slots) */}
      <section className="flex flex-col gap-2" data-testid="arsenal-passive-gear">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">Passive Gear</h2>
          <span className="text-[10px] text-slate-400">Auto-Applied at Start</span>
        </div>

        <div className="flex flex-col gap-2">
          {PASSIVE_GEAR_CATALOG.map((gear) => {
            const curLv = Math.max(0, Math.min(gear.maxLevel, profile.passiveGearLevels?.[gear.id] ?? 0));
            const owned = curLv > 0;
            const equipped = owned && Boolean(profile.passiveGearEquipped?.[gear.id]);
            const nextTier = curLv < gear.maxLevel ? gear.tiers[curLv] : null;
            const curLabel =
              curLv > 0
                ? gear.tiers[curLv - 1]?.bonusLabel ?? ''
                : gear.statUnit === 'hp'
                  ? '+0 HP'
                  : '+0% Spd';
            const nextLabel = nextTier?.bonusLabel ?? null;
            const canAfford = nextTier !== null && profile.soulShards >= nextTier.shardCost;

            return (
              <div
                key={gear.id}
                data-testid={`passive-gear-${gear.id}`}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                  equipped
                    ? 'bg-[#0e1a2b] border-emerald-500/45'
                    : 'bg-[#0c1324] border-white/10'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <PassiveGearGeomIcon gearId={gear.id} color={gear.accentColor} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-white truncate">
                        {gear.name}
                      </span>
                      <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                        Lv.{curLv}/{PASSIVE_GEAR_MAX_LEVEL}
                      </span>
                    </div>
                    <div className="text-[10.5px] font-bold tabular-nums text-slate-300 truncate">
                      <span>{curLabel}</span>
                      {nextLabel ? (
                        <span className="text-emerald-300"> &rarr; {nextLabel}</span>
                      ) : (
                        <span className="text-emerald-300"> (MAX)</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {owned && (
                    <button
                      type="button"
                      data-testid={`toggle-passive-gear-${gear.id}`}
                      aria-pressed={equipped}
                      onClick={() => handleTogglePassiveGear(gear.id)}
                      className={`min-h-[30px] px-2 rounded-lg text-[10px] font-extrabold tracking-wide transition-colors cursor-pointer ${
                        equipped
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-white/10'
                      }`}
                    >
                      {equipped ? 'ON' : 'OFF'}
                    </button>
                  )}

                  {nextTier ? (
                    <button
                      type="button"
                      data-testid={`upgrade-passive-gear-${gear.id}`}
                      disabled={!canAfford}
                      onClick={() => handleUpgradePassiveGear(gear.id)}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <ShardGeomIcon className="w-2.5 h-2.5" />
                      <span>
                        {owned ? `LV.${nextTier.level} · ` : 'BUY · '}
                        {nextTier.shardCost.toLocaleString()}
                      </span>
                    </button>
                  ) : (
                    <span className="px-2 py-1 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                      MAXED
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Permanent Weapon Catalog */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">Arsenal Weapons</h2>
          <span className="text-[10px] text-slate-400">Start Matches Upgraded</span>
        </div>

        <div className="flex flex-col gap-2">
          {PERMANENT_WEAPON_CATALOG.map((w) => {
            const unlocked = profile.unlockedWeapons.includes(w.id);
            const inSlot1 = profile.equippedWeapons[0] === w.id;
            const inSlot2 = profile.equippedWeapons[1] === w.id;
            const curLv = Math.max(1, profile.weaponLevels[w.id] ?? 1);
            const nextLv = curLv < PERMANENT_WEAPON_MAX_LEVEL ? curLv + 1 : null;
            const upgradeCost = nextLv !== null ? getPermanentWeaponUpgradeCost(nextLv) : null;
            const canAffordUpgrade = upgradeCost !== null && profile.soulShards >= upgradeCost;

            const meetsLv = profile.level >= w.requiredAccountLevel;
            const canAffordUnlock =
              meetsLv &&
              profile.soulShards >= w.shardCost &&
              profile.emeralds >= w.emeraldCost;

            return (
              <div
                key={w.id}
                data-testid={`arsenal-weapon-${w.id}`}
                className={`p-3 rounded-xl border flex flex-col gap-2 ${
                  inSlot1 || inSlot2
                    ? 'bg-[#0e1a2b] border-sky-400/55'
                    : 'bg-[#0c1324] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <WeaponGeomIcon weaponId={w.id} color={w.accentColor} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-white">{w.name}</span>
                        {unlocked ? (
                          <span className="text-[10px] font-extrabold text-amber-300 tabular-nums">
                            Lv.{curLv}/{PERMANENT_WEAPON_MAX_LEVEL}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">
                            Req Lv.{w.requiredAccountLevel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                        {w.summary}
                      </p>
                    </div>
                  </div>

                  {!unlocked && (
                    <button
                      type="button"
                      data-testid={`unlock-weapon-${w.id}`}
                      disabled={!canAffordUnlock}
                      onClick={() => handleUnlockWeapon(w.id)}
                      className={`shrink-0 min-h-[36px] px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 transition-transform active:scale-95 tabular-nums ${
                        canAffordUnlock
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {!meetsLv ? (
                        <span>Lv.{w.requiredAccountLevel}</span>
                      ) : w.shardCost === 0 && w.emeraldCost === 0 ? (
                        <span>CLAIM FREE</span>
                      ) : (
                        <>
                          {w.shardCost > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                              <ShardGeomIcon className="w-3 h-3" />
                              {w.shardCost}
                            </span>
                          )}
                          {w.emeraldCost > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-950 font-black">
                              {w.shardCost > 0 ? '+' : ''}
                              {w.emeraldCost}E
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  )}
                </div>

                {unlocked && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-white/10">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid={`equip-slot1-${w.id}`}
                        disabled={inSlot1}
                        onClick={() => handleEquipSlot(0, w.id)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                          inSlot1
                            ? 'bg-sky-600 text-white cursor-default'
                            : 'bg-[#15223b] hover:bg-sky-600/40 text-slate-200 cursor-pointer'
                        }`}
                      >
                        {inSlot1 ? 'SLOT 1 ✓' : 'EQUIP S1'}
                      </button>

                      {profile.secondWeaponSlotUnlocked && (
                        <button
                          type="button"
                          data-testid={`equip-slot2-${w.id}`}
                          disabled={inSlot2 || inSlot1}
                          onClick={() => handleEquipSlot(1, w.id)}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                            inSlot2
                              ? 'bg-emerald-600 text-white cursor-default'
                              : inSlot1
                                ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                                : 'bg-[#15223b] hover:bg-emerald-600/40 text-slate-200 cursor-pointer'
                          }`}
                        >
                          {inSlot2 ? 'SLOT 2 ✓' : 'EQUIP S2'}
                        </button>
                      )}

                      {(inSlot1 || inSlot2) && (
                        <button
                          type="button"
                          data-testid={`unequip-weapon-${w.id}`}
                          onClick={() => handleUnequipWeapon(w.id)}
                          className="min-h-[30px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap bg-rose-950/75 hover:bg-rose-800/80 border border-rose-500/45 text-rose-200 transition-colors cursor-pointer"
                        >
                          UNEQUIP
                        </button>
                      )}
                    </div>

                    {upgradeCost !== null && nextLv !== null ? (
                      <button
                        type="button"
                        data-testid={`upgrade-weapon-${w.id}`}
                        disabled={!canAffordUpgrade}
                        onClick={() => handleUpgradeWeaponLevel(w.id)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
                          canAffordUpgrade
                            ? 'bg-amber-500/90 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <ShardGeomIcon className="w-2.5 h-2.5" />
                        <span>
                          LV.{nextLv} · {upgradeCost.toLocaleString()} SS
                        </span>
                      </button>
                    ) : (
                      <span className="px-2 py-1 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                        MAX LV.{PERMANENT_WEAPON_MAX_LEVEL}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsible Starting Room Upgrades (Bed & Door) */}
      <section className="flex flex-col gap-2 pt-1 border-t border-white/10">
        <button
          type="button"
          onClick={() => setShowLegacyRoom((v) => !v)}
          className="flex items-center justify-between text-left py-1 cursor-pointer"
        >
          <span className="text-xs font-extrabold tracking-wide text-slate-200">
            Starting Room Upgrades (Bed Lv.{profile.roomUpgrades.bed} · Door Lv.
            {profile.roomUpgrades.door})
          </span>
          <span className="text-[10px] font-bold text-amber-300">
            {showLegacyRoom ? 'Hide' : 'Show'}
          </span>
        </button>

        {showLegacyRoom && (
          <div className="flex flex-col gap-2">
            {ROOM_UPGRADE_CATALOG.map((item) => {
              const curLv = profile.roomUpgrades[item.id] ?? 1;
              const info = getNextRoomUpgradeInfo(curLv, profile.level, profile.soulShards);
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#0c1324] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RoomItemGeomIcon itemId={item.id} color={item.accentColor} />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white">
                        {item.name} · Lv.{info.currentLevel}/{ROOM_UPGRADE_MAX_LEVEL}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{item.description}</div>
                    </div>
                  </div>
                  {info.cappedByMaxLevel ? (
                    <span className="text-[10px] font-extrabold text-emerald-300 shrink-0">MAX</span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`upgrade-room-${item.id}`}
                      disabled={!info.canUpgrade}
                      onClick={() => handleUpgradeRoom(item.id)}
                      className={`shrink-0 min-h-[32px] px-2.5 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 tabular-nums ${
                        info.canUpgrade
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {info.cappedByAccountLevel ? (
                        <span>Lv.{info.requiredAccountLevel}</span>
                      ) : (
                        <>
                          <ShardGeomIcon className="w-2.5 h-2.5" />
                          <span>{info.shardCost} SS</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ============================================================================
// TAB 2: SURVIVAL TALENTS (6 Talents, Zero Raw Turret/Weapon DMG Boosts)
// ============================================================================

export function SurvivalTalentsTab({ profile, onProfileChange }: ShopTabProps) {
  const [notice, setNotice] = useState<string | null>(null);

  const handleUpgradeTalent = (talentId: SurvivalTalentId) => {
    const res = accountStorageService.upgradeSurvivalTalent(talentId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = SURVIVAL_TALENT_CATALOG.find((t) => t.id === talentId);
    setNotice(`${def?.name ?? talentId} upgraded to Lv.${res.newLevel}!`);
  };

  return (
    <div className="flex flex-col gap-3 pb-2" data-testid="market-tab-talents">
      <NoticeBanner message={notice} onDismiss={() => setNotice(null)} />

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-extrabold tracking-wide text-white">Survival Talents</h2>
          <p className="text-[10px] text-slate-400">
            Economy income, utility, dash cooldown &amp; Smuggler Pocket caps
          </p>
        </div>
        <span className="text-[10px] font-bold text-amber-300">
          {SURVIVAL_TALENT_CATALOG.length} Talents
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {SURVIVAL_TALENT_CATALOG.map((talent) => {
          const curLv = Math.max(0, profile.talents[talent.id] ?? 0);
          const effectiveLv =
            talent.id === 'smuggler_pocket' && profile.level >= 5 ? Math.max(1, curLv) : curLv;
          const isMaxed = effectiveLv >= talent.maxLevel;
          const nextTier = !isMaxed ? talent.tiers[effectiveLv] : null;
          const curBonus = effectiveLv > 0 ? talent.tiers[effectiveLv - 1]?.bonusLabel : 'None';
          const meetsAccountLv = nextTier
            ? profile.level >= nextTier.requiredAccountLevel
            : true;
          const canAfford =
            nextTier !== null &&
            meetsAccountLv &&
            profile.soulShards >= nextTier.shardCost &&
            profile.emeralds >= nextTier.emeraldCost;

          return (
            <div
              key={talent.id}
              data-testid={`talent-card-${talent.id}`}
              className="p-3 rounded-xl bg-[#0c1324] border border-white/10 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      style={{ backgroundColor: talent.accentColor }}
                      className="w-2 h-2 rounded-full shrink-0"
                    />
                    <span className="text-xs font-extrabold text-white">{talent.name}</span>
                    <span className="text-[10px] font-extrabold text-sky-300 tabular-nums">
                      Lv.{effectiveLv}/{talent.maxLevel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                    {talent.description}
                  </p>
                </div>

                {isMaxed || !nextTier ? (
                  <span className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-950/65 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                    MAXED
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`upgrade-talent-${talent.id}`}
                    disabled={!canAfford}
                    onClick={() => handleUpgradeTalent(talent.id)}
                    className={`shrink-0 min-h-[36px] px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
                      canAfford
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {!meetsAccountLv ? (
                      <span>Req Lv.{nextTier.requiredAccountLevel}</span>
                    ) : nextTier.shardCost === 0 && nextTier.emeraldCost === 0 ? (
                      <span>FREE LV.{nextTier.level}</span>
                    ) : (
                      <>
                        {nextTier.shardCost > 0 && (
                          <span className="inline-flex items-center gap-0.5">
                            <ShardGeomIcon className="w-3 h-3" />
                            {nextTier.shardCost.toLocaleString()}
                          </span>
                        )}
                        {nextTier.emeraldCost > 0 && (
                          <span className="inline-flex items-center gap-0.5">
                            +{nextTier.emeraldCost}E
                          </span>
                        )}
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Level Pips & Current -> Next Bonus */}
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                <div className="flex items-center gap-1">
                  {Array.from({ length: talent.maxLevel }, (_, idx) => {
                    const filled = idx < effectiveLv;
                    return (
                      <span
                        key={idx}
                        className={`h-1.5 w-4 rounded-sm ${
                          filled ? 'bg-amber-400' : 'bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="text-[10px] font-bold tabular-nums text-slate-300">
                  <span>Now: {curBonus}</span>
                  {nextTier && (
                    <span className="text-emerald-300"> · Next: {nextTier.bonusLabel}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// TAB 3: CONTRABAND & EXCHANGE (Carry-In Slider, 3 Single-Use Items, Exchange)
// ============================================================================

export function ContrabandExchangeTab({ profile, onProfileChange }: ShopTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const smugglerCap = getSmugglerPocketCap(profile.talents, profile.level);
  const maxSlider = Math.max(0, Math.min(smugglerCap, profile.emeralds));
  const clampedCarryIn = Math.max(0, Math.min(maxSlider, profile.carryInEmeralds));

  const handleSetCarryIn = (nextVal: number) => {
    const res = accountStorageService.setCarryInEmeralds(nextVal);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(null);
  };

  const handleBuyContraband = (id: ContrabandId) => {
    const res = accountStorageService.buyContraband(id, true);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const def = getContrabandById(id);
    setNotice(`Purchased & armed ${def?.name ?? id} for next match!`);
  };

  const handleToggleContraband = (id: ContrabandId, currentlyArmed: boolean) => {
    const res = accountStorageService.equipContraband(currentlyArmed ? null : id);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(null);
  };

  const handleExchange = (conversionId: EmeraldConversionId) => {
    const res = accountStorageService.convertEmeralds(conversionId, 1);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    const label =
      res.rewardType === 'soulShards'
        ? `+${res.rewardAmount} Soul Shards`
        : `+${res.rewardAmount} Blood Key`;
    setNotice(`Converted ${res.emeraldsSpent}E -> ${label}`);
  };

  return (
    <div className="flex flex-col gap-3.5 pb-2" data-testid="market-tab-contraband">
      <NoticeBanner message={notice} onDismiss={() => setNotice(null)} />

      {/* Pre-Match Emerald Carry-In */}
      <section className="p-3 rounded-xl bg-[#0c1324] border border-emerald-500/35 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold text-white">Pre-Match Emerald Carry-In</h2>
            <p className="text-[10px] text-slate-400">
              Smuggler Pocket Cap: {smugglerCap}E · Banked: {profile.emeralds}E
            </p>
          </div>
          <span
            data-testid="carry-in-value"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-xs font-extrabold text-emerald-300 tabular-nums"
          >
            <EmeraldGeomIcon className="w-3.5 h-3.5" />
            {clampedCarryIn}/{smugglerCap}E
          </span>
        </div>

        {/* Red High-Stakes Warning */}
        <div className="px-2.5 py-1.5 rounded-lg bg-rose-950/75 border border-rose-500/45 text-[10px] font-bold text-rose-200 leading-snug">
          RISK WARNING: Carried Emeralds burn forever on defeat! Unspent Emeralds extract only on
          Victory.
        </div>

        {smugglerCap <= 0 ? (
          <div className="text-[10.5px] font-semibold text-amber-300">
            Smuggler Pocket unlocks at Account Lv.5 to bring banked Emeralds into the match.
          </div>
        ) : (
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              data-testid="carry-in-minus"
              disabled={clampedCarryIn <= 0}
              onClick={() => handleSetCarryIn(clampedCarryIn - 1)}
              className="w-9 h-9 rounded-lg bg-[#141f36] border border-white/10 text-sm font-extrabold text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              -
            </button>
            <input
              type="range"
              aria-label="Carry-in Emeralds"
              min={0}
              max={maxSlider}
              step={1}
              value={clampedCarryIn}
              disabled={maxSlider <= 0}
              onChange={(e) => handleSetCarryIn(Number(e.target.value))}
              className="flex-1 accent-emerald-400 cursor-pointer"
            />
            <button
              type="button"
              data-testid="carry-in-plus"
              disabled={clampedCarryIn >= maxSlider}
              onClick={() => handleSetCarryIn(clampedCarryIn + 1)}
              className="w-9 h-9 rounded-lg bg-[#141f36] border border-white/10 text-sm font-extrabold text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>
        )}
      </section>

      {/* Single-Use Contraband (Max 1 Active) */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">
            Single-Use Contraband
          </h2>
          <span className="text-[10px] text-slate-400">Max 1 Armed per Match</span>
        </div>

        <div className="flex flex-col gap-2">
          {CONTRABAND_CATALOG.map((item) => {
            const count = profile.contrabandStash[item.id] ?? 0;
            const armed = profile.equippedContraband === item.id;
            const canBuy = profile.emeralds >= item.emeraldCost;
            return (
              <div
                key={item.id}
                data-testid={`contraband-card-${item.id}`}
                className={`p-3 rounded-xl border flex flex-col gap-2 ${
                  armed
                    ? 'bg-[#0e1e26] border-emerald-400/65'
                    : 'bg-[#0c1324] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        style={{ backgroundColor: item.accentColor }}
                        className="w-2 h-2 rounded-full shrink-0"
                      />
                      <span className="text-xs font-extrabold text-white">{item.name}</span>
                      <span className="text-[10px] font-bold text-slate-300 tabular-nums">
                        · Stock: {count}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/10">
                  <button
                    type="button"
                    data-testid={`buy-contraband-${item.id}`}
                    disabled={!canBuy}
                    onClick={() => handleBuyContraband(item.id)}
                    className={`min-h-[32px] px-3 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
                      canBuy
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <EmeraldGeomIcon className="w-3 h-3" />
                    <span>BUY · {item.emeraldCost}E</span>
                  </button>

                  <button
                    type="button"
                    data-testid={`equip-contraband-${item.id}`}
                    disabled={count <= 0 && !armed}
                    onClick={() => handleToggleContraband(item.id, armed)}
                    className={`min-h-[32px] px-3 rounded-lg text-[10.5px] font-extrabold transition-colors ${
                      armed
                        ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                        : count > 0
                          ? 'bg-[#17253e] hover:bg-sky-600/40 text-slate-100 cursor-pointer'
                          : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {armed ? 'ARMED ✓' : 'ARM'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 1-Tap Emerald Exchange */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">Emerald Exchange</h2>
          <span className="text-[10px] text-slate-400">1-Tap Instant Convert</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {MENU_BLACK_MARKET_CONVERSION_LIST.map((conv) => {
            const canAfford = profile.emeralds >= conv.emeraldCost;
            const isShards = conv.rewardType === 'soulShards';
            return (
              <button
                key={conv.id}
                type="button"
                data-testid={`exchange-${conv.id}`}
                disabled={!canAfford}
                onClick={() => handleExchange(conv.id)}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-transform active:scale-95 tabular-nums ${
                  canAfford
                    ? 'bg-[#0c1324] border-emerald-500/45 hover:border-emerald-400 cursor-pointer'
                    : 'bg-[#090e1a] border-white/10 opacity-55 cursor-not-allowed'
                }`}
              >
                <span
                  className={`text-xs font-extrabold ${
                    isShards ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {isShards
                    ? `+${conv.rewardAmount} Soul Shards`
                    : `+${conv.rewardAmount} Blood Key`}
                </span>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-300">
                  <EmeraldGeomIcon className="w-3 h-3" />
                  Pay {conv.emeraldCost}E
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// TAB 4: BLOOD KEY VAULT (0%-Dupe Contract Crate, Direct Contract Buy, Cosmetics Crate)
// ============================================================================

export function BloodKeyVaultTab({ profile, onProfileChange }: ShopTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [contractRoll, setContractRoll] = useState<GachaRollResult | null>(null);
  const [cosmeticRoll, setCosmeticRoll] = useState<NightmareCosmeticDef | null>(null);
  const [showVaultSkins, setShowVaultSkins] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const unownedContracts = getUnownedVaultContracts(profile.unlockedContractIds);
  const unownedCosmetics = getUnownedVaultCosmetics(profile.unlockedCosmeticIds);
  const vaultContracts = CURSED_CONTRACTS.filter((c) => !c.unlockedByDefault);

  const handleOpenContractCrate = () => {
    const res = accountStorageService.openContractVaultCrate();
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setCosmeticRoll(null);
    setContractRoll(res.result);
    setModalOpen(true);
    setRolling(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setRolling(false), 550);
  };

  const handleOpenCosmeticCrate = () => {
    const res = accountStorageService.openCosmeticVaultCrate();
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setContractRoll(null);
    setCosmeticRoll(res.cosmetic);
    setModalOpen(true);
    setRolling(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setRolling(false), 550);
  };

  const handleDirectBuyContract = (contract: CursedContract) => {
    const res = accountStorageService.buyCardWithBloodKeys(contract.id);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice(`Unlocked ${contract.name} for ${res.price} Blood Keys!`);
  };

  const handleEquipVaultCosmetic = (cosmetic: NightmareCosmeticDef) => {
    const res = accountStorageService.equipCosmetic(cosmetic.category, cosmetic.id);
    if (res.ok) {
      onProfileChange(res.profile);
      setNotice(`Equipped ${cosmetic.name}!`);
    }
  };

  const handleBuySoulShardSkin = (skinId: string) => {
    const res = accountStorageService.buySkinWithSoulShards(skinId);
    if (!res.ok) {
      setNotice(res.error);
      return;
    }
    onProfileChange(res.profile);
    setNotice('Cosmetic unlocked & equipped!');
  };

  return (
    <div className="flex flex-col gap-3.5 pb-2" data-testid="market-tab-vault">
      <NoticeBanner message={notice} onDismiss={() => setNotice(null)} />

      {/* Zero-Duplicate Blood Key Crates */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">
            Blood Key Vault Crates
          </h2>
          <span className="text-[10px] font-bold text-emerald-300">0% Duplicates</span>
        </div>

        {/* 3 BK Contract Crate */}
        <div className="p-3 rounded-xl bg-[#0c1324] border border-rose-500/40 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <CrateGeomIcon color="#e11d48" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white">Contract Crate</div>
              <div className="text-[10.5px] text-slate-400 leading-snug">
                Guaranteed unowned Rare+ Contract ({unownedContracts.length} left)
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="open-crate-contract"
            disabled={
              unownedContracts.length === 0 ||
              profile.bloodKeys < BLOOD_VAULT_PRICES.CONTRACT_CRATE
            }
            onClick={handleOpenContractCrate}
            className={`shrink-0 min-h-[38px] px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
              unownedContracts.length > 0 &&
              profile.bloodKeys >= BLOOD_VAULT_PRICES.CONTRACT_CRATE
                ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <KeyGeomIcon className="w-3 h-3" />
            <span>
              {unownedContracts.length === 0
                ? 'ALL OWNED'
                : `${BLOOD_VAULT_PRICES.CONTRACT_CRATE} BK`}
            </span>
          </button>
        </div>

        {/* 4 BK Nightmare Cosmetics Crate */}
        <div className="p-3 rounded-xl bg-[#0c1324] border border-purple-500/40 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <CrateGeomIcon color="#a855f7" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white">Nightmare Cosmetics Crate</div>
              <div className="text-[10.5px] text-slate-400 leading-snug">
                Unowned Door Skin, Bait Trail or Aura ({unownedCosmetics.length} left)
              </div>
            </div>
          </div>
          <button
            type="button"
            data-testid="open-crate-cosmetic"
            disabled={
              unownedCosmetics.length === 0 ||
              profile.bloodKeys < BLOOD_VAULT_PRICES.COSMETIC_CRATE
            }
            onClick={handleOpenCosmeticCrate}
            className={`shrink-0 min-h-[38px] px-3 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
              unownedCosmetics.length > 0 &&
              profile.bloodKeys >= BLOOD_VAULT_PRICES.COSMETIC_CRATE
                ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <KeyGeomIcon className="w-3 h-3" />
            <span>
              {unownedCosmetics.length === 0
                ? 'ALL OWNED'
                : `${BLOOD_VAULT_PRICES.COSMETIC_CRATE} BK`}
            </span>
          </button>
        </div>
      </section>

      {/* Direct Contract Unlock Picker (5 BK) */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-wide text-white">
            Direct Contract Unlocks
          </h2>
          <span className="text-[10px] text-rose-300 font-bold">
            {BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY} BK Each
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {vaultContracts.map((contract) => {
            const owned = isContractUnlocked(contract, profile.unlockedContractIds);
            const mappedRarity = mapContractRarityToCardRarity(contract.rarity);
            const style = RARITY_STYLES[mappedRarity];
            const directPrice =
              getDirectCardBloodKeyPrice(contract.rarity) ?? BLOOD_VAULT_PRICES.DIRECT_CONTRACT_BUY;
            const canAfford = profile.bloodKeys >= directPrice;

            return (
              <div
                key={contract.id}
                data-testid={`vault-contract-${contract.id}`}
                style={{ borderColor: owned ? `${style.color}55` : undefined }}
                className="p-2.5 rounded-xl bg-[#0c1324] border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      style={{ color: style.color }}
                      className="text-[9.5px] font-black uppercase tracking-wider"
                    >
                      {style.label}
                    </span>
                    <span className="text-xs font-extrabold text-white truncate">
                      {contract.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-emerald-300 font-semibold truncate">
                    + {contract.boonText}
                  </div>
                  <div className="text-[10px] text-rose-300/90 font-semibold truncate">
                    - {contract.curseText}
                  </div>
                </div>

                {owned ? (
                  <span className="shrink-0 px-2 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                    OWNED
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`buy-contract-${contract.id}`}
                    disabled={!canAfford}
                    onClick={() => handleDirectBuyContract(contract)}
                    className={`shrink-0 min-h-[34px] px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 tabular-nums transition-transform active:scale-95 ${
                      canAfford
                        ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <KeyGeomIcon className="w-3 h-3" />
                    <span>{directPrice} BK</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsible Unlocked Vault & Shard Cosmetics */}
      <section className="flex flex-col gap-2 pt-1 border-t border-white/10">
        <button
          type="button"
          onClick={() => setShowVaultSkins((v) => !v)}
          className="flex items-center justify-between text-left py-1 cursor-pointer"
        >
          <span className="text-xs font-extrabold tracking-wide text-slate-200">
            Vault &amp; Soul Shard Cosmetics
          </span>
          <span className="text-[10px] font-bold text-purple-300">
            {showVaultSkins ? 'Hide' : 'Show'}
          </span>
        </button>

        {showVaultSkins && (
          <div className="flex flex-col gap-2">
            {NIGHTMARE_VAULT_COSMETICS.map((c) => {
              const owned = profile.unlockedCosmeticIds.includes(c.id);
              const equipped = profile.equippedCosmetics[c.category] === c.id;
              return (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-[#0c1324] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ backgroundColor: c.accentColor }}
                        className="w-2 h-2 rounded-full shrink-0"
                      />
                      <span className="text-xs font-extrabold text-white truncate">{c.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {SKIN_CATEGORY_LABELS[c.category]} · Vault Crate
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => handleEquipVaultCosmetic(c)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                        equipped
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {equipped ? 'EQUIPPED' : 'EQUIP'}
                    </button>
                  ) : (
                    <span className="shrink-0 text-[10px] font-bold text-slate-500">4 BK Crate</span>
                  )}
                </div>
              );
            })}

            {SOUL_SHARD_SKINS.map((skin) => {
              const owned = profile.unlockedCosmeticIds.includes(skin.id);
              const equipped = profile.equippedCosmetics[skin.category] === skin.id;
              const canBuy = profile.soulShards >= skin.shardCost;
              return (
                <div
                  key={skin.id}
                  className="p-2.5 rounded-xl bg-[#0c1324] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">{skin.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {SKIN_CATEGORY_LABELS[skin.category]}
                    </div>
                  </div>
                  {owned ? (
                    <button
                      type="button"
                      onClick={() =>
                        onProfileChange(
                          accountStorageService.equipCosmetic(
                            skin.category,
                            equipped ? null : skin.id,
                          ).ok
                            ? accountStorageService.getProfile()
                            : profile,
                        )
                      }
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                        equipped ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {equipped ? 'EQUIPPED' : 'EQUIP'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => handleBuySoulShardSkin(skin.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 tabular-nums ${
                        canBuy
                          ? 'bg-amber-500 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <ShardGeomIcon className="w-2.5 h-2.5" />
                      <span>{skin.shardCost}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Crate Roll Reveal Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vault Crate Opening"
          onClick={() => !rolling && setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[320px] rounded-2xl bg-[#0b1222] border border-white/15 p-4 text-center flex flex-col items-center gap-3 shadow-2xl"
          >
            <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400">
              {rolling ? 'Unlocking Blood Vault...' : '0% Duplicate Guarantee'}
            </div>

            {rolling ? (
              <div className="py-6 flex flex-col items-center gap-2 animate-pulse">
                <CrateGeomIcon color={cosmeticRoll ? '#a855f7' : '#e11d48'} />
                <div className="text-xs font-extrabold text-amber-300">Breaking the Seal...</div>
              </div>
            ) : contractRoll ? (
              <div className="w-full p-3 rounded-xl border border-white/15 bg-[#090e1a] flex flex-col gap-1.5 text-left">
                <div
                  style={{ color: RARITY_STYLES[contractRoll.rolledRarity].color }}
                  className="text-[10px] font-black uppercase tracking-wider"
                >
                  {RARITY_STYLES[contractRoll.rolledRarity].label} CONTRACT
                </div>
                <div className="text-sm font-extrabold text-white">
                  {contractRoll.card.name}
                </div>
                <div className="text-[11px] font-semibold text-emerald-300">
                  + {contractRoll.card.boonText}
                </div>
                <div className="text-[11px] font-semibold text-rose-300">
                  - {contractRoll.card.curseText}
                </div>
              </div>
            ) : cosmeticRoll ? (
              <div className="w-full p-3 rounded-xl border border-purple-500/45 bg-[#090e1a] flex flex-col gap-1.5 text-left">
                <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                  {SKIN_CATEGORY_LABELS[cosmeticRoll.category]}
                </div>
                <div className="text-sm font-extrabold text-white">{cosmeticRoll.name}</div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {cosmeticRoll.description}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleEquipVaultCosmetic(cosmeticRoll);
                    setModalOpen(false);
                  }}
                  className="mt-1 w-full min-h-[34px] rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-extrabold text-white cursor-pointer"
                >
                  Equip Immediately
                </button>
              </div>
            ) : null}

            {!rolling && (
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-full min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold text-white cursor-pointer"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// UNIFIED 4-TAB MOBILE-FIRST MENU BLACK MARKET HUB
// ============================================================================

interface MenuBlackMarketHubProps {
  profile: PlayerProfile;
  onProfileChange: (next: PlayerProfile) => void;
  activeSubTab?: BlackMarketTabId;
  onSubTabChange?: (tab: BlackMarketTabId) => void;
}

const MARKET_SUB_TABS: readonly { id: BlackMarketTabId; label: string }[] = [
  { id: 'arsenal', label: 'Arsenal' },
  { id: 'talents', label: 'Talents' },
  { id: 'contraband', label: 'Contraband' },
  { id: 'vault', label: 'Vault' },
] as const;

export function MenuBlackMarketHub({
  profile,
  onProfileChange,
  activeSubTab,
  onSubTabChange,
}: MenuBlackMarketHubProps) {
  const [internalTab, setInternalTab] = useState<BlackMarketTabId>('arsenal');
  const currentTab = activeSubTab ?? internalTab;

  const setTab = useCallback(
    (tab: BlackMarketTabId) => {
      if (onSubTabChange) onSubTabChange(tab);
      else setInternalTab(tab);
    },
    [onSubTabChange],
  );

  return (
    <div className="flex flex-col gap-3">
      {/* 4 Clean Mobile Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Black Market Categories"
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#090f1d] border border-white/10"
      >
        {MARKET_SUB_TABS.map((t) => {
          const active = currentTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`black-market-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`min-h-[34px] px-1 rounded-lg text-[10.5px] font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#172542] text-white border border-sky-400/50'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {currentTab === 'arsenal' && (
        <ArsenalLoadoutTab profile={profile} onProfileChange={onProfileChange} />
      )}
      {currentTab === 'talents' && (
        <SurvivalTalentsTab profile={profile} onProfileChange={onProfileChange} />
      )}
      {currentTab === 'contraband' && (
        <ContrabandExchangeTab profile={profile} onProfileChange={onProfileChange} />
      )}
      {currentTab === 'vault' && (
        <BloodKeyVaultTab profile={profile} onProfileChange={onProfileChange} />
      )}
    </div>
  );
}

// ============================================================================
// Backward-Compatible Named Exports
// ============================================================================

export function BloodKeyCratesTab({ profile, onProfileChange }: ShopTabProps) {
  return <BloodKeyVaultTab profile={profile} onProfileChange={onProfileChange} />;
}

export function SoulShardUpgradesTab({ profile, onProfileChange }: ShopTabProps) {
  return <ArsenalLoadoutTab profile={profile} onProfileChange={onProfileChange} />;
}

export function MenuBlackMarketTab({ profile, onProfileChange }: ShopTabProps) {
  return <ContrabandExchangeTab profile={profile} onProfileChange={onProfileChange} />;
}
