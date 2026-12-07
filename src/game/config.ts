export const Config = {
  TILE: 40,
  COLS: 18,
  ROWS: 32,
  WORLD_W: 720,   // 18 * 40 (Mansion)
  WORLD_H: 1280,  // 32 * 40 (Mansion)
  // 3-Sided Cursed Forest wrapping North (Top), West (Left), and East (Right) of the 6-Room Mansion
  // South (y = 1280..1680) remains exclusively anchored to the Hell Zone.
  WOODS_MIN_X: -520,
  WOODS_MAX_X: 1240,
  WOODS_MIN_Y: -520,
  WOODS_MAX_Y: 0,
  WOODS_FLANK_MAX_Y: 1240,
  WOODS_GATE_X: 360,
  WOODS_GATE_Y: 20,
  WOODS_GATE_HALF_W: 76,
  WEST_GATE_X: 0,
  WEST_GATE_Y: 820,
  EAST_GATE_X: 720,
  EAST_GATE_Y: 820,
  SIDE_GATE_HALF_H: 58,
  TOTAL_MIN_X: -520,
  TOTAL_MAX_X: 1240,
  TOTAL_MIN_Y: -520,
  TOTAL_MAX_Y: 1280,
  VIEW_W: 450,    // Logical 9:16 portrait viewport
  VIEW_H: 800,
  CAM_ZOOM: 1.0,  // 450x800 over 720x1280 = 1.6x natural zoom-in
  SCOUT_ZOOM_MIN: 0.25,
  SCOUT_ZOOM_MAX: 1.35,
  SCOUT_ZOOM_FIT: 0.27,
  MAX_DPR: 2,
  MAX_DT: 0.05,
  MAX_PARTICLES: 120,
  MAX_FLOATING_TEXTS: 25,
  HUD_SYNC_INTERVAL: 0.15,

  MATCHMAKING_TIME: 3.5,
  PREP_TIME: 15,
  NIGHT_TIME: 55,
  DAY_TIME: 30,
  TOTAL_TIME: 240, // 4:00 (15s Prep + 3x55s Nights + 2x30s Days)
  PREP_DURATION: 15,
  NIGHT_DURATION: 55,
  DAY_DURATION: 30,
  TOTAL_NIGHTS: 3,
  SURVIVOR_BASE_HP: 100,

  CENTER_X: 360,
  CENTER_Y: 640,
  CIRCLE_R: 54,

  // 3-Sided Cursed Forest gameplay tuning
  WOODS_SPEED_MULT: 1.12,
  WOODS_MAX_ZOMBIES: 9,
  WOODS_MAX_SIMULTANEOUS_AGGRO: 2,
  WOODS_AGGRO_CAP_RADIUS: 420,
  WOODS_ZOMBIE_HP: 95,
  WOODS_ZOMBIE_SPD: 54,
  WOODS_ZOMBIE_DMG: 16,
  WOODS_ZOMBIE_ATK_CD: 1.05,
  WOODS_ZOMBIE_KILL_CASH: 18,
  ZOMBIE_ARCHETYPES: {
    stalker: {
      baseHp: 95,
      patrolSpd: 64,
      sprintSpd: 116,
      dmg: 16,
      doorDmg: 12,
      lootCashMin: 18,
      lootCashMax: 25,
      atkCd: 1.05,
      windupDur: 0.30,
      radius: 11,
      aggroRange: 195,
      sightRange: 195,
      visionHalfAngle: 0.66,
      bodyBumpRange: 34,
      armorDr: 0,
    },
    brute: {
      baseHp: 220,
      spd: 58,
      maxSpd: 78,
      dmg: 28,
      doorDmg: 26,
      lootCashMin: 35,
      lootCashMax: 45,
      emeraldDropChance: 0.2,
      emeraldDropMinAccountLv: 5,
      atkCd: 1.42,
      windupDur: 0.64,
      radius: 16.5,
      hearRange: 345,
      armorDr: 0.45,
      playerGunBonusMult: 1.3,
    },
  },
  EMERALD_STALKER: {
    unlockAccountLv: 7,
    wing: 'west' as const,
    sightOnly: true,
    baseHp: 165,
    playerDmg: 22,
    doorDmg: 18,
    guaranteedEmeralds: 1,
    guaranteedCash: 25,
    respawnSec: 40,
  },
  WOODS_SHOTGUN_AUTO_RANGE: 175,
  EXTRACTION_PANIC_SEC: 10,
  CLOSE_CALL_SEC: 3,
  CLOSE_CALL_BONUS: 25,
  BLACK_MARKET_REPAIR_COST: 120,
  EMERALD_SELL_CASH: 100,
  WOODS_EMERALD_MIN_COUNT: 3,
  WOODS_EMERALD_MAX_COUNT: 4,
  WOODS_EMERALD_MAX_Y: -220,
  BLOOD_BAIT_BASE_COST: 110,
  BLOOD_BAIT_COST_STEP: 40,
  BLOOD_BAIT_CD: 25,
  BLOOD_BAIT_DURATION: 16,
  BLOOD_BAIT_ORB_FLIGHT: 0.72,
  MUTATION_EMERALD_COST: 1,
  SLOT_UNLOCK_EMERALD_COST: 1,
  MUTATION_TOAST_DUR: 1.6,
  MUTATION_INFERNO_DPS: 10,
  MUTATION_INFERNO_DUR: 4.0,
  MUTATION_CRYO_SLOW: 0.3,
  MUTATION_CRYO_DUR: 2.0,
  MUTATION_VOLT_EVERY: 4,
  MUTATION_VOLT_DMG: 45,
  MUTATION_VOLT_STUN: 0.35,
  MUTATION_SIPHON_CASH: 3,
  MUTATION_SIPHON_OUTPUT_BOOST: 0.45,
  MUTATION_EXEC_CHANCE: 0.25,
  MUTATION_EXEC_MULT: 2.2,

  START_CASH: 45,
  BEDS: [
    { inc: 3, overdriveInc: 6, cost: 0, emeraldCost: 0 },
    { inc: 6, overdriveInc: 12, cost: 35, emeraldCost: 0 },
    { inc: 11, overdriveInc: 22, cost: 90, emeraldCost: 0 },
    { inc: 18, overdriveInc: 36, cost: 180, emeraldCost: 1 },
    { inc: 28, overdriveInc: 56, cost: 320, emeraldCost: 2 },
  ],
  DOORS: [
    { hp: 320, cost: 20, emeraldCost: 0, name: 'Wooden Door' },
    { hp: 520, cost: 75, emeraldCost: 0, name: 'Iron-Bound Door' },
    { hp: 820, cost: 180, emeraldCost: 0, name: 'Steel Door' },
    { hp: 1300, cost: 320, emeraldCost: 1, name: 'Blast Vault' },
    { hp: 2050, cost: 480, emeraldCost: 2, name: 'Cyber Vault' },
    { hp: 3000, cost: 700, emeraldCost: 3, name: 'Omega Vault' },
  ],
  PRINTERS: [
    { inc: 2.5, cost: 25, emeraldCost: 0, name: 'Money Printer' },
    { inc: 6.5, cost: 60, emeraldCost: 0, name: 'Fast Printer' },
    { inc: 12, cost: 130, emeraldCost: 0, name: 'Turbo Press' },
    { inc: 21, cost: 240, emeraldCost: 1, name: 'Gold Mint' },
    { inc: 34, cost: 380, emeraldCost: 2, name: 'Mega Mint' },
  ],
  TURRETS: [
    { dps: 7, cd: 0.45, rng: 245, cost: 45, emeraldCost: 0, name: 'Auto Turret', laser: false },
    { dps: 14, cd: 0.38, rng: 265, cost: 110, emeraldCost: 0, name: 'Heavy Turret', laser: false },
    { dps: 23, cd: 0.32, rng: 285, cost: 220, emeraldCost: 0, name: 'Twin Laser', laser: true },
    { dps: 38, cd: 0.27, rng: 305, cost: 360, emeraldCost: 1, name: 'Plasma Twin', laser: true },
    { dps: 58, cd: 0.23, rng: 325, cost: 560, emeraldCost: 2, name: 'Omega Laser', laser: true },
  ],
  TURRET_COMMAND_AURA_FIRE_RATE_BONUS: 0.15,
  TURRET_EVOLUTIONS: {
    unlockAccountLv: 25,
    shock: { dps: 46, cd: 0.25 },
    executioner: { dps: 58, lowHpDps: 82, lowHpThresholdPct: 0.5, cd: 0.23 },
  },
  FROST_COILS: [
    { slow: 0.35, dur: 2.5, dps: 4, cd: 0.72, rng: 255, cost: 65, emeraldCost: 0, name: 'Frost Coil' },
    { slow: 0.42, dur: 2.8, dps: 7, cd: 0.64, rng: 275, cost: 95, emeraldCost: 0, name: 'Cryo Spire' },
    { slow: 0.47, dur: 3.0, dps: 11, cd: 0.56, rng: 295, cost: 165, emeraldCost: 0, name: 'Glacier Pylon' },
    { slow: 0.5, dur: 3.2, dps: 16, cd: 0.5, rng: 315, cost: 280, emeraldCost: 1, name: 'Absolute Zero' },
  ],
  REPAIR_DRONES: [
    { hps: 5, cost: 60, emeraldCost: 0, name: 'Repair Drone' },
    { hps: 8, cost: 120, emeraldCost: 0, name: 'Med-Bot Mk2' },
    { hps: 12, cost: 210, emeraldCost: 0, name: 'Aegis Drone' },
    { hps: 20, cost: 320, emeraldCost: 1, name: 'Nano Swarm' },
    { hps: 32, cost: 480, emeraldCost: 2, name: 'Omega Repair Core' },
  ],
  REPAIR_DRONE_MAX_PER_ROOM: 1,
  OVERCLOCK_NODES: [
    { boost: 0.35, cost: 90, emeraldCost: 0, name: 'Overclock Node' },
    { boost: 0.55, cost: 135, emeraldCost: 0, name: 'Hyper Node' },
    { boost: 0.75, cost: 220, emeraldCost: 0, name: 'Quantum Core' },
  ],
  SELL_REFUND_RATIO: 0.7,
  FROST_MAX_SLOW: 0.35,
  GUNS: [
    { dmg: 0, cost: 0, emeraldCost: 0 },
    { dmg: 28, cost: 55, emeraldCost: 0 },
    { dmg: 38, cost: 115, emeraldCost: 0 },
    { dmg: 52, cost: 210, emeraldCost: 1 },
    { dmg: 69, cost: 380, emeraldCost: 2 },
  ],
  WEAPON_UPGRADE_TRACK: [
    { lv: 1, cost: 55, emeraldCost: 0, dmgMult: 1.0 },
    { lv: 2, cost: 115, emeraldCost: 0, dmgMult: 1.35 },
    { lv: 3, cost: 210, emeraldCost: 1, dmgMult: 1.85 },
    { lv: 4, cost: 380, emeraldCost: 2, dmgMult: 2.45 },
  ],
  WEAPONS: {
    pistol: {
      label: 'Starter Pistol',
      baseDmg: 14,
      cd: 0.48,
      autoRange: 190,
      manualRange: 230,
      projSpeed: 720,
      knockback: 3,
      noiseRadius: 155,
      col: '#e2e8f0',
    },
    shotgun: {
      label: 'Shotgun',
      baseDmg: 28,
      cd: 1.15,
      pellets: 3,
      autoRange: 175,
      manualRange: 235,
      closeRange: 135,
      closeMult: 1.25,
      projSpeed: 650,
      knockback: 18,
      noiseRadius: 285,
      col: '#fbbf24',
    },
    rifle: {
      label: 'Rifle',
      baseDmg: 15,
      cd: 0.34,
      autoRange: 235,
      manualRange: 275,
      projSpeed: 820,
      knockback: 2.5,
      noiseRadius: 230,
      col: '#fb7185',
    },
    barbed_whip: {
      label: 'Barbed Whip',
      baseDps: 20,
      rampPerSec: 0.75,
      maxRampMult: 3.5,
      tickInterval: 0.2,
      latchRange: 160,
      breakRange: 195,
      bossSlowPct: 0.32,
      bossSlowDur: 0.35,
      zombieRootDur: 0.3,
      crateSnapDmg: 18,
      crateSnapCd: 0.45,
      noiseRadius: 0,
      col: '#f43f5e',
    },
    devils_roulette: {
      label: "Devil's Roulette",
      baseDmg: 22,
      bloodDmgMult: 4.0,
      cd: 0.44,
      cylinderSize: 6,
      autoRange: 215,
      manualRange: 255,
      projSpeed: 800,
      silverKnockback: 5,
      bloodKnockback: 28,
      bloodStunZombie: 1.35,
      bloodStunMonster: 0.65,
      bloodSelfDmg: 12,
      bloodRecoilDist: 24,
      bloodLockDur: 1.5,
      silverNoiseRadius: 245,
      bloodNoiseRadius: 310,
      silverCol: '#e2e8f0',
      bloodCol: '#ef4444',
    },
    flamethrower: {
      label: 'Flamethrower',
      directDps: 24,
      burnDps: 16,
      burnDur: 3.2,
      tickInterval: 0.16,
      range: 130,
      coneHalfAngle: 0.5,
      cashPerSec: 15,
      crateDps: 26,
      noiseRadius: 170,
      col: '#f97316',
    },
  },
  MONSTERS: [
    { hp: 460, dmg: 20, atkCd: 1.12, spd: 138, xp: 175 },
    { hp: 713, dmg: 29, atkCd: 1.02, spd: 146, xp: 245 },
    { hp: 989, dmg: 39, atkCd: 0.94, spd: 154, xp: 260 },
    { hp: 1265, dmg: 49, atkCd: 0.86, spd: 162, xp: 9999 },
  ],
  MONSTER_IN_MATCH_LEVEL_MULTS: [
    { lv: 1, hpMult: 1.0, doorMult: 1.0 },
    { lv: 2, hpMult: 1.55, doorMult: 1.45 },
    { lv: 3, hpMult: 2.15, doorMult: 1.95 },
    { lv: 4, hpMult: 2.75, doorMult: 2.45 },
  ],
  MONSTER_ARCHETYPE_MULTS: {
    base_hunter: { hpMult: 1.0, doorMult: 1.0, spdMult: 1.0 },
    blood_lycan: { hpMult: 1.05, doorMult: 1.1, spdMult: 1.05 },
    blood_weaver: { hpMult: 0.9, doorMult: 0.95, spdMult: 1.08 },
    doppelganger: { hpMult: 0.95, doorMult: 1.05, spdMult: 1.12 },
  },
  MONSTER_DOOR_XP: 4, // Slowed XP per door hit so Boss stays Lv.1 through Night 1
  MONSTER_NIGHT_PASSIVE_XP_PER_SEC: 1.4, // Controlled NIGHT Threat XP (~77 XP/night)
  MONSTER_KILL_XP: 15,
  MONSTER_BOT_KILL_XP: 45, // Controlled XP surge on Survivor elimination (never Lv.3 on Day 1)
  MONSTER_BOT_KILL_DMG_BONUS_PCT: 0.14, // +14% permanent attack growth per Survivor kill
  MONSTER_BOT_KILL_HP_BONUS_PCT: 0.05, // +5% permanent max HP growth per Survivor kill
  MONSTER_BOT_KILL_HEAL_PCT: 0.12, // Modest +12% bloodlust heal on kill (never full heal)
  BOT_MONSTER_DMG_MULT: 0.30, // Strong bot-vs-boss damage mitigation so bot turrets repel, never melt Monster off-screen
  BOT_MONSTER_NONLETHAL_FLOOR_PCT: 0.36, // Bot damage can NEVER drop AI Monster below 36% HP (Human Player is always decisive killer)
  MONSTER_EVOLVE_HEAL_PCT: 0.18, // +18% max HP flat bonus on level-up (never full-heal)
  MONSTER_HUNTER_SPEED_MULT: 1.26, // +26% chase speed when actively chasing a spotted survivor in vision cone
  MONSTER_RETREAT_HP_PCT: 0.26, // Drop below ~26% HP triggers Wounded Escape toward bottom Hell Zone (unreachable via bot damage alone)
  MONSTER_RETARGET_DMG_PCT: 0.38, // Losing >38% max HP at one door (after min siege commitment) triggers break-off & Player-Target Cooldown
  DRAWER_INPUT_GUARD_MS: 280, // Mobile ghost-click guard after opening room build/action drawer
  EMERGENCY_REPAIR_CD: 10,
  EMERGENCY_REPAIR_DUR: 1.2,
  EMERGENCY_REPAIR_PCT: 0.3,
  EMERGENCY_REPAIR_KNOCKBACK: 28,
  SHOTGUN_CD: 1.2,
  SHOTGUN_PELLETS: 3,
  SHOTGUN_KNOCKBACK: 24,
  SHOTGUN_DOOR_AUTO_RANGE: 135,
  SHOTGUN_DOOR_MANUAL_RANGE: 235,
  SKILLS: {
    roar: { cd: 36, r: 300, stun: 3.2 },
    frenzy: { cd: 16, dur: 5.0 },
    dash: { cd: 12, dur: 0.45, heal: 0.06 },
  },
  BOT_NAMES: [
    'Kairo_99',
    'LunaVex',
    'MiloPlays',
    'SoraX',
    'Dante_GG',
    'NyxShadow',
    'Zack_K',
    'Elena_M',
    'Riven99',
    'Vex_Pro',
    'TobyNight',
    'Kira_X',
  ],
} as const;

export interface AccountMonsterScaling {
  readonly accountLevel: number;
  /** Multiplier applied to Config.MONSTERS base HP (Lv.1-4 fair & killable -> Lv.30 endgame threat) */
  readonly hpMult: number;
  /** Multiplier applied to Config.MONSTERS base damage */
  readonly dmgMult: number;
  /** Multiplier for AI aggression (skill cadence, vision range bonus, shorter siege cooldown) */
  readonly aggressionMult: number;
  /** Incoming turret/gun damage multiplier (1.0 at Lv.1-4 so shots feel honest; gentle armor at high levels) */
  readonly turretDamageTakenMult: number;
  /** Siege armor DR applied only at mid/high account levels (0 at Lv.1-4, up to 0.12 at Lv.30) */
  readonly siegeArmorDr: number;
}

const MONSTER_ACCOUNT_TIER_ANCHORS: ReadonlyArray<{
  lv: number;
  hp: number;
  dmg: number;
}> = [
  { lv: 1, hp: 460, dmg: 20 },
  { lv: 2, hp: 460, dmg: 20 },
  { lv: 3, hp: 560, dmg: 24 },
  { lv: 5, hp: 680, dmg: 30 },
  { lv: 10, hp: 840, dmg: 38 },
  { lv: 15, hp: 1000, dmg: 45 },
  { lv: 20, hp: 1180, dmg: 54 },
  { lv: 25, hp: 1380, dmg: 64 },
  { lv: 30, hp: 1600, dmg: 75 },
];

function interpolateMonsterTierBase(lv: number): { hp: number; dmg: number } {
  for (let i = 0; i < MONSTER_ACCOUNT_TIER_ANCHORS.length - 1; i++) {
    const a = MONSTER_ACCOUNT_TIER_ANCHORS[i];
    const b = MONSTER_ACCOUNT_TIER_ANCHORS[i + 1];
    if (lv >= a.lv && lv <= b.lv) {
      const span = Math.max(1, b.lv - a.lv);
      const t = (lv - a.lv) / span;
      return {
        hp: a.hp + (b.hp - a.hp) * t,
        dmg: a.dmg + (b.dmg - a.dmg) * t,
      };
    }
  }
  const last = MONSTER_ACCOUNT_TIER_ANCHORS[MONSTER_ACCOUNT_TIER_ANCHORS.length - 1];
  return { hp: last.hp, dmg: last.dmg };
}

/**
 * Computes smooth Player Account Level (Lv.1–30) Monster combat scaling:
 * - Lv.1–2: 460 HP | 20 dmg base, 0% hidden turret DR.
 * - Lv.3–9: Smoothly ramps through 560|24 (Lv.3) and 680|30 (Lv.5), 0% hidden turret DR.
 * - Lv.10–19: Smoothly ramps through 840|38 (Lv.10) and 1000|45 (Lv.15), max 5% hidden turret DR.
 * - Lv.20–30: Smoothly ramps through 1180|54 (Lv.20), 1380|64 (Lv.25), 1600|75 (Lv.30), max 10% hidden turret DR.
 */
export function computeAccountLevelMonsterScaling(rawAccountLevel: number): AccountMonsterScaling {
  const lv = Number.isFinite(rawAccountLevel)
    ? Math.max(1, Math.min(30, Math.round(rawAccountLevel)))
    : 1;

  const baseLv1 = Config.MONSTERS[0];
  const tierBase = interpolateMonsterTierBase(lv);
  const hpMult = tierBase.hp / baseLv1.hp;
  const dmgMult = tierBase.dmg / baseLv1.dmg;
  const aggressionMult = 0.9 + ((lv - 1) / 29) * 0.44; // 0.90 -> 1.34

  let hiddenDr = 0;
  if (lv >= 10 && lv <= 19) {
    const t = (lv - 10) / 9;
    hiddenDr = 0.02 + t * 0.03; // 2% -> max 5%
  } else if (lv >= 20) {
    const t = (lv - 20) / 10;
    hiddenDr = 0.06 + t * 0.04; // 6% -> max 10%
  }

  const turretDamageTakenMult = 1 - hiddenDr;
  const siegeArmorDr = hiddenDr;

  return {
    accountLevel: lv,
    hpMult: Math.round(hpMult * 1000) / 1000,
    dmgMult: Math.round(dmgMult * 1000) / 1000,
    aggressionMult: Math.round(aggressionMult * 1000) / 1000,
    turretDamageTakenMult: Math.round(turretDamageTakenMult * 1000) / 1000,
    siegeArmorDr: Math.round(siegeArmorDr * 1000) / 1000,
  };
}

export interface AccountZombieScaling {
  readonly accountLevel: number;
  /** Smoothly scales Stalker & Brute HP across Player Account Lv.1-30 */
  readonly hpMult: number;
  /** Smoothly scales Stalker & Brute melee/door damage across Lv.1-30 */
  readonly dmgMult: number;
  /** Subtle speed ramp across Lv.1-30 */
  readonly spdMult: number;
}

/**
 * Computes smooth Player Account Level (Lv.1–30) Zombie survivability & threat scaling:
 * - Lv.1–4: Tough enough to survive multiple shots and force Dodges/Sound Ripples or Brute teamwork.
 * - Lv.5–10: Ramps alongside upgraded Shotguns, Rifles, and Overclocked Turrets.
 * - Lv.11–30: Concave endgame escalation keeping both Stalkers and Brutes genuinely lethal.
 */
export function computeAccountLevelZombieScaling(rawAccountLevel: number): AccountZombieScaling {
  const lv = Number.isFinite(rawAccountLevel)
    ? Math.max(1, Math.min(30, Math.round(rawAccountLevel)))
    : 1;

  let hpMult: number;
  let dmgMult: number;
  let spdMult: number;

  if (lv <= 4) {
    const t = (lv - 1) / 3;
    hpMult = 1.0 + t * 0.24; // 1.00 -> 1.24
    dmgMult = 1.0 + t * 0.15; // 1.00 -> 1.15
    spdMult = 1.0 + t * 0.04; // 1.00 -> 1.04
  } else if (lv <= 10) {
    const t = (lv - 4) / 6;
    hpMult = 1.24 + t * 0.61; // 1.24 -> 1.85
    dmgMult = 1.15 + t * 0.23; // 1.15 -> 1.38
    spdMult = 1.04 + t * 0.05; // 1.04 -> 1.09
  } else {
    const t = (lv - 10) / 20;
    const curve = Math.pow(t, 0.9);
    hpMult = 1.85 + curve * 1.3; // 1.85 -> 3.15
    dmgMult = 1.38 + curve * 0.47; // 1.38 -> 1.85
    spdMult = 1.09 + curve * 0.07; // 1.09 -> 1.16
  }

  return {
    accountLevel: lv,
    hpMult: Math.round(hpMult * 1000) / 1000,
    dmgMult: Math.round(dmgMult * 1000) / 1000,
    spdMult: Math.round(spdMult * 1000) / 1000,
  };
}


