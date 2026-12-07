import { Config } from './config';
import { getOrthogonalSlotIndices, getSlotOverclockBonus } from './engine';
import { getNearestForestGate, isPointInForest } from './worldGeometry';
import type {
  ActiveBearTrap, ActiveBloodGrenade, ActiveFlareZone, ActiveSoundDecoy,
  BloodBaitOrb, BloodBaitState, BuildingKind, CameraState, DrawerTarget, FloatingText, GameMode, GamePhase,
  JoystickState, LootCrate, MireAcidPool, Monster, MonsterAfterimage, NightfallAlert, Particle, Projectile,
  Role, Room, Shockwave, SlashArc, Survivor, WoodlandZombie, WoodsEmerald, Zone2Monster,
} from './types';

export interface CameraFrustum { minX: number; maxX: number; minY: number; maxY: number; }
export interface HorrorLightRig { lightScale: number; }
export const isCircleInFrustum = (x: number, y: number, r: number, f: CameraFrustum): boolean =>
  x + r >= f.minX && x - r <= f.maxX && y + r >= f.minY && y - r <= f.maxY;
export const isRectInFrustum = (x: number, y: number, w: number, h: number, f: CameraFrustum): boolean =>
  x + w >= f.minX && x <= f.maxX && y + h >= f.minY && y <= f.maxY;
export const createHorrorLightRig = (lightScale = 0.35): HorrorLightRig => ({ lightScale });
export const createViewportVignettes = (_ctx: CanvasRenderingContext2D): { vignetteGradient: CanvasGradient | null; dangerVignetteGradient: CanvasGradient | null } =>
  ({ vignetteGradient: null, dangerVignetteGradient: null });

export function drawScoutViewfinder(ctx: CanvasRenderingContext2D): void {
  const m = 14, len = 18, w = Config.VIEW_W, h = Config.VIEW_H;
  ctx.strokeStyle = '#f5b942'; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
  ctx.moveTo(w - m - len, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + len);
  ctx.moveTo(m, h - m - len); ctx.lineTo(m, h - m); ctx.lineTo(m + len, h - m);
  ctx.moveTo(w - m - len, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - len);
  ctx.stroke();
}

export function drawVirtualJoystick(ctx: CanvasRenderingContext2D, joy: JoystickState): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(joy.sx, joy.sy, 38, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(joy.cx, joy.cy, 15, 0, 6.283); ctx.stroke();
}

export function drawSummoningCircleVfx(ctx: CanvasRenderingContext2D, _t: number, _mode: GameMode, _phase: GamePhase, _pt: number, f: CameraFrustum): void {
  if (!isCircleInFrustum(Config.CENTER_X, Config.CENTER_Y, Config.CIRCLE_R, f)) return;
  ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(Config.CENTER_X, Config.CENTER_Y, Config.CIRCLE_R - 4, 0, 6.283); ctx.stroke();
}

export function drawRoomOverlays(
  ctx: CanvasRenderingContext2D, rooms: readonly Room[], t: number, mode: GameMode, playerRole: Role,
  pSurv: Survivor | null | undefined, selTarget: DrawerTarget | null, previewKind: BuildingKind | null, f: CameraFrustum,
): void {
  const pRid = pSurv ? pSurv.roomId : null, selIdx = selTarget?.type === 'slot' ? selTarget.idx : -1;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);
  ctx.lineWidth = 1;
  for (const r of rooms) {
    if (!isRectInFrustum(r.x, r.y, r.w, r.h, f)) continue;
    const isMine = r.id === pRid;
    const previewSet = new Set<number>(isMine && selIdx >= 0 && (previewKind === 'overclock' || r.slots[selIdx]?.building?.kind === 'overclock') ? getOrthogonalSlotIndices(selIdx) : []);
    for (let i = 0; i < r.slots.length; i++) {
      const sl = r.slots[i], sel = isMine && selIdx === i, syn = isMine && previewSet.has(i), boost = isMine ? getSlotOverclockBonus(r, i, true) : 0;
      const unlockFlash = sl.unlockFlash ?? 0;
      if (unlockFlash > 0) {
        const exp = (1 - unlockFlash) * 14;
        ctx.save();
        ctx.fillStyle = `rgba(52, 211, 153, ${(unlockFlash * 0.42).toFixed(3)})`;
        ctx.fillRect(sl.x - 18 - exp * 0.3, sl.y - 18 - exp * 0.3, 36 + exp * 0.6, 36 + exp * 0.6);
        ctx.strokeStyle = `rgba(167, 243, 208, ${Math.min(1, unlockFlash * 1.15).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(sl.x - 18 - exp, sl.y - 18 - exp, 36 + exp * 2, 36 + exp * 2);
        ctx.restore();
      }
      if (sl.locked) {
        const s = isMine ? 18 : 15;
        const cost = sl.unlockCost ?? Config.SLOT_UNLOCK_EMERALD_COST;
        ctx.save();
        ctx.fillStyle = sel ? 'rgba(16, 185, 129, 0.28)' : isMine ? `rgba(6, 78, 59, ${(0.34 + pulse * 0.08).toFixed(3)})` : 'rgba(6, 78, 59, 0.22)';
        ctx.fillRect(sl.x - s, sl.y - s, s * 2, s * 2);
        ctx.strokeStyle = sel ? '#6ee7b7' : isMine ? `rgba(52, 211, 153, ${(0.72 + pulse * 0.22).toFixed(3)})` : 'rgba(52, 211, 153, 0.38)';
        ctx.lineWidth = sel ? 2 : isMine ? 1.4 : 1;
        ctx.strokeRect(sl.x - s, sl.y - s, s * 2, s * 2);

        // Crisp emerald-tinted padlock icon
        const lockCenterY = isMine ? sl.y - 4.5 : sl.y - 2.5;
        const bodyW = isMine ? 11 : 9;
        const bodyH = isMine ? 8.5 : 7;
        const shackleR = isMine ? 3.8 : 3.0;
        ctx.strokeStyle = isMine ? '#a7f3d0' : '#6ee7b7';
        ctx.lineWidth = isMine ? 1.7 : 1.3;
        ctx.beginPath();
        ctx.arc(sl.x, lockCenterY - bodyH * 0.42, shackleR, Math.PI, 0);
        ctx.stroke();

        ctx.fillStyle = isMine ? '#10b981' : '#059669';
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 1;
        ctx.fillRect(sl.x - bodyW / 2, lockCenterY - bodyH * 0.42, bodyW, bodyH);
        ctx.strokeRect(sl.x - bodyW / 2, lockCenterY - bodyH * 0.42, bodyW, bodyH);

        // Keyhole dot + slit
        ctx.fillStyle = '#022c22';
        ctx.beginPath();
        ctx.arc(sl.x, lockCenterY - 0.5, isMine ? 1.4 : 1.1, 0, 6.283);
        ctx.fill();
        ctx.fillRect(sl.x - 0.7, lockCenterY, 1.4, isMine ? 2.6 : 2.0);

        // Crisp Emerald unlock cost label along bottom of slot (readable on 9:16 mobile)
        if (isMine || r.ownerId === null) {
          ctx.fillStyle = 'rgba(2, 44, 34, 0.84)';
          ctx.fillRect(sl.x - s + 2, sl.y + s - 12, s * 2 - 4, 10.5);
          const gemX = sl.x - 5.5;
          const gemY = sl.y + s - 6.8;
          ctx.fillStyle = '#34d399';
          ctx.strokeStyle = '#d1fae5';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(gemX, gemY - 3.6);
          ctx.lineTo(gemX + 3.2, gemY);
          ctx.lineTo(gemX, gemY + 3.6);
          ctx.lineTo(gemX - 3.2, gemY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ecfdf5';
          ctx.font = 'bold 9.5px monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${cost}`, gemX + 5.2, gemY + 0.5);
        }
        ctx.restore();
      } else if (!sl.building) {
        const s = isMine ? 18 : 14;
        ctx.strokeStyle = sel ? '#38bdf8' : syn || boost > 0 ? '#fde047' : isMine ? 'rgba(251,191,36,0.5)' : 'rgba(255,255,255,0.18)';
        ctx.strokeRect(sl.x - s, sl.y - s, s * 2, s * 2);
        if (isMine) { ctx.fillStyle = sel ? '#38bdf8' : '#cbd5e1'; ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(boost > 0 ? '+⚡' : '+', sl.x, sl.y); }
      } else if (sel || syn) { ctx.strokeStyle = syn ? '#fde047' : '#38bdf8'; ctx.strokeRect(sl.x - 19, sl.y - 19, 38, 38); }
    }
    if (mode === 'PLAYING' && playerRole === 'survivor' && pRid === null && r.ownerId === null) {
      ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(r.x + 12, r.y + 12, r.w - 24, r.h - 24);
      ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('CLAIM ROOM', r.x + r.w / 2, r.y + r.h / 2);
    }
  }
}

export function drawTurretMuzzleFlash(ctx: CanvasRenderingContext2D, ox: number, oy: number, angle: number, laser: boolean, _muzzleT: number): void {
  ctx.strokeStyle = laser ? '#7dd3fc' : '#fde047'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(angle) * 20, oy + Math.sin(angle) * 20); ctx.stroke();
}

export function drawMonsterAfterimages(ctx: CanvasRenderingContext2D, afterimages: readonly MonsterAfterimage[]): void {
  ctx.strokeStyle = 'rgba(168,85,247,0.45)'; ctx.lineWidth = 1;
  for (const ai of afterimages) { ctx.beginPath(); ctx.ellipse(ai.x, ai.y - 16, 15, 20, 0, 0, 6.283); ctx.stroke(); }
}

export function drawMonsterAuras(ctx: CanvasRenderingContext2D, m: Monster, mx: number, my: number, sc: number, _t: number, charge: number): void {
  ctx.lineWidth = 1;
  if (m.slowT > 0) { ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(mx, my + 10, 26 * sc, 11 * sc, 0, 0, 6.283); ctx.stroke(); }
  if (m.skills.frenzy.act > 0 || charge > 0) { ctx.strokeStyle = m.skills.frenzy.act > 0 ? '#fb923c' : '#f43f5e'; ctx.beginPath(); ctx.arc(mx, my - 14, (32 + charge * 10) * sc, 0, 6.283); ctx.stroke(); }
}

export function drawMonsterSpritePrepLabel(ctx: CanvasRenderingContext2D, mx: number, my: number, sc: number, pt: number): void {
  const secs = Math.max(1, Math.ceil(pt));
  ctx.fillStyle = secs <= 5 ? '#ff4d6d' : '#fda4af'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(`FREE IN ${secs}s`, mx, my - 64 * sc);
}

export function drawMonsterFallbackPrepLabel(ctx: CanvasRenderingContext2D, pt: number): void {
  const secs = Math.max(1, Math.ceil(pt));
  ctx.fillStyle = secs <= 5 ? '#ff4d6d' : '#fda4af'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(`FREE IN ${secs}s`, 0, -44);
}

export function drawCombatFX(
  ctx: CanvasRenderingContext2D, _t: number, rooms: readonly Room[], shockwaves: readonly Shockwave[],
  slashArcs: readonly SlashArc[], projectiles: readonly Projectile[], _particles: readonly Particle[],
  floats: readonly FloatingText[], f: CameraFrustum,
): void {
  ctx.lineWidth = 1;
  for (const r of rooms) {
    if (!isRectInFrustum(r.x - 240, r.y - 240, r.w + 480, r.h + 480, f)) continue;
    for (const sl of r.slots) {
      const b = sl.building;
      if (!b || b.beamT <= 0 || (b.kind !== 'frost' && b.kind !== 'drone')) continue;
      ctx.strokeStyle = b.kind === 'frost' ? '#38bdf8' : '#22d3ee'; ctx.beginPath(); ctx.moveTo(sl.x, sl.y - 10); ctx.lineTo(b.beamTx, b.beamTy); ctx.stroke();
    }
  }
  for (const w of shockwaves) if (isCircleInFrustum(w.x, w.y, w.maxR, f)) { ctx.strokeStyle = w.col; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.283); ctx.stroke(); }
  for (const s of slashArcs) if (isCircleInFrustum(s.x, s.y, 34, f)) { ctx.strokeStyle = '#ff2a55'; ctx.beginPath(); ctx.arc(s.x, s.y, 24, s.ang - 0.9, s.ang + 0.9); ctx.stroke(); }
  for (const p of projectiles) if (isCircleInFrustum(p.x, p.y, 20, f)) {
    ctx.strokeStyle = p.col; ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = p.col; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  for (const fl of floats) if (isCircleInFrustum(fl.x, fl.y, 48, f)) { ctx.fillStyle = fl.col; ctx.fillText(fl.txt, fl.x, fl.y); }
}

export function drawBloodBaitVfx(ctx: CanvasRenderingContext2D, _t: number, rooms: readonly Room[], orbs: readonly BloodBaitOrb[], bait: BloodBaitState, f: CameraFrustum): void {
  ctx.lineWidth = 1;
  if (bait.roomId !== null && bait.timer > 0) {
    const rm = rooms[bait.roomId];
    if (rm && isRectInFrustum(rm.x, rm.y, rm.w, rm.h, f)) {
      ctx.strokeStyle = '#f43f5e'; ctx.strokeRect(rm.x - 2, rm.y - 2, rm.w + 4, rm.h + 4);
      ctx.fillStyle = '#ffe4e6'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(`BAIT ${Math.ceil(bait.timer)}s`, rm.x + rm.w / 2, rm.y + rm.h / 2);
    }
  }
  for (const orb of orbs) {
    const oy = orb.y - Math.sin(Math.min(1, orb.t / Math.max(0.05, orb.duration)) * Math.PI) * 95;
    if (isCircleInFrustum(orb.x, oy, 20, f)) { ctx.strokeStyle = '#fb7185'; ctx.beginPath(); ctx.arc(orb.x, oy, 6, 0, 6.283); ctx.stroke(); }
  }
}

export function drawHorrorLighting(
  _ctx: CanvasRenderingContext2D, _rig: HorrorLightRig, _cam: CameraState, _f: CameraFrustum, _sx: number, _sy: number,
  _t: number, _phase: GamePhase, _dark: number, _rooms: readonly Room[], _crates: readonly LootCrate[], _emeralds: readonly WoodsEmerald[],
  _survs: readonly Survivor[], _projs: readonly Projectile[], _m: Monster | null, _hasSprite: boolean,
): void {}

export function drawHorrorScreenOverlays(
  ctx: CanvasRenderingContext2D, mode: GameMode, phase: GamePhase, phaseTimer: number, _t: number, playerRole: Role,
  _danger: number, _doorFlash: number, alert: NightfallAlert | null, _vig: CanvasGradient | null, _dVig: CanvasGradient | null,
  _m: Monster | null, pSurv: Survivor | null, inOwnRoom: boolean, rooms: readonly Room[], cam: CameraState,
): void {
  if (alert && alert.timer > 0) { ctx.fillStyle = '#fff1f2'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.fillText(alert.title, Config.VIEW_W / 2, Config.VIEW_H * 0.36); }
  if (mode !== 'PLAYING' || playerRole !== 'survivor' || !pSurv?.alive || pSurv.roomId === null || inOwnRoom) return;
  const rm = rooms[pSurv.roomId], isPanic = (phase === 'PREP' || phase === 'DAY') && phaseTimer <= Config.EXTRACTION_PANIC_SEC;
  const inForest = isPointInForest(pSurv.x, pSurv.y);
  if (!rm || (!isPanic && pSurv.carriedLoot <= 0 && !inForest)) return;
  const gate = inForest ? getNearestForestGate(pSurv.x, pSurv.y) : null;
  const targetX = gate ? gate.x : rm.door.x;
  const targetY = gate ? gate.y : rm.door.y;
  const ang = Math.atan2(targetY - pSurv.y, targetX - pSurv.x);
  ctx.save(); ctx.translate((pSurv.x - cam.x) * cam.zoom + Config.VIEW_W / 2 + Math.cos(ang) * 30, (pSurv.y - cam.y) * cam.zoom + Config.VIEW_H / 2 - 10 + Math.sin(ang) * 30);
  ctx.rotate(ang); ctx.strokeStyle = isPanic ? '#fb7185' : '#fde047'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.stroke(); ctx.restore();
}

export function drawScreenEdgeSosIndicators(
  ctx: CanvasRenderingContext2D,
  mode: GameMode,
  t: number,
  pSurv: Survivor | null | undefined,
  rooms: readonly Room[],
  cam: CameraState,
): void {
  if (mode !== 'PLAYING' || !pSurv?.alive) return;
  const vw = Config.VIEW_W;
  const vh = Config.VIEW_H;
  const cx = vw * 0.5;
  const cy = vh * 0.5;
  const minX = 24;
  const maxX = vw - 24;
  const minY = 104;
  const maxY = vh - 112;

  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    const sosT = r.sosActiveT ?? 0;
    if (sosT <= 0 || r.doorBroken || r.isRuined || r.ownerId === null || r.id === pSurv.roomId) {
      continue;
    }

    const rx = r.x + r.w * 0.5;
    const ry = r.y + r.h * 0.5;
    const sx = (rx - cam.x) * cam.zoom + cx;
    const sy = (ry - cam.y) * cam.zoom + cy;

    if (sx >= minX + 18 && sx <= maxX - 18 && sy >= minY + 18 && sy <= maxY - 18) {
      continue;
    }

    const dx = sx - cx;
    const dy = sy - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;
    const ux = dx / dist;
    const uy = dy / dist;

    let tEdge = Infinity;
    if (ux > 1e-4) tEdge = Math.min(tEdge, (maxX - cx) / ux);
    else if (ux < -1e-4) tEdge = Math.min(tEdge, (minX - cx) / ux);
    if (uy > 1e-4) tEdge = Math.min(tEdge, (maxY - cy) / uy);
    else if (uy < -1e-4) tEdge = Math.min(tEdge, (minY - cy) / uy);
    if (!Number.isFinite(tEdge)) continue;

    const ix = cx + ux * tEdge;
    const iy = cy + uy * tEdge;
    const ang = Math.atan2(dy, dx);

    const fadeTail = Math.min(1, sosT / 0.85);
    const pulse = 0.52 + 0.38 * Math.sin(t * 7.5 + i * 1.1);
    const alpha = Math.max(0.16, Math.min(0.88, fadeTail * pulse));

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(225, 29, 72, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, 6.283);
    ctx.fill();

    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2.2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const lx = ix - ux * 19;
    const ly = iy - uy * 19 + 3;
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090d16';
    ctx.fillText('SOS', lx + 0.8, ly + 0.8);
    ctx.fillStyle = '#fecdd3';
    ctx.fillText('SOS', lx, ly);

    ctx.restore();
  }
}

const VFX_TWO_PI = 6.2831853;
const VFX_DASH_6_5: number[] = [6, 5];

function drawCurseRootRunes(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  const pulse = 0.55 + 0.45 * Math.sin(t * 9);
  ctx.save();
  ctx.strokeStyle = `rgba(192, 132, 252, ${(0.55 + pulse * 0.35).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r + 6, 0, VFX_TWO_PI);
  ctx.stroke();

  // 4 rotating purple rune diamonds + serrated iron jaws clamping feet
  ctx.fillStyle = '#e879f9';
  for (let k = 0; k < 4; k++) {
    const a = t * 2.2 + (k * Math.PI) / 2;
    const rx = x + Math.cos(a) * (r + 7);
    const ry = y + Math.sin(a) * (r + 7);
    ctx.beginPath();
    ctx.moveTo(rx, ry - 3.2);
    ctx.lineTo(rx + 2.8, ry);
    ctx.lineTo(rx, ry + 3.2);
    ctx.lineTo(rx - 2.8, ry);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y + 3, r * 0.72, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.restore();
}

function drawBurningEmbersAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, seed: number): void {
  ctx.save();
  for (let k = 0; k < 4; k++) {
    const phase = (t * 2.6 + seed * 0.73 + k * 0.25) % 1;
    const ang = seed * 1.9 + k * 1.57 + Math.sin(t * 6 + k) * 0.35;
    const ex = x + Math.cos(ang) * (r * 0.58 * (1 - phase * 0.4));
    const ey = y + Math.sin(ang) * (r * 0.38) - phase * (r + 14);
    const sz = Math.max(1.2, (1 - phase) * 3.2);
    ctx.globalAlpha = Math.max(0.12, 1 - phase);
    ctx.fillStyle = k % 2 === 0 ? '#fb923c' : '#fde047';
    ctx.fillRect(ex - sz * 0.5, ey - sz * 0.5, sz, sz);
  }
  ctx.restore();
}

/**
 * Renders bubbling neon-green acid pools spat by Mire Spitters in Zone 2.
 */
export function drawZone2AcidPools(
  ctx: CanvasRenderingContext2D,
  pools: readonly MireAcidPool[],
  t: number,
  f: CameraFrustum,
): void {
  for (let i = 0; i < pools.length; i++) {
    const p = pools[i];
    if (!isCircleInFrustum(p.x, p.y, p.radius + 8, f)) continue;
    const fade = Math.min(1, p.timer / 1.0);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5.4 + p.id * 1.3);

    ctx.save();
    ctx.globalAlpha = fade;
    // Outer dark caustic slime stain
    ctx.fillStyle = 'rgba(77, 124, 15, 0.36)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, VFX_TWO_PI);
    ctx.fill();

    // Inner bright neon-green acid core
    ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * (0.72 + pulse * 0.06), 0, VFX_TWO_PI);
    ctx.fill();

    ctx.strokeStyle = 'rgba(190, 242, 100, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius - 1, 0, VFX_TWO_PI);
    ctx.stroke();

    // Animated bubbling caustic pockets
    for (let b = 0; b < 4; b++) {
      const bp = (t * 1.5 + p.id * 0.41 + b * 0.27) % 1;
      const ba = p.id * 1.7 + b * 1.62;
      const bd = p.radius * (0.24 + (b % 3) * 0.2);
      const bx = p.x + Math.cos(ba) * bd;
      const by = p.y + Math.sin(ba) * bd;
      const br = 2 + bp * 4.5;
      ctx.strokeStyle = `rgba(217, 249, 157, ${(1 - bp).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, VFX_TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Renders all 4 Zone 2 Deep Forest monsters (Hollow Lancer, Lantern Wraith, Iron Butcher,
 * Mire Spitter) and the Lv.30 East Mini-Boss with distinct silhouettes and clear telegraphs.
 */
export function drawZone2Monsters(
  ctx: CanvasRenderingContext2D,
  monsters: readonly Zone2Monster[],
  t: number,
  f: CameraFrustum,
  isInClearVision: (wx: number, wy: number) => boolean,
): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 8.5);
  for (let i = 0; i < monsters.length; i++) {
    const m = monsters[i];
    if (!m.alive) continue;
    const cullR = Math.max(m.radius + 70, m.telegraphLen + 40);
    if (!isCircleInFrustum(m.x, m.y, cullR, f)) continue;
    const visible = isInClearVision(m.x, m.y) || m.state === 'TELEGRAPH' || m.state === 'ATTACK';
    if (!visible) continue;

    const r = m.radius;
    const isHit = m.hitT > 0;
    const isTelegraph = m.state === 'TELEGRAPH';
    const isAttack = m.state === 'ATTACK';
    const isVuln = m.state === 'VULNERABLE' || m.stunT > 0;
    const teleP =
      isTelegraph && m.stateMaxT > 0
        ? Math.max(0, Math.min(1, 1 - m.stateT / m.stateMaxT))
        : 0;
    const heading = m.telegraphAngle || (m.facing >= 0 ? 0 : Math.PI);

    // 1. Pre-body Combat Telegraphs (drawn cleanly beneath silhouette)
    if (m.kind === 'hollow_lancer' && isTelegraph) {
      const len = m.telegraphLen || 280;
      const ex = m.x + Math.cos(heading) * len;
      const ey = m.y + Math.sin(heading) * len;
      ctx.save();
      // Wide danger corridor
      ctx.strokeStyle = `rgba(239, 68, 68, ${(0.18 + teleP * 0.24).toFixed(2)})`;
      ctx.lineWidth = 22 - teleP * 6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Razor crimson laser sightline
      ctx.strokeStyle = teleP > 0.72 ? '#fff1f2' : '#ff1744';
      ctx.lineWidth = teleP > 0.72 ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Pulsing arrowhead at tip
      ctx.translate(ex, ey);
      ctx.rotate(heading);
      ctx.fillStyle = '#ff1744';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (m.kind === 'hollow_lancer' && isAttack) {
      // Rocket spear afterburner trail
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - Math.cos(heading) * 62, m.y - Math.sin(heading) * 62);
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - Math.cos(heading) * 44, m.y - Math.sin(heading) * 44);
      ctx.stroke();
      ctx.restore();
    } else if (m.kind === 'lantern_wraith' && isTelegraph) {
      // Pulsing purple teleport arrival ring behind player
      const tx = m.telegraphX;
      const ty = m.telegraphY;
      ctx.save();
      ctx.fillStyle = `rgba(168, 85, 247, ${(0.12 + teleP * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(tx, ty, 24, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.strokeStyle = teleP > 0.7 ? '#f5d0fe' : '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tx, ty, 28 - teleP * 12, 0, VFX_TWO_PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash(VFX_DASH_6_5);
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    } else if (m.kind === 'iron_butcher') {
      // Dragging chain links (ambient or telegraph) + active chain hook line
      if (isAttack && m.hookActive) {
        const dx = m.hookX - m.x;
        const dy = m.hookY - m.y;
        const dist = Math.hypot(dx, dy);
        const links = Math.max(2, Math.floor(dist / 12));
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.hookX, m.hookY);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        for (let k = 1; k < links; k++) {
          const u = k / links;
          const lx = m.x + dx * u;
          const ly = m.y + dy * u;
          ctx.beginPath();
          ctx.arc(lx, ly, k % 2 === 0 ? 2.6 : 1.8, 0, VFX_TWO_PI);
          ctx.fill();
        }
        // Barbed iron hook head
        ctx.translate(m.hookX, m.hookY);
        ctx.rotate(heading);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(7, 0);
        ctx.lineTo(1, -8);
        ctx.moveTo(7, 0);
        ctx.lineTo(1, 8);
        ctx.stroke();
        ctx.restore();
      } else if (isTelegraph) {
        const len = m.telegraphLen || 250;
        const ex = m.x + Math.cos(heading) * len;
        const ey = m.y + Math.sin(heading) * len;
        ctx.save();
        ctx.strokeStyle = `rgba(249, 115, 22, ${(0.28 + teleP * 0.45).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -(t * 50);
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.restore();
      } else {
        // Trailing dragging chain links behind Butcher
        const backAng = heading + Math.PI;
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.lineWidth = 2.4;
        for (let k = 1; k <= 4; k++) {
          const wobble = Math.sin(t * 7 + k * 1.1) * 4;
          const cx = m.x + Math.cos(backAng) * (r + k * 7) - Math.sin(backAng) * wobble;
          const cy = m.y + Math.sin(backAng) * (r + k * 7) + Math.cos(backAng) * wobble;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, VFX_TWO_PI);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (m.kind === 'mire_spitter' && isTelegraph) {
      // 3 target landing rings for acid pools
      const offsets = [0, -0.48, 0.48];
      const baseDist = Math.min(185, Math.max(70, Math.hypot(m.telegraphX - m.x, m.telegraphY - m.y)));
      ctx.save();
      ctx.strokeStyle = `rgba(163, 230, 53, ${(0.32 + teleP * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(VFX_DASH_6_5);
      for (let k = 0; k < 3; k++) {
        const a = heading + offsets[k];
        const dist = k === 0 ? baseDist : baseDist * 0.92;
        ctx.beginPath();
        ctx.arc(m.x + Math.cos(a) * dist, m.y + Math.sin(a) * dist, 42 * (0.55 + teleP * 0.45), 0, VFX_TWO_PI);
        ctx.stroke();
      }
      ctx.restore();
    } else if (m.kind === 'east_miniboss' && isTelegraph) {
      // High-telegraph heavy slam circle
      const slamR = m.telegraphLen || 96;
      ctx.save();
      ctx.fillStyle = `rgba(225, 29, 72, ${(0.12 + teleP * 0.2).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.telegraphX, m.telegraphY, slamR, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = `rgba(244, 63, 94, ${(0.2 + teleP * 0.28).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(m.telegraphX, m.telegraphY, Math.max(10, slamR * teleP), 0, VFX_TWO_PI);
      ctx.fill();
      ctx.strokeStyle = teleP > 0.72 ? '#fff1f2' : '#fb7185';
      ctx.lineWidth = teleP > 0.72 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(m.telegraphX, m.telegraphY, slamR, 0, VFX_TWO_PI);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Distinct 2.5D Top-Down Silhouette
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(heading);

    // Contact shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.56)';
    ctx.beginPath();
    ctx.ellipse(-1, 2.5, r * 1.04, r * 1.12, 0, 0, VFX_TWO_PI);
    ctx.fill();

    if (m.kind === 'hollow_lancer') {
      // Obsidian-crimson horned lancer knight + long gleaming rocket lance
      ctx.fillStyle = isHit ? '#ffffff' : '#1f1625';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 0);
      ctx.lineTo(-r * 0.45, -r * 0.95);
      ctx.lineTo(-r * 0.85, 0);
      ctx.lineTo(-r * 0.45, r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Long lance shaft & crimson glowing tip
      ctx.fillStyle = isHit ? '#ffffff' : '#94a3b8';
      ctx.fillRect(-4, r * 0.36, r * 2.15, 3.8);
      ctx.fillStyle = isVuln ? '#facc15' : '#ff1744';
      ctx.beginPath();
      ctx.moveTo(r * 2.15, r * 0.55);
      ctx.lineTo(r * 1.5, r * 0.15);
      ctx.lineTo(r * 1.5, r * 0.95);
      ctx.closePath();
      ctx.fill();

      // Horned skull helm + bright red visor slit
      ctx.fillStyle = isHit ? '#ffffff' : '#0f172a';
      ctx.beginPath();
      ctx.arc(r * 0.18, 0, r * 0.46, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ff1744';
      ctx.fillRect(r * 0.34, -4, 3.5, 8);
    } else if (m.kind === 'lantern_wraith') {
      // Spectral floating tattered cloak
      const bob = Math.sin(t * 4.8 + m.id) * 2.2;
      ctx.translate(0, bob * 0.25);
      ctx.fillStyle = isHit ? '#ffffff' : '#2e1065';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.9, 0);
      ctx.quadraticCurveTo(0, -r * 1.05, -r * 0.95, -r * 0.55);
      ctx.lineTo(-r * 0.65, 0);
      ctx.lineTo(-r * 0.95, r * 0.55);
      ctx.quadraticCurveTo(0, r * 1.05, r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing violet eyes under hood
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(r * 0.38, -3.5, 2, 0, VFX_TWO_PI);
      ctx.arc(r * 0.38, 3.5, 2, 0, VFX_TWO_PI);
      ctx.fill();

      // Floating purple lantern glow held ahead-right (layered alpha circles, zero shadowBlur)
      if (m.lanternActive) {
        const lx = r * 0.92;
        const ly = r * 0.72 + Math.sin(t * 6.2 + m.id) * 2;
        ctx.fillStyle = `rgba(168, 85, 247, ${(0.2 + pulse * 0.14).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(lx, ly, 16 + pulse * 3, 0, VFX_TWO_PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(216, 180, 254, 0.45)';
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, VFX_TWO_PI);
        ctx.fill();
        ctx.fillStyle = '#fdf4ff';
        ctx.beginPath();
        ctx.arc(lx, ly, 3.4, 0, VFX_TWO_PI);
        ctx.fill();
        ctx.strokeStyle = '#7e22ce';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(lx - 4.5, ly - 4.5, 9, 9);
      }
    } else if (m.kind === 'iron_butcher') {
      // Hulking heavy iron-aproned brute
      ctx.fillStyle = isHit ? '#ffffff' : '#334155';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.stroke();

      // Blood-stained iron apron & chained pauldrons
      ctx.fillStyle = isHit ? '#fee2e2' : '#7f1d1d';
      ctx.fillRect(-r * 0.42, -r * 0.65, r * 0.92, r * 1.3);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(-2, -r * 0.82, r * 0.38, 0, VFX_TWO_PI);
      ctx.arc(-2, r * 0.82, r * 0.38, 0, VFX_TWO_PI);
      ctx.fill();

      // Massive butcher cleaver on right hand
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.2;
      ctx.fillRect(r * 0.35, r * 0.52, 16, 7.5);
      ctx.strokeRect(r * 0.35, r * 0.52, 16, 7.5);

      // Slotted iron butcher mask + furnace eyes
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(r * 0.25, 0, r * 0.44, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(r * 0.46, -4.5, 2.8, 3);
      ctx.fillRect(r * 0.46, 1.5, 2.8, 3);
    } else if (m.kind === 'mire_spitter') {
      // Bloated swamp stalker with twin glowing acid sacs (bright neon-green during 1.5x wind-up!)
      const sacsOpen = isTelegraph || m.damageTakenMult > 1.1;
      ctx.fillStyle = isHit ? '#ffffff' : '#1a2e05';
      ctx.strokeStyle = sacsOpen ? '#bef264' : '#4d7c0f';
      ctx.lineWidth = sacsOpen ? 2 : 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 0.85, 0, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.stroke();

      // Twin dorsal acid sacs
      const sacR = sacsOpen ? r * (0.48 + pulse * 0.14) : r * 0.32;
      if (sacsOpen) {
        ctx.fillStyle = `rgba(163, 230, 53, ${(0.28 + pulse * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-r * 0.18, -r * 0.52, sacR + 6, 0, VFX_TWO_PI);
        ctx.arc(-r * 0.18, r * 0.52, sacR + 6, 0, VFX_TWO_PI);
        ctx.fill();
      }
      ctx.fillStyle = sacsOpen ? '#a3e635' : '#65a30d';
      ctx.beginPath();
      ctx.arc(-r * 0.18, -r * 0.52, sacR, 0, VFX_TWO_PI);
      ctx.arc(-r * 0.18, r * 0.52, sacR, 0, VFX_TWO_PI);
      ctx.fill();
      if (sacsOpen) {
        ctx.fillStyle = '#ecfccb';
        ctx.beginPath();
        ctx.arc(-r * 0.15, -r * 0.52, sacR * 0.45, 0, VFX_TWO_PI);
        ctx.arc(-r * 0.15, r * 0.52, sacR * 0.45, 0, VFX_TWO_PI);
        ctx.fill();
      }

      // Snout & neon eyes
      ctx.fillStyle = '#d9f99d';
      ctx.beginPath();
      ctx.arc(r * 0.58, -3.5, 2, 0, VFX_TWO_PI);
      ctx.arc(r * 0.58, 3.5, 2, 0, VFX_TWO_PI);
      ctx.fill();
    } else {
      // Lv.30 East Mini-Boss: Abyssal Warden (imposing crowned juggernaut)
      ctx.fillStyle = isHit ? '#ffffff' : '#18101c';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.02, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.stroke();

      // Crimson-obsidian heavy shoulder horns
      ctx.fillStyle = isHit ? '#ffe4e6' : '#4c0519';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-4, -r * 0.85, r * 0.52, r * 0.34, -0.3, 0, VFX_TWO_PI);
      ctx.ellipse(-4, r * 0.85, r * 0.52, r * 0.34, 0.3, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.stroke();

      // Twin obsidian war-mauls
      ctx.fillStyle = '#334155';
      ctx.fillRect(r * 0.35, -r * 1.05, 16, 8);
      ctx.fillRect(r * 0.35, r * 0.72, 16, 8);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(r * 0.78, -r * 1.05, 5, 8);
      ctx.fillRect(r * 0.78, r * 0.72, 5, 8);

      // Glowing magma chest sigil + crowned helm
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -6);
      ctx.lineTo(r * 0.42, 0);
      ctx.lineTo(r * 0.1, 6);
      ctx.lineTo(-r * 0.2, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(r * 0.26, 0, r * 0.42, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ff1744';
      ctx.beginPath();
      ctx.arc(r * 0.46, -4.5, 2.6, 0, VFX_TWO_PI);
      ctx.arc(r * 0.46, 4.5, 2.6, 0, VFX_TWO_PI);
      ctx.fill();
    }
    ctx.restore();

    // 3. Status Effects (Spear Stuck Sparks / Chain Reel / Bear Trap Root / Burning Embers)
    if (isVuln) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r + 6 + pulse * 3, 0, VFX_TWO_PI);
      ctx.stroke();
      for (let sp = 0; sp < 4; sp++) {
        const a = t * 7.5 + (sp * Math.PI) / 2;
        const sx = m.x + Math.cos(a) * (r + 10);
        const sy = m.y + Math.sin(a) * (r + 10);
        ctx.fillStyle = sp % 2 === 0 ? '#fef08a' : '#fb923c';
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(
        m.kind === 'hollow_lancer' ? 'SPEAR STUCK!' : m.kind === 'iron_butcher' ? 'REELING!' : 'STUNNED!',
        m.x,
        m.y - r - 18,
      );
      ctx.restore();
    } else if (m.kind === 'mire_spitter' && (isTelegraph || m.damageTakenMult > 1.1)) {
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bef264';
      ctx.fillText('1.5x WEAK!', m.x, m.y - r - 18);
    }

    if (m.bearTrapRootT > 0 || m.bearTrapVulnT > 0) {
      drawCurseRootRunes(ctx, m.x, m.y, r, t);
    }
    if (m.burnT > 0) {
      drawBurningEmbersAt(ctx, m.x, m.y, r, t, m.id);
    }

    // 4. Health Bar (imposing Boss Bar for Lv.30 East Mini-Boss; crisp compact bar for regular Zone 2)
    const ratio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
    if (m.isMiniBoss) {
      const bw = 78;
      const bh = 7;
      const bx = m.x - bw * 0.5;
      const by = m.y - r - 22;
      ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
      ctx.fillRect(bx - 2, by - 12, bw + 4, bh + 15);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx - 2, by - 12, bw + 4, bh + 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(bx, by, bw * ratio, bh);
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(bx, by, bw * ratio, 2);
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(`WARDEN ${Math.ceil(m.hp)}/${m.maxHp}`, m.x, by - 3);
    } else {
      const bw = 34;
      const bx = m.x - bw * 0.5;
      const by = m.y - r - 11;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5.5);
      ctx.fillStyle =
        m.kind === 'hollow_lancer'
          ? '#ef4444'
          : m.kind === 'lantern_wraith'
            ? '#c084fc'
            : m.kind === 'iron_butcher'
              ? '#fb923c'
              : '#a3e635';
      ctx.fillRect(bx, by, bw * ratio, 3.5);
    }
  }
}

/**
 * Renders Barbed Whip crimson tether, Flamethrower layered flame cone, Devil's Roulette
 * Blood Bullet barrel recoil flash, and burning enemy ember particles.
 */
export function drawNewWeaponVfx(
  ctx: CanvasRenderingContext2D,
  survivors: readonly Survivor[],
  zombies: readonly WoodlandZombie[],
  monster: Monster | null,
  t: number,
  f: CameraFrustum,
): void {
  // 1. Survivor Active Weapons (Barbed Whip tether, Flamethrower cone, Roulette Blood flash)
  for (let i = 0; i < survivors.length; i++) {
    const s = survivors[i];
    if (!s.alive) continue;

    // Barbed Whip taut crimson-barbed tether line
    if (s.whipLatch) {
      const tx = s.whipLatch.tx;
      const ty = s.whipLatch.ty;
      if (isCircleInFrustum(s.x, s.y, 220, f) || isCircleInFrustum(tx, ty, 60, f)) {
        const dx = tx - s.x;
        const dy = ty - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const ux = dx / dist;
          const uy = dy / dist;
          const px = -uy;
          const py = ux;
          const ramp = Math.min(1, s.whipLatch.holdT / 3.0);

          ctx.save();
          // Crimson outer aura
          ctx.strokeStyle = `rgba(225, 29, 72, ${(0.34 + ramp * 0.3).toFixed(2)})`;
          ctx.lineWidth = 6 + ramp * 3;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Taut core tether
          ctx.strokeStyle = ramp > 0.65 ? '#fff1f2' : '#fb7185';
          ctx.lineWidth = 2.0 + ramp * 1.1;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Alternating jagged crimson barbs along cord
          const barbCount = Math.max(3, Math.floor(dist / 16));
          ctx.strokeStyle = '#ff1744';
          ctx.lineWidth = 1.6;
          for (let b = 1; b < barbCount; b++) {
            const u = b / barbCount;
            const bx = s.x + dx * u;
            const by = s.y + dy * u;
            const side = b % 2 === 0 ? 1 : -1;
            const spike = 4.5 + ramp * 2.5;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + px * spike * side - ux * 3, by + py * spike * side - uy * 3);
            ctx.stroke();
          }

          // Pulsing crimson latch ring around target
          ctx.strokeStyle = '#ff1744';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty, 13 + Math.sin(t * 14) * 2, 0, VFX_TWO_PI);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Flamethrower crisp layered flame cone + drifting embers
    if ((s.flameActiveT ?? 0) > 0 && isCircleInFrustum(s.x, s.y, 155, f)) {
      const fCfg = Config.WEAPONS.flamethrower;
      const ang = s.aimAngle;
      const half = fCfg.coneHalfAngle;
      const range = fCfg.range;
      const flicker = 0.92 + 0.1 * Math.sin(t * 34 + i);
      const ox = s.x + Math.cos(ang) * 10;
      const oy = s.y + Math.sin(ang) * 10;

      ctx.save();
      ctx.translate(ox, oy);
      // Outer orange flame envelope
      ctx.fillStyle = 'rgba(234, 88, 12, 0.30)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range * flicker, ang - half, ang + half);
      ctx.closePath();
      ctx.fill();

      // Mid vibrant flame jet
      ctx.fillStyle = 'rgba(249, 115, 22, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range * 0.78 * (1.03 - (flicker - 0.92)), ang - half * 0.76, ang + half * 0.76);
      ctx.closePath();
      ctx.fill();

      // Inner white-hot yellow core
      ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, range * 0.45 * flicker, ang - half * 0.42, ang + half * 0.42);
      ctx.closePath();
      ctx.fill();

      // Flying ember sparks inside cone
      for (let e = 0; e < 6; e++) {
        const ep = (t * 4.4 + e * 0.17) % 1;
        const ea = ang + (((e % 5) - 2) * 0.18) + Math.sin(t * 18 + e) * 0.06;
        const ed = 16 + ep * (range - 12);
        ctx.fillStyle = e % 2 === 0 ? '#fef08a' : '#fb923c';
        ctx.globalAlpha = 1 - ep;
        ctx.fillRect(Math.cos(ea) * ed - 1.5, Math.sin(ea) * ed - 1.5, 3, 3);
      }
      ctx.restore();
    }

    // Devil's Roulette dramatic crimson recoil flash right after Blood Bullet fires
    if ((s.weaponLockT ?? 0) > 1.24 && isCircleInFrustum(s.x, s.y, 48, f)) {
      const flashP = Math.min(1, ((s.weaponLockT ?? 0) - 1.24) / 0.26);
      const mx = s.x + Math.cos(s.aimAngle) * 14;
      const my = s.y + Math.sin(s.aimAngle) * 14;
      ctx.save();
      ctx.globalAlpha = flashP * 0.85;
      ctx.fillStyle = '#ff1744';
      ctx.beginPath();
      ctx.arc(mx, my, 12 + (1 - flashP) * 12, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5 * flashP, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2. Burning enemy ember particles on burning Zombies & Main Boss
  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    if (!z.alive || (z.burnT ?? 0) <= 0) continue;
    if (!isCircleInFrustum(z.x, z.y, z.radius + 18, f)) continue;
    drawBurningEmbersAt(ctx, z.x, z.y, z.radius, t, z.id);
  }
  if (monster && monster.hp > 0 && monster.burnT > 0 && isCircleInFrustum(monster.x, monster.y, monster.radius + 26, f)) {
    drawBurningEmbersAt(ctx, monster.x, monster.y, monster.radius * 1.15, t, 99);
  }
}

/**
 * Renders active In-Match Black Market deployables: Blood Grenade pull-rings,
 * Cursed Bear Trap iron jaws + purple root runes, Flare light pools, and Sound Decoys.
 */
export function drawBlackMarketWorldVfx(
  ctx: CanvasRenderingContext2D,
  bloodGrenades: readonly ActiveBloodGrenade[],
  bearTraps: readonly ActiveBearTrap[],
  flares: readonly ActiveFlareZone[],
  soundDecoys: readonly ActiveSoundDecoy[],
  zombies: readonly WoodlandZombie[],
  monster: Monster | null,
  t: number,
  f: CameraFrustum,
): void {
  // 1. Blood Grenades (in-flight orb + landed pulsing crimson pull-rings)
  for (let i = 0; i < bloodGrenades.length; i++) {
    const g = bloodGrenades[i];
    if (!isCircleInFrustum(g.x, g.y, g.lureRadius + 16, f)) continue;
    ctx.save();
    if (!g.landed) {
      const u = Math.max(0, Math.min(1, g.flightT / Math.max(0.05, g.flightDur)));
      const arcH = Math.sin(u * Math.PI) * 44;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      ctx.ellipse(g.x, g.y + 4, 6, 3.5, 0, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(g.x, g.y - arcH, 6.5, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(g.x - 1.5, g.y - arcH - 1.5, 2, 0, VFX_TWO_PI);
      ctx.fill();
    } else {
      const remRatio = Math.max(0, Math.min(1, g.lureT / Math.max(0.1, g.maxLureT)));
      const nearBlast = g.lureT <= 0.85;
      // Pulsing inward crimson pull-rings across lure radius
      for (let k = 0; k < 2; k++) {
        const rp = 1 - ((t * 1.45 + k * 0.5) % 1);
        const rr = Math.max(10, g.lureRadius * rp);
        ctx.strokeStyle = `rgba(244, 63, 94, ${((1 - rp) * 0.55).toFixed(2)})`;
        ctx.lineWidth = nearBlast ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.arc(g.x, g.y, rr, 0, VFX_TWO_PI);
        ctx.stroke();
      }
      // Blast radius subtle dashed danger preview
      ctx.strokeStyle = nearBlast ? 'rgba(255, 23, 68, 0.72)' : 'rgba(225, 29, 72, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash(VFX_DASH_6_5);
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.blastRadius, 0, VFX_TWO_PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orb core + countdown progress arc
      ctx.fillStyle = nearBlast && Math.sin(t * 28) > 0 ? '#ffffff' : '#ff1744';
      ctx.beginPath();
      ctx.arc(g.x, g.y, 7.5, 0, VFX_TWO_PI);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 12, -Math.PI * 0.5, -Math.PI * 0.5 + remRatio * VFX_TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Cursed Bear Traps (iron jaws + pulsing purple runes)
  for (let i = 0; i < bearTraps.length; i++) {
    const tr = bearTraps[i];
    if (!isCircleInFrustum(tr.x, tr.y, 26, f)) continue;
    const pulse = 0.5 + 0.5 * Math.sin(t * 6.5 + tr.id);
    ctx.save();
    if (tr.armed) {
      // Purple cursed rune halo
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.38 + pulse * 0.36).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 14 + pulse * 2.5, 0, VFX_TWO_PI);
      ctx.stroke();
    }
    // Iron jaws base ring
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 10, 0, VFX_TWO_PI);
    ctx.fill();
    ctx.stroke();
    // Serrated jaw teeth
    ctx.fillStyle = '#e2e8f0';
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(tr.x + Math.cos(a) * 8, tr.y + Math.sin(a) * 8, 1.5, 0, VFX_TWO_PI);
      ctx.fill();
    }
    // Cursed purple trigger plate
    ctx.fillStyle = tr.armed ? '#a855f7' : '#64748b';
    ctx.fillRect(tr.x - 3.5, tr.y - 3.5, 7, 7);
    ctx.restore();
  }

  // Rooted Bear Trap purple runes on Zombies & Main Boss
  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    if (!z.alive || ((z.bearTrapRootT ?? 0) <= 0 && (z.bearTrapVulnT ?? 0) <= 0)) continue;
    if (!isCircleInFrustum(z.x, z.y, z.radius + 16, f)) continue;
    drawCurseRootRunes(ctx, z.x, z.y, z.radius, t);
  }
  if (
    monster &&
    monster.hp > 0 &&
    ((monster.bearTrapRootT ?? 0) > 0 || (monster.bearTrapVulnT ?? 0) > 0) &&
    isCircleInFrustum(monster.x, monster.y, monster.radius + 24, f)
  ) {
    drawCurseRootRunes(ctx, monster.x, monster.y, monster.radius * 1.15, t);
  }

  // 3. Flares (warm golden light pool + burning stick)
  for (let i = 0; i < flares.length; i++) {
    const fl = flares[i];
    if (!isCircleInFrustum(fl.x, fl.y, fl.radius + 12, f)) continue;
    const pulse = 0.5 + 0.5 * Math.sin(t * 9 + fl.id);
    ctx.save();
    ctx.fillStyle = `rgba(253, 224, 71, ${(0.07 + pulse * 0.04).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, fl.radius, 0, VFX_TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash(VFX_DASH_6_5);
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, fl.radius, 0, VFX_TWO_PI);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(fl.x - 5, fl.y - 2, 10, 4);
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(fl.x + 5, fl.y, 4 + pulse * 2, 0, VFX_TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  // 4. Sound Decoys (beeping beacon + expanding acoustic lure rings)
  for (let i = 0; i < soundDecoys.length; i++) {
    const sd = soundDecoys[i];
    if (!isCircleInFrustum(sd.x, sd.y, 70, f)) continue;
    const wave = (t * 2.2 + sd.id * 0.3) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${((1 - wave) * 0.65).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(sd.x, sd.y, 10 + wave * 56, 0, VFX_TWO_PI);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(sd.x - 6, sd.y - 6, 12, 12);
    ctx.strokeRect(sd.x - 6, sd.y - 6, 12, 12);
    ctx.fillStyle = wave < 0.5 ? '#fde047' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(sd.x, sd.y, 2.5, 0, VFX_TWO_PI);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Renders lightweight screen-space vignettes for Lantern Wraith vision shrink,
 * Black Heart Syringe post-buff crash red-edge tint, and Devil's Roulette recoil flash.
 */
export function drawStatusScreenVignettes(
  ctx: CanvasRenderingContext2D,
  pSurv: Survivor | null | undefined,
  t: number,
): void {
  if (!pSurv || !pSurv.alive) return;
  const vw = Config.VIEW_W;
  const vh = Config.VIEW_H;

  // 1. Lantern Wraith vision-shrink purple lure vignette (3s)
  const lanternT = pSurv.lanternVisionShrinkT ?? 0;
  if (lanternT > 0.01) {
    const strength = Math.min(1, lanternT / 0.6);
    const pulse = 0.72 + 0.28 * Math.sin(t * 7.5);
    ctx.save();
    ctx.strokeStyle = `rgba(88, 28, 135, ${(0.56 * strength * pulse).toFixed(2)})`;
    ctx.lineWidth = 62;
    ctx.strokeRect(0, 0, vw, vh);
    ctx.strokeStyle = `rgba(192, 132, 252, ${(0.34 * strength * pulse).toFixed(2)})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(6, 6, vw - 12, vh - 12);
    ctx.restore();
  }

  // 2. Black Heart Syringe post-buff crash brief blur/red-edge tint
  const blurT = pSurv.visionBlurT ?? 0;
  if (blurT > 0.01) {
    const strength = Math.min(1, blurT / 0.8);
    const wobble = Math.sin(t * 14) * 3.5 * strength;
    ctx.save();
    ctx.fillStyle = `rgba(127, 29, 29, ${(0.12 * strength).toFixed(3)})`;
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = `rgba(225, 29, 72, ${(0.48 * strength).toFixed(2)})`;
    ctx.lineWidth = 28;
    ctx.strokeRect(wobble, -wobble * 0.5, vw, vh);
    ctx.strokeStyle = `rgba(251, 113, 133, ${(0.24 * strength).toFixed(2)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(-wobble, wobble * 0.5, vw, vh);
    ctx.restore();
  }

  // 3. Devil's Roulette Blood Bullet brief crimson recoil edge pulse
  if ((pSurv.weaponLockT ?? 0) > 1.28) {
    const rf = Math.min(1, ((pSurv.weaponLockT ?? 0) - 1.28) / 0.22);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 23, 68, ${(rf * 0.45).toFixed(2)})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, vw, vh);
    ctx.restore();
  }

  // 4. All-Seeing Pulse brief cyan-gold sonar rim
  if ((pSurv.allSeeingPulseT ?? 0) > 0.01) {
    const ap = Math.min(1, (pSurv.allSeeingPulseT ?? 0) / 0.6);
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(ap * 0.35).toFixed(2)})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, vw - 5, vh - 5);
    ctx.restore();
  }
}

