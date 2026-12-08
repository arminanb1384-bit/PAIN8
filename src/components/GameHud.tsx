import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSirenCue, playTelegraphCue } from '../game/audio';
import {
  BM_UNLOCK_BASE_COST,
  IN_MATCH_BM_ITEMS,
  IN_MATCH_BM_LEVELS,
  type BlackMarketCurrency,
  type InMatchBlackMarketItemDef,
  type InMatchBlackMarketItemId,
  type InMatchBlackMarketLevelDef,
  type InMatchBlackMarketState,
} from '../game/blackMarket';
import { CONTRACT_RARITIES, getContractById } from '../game/cursedContracts';
import {
  buildQuickBlackMarketDrawer,
  buildQuickBuildSlotDrawer,
  getSurvivorRoomHudMeta,
  getSurvivorWeaponHudMeta,
} from '../game/hudViewModel';
import type {
  BannerTone,
  BuildingKind,
  DrawerViewModel,
  EventFeedTone,
  GameCommand,
  HudSnapshot,
  NightEventId,
} from '../game/types';
import { BottomContextDrawer, type RoomQuickPanelData } from './BottomContextDrawer';
import { CombatControlsCluster } from './CombatControlsCluster';
import { PauseIcon, SoundOffIcon, SoundOnIcon } from './Icons';
import { Minimap } from './Minimap';

export { IN_MATCH_BM_ITEMS, IN_MATCH_BM_LEVELS };
export type {
  BlackMarketCurrency,
  InMatchBlackMarketItemDef,
  InMatchBlackMarketItemId,
  InMatchBlackMarketLevelDef,
  InMatchBlackMarketState,
};

interface GameHudProps {
  hud: HudSnapshot;
  playerHp?: number;
  playerMaxHp?: number;
  muted: boolean;
  banner: { text: string; tone: BannerTone } | null;
  eventFeed: { text: string; tone: EventFeedTone } | null;
  blackMarketState: InMatchBlackMarketState;
  onBlackMarketUpgrade: () => void;
  onBlackMarketExchangeEmerald: () => void;
  onBlackMarketBuyItem: (itemId: InMatchBlackMarketItemId, currency: BlackMarketCurrency) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onDispatch: (cmd: GameCommand) => void;
  onCloseDrawer: () => void;
  onPreviewBuildKind: (kind: BuildingKind | null) => void;
  onAttachMinimap: (canvas: HTMLCanvasElement | null) => void;
}

const NIGHT_EVENT_TELEGRAPH_LABEL: Record<NightEventId, string> = {
  door_rust: 'DOOR RUST INCOMING',
  greed_fog: 'GREED FOG',
  blood_moon: 'BLOOD MOON',
};

const NIGHT_EVENT_ACTIVE_LABEL: Record<NightEventId, { title: string; style: string }> = {
  door_rust: {
    title: 'DOOR RUST · DRONES 50%',
    style: 'border-amber-400/85 bg-[#2b1506]/96 text-amber-100 shadow-[0_4px_14px_rgba(245,158,11,0.42)]',
  },
  greed_fog: {
    title: 'GREED FOG · PACKS SPAWNED',
    style: 'border-emerald-400/85 bg-[#07241a]/96 text-emerald-100 shadow-[0_4px_14px_rgba(16,185,129,0.42)]',
  },
  blood_moon: {
    title: 'BLOOD MOON · 2X CASH',
    style: 'border-rose-400/90 bg-[#3a0714]/96 text-rose-100 shadow-[0_4px_14px_rgba(244,63,94,0.48)]',
  },
};

interface PrioritizedAlert {
  key: string;
  testId: string;
  text: string;
  className: string;
  autoFadeMs: number | null;
}

function isBlackMarketDrawer(drawer: DrawerViewModel | null): boolean {
  if (!drawer) return false;
  if (drawer.layout === 'blackMarket') return true;
  return drawer.items.some(
    (item) =>
      item.id === 'unlock-black-market' ||
      item.id === 'repair-black-market' ||
      item.id === 'bm-locked' ||
      item.id === 'bm-need-room' ||
      item.id.startsWith('bm-buy-'),
  );
}

/**
 * Thick, high-contrast labeled Player HP bar embedded on the left side of Top Row 2
 * for instant peripheral readability on narrow 9:16 screens.
 */
function ProPlayerHpBar({ hp, maxHp }: { hp: number; maxHp: number }) {
  const safeMax = Math.max(1, maxHp);
  const clampedHp = Math.max(0, Math.min(safeMax, hp));
  const displayHp = Math.ceil(clampedHp);
  const displayMax = Math.ceil(safeMax);
  const hpPct = Math.max(0, Math.min(100, (clampedHp / safeMax) * 100));

  const [trailPct, setTrailPct] = useState(hpPct);
  const [hitFlash, setHitFlash] = useState(false);
  const [healFlash, setHealFlash] = useState(false);

  const prevHpRef = useRef<number>(clampedHp);
  const trailTimerRef = useRef<number | null>(null);
  const hitTimerRef = useRef<number | null>(null);
  const healTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prevHp = prevHpRef.current;
    prevHpRef.current = clampedHp;

    if (clampedHp < prevHp - 0.05) {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
      setHitFlash(true);
      trailTimerRef.current = window.setTimeout(() => {
        setTrailPct(hpPct);
        trailTimerRef.current = null;
      }, 170);
      hitTimerRef.current = window.setTimeout(() => {
        setHitFlash(false);
        hitTimerRef.current = null;
      }, 240);
    } else if (clampedHp > prevHp + 0.05) {
      if (trailTimerRef.current !== null) {
        window.clearTimeout(trailTimerRef.current);
        trailTimerRef.current = null;
      }
      setTrailPct(hpPct);
      if (prevHp > 0) {
        if (healTimerRef.current !== null) window.clearTimeout(healTimerRef.current);
        setHealFlash(true);
        healTimerRef.current = window.setTimeout(() => {
          setHealFlash(false);
          healTimerRef.current = null;
        }, 460);
      }
    } else if (trailTimerRef.current === null) {
      setTrailPct(hpPct);
    }
  }, [clampedHp, hpPct]);

  useEffect(() => {
    return () => {
      if (trailTimerRef.current !== null) window.clearTimeout(trailTimerRef.current);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
      if (healTimerRef.current !== null) window.clearTimeout(healTimerRef.current);
    };
  }, []);

  const isDead = displayHp <= 0;
  const isDanger = !isDead && hpPct < 30;
  const isCaution = !isDead && hpPct >= 30 && hpPct < 60;

  const fillTone =
    isDanger || isDead
      ? 'bg-gradient-to-r from-rose-700 via-red-500 to-rose-400'
      : isCaution
        ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400'
        : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-400';

  const frameBorder = hitFlash
    ? 'border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.65)]'
    : healFlash
      ? 'border-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.55)]'
      : isDanger
        ? 'border-rose-400/90'
        : 'border-white/20';

  return (
    <div
      data-testid="player-hp-bar"
      aria-label={`Player Health ${displayHp} of ${displayMax}`}
      className={`relative flex-1 min-w-[110px] h-[24px] rounded-lg bg-[#050811] border overflow-hidden transition-colors ${frameBorder} ${
        isDanger ? 'animate-pulse' : ''
      }`}
    >
      <div
        data-testid="player-hp-trail"
        className="absolute inset-y-0 left-0 bg-amber-300/85 transition-[width] duration-500 ease-out"
        style={{ width: `${Math.max(hpPct, trailPct)}%` }}
      />
      <div
        data-testid="player-hp-fill"
        className={`absolute inset-y-0 left-0 transition-[width] duration-100 ease-out ${fillTone}`}
        style={{ width: `${hpPct}%` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent"
        aria-hidden="true"
      />
      {healFlash && (
        <div
          data-testid="player-hp-heal-flash"
          className="absolute inset-0 bg-emerald-300/40 animate-pulse pointer-events-none"
        />
      )}

      <div className="relative z-10 h-full px-2 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 shrink-0">
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="w-3.5 h-3.5 shrink-0 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            fill="currentColor"
          >
            <path d="M8 14.25l-.95-.86C3.4 10.1 1.25 8.15 1.25 5.65A3.65 3.65 0 0 1 4.9 2c1.24 0 2.43.62 3.1 1.62A3.73 3.73 0 0 1 11.1 2a3.65 3.65 0 0 1 3.65 3.65c0 2.5-2.15 4.45-5.8 7.74L8 14.25z" />
          </svg>
          <span className="text-[9px] font-black tracking-wider text-white/95 uppercase leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            HP
          </span>
        </div>

        <span
          data-testid="player-hp-text"
          className="text-[12px] font-black font-mono-num tabular-nums text-white whitespace-nowrap leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]"
        >
          {displayHp}/{displayMax}
        </span>
      </div>
    </div>
  );
}

export function GameHud({
  hud,
  playerHp,
  playerMaxHp,
  muted,
  banner,
  eventFeed,
  blackMarketState,
  onBlackMarketUpgrade,
  onBlackMarketExchangeEmerald,
  onBlackMarketBuyItem,
  onToggleMute,
  onTogglePause,
  onDispatch,
  onCloseDrawer,
  onPreviewBuildKind,
  onAttachMinimap,
}: GameHudProps) {
  const [showDebugMap, setShowDebugMap] = useState(false);
  const [bmPayCurrency, setBmPayCurrency] = useState<BlackMarketCurrency>('cash');
  const [contractTooltipOpen, setContractTooltipOpen] = useState(false);
  const [bmShopOpen, setBmShopOpen] = useState(false);
  const [roomBottomMode, setRoomBottomMode] = useState<'room' | 'combat'>('room');
  const [quickBuildOpen, setQuickBuildOpen] = useState(false);
  const [fadedAlertKey, setFadedAlertKey] = useState<string | null>(null);

  const prevTelegraphIdRef = useRef<string | null>(null);
  const prevSirenCountRef = useRef<number>(0);
  const wakeUpHandledPointerRef = useRef<boolean>(false);
  const toggleModeHandledPointerRef = useRef<boolean>(false);
  const prevInsideOwnRoomRef = useRef<boolean>(false);
  const prevDoorBrokenRef = useRef<boolean>(false);
  const prevBuiltSlotCountRef = useRef<number>(0);
  const prevHudDrawerRef = useRef<DrawerViewModel | null>(null);

  const surv = hud.survivor;
  const weaponMeta = getSurvivorWeaponHudMeta(surv);
  const roomMeta = getSurvivorRoomHudMeta(surv);
  const isInsideOwnRoom = roomMeta.isInsideOwnRoom;
  const isOwnRoomDoorBroken = roomMeta.isOwnRoomDoorBroken;
  const isInBed = Boolean(surv && surv.alive && surv.isSleeping && isInsideOwnRoom);

  const activeContract = hud.contractOffer?.activeId
    ? getContractById(hud.contractOffer.activeId)
    : null;
  const activeContractRarity = activeContract
    ? CONTRACT_RARITIES[activeContract.rarity]
    : null;

  // Room Mode B state transitions:
  // - Entering own room: default to Room Mode (or Combat Mode if door is already broken).
  // - Leaving own room: auto-dismiss room drawers and quick-build/BM overlays.
  useEffect(() => {
    const wasInside = prevInsideOwnRoomRef.current;
    prevInsideOwnRoomRef.current = isInsideOwnRoom;

    if (!wasInside && isInsideOwnRoom) {
      setRoomBottomMode(isOwnRoomDoorBroken ? 'combat' : 'room');
      setQuickBuildOpen(false);
    } else if (wasInside && !isInsideOwnRoom) {
      setQuickBuildOpen(false);
      setBmShopOpen(false);
      if (hud.drawer) {
        onCloseDrawer();
      }
    }
  }, [isInsideOwnRoom, isOwnRoomDoorBroken, hud.drawer, onCloseDrawer]);

  // Safety auto-switch: if player's room door breaks, immediately switch to Combat Mode
  // so the player is never caught defenseless inside their breached room.
  useEffect(() => {
    const wasBroken = prevDoorBrokenRef.current;
    prevDoorBrokenRef.current = isOwnRoomDoorBroken;

    if (!wasBroken && isOwnRoomDoorBroken && isInsideOwnRoom) {
      setRoomBottomMode('combat');
      setQuickBuildOpen(false);
      setBmShopOpen(false);
      if (hud.drawer && !isBlackMarketDrawer(hud.drawer)) {
        onCloseDrawer();
      }
    }
  }, [isOwnRoomDoorBroken, isInsideOwnRoom, hud.drawer, onCloseDrawer]);

  // If the player taps a room slot / door / bed directly on the canvas while inside their room,
  // switch back into Room Mode automatically so the contextual drawer opens immediately.
  useEffect(() => {
    const prevDrawer = prevHudDrawerRef.current;
    prevHudDrawerRef.current = hud.drawer;

    if (
      hud.drawer &&
      !prevDrawer &&
      isInsideOwnRoom &&
      !isBlackMarketDrawer(hud.drawer) &&
      !isOwnRoomDoorBroken
    ) {
      setRoomBottomMode('room');
      setQuickBuildOpen(false);
    }
  }, [hud.drawer, isInsideOwnRoom, isOwnRoomDoorBroken]);

  // Auto-close quick-build slot picker after placing a building or when no empty slots remain.
  useEffect(() => {
    const prevBuilt = prevBuiltSlotCountRef.current;
    prevBuiltSlotCountRef.current = roomMeta.builtSlotCount;

    if (quickBuildOpen && (roomMeta.emptySlotIdx === null || roomMeta.builtSlotCount > prevBuilt)) {
      setQuickBuildOpen(false);
    }
  }, [quickBuildOpen, roomMeta.emptySlotIdx, roomMeta.builtSlotCount]);

  // Close local overlays when leaving active match or survivor dies
  useEffect(() => {
    if (hud.mode !== 'PLAYING' || (surv && !surv.alive)) {
      setBmShopOpen(false);
      setQuickBuildOpen(false);
      setContractTooltipOpen(false);
    }
  }, [hud.mode, surv]);

  const telegraphId = hud.nightEventTelegraph?.id ?? null;
  useEffect(() => {
    if (telegraphId && telegraphId !== prevTelegraphIdRef.current) {
      playTelegraphCue(muted);
    }
    prevTelegraphIdRef.current = telegraphId;
  }, [telegraphId, muted]);

  const sirenCount = hud.activeSirens.length;
  useEffect(() => {
    if (sirenCount > prevSirenCountRef.current) {
      playSirenCue(muted);
    }
    prevSirenCountRef.current = sirenCount;
  }, [sirenCount, muted]);

  const handleDodge = useCallback(() => {
    onDispatch({ type: 'dodge' });
  }, [onDispatch]);

  const handleToggleFireMode = useCallback(
    (nextAutoFire: boolean) => {
      onDispatch({ type: 'setFireMode', autoFire: nextAutoFire });
    },
    [onDispatch],
  );

  const handleFireShotgun = useCallback(() => {
    onDispatch({ type: 'fireShotgun' });
  }, [onDispatch]);

  const handleSetManualFireHeld = useCallback(
    (held: boolean) => {
      onDispatch({ type: 'setManualFireHeld', held });
    },
    [onDispatch],
  );

  const handleSwapWeapon = useCallback(() => {
    onDispatch({ type: 'swapWeapon' });
  }, [onDispatch]);

  const handleUsePocketSlot = useCallback(
    (slot: 0 | 1) => {
      onDispatch({ type: 'usePocketItem', slot });
    },
    [onDispatch],
  );

  const handleToggleBmShop = useCallback(() => {
    setQuickBuildOpen(false);
    setBmShopOpen((prev) => !prev);
  }, []);

  const handleOpenQuickBuild = useCallback(() => {
    setBmShopOpen(false);
    setQuickBuildOpen(true);
  }, []);

  const handleCloseEffectiveDrawer = useCallback(() => {
    setBmShopOpen(false);
    setQuickBuildOpen(false);
    onCloseDrawer();
  }, [onCloseDrawer]);

  const handleToggleRoomCombatMode = useCallback(() => {
    setRoomBottomMode((prev) => {
      const next = prev === 'room' ? 'combat' : 'room';
      if (next === 'combat') {
        setQuickBuildOpen(false);
        setBmShopOpen(false);
        if (hud.drawer && !isBlackMarketDrawer(hud.drawer)) {
          onCloseDrawer();
        }
      } else {
        setBmShopOpen(false);
      }
      return next;
    });
  }, [hud.drawer, onCloseDrawer]);

  const bmAccountUnlocked = weaponMeta?.bmAccountUnlocked ?? true;
  const bmUnlockCost = surv?.bmUnlockCost ?? BM_UNLOCK_BASE_COST;
  const bmUnlocked = Boolean(surv?.bmUnlocked);

  // Room Mode B bottom-dock visibility:
  // - Inside own room & sleeping -> Room Mode active (with WAKE UP).
  // - Inside own room & awake -> Room Mode by default, 1-tap switchable to Combat Mode (auto Combat on door break).
  // - Outside own room -> Combat Mode only (hide room drawers completely).
  const isRoomModeActive = Boolean(
    surv && surv.alive && isInsideOwnRoom && (isInBed || roomBottomMode === 'room'),
  );
  const showCombatControls = Boolean(surv && surv.alive && !isRoomModeActive);

  // Contextual Drawer resolution:
  // - In Room Mode: show tapped room target (`hud.drawer`), BM shop (`bmShopOpen`), or quick-build picker (`quickBuildOpen`).
  //   When none of those are open, `BottomContextDrawer` renders the compact `roomQuickPanel` by default!
  // - Outside Own Room / Combat Mode: hide all room drawers completely; only show BM shop if user explicitly tapped SHOP.
  const effectiveDrawer: DrawerViewModel | null = useMemo(() => {
    if (!surv || !surv.alive) return null;
    if (isRoomModeActive) {
      if (bmShopOpen) {
        if (hud.drawer && isBlackMarketDrawer(hud.drawer)) return hud.drawer;
        return buildQuickBlackMarketDrawer(surv, bmAccountUnlocked, hud);
      }
      if (hud.drawer) return hud.drawer;
      if (quickBuildOpen && roomMeta.emptySlotIdx !== null) {
        return buildQuickBuildSlotDrawer(surv, roomMeta.emptySlotIdx);
      }
      return null;
    }
    if (bmShopOpen) {
      if (hud.drawer && isBlackMarketDrawer(hud.drawer)) return hud.drawer;
      return buildQuickBlackMarketDrawer(surv, bmAccountUnlocked, hud);
    }
    return null;
  }, [
    surv,
    isRoomModeActive,
    bmShopOpen,
    hud,
    bmAccountUnlocked,
    quickBuildOpen,
    roomMeta.emptySlotIdx,
  ]);

  const drawerSlotIdx =
    effectiveDrawer?.items.reduce<number | null>((acc, item) => {
      if (acc !== null) return acc;
      const cmd = item.command;
      if (cmd && 'slotIdx' in cmd && typeof cmd.slotIdx === 'number') return cmd.slotIdx;
      return null;
    }, null) ?? null;

  const drawerKey = effectiveDrawer
    ? drawerSlotIdx !== null
      ? `slot:${drawerSlotIdx}:${effectiveDrawer.layout ?? 'std'}`
      : isBlackMarketDrawer(effectiveDrawer)
        ? `blackMarket:${effectiveDrawer.title}`
        : effectiveDrawer.items.some((item) => item.id.includes('bed'))
          ? 'bed'
          : effectiveDrawer.items.some((item) => item.id.includes('door'))
            ? 'door'
            : `${effectiveDrawer.title}::${effectiveDrawer.layout ?? 'std'}`
    : '';

  const isPrepFinalThree =
    hud.phase === 'PREP' && hud.phaseTimer > 0 && hud.phaseTimer <= 3;

  const phaseStyle =
    hud.phase === 'PREP'
      ? isPrepFinalThree
        ? 'border-rose-400 bg-rose-950/95 text-rose-100 animate-pulse scale-[1.04] shadow-[0_0_16px_rgba(244,63,94,0.68)] transition-transform'
        : 'border-sky-400/65 bg-sky-950/75 text-sky-200'
      : hud.phase === 'NIGHT'
        ? 'border-rose-500/80 bg-rose-950/75 text-rose-200'
        : 'border-amber-400/85 bg-[#3a2507]/95 text-amber-200';

  const phaseLabel =
    hud.phase === 'PREP' ? 'BOSS IN' : hud.phase === 'NIGHT' ? 'NIGHT' : 'DAY';

  const bossHpPct =
    hud.monsterMaxHp > 0 ? Math.max(0, Math.min(100, (hud.monsterHp / hud.monsterMaxHp) * 100)) : 0;

  const canUpgradeDoor = Boolean(
    surv &&
      surv.roomId !== null &&
      surv.doorCost !== null &&
      !surv.doorBroken &&
      surv.cash >= surv.doorCost &&
      surv.emeralds >= roomMeta.doorUpgradeEmeraldCost,
  );
  const showEmergencyRepair = Boolean(
    surv &&
      isInsideOwnRoom &&
      !surv.doorBroken &&
      (surv.doorHp < surv.doorMaxHp || surv.doorBraceWindow),
  );
  const canEmergencyRepair = Boolean(
    showEmergencyRepair &&
      surv &&
      (Boolean(surv.doorBraceWindow) || (surv.repairCd <= 0 && !surv.repairActive)),
  );
  const isAutoFire = surv?.autoFire ?? true;
  const hasManualWeapon = Boolean(
    surv && (surv.gunLv > 0 || (surv.inWoods && !isInsideOwnRoom) || Boolean(weaponMeta?.activeWeaponId)),
  );
  const canFireShotgun = Boolean(
    surv && surv.alive && !isAutoFire && hasManualWeapon && surv.shotgunCd <= 0,
  );
  const canUpgradeBed = Boolean(
    surv && surv.roomId !== null && surv.bedCost !== null && surv.cash >= surv.bedCost,
  );
  const canUpgradeGun = Boolean(surv && surv.gunCost !== null && surv.cash >= surv.gunCost);

  const showBanner = Boolean(banner && !(hud.phase === 'PREP' && banner.tone === 'prep'));

  // ONE single compact, prioritized notification slot directly below Row 2 (max 1 active pill, never stacked).
  const prioritizedAlert: PrioritizedAlert | null = useMemo(() => {
    if (hud.survivorStunT > 0) {
      return {
        key: 'stun',
        testId: 'survivor-stun-banner',
        text: `STUNNED · ${hud.survivorStunT.toFixed(1)}s`,
        className:
          'border-amber-400 bg-[#2a1705]/96 text-amber-100 shadow-[0_4px_14px_rgba(245,158,11,0.45)]',
        autoFadeMs: null,
      };
    }
    if (hud.activeSirens.length > 0) {
      return {
        key: 'mimic-siren',
        testId: 'mimic-siren-banner',
        text:
          hud.survivorSirenT > 0
            ? `MIMIC SIREN · EXPOSED ${Math.ceil(hud.survivorSirenT)}s`
            : `MIMIC SIREN · ${Math.ceil(hud.activeSirens[0].timer)}s`,
        className:
          'animate-pulse border-rose-400 bg-[#4c0519]/96 text-rose-100 shadow-[0_4px_14px_rgba(225,29,72,0.55)]',
        autoFadeMs: null,
      };
    }
    if (isPrepFinalThree) {
      const countdownText =
        hud.phaseTimer >= 3
          ? 'BOSS UNLEASHING IN 3...'
          : hud.phaseTimer === 2
            ? 'BOSS UNLEASHING IN 3... 2...'
            : 'BOSS UNLEASHING IN 3... 2... 1...';
      return {
        key: 'prep-boss-unleash',
        testId: 'prep-boss-unleash-banner',
        text: surv?.extractionPanic ? `${countdownText} RETURN!` : countdownText,
        className:
          'animate-pulse border-rose-400 bg-[#4c0519]/96 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.65)]',
        autoFadeMs: null,
      };
    }
    if (surv?.extractionPanic) {
      return {
        key: 'extraction-panic',
        testId: 'extraction-panic-banner',
        text: `DUSK IN ${surv.extractionSeconds}s — RETURN TO MANSION`,
        className:
          'animate-pulse border-amber-300 bg-[#52081a]/96 text-amber-100 shadow-[0_4px_14px_rgba(244,63,94,0.5)]',
        autoFadeMs: null,
      };
    }
    if (hud.nightEventTelegraph) {
      return {
        key: `telegraph:${hud.nightEventTelegraph.id}`,
        testId: 'telegraph-warning-banner',
        text: `${NIGHT_EVENT_TELEGRAPH_LABEL[hud.nightEventTelegraph.id]} · ${hud.nightEventTelegraph.timer.toFixed(1)}s`,
        className:
          'animate-pulse border-amber-300 bg-[#3d0816]/96 text-amber-100 shadow-[0_4px_14px_rgba(244,63,94,0.48)]',
        autoFadeMs: null,
      };
    }
    if (hud.blackoutT > 0) {
      return {
        key: 'blackout',
        testId: 'blackout-alert-banner',
        text: `BLACKOUT SHROUD · ${Math.ceil(hud.blackoutT)}s`,
        className:
          'animate-pulse border-purple-400 bg-[#1a092c]/96 text-purple-100 shadow-[0_4px_14px_rgba(168,85,247,0.45)]',
        autoFadeMs: null,
      };
    }
    if (showBanner && banner) {
      return {
        key: `banner:${banner.tone}:${banner.text}`,
        testId: 'banner-toast',
        text: banner.text,
        className:
          banner.tone === 'day'
            ? 'bg-[#2a1f06]/96 border-amber-400 text-amber-100 shadow-[0_4px_12px_rgba(0,0,0,0.6)]'
            : banner.tone === 'night'
              ? 'bg-[#2b0913]/96 border-rose-500 text-rose-100 shadow-[0_4px_12px_rgba(0,0,0,0.6)]'
              : 'bg-[#0c1424]/96 border-sky-400/75 text-sky-100 shadow-[0_4px_12px_rgba(0,0,0,0.6)]',
        autoFadeMs: 2800,
      };
    }
    if (eventFeed) {
      return {
        key: `feed:${eventFeed.tone}:${eventFeed.text}`,
        testId: 'live-event-feed',
        text: eventFeed.text,
        className:
          eventFeed.tone === 'danger'
            ? 'bg-[#240710]/95 border-rose-500/70 text-rose-100 shadow-[0_3px_10px_rgba(0,0,0,0.55)]'
            : eventFeed.tone === 'warn'
              ? 'bg-[#241606]/95 border-amber-400/65 text-amber-100 shadow-[0_3px_10px_rgba(0,0,0,0.55)]'
              : 'bg-[#0c1424]/95 border-sky-400/55 text-sky-100 shadow-[0_3px_10px_rgba(0,0,0,0.55)]',
        autoFadeMs: 2600,
      };
    }
    if (hud.nightEvent) {
      return {
        key: `nightEvent:${hud.nightEvent.id}:${hud.nightCount}`,
        testId: 'night-event-active-banner',
        text: `${NIGHT_EVENT_ACTIVE_LABEL[hud.nightEvent.id].title} · ${Math.max(1, Math.ceil(hud.nightEvent.timer))}s`,
        className: NIGHT_EVENT_ACTIVE_LABEL[hud.nightEvent.id].style,
        autoFadeMs: 4200,
      };
    }
    if (hud.supplyDrop?.active) {
      return {
        key: `supplyDrop:${Math.round(hud.supplyDrop.x)}:${Math.round(hud.supplyDrop.y)}`,
        testId: 'supply-drop-alert-banner',
        text: `CURSED DROP · ${Math.max(1, Math.ceil(hud.supplyDrop.timer))}s`,
        className:
          'border-amber-400/85 bg-[#2a1a06]/95 text-amber-100 shadow-[0_4px_12px_rgba(245,158,11,0.35)]',
        autoFadeMs: 4200,
      };
    }
    return null;
  }, [
    isPrepFinalThree,
    hud.phaseTimer,
    hud.survivorStunT,
    hud.activeSirens,
    hud.survivorSirenT,
    surv?.extractionPanic,
    surv?.extractionSeconds,
    hud.nightEventTelegraph,
    hud.blackoutT,
    showBanner,
    banner,
    eventFeed,
    hud.nightEvent,
    hud.nightCount,
    hud.supplyDrop,
  ]);

  const activeAlertKey = prioritizedAlert?.key ?? null;
  const activeAlertAutoFadeMs = prioritizedAlert?.autoFadeMs ?? null;

  useEffect(() => {
    if (!activeAlertKey) {
      setFadedAlertKey(null);
      return;
    }
    setFadedAlertKey((prev) => (prev && prev !== activeAlertKey ? null : prev));
    if (activeAlertAutoFadeMs === null) return;
    const timer = window.setTimeout(() => {
      setFadedAlertKey(activeAlertKey);
    }, activeAlertAutoFadeMs);
    return () => window.clearTimeout(timer);
  }, [activeAlertKey, activeAlertAutoFadeMs]);

  const visibleAlert =
    prioritizedAlert && fadedAlertKey !== prioritizedAlert.key ? prioritizedAlert : null;

  const roomQuickPanel: RoomQuickPanelData | null = useMemo(() => {
    if (!isRoomModeActive || !surv) return null;
    return {
      isInBed,
      doorLv: surv.doorLv,
      doorCost: surv.doorCost,
      doorUpgradeEmeraldCost: roomMeta.doorUpgradeEmeraldCost,
      doorHp: surv.doorHp,
      doorMaxHp: surv.doorMaxHp,
      doorBroken: surv.doorBroken,
      canUpgradeDoor,
      showEmergencyRepair,
      canEmergencyRepair,
      doorBraceWindow: Boolean(surv.doorBraceWindow),
      repairActive: surv.repairActive,
      repairCd: surv.repairCd,
      bedLv: surv.bedLv,
      bedCost: surv.bedCost,
      canUpgradeBed,
      gunLv: surv.gunLv,
      gunCost: surv.gunCost,
      canUpgradeGun,
      emptySlotIdx: roomMeta.emptySlotIdx,
      builtSlotCount: roomMeta.builtSlotCount,
      unlockedSlotCount: roomMeta.unlockedSlotCount,
      bmAccountUnlocked,
      bmUnlocked,
      bmUnlockCost,
      bmShopOpen,
      onOpenQuickBuild: handleOpenQuickBuild,
      onToggleBmShop: handleToggleBmShop,
    };
  }, [
    isRoomModeActive,
    surv,
    isInBed,
    roomMeta.doorUpgradeEmeraldCost,
    roomMeta.emptySlotIdx,
    roomMeta.builtSlotCount,
    roomMeta.unlockedSlotCount,
    canUpgradeDoor,
    showEmergencyRepair,
    canEmergencyRepair,
    canUpgradeBed,
    canUpgradeGun,
    bmAccountUnlocked,
    bmUnlocked,
    bmUnlockCost,
    bmShopOpen,
    handleOpenQuickBuild,
    handleToggleBmShop,
  ]);

  const shouldRenderBottomDrawer = Boolean(effectiveDrawer || roomQuickPanel);

  const activeWeaponId =
    weaponMeta?.activeWeaponId ?? (surv && surv.gunLv > 0 ? 'shotgun' : 'pistol');
  const secondaryWeaponId = weaponMeta
    ? weaponMeta.weaponSlots[weaponMeta.activeWeaponSlot === 0 ? 1 : 0]
    : null;
  const canSwapWeapon = Boolean(weaponMeta && weaponMeta.weaponSlots[1] !== null);
  const flamethrowerFuelState: 'ok' | 'low' | 'empty' = weaponMeta?.flamethrowerOutOfFuel
    ? 'empty'
    : weaponMeta?.flamethrowerLowFuel
      ? 'low'
      : 'ok';
  const pocketSlot0 = surv?.pocketItems?.[0] ?? null;
  const pocketSlot1 = surv?.pocketItems?.[1] ?? null;

  return (
    <div
      data-testid="game-hud"
      className={`absolute inset-0 z-15 pointer-events-none flex flex-col justify-between p-2 ${
        hud.defenderScreenShake && hud.playerRole === 'survivor'
          ? 'ring-2 ring-inset ring-rose-500/80'
          : ''
      }`}
    >
      {/* Sleek Crimson Edge-Pulse Overlay During Final 3s of Boss Release Countdown */}
      {isPrepFinalThree && (
        <div
          data-testid="prep-edge-pulse"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-3 ring-inset ring-rose-500/80 shadow-[inset_0_0_28px_rgba(244,63,94,0.45)] animate-pulse"
        />
      )}

      {/* PRO 2-ROW TOP HUD + SINGLE PRIORITIZED NOTIFICATION SLOT */}
      <div className="flex flex-col gap-1 min-w-0">
        {/* ROW 1 (Match & Boss Status): Phase/Timer | Boss LV + Red HP Bar | Alive 4/4 | Tiny Contract Icon | MAP/Audio/Pause */}
        <div
          data-testid="consolidated-top-bar"
          className="pointer-events-auto relative flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#080c15]/95 border border-white/14 shadow-[0_4px_16px_rgba(0,0,0,0.68)] min-w-0"
        >
          {/* Phase / Timer Pill */}
          <div
            data-testid="phase-countdown-pill"
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-black font-mono-num tabular-nums tracking-wide whitespace-nowrap shrink-0 ${phaseStyle}`}
          >
            <span>{phaseLabel}</span>
            <span>{hud.phaseTimer}s</span>
          </div>

          <span className="w-px h-3.5 bg-white/14 shrink-0" aria-hidden="true" />

          {/* Compact Boss LV + Red HP Bar */}
          <div className="flex-1 min-w-[64px] flex flex-col justify-center gap-0.5">
            <div className="flex items-center justify-between gap-1 leading-none">
              <span className="text-[8.5px] font-black tracking-wider text-rose-300 uppercase whitespace-nowrap">
                LV.{hud.monsterLv}
              </span>
              <span className="text-[8.5px] font-bold font-mono-num tabular-nums text-rose-100/90 whitespace-nowrap">
                {hud.monsterHp}/{hud.monsterMaxHp}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-950/90 border border-rose-500/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-red-400 transition-[width] duration-100"
                style={{ width: `${bossHpPct}%` }}
              />
            </div>
          </div>

          <span className="w-px h-3.5 bg-white/14 shrink-0" aria-hidden="true" />

          {/* Alive Survivors Count (4/4) */}
          <span
            title="Alive Survivors"
            className="inline-flex items-center gap-0.5 text-[10px] font-black font-mono-num tabular-nums text-slate-100 whitespace-nowrap shrink-0"
          >
            <svg
              viewBox="0 0 16 16"
              fill="currentColor"
              className="w-2.5 h-2.5 text-slate-400 shrink-0"
              aria-hidden="true"
            >
              <circle cx="8" cy="4.5" r="2.6" />
              <path d="M3.2 13.5c.4-2.6 2.2-4 4.8-4s4.4 1.4 4.8 4H3.2z" />
            </svg>
            <span>
              {hud.aliveSurvivors}/{hud.totalSurvivors}
            </span>
          </span>

          {/* Tiny Contract Icon Pill (tap for tooltip) */}
          {activeContract && activeContractRarity && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="top-contract-pill"
              aria-label={`Active Cursed Contract: ${activeContract.name}. Tap for details`}
              aria-expanded={contractTooltipOpen}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setContractTooltipOpen((prev) => !prev);
                e.currentTarget.blur();
              }}
              style={{
                borderColor: `${activeContractRarity.accentColor}aa`,
                color: activeContractRarity.accentColor,
              }}
              className="w-6 h-6 rounded-full border bg-[#111726]/95 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
              title={`${activeContract.name} — tap for details`}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3 shrink-0"
                aria-hidden="true"
              >
                <path d="M4 2.5h8v11H4z" />
                <path d="M6 6h4M6 9h3" />
              </svg>
            </button>
          )}

          {/* Compact Utility Icons: MAP / Audio / Pause */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="debug-map-toggle"
              aria-label={showDebugMap ? 'Hide Debug Minimap' : 'Show Debug Minimap'}
              aria-pressed={showDebugMap}
              title="Toggle Debug Minimap"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                setShowDebugMap((prev) => !prev);
                e.currentTarget.blur();
              }}
              className={`h-6 px-1.5 rounded-md border text-[8.5px] font-black font-mono tracking-wider flex items-center justify-center cursor-pointer active:scale-95 transition-colors ${
                showDebugMap
                  ? 'bg-amber-500/22 border-amber-400/75 text-amber-200'
                  : 'bg-white/6 hover:bg-white/12 border-white/12 text-slate-300 hover:text-white'
              }`}
            >
              MAP
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              title={muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
              onClick={(e) => {
                onToggleMute();
                e.currentTarget.blur();
              }}
              className="w-6 h-6 rounded-md bg-white/6 hover:bg-white/12 border border-white/12 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              {muted ? <SoundOffIcon className="w-3 h-3" /> : <SoundOnIcon className="w-3 h-3" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game"
              title="Pause (P / Esc)"
              onClick={(e) => {
                onTogglePause();
                e.currentTarget.blur();
              }}
              className="w-6 h-6 rounded-md bg-white/6 hover:bg-white/12 border border-white/12 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <PauseIcon className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        {/* ROW 2 (Player Vitals & Economy — Bold & Scannable): Thick Player HP Bar left | Bold Cash + Emeralds Pill Badges right */}
        {hud.playerRole === 'survivor' && surv && (
          <div
            data-testid="vitals-economy-bar"
            className="pointer-events-auto flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#080c15]/94 border border-white/14 shadow-[0_4px_14px_rgba(0,0,0,0.58)] min-w-0"
          >
            {playerHp !== undefined && playerMaxHp !== undefined ? (
              <ProPlayerHpBar hp={playerHp} maxHp={playerMaxHp} />
            ) : (
              <span className="text-[10px] font-black tracking-wider text-slate-300">SURVIVOR</span>
            )}

            {/* Bold, High-Contrast Tabular-Nums Economy Pill Badges */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div
                data-testid="hud-cash"
                className="flex items-baseline gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/85 border border-emerald-400/50 shadow-[inset_0_1px_0_rgba(52,211,153,0.22)] whitespace-nowrap"
              >
                <span className="text-[13px] font-black font-mono-num tabular-nums text-emerald-300 leading-none">
                  ${surv.cash}
                </span>
                <span className="text-[10px] font-extrabold font-mono-num tabular-nums text-emerald-200/85 leading-none">
                  +{surv.incomeRate}/s
                </span>
              </div>

              <div
                data-testid="hud-emeralds"
                title="Cursed Emeralds"
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-950/85 border border-teal-400/55 shadow-[inset_0_1px_0_rgba(45,212,191,0.22)] whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="w-3 h-3 text-emerald-300 shrink-0"
                  aria-hidden="true"
                >
                  <polygon points="8,1 14,5.5 11.5,15 4.5,15 2,5.5" />
                </svg>
                <span className="text-[13px] font-black font-mono-num tabular-nums text-teal-100 leading-none">
                  {surv.emeralds}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Active Cursed Contract Tooltip Popover (appears on tap of Row 1 contract icon pill) */}
        {contractTooltipOpen && activeContract && activeContractRarity && (
          <div
            data-testid="top-contract-tooltip"
            role="dialog"
            aria-label={`Cursed Contract ${activeContract.name}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setContractTooltipOpen(false);
            }}
            style={{ borderColor: `${activeContractRarity.accentColor}88` }}
            className="pointer-events-auto self-end max-w-[260px] rounded-xl border bg-[#0b1120]/96 px-2.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.78)] flex flex-col gap-1 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                style={{ color: activeContractRarity.accentColor }}
                className="text-[10.5px] font-black tracking-wide uppercase truncate"
              >
                {activeContract.name}
              </span>
              <span className="text-[8.5px] font-bold text-slate-400 whitespace-nowrap">
                {activeContractRarity.label}
              </span>
            </div>
            <div className="text-[9.5px] font-semibold text-emerald-300 leading-tight">
              + {activeContract.boonText}
            </div>
            <div className="text-[9.5px] font-semibold text-rose-300 leading-tight">
              − {activeContract.curseText}
            </div>
          </div>
        )}

        {/* SINGLE COMPACT PRIORITIZED NOTIFICATION SLOT (MAX 1 ALERT PILL AT A TIME, NEVER STACKED) */}
        {(visibleAlert || showDebugMap) && (
          <div className="flex items-start justify-between gap-2 pt-0.5 min-w-0">
            <div
              data-testid="single-alert-slot"
              className="flex-1 min-w-0 flex items-center"
            >
              {visibleAlert && (
                <div
                  key={visibleAlert.key}
                  data-testid={visibleAlert.testId}
                  className={`inline-flex items-center max-w-full rounded-full border px-2.5 py-1 text-[10px] font-black tracking-wide leading-none transition-opacity duration-200 ${visibleAlert.className}`}
                >
                  <span className="truncate">{visibleAlert.text}</span>
                </div>
              )}
            </div>

            {showDebugMap && (
              <div className="shrink-0">
                <Minimap onAttachCanvas={onAttachMinimap} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM DOCK: ROOM MODE B (ALWAYS-AVAILABLE ROOM DRAWER INSIDE OWN ROOM + 1-TAP COMBAT TOGGLE) */}
      <div className="pointer-events-none flex flex-col gap-1.5 min-w-0">
        {/* FLOATING TOP ACTION BAR RIGHT ABOVE BOTTOM DOCK */}
        {hud.mode === 'PLAYING' && surv && surv.alive && isInsideOwnRoom && (
          <div className="pointer-events-none flex items-center justify-between gap-2 w-full min-w-0">
            {isInBed ? (
              <>
                {/* Quick Black Market shortcut while sleeping in bed (Lv.5+) */}
                {bmAccountUnlocked ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="bed-bm-shortcut-btn"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleBmShop();
                      e.currentTarget.blur();
                    }}
                    className={`pointer-events-auto touch-none select-none min-h-[clamp(38px,calc(42px_*_var(--hud-btn-scale,1)),50px)] px-3 py-1.5 rounded-xl border text-[10px] font-black font-mono-num tracking-wide flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform shadow-[0_6px_16px_rgba(0,0,0,0.65)] whitespace-nowrap ${
                      bmShopOpen
                        ? 'bg-emerald-950/95 border-emerald-300 text-emerald-100'
                        : bmUnlocked
                          ? 'bg-[#071c17]/95 border-emerald-500/70 text-emerald-200'
                          : 'bg-[#09121e]/94 border-amber-400/60 text-amber-200'
                    }`}
                  >
                    <span>{bmUnlocked ? 'BLACK MARKET' : `BM · $${bmUnlockCost}`}</span>
                  </button>
                ) : (
                  <span />
                )}

                {/* Clear Zero-Penalty WAKE UP Button while sleeping */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="wake-up-btn"
                  aria-label="Wake Up and Leave Bed"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    wakeUpHandledPointerRef.current = true;
                    onDispatch({ type: 'wakeUp' });
                  }}
                  onPointerUp={(e) => e.stopPropagation()}
                  onPointerCancel={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!wakeUpHandledPointerRef.current) {
                      onDispatch({ type: 'wakeUp' });
                    }
                    wakeUpHandledPointerRef.current = false;
                    e.currentTarget.blur();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-auto touch-none select-none min-h-[clamp(42px,calc(46px_*_var(--hud-btn-scale,1)),54px)] px-4 py-2 rounded-2xl border-2 border-amber-200 bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_8px_22px_rgba(245,158,11,0.48)] flex items-center gap-2 cursor-pointer active:scale-95 transition-transform shrink-0"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M12 19V5" />
                    <path d="M5 12l7-7 7 7" />
                  </svg>
                  <span className="text-[11.5px] font-black tracking-[0.08em] uppercase whitespace-nowrap">
                    WAKE UP
                  </span>
                </button>
              </>
            ) : (
              <>
                {/* Urgent Brace Door Parry button when awake inside own room in Combat Mode */}
                {showCombatControls && surv.doorBraceWindow && !isOwnRoomDoorBroken ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="repair-door-btn"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDispatch({ type: 'emergencyRepair' });
                      e.currentTarget.blur();
                    }}
                    className="pointer-events-auto touch-none select-none px-3 py-1.5 min-h-[clamp(36px,calc(38px_*_var(--hud-btn-scale,1)),46px)] rounded-full border-2 border-amber-300 bg-sky-950/95 text-amber-100 text-[10px] font-black tracking-wider uppercase animate-pulse shadow-[0_0_18px_rgba(56,189,248,0.7)] cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    BRACE · PARRY!
                  </button>
                ) : (
                  <span />
                )}

                {/* 1-Tap Floating Combat / Room Toggle Pill (Awake Inside Own Room) */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="room-combat-toggle-btn"
                  aria-label={
                    isRoomModeActive
                      ? 'Switch to Combat Controls'
                      : 'Switch to Room Build & Repair Drawer'
                  }
                  aria-pressed={!isRoomModeActive}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    toggleModeHandledPointerRef.current = true;
                    handleToggleRoomCombatMode();
                  }}
                  onPointerUp={(e) => e.stopPropagation()}
                  onPointerCancel={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!toggleModeHandledPointerRef.current) {
                      handleToggleRoomCombatMode();
                    }
                    toggleModeHandledPointerRef.current = false;
                    e.currentTarget.blur();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`pointer-events-auto touch-none select-none inline-flex items-center gap-1.5 min-h-[clamp(36px,calc(38px_*_var(--hud-btn-scale,1)),46px)] px-3.5 py-1.5 rounded-full border-2 text-[10.5px] font-black tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform shadow-[0_6px_18px_rgba(0,0,0,0.72)] ${
                    isRoomModeActive
                      ? 'bg-[#2a0a14]/96 border-rose-400/85 hover:border-rose-300 text-rose-100'
                      : 'bg-[#091c2b]/96 border-sky-400/85 hover:border-sky-300 text-sky-100'
                  }`}
                >
                  <span>{isRoomModeActive ? '⚔️ COMBAT' : '🛠️ ROOM'}</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* CONTEXTUAL DRAWER / ALWAYS-AVAILABLE ROOM MODE DRAWER */}
        {shouldRenderBottomDrawer && (
          <BottomContextDrawer
            drawer={effectiveDrawer}
            drawerKey={drawerKey}
            roomQuickPanel={roomQuickPanel}
            canBuildBlackMarketLv1={Boolean(surv && surv.cash >= bmUnlockCost)}
            survDoorMaxed={Boolean(surv && surv.doorCost === null)}
            survBedMaxed={Boolean(surv && surv.bedCost === null)}
            bmLevel={blackMarketState.level}
            bmEmeraldsExchanged={blackMarketState.emeraldsExchanged}
            bmPayCurrency={bmPayCurrency}
            onChangeBmPayCurrency={setBmPayCurrency}
            onBlackMarketUpgrade={onBlackMarketUpgrade}
            onBlackMarketExchangeEmerald={onBlackMarketExchangeEmerald}
            onBlackMarketBuyItem={onBlackMarketBuyItem}
            onDispatch={onDispatch}
            onCloseDrawer={handleCloseEffectiveDrawer}
            onPreviewBuildKind={onPreviewBuildKind}
          />
        )}

        {/* COMBAT CONTROLS (Outside Own Room, OR Inside Own Room when toggled to Combat / Door Broken) */}
        {showCombatControls && surv && (
          <div data-testid="combat-mode-dock" className="pointer-events-none flex flex-col gap-1.5">
            <CombatControlsCluster
              isAutoFire={isAutoFire}
              hasManualWeapon={hasManualWeapon}
              canFireShotgun={canFireShotgun}
              dodgeCd={surv.dodgeCd ?? 0}
              dodgeMaxCd={surv.dodgeMaxCd || 1.8}
              incomingThreat={surv.incomingThreat}
              perfectBuffT={surv.perfectBuffT}
              shotgunCd={surv.shotgunCd ?? 0}
              monsterNearDoor={surv.monsterNearDoor}
              zombieInRange={surv.zombieInRange}
              activeWeaponId={activeWeaponId}
              secondaryWeaponId={secondaryWeaponId}
              canSwapWeapon={canSwapWeapon}
              rouletteAmmoLeft={weaponMeta?.rouletteAmmoLeft ?? 6}
              rouletteCylinderSize={weaponMeta?.rouletteCylinderSize ?? 6}
              flamethrowerFuelState={flamethrowerFuelState}
              whipLatched={Boolean(weaponMeta?.whipLatched)}
              pocketSlot0={pocketSlot0}
              pocketSlot1={pocketSlot1}
              bmAccountUnlocked={bmAccountUnlocked}
              bmUnlocked={bmUnlocked}
              bmUnlockCost={bmUnlockCost}
              bmShopOpen={bmShopOpen}
              canAffordBmUnlock={surv.cash >= bmUnlockCost}
              syringeBuffActive={(surv.syringeBuffT ?? 0) > 0}
              allSeeingActive={(surv.allSeeingPulseT ?? 0) > 0}
              onDodge={handleDodge}
              onToggleFireMode={handleToggleFireMode}
              onFireShotgun={handleFireShotgun}
              onSetManualFireHeld={handleSetManualFireHeld}
              onSwapWeapon={handleSwapWeapon}
              onUsePocketSlot={handleUsePocketSlot}
              onToggleBmShop={handleToggleBmShop}
            />
          </div>
        )}
      </div>
    </div>
  );
}
