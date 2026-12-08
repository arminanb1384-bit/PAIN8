export const UI_SETTINGS_STORAGE_KEY = 'yna_ui_settings_v1';

export const HUD_BTN_SCALE_MIN = 0.8;
export const HUD_BTN_SCALE_MAX = 1.25;
export const HUD_BTN_SCALE_STEP = 0.05;
export const HUD_BTN_SCALE_DEFAULT = 1.0;

export interface UiSettings {
  hudButtonScale: number;
}

export function clampHudButtonScale(val: number): number {
  if (!Number.isFinite(val)) return HUD_BTN_SCALE_DEFAULT;
  const clamped = Math.min(HUD_BTN_SCALE_MAX, Math.max(HUD_BTN_SCALE_MIN, val));
  const stepped = Math.round(clamped / HUD_BTN_SCALE_STEP) * HUD_BTN_SCALE_STEP;
  return Number(stepped.toFixed(2));
}

export function applyHudButtonScaleCssVar(scale: number): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.style.setProperty('--hud-btn-scale', clampHudButtonScale(scale).toFixed(2));
}

export function getUiSettings(): UiSettings {
  let hudButtonScale = HUD_BTN_SCALE_DEFAULT;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(UI_SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UiSettings> | null;
        if (parsed && typeof parsed.hudButtonScale === 'number') {
          hudButtonScale = clampHudButtonScale(parsed.hudButtonScale);
        }
      }
    } catch {
      hudButtonScale = HUD_BTN_SCALE_DEFAULT;
    }
  }
  return { hudButtonScale };
}

function persistUiSettings(settings: UiSettings): UiSettings {
  const normalized: UiSettings = {
    hudButtonScale: clampHudButtonScale(settings.hudButtonScale),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(UI_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota or private-mode restrictions; CSS var still applies in-session.
    }
  }
  applyHudButtonScaleCssVar(normalized.hudButtonScale);
  return normalized;
}

export function setHudButtonScale(val: number): UiSettings {
  return persistUiSettings({ hudButtonScale: val });
}

export function resetUiSettings(): UiSettings {
  return persistUiSettings({ hudButtonScale: HUD_BTN_SCALE_DEFAULT });
}

// Apply persisted HUD button scale immediately on module load
if (typeof window !== 'undefined') {
  const initial = getUiSettings();
  applyHudButtonScaleCssVar(initial.hudButtonScale);
}
