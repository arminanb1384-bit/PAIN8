import React, { useEffect, useRef, useState } from 'react';
import { Config } from '../game/config';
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
  onDodge: () => void;
  onToggleFireMode: (nextAutoFire: boolean) => void;
  onFireShotgun: () => void;
  onSetManualFireHeld: (held: boolean) => void;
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
  onDodge,
  onToggleFireMode,
  onFireShotgun,
  onSetManualFireHeld,
}: CombatControlsClusterProps) {
  const firePointerIdRef = useRef<number | null>(null);
  const fireHandledPointerRef = useRef<boolean>(false);
  const dodgeHandledPointerRef = useRef<boolean>(false);
  const fireModeHandledPointerRef = useRef<boolean>(false);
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
      className="pointer-events-none self-start flex flex-col items-start gap-2 mb-[14px] ml-0.5"
    >
      {/* Compact Crisp AUTO / MANUAL Fire Mode Toggle Pill */}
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
        className="pointer-events-auto touch-none select-none inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#090d16]/94 border border-white/18 shadow-[0_4px_14px_rgba(0,0,0,0.68)] cursor-pointer active:scale-95 transition-transform"
      >
        <span
          className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider leading-none transition-colors ${
            isAutoFire
              ? 'bg-sky-500/30 border border-sky-400/75 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.35)]'
              : 'border border-transparent text-slate-400'
          }`}
        >
          AUTO
        </span>
        <span
          className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider leading-none transition-colors ${
            !isAutoFire
              ? 'bg-amber-500/30 border border-amber-400/80 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
              : 'border border-transparent text-slate-400'
          }`}
        >
          MANUAL
        </span>
      </button>

      <div className="pointer-events-none flex items-center gap-3">
        {/* Ergonomic Circular Timed Dodge Button (70x70px on Lower-Left) */}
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
          className={`pointer-events-auto touch-none select-none relative w-[70px] h-[70px] rounded-full border-2 flex flex-col items-center justify-center transition-transform shrink-0 shadow-[0_10px_24px_rgba(0,0,0,0.78)] ${
            threatPulse
              ? 'bg-[#0c4a6e] border-amber-300 text-white cursor-pointer active:scale-90 animate-pulse shadow-[0_0_26px_rgba(251,191,36,0.78)]'
              : counterActive && dodgeReady
                ? 'bg-[#075985] border-sky-300 text-white cursor-pointer active:scale-90 shadow-[0_0_22px_rgba(56,189,248,0.68)]'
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
              stroke={threatPulse ? '#fde047' : '#38bdf8'}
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
            className={`w-5 h-5 ${threatPulse ? 'text-amber-300' : 'text-sky-300'}`}
            aria-hidden="true"
          >
            <path d="M5 12h11" />
            <path d="M12 6l6 6-6 6" />
            <path d="M3 8h4" />
            <path d="M3 16h4" />
          </svg>
          <span className="text-[9px] font-black tracking-[0.08em] leading-none mt-0.5 font-mono-num">
            {dodgeReady ? (threatPulse ? 'DODGE!' : 'DODGE') : `${dodgeCd.toFixed(1)}s`}
          </span>
        </button>

        {/* Prominent Manual FIRE Button (Only visible in MANUAL mode, paired ergonomically next to DODGE) */}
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
            className={`pointer-events-auto touch-none select-none relative w-[70px] h-[70px] rounded-full border-2 flex flex-col items-center justify-center transition-transform shrink-0 shadow-[0_10px_24px_rgba(0,0,0,0.78)] ${
              !hasManualWeapon
                ? 'bg-[#090d16]/88 border-white/15 text-slate-400 opacity-65 cursor-not-allowed'
                : counterActive
                  ? `bg-[#0369a1] border-sky-300 text-white cursor-pointer shadow-[0_0_24px_rgba(56,189,248,0.72)] ${
                      isFireHeld ? 'scale-90' : 'active:scale-90'
                    }`
                  : targetLock
                    ? `bg-[#9f1239] border-amber-300 text-white cursor-pointer shadow-[0_0_22px_rgba(245,158,11,0.62)] ${
                        isFireHeld ? 'scale-90' : 'active:scale-90'
                      }`
                    : canFireShotgun
                      ? `bg-[#2b1407]/95 hover:bg-[#3f1c08] border-amber-400/90 text-amber-100 cursor-pointer shadow-[0_0_16px_rgba(245,158,11,0.32)] ${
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
              className={`w-5 h-5 ${
                !hasManualWeapon
                  ? 'text-slate-400'
                  : counterActive
                    ? 'text-sky-200'
                    : targetLock
                      ? 'text-amber-300'
                      : 'text-amber-400'
              }`}
            />
            <span className="text-[9px] font-black tracking-[0.08em] leading-none mt-0.5 font-mono-num">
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
    </div>
  );
}

export const CombatControlsCluster = React.memo(CombatControlsClusterInner);
