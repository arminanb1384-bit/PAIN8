import React, { useMemo, useState } from 'react';
import type { BlackMarketCurrency } from '../game/blackMarket';
import type { BmItemId, DrawerViewModel, WeaponId } from '../game/types';
import {
  HUD_BTN_SCALE_DEFAULT,
  HUD_BTN_SCALE_MAX,
  HUD_BTN_SCALE_MIN,
  HUD_BTN_SCALE_STEP,
  clampHudButtonScale,
  getUiSettings,
  resetUiSettings,
  setHudButtonScale,
} from '../services/uiSettings';
import { BottomContextDrawer, type RoomQuickPanelData } from './BottomContextDrawer';
import { CombatControlsCluster } from './CombatControlsCluster';

interface HudSettingsModalProps {
  onClose: () => void;
}

type PreviewMode = 'combat' | 'room';

const PREVIEW_BUILD5_DRAWER: DrawerViewModel = {
  title: 'Build Slot 2 · Room Structures',
  layout: 'build5',
  items: [
    {
      id: 'build-printer',
      title: 'Printer',
      subtitle: '+$2 / 1s passive',
      costLabel: '$20',
      enabled: true,
      icon: 'printer',
      previewKind: 'printer',
      command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: 1, kind: 'printer' },
    },
    {
      id: 'build-turret',
      title: 'Turret',
      subtitle: 'Auto laser defense',
      costLabel: '$24',
      enabled: true,
      icon: 'turret',
      previewKind: 'turret',
      command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: 1, kind: 'turret' },
    },
    {
      id: 'build-drone',
      title: 'Repair Drone',
      subtitle: 'Auto-heals door HP',
      costLabel: '$32',
      enabled: true,
      icon: 'drone',
      previewKind: 'drone',
      command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: 1, kind: 'drone' },
    },
    {
      id: 'build-frost',
      title: 'Frost Coil',
      subtitle: 'Slows Boss & Zombies',
      costLabel: '$45',
      enabled: true,
      icon: 'frost',
      previewKind: 'frost',
      command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: 1, kind: 'frost' },
    },
    {
      id: 'build-overclock',
      title: 'Overclock',
      subtitle: '+35% adjacent boost',
      costLabel: '$65',
      enabled: false,
      icon: 'overclock',
      previewKind: 'overclock',
      command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: 1, kind: 'overclock' },
    },
  ],
};

function GearGeomIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

const NOOP = () => {};

export function HudSettingsModal({ onClose }: HudSettingsModalProps) {
  const [scale, setScale] = useState<number>(() => getUiSettings().hudButtonScale);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('combat');

  // Interactive preview state so player can test live taps at real size
  const [previewAutoFire, setPreviewAutoFire] = useState(false);
  const [previewWeaponIdx, setPreviewWeaponIdx] = useState<0 | 1>(0);
  const [previewBmShopOpen, setPreviewBmShopOpen] = useState(false);
  const [previewPockets, setPreviewPockets] = useState<[BmItemId | null, BmItemId | null]>([
    'blood_grenade',
    'black_heart_syringe',
  ]);
  const [previewRoomBuildOpen, setPreviewRoomBuildOpen] = useState(false);
  const [previewBmPayCurrency, setPreviewBmPayCurrency] = useState<BlackMarketCurrency>('cash');

  const scalePct = Math.round(scale * 100);
  const isDefaultScale = Math.abs(scale - HUD_BTN_SCALE_DEFAULT) < 0.005;

  const updateScale = (next: number) => {
    const updated = setHudButtonScale(next);
    setScale(updated.hudButtonScale);
  };

  const handleStep = (delta: number) => {
    updateScale(clampHudButtonScale(scale + delta));
  };

  const handleReset = () => {
    const reset = resetUiSettings();
    setScale(reset.hudButtonScale);
  };

  const activeWeaponId: WeaponId = previewWeaponIdx === 0 ? 'shotgun' : 'rifle';
  const secondaryWeaponId: WeaponId = previewWeaponIdx === 0 ? 'rifle' : 'shotgun';

  const previewRoomQuickPanel: RoomQuickPanelData | null = useMemo(
    () =>
      previewRoomBuildOpen
        ? null
        : {
            isInBed: false,
            doorLv: 2,
            doorCost: 45,
            doorUpgradeEmeraldCost: 0,
            doorHp: 140,
            doorMaxHp: 180,
            doorBroken: false,
            canUpgradeDoor: true,
            showEmergencyRepair: true,
            canEmergencyRepair: true,
            doorBraceWindow: false,
            repairActive: false,
            repairCd: 0,
            bedLv: 2,
            bedCost: 35,
            canUpgradeBed: true,
            gunLv: 2,
            gunCost: 50,
            canUpgradeGun: true,
            emptySlotIdx: 1,
            builtSlotCount: 1,
            unlockedSlotCount: 4,
            bmAccountUnlocked: true,
            bmUnlocked: true,
            bmUnlockCost: 60,
            bmShopOpen: false,
            onOpenQuickBuild: () => setPreviewRoomBuildOpen(true),
            onToggleBmShop: () => setPreviewMode('combat'),
          },
    [previewRoomBuildOpen],
  );

  return (
    <div
      data-testid="hud-settings-modal"
      role="dialog"
      aria-modal="true"
      aria-label="HUD Button Size Settings"
      className="absolute inset-0 z-50 flex flex-col justify-between bg-[#050811]/95 text-slate-100 overflow-hidden"
    >
      {/* TOP CONTROL PANEL: Slider, -/+ Fine Step, Reset 100%, Preview Mode Toggle */}
      <div className="shrink-0 w-full px-3 pt-2.5 pb-2.5 bg-[#090f1d] border-b border-white/12 shadow-[0_8px_24px_rgba(0,0,0,0.7)] flex flex-col gap-2.5 z-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-300 flex items-center justify-center shrink-0">
              <GearGeomIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black tracking-wide uppercase text-white leading-none">
                HUD Button Size
              </h2>
              <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">
                Adjust thumb controls · Live 1:1 preview below
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="hud-settings-close-btn"
            aria-label="Close HUD Settings"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/14 text-slate-200 text-sm font-black flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Scale Readout + Slider + -/+ Step Controls + Reset 100% */}
        <div className="rounded-xl bg-[#060b16] border border-white/10 p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Scale
              </span>
              <span
                data-testid="hud-scale-readout"
                className="text-base font-black font-mono-num tabular-nums text-sky-300 leading-none"
              >
                {scalePct}%
              </span>
            </div>

            <button
              type="button"
              data-testid="hud-scale-reset-btn"
              disabled={isDefaultScale}
              onClick={handleReset}
              className={`min-h-[32px] px-2.5 rounded-lg border text-[10px] font-extrabold tracking-wide uppercase transition-transform cursor-pointer active:scale-95 ${
                isDefaultScale
                  ? 'bg-slate-900/70 border-white/10 text-slate-500 opacity-50 cursor-not-allowed'
                  : 'bg-[#101c33] border-sky-400/50 text-sky-200 hover:border-sky-300'
              }`}
            >
              Reset 100%
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="hud-scale-dec-btn"
              aria-label="Decrease HUD Button Size by 5%"
              disabled={scale <= HUD_BTN_SCALE_MIN + 0.001}
              onClick={() => handleStep(-HUD_BTN_SCALE_STEP)}
              className="w-10 h-10 rounded-lg border border-white/14 bg-[#0d172b] hover:border-sky-400/60 text-base font-black text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed"
            >
              −
            </button>

            <div className="flex-1 flex flex-col gap-1 min-w-0">
              <input
                type="range"
                data-testid="hud-scale-slider"
                aria-label="HUD Button Size Percentage"
                min={HUD_BTN_SCALE_MIN}
                max={HUD_BTN_SCALE_MAX}
                step={HUD_BTN_SCALE_STEP}
                value={scale}
                onChange={(e) => updateScale(parseFloat(e.target.value))}
                className="w-full h-2 accent-sky-400 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[9px] font-bold font-mono-num tabular-nums text-slate-500 px-0.5">
                <span>80%</span>
                <span>100%</span>
                <span>125%</span>
              </div>
            </div>

            <button
              type="button"
              data-testid="hud-scale-inc-btn"
              aria-label="Increase HUD Button Size by 5%"
              disabled={scale >= HUD_BTN_SCALE_MAX - 0.001}
              onClick={() => handleStep(HUD_BTN_SCALE_STEP)}
              className="w-10 h-10 rounded-lg border border-white/14 bg-[#0d172b] hover:border-sky-400/60 text-base font-black text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>
        </div>

        {/* Preview Mode Toggle: Combat Controls / Room Drawer */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#060b16] border border-white/10">
          <button
            type="button"
            data-testid="preview-mode-combat-btn"
            aria-pressed={previewMode === 'combat'}
            onClick={() => setPreviewMode('combat')}
            className={`min-h-[36px] px-2 rounded-lg text-[10.5px] font-black tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap ${
              previewMode === 'combat'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Combat Controls
          </button>
          <button
            type="button"
            data-testid="preview-mode-room-btn"
            aria-pressed={previewMode === 'room'}
            onClick={() => {
              setPreviewRoomBuildOpen(false);
              setPreviewMode('room');
            }}
            className={`min-h-[36px] px-2 rounded-lg text-[10.5px] font-black tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap ${
              previewMode === 'room'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Room Drawer
          </button>
        </div>
      </div>

      {/* BOTTOM SECTION: TRUE 1:1 FULL-WIDTH LIVE IN-GAME CANVAS BACKDROP & THUMB PREVIEW */}
      <div
        data-testid="hud-live-preview-stage"
        className="relative flex-1 min-h-0 w-full flex flex-col justify-between overflow-hidden bg-[#060a13]"
      >
        {/* Realistic Dark Mansion/Forest Floor Backdrop (2.5D tile ambiance) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 38%, rgba(56,189,248,0.14) 0%, rgba(15,23,42,0.55) 45%, rgba(3,5,10,0.96) 90%), linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 36px 36px, 36px 36px',
          }}
        />

        {/* Subtle room silhouette & survivor halo ambiance so backdrop feels like actual match */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-6 bottom-28 rounded-2xl border border-slate-700/35 bg-[#0b1322]/35"
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-sky-300/80 ring-8 ring-sky-400/15 shadow-[0_0_28px_rgba(56,189,248,0.45)]" />
        </div>

        {/* Non-intrusive top caption of preview canvas */}
        <div className="relative z-10 flex items-center justify-between px-3 pt-2.5 pointer-events-none">
          <span className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-300/80">
            1:1 Live Thumb Preview
          </span>
          <span className="text-[10px] font-bold font-mono-num text-slate-400">
            {previewMode === 'combat'
              ? previewAutoFire
                ? 'AUTO MODE'
                : 'MANUAL · DODGE + FIRE'
              : previewRoomBuildOpen
                ? 'BUILD PICKER (5)'
                : 'ROOM QUICK BAR'}
          </span>
        </div>

        {/* EDGE-TO-EDGE FULL-WIDTH BOTTOM DOCK (Exact p-2 match with GameHud.tsx) */}
        <div className="relative z-10 w-full p-2 flex flex-col gap-1.5 min-w-0">
          {previewMode === 'combat' ? (
            <CombatControlsCluster
              isAutoFire={previewAutoFire}
              hasManualWeapon={true}
              canFireShotgun={true}
              dodgeCd={0}
              dodgeMaxCd={1.8}
              incomingThreat={false}
              perfectBuffT={0}
              shotgunCd={0}
              monsterNearDoor={false}
              zombieInRange={false}
              activeWeaponId={activeWeaponId}
              secondaryWeaponId={secondaryWeaponId}
              canSwapWeapon={true}
              rouletteAmmoLeft={6}
              rouletteCylinderSize={6}
              flamethrowerFuelState="ok"
              whipLatched={false}
              pocketSlot0={previewPockets[0]}
              pocketSlot1={previewPockets[1]}
              bmAccountUnlocked={true}
              bmUnlocked={true}
              bmUnlockCost={60}
              bmShopOpen={previewBmShopOpen}
              canAffordBmUnlock={true}
              syringeBuffActive={false}
              allSeeingActive={false}
              onDodge={NOOP}
              onToggleFireMode={() => setPreviewAutoFire((prev) => !prev)}
              onFireShotgun={NOOP}
              onSetManualFireHeld={NOOP}
              onSwapWeapon={() => setPreviewWeaponIdx((prev) => (prev === 0 ? 1 : 0))}
              onUsePocketSlot={(slot) =>
                setPreviewPockets((prev) => {
                  const next: [BmItemId | null, BmItemId | null] = [prev[0], prev[1]];
                  next[slot] = next[slot]
                    ? null
                    : slot === 0
                      ? 'blood_grenade'
                      : 'black_heart_syringe';
                  return next;
                })
              }
              onToggleBmShop={() => setPreviewBmShopOpen((prev) => !prev)}
            />
          ) : (
            <BottomContextDrawer
              drawer={previewRoomBuildOpen ? PREVIEW_BUILD5_DRAWER : null}
              drawerKey={previewRoomBuildOpen ? 'preview-build5' : 'preview-room'}
              roomQuickPanel={previewRoomQuickPanel}
              canBuildBlackMarketLv1={true}
              survDoorMaxed={false}
              survBedMaxed={false}
              bmLevel={1}
              bmEmeraldsExchanged={0}
              bmPayCurrency={previewBmPayCurrency}
              onChangeBmPayCurrency={setPreviewBmPayCurrency}
              onBlackMarketUpgrade={NOOP}
              onBlackMarketExchangeEmerald={NOOP}
              onBlackMarketBuyItem={NOOP}
              onDispatch={() => setPreviewRoomBuildOpen(false)}
              onCloseDrawer={() => setPreviewRoomBuildOpen(false)}
              onPreviewBuildKind={NOOP}
            />
          )}
        </div>
      </div>
    </div>
  );
}
