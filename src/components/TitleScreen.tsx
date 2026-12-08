import React, { useCallback, useEffect, useState } from 'react';
import { computeAccountLevelMonsterScaling } from '../game/config';
import {
  BLOOD_OFFERINGS,
  DAILY_MISSION_REWARD_SS,
  ROOM_UPGRADE_MAX_LEVEL,
  WEEKLY_MISSION_CHEST_REWARD,
  WEEKLY_MISSION_CHEST_TARGET,
  getContrabandById,
  getDailyMissionById,
  getPermanentWeaponById,
  getRoomUpgradeMaxAllowedLevel,
  getSmugglerPocketCap,
  getWinStreakBounty,
  type DailyMissionsState,
} from '../game/metaProgression';
import {
  accountStorageService,
  getRankTitle,
  getXpForNextLevel,
  type PlayerProfile,
} from '../services/accountStorage';
import { getUiSettings } from '../services/uiSettings';
import { HudSettingsModal } from './HudSettingsModal';
import { MatchLogsModal } from './MatchLogsModal';
import {
  EmeraldGeomIcon,
  KeyGeomIcon,
  MenuBlackMarketHub,
  ShardGeomIcon,
  type BlackMarketTabId,
} from './MainMenuShopTabs';

const SANDBOX_LEVEL_PRESETS = [1, 4, 5, 10, 20, 30] as const;

function GearGeomIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function LogsGeomIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>
  );
}

function WrenchGeomIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.2 2.2a3.3 3.3 0 0 0-3.7 4.4L2.4 10.7a1.3 1.3 0 0 0 1.9 1.9l4.1-4.1a3.3 3.3 0 0 0 4.4-3.7l-1.9 1.9-1.6-1.6 1.9-1.9Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MissionsGeomIcon({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2" width="11" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M5 6h6M5 9h6M5 12h3.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

type HubTab = 'play' | 'market';

interface TitleScreenProps {
  onPlay: () => void;
}

export function TitleScreen({ onPlay }: TitleScreenProps) {
  const [profile, setProfile] = useState<PlayerProfile>(() =>
    accountStorageService.getProfile(),
  );
  const [dailyMissions, setDailyMissions] = useState<DailyMissionsState>(() =>
    accountStorageService.getDailyMissionsStatus(),
  );
  const [activeTab, setActiveTab] = useState<HubTab>('play');
  const [marketSubTab, setMarketSubTab] = useState<BlackMarketTabId>('arsenal');
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [missionsOpenedToday, setMissionsOpenedToday] = useState(false);
  const [missionNotice, setMissionNotice] = useState<string | null>(null);
  const [confirmAccountReset, setConfirmAccountReset] = useState(false);
  const [resetDoneNotice, setResetDoneNotice] = useState(false);

  const syncStateFromStorage = useCallback((nextProfile?: PlayerProfile) => {
    setProfile(nextProfile ?? accountStorageService.getProfile());
    setDailyMissions(accountStorageService.getDailyMissionsStatus());
  }, []);

  useEffect(() => {
    getUiSettings();
    syncStateFromStorage();
  }, [syncStateFromStorage]);

  useEffect(() => {
    if (!confirmAccountReset) return;
    const t = window.setTimeout(() => setConfirmAccountReset(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmAccountReset]);

  useEffect(() => {
    if (!resetDoneNotice) return;
    const t = window.setTimeout(() => setResetDoneNotice(false), 2600);
    return () => window.clearTimeout(t);
  }, [resetDoneNotice]);

  useEffect(() => {
    if (!sandboxOpen && !missionsOpen && !settingsOpen && !logsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setSandboxOpen(false);
        setMissionsOpen(false);
        setSettingsOpen(false);
        setLogsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [sandboxOpen, missionsOpen, settingsOpen, logsOpen]);

  const xpRequired = getXpForNextLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / Math.max(1, xpRequired)) * 100));
  const offeringActive = profile.pendingBloodOffering === 'cursed_reroll_plus';
  const offeringCost = BLOOD_OFFERINGS.cursed_reroll_plus.bloodKeyCost;
  const canToggleOffering = offeringActive || profile.bloodKeys >= offeringCost;
  const bounty = getWinStreakBounty(profile.winStreak);

  const slot1Weapon = profile.equippedWeapons[0]
    ? getPermanentWeaponById(profile.equippedWeapons[0])
    : null;
  const slot1Lv = profile.equippedWeapons[0]
    ? Math.max(1, profile.weaponLevels[profile.equippedWeapons[0]] ?? 1)
    : 1;
  const slot2Weapon = profile.equippedWeapons[1]
    ? getPermanentWeaponById(profile.equippedWeapons[1])
    : null;
  const slot2Lv = profile.equippedWeapons[1]
    ? Math.max(1, profile.weaponLevels[profile.equippedWeapons[1]] ?? 1)
    : 1;

  const smugglerCap = getSmugglerPocketCap(profile.talents, profile.level);
  const clampedCarryIn = Math.max(0, Math.min(smugglerCap, profile.emeralds, profile.carryInEmeralds));
  const armedContraband = profile.equippedContraband
    ? getContrabandById(profile.equippedContraband)
    : null;

  const hasClaimableMission = dailyMissions.missions.some((m) => m.completed && !m.claimed);
  const hasClaimableWeeklyChest =
    !dailyMissions.weeklyChestClaimed &&
    dailyMissions.weeklyCompleted >= WEEKLY_MISSION_CHEST_TARGET;
  const showMissionDot = hasClaimableMission || hasClaimableWeeklyChest || !missionsOpenedToday;

  const sandboxScaling = computeAccountLevelMonsterScaling(profile.level);
  const sandboxRoomCap = getRoomUpgradeMaxAllowedLevel(profile.level);
  const sandboxRankTitle = getRankTitle(profile.level);

  const handleSetSandboxLevel = useCallback(
    (nextLevel: number) => {
      const updated = accountStorageService.setSandboxLevel(nextLevel);
      syncStateFromStorage(updated);
    },
    [syncStateFromStorage],
  );

  const handleAdjustSandboxCurrency = useCallback(
    (currency: 'soulShards' | 'bloodKeys' | 'emeralds', delta: number) => {
      const updated = accountStorageService.adjustSandboxCurrency(currency, delta);
      syncStateFromStorage(updated);
    },
    [syncStateFromStorage],
  );

  const handleResetSandbox = useCallback(() => {
    if (!confirmAccountReset) {
      setConfirmAccountReset(true);
      return;
    }
    const updated = accountStorageService.resetAccountProgress();
    setConfirmAccountReset(false);
    setResetDoneNotice(true);
    setMissionNotice(null);
    setMapNotice(null);
    syncStateFromStorage(updated);
  }, [confirmAccountReset, syncStateFromStorage]);

  const handleToggleBloodOffering = useCallback(() => {
    const current = accountStorageService.getProfile();
    if (current.pendingBloodOffering === 'cursed_reroll_plus') {
      const refunded = accountStorageService.saveProfile({
        ...current,
        bloodKeys: current.bloodKeys + offeringCost,
        pendingBloodOffering: null,
      });
      setProfile(refunded);
      return;
    }

    const res = accountStorageService.activateBloodOffering('cursed_reroll_plus');
    if (res.ok) {
      setProfile(res.profile);
    }
  }, [offeringCost]);

  const handleOpenMissions = () => {
    setDailyMissions(accountStorageService.getDailyMissionsStatus());
    setMissionsOpenedToday(true);
    setMissionNotice(null);
    setMissionsOpen(true);
  };

  const handleRerollMission = (slotIdx: 0 | 1 | 2) => {
    const res = accountStorageService.rerollDailyMission(slotIdx);
    if (!res.ok) {
      setMissionNotice(res.error);
      return;
    }
    syncStateFromStorage(res.profile);
    setMissionNotice('Mission swapped!');
  };

  const handleClaimMission = (slotIdx: 0 | 1 | 2) => {
    const res = accountStorageService.claimDailyMission(slotIdx);
    if (!res.ok) {
      setMissionNotice(res.error);
      return;
    }
    syncStateFromStorage(res.profile);
    setMissionNotice(`+${res.shardsAwarded} Soul Shards claimed!`);
  };

  const handleClaimWeeklyChest = () => {
    const res = accountStorageService.claimWeeklyMissionChest();
    if (!res.ok) {
      setMissionNotice(res.error);
      return;
    }
    syncStateFromStorage(res.profile);
    setMissionNotice(
      `Weekly Chest claimed: +${res.soulShards} SS & +${res.bloodKeys} Blood Keys!`,
    );
  };

  const jumpToMarket = (subTab: BlackMarketTabId) => {
    setMarketSubTab(subTab);
    setActiveTab('market');
  };

  const weeklyPct = Math.min(
    100,
    Math.round((dailyMissions.weeklyCompleted / WEEKLY_MISSION_CHEST_TARGET) * 100),
  );

  return (
    <div className="absolute inset-0 z-30 flex flex-col overflow-hidden bg-[#060910]/96 text-slate-100">
      {/* Persistent Top Profile & 3-Currency Header */}
      <header
        data-testid="title-meta-strip"
        className="shrink-0 w-full px-3.5 py-2.5 bg-[#090f1d] border-b border-white/10"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-1.5">
            <span className="truncate max-w-[92px] text-xs font-extrabold tracking-wide text-white">
              {profile.callsign}
            </span>
            <span className="text-[11px] font-bold text-sky-300 shrink-0 tabular-nums whitespace-nowrap">
              · LV.{profile.level}
            </span>
            {profile.winStreak > 0 && (
              <span className="text-[10px] font-extrabold text-orange-300 shrink-0 tabular-nums whitespace-nowrap">
                · {profile.winStreak}W{bounty.isBountyActive ? ' BOUNTY' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0 text-[11px] font-extrabold tabular-nums">
            <span
              title="Soul Shards"
              className="inline-flex items-center gap-1 text-amber-300 whitespace-nowrap"
            >
              <ShardGeomIcon className="w-3.5 h-3.5" />
              {profile.soulShards}
            </span>
            <span
              title="Blood Keys"
              className="inline-flex items-center gap-1 text-rose-300 whitespace-nowrap"
            >
              <KeyGeomIcon className="w-3.5 h-3.5" />
              {profile.bloodKeys}
            </span>
            <span
              title="Emeralds"
              className="inline-flex items-center gap-1 text-emerald-300 whitespace-nowrap"
            >
              <EmeraldGeomIcon className="w-3.5 h-3.5" />
              {profile.emeralds}
            </span>
          </div>
        </div>

        {/* Account Level XP Bar + Daily Missions + Playtest Sandbox + Logs + HUD Settings */}
        <div className="mt-1.5 flex items-center gap-1 min-w-0">
          <div className="flex-1 min-w-[24px] h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-[width] duration-200"
              style={{ width: `${Math.max(4, xpPct)}%` }}
            />
          </div>
          <span className="text-[9.5px] font-mono-num text-slate-400 shrink-0 whitespace-nowrap mr-0.5">
            {profile.xp}/{xpRequired} XP
          </span>
          <button
            type="button"
            data-testid="daily-missions-btn"
            aria-label="Open Daily Missions"
            onClick={handleOpenMissions}
            className="relative shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border bg-[#101829] border-amber-400/40 text-amber-200 hover:border-amber-300 hover:text-white text-[9.5px] font-extrabold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
          >
            <MissionsGeomIcon className="w-2.5 h-2.5" />
            <span>DAILY</span>
            {showMissionDot && (
              <span
                data-testid="daily-missions-dot"
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  hasClaimableMission || hasClaimableWeeklyChest
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
            )}
          </button>
          <button
            type="button"
            data-testid="playtest-sandbox-toggle"
            aria-label="Open Playtest Sandbox"
            aria-expanded={sandboxOpen}
            onClick={() => setSandboxOpen((prev) => !prev)}
            className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-extrabold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
              sandboxOpen
                ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                : 'bg-[#101829] border-white/15 text-slate-300 hover:border-sky-400/50 hover:text-white'
            }`}
          >
            <WrenchGeomIcon className="w-2.5 h-2.5" />
            <span>TEST</span>
          </button>
          <button
            type="button"
            data-testid="match-logs-btn"
            aria-label="Open Playtest Match Logs"
            aria-expanded={logsOpen}
            onClick={() => setLogsOpen(true)}
            className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-extrabold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
              logsOpen
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                : 'bg-[#101829] border-emerald-400/35 text-emerald-200 hover:border-emerald-300 hover:text-white'
            }`}
          >
            <LogsGeomIcon className="w-2.5 h-2.5" />
            <span>LOGS</span>
          </button>
          <button
            type="button"
            data-testid="hud-settings-btn"
            aria-label="Open HUD Settings"
            title="HUD Settings"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(true)}
            className={`shrink-0 inline-flex items-center justify-center px-1.5 py-0.5 rounded-md border text-[9.5px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              settingsOpen
                ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                : 'bg-[#101829] border-white/15 text-slate-300 hover:border-sky-400/50 hover:text-white'
            }`}
          >
            <GearGeomIcon className="w-3 h-3" />
          </button>
        </div>
      </header>

      {/* Scrollable Hub Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 pt-3 pb-24">
        {activeTab === 'play' && (
          <div className="flex flex-col gap-3 min-h-full justify-between">
            <div className="flex flex-col gap-3">
              <div className="text-center pt-0.5">
                <h1 className="font-display text-3xl font-bold tracking-[0.09em] text-white leading-none">
                  YOU&apos;RE <span className="text-[#ff2a55]">NOT</span> ALONE
                </h1>
                <p className="mt-1 text-[11px] font-medium text-slate-400">
                  Fortify by night · Extract Emeralds on victory
                </p>
              </div>

              {/* Map Selector */}
              <section aria-label="Map Selector" className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span>Select Map</span>
                  <span className="text-slate-400 font-medium">
                    {profile.level >= 15 ? 'Zone 2 Open (Lv.15+)' : 'Zone 2 Unlocks Lv.15'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMapNotice(null)}
                    aria-pressed="true"
                    className="flex flex-col justify-between text-left p-2.5 rounded-xl bg-[#0d1729] border border-sky-500/70 min-h-[76px] cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <div>
                      <div className="text-[10px] font-bold text-sky-400">Selected</div>
                      <div className="mt-0.5 text-xs font-extrabold text-white leading-tight">
                        Mansion &amp; Cursed Woods
                      </div>
                    </div>
                    <div className="mt-1.5 text-[10px] text-slate-400">
                      {profile.level >= 15
                        ? 'Zone 1 + Deep Forest'
                        : '6 Rooms · 3-Wing Forest'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMapNotice('Abandoned Asylum unlocks in an upcoming update.')}
                    className="flex flex-col justify-between text-left p-2.5 rounded-xl bg-[#0b101b] border border-white/10 opacity-75 min-h-[76px] cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <div>
                      <div className="text-[10px] font-bold text-slate-500">Coming Soon</div>
                      <div className="mt-0.5 text-xs font-bold text-slate-300 leading-tight">
                        Abandoned Asylum
                      </div>
                    </div>
                    <div className="mt-1.5 text-[10px] text-slate-500">Locked Sector</div>
                  </button>
                </div>

                {mapNotice && (
                  <p className="text-[11px] text-amber-300 font-medium">{mapNotice}</p>
                )}
              </section>

              {/* Quick 2-Slot Loadout & Contraband Summary */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="quick-loadout-arsenal"
                  onClick={() => jumpToMarket('arsenal')}
                  className="flex flex-col text-left p-2.5 rounded-xl bg-[#0c1324] border border-white/10 hover:border-sky-400/45 cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <span className="text-[10px] font-bold text-sky-300">2-Slot Arsenal</span>
                  <span className="mt-0.5 text-[11px] font-extrabold text-white truncate">
                    {slot1Weapon ? `S1: ${slot1Weapon.name} Lv.${slot1Lv}` : 'S1: Empty Slot'}
                  </span>
                  <span className="mt-0.5 text-[10px] text-slate-400 truncate">
                    {profile.secondWeaponSlotUnlocked
                      ? slot2Weapon
                        ? `S2: ${slot2Weapon.name} Lv.${slot2Lv}`
                        : 'S2: Empty Slot'
                      : 'S2: Locked (Lv.8)'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="quick-loadout-contraband"
                  onClick={() => jumpToMarket('contraband')}
                  className="flex flex-col text-left p-2.5 rounded-xl bg-[#0c1324] border border-white/10 hover:border-emerald-400/45 cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <span className="text-[10px] font-bold text-emerald-300">
                    Contraband &amp; Pocket
                  </span>
                  <span className="mt-0.5 text-[11px] font-extrabold text-white truncate">
                    {armedContraband ? armedContraband.name : 'No Contraband'}
                  </span>
                  <span className="mt-0.5 text-[10px] text-slate-400 tabular-nums truncate">
                    Carry: {clampedCarryIn}/{smugglerCap}E · Room Lv.{profile.roomUpgrades.bed}/
                    {profile.roomUpgrades.door}
                  </span>
                </button>
              </div>
            </div>

            {/* Match Controls */}
            <div className="flex flex-col gap-2.5 pt-1">
              {/* Blood Offering Toggle */}
              <button
                type="button"
                data-testid="blood-offering-toggle"
                disabled={!canToggleOffering}
                aria-pressed={offeringActive}
                onClick={handleToggleBloodOffering}
                className={`w-full flex items-center justify-between gap-2 px-3 min-h-[44px] py-2 rounded-xl border text-[11px] font-bold tracking-wide transition-colors ${
                  offeringActive
                    ? 'bg-rose-950/90 border-rose-500 text-rose-100 cursor-pointer'
                    : canToggleOffering
                      ? 'bg-[#0d1424] border-rose-500/35 text-slate-200 hover:border-rose-400/70 cursor-pointer'
                      : 'bg-[#0b101c] border-white/10 text-slate-500 cursor-not-allowed opacity-65'
                }`}
              >
                <span className="truncate">
                  Blood Offering: Cursed Reroll+ (1 Blood Key)
                </span>
                <span
                  className={`shrink-0 text-[10px] font-extrabold whitespace-nowrap ${
                    offeringActive
                      ? 'text-rose-300'
                      : canToggleOffering
                        ? 'text-slate-300'
                        : 'text-slate-500'
                  }`}
                >
                  {offeringActive ? 'ACTIVE' : 'OFF'}
                </span>
              </button>

              {/* Primary PLAY CTA */}
              <button
                type="button"
                data-start="true"
                onClick={onPlay}
                className="w-full min-h-[54px] py-3.5 px-6 rounded-2xl font-display text-2xl font-bold tracking-[0.14em] text-white bg-[#d91e3b] hover:bg-[#eb2646] active:scale-[0.98] transition-transform cursor-pointer btn-play-pulse"
              >
                PLAY
              </button>

              <p className="text-[11px] font-medium text-slate-400 text-center whitespace-nowrap">
                Survivor Extraction Defense · Drag / WASD · Tap Room
              </p>
            </div>
          </div>
        )}

        {activeTab === 'market' && (
          <MenuBlackMarketHub
            profile={profile}
            onProfileChange={(next) => syncStateFromStorage(next)}
            activeSubTab={marketSubTab}
            onSubTabChange={setMarketSubTab}
          />
        )}
      </div>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Main Menu Tabs"
        className="shrink-0 grid grid-cols-2 border-t border-white/10 bg-[#080c16]"
      >
        {(
          [
            { id: 'play', label: 'PLAY', accent: 'bg-rose-500' },
            { id: 'market', label: 'BLACK MARKET', accent: 'bg-emerald-400' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`menu-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[52px] py-2.5 px-2 text-xs font-extrabold tracking-wider whitespace-nowrap transition-colors cursor-pointer relative ${
                isActive
                  ? 'text-white bg-[#101829]'
                  : 'text-slate-400 hover:text-slate-200 bg-transparent'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute top-0 left-5 right-5 h-0.5 ${tab.accent}`}
                />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Daily Missions & Weekly Chest Modal */}
      {missionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daily Missions"
          data-testid="daily-missions-modal"
          onClick={() => setMissionsOpen(false)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/82 px-3.5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[344px] max-h-[90%] overflow-y-auto rounded-2xl bg-[#0a1020] border border-amber-500/35 p-3.5 shadow-2xl flex flex-col gap-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="min-w-0">
                <h2 className="text-xs font-extrabold tracking-wider text-white uppercase">
                  Daily Missions
                </h2>
                <div className="text-[10px] text-slate-400">
                  +{DAILY_MISSION_REWARD_SS} SS each · Free Rerolls: {dailyMissions.rerollsRemaining}
                </div>
              </div>
              <button
                type="button"
                data-testid="daily-missions-close"
                aria-label="Close Daily Missions"
                onClick={() => setMissionsOpen(false)}
                className="w-7 h-7 rounded-lg bg-[#111a2e] border border-white/10 text-slate-300 hover:text-white text-sm font-bold flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>

            {missionNotice && (
              <div className="px-2.5 py-1.5 rounded-lg bg-[#121c33] border border-amber-400/40 text-[11px] font-bold text-amber-200 text-center">
                {missionNotice}
              </div>
            )}

            {/* Weekly Chest Bar (0/15) */}
            <section className="p-2.5 rounded-xl bg-[#0e1629] border border-purple-500/35 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-purple-200">
                  Weekly Chest ({Math.min(WEEKLY_MISSION_CHEST_TARGET, dailyMissions.weeklyCompleted)}
                  /{WEEKLY_MISSION_CHEST_TARGET})
                </span>
                <span className="text-[10px] font-bold text-amber-300 tabular-nums">
                  +{WEEKLY_MISSION_CHEST_REWARD.soulShards} SS · +
                  {WEEKLY_MISSION_CHEST_REWARD.bloodKeys} BK
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-amber-400 transition-[width] duration-200"
                  style={{ width: `${Math.max(4, weeklyPct)}%` }}
                />
              </div>

              {dailyMissions.weeklyChestClaimed ? (
                <div className="text-[10px] font-bold text-emerald-300 text-right">
                  Claimed This Week ✓
                </div>
              ) : hasClaimableWeeklyChest ? (
                <button
                  type="button"
                  data-testid="claim-weekly-chest-btn"
                  onClick={handleClaimWeeklyChest}
                  className="mt-0.5 w-full min-h-[34px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer active:scale-95 transition-transform"
                >
                  CLAIM WEEKLY CHEST
                </button>
              ) : (
                <div className="text-[10px] text-slate-400">
                  Complete {WEEKLY_MISSION_CHEST_TARGET - dailyMissions.weeklyCompleted} more
                  daily missions this week
                </div>
              )}
            </section>

            {/* 3 Active Daily Missions */}
            <section className="flex flex-col gap-2">
              {dailyMissions.missions.map((slot, idx) => {
                const slotIdx = idx as 0 | 1 | 2;
                const def = getDailyMissionById(slot.missionId);
                const pct = Math.min(
                  100,
                  Math.round((slot.progress / Math.max(1, slot.target)) * 100),
                );
                const reward = def?.shardReward ?? DAILY_MISSION_REWARD_SS;
                return (
                  <div
                    key={`${slot.missionId}-${idx}`}
                    data-testid={`daily-mission-slot-${idx}`}
                    className={`p-2.5 rounded-xl border flex flex-col gap-1.5 ${
                      slot.completed && !slot.claimed
                        ? 'bg-[#102026] border-emerald-400/60'
                        : 'bg-[#0d1527] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {def?.title ?? slot.missionId}
                        </div>
                        <div className="text-[10.5px] text-slate-400 leading-snug">
                          {def?.description ?? 'Complete match objective.'}
                        </div>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-300 tabular-nums">
                        <ShardGeomIcon className="w-3 h-3" />+{reward}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-200 ${
                            slot.completed ? 'bg-emerald-400' : 'bg-sky-400'
                          }`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono-num text-slate-300 shrink-0">
                        {Math.min(slot.progress, slot.target)}/{slot.target}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 pt-0.5">
                      {!slot.claimed && !slot.completed && dailyMissions.rerollsRemaining > 0 && (
                        <button
                          type="button"
                          data-testid={`reroll-mission-${idx}`}
                          onClick={() => handleRerollMission(slotIdx)}
                          className="min-h-[28px] px-2.5 rounded-lg bg-[#16223b] hover:bg-[#1f3054] border border-white/15 text-[10px] font-extrabold text-slate-200 cursor-pointer"
                        >
                          Reroll
                        </button>
                      )}

                      {slot.claimed ? (
                        <span className="px-2 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-[10px] font-extrabold text-emerald-300">
                          CLAIMED ✓
                        </span>
                      ) : slot.completed ? (
                        <button
                          type="button"
                          data-testid={`claim-mission-${idx}`}
                          onClick={() => handleClaimMission(slotIdx)}
                          className="min-h-[30px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-extrabold cursor-pointer active:scale-95 transition-transform"
                        >
                          CLAIM +{reward} SS
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-500">
                          In Progress
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        </div>
      )}

      {/* Compact Playtest & Balance Sandbox Modal */}
      {sandboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Playtest & Balance Sandbox"
          data-testid="playtest-sandbox-modal"
          onClick={() => setSandboxOpen(false)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 px-3.5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[344px] rounded-2xl bg-[#0a1020] border border-white/15 p-3.5 shadow-2xl flex flex-col gap-3"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5 min-w-0">
                <WrenchGeomIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <h2 className="text-xs font-extrabold tracking-wider text-white uppercase truncate">
                  Playtest Sandbox
                </h2>
              </div>
              <button
                type="button"
                data-testid="playtest-sandbox-close"
                aria-label="Close Playtest Sandbox"
                onClick={() => setSandboxOpen(false)}
                className="w-7 h-7 rounded-lg bg-[#111a2e] border border-white/10 text-slate-300 hover:text-white text-sm font-bold flex items-center justify-center cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Player Level (Lv.1–Lv.30) */}
            <section className="rounded-xl bg-[#0d1527] border border-white/10 p-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-slate-200">
                  Player Level
                </span>
                <span className="text-[11px] font-extrabold text-sky-300 tabular-nums whitespace-nowrap">
                  LV.{profile.level}/30 · {sandboxRankTitle}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="sandbox-level-minus-1"
                  disabled={profile.level <= 1}
                  onClick={() => handleSetSandboxLevel(profile.level - 1)}
                  className="min-h-[32px] rounded-lg bg-[#141f36] border border-white/10 text-[11px] font-extrabold text-slate-200 hover:border-sky-400/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition-transform"
                >
                  -1 LV
                </button>
                <button
                  type="button"
                  data-testid="sandbox-level-plus-1"
                  disabled={profile.level >= 30}
                  onClick={() => handleSetSandboxLevel(profile.level + 1)}
                  className="min-h-[32px] rounded-lg bg-[#141f36] border border-white/10 text-[11px] font-extrabold text-sky-200 hover:border-sky-400/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition-transform"
                >
                  +1 LV
                </button>
                <button
                  type="button"
                  data-testid="sandbox-level-plus-5"
                  disabled={profile.level >= 30}
                  onClick={() => handleSetSandboxLevel(profile.level + 5)}
                  className="min-h-[32px] rounded-lg bg-sky-600/25 border border-sky-400/45 text-[11px] font-extrabold text-sky-200 hover:bg-sky-600/35 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-95 transition-transform"
                >
                  +5 LV
                </button>
              </div>

              {/* Quick-Jump Level Presets */}
              <div className="grid grid-cols-6 gap-1">
                {SANDBOX_LEVEL_PRESETS.map((lv) => {
                  const active = profile.level === lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      data-testid={`sandbox-level-preset-${lv}`}
                      onClick={() => handleSetSandboxLevel(lv)}
                      className={`min-h-[28px] rounded-md border text-[10px] font-extrabold tabular-nums cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-[#090f1d] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
                      }`}
                    >
                      Lv.{lv}
                    </button>
                  );
                })}
              </div>

              {/* Live Scaling & Gate Readout */}
              <div className="pt-1 border-t border-white/10 flex flex-col gap-0.5 text-[10px] text-slate-400 tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span>Room Cap: Lv.{sandboxRoomCap}/{ROOM_UPGRADE_MAX_LEVEL}</span>
                  <span>
                    Monster: {Math.round(sandboxScaling.hpMult * 100)}% HP ·{' '}
                    {Math.round(sandboxScaling.dmgMult * 100)}% DMG
                  </span>
                </div>
                <div className="text-[9px] text-slate-500">
                  Syncs Room Caps, Milestone Skins &amp; next-match Lv.{sandboxScaling.accountLevel} AI scaling
                </div>
              </div>
            </section>

            {/* Currencies */}
            <section className="rounded-xl bg-[#0d1527] border border-white/10 p-2.5 flex flex-col gap-2">
              <div className="text-[11px] font-extrabold text-slate-200">
                Currencies
              </div>

              {(
                [
                  {
                    key: 'soulShards',
                    label: 'Soul Shards',
                    color: 'text-amber-300',
                    icon: <ShardGeomIcon className="w-3.5 h-3.5" />,
                    steps: [-100, -10, 50, 500],
                  },
                  {
                    key: 'bloodKeys',
                    label: 'Blood Keys',
                    color: 'text-rose-300',
                    icon: <KeyGeomIcon className="w-3.5 h-3.5" />,
                    steps: [-10, -1, 10, 50],
                  },
                  {
                    key: 'emeralds',
                    label: 'Emeralds',
                    color: 'text-emerald-300',
                    icon: <EmeraldGeomIcon className="w-3.5 h-3.5" />,
                    steps: [-10, -1, 10, 50],
                  },
                ] as const
              ).map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-2 py-1 border-t border-white/10 first:border-t-0 first:pt-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className={`inline-flex items-center gap-1 text-[10px] font-bold ${row.color}`}>
                      {row.icon}
                      <span className="truncate">{row.label}</span>
                    </div>
                    <div className="text-xs font-extrabold text-white tabular-nums">
                      {profile[row.key].toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {row.steps.map((delta) => {
                      const isMinus = delta < 0;
                      const disabled = isMinus && profile[row.key] <= 0;
                      return (
                        <button
                          key={delta}
                          type="button"
                          data-testid={`sandbox-${row.key}-${delta > 0 ? `plus-${delta}` : `minus-${Math.abs(delta)}`}`}
                          disabled={disabled}
                          onClick={() => handleAdjustSandboxCurrency(row.key, delta)}
                          className={`min-h-[30px] px-1.5 rounded-md border text-[10px] font-extrabold tabular-nums cursor-pointer active:scale-95 transition-transform disabled:opacity-35 disabled:cursor-not-allowed ${
                            isMinus
                              ? 'bg-[#090f1d] border-white/10 text-slate-300 hover:border-rose-400/50'
                              : 'bg-[#142038] border-white/15 text-white hover:border-emerald-400/60'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            {/* Safe Account Reset Section + Footer Controls */}
            <section className="rounded-xl bg-[#16090f] border border-rose-500/35 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="sandbox-reset-lv1"
                  onClick={handleResetSandbox}
                  className={`flex-1 min-h-[36px] px-3 rounded-lg border text-[11px] font-black tracking-wide uppercase cursor-pointer active:scale-95 transition-colors ${
                    confirmAccountReset
                      ? 'bg-rose-600 border-rose-300 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                      : 'bg-rose-950/85 hover:bg-rose-900/85 border-rose-500/60 text-rose-100'
                  }`}
                >
                  {confirmAccountReset
                    ? 'Tap again to confirm reset'
                    : 'Reset Account (Keep Logs)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAccountReset(false);
                    setSandboxOpen(false);
                  }}
                  className="shrink-0 min-h-[36px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/12 text-[11px] font-extrabold text-white cursor-pointer active:scale-95 transition-transform"
                >
                  Done
                </button>
              </div>
              <p className="text-[9.5px] font-semibold text-slate-400 leading-snug text-center">
                {resetDoneNotice ? (
                  <span className="text-emerald-300 font-bold">
                    Account reset to Lv.1! Match Logs &amp; HUD settings preserved.
                  </span>
                ) : (
                  'Match Logs & HUD settings will NOT be deleted'
                )}
              </p>
            </section>
          </div>
        </div>
      )}

      {/* HUD Button Size Customizer Modal */}
      {settingsOpen && <HudSettingsModal onClose={() => setSettingsOpen(false)} />}

      {/* Playtest Match Logs & Copyable Report Modal */}
      {logsOpen && <MatchLogsModal onClose={() => setLogsOpen(false)} />}
    </div>
  );
}
