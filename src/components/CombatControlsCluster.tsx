import React, { useEffect, useRef, useState } from 'react';
import { getBmItemById } from '../game/blackMarket';
import { Config } from '../game/config';
import type { BmItemId, WeaponId } from '../game/types';
import { CrosshairIcon } from './Icons';

export interface CombatControlsClusterProps {
  isAutoFire: boolean;
  hasManualWeapon: boolean;
  canFireShotgun: boolean;
  dodgeCd: number;
  dodgeMaxCd: number;
  incomingThreat: boolean;
  perfectBuffT: number;
  shotgunCd: number;
  monsterNearDoor: boolean;
  zombieInRange: boolean;
  activeWeaponId: WeaponId;
  secondaryWeaponId: WeaponId | null;
  canSwapWeapon: boolean;
  rouletteAmmoLeft: number;
  rouletteCylinderSize: number;
  flamethrowerFuelState: 'ok' | 'low' | 'empty';
  whipLatched: boolean;
  pocketSlot0: BmItemId | null;
  pocketSlot1: BmItemId | null;
  bmAccountUnlocked: boolean;
  bmUnlocked: boolean;
  bmUnlockCost: number;
  bmShopOpen: boolean;
  canAffordBmUnlock: boolean;
  syringeBuffActive: boolean;
  allSeeingActive: boolean;
  onDodge: () => void;
  onToggleFireMode: (nextAutoFire: boolean) => void;
  onFireShotgun: () => void;
  onSetManualFireHeld: (held: boolean) => void;
  onSwapWeapon: () => void;
  onUsePocketSlot: (slot: 0 | 1) => void;
  onToggleBmShop: () => void;
}

const WEAPON_SHORT_LABEL: Record<WeaponId, string> = {
  pistol: 'PISTOL',
  shotgun: 'SHOTGUN',
  rifle: 'RIFLE',
  barbed_whip: 'WHIP',
  devils_roulette: 'ROULETTE',
  flamethrower: 'FLAME',
};

const BM_ITEM_SHORT_LABEL: Record<BmItemId, string> = {
  blood_grenade: 'BOMB',
  cursed_bear_trap: 'TRAP',
  black_heart_syringe: 'SYR',
  flare: 'FLARE',
  all_seeing_pulse: 'PULSE',
  sound_decoy: 'DECOY',
};

function WeaponSvgIcon({ weaponId, className }: { weaponId: WeaponId; className?: string }) {
  switch (weaponId) {
    case 'shotgun':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M3 13h14l4-2v3l-4 1H9l-3 4H3v-6z" />
          <path d="M7 10h9" />
        </svg>
      );
    case 'rifle':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M2 12h19" />
          <path d="M12 12l-1.5 5H8.5l1-5" />
          <path d="M5 12l-2 4h3l1-4" />
          <path d="M14 9h4" />
        </svg>
      );
    case 'barbed_whip':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 19l4-4" />
          <path d="M8 15c3-3 1-8 5-9 3.5-.8 6 2 5 5.5-.7 2.5-3.2 3.5-4.5 2.5" />
          <path d="M13 6l1-2" />
          <path d="M18 11l2 1" />
        </svg>
      );
    case 'devils_roulette':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="7.5" r="1.3" fill="currentColor" />
          <circle cx="15.9" cy="9.8" r="1.3" fill="currentColor" />
          <circle cx="15.9" cy="14.2" r="1.3" fill="currentColor" />
          <circle cx="12" cy="16.5" r="1.3" fill="currentColor" />
          <circle cx="8.1" cy="14.2" r="1.3" fill="currentColor" />
          <circle cx="8.1" cy="9.8" r="1.3" fill="currentColor" />
        </svg>
      );
    case 'flamethrower':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 3c2.5 3 5 5.5 5 9a5 5 0 1 1-10 0c0-2 .8-3.8 2-5.2.3 1.4 1.2 2.2 2 2.2.2-2.2.5-4 1-6z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M5 10h13v4h-6l-2 5H6l1.5-5H5v-4z" />
        </svg>
      );
  }
}

function BmItemSvgIcon({ itemId, className }: { itemId: BmItemId; className?: string }) {
  switch (itemId) {
    case 'blood_grenade':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="14" r="6.5" />
          <path d="M10 7.5V5h4v2.5" />
          <path d="M14 5l3-2" />
        </svg>
      );
    case 'cursed_bear_trap':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 15a8 8 0 0 1 16 0" />
          <path d="M4 15h16" />
          <path d="M7 15l1-4 2 4 2-4 2 4 2-4 1 4" />
        </svg>
      );
    case 'black_heart_syringe':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M18 3l3 3" />
          <path d="M19.5 4.5L9 15l-4 1 1-4L16.5 1.5" />
          <path d="M6 18l-3 3" />
          <path d="M12 8l4 4" />
        </svg>
      );
    case 'flare':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" />
        </svg>
      );
    case 'all_seeing_pulse':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'sound_decoy':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 10v4h4l5 4V6l-5 4H4z" />
          <path d="M16.5 9a4.5 4.5 0 0 1 0 6" />
          <path d="M19.5 6.5a8 8 0 0 1 0 11" />
        </svg>
      );
  }
}

function PocketSlotButton({
  slot,
  itemId,
  onUse,
}: {
  slot: 0 | 1;
  itemId: BmItemId | null;
  onUse: (slot: 0 | 1) => void;
}) {
  const handledPointerRef = useRef(false);
  const def = itemId ? getBmItemById(itemId) : undefined;
  const accent = def?.accent ?? '#64748b';
  const label = itemId ? BM_ITEM_SHORT_LABEL[itemId] : `P${slot + 1}`;

  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid={`bm-pocket-slot-${slot}`}
      aria-label={def ? `Use ${def.name} in Pocket ${slot + 1}` : `Empty Pocket Slot ${slot + 1}`}
      disabled={!itemId}
      onPointerDown={(e) => {
        e.stopPropagation();
        handledPointerRef.current = true;
        if (itemId) onUse(slot);
      }}
      onPointerUp={(e) => e.stopPropagation()}
      onPointerCancel={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (!handledPointerRef.current && itemId) {
          onUse(slot);
        }
        handledPointerRef.current = false;
        e.currentTarget.blur();
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={itemId ? { borderColor: `${accent}aa` } : undefined}
      className={`pointer-events-auto touch-none select-none relative overflow-hidden w-[clamp(40px,min(13.8cqw,calc(46px_*_var(--hud-btn-scale,1))),58px)] h-[clamp(42px,min(14.8cqw,calc(50px_*_var(--hud-btn-scale,1))),62px)] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-transform shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.68)] ${
        itemId
          ? 'bg-[#0b1322]/96 text-white cursor-pointer active:scale-92'
          : 'bg-[#090d16]/76 border-dashed border-white/16 text-slate-500 cursor-default'
      }`}
    >
      <span className="absolute top-0.5 left-1 text-[clamp(6.5px,calc(7.5px_*_var(--hud-btn-scale,1)),9.5px)] font-black font-mono-num text-slate-400/80 leading-none">
        {slot + 1}
      </span>
      {itemId ? (
        <>
          <span style={{ color: accent }} className="leading-none">
            <BmItemSvgIcon
              itemId={itemId}
              className="w-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)]"
            />
          </span>
          <span className="text-[clamp(7px,calc(8px_*_var(--hud-btn-scale,1)),10px)] font-black tracking-wide leading-none whitespace-nowrap text-slate-100">
            {label}
          </span>
        </>
      ) : (
        <span className="text-[clamp(7px,calc(8px_*_var(--hud-btn-scale,1)),10px)] font-bold tracking-wider uppercase text-slate-500 leading-none">
          EMPTY
        </span>
      )}
    </button>
  );
}

function CombatControlsClusterInner({
  isAutoFire,
  hasManualWeapon,
  canFireShotgun,
  dodgeCd,
  dodgeMaxCd,
  incomingThreat,
  perfectBuffT,
  shotgunCd,
  monsterNearDoor,
  zombieInRange,
  activeWeaponId,
  secondaryWeaponId,
  canSwapWeapon,
  rouletteAmmoLeft,
  rouletteCylinderSize,
  flamethrowerFuelState,
  whipLatched,
  pocketSlot0,
  pocketSlot1,
  bmAccountUnlocked,
  bmUnlocked,
  bmUnlockCost,
  bmShopOpen,
  canAffordBmUnlock,
  syringeBuffActive,
  allSeeingActive,
  onDodge,
  onToggleFireMode,
  onFireShotgun,
  onSetManualFireHeld,
  onSwapWeapon,
  onUsePocketSlot,
  onToggleBmShop,
}: CombatControlsClusterProps) {
  const firePointerIdRef = useRef<number | null>(null);
  const fireHandledPointerRef = useRef<boolean>(false);
  const dodgeHandledPointerRef = useRef<boolean>(false);
  const fireModeHandledPointerRef = useRef<boolean>(false);
  const swapHandledPointerRef = useRef<boolean>(false);
  const shopHandledPointerRef = useRef<boolean>(false);
  const [isFireHeld, setIsFireHeld] = useState<boolean>(false);

  useEffect(() => {
    if (isAutoFire || !hasManualWeapon) {
      if (firePointerIdRef.current !== null || isFireHeld) {
        firePointerIdRef.current = null;
        setIsFireHeld(false);
        onSetManualFireHeld(false);
      }
    }
  }, [isAutoFire, hasManualWeapon, isFireHeld, onSetManualFireHeld]);

  useEffect(() => {
    return () => {
      if (firePointerIdRef.current !== null) {
        firePointerIdRef.current = null;
        onSetManualFireHeld(false);
      }
    };
  }, [onSetManualFireHeld]);

  const maxDodgeCd = Math.max(0.1, dodgeMaxCd || 1.8);
  const dodgeReady = dodgeCd <= 0.02;
  const dodgePct = dodgeReady ? 1 : Math.max(0, 1 - dodgeCd / maxDodgeCd);
  const circ = 2 * Math.PI * 28;
  const threatPulse = dodgeReady && incomingThreat;
  const counterActive = perfectBuffT > 0;

  const shotgunMaxCd = Math.max(0.1, Config.SHOTGUN_CD);
  const shotgunReady = hasManualWeapon && shotgunCd <= 0.02;
  const shotgunPct = !hasManualWeapon
    ? 0
    : shotgunReady
      ? 1
      : Math.max(0, 1 - shotgunCd / shotgunMaxCd);
  const targetLock = hasManualWeapon && (monsterNearDoor || zombieInRange);

  const isRoulette = activeWeaponId === 'devils_roulette';
  const isFlamethrower = activeWeaponId === 'flamethrower';
  const isWhip = activeWeaponId === 'barbed_whip';
  const rouletteDanger = isRoulette && rouletteAmmoLeft <= 2;

  const releaseHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (firePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    firePointerIdRef.current = null;
    setIsFireHeld(false);
    onSetManualFireHeld(false);
  };

  return (
    <div
      data-testid="left-combat-cluster"
      style={{ containerType: 'inline-size' }}
      className="pointer-events-none w-full max-w-full min-w-0 flex flex-col gap-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] pb-0.5"
    >
      {/* UPPER COMPACT ROW: AUTO/MANUAL TOGGLE + WEAPON SWAP BUTTON + ACTIVE BUFF TAGS */}
      <div className="pointer-events-none flex items-center justify-between gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] w-full max-w-full min-w-0">
        <div className="pointer-events-none flex items-center gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] min-w-0 flex-1">
          {/* Compact AUTO / MANUAL Fire Mode Segmented Button */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="fire-mode-toggle-btn"
            aria-label={
              isAutoFire
                ? 'Fire Mode: Auto. Tap to switch to Manual'
                : 'Fire Mode: Manual. Tap to switch to Auto'
            }
            aria-pressed={!isAutoFire}
            onPointerDown={(e) => {
              e.stopPropagation();
              fireModeHandledPointerRef.current = true;
              onToggleFireMode(!isAutoFire);
            }}
            onPointerUp={(e) => e.stopPropagation()}
            onPointerCancel={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (!fireModeHandledPointerRef.current) {
                onToggleFireMode(!isAutoFire);
              }
              fireModeHandledPointerRef.current = false;
              e.currentTarget.blur();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="pointer-events-auto touch-none select-none inline-flex items-center gap-0.5 p-0.5 min-h-[clamp(30px,calc(34px_*_var(--hud-btn-scale,1)),44px)] rounded-xl bg-[#090d16]/96 border border-white/18 shadow-[0_4px_14px_rgba(0,0,0,0.68)] cursor-pointer active:scale-95 transition-transform shrink-0 overflow-hidden"
          >
            <span
              className={`px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] py-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),5px)] rounded-lg text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-black tracking-wider leading-none whitespace-nowrap transition-colors ${
                isAutoFire
                  ? 'bg-sky-500/30 border border-sky-400/75 text-sky-100'
                  : 'border border-transparent text-slate-400'
              }`}
            >
              AUTO
            </span>
            <span
              className={`px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] py-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),5px)] rounded-lg text-[clamp(8px,calc(9px_*_var(--hud-btn-scale,1)),11px)] font-black tracking-wider leading-none whitespace-nowrap transition-colors ${
                !isAutoFire
                  ? 'bg-amber-500/30 border border-amber-400/80 text-amber-100'
                  : 'border border-transparent text-slate-400'
              }`}
            >
              MAN
            </span>
          </button>

          {/* Weapon Swap Button (Active Icon + Roulette X/6 or Flamethrower Fuel Warning) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="weapon-swap-btn"
            aria-label={
              secondaryWeaponId
                ? `Active weapon ${WEAPON_SHORT_LABEL[activeWeaponId]}. Tap to swap to ${WEAPON_SHORT_LABEL[secondaryWeaponId]}`
                : `Active weapon ${WEAPON_SHORT_LABEL[activeWeaponId]}`
            }
            disabled={!canSwapWeapon}
            onPointerDown={(e) => {
              e.stopPropagation();
              swapHandledPointerRef.current = true;
              if (canSwapWeapon) onSwapWeapon();
            }}
            onPointerUp={(e) => e.stopPropagation()}
            onPointerCancel={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (!swapHandledPointerRef.current && canSwapWeapon) {
                onSwapWeapon();
              }
              swapHandledPointerRef.current = false;
              e.currentTarget.blur();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`pointer-events-auto touch-none select-none inline-flex items-center gap-1.5 min-h-[clamp(30px,calc(34px_*_var(--hud-btn-scale,1)),44px)] px-[clamp(8px,calc(10px_*_var(--hud-btn-scale,1)),13px)] py-[clamp(3px,calc(4px_*_var(--hud-btn-scale,1)),5px)] rounded-xl border shadow-[0_4px_14px_rgba(0,0,0,0.68)] transition-transform whitespace-nowrap min-w-0 max-w-full overflow-hidden ${
              isFlamethrower && flamethrowerFuelState === 'empty'
                ? 'bg-[#2c0912]/95 border-rose-500/85 text-rose-100 animate-pulse cursor-pointer active:scale-95'
                : isFlamethrower && flamethrowerFuelState === 'low'
                  ? 'bg-[#2a1606]/95 border-amber-400/85 text-amber-100 cursor-pointer active:scale-95'
                  : rouletteDanger
                    ? 'bg-[#2a0a14]/95 border-rose-400/80 text-rose-100 cursor-pointer active:scale-95'
                    : whipLatched
                      ? 'bg-[#260b1c]/95 border-fuchsia-400/80 text-fuchsia-100 cursor-pointer active:scale-95'
                      : canSwapWeapon
                        ? 'bg-[#090d16]/96 border-white/18 hover:border-amber-400/65 text-slate-100 cursor-pointer active:scale-95'
                        : 'bg-[#090d16]/88 border-white/12 text-slate-300 cursor-default'
            }`}
          >
            <WeaponSvgIcon
              weaponId={activeWeaponId}
              className={`w-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] shrink-0 ${
                isFlamethrower
                  ? flamethrowerFuelState === 'empty'
                    ? 'text-rose-400'
                    : 'text-orange-400'
                  : isRoulette
                    ? rouletteDanger
                      ? 'text-rose-400'
                      : 'text-slate-200'
                    : isWhip
                      ? 'text-rose-300'
                      : 'text-amber-300'
              }`}
            />
            <span className="text-[clamp(8.5px,calc(9.5px_*_var(--hud-btn-scale,1)),11.5px)] font-black tracking-wide leading-none truncate">
              {WEAPON_SHORT_LABEL[activeWeaponId]}
            </span>

            {isRoulette && (
              <span
                data-testid="roulette-cylinder-badge"
                className={`text-[9.5px] font-black font-mono-num tabular-nums leading-none pl-1 border-l border-white/15 shrink-0 ${
                  rouletteDanger ? 'text-rose-300' : 'text-slate-200'
                }`}
              >
                {rouletteAmmoLeft}/{rouletteCylinderSize}
              </span>
            )}

            {isFlamethrower && (
              <span
                data-testid="flamethrower-fuel-badge"
                className={`text-[9px] font-black font-mono-num leading-none pl-1 border-l border-white/15 ${
                  flamethrowerFuelState === 'empty'
                    ? 'text-rose-300'
                    : flamethrowerFuelState === 'low'
                      ? 'text-amber-300'
                      : 'text-orange-300/90'
                }`}
              >
                {flamethrowerFuelState === 'empty'
                  ? 'NO $'
                  : flamethrowerFuelState === 'low'
                    ? 'LOW $'
                    : '$15/s'}
              </span>
            )}

            {isWhip && whipLatched && (
              <span className="text-[8.5px] font-black leading-none pl-1 border-l border-white/15 text-fuchsia-300">
                LATCH
              </span>
            )}

            {canSwapWeapon && secondaryWeaponId && (
              <span
                className="text-[9px] font-bold text-slate-400 leading-none pl-1 border-l border-white/12"
                aria-hidden="true"
              >
                ⇄
              </span>
            )}
          </button>
        </div>

        {/* Quiet inline active BM buff readout (only when active) */}
        {(syringeBuffActive || allSeeingActive) && (
          <div className="pointer-events-none flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#090d16]/88 border border-white/12 text-[8.5px] font-black tracking-wider shrink-0">
            {syringeBuffActive && <span className="text-purple-300">SPD+</span>}
            {syringeBuffActive && allSeeingActive && (
              <span className="text-slate-500" aria-hidden="true">·</span>
            )}
            {allSeeingActive && <span className="text-sky-300">REVEAL</span>}
          </div>
        )}
      </div>

      {/* BOTTOM PRIMARY THUMB ROW: LEFT [DODGE + FIRE]  <-- generous gap -->  RIGHT [P1 + P2 + BM SHOP] */}
      <div className="pointer-events-none flex items-end justify-between gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),10px)] w-full max-w-full min-w-0">
        {/* Left Combat Thumb Zone */}
        <div className="pointer-events-none flex items-center gap-[clamp(4px,calc(8px_*_var(--hud-btn-scale,1)),10px)] shrink-0">
          {/* Ergonomic Circular Timed Dodge Button (scales cleanly via --hud-btn-scale, zero overlap) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="survivor-dodge-btn"
            aria-label="Dodge Dash"
            disabled={!dodgeReady}
            onPointerDown={(e) => {
              e.stopPropagation();
              dodgeHandledPointerRef.current = true;
              if (dodgeReady) onDodge();
            }}
            onPointerUp={(e) => e.stopPropagation()}
            onPointerCancel={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (!dodgeHandledPointerRef.current && dodgeReady) {
                onDodge();
              }
              dodgeHandledPointerRef.current = false;
              e.currentTarget.blur();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`pointer-events-auto touch-none select-none relative overflow-hidden w-[clamp(48px,min(17.5cqw,calc(58px_*_var(--hud-btn-scale,1))),72px)] h-[clamp(48px,min(17.5cqw,calc(58px_*_var(--hud-btn-scale,1))),72px)] rounded-full border-2 flex flex-col items-center justify-center transition-transform shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.78)] ${
              threatPulse
                ? 'bg-[#0c4a6e] border-amber-300 text-white cursor-pointer active:scale-90 animate-pulse shadow-[0_0_22px_rgba(251,191,36,0.78)]'
                : counterActive && dodgeReady
                  ? 'bg-[#075985] border-sky-300 text-white cursor-pointer active:scale-90 shadow-[0_0_20px_rgba(56,189,248,0.68)]'
                  : syringeBuffActive && dodgeReady
                    ? 'bg-[#2a0f44]/95 border-purple-400 text-purple-100 cursor-pointer active:scale-90 shadow-[0_0_18px_rgba(192,132,252,0.55)]'
                    : dodgeReady
                      ? 'bg-[#0b192c]/95 hover:bg-[#0e2642] border-sky-400/85 text-sky-100 cursor-pointer active:scale-90'
                      : 'bg-[#090d16]/88 border-white/15 text-slate-400 opacity-75 cursor-not-allowed'
            }`}
          >
            <svg
              viewBox="0 0 64 64"
              className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="3.5"
              />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke={threatPulse ? '#fde047' : syringeBuffActive ? '#c084fc' : '#38bdf8'}
                strokeWidth="3.5"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - dodgePct)}
                strokeLinecap="round"
              />
            </svg>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`w-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] ${threatPulse ? 'text-amber-300' : syringeBuffActive ? 'text-purple-300' : 'text-sky-300'}`}
              aria-hidden="true"
            >
              <path d="M5 12h11" />
              <path d="M12 6l6 6-6 6" />
              <path d="M3 8h4" />
              <path d="M3 16h4" />
            </svg>
            <span className="text-[clamp(7.5px,calc(8.5px_*_var(--hud-btn-scale,1)),10.5px)] font-black tracking-[0.06em] leading-none mt-0.5 font-mono-num">
              {dodgeReady ? (threatPulse ? 'DODGE!' : 'DODGE') : `${dodgeCd.toFixed(1)}s`}
            </span>
          </button>

          {/* Manual FIRE Button (Only visible in MANUAL mode, clean gap beside DODGE) */}
          {!isAutoFire && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="shotgun-fire-btn"
              aria-label="Manual Fire Weapon"
              disabled={!hasManualWeapon}
              onPointerDown={(e) => {
                e.stopPropagation();
                fireHandledPointerRef.current = true;
                if (!hasManualWeapon) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                firePointerIdRef.current = e.pointerId;
                setIsFireHeld(true);
                onSetManualFireHeld(true);
                onFireShotgun();
              }}
              onPointerUp={releaseHold}
              onPointerCancel={releaseHold}
              onClick={(e) => {
                e.stopPropagation();
                if (!fireHandledPointerRef.current && hasManualWeapon) {
                  onFireShotgun();
                }
                fireHandledPointerRef.current = false;
                e.currentTarget.blur();
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`pointer-events-auto touch-none select-none relative overflow-hidden w-[clamp(48px,min(17.5cqw,calc(58px_*_var(--hud-btn-scale,1))),72px)] h-[clamp(48px,min(17.5cqw,calc(58px_*_var(--hud-btn-scale,1))),72px)] rounded-full border-2 flex flex-col items-center justify-center transition-transform shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.78)] ${
                !hasManualWeapon
                  ? 'bg-[#090d16]/88 border-white/15 text-slate-400 opacity-65 cursor-not-allowed'
                  : counterActive
                    ? `bg-[#0369a1] border-sky-300 text-white cursor-pointer shadow-[0_0_20px_rgba(56,189,248,0.7)] ${
                        isFireHeld ? 'scale-90' : 'active:scale-90'
                      }`
                    : targetLock
                      ? `bg-[#9f1239] border-amber-300 text-white cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.6)] ${
                          isFireHeld ? 'scale-90' : 'active:scale-90'
                        }`
                      : canFireShotgun
                        ? `bg-[#2b1407]/95 hover:bg-[#3f1c08] border-amber-400/90 text-amber-100 cursor-pointer shadow-[0_0_14px_rgba(245,158,11,0.3)] ${
                            isFireHeld ? 'scale-90' : 'active:scale-90'
                          }`
                        : `bg-[#161215]/92 border-amber-500/40 text-amber-200/80 cursor-pointer ${
                            isFireHeld ? 'scale-92' : ''
                          }`
              }`}
            >
              <svg
                viewBox="0 0 64 64"
                className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke={
                    !hasManualWeapon
                      ? '#64748b'
                      : counterActive
                        ? '#38bdf8'
                        : targetLock
                          ? '#fbbf24'
                          : '#f59e0b'
                  }
                  strokeWidth="3.5"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - shotgunPct)}
                  strokeLinecap="round"
                />
              </svg>
              <CrosshairIcon
                className={`w-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] ${
                  !hasManualWeapon
                    ? 'text-slate-400'
                    : counterActive
                      ? 'text-sky-200'
                      : targetLock
                        ? 'text-amber-300'
                        : 'text-amber-400'
                }`}
              />
              <span className="text-[clamp(7.5px,calc(8.5px_*_var(--hud-btn-scale,1)),10.5px)] font-black tracking-[0.06em] leading-none mt-0.5 font-mono-num">
                {!hasManualWeapon
                  ? 'NO GUN'
                  : shotgunCd > 0.02
                    ? `${shotgunCd.toFixed(1)}s`
                    : counterActive
                      ? 'CRIT!'
                      : 'FIRE'}
              </span>
            </button>
          )}
        </div>

        {/* Right Black Market Pocket Slots (2) + Black Market Shop Button (Zero Overlap) */}
        <div
          data-testid="bm-pocket-bar"
          className="pointer-events-none flex items-end gap-[clamp(4px,calc(6px_*_var(--hud-btn-scale,1)),8px)] shrink-0"
        >
          <PocketSlotButton slot={0} itemId={pocketSlot0} onUse={onUsePocketSlot} />
          <PocketSlotButton slot={1} itemId={pocketSlot1} onUse={onUsePocketSlot} />

          {/* Black Market Shop Toggle Button ($60 unlock badge when locked) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="bm-shop-toggle-btn"
            aria-label={
              !bmAccountUnlocked
                ? 'Black Market unlocks at Account Lv.5'
                : !bmUnlocked
                  ? `Unlock Black Market for $${bmUnlockCost}`
                  : bmShopOpen
                    ? 'Close Black Market Shop'
                    : 'Open Black Market Shop'
            }
            aria-pressed={bmShopOpen}
            onPointerDown={(e) => {
              e.stopPropagation();
              shopHandledPointerRef.current = true;
              onToggleBmShop();
            }}
            onPointerUp={(e) => e.stopPropagation()}
            onPointerCancel={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (!shopHandledPointerRef.current) {
                onToggleBmShop();
              }
              shopHandledPointerRef.current = false;
              e.currentTarget.blur();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`pointer-events-auto touch-none select-none relative overflow-hidden min-w-[clamp(44px,min(15.5cqw,calc(52px_*_var(--hud-btn-scale,1))),65px)] h-[clamp(42px,min(14.8cqw,calc(50px_*_var(--hud-btn-scale,1))),62px)] px-[clamp(6px,calc(8px_*_var(--hud-btn-scale,1)),10px)] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-transform shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.68)] cursor-pointer active:scale-92 ${
              !bmAccountUnlocked
                ? 'bg-[#090d16]/82 border-white/12 text-slate-400'
                : bmShopOpen
                  ? 'bg-emerald-950/95 border-emerald-300 text-emerald-100 ring-1 ring-emerald-400/60'
                  : !bmUnlocked
                    ? canAffordBmUnlock
                      ? 'bg-[#081f1a]/95 border-emerald-400/80 text-emerald-100 hover:border-emerald-300'
                      : 'bg-[#0c1420]/94 border-amber-400/45 text-amber-200/90'
                    : 'bg-[#071c17]/95 border-emerald-500/65 hover:border-emerald-300 text-emerald-100'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`w-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] h-[clamp(13px,calc(16px_*_var(--hud-btn-scale,1)),20px)] ${
                !bmAccountUnlocked
                  ? 'text-slate-500'
                  : bmUnlocked || canAffordBmUnlock
                    ? 'text-emerald-300'
                    : 'text-amber-300'
              }`}
              aria-hidden="true"
            >
              <path d="M3 9l2-5h14l2 5" />
              <path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9" />
              <path d="M9 14h6" />
            </svg>
            <span className="text-[clamp(7.5px,calc(8.5px_*_var(--hud-btn-scale,1)),10.5px)] font-black font-mono-num tracking-wide leading-none whitespace-nowrap">
              {!bmAccountUnlocked
                ? 'LV.5'
                : !bmUnlocked
                  ? `$${bmUnlockCost}`
                  : bmShopOpen
                    ? 'CLOSE'
                    : 'SHOP'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export const CombatControlsCluster = React.memo(CombatControlsClusterInner);
