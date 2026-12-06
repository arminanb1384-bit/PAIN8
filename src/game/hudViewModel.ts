import { getBlackMarketDrawerViewModel, getPowerCutCost } from './blackMarket';
import { MONSTER_DODGE_CD, SURVIVOR_DODGE_CD } from './combatSystem';
import { Config } from './config';
import type { ContractModifiers } from './cursedContracts';
import { isPointInForest } from './worldGeometry';
import type {
  BloodBaitState,
  BuildingKind,
  ContractOfferState,
  CrimsonFootprint,
  DrawerActionItem,
  DrawerTarget,
  DrawerViewModel,
  GameMode,
  GamePhase,
  GreedFogPack,
  HudSnapshot,
  MimicCrate,
  Monster,
  MonsterEvoId,
  MonsterEvoOfferState,
  NightEventState,
  Projectile,
  Role,
  Room,
  RuinLootPile,
  SirenBeaconHud,
  SupplyDropState,
  Survivor,
  WoodlandZombie,
} from './types';

const EMPTY_MIMICS: MimicCrate[] = [];
const EMPTY_FOOTPRINTS: CrimsonFootprint[] = [];
const EMPTY_GREED_PACKS: GreedFogPack[] = [];
const EMPTY_RUIN_LOOT: RuinLootPile[] = [];
const EMPTY_SIRENS: SirenBeaconHud[] = [];
const EMPTY_POWER_CUTS: Array<{ roomId: number; timer: number }> = [];
const EMPTY_EVO_IDS: MonsterEvoId[] = [];

export type BuildingConfigTable =
  | typeof Config.PRINTERS
  | typeof Config.TURRETS
  | typeof Config.FROST_COILS
  | typeof Config.REPAIR_DRONES
  | typeof Config.OVERCLOCK_NODES;

export interface HudViewModelContext {
  readonly mode: GameMode;
  readonly phase: GamePhase;
  readonly phaseTimer: number;
  readonly matchTimer: number;
  readonly dayCount: number;
  readonly nightCount: number;
  readonly playerRole: Role;
  readonly playerAutoFire: boolean;
  readonly defenderShakeT: number;
  readonly rooms: readonly Room[];
  readonly survivors: readonly Survivor[];
  readonly monster: Monster | null;
  readonly zombies: readonly WoodlandZombie[];
  readonly projectiles: readonly Projectile[];
  readonly mimicCrates: readonly MimicCrate[];
  readonly crimsonFootprints: readonly CrimsonFootprint[];
  readonly ruinLoot: readonly RuinLootPile[];
  readonly greedPacks: readonly GreedFogPack[];
  readonly supplyDrop: SupplyDropState | null;
  readonly bloodBait: BloodBaitState;
  readonly contractOffer: ContractOfferState;
  readonly monsterEvoOffer: MonsterEvoOfferState;
  readonly nightEvent: NightEventState | null;
  readonly nightEventTelegraph: NightEventState | null;
  readonly crateTargetedProjectiles: WeakSet<Projectile>;
  readonly pvpTargetedProjectiles: WeakSet<Projectile>;

  getPlayerSurvivor(): Survivor | null;
  getPlayerContractModifiers(): ContractModifiers;
  getIncomeRate(s: Survivor): number;
  isBlackMarketUnlocked(): boolean;
  inOwnRoom(s: Survivor): boolean;
  isDoorBraceWindowActive(rm: Room): boolean;
  distanceToDoorBox(rm: Room, x: number, y: number): number;
  findNearestZombie(x: number, y: number, maxRange: number): WoodlandZombie | null;
  getScaledMonsterLevelHp(lv: number): number;
  getMonsterNextLevelXp(lv: number): number;
  hasHellZoneTelegraphThreatening(x: number, y: number): boolean;
  getBuildingTable(kind: BuildingKind): BuildingConfigTable;
  getSlotOverclockBonus(room: Room, slotIdx: number, includeEmpty?: boolean): number;
  getSellRefund(kind: BuildingKind, lv: number): number;
}

export function getDrawerViewModel(
  ctx: HudViewModelContext,
  target: DrawerTarget | null,
): DrawerViewModel | null {
  if (!target || ctx.playerRole !== 'survivor') return null;
  const s = ctx.getPlayerSurvivor();
  if (!s || !s.alive || s.roomId === null) return null;
  const r = ctx.rooms[s.roomId];
  const items: DrawerActionItem[] = [];

  if (target.type === 'bed') {
    const nb = Config.BEDS[r.bedLv + 1];
    if (nb) {
      items.push({
        id: 'upgrade-bed',
        title: 'Upgrade Bed',
        subtitle: `+$${nb.inc}/s sleeping`,
        costLabel: `$${nb.cost}`,
        enabled: s.cash >= nb.cost,
        command: { type: 'buyOrUpgrade', target: 'bed' },
      });
    } else {
      items.push({
        id: 'bed-max',
        title: 'MAX LEVEL',
        subtitle: 'Top income',
        costLabel: 'MAX',
        enabled: false,
        command: null,
      });
    }
    return { title: `Bed (Lv.${r.bedLv + 1})`, items };
  }

  if (target.type === 'door') {
    const nd = Config.DOORS[r.doorLv + 1];
    if (nd && !r.doorBroken) {
      const scaledDoorHp = Math.max(
        1,
        Math.round(nd.hp * ctx.getPlayerContractModifiers().doorHpMult),
      );
      const emeraldCost = nd.emeraldCost ?? 0;
      const hasCash = s.cash >= nd.cost;
      const hasEmeralds = s.emeralds >= emeraldCost;
      items.push({
        id: 'upgrade-door',
        title: emeraldCost > 0 && !hasEmeralds ? 'Need Emeralds' : 'Upgrade Door',
        subtitle:
          emeraldCost > 0 && !hasEmeralds
            ? `HP: ${scaledDoorHp} • Requires ${emeraldCost} 💎 (You have ${s.emeralds})`
            : `HP: ${scaledDoorHp}`,
        costLabel: emeraldCost > 0 ? `$${nd.cost} + ${emeraldCost}💎` : `$${nd.cost}`,
        enabled: hasCash && hasEmeralds,
        allowInsufficientTap: emeraldCost > 0 && !hasEmeralds,
        command: { type: 'buyOrUpgrade', target: 'door' },
        tone: emeraldCost > 0 ? 'emerald' : 'default',
      });
    }
    if (!r.doorBroken && r.doorHp < r.doorMaxHp) {
      const rc = Math.max(10, Math.ceil((r.doorMaxHp - r.doorHp) * 0.08));
      items.push({
        id: 'repair-door',
        title: 'Repair Door',
        subtitle: 'Restore 100% HP',
        costLabel: `$${rc}`,
        enabled: s.cash >= rc,
        command: { type: 'buyOrUpgrade', target: 'repair' },
      });
    }
    if (items.length === 0) {
      items.push({
        id: 'door-status',
        title: r.doorBroken ? 'BREACHED' : 'MAX LEVEL',
        subtitle: r.doorBroken ? 'Door destroyed' : 'Maximum armor',
        costLabel: r.doorBroken ? 'BROKEN' : 'MAX',
        enabled: false,
        command: null,
      });
    }
    return {
      title: `${Config.DOORS[r.doorLv].name} (${Math.ceil(r.doorHp)}/${r.doorMaxHp})`,
      badge: nd && (nd.emeraldCost ?? 0) > 0 ? `💎 ${s.emeralds} EMERALDS` : undefined,
      items,
    };
  }

  if (target.type === 'blackMarket') {
    if (!ctx.isBlackMarketUnlocked()) {
      return {
        title: 'Black Market (Locked)',
        badge: '🔒 LV.6',
        items: [
          {
            id: 'bm-locked',
            title: 'Unlocks at Account Lv.6',
            subtitle: 'Reach Account Lv.6 to repair and trade on the Black Market',
            costLabel: '🔒 LV.6',
            enabled: false,
            command: null,
          },
        ],
      };
    }
    return getBlackMarketDrawerViewModel(
      r,
      s,
      ctx.rooms,
      ctx.survivors,
      ctx.bloodBait,
      (kind, lv) => ctx.getBuildingTable(kind)[lv]?.name ?? kind,
      { sabotageUnlocked: ctx.dayCount >= 2, mimicCrates: ctx.mimicCrates },
    );
  }

  const sl = r.slots[target.idx];
  if (!sl) return null;
  if (sl.locked) {
    const emeraldCost = sl.unlockCost ?? Config.SLOT_UNLOCK_EMERALD_COST;
    const canAfford = s.emeralds >= emeraldCost;
    return {
      title: 'Locked Build Slot',
      badge: `💎 ${s.emeralds} EMERALDS`,
      items: [
        {
          id: 'unlock-slot',
          title: canAfford ? 'Unlock Build Slot' : 'Need Emeralds to Unlock',
          subtitle: canAfford
            ? 'Permanently unlock for structures & synergies'
            : `Requires ${emeraldCost} Emerald (You have ${s.emeralds})`,
          costLabel: `${emeraldCost} 💎`,
          enabled: canAfford,
          allowInsufficientTap: true,
          command: { type: 'unlockSlot', slotIdx: target.idx },
          icon: 'emerald',
          tone: 'emerald',
        },
      ],
    };
  }
  if (!sl.building) {
    const adjBoost = ctx.getSlotOverclockBonus(r, target.idx, true);
    items.push(
      {
        id: 'build-printer',
        title: 'Money Printer',
        subtitle: `+$${Config.PRINTERS[0].inc}/s passive cash`,
        costLabel: `$${Config.PRINTERS[0].cost}`,
        enabled: s.cash >= Config.PRINTERS[0].cost,
        command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: target.idx, kind: 'printer' },
        icon: 'printer',
        previewKind: 'printer',
      },
      {
        id: 'build-turret',
        title: 'Auto Turret',
        subtitle: `${Config.TURRETS[0].dps} DPS auto-fire`,
        costLabel: `$${Config.TURRETS[0].cost}`,
        enabled: s.cash >= Config.TURRETS[0].cost,
        command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: target.idx, kind: 'turret' },
        icon: 'turret',
        previewKind: 'turret',
      },
      {
        id: 'build-frost',
        title: 'Frost Coil',
        subtitle: `Slows Monster ${Math.round(Config.FROST_COILS[0].slow * 100)}%`,
        costLabel: `$${Config.FROST_COILS[0].cost}`,
        enabled: s.cash >= Config.FROST_COILS[0].cost,
        command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: target.idx, kind: 'frost' },
        icon: 'frost',
        previewKind: 'frost',
      },
      {
        id: 'build-drone',
        title: 'Repair Drone',
        subtitle: 'Auto-heals Door',
        costLabel: `$${Config.REPAIR_DRONES[0].cost}`,
        enabled: s.cash >= Config.REPAIR_DRONES[0].cost,
        command: { type: 'buyOrUpgrade', target: 'buildSlot', slotIdx: target.idx, kind: 'drone' },
        icon: 'drone',
        previewKind: 'drone',
      },
      {
        id: 'build-overclock',
        title: 'Overclock Node',
        subtitle: `+${Math.round(Config.OVERCLOCK_NODES[0].boost * 100)}% adjacent boost`,
        costLabel: `$${Config.OVERCLOCK_NODES[0].cost}`,
        enabled: s.cash >= Config.OVERCLOCK_NODES[0].cost,
        command: {
          type: 'buyOrUpgrade',
          target: 'buildSlot',
          slotIdx: target.idx,
          kind: 'overclock',
        },
        icon: 'overclock',
        previewKind: 'overclock',
      },
    );
    return {
      title: 'Build Structure',
      badge: adjBoost > 0 ? `⚡ +${Math.round(adjBoost * 100)}% BOOST` : undefined,
      layout: 'build5',
      items,
    };
  }

  const b = sl.building;
  const table = ctx.getBuildingTable(b.kind);
  const currentCfg = table[b.lv];
  const nextCfg = table[b.lv + 1];
  const boostPct = Math.round(ctx.getSlotOverclockBonus(r, target.idx) * 100);

  if (nextCfg) {
    let sub = '';
    if (b.kind === 'printer' && 'inc' in nextCfg) sub = `+$${nextCfg.inc}/s cash`;
    else if (b.kind === 'turret' && 'dps' in nextCfg) sub = `${nextCfg.dps} DPS • faster fire`;
    else if (b.kind === 'frost' && 'slow' in nextCfg)
      sub = `Slows ${Math.round(nextCfg.slow * 100)}% (${nextCfg.dur}s)`;
    else if (b.kind === 'drone' && 'hps' in nextCfg) sub = `Heals ${nextCfg.hps} HP/s`;
    else if (b.kind === 'overclock' && 'boost' in nextCfg)
      sub = `+${Math.round(nextCfg.boost * 100)}% adjacent boost`;

    const emeraldCost = nextCfg.emeraldCost ?? 0;
    const hasCash = s.cash >= nextCfg.cost;
    const hasEmeralds = s.emeralds >= emeraldCost;
    items.push({
      id: 'upgrade-slot',
      title: emeraldCost > 0 && !hasEmeralds ? 'Need Emeralds' : `Upgrade Lv.${b.lv + 2}`,
      subtitle:
        emeraldCost > 0 && !hasEmeralds
          ? `${sub} • Requires ${emeraldCost} 💎 (You have ${s.emeralds})`
          : sub,
      costLabel: emeraldCost > 0 ? `$${nextCfg.cost} + ${emeraldCost}💎` : `$${nextCfg.cost}`,
      enabled: hasCash && hasEmeralds,
      allowInsufficientTap: emeraldCost > 0 && !hasEmeralds,
      command: { type: 'buyOrUpgrade', target: 'upgradeSlot', slotIdx: target.idx },
      icon: emeraldCost > 0 ? 'emerald' : 'upgrade',
      tone: emeraldCost > 0 ? 'emerald' : 'default',
    });
  } else {
    items.push({
      id: 'slot-max',
      title: 'MAX LEVEL',
      subtitle: 'Fully upgraded',
      costLabel: 'MAX',
      enabled: false,
      command: null,
    });
  }

  const refund = ctx.getSellRefund(b.kind, b.lv);
  items.push({
    id: 'sell-slot',
    title: 'Sell (70%)',
    subtitle: 'Clear slot & refund',
    costLabel: `+$${refund}`,
    enabled: true,
    command: { type: 'sellSlot', slotIdx: target.idx },
    icon: 'sell',
    tone: 'sell',
  });

  const needsEmerald = Boolean(nextCfg && (nextCfg.emeraldCost ?? 0) > 0);
  return {
    title: `${currentCfg.name} (Lv.${b.lv + 1})`,
    badge:
      boostPct > 0
        ? needsEmerald
          ? `⚡ +${boostPct}% • 💎 ${s.emeralds}`
          : `⚡ +${boostPct}% BOOST`
        : needsEmerald
          ? `💎 ${s.emeralds} EMERALDS`
          : undefined,
    layout: 'actions',
    items,
  };
}

export function getHudSnapshot(
  ctx: HudViewModelContext,
  activeDrawerTarget: DrawerTarget | null,
): HudSnapshot {
  const mn = ctx.monster;
  const pSurv = ctx.getPlayerSurvivor();
  const room = pSurv && pSurv.roomId !== null ? ctx.rooms[pSurv.roomId] : null;
  const nextDoor = room ? Config.DOORS[room.doorLv + 1] : Config.DOORS[1];
  const nextBed = room ? Config.BEDS[room.bedLv + 1] : Config.BEDS[1];
  const nextGun = pSurv ? Config.GUNS[pSurv.gunLv + 1] : undefined;

  const inWoods = Boolean(pSurv && isPointInForest(pSurv.x, pSurv.y));
  const extractionPanic = Boolean(
    pSurv &&
      pSurv.alive &&
      (ctx.phase === 'PREP' || ctx.phase === 'DAY') &&
      ctx.phaseTimer <= Config.EXTRACTION_PANIC_SEC &&
      !ctx.inOwnRoom(pSurv) &&
      (inWoods || pSurv.roomId !== null),
  );
  const zombieInRange = Boolean(
    pSurv &&
      pSurv.alive &&
      pSurv.gunLv > 0 &&
      !ctx.inOwnRoom(pSurv) &&
      ctx.findNearestZombie(pSurv.x, pSurv.y, 235) !== null,
  );

  let aliveSurvivors = 0;
  let activeSirens: SirenBeaconHud[] = EMPTY_SIRENS;
  for (let i = 0; i < ctx.survivors.length; i++) {
    const sv = ctx.survivors[i];
    if (!sv.alive) continue;
    aliveSurvivors++;
    if (sv.sirenT > 0) {
      if (activeSirens === EMPTY_SIRENS) activeSirens = [];
      activeSirens.push({
        survivorId: sv.id,
        x: sv.x,
        y: sv.y,
        timer: Number(sv.sirenT.toFixed(1)),
      });
    }
  }

  const sabotageUnlocked = ctx.dayCount >= 2;
  let activePowerCuts: Array<{ roomId: number; timer: number }> = EMPTY_POWER_CUTS;
  for (let i = 0; i < ctx.rooms.length; i++) {
    const rm = ctx.rooms[i];
    if (rm.powerCutT > 0) {
      if (activePowerCuts === EMPTY_POWER_CUTS) activePowerCuts = [];
      activePowerCuts.push({ roomId: rm.id, timer: Math.ceil(rm.powerCutT) });
    }
  }

  let playerMimicActive = false;
  if (pSurv) {
    for (let i = 0; i < ctx.mimicCrates.length; i++) {
      if (ctx.mimicCrates[i].ownerId === pSurv.id) {
        playerMimicActive = true;
        break;
      }
    }
  }

  let survivorIncomingThreat = false;
  if (pSurv && pSurv.alive) {
    if (
      mn &&
      mn.hp > 0 &&
      mn.atkPhase === 'windup' &&
      mn.atkTargetType === 'survivor' &&
      Math.hypot(mn.x - pSurv.x, mn.y - pSurv.y) <= 95
    ) {
      survivorIncomingThreat = true;
    } else {
      for (let zi = 0; zi < ctx.zombies.length; zi++) {
        const z = ctx.zombies[zi];
        if (z.alive && z.atkPhase === 'windup' && Math.hypot(z.x - pSurv.x, z.y - pSurv.y) <= 72) {
          survivorIncomingThreat = true;
          break;
        }
      }
    }
  }

  let monsterIncomingThreat = false;
  if (ctx.playerRole === 'monster' && mn && mn.hp > 0) {
    if (ctx.hasHellZoneTelegraphThreatening(mn.x, mn.y)) {
      monsterIncomingThreat = true;
    } else {
      for (let ri = 0; ri < ctx.rooms.length && !monsterIncomingThreat; ri++) {
        const rm = ctx.rooms[ri];
        for (let si = 0; si < rm.slots.length; si++) {
          const b = rm.slots[si].building;
          if (
            b &&
            b.kind === 'turret' &&
            (b.lockT ?? 0) >= 0.16 &&
            Math.hypot((b.lockTx ?? -9999) - mn.x, (b.lockTy ?? -9999) - (mn.y - 12)) <= 44
          ) {
            monsterIncomingThreat = true;
            break;
          }
        }
      }
      if (!monsterIncomingThreat) {
        for (let pi = 0; pi < ctx.projectiles.length; pi++) {
          const p = ctx.projectiles[pi];
          if (
            !ctx.crateTargetedProjectiles.has(p) &&
            !ctx.pvpTargetedProjectiles.has(p) &&
            p.targetZombieId === undefined &&
            Math.hypot(p.x - mn.x, p.y - (mn.y - 10)) <= 76
          ) {
            monsterIncomingThreat = true;
            break;
          }
        }
      }
    }
  }

  return {
    mode: ctx.mode,
    phase: ctx.phase,
    phaseTimer: Math.max(0, Math.ceil(ctx.phaseTimer)),
    matchTimer: Math.max(0, Math.ceil(ctx.matchTimer)),
    dayCount: ctx.dayCount,
    nightCount: ctx.nightCount,
    playerRole: ctx.playerRole,
    monsterLv: mn ? mn.lv + 1 : 1,
    monsterHp: mn ? Math.ceil(mn.hp) : 0,
    monsterMaxHp: mn ? mn.maxHp : ctx.getScaledMonsterLevelHp(0),
    aliveSurvivors,
    totalSurvivors: ctx.survivors.length,
    survivor: pSurv
      ? {
          cash: Math.floor(pSurv.cash),
          emeralds: pSurv.emeralds,
          incomeRate: ctx.getIncomeRate(pSurv),
          roomId: pSurv.roomId,
          inOwnRoom: ctx.inOwnRoom(pSurv),
          doorLv: room ? room.doorLv + 1 : 1,
          doorCost: nextDoor ? nextDoor.cost : null,
          doorHp: room ? Math.ceil(room.doorHp) : Config.DOORS[0].hp,
          doorMaxHp: room ? room.doorMaxHp : Config.DOORS[0].hp,
          doorBroken: room ? room.doorBroken : false,
          repairCd: room ? Math.ceil(room.repairCd) : 0,
          repairActive: Boolean(room && room.repairActiveT > 0),
          bedLv: room ? room.bedLv + 1 : 1,
          bedCost: nextBed ? nextBed.cost : null,
          gunLv: pSurv.gunLv,
          gunCost: nextGun ? nextGun.cost : null,
          shotgunCd: Math.max(0, Number(pSurv.shootCd.toFixed(1))),
          monsterNearDoor: Boolean(
            room &&
              mn &&
              mn.hp > 0 &&
              ctx.phase === 'NIGHT' &&
              ctx.distanceToDoorBox(room, mn.x, mn.y) <= Config.SHOTGUN_DOOR_MANUAL_RANGE,
          ),
          isHunting: pSurv.isHunting,
          alive: pSurv.alive,
          inWoods,
          carriedLoot: pSurv.carriedLoot,
          zombieInRange,
          extractionPanic,
          extractionSeconds: Math.max(1, Math.ceil(ctx.phaseTimer)),
          dodgeCd: Math.max(0, Number((pSurv.dodgeCd ?? 0).toFixed(2))),
          dodgeMaxCd: pSurv.dodgeMaxCd ?? SURVIVOR_DODGE_CD,
          dodgeActive: (pSurv.dodgeT ?? 0) > 0,
          perfectBuffT: Math.max(0, Number((pSurv.perfectBuffT ?? 0).toFixed(2))),
          incomingThreat: survivorIncomingThreat,
          autoFire: ctx.playerAutoFire,
          isSleeping: pSurv.isSleeping,
          doorBraceWindow: Boolean(room && ctx.isDoorBraceWindowActive(room)),
        }
      : null,
    monster:
      ctx.playerRole === 'monster' && mn
        ? {
            lv: mn.lv + 1,
            xp: Math.floor(mn.xp),
            nextXp: ctx.getMonsterNextLevelXp(mn.lv),
            isMaxLv: mn.lv >= 7,
            evolutionStage: mn.evolutionStage,
            evolutions: mn.evolutions.length > 0 ? [...mn.evolutions] : EMPTY_EVO_IDS,
            blackoutT: Math.max(0, Number(mn.blackoutT.toFixed(2))),
            blackoutCd: Math.max(0, Number(mn.blackoutCd.toFixed(2))),
            phantomStepT: Math.max(0, Number(mn.phantomStepT.toFixed(2))),
            phantomStepCd: Math.max(0, Number(mn.phantomStepCd.toFixed(2))),
            siegeHitCount: mn.siegeHitCount,
            skills: {
              roar: { cd: Math.ceil(mn.skills.roar.cd), act: mn.skills.roar.act },
              frenzy: { cd: Math.ceil(mn.skills.frenzy.cd), act: mn.skills.frenzy.act },
              dash: { cd: Math.ceil(mn.skills.dash.cd), act: mn.skills.dash.act },
            },
            dodgeCd: Math.max(0, Number((mn.dodgeCd ?? 0).toFixed(2))),
            dodgeMaxCd: mn.dodgeMaxCd ?? MONSTER_DODGE_CD,
            dodgeActive: (mn.dodgeT ?? 0) > 0,
            perfectBuffT: Math.max(0, Number((mn.perfectBuffT ?? 0).toFixed(2))),
            incomingThreat: monsterIncomingThreat,
          }
        : null,
    drawer: getDrawerViewModel(ctx, activeDrawerTarget),
    mutationToast: null,
    contractOffer: {
      options: [...ctx.contractOffer.options],
      timer: ctx.contractOffer.timer,
      activeId: ctx.contractOffer.activeId,
      resolved: ctx.contractOffer.resolved,
    },
    supplyDrop: ctx.supplyDrop ? { ...ctx.supplyDrop } : null,
    ruinLoot: ctx.ruinLoot.length > 0 ? ctx.ruinLoot.map((p) => ({ ...p })) : EMPTY_RUIN_LOOT,
    blackoutT: mn ? Math.max(0, Number(mn.blackoutT.toFixed(2))) : 0,
    blackoutCd: mn ? Math.max(0, Number(mn.blackoutCd.toFixed(2))) : 0,
    sabotageUnlocked,
    sabotage: pSurv
      ? {
          unlocked: sabotageUnlocked,
          powerCutCost: getPowerCutCost(pSurv.powerCutUses),
          powerCutCd: Math.max(0, Math.ceil(pSurv.powerCutCd)),
          mimicCrateCd: Math.max(0, Math.ceil(pSurv.mimicCrateCd)),
          mimicCrateActive: playerMimicActive,
          activePowerCuts,
        }
      : null,
    survivorStunT: pSurv ? Math.max(0, Number(pSurv.stunT.toFixed(2))) : 0,
    survivorSirenT: pSurv ? Math.max(0, Number(pSurv.sirenT.toFixed(2))) : 0,
    mimicCrates:
      ctx.mimicCrates.length > 0 ? ctx.mimicCrates.map((c) => ({ ...c })) : EMPTY_MIMICS,
    activeSirens,
    crimsonFootprints:
      ctx.crimsonFootprints.length > 0
        ? ctx.crimsonFootprints.map((fp) => ({ ...fp }))
        : EMPTY_FOOTPRINTS,
    monsterEvoOffer: {
      tier: ctx.monsterEvoOffer.tier,
      options:
        ctx.monsterEvoOffer.options.length > 0
          ? [...ctx.monsterEvoOffer.options]
          : EMPTY_EVO_IDS,
      timer: ctx.monsterEvoOffer.timer,
      resolved: ctx.monsterEvoOffer.resolved,
    },
    monsterEvolutions:
      mn && mn.evolutions.length > 0 ? [...mn.evolutions] : EMPTY_EVO_IDS,
    defenderScreenShake: ctx.defenderShakeT > 0,
    nightEventTelegraph: ctx.nightEventTelegraph ? { ...ctx.nightEventTelegraph } : null,
    nightEvent: ctx.nightEvent ? { ...ctx.nightEvent } : null,
    greedPacks:
      ctx.greedPacks.length > 0 ? ctx.greedPacks.map((g) => ({ ...g })) : EMPTY_GREED_PACKS,
  };
}
