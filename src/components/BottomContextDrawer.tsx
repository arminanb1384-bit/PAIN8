import React, { useEffect, useRef, useState } from 'react';
import {
  BM_POCKET_ITEMS,
  IN_MATCH_BM_LEVELS,
  getBmItemById,
  type BlackMarketCurrency,
  type InMatchBlackMarketItemId,
} from '../game/blackMarket';
import { Config } from '../game/config';
import { queueTurretEvolutionForSlot } from '../game/roomDefenseSystem';
import type {
  BlackMarketDrawerData,
  BuildingKind,
  DrawerActionItem,
  DrawerViewModel,
  GameCommand,
} from '../game/types';
import {
  BedIcon,
  BoltIcon,
  CrosshairIcon,
  DoorIcon,
  DroneIcon,
  FrostIcon,
  PrinterIcon,
  TurretIcon,
  WrenchIcon,
} from './Icons';

export interface RoomQuickPanelData {
  isInBed: boolean;
  doorLv: number;
  doorCost: number | null;
  doorUpgradeEmeraldCost: number;
  doorHp: number;
  doorMaxHp: number;
  doorBroken: boolean;
  canUpgradeDoor: boolean;
  showEmergencyRepair: boolean;
  canEmergencyRepair: boolean;
  doorBraceWindow: boolean;
  repairActive: boolean;
  repairCd: number;
  bedLv: number;
  bedCost: number | null;
  canUpgradeBed: boolean;
  gunLv: number;
  gunCost: number | null;
  canUpgradeGun: boolean;
  emptySlotIdx: number | null;
  builtSlotCount: number;
  unlockedSlotCount: number;
  bmAccountUnlocked: boolean;
  bmUnlocked: boolean;
  bmUnlockCost: number;
  bmShopOpen: boolean;
  onOpenQuickBuild: () => void;
  onToggleBmShop: () => void;
}

export interface BottomContextDrawerProps {
  drawer: DrawerViewModel | null;
  drawerKey: string;
  roomQuickPanel?: RoomQuickPanelData | null;
  canBuildBlackMarketLv1: boolean;
  survDoorMaxed: boolean;
  survBedMaxed: boolean;
  bmLevel: number;
  bmEmeraldsExchanged: number;
  bmPayCurrency: BlackMarketCurrency;
  onChangeBmPayCurrency: (currency: BlackMarketCurrency) => void;
  onBlackMarketUpgrade: () => void;
  onBlackMarketExchangeEmerald: () => void;
  onBlackMarketBuyItem: (itemId: InMatchBlackMarketItemId, currency: BlackMarketCurrency) => void;
  onDispatch: (cmd: GameCommand) => void;
  onCloseDrawer: () => void;
  onPreviewBuildKind: (kind: BuildingKind | null) => void;
}

function renderStructureIcon(icon?: DrawerActionItem['icon']) {
  const iconCls =
    'w-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] shrink-0';
  switch (icon) {
    case 'printer':
      return <PrinterIcon className={`${iconCls} text-emerald-400`} />;
    case 'turret':
      return <TurretIcon className={`${iconCls} text-sky-400`} />;
    case 'frost':
      return <FrostIcon className={`${iconCls} text-cyan-300`} />;
    case 'drone':
      return <DroneIcon className={`${iconCls} text-teal-300`} />;
    case 'overclock':
      return <BoltIcon className={`${iconCls} text-amber-300`} />;
    default:
      return null;
  }
}

function areGameCommandsEqual(a: GameCommand | null, b: GameCommand | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.type !== b.type) return false;
  const aRec = a as unknown as Record<string, unknown>;
  const bRec = b as unknown as Record<string, unknown>;
  const aKeys = Object.keys(aRec);
  const bKeys = Object.keys(bRec);
  if (aKeys.length !== bKeys.length) return false;
  for (let i = 0; i < aKeys.length; i++) {
    const k = aKeys[i];
    if (aRec[k] !== bRec[k]) return false;
  }
  return true;
}

function areDrawerItemsEqual(
  a: readonly DrawerActionItem[],
  b: readonly DrawerActionItem[],
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.title !== y.title ||
      x.subtitle !== y.subtitle ||
      x.costLabel !== y.costLabel ||
      x.enabled !== y.enabled ||
      x.icon !== y.icon ||
      x.tone !== y.tone ||
      x.previewKind !== y.previewKind ||
      x.allowInsufficientTap !== y.allowInsufficientTap ||
      !areGameCommandsEqual(x.command, y.command)
    ) {
      return false;
    }
  }
  return true;
}

function areBlackMarketDataEqual(
  a: BlackMarketDrawerData | undefined,
  b: BlackMarketDrawerData | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.emeralds !== b.emeralds ||
    a.cash !== b.cash ||
    a.sellCash !== b.sellCash ||
    a.baitCost !== b.baitCost ||
    a.baitCd !== b.baitCd ||
    a.baitActiveRoomId !== b.baitActiveRoomId ||
    a.baitActiveTimer !== b.baitActiveTimer ||
    a.sabotageUnlocked !== b.sabotageUnlocked ||
    a.powerCutCost !== b.powerCutCost ||
    a.powerCutCd !== b.powerCutCd ||
    a.powerCutDur !== b.powerCutDur ||
    a.mimicCrateCost !== b.mimicCrateCost ||
    a.mimicCrateCd !== b.mimicCrateCd ||
    a.mimicCrateActive !== b.mimicCrateActive ||
    a.unlockCost !== b.unlockCost ||
    (a.pocketItems?.[0] ?? null) !== (b.pocketItems?.[0] ?? null) ||
    (a.pocketItems?.[1] ?? null) !== (b.pocketItems?.[1] ?? null) ||
    a.rivals.length !== b.rivals.length ||
    a.tools.length !== b.tools.length ||
    a.structures.length !== b.structures.length
  ) {
    return false;
  }
  for (let i = 0; i < a.rivals.length; i++) {
    const x = a.rivals[i];
    const y = b.rivals[i];
    if (
      x.roomId !== y.roomId ||
      x.ownerName !== y.ownerName ||
      x.doorLv !== y.doorLv ||
      x.doorBroken !== y.doorBroken ||
      x.isBaited !== y.isBaited ||
      x.powerCutT !== y.powerCutT
    ) {
      return false;
    }
  }
  for (let i = 0; i < a.tools.length; i++) {
    const x = a.tools[i];
    const y = b.tools[i];
    if (
      x.id !== y.id ||
      x.name !== y.name ||
      x.unlocked !== y.unlocked ||
      x.costLabel !== y.costLabel ||
      x.cd !== y.cd ||
      x.active !== y.active
    ) {
      return false;
    }
  }
  for (let i = 0; i < a.structures.length; i++) {
    const x = a.structures[i];
    const y = b.structures[i];
    if (
      x.slotIdx !== y.slotIdx ||
      x.kind !== y.kind ||
      x.name !== y.name ||
      x.lv !== y.lv ||
      x.mutation !== y.mutation
    ) {
      return false;
    }
  }
  return true;
}

function areRoomQuickPanelsEqual(
  a: RoomQuickPanelData | null | undefined,
  b: RoomQuickPanelData | null | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.isInBed === b.isInBed &&
    a.doorLv === b.doorLv &&
    a.doorCost === b.doorCost &&
    a.doorUpgradeEmeraldCost === b.doorUpgradeEmeraldCost &&
    a.doorHp === b.doorHp &&
    a.doorMaxHp === b.doorMaxHp &&
    a.doorBroken === b.doorBroken &&
    a.canUpgradeDoor === b.canUpgradeDoor &&
    a.showEmergencyRepair === b.showEmergencyRepair &&
    a.canEmergencyRepair === b.canEmergencyRepair &&
    a.doorBraceWindow === b.doorBraceWindow &&
    a.repairActive === b.repairActive &&
    a.repairCd === b.repairCd &&
    a.bedLv === b.bedLv &&
    a.bedCost === b.bedCost &&
    a.canUpgradeBed === b.canUpgradeBed &&
    a.gunLv === b.gunLv &&
    a.gunCost === b.gunCost &&
    a.canUpgradeGun === b.canUpgradeGun &&
    a.emptySlotIdx === b.emptySlotIdx &&
    a.builtSlotCount === b.builtSlotCount &&
    a.unlockedSlotCount === b.unlockedSlotCount &&
    a.bmAccountUnlocked === b.bmAccountUnlocked &&
    a.bmUnlocked === b.bmUnlocked &&
    a.bmUnlockCost === b.bmUnlockCost &&
    a.bmShopOpen === b.bmShopOpen &&
    a.onOpenQuickBuild === b.onOpenQuickBuild &&
    a.onToggleBmShop === b.onToggleBmShop
  );
}

function areBottomDrawerPropsEqual(
  prev: BottomContextDrawerProps,
  next: BottomContextDrawerProps,
): boolean {
  if (
    prev.drawerKey !== next.drawerKey ||
    prev.canBuildBlackMarketLv1 !== next.canBuildBlackMarketLv1 ||
    prev.survDoorMaxed !== next.survDoorMaxed ||
    prev.survBedMaxed !== next.survBedMaxed ||
    prev.bmLevel !== next.bmLevel ||
    prev.bmEmeraldsExchanged !== next.bmEmeraldsExchanged ||
    prev.bmPayCurrency !== next.bmPayCurrency ||
    prev.onChangeBmPayCurrency !== next.onChangeBmPayCurrency ||
    prev.onBlackMarketUpgrade !== next.onBlackMarketUpgrade ||
    prev.onBlackMarketExchangeEmerald !== next.onBlackMarketExchangeEmerald ||
    prev.onBlackMarketBuyItem !== next.onBlackMarketBuyItem ||
    prev.onDispatch !== next.onDispatch ||
    prev.onCloseDrawer !== next.onCloseDrawer ||
    prev.onPreviewBuildKind !== next.onPreviewBuildKind
  ) {
    return false;
  }

  if (!areRoomQuickPanelsEqual(prev.roomQuickPanel, next.roomQuickPanel)) return false;

  const a = prev.drawer;
  const b = next.drawer;
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.title !== b.title || a.badge !== b.badge || a.layout !== b.layout) {
    return false;
  }
  if (!areDrawerItemsEqual(a.items, b.items)) return false;
  if (!areBlackMarketDataEqual(a.blackMarket, b.blackMarket)) return false;
  return true;
}

function BottomContextDrawerInner({
  drawer,
  drawerKey,
  roomQuickPanel,
  canBuildBlackMarketLv1,
  onBlackMarketUpgrade,
  onDispatch,
  onCloseDrawer,
  onPreviewBuildKind,
}: BottomContextDrawerProps) {
  // 280ms mobile ghost-click guard: prevents delayed synthetic clicks after pointerup from
  // hitting freshly mounted drawer build/action buttons and auto-placing a Turret or Printer.
  const drawerOpenedAtRef = useRef<number>(0);
  const prevDrawerKeyRef = useRef<string | null>(null);
  const [sabotageTargetMode, setSabotageTargetMode] = useState<'bait' | 'powerCut' | null>(null);
  const [bmDrawerTab, setBmDrawerTab] = useState<'market' | 'sabotage'>('market');

  if (drawerKey !== prevDrawerKeyRef.current) {
    prevDrawerKeyRef.current = drawerKey;
    drawerOpenedAtRef.current = drawerKey ? performance.now() : 0;
  }

  useEffect(() => {
    setSabotageTargetMode(null);
    setBmDrawerTab('market');
  }, [drawerKey]);

  const isDrawerGuarded = () =>
    drawerOpenedAtRef.current > 0 &&
    performance.now() - drawerOpenedAtRef.current < Config.DRAWER_INPUT_GUARD_MS;

  if (!drawer && !roomQuickPanel) return null;

  // Compact default Room Mode B drawer shown whenever the player is inside their own room
  // (awake or sleeping) and has not selected a specific canvas slot/door/bed target yet.
  if (!drawer && roomQuickPanel) {
    const rq = roomQuickPanel;
    const doorCostText = rq.doorBroken
      ? 'BROKEN'
      : rq.doorCost !== null
        ? rq.doorUpgradeEmeraldCost > 0
          ? `$${rq.doorCost}+${rq.doorUpgradeEmeraldCost}E`
          : `$${rq.doorCost}`
        : 'MAX';

    return (
      <div
        data-testid="action-drawer"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto bg-[#0b1120]/96 border border-white/16 rounded-xl p-2 shadow-[0_-8px_24px_rgba(0,0,0,0.75)] flex flex-col gap-1.5 w-full min-w-0 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-1.5 px-0.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10.5px] font-black tracking-wide uppercase text-slate-100 whitespace-nowrap shrink-0">
              {rq.isInBed ? 'BEDROOM' : 'YOUR ROOM'}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[8.5px] font-black font-mono-num tabular-nums whitespace-nowrap shrink-0 border ${
                rq.doorBroken
                  ? 'bg-rose-950/90 border-rose-500/60 text-rose-200'
                  : rq.doorHp < rq.doorMaxHp
                    ? 'bg-amber-950/85 border-amber-400/55 text-amber-200'
                    : 'bg-slate-900/90 border-white/12 text-slate-300'
              }`}
            >
              {rq.doorBroken ? 'BREACHED' : `DOOR ${rq.doorHp}/${rq.doorMaxHp}`}
            </span>
            {rq.unlockedSlotCount > 0 && (
              <span className="text-[8.5px] font-bold font-mono-num tabular-nums text-slate-400 whitespace-nowrap truncate">
                {rq.builtSlotCount}/{rq.unlockedSlotCount} SLOTS
              </span>
            )}
          </div>

        <div className="flex items-center gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] shrink-0">
            {rq.emptySlotIdx !== null && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="room-quick-build-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  rq.onOpenQuickBuild();
                  e.currentTarget.blur();
                }}
                className="min-h-[clamp(24px,calc(26px_*_var(--hud-btn-scale,1)),34px)] px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),11px)] py-0.5 rounded-md border border-sky-400/65 bg-sky-950/85 hover:bg-sky-900/85 text-[clamp(8.5px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-black tracking-wide text-sky-100 whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
              >
                + BUILD
              </button>
            )}
            {!rq.isInBed && rq.bmAccountUnlocked && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="room-bm-shortcut-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  rq.onToggleBmShop();
                  e.currentTarget.blur();
                }}
                className={`min-h-[clamp(24px,calc(26px_*_var(--hud-btn-scale,1)),34px)] px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),11px)] py-0.5 rounded-md border text-[clamp(8.5px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-black font-mono-num tracking-wide whitespace-nowrap cursor-pointer active:scale-95 transition-transform ${
                  rq.bmUnlocked
                    ? 'bg-emerald-950/85 border-emerald-400/65 text-emerald-200'
                    : 'bg-amber-950/80 border-amber-400/55 text-amber-200'
                }`}
              >
                {rq.bmUnlocked ? 'BM' : `BM $${rq.bmUnlockCost}`}
              </button>
            )}
          </div>
        </div>

        <div
          data-testid="survivor-bar"
          className={`grid gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] w-full max-w-full min-w-0 ${
            rq.showEmergencyRepair ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={!rq.canUpgradeDoor}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDispatch({ type: 'buyOrUpgrade', target: 'door' });
              e.currentTarget.blur();
            }}
            className={`min-w-0 overflow-hidden flex flex-col items-center justify-center gap-0.5 py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] px-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),6px)] min-h-[clamp(40px,calc(48px_*_var(--hud-btn-scale,1)),62px)] rounded-xl border bg-[#0d1526]/95 text-white transition-transform ${
              rq.canUpgradeDoor
                ? 'border-white/18 cursor-pointer active:scale-95 hover:border-sky-400/60'
                : 'border-white/10 opacity-45 cursor-not-allowed'
            }`}
          >
            <DoorIcon className="w-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] text-sky-300 shrink-0" />
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-extrabold tracking-wide whitespace-nowrap truncate max-w-full">
              DOOR L{rq.doorLv}
            </span>
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-bold font-mono-num tabular-nums text-emerald-400 whitespace-nowrap truncate max-w-full">
              {doorCostText}
            </span>
          </button>

          {rq.showEmergencyRepair && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="repair-door-btn"
              disabled={!rq.canEmergencyRepair}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDispatch({ type: 'emergencyRepair' });
                e.currentTarget.blur();
              }}
              className={`min-w-0 overflow-hidden flex flex-col items-center justify-center gap-0.5 py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] px-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),6px)] min-h-[clamp(40px,calc(48px_*_var(--hud-btn-scale,1)),62px)] rounded-xl border transition-transform ${
                rq.doorBraceWindow
                  ? 'bg-sky-950/95 border-amber-300 ring-2 ring-sky-400/90 text-amber-100 shadow-[0_0_18px_rgba(56,189,248,0.75)] animate-pulse cursor-pointer active:scale-95'
                  : rq.repairActive
                    ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                    : rq.canEmergencyRepair
                      ? 'bg-[#08261a]/95 border-emerald-400 text-emerald-100 cursor-pointer active:scale-95'
                      : 'bg-[#0d1526]/92 border-white/12 text-slate-400 opacity-65 cursor-not-allowed'
              }`}
            >
              <WrenchIcon
                className={`w-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] shrink-0 ${
                  rq.doorBraceWindow ? 'text-amber-300' : 'text-emerald-400'
                }`}
              />
              <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-extrabold tracking-wide whitespace-nowrap truncate max-w-full">
                {rq.doorBraceWindow ? 'BRACE!' : 'REPAIR'}
              </span>
              <span
                className={`text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-bold font-mono-num tabular-nums whitespace-nowrap truncate max-w-full ${
                  rq.doorBraceWindow ? 'text-sky-300' : 'text-emerald-300'
                }`}
              >
                {rq.doorBraceWindow
                  ? 'PARRY'
                  : rq.repairActive
                    ? '+30%'
                    : rq.repairCd > 0
                      ? `${rq.repairCd}s`
                      : 'FREE'}
              </span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            disabled={!rq.canUpgradeBed}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDispatch({ type: 'buyOrUpgrade', target: 'bed' });
              e.currentTarget.blur();
            }}
            className={`min-w-0 overflow-hidden flex flex-col items-center justify-center gap-0.5 py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] px-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),6px)] min-h-[clamp(40px,calc(48px_*_var(--hud-btn-scale,1)),62px)] rounded-xl border bg-[#0d1526]/95 text-white transition-transform ${
              rq.canUpgradeBed
                ? 'border-white/18 cursor-pointer active:scale-95 hover:border-sky-400/60'
                : 'border-white/10 opacity-45 cursor-not-allowed'
            }`}
          >
            <BedIcon className="w-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] text-amber-300 shrink-0" />
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-extrabold tracking-wide whitespace-nowrap truncate max-w-full">
              BED L{rq.bedLv}
            </span>
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-bold font-mono-num tabular-nums text-emerald-400 whitespace-nowrap truncate max-w-full">
              {rq.bedCost !== null ? `$${rq.bedCost}` : 'MAX'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            disabled={!rq.canUpgradeGun}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDispatch({ type: 'buyOrUpgrade', target: 'gun' });
              e.currentTarget.blur();
            }}
            className={`min-w-0 overflow-hidden flex flex-col items-center justify-center gap-0.5 py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] px-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),6px)] min-h-[clamp(40px,calc(48px_*_var(--hud-btn-scale,1)),62px)] rounded-xl border bg-[#0d1526]/95 text-white transition-transform ${
              rq.canUpgradeGun
                ? 'border-white/18 cursor-pointer active:scale-95 hover:border-amber-400/60'
                : 'border-white/10 opacity-45 cursor-not-allowed'
            }`}
          >
            <CrosshairIcon className="w-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(14px,calc(16px_*_var(--hud-btn-scale,1)),20px)] text-amber-400 shrink-0" />
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-extrabold tracking-wide whitespace-nowrap truncate max-w-full">
              {rq.gunLv > 0 ? `WPN L${rq.gunLv}` : 'WEAPON'}
            </span>
            <span className="text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-bold font-mono-num tabular-nums text-emerald-400 whitespace-nowrap truncate max-w-full">
              {rq.gunCost !== null ? `$${rq.gunCost}` : 'MAX'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (!drawer) return null;

  return (
    <div
      data-testid="action-drawer"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-auto bg-[#0d1422]/97 border border-white/16 rounded-xl p-2 shadow-[0_-8px_24px_rgba(0,0,0,0.75)] flex flex-col gap-1.5 w-full max-w-full min-w-0 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11.5px] font-extrabold text-slate-100 truncate">
            {drawer.title}
          </span>
          {drawer.badge && (
            <span
              data-testid="drawer-synergy-badge"
              className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/55 text-[9px] font-black text-amber-200 whitespace-nowrap shrink-0"
            >
              {drawer.badge}
            </span>
          )}
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close Room Actions"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (isDrawerGuarded()) return;
            onCloseDrawer();
            e.currentTarget.blur();
          }}
          className="w-[clamp(24px,calc(26px_*_var(--hud-btn-scale,1)),34px)] h-[clamp(24px,calc(26px_*_var(--hud-btn-scale,1)),34px)] rounded-md bg-white/10 hover:bg-white/18 text-slate-200 text-xs font-bold flex items-center justify-center cursor-pointer shrink-0"
        >
          ✕
        </button>
      </div>

      {drawer.layout === 'build5' ? (
        <div data-testid="build-picker-5" className="flex flex-col gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)]">
          <div className="grid grid-cols-3 gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)]">
            {drawer.items.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                data-testid={`build-opt-${item.previewKind ?? item.id}`}
                disabled={!item.enabled || !item.command}
                onPointerEnter={() => onPreviewBuildKind(item.previewKind ?? null)}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPreviewBuildKind(item.previewKind ?? null);
                }}
                onPointerLeave={() => onPreviewBuildKind(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (isDrawerGuarded()) return;
                  onPreviewBuildKind(null);
                  if (item.command && item.enabled) onDispatch(item.command);
                  e.currentTarget.blur();
                }}
                className={`min-w-0 overflow-hidden flex flex-col justify-between gap-1 text-left px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] rounded-lg border transition-transform min-h-[clamp(50px,calc(60px_*_var(--hud-btn-scale,1)),76px)] ${
                  item.enabled && item.command
                    ? 'bg-slate-800/95 border-white/14 text-white cursor-pointer active:scale-95 hover:border-sky-400/60'
                    : 'bg-slate-900/72 border-white/8 text-slate-400 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  {renderStructureIcon(item.icon)}
                  <span className="text-[clamp(9px,calc(10.5px_*_var(--hud-btn-scale,1)),12.5px)] font-black font-mono-num text-emerald-400">
                    {item.costLabel}
                  </span>
                </div>
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="text-[clamp(9px,calc(10.5px_*_var(--hud-btn-scale,1)),12.5px)] font-extrabold text-slate-100 truncate">
                    {item.title}
                  </span>
                  <span className="text-[clamp(7.8px,calc(8.8px_*_var(--hud-btn-scale,1)),10.5px)] text-slate-400 truncate">
                    {item.subtitle}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)]">
            {drawer.items.slice(3, 5).map((item) => {
              const isOverclock = item.previewKind === 'overclock';
              return (
                <button
                  key={item.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`build-opt-${item.previewKind ?? item.id}`}
                  disabled={!item.enabled || !item.command}
                  onPointerEnter={() => onPreviewBuildKind(item.previewKind ?? null)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onPreviewBuildKind(item.previewKind ?? null);
                  }}
                  onPointerLeave={() => onPreviewBuildKind(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (isDrawerGuarded()) return;
                    onPreviewBuildKind(null);
                    if (item.command && item.enabled) onDispatch(item.command);
                    e.currentTarget.blur();
                  }}
                  className={`min-w-0 overflow-hidden flex items-center gap-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] text-left px-[clamp(8px,calc(10px_*_var(--hud-btn-scale,1)),12px)] py-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] rounded-lg border transition-transform min-h-[clamp(42px,calc(50px_*_var(--hud-btn-scale,1)),64px)] ${
                    item.enabled && item.command
                      ? isOverclock
                        ? 'bg-amber-950/45 border-amber-400/45 text-amber-50 cursor-pointer active:scale-95 hover:border-amber-300'
                        : 'bg-slate-800/95 border-white/14 text-white cursor-pointer active:scale-95 hover:border-cyan-400/60'
                      : 'bg-slate-900/72 border-white/8 text-slate-400 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="w-[clamp(24px,calc(28px_*_var(--hud-btn-scale,1)),34px)] h-[clamp(24px,calc(28px_*_var(--hud-btn-scale,1)),34px)] rounded-md bg-white/6 border border-white/10 flex items-center justify-center shrink-0">
                    {renderStructureIcon(item.icon)}
                  </div>
                  <div className="flex flex-col min-w-0 flex-1 leading-tight">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[clamp(9px,calc(10.5px_*_var(--hud-btn-scale,1)),12.5px)] font-extrabold truncate">
                        {item.title}
                      </span>
                      <span className="text-[clamp(9px,calc(10.5px_*_var(--hud-btn-scale,1)),12.5px)] font-black font-mono-num text-emerald-400 shrink-0">
                        {item.costLabel}
                      </span>
                    </div>
                    <span className="text-[clamp(7.8px,calc(8.8px_*_var(--hud-btn-scale,1)),10.5px)] text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : drawer.items.some((item) => item.id === 'unlock-black-market') ? (
        (() => {
          const unlockItem = drawer.items.find((item) => item.id === 'unlock-black-market')!;
          return (
            <div data-testid="unlock-black-market-panel" className="flex flex-col gap-2">
              <div className="px-2.5 py-2 rounded-lg bg-[#08151d] border border-emerald-500/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-white">
                    {unlockItem.title}
                  </div>
                  <div className="text-[9.5px] text-slate-300 leading-snug">
                    {unlockItem.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="drawer-action-unlock-black-market"
                  disabled={!unlockItem.enabled || !unlockItem.command}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (isDrawerGuarded() || !unlockItem.enabled || !unlockItem.command) return;
                    onDispatch(unlockItem.command);
                    e.currentTarget.blur();
                  }}
                  className={`shrink-0 min-h-[42px] px-3 py-1.5 rounded-lg text-[11px] font-extrabold font-mono-num whitespace-nowrap transition-transform active:scale-95 ${
                    unlockItem.enabled
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  UNLOCK · {unlockItem.costLabel}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[8.5px] text-slate-300">
                {BM_POCKET_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded border border-white/10 bg-[#090f1d] px-1.5 py-1 truncate"
                  >
                    <span className="font-bold text-slate-200">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()
      ) : drawer.items.some((item) => item.id === 'repair-black-market') ? (
        (() => {
          const lv1Def = IN_MATCH_BM_LEVELS[0];
          const canBuildLv1 = canBuildBlackMarketLv1;
          return (
            <div data-testid="build-black-market-lv1" className="flex flex-col gap-2">
              <div className="px-2.5 py-2 rounded-lg bg-[#08151d] border border-emerald-500/35 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-white">
                    Unlock Black Market
                  </div>
                  <div className="text-[9.5px] text-slate-300 leading-snug">
                    {lv1Def.unlockSummary}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="drawer-action-repair-black-market"
                  disabled={!canBuildLv1}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (isDrawerGuarded() || !canBuildLv1) return;
                    onBlackMarketUpgrade();
                    e.currentTarget.blur();
                  }}
                  className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-lg text-[11px] font-extrabold font-mono-num whitespace-nowrap transition-transform active:scale-95 ${
                    canBuildLv1
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  UNLOCK · ${lv1Def.upgradeCost}
                </button>
              </div>
            </div>
          );
        })()
      ) : drawer.layout === 'blackMarket' && drawer.blackMarket ? (
        (() => {
          const bm = drawer.blackMarket;
          const pocketSlots = bm.pocketItems ?? [null, null];
          const catalog = bm.pocketCatalog && bm.pocketCatalog.length > 0 ? bm.pocketCatalog : BM_POCKET_ITEMS;
          const hasFreePocket = pocketSlots[0] === null || pocketSlots[1] === null;
          const canSellEmerald = bm.emeralds >= 1;

          const canUseBait =
            bm.baitCd <= 0 && bm.cash >= bm.baitCost && bm.rivals.length > 0;
          const canUsePowerCut =
            bm.sabotageUnlocked &&
            bm.powerCutCd <= 0 &&
            bm.cash >= bm.powerCutCost &&
            bm.rivals.length > 0;
          const canUseMimic =
            bm.sabotageUnlocked &&
            bm.mimicCrateCd <= 0 &&
            !bm.mimicCrateActive &&
            bm.emeralds >= bm.mimicCrateCost;
          const baitIsActive = bm.baitActiveRoomId !== null && bm.baitActiveTimer > 0;
          const showTargetPicker =
            (sabotageTargetMode === 'bait' && bm.baitCd <= 0 && bm.rivals.length > 0) ||
            (sabotageTargetMode === 'powerCut' &&
              bm.sabotageUnlocked &&
              bm.powerCutCd <= 0 &&
              bm.rivals.length > 0);
          const hasSabotageSection = bm.rivals.length > 0 || bm.sabotageUnlocked;

          return (
            <div
              data-testid="black-market-panel"
              className="flex flex-col gap-1.5 max-h-[46vh] overflow-y-auto pr-0.5"
            >
              {/* Sub-Tab Switcher (only if Sabotage is relevant) */}
              {hasSabotageSection && (
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#080d18] border border-white/10">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="bm-tab-market"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setBmDrawerTab('market');
                      e.currentTarget.blur();
                    }}
                    className={`min-h-[30px] py-1 px-2 rounded-md text-[10px] font-extrabold tracking-wide whitespace-nowrap cursor-pointer ${
                      bmDrawerTab === 'market'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    CONTRABAND (6)
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="bm-tab-sabotage"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setBmDrawerTab('sabotage');
                      e.currentTarget.blur();
                    }}
                    className={`min-h-[30px] py-1 px-2 rounded-md text-[10px] font-extrabold tracking-wide whitespace-nowrap cursor-pointer ${
                      bmDrawerTab === 'sabotage'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    SABOTAGE
                  </button>
                </div>
              )}

              {bmDrawerTab === 'market' || !hasSabotageSection ? (
                <div className="flex flex-col gap-1.5">
                  {/* Active 2-Slot Pocket Strip */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {([0, 1] as const).map((slotIdx) => {
                      const heldId = pocketSlots[slotIdx];
                      const heldDef = heldId ? getBmItemById(heldId) : undefined;
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          tabIndex={-1}
                          data-testid={`drawer-pocket-slot-${slotIdx}`}
                          disabled={!heldId}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (isDrawerGuarded() || !heldId) return;
                            onDispatch({ type: 'usePocketItem', slot: slotIdx });
                            e.currentTarget.blur();
                          }}
                          style={heldDef ? { borderColor: `${heldDef.accent}77` } : undefined}
                          className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border text-left min-h-[36px] transition-transform ${
                            heldDef
                              ? 'bg-[#0a1424] text-white cursor-pointer active:scale-96'
                              : 'bg-[#080d17] border-dashed border-white/12 text-slate-500 cursor-default'
                          }`}
                        >
                          <span className="text-[9.5px] font-extrabold truncate">
                            P{slotIdx + 1}: {heldDef ? heldDef.name : 'Empty'}
                          </span>
                          {heldDef && (
                            <span
                              style={{ color: heldDef.accent }}
                              className="text-[8.5px] font-black whitespace-nowrap shrink-0"
                            >
                              USE
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* 6 Final Black Market Tactical Pocket Items (Compact 2-Column Grid) */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {catalog.map((item) => {
                      const canAfford = bm.cash >= item.cashCost && bm.emeralds >= item.emeraldCost;
                      const canBuy = canAfford && hasFreePocket;
                      const costText =
                        item.emeraldCost > 0
                          ? `$${item.cashCost} + ${item.emeraldCost}E`
                          : `$${item.cashCost}`;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`bm-buy-item-${item.id}`}
                          disabled={!canBuy}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (isDrawerGuarded() || !canBuy) return;
                            onDispatch({ type: 'buyBmItem', itemId: item.id });
                            e.currentTarget.blur();
                          }}
                          style={{
                            borderColor: canBuy ? `${item.accent}77` : 'rgba(255,255,255,0.09)',
                          }}
                          className={`flex flex-col justify-between gap-0.5 text-left px-2 py-1.5 rounded-lg border min-h-[54px] transition-transform ${
                            canBuy
                              ? 'bg-[#0b1526] text-white cursor-pointer active:scale-95 hover:bg-[#101e36]'
                              : 'bg-[#080d17]/80 text-slate-400 opacity-55 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span className="text-[10px] font-extrabold text-slate-100 truncate">
                              {item.name}
                            </span>
                            <span
                              style={{ color: canAfford ? item.accent : '#94a3b8' }}
                              className="text-[9.5px] font-black font-mono-num shrink-0 whitespace-nowrap"
                            >
                              {costText}
                            </span>
                          </div>
                          <span className="text-[8.5px] text-slate-400 leading-tight line-clamp-2">
                            {hasFreePocket ? item.desc : 'Pockets full (2/2)'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Sell 1 Emerald Row */}
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="drawer-action-sell-emerald"
                    disabled={!canSellEmerald}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      if (isDrawerGuarded() || !canSellEmerald) return;
                      onDispatch({ type: 'blackMarketTrade', action: 'sellEmerald' });
                      e.currentTarget.blur();
                    }}
                    className={`flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-lg border transition-transform min-h-[38px] ${
                      canSellEmerald
                        ? 'bg-[#07221b]/95 border-emerald-400/60 text-emerald-50 cursor-pointer active:scale-95 hover:border-emerald-300'
                        : 'bg-slate-900/70 border-white/10 text-slate-400 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-[10px] font-extrabold truncate">
                      Sell 1 Emerald → +${bm.sellCash} Cash
                    </span>
                    <span className="text-[10px] font-black font-mono-num text-emerald-300 shrink-0 whitespace-nowrap">
                      {canSellEmerald ? `+$${bm.sellCash}` : '0E'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {!bm.sabotageUnlocked ? (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="blood-bait-orb-btn"
                      disabled={!canUseBait && sabotageTargetMode !== 'bait'}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        if (isDrawerGuarded()) return;
                        if (!canUseBait && sabotageTargetMode !== 'bait') return;
                        setSabotageTargetMode((prev) => (prev === 'bait' ? null : 'bait'));
                        e.currentTarget.blur();
                      }}
                      className={`flex flex-col justify-between gap-0.5 text-left px-2.5 py-2 rounded-lg border transition-transform min-h-[54px] ${
                        sabotageTargetMode === 'bait'
                          ? 'bg-rose-900/85 border-rose-300 text-white cursor-pointer active:scale-95'
                          : canUseBait
                            ? 'bg-[#2c0814]/95 border-rose-500/70 text-rose-50 cursor-pointer active:scale-95 hover:border-rose-400'
                            : 'bg-slate-900/72 border-white/10 text-slate-400 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="text-[11px] font-black tracking-wide leading-tight truncate text-rose-100">
                          BLOOD BAIT ORB
                        </span>
                        <span className="text-[10.5px] font-black font-mono-num shrink-0 text-rose-300">
                          {bm.baitCd > 0 ? `${bm.baitCd}s` : `$${bm.baitCost}`}
                        </span>
                      </div>
                      <span className="text-[9px] text-rose-200/80 leading-tight truncate">
                        {bm.baitCd > 0
                          ? baitIsActive
                            ? `Active (${bm.baitActiveTimer}s) • Recharging`
                            : `Cooldown ${bm.baitCd}s`
                          : bm.rivals.length === 0
                            ? 'No rival rooms alive'
                            : sabotageTargetMode === 'bait'
                              ? 'Tap a rival room below'
                              : 'Lure Monster to rival room'}
                      </span>
                    </button>
                  ) : (
                    <div data-testid="sabotage-strip" className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="blood-bait-orb-btn"
                        disabled={!canUseBait && sabotageTargetMode !== 'bait'}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (isDrawerGuarded()) return;
                          if (!canUseBait && sabotageTargetMode !== 'bait') return;
                          setSabotageTargetMode((prev) => (prev === 'bait' ? null : 'bait'));
                          e.currentTarget.blur();
                        }}
                        className={`flex flex-col justify-between gap-0.5 text-left px-2 py-2 rounded-lg border transition-transform min-h-[56px] ${
                          sabotageTargetMode === 'bait'
                            ? 'bg-rose-900/85 border-rose-300 text-white cursor-pointer active:scale-95'
                            : canUseBait
                              ? 'bg-[#2c0814]/95 border-rose-500/70 text-rose-50 cursor-pointer active:scale-95 hover:border-rose-400'
                              : 'bg-slate-900/72 border-white/10 text-slate-400 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-[9.5px] font-black tracking-wide leading-tight truncate text-rose-100">
                          BLOOD BAIT
                        </span>
                        <span className="text-[10px] font-black font-mono-num text-rose-300">
                          {bm.baitCd > 0 ? `${bm.baitCd}s` : `$${bm.baitCost}`}
                        </span>
                        <span className="text-[8px] text-rose-200/75 truncate">
                          {baitIsActive ? `ON ${bm.baitActiveTimer}s` : 'Lure Boss'}
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="sabotage-power-cut-btn"
                        disabled={!canUsePowerCut && sabotageTargetMode !== 'powerCut'}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (isDrawerGuarded()) return;
                          if (!canUsePowerCut && sabotageTargetMode !== 'powerCut') return;
                          setSabotageTargetMode((prev) =>
                            prev === 'powerCut' ? null : 'powerCut',
                          );
                          e.currentTarget.blur();
                        }}
                        className={`flex flex-col justify-between gap-0.5 text-left px-2 py-2 rounded-lg border transition-transform min-h-[56px] ${
                          sabotageTargetMode === 'powerCut'
                            ? 'bg-cyan-900/85 border-cyan-300 text-white cursor-pointer active:scale-95'
                            : canUsePowerCut
                              ? 'bg-[#071f2e]/95 border-cyan-400/70 text-cyan-50 cursor-pointer active:scale-95 hover:border-cyan-300'
                              : 'bg-slate-900/72 border-white/10 text-slate-400 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-[9.5px] font-black tracking-wide leading-tight truncate text-cyan-100">
                          POWER CUT
                        </span>
                        <span className="text-[10px] font-black font-mono-num text-cyan-300">
                          {bm.powerCutCd > 0 ? `${bm.powerCutCd}s` : `$${bm.powerCutCost}`}
                        </span>
                        <span className="text-[8px] text-cyan-200/75 truncate">
                          {bm.powerCutDur}s Disable
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="sabotage-mimic-btn"
                        disabled={!canUseMimic}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (isDrawerGuarded()) return;
                          if (!canUseMimic) return;
                          setSabotageTargetMode(null);
                          onDispatch({ type: 'sabotageMimicCrate' });
                          e.currentTarget.blur();
                        }}
                        className={`flex flex-col justify-between gap-0.5 text-left px-2 py-2 rounded-lg border transition-transform min-h-[56px] ${
                          bm.mimicCrateActive
                            ? 'bg-amber-900/55 border-amber-400/75 text-amber-100 cursor-not-allowed'
                            : canUseMimic
                              ? 'bg-[#2a1905]/95 border-amber-400/75 text-amber-50 cursor-pointer active:scale-95 hover:border-amber-300'
                              : 'bg-slate-900/72 border-white/10 text-slate-400 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <span className="text-[9.5px] font-black tracking-wide leading-tight truncate text-amber-100">
                          MIMIC
                        </span>
                        <span className="text-[10px] font-black font-mono-num text-amber-300">
                          {bm.mimicCrateActive
                            ? 'ARMED'
                            : bm.mimicCrateCd > 0
                              ? `${bm.mimicCrateCd}s`
                              : `${bm.mimicCrateCost}E`}
                        </span>
                        <span className="text-[8px] text-amber-200/75 truncate">
                          2s Stun Trap
                        </span>
                      </button>
                    </div>
                  )}

                  {showTargetPicker && (
                    <div
                      data-testid={
                        sabotageTargetMode === 'powerCut'
                          ? 'power-cut-targets'
                          : 'blood-bait-targets'
                      }
                      className={`flex flex-col gap-1 pt-1 border-t ${
                        sabotageTargetMode === 'powerCut'
                          ? 'border-cyan-500/35'
                          : 'border-rose-500/30'
                      }`}
                    >
                      <div className="flex items-center justify-between px-0.5">
                        <span
                          className={`text-[9.5px] font-black tracking-wider uppercase ${
                            sabotageTargetMode === 'powerCut'
                              ? 'text-cyan-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {sabotageTargetMode === 'powerCut'
                            ? `Power Cut Target ($${bm.powerCutCost})`
                            : `Blood Bait Target ($${bm.baitCost})`}
                        </span>
                        <button
                          type="button"
                          tabIndex={-1}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setSabotageTargetMode(null);
                            e.currentTarget.blur();
                          }}
                          className="text-[9.5px] font-bold text-slate-300 hover:text-white px-1.5 py-0.5 rounded bg-white/8 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {bm.rivals.map((rival) => {
                          const isCutMode = sabotageTargetMode === 'powerCut';
                          const enabled = isCutMode ? canUsePowerCut : canUseBait;
                          return (
                            <button
                              key={rival.roomId}
                              type="button"
                              tabIndex={-1}
                              data-testid={
                                isCutMode
                                  ? `power-cut-target-${rival.roomId}`
                                  : `blood-bait-target-${rival.roomId}`
                              }
                              disabled={!enabled}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                if (isDrawerGuarded() || !enabled) return;
                                onDispatch(
                                  isCutMode
                                    ? { type: 'sabotagePowerCut', targetRoomId: rival.roomId }
                                    : { type: 'throwBloodBait', targetRoomId: rival.roomId },
                                );
                                setSabotageTargetMode(null);
                                e.currentTarget.blur();
                              }}
                              className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[42px] rounded-lg border text-left transition-transform ${
                                enabled
                                  ? isCutMode
                                    ? 'bg-[#092436]/95 border-cyan-500/60 text-cyan-50 hover:border-cyan-300 cursor-pointer active:scale-97'
                                    : 'bg-[#380b19]/95 border-rose-500/60 text-rose-50 hover:border-rose-300 cursor-pointer active:scale-97'
                                  : 'bg-slate-900/70 border-white/10 text-slate-400 opacity-50 cursor-not-allowed'
                              }`}
                            >
                              <span className="text-[11px] font-extrabold truncate">
                                Target {rival.ownerName}&apos;s Room
                              </span>
                              <span
                                className={`text-[9.5px] font-bold font-mono-num shrink-0 ${
                                  isCutMode ? 'text-cyan-200/90' : 'text-rose-200/90'
                                }`}
                              >
                                {isCutMode
                                  ? (rival.powerCutT ?? 0) > 0
                                    ? `NO PWR ${rival.powerCutT}s`
                                    : rival.doorBroken
                                      ? 'BREACHED'
                                      : `Door L${rival.doorLv}`
                                  : rival.isBaited
                                    ? 'BAITED'
                                    : rival.doorBroken
                                      ? 'BREACHED'
                                      : `Door L${rival.doorLv}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()
      ) : (
        <div
          className={`grid gap-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] ${
            drawer.items.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {drawer.items.map((item) => {
            const isSell = item.tone === 'sell';
            const isEmerald = item.tone === 'emerald';
            const isShock = item.tone === 'shock';
            const isExecutioner = item.tone === 'executioner';
            const canTap = Boolean(item.command && (item.enabled || item.allowInsufficientTap));
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                data-testid={isSell ? 'sell-slot-btn' : `drawer-action-${item.id}`}
                disabled={!canTap}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (isDrawerGuarded()) return;
                  if (item.command && (item.enabled || item.allowInsufficientTap)) {
                    if (
                      item.enabled &&
                      item.command.type === 'buyOrUpgrade' &&
                      item.command.target === 'upgradeSlot' &&
                      item.command.turretEvo
                    ) {
                      queueTurretEvolutionForSlot(item.command.slotIdx, item.command.turretEvo);
                    }
                    onDispatch(item.command);
                  }
                  e.currentTarget.blur();
                }}
                className={`min-w-0 overflow-hidden flex flex-col gap-0.5 text-left px-[clamp(8px,calc(10px_*_var(--hud-btn-scale,1)),13px)] py-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] min-h-[clamp(42px,calc(52px_*_var(--hud-btn-scale,1)),66px)] rounded-lg border transition-transform ${
                  isSell && drawer.items.length === 3 ? 'col-span-2' : ''
                } ${
                  item.enabled && item.command
                    ? isSell
                      ? 'bg-rose-950/65 border-rose-500/45 text-rose-100 cursor-pointer active:scale-95 hover:border-rose-400'
                      : isShock
                        ? 'bg-[#190d2e]/95 border-violet-400/75 text-violet-50 cursor-pointer active:scale-95 hover:border-violet-300 shadow-[0_0_16px_rgba(168,85,247,0.22)]'
                        : isExecutioner
                          ? 'bg-[#2b0915]/95 border-rose-400/75 text-rose-50 cursor-pointer active:scale-95 hover:border-rose-300 shadow-[0_0_16px_rgba(244,63,94,0.22)]'
                          : isEmerald
                            ? 'bg-[#07221b]/95 border-emerald-400/70 text-emerald-50 cursor-pointer active:scale-95 hover:border-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                            : 'bg-slate-800/95 border-white/14 text-white cursor-pointer active:scale-95 hover:border-sky-400/50'
                    : item.allowInsufficientTap && item.command
                      ? isShock
                        ? 'bg-[#130b22]/88 border-violet-400/40 text-slate-200 cursor-pointer active:scale-97 hover:border-violet-300/65'
                        : isExecutioner
                          ? 'bg-[#210913]/88 border-rose-400/40 text-slate-200 cursor-pointer active:scale-97 hover:border-rose-300/65'
                          : 'bg-[#0c1d1a]/88 border-amber-400/45 text-slate-200 cursor-pointer active:scale-97 hover:border-amber-300/70'
                      : 'bg-slate-900/70 border-white/8 text-slate-400 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="text-[clamp(10px,calc(11.5px_*_var(--hud-btn-scale,1)),13.5px)] font-extrabold leading-tight truncate">
                    {item.title}
                  </span>
                  {isShock && (
                    <span className="text-[8px] font-black px-1 py-0.5 rounded bg-violet-500/25 text-violet-200 border border-violet-400/40 shrink-0">
                      CONTROL
                    </span>
                  )}
                  {isExecutioner && (
                    <span className="text-[8px] font-black px-1 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-400/40 shrink-0">
                      HUNTER
                    </span>
                  )}
                </div>
                <span className="text-[clamp(8.5px,calc(9.5px_*_var(--hud-btn-scale,1)),11.5px)] text-slate-400 leading-tight truncate">
                  {item.subtitle}
                </span>
                <span
                  className={`text-[clamp(9.5px,calc(10.5px_*_var(--hud-btn-scale,1)),12.5px)] font-extrabold font-mono-num mt-0.5 ${
                    isSell
                      ? 'text-amber-300'
                      : !item.enabled && item.allowInsufficientTap
                        ? 'text-amber-300'
                        : isShock
                          ? 'text-violet-300'
                          : isExecutioner
                            ? 'text-rose-300'
                            : 'text-emerald-400'
                  }`}
                >
                  {item.costLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const BottomContextDrawer = React.memo(
  BottomContextDrawerInner,
  areBottomDrawerPropsEqual,
);
