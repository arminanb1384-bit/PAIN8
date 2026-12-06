import test from 'node:test';
import assert from 'node:assert/strict';
import { NullAudio } from './audio';
import { BotController, NoopController, shouldRetargetDoor } from './bots';
import { GameEngine } from './engine';
import { GridNav } from './nav';
import type { GameCommand } from './types';

test('BotController is strictly decoupled and drives bots solely via dispatch commands', () => {
  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const bots = new BotController(nav);

  const roster = GameEngine.buildRoster('survivor');
  engine.startMatch('survivor', roster);

  const recorded: Array<{ actorId: string; cmd: GameCommand }> = [];
  bots.update(0.05, engine, (actorId, cmd) => {
    recorded.push({ actorId, cmd });
    engine.dispatch(actorId, cmd);
  });

  // All 3 non-player survivors should have dispatched walkToRoom commands to claim rooms
  const claimCmds = recorded.filter((r) => r.cmd.type === 'walkToRoom');
  assert.equal(claimCmds.length, 3);
  assert.ok(
    claimCmds.every((r) => r.actorId !== engine.getPlayerSurvivor()!.id),
    'BotController must never dispatch commands for the human player',
  );
});

test('Engine functions cleanly when BotController is swapped for NoopController (multiplayer readiness)', () => {
  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const noop = new NoopController();

  const roster = GameEngine.buildRoster('survivor');
  engine.startMatch('survivor', roster);

  const botStartX = engine.survivors[1].x;
  for (let i = 0; i < 20; i++) {
    noop.update(0.05, engine, (id, cmd) => engine.dispatch(id, cmd));
    engine.update(0.05);
  }

  // Engine still advances timers and physics without bots touching anything
  assert.ok(engine.matchTimer < 210);
  assert.equal(engine.survivors[1].x, botStartX);
});

test('Monster bot enters Wounded Escape at <30% HP and heads south toward bottom Hell Zone', () => {
  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const bots = new BotController(nav);

  const roster = GameEngine.buildRoster('survivor');
  engine.startMatch('survivor', roster);
  engine.matchAccountLevel = 10;
  nav.setAccountLevel(10);
  engine.phase = 'NIGHT';

  const m = engine.monster!;
  m.x = 360;
  m.y = 700;
  m.hp = Math.floor(m.maxHp * 0.25);

  const commands: GameCommand[] = [];
  bots.update(0.05, engine, (actorId, cmd) => {
    if (actorId === m.id) commands.push(cmd);
    engine.dispatch(actorId, cmd);
  });

  const moveCmd = commands.find((c) => c.type === 'moveVec');
  assert.ok(moveCmd && moveCmd.type === 'moveVec', 'Wounded monster bot should move toward Hell Zone');
  assert.ok(moveCmd.dy > 0.3, 'Wounded monster bot should head south toward bottom Hell Zone');
  assert.equal(m.woundedEscapeActive, true, 'Monster should flag woundedEscapeActive below 30% HP');
});

test('Monster bot commits >=4.5s at door, hisses, enforces 6-9s Player-Target Cooldown, and retargets fortified door after losing >38% max HP', () => {
  assert.equal(shouldRetargetDoor(520, 340, 520), false); // 34.6% loss
  assert.equal(shouldRetargetDoor(520, 310, 520), true); // 40.4% loss

  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const bots = new BotController(nav, () => 0.1);

  const roster = GameEngine.buildRoster('survivor');
  engine.startMatch('survivor', roster);
  engine.phase = 'NIGHT';

  for (let i = 0; i < engine.survivors.length; i++) {
    const s = engine.survivors[i];
    const rm = engine.rooms[i];
    rm.ownerId = s.id;
    s.roomId = rm.id;
    s.x = rm.bed.x;
    s.y = rm.bed.y;
    rm.doorLv = 2;
    rm.doorMaxHp = 720;
    rm.doorHp = 720;
  }

  const m = engine.monster!;
  m.x = engine.rooms[0].door.outX;
  m.y = engine.rooms[0].door.outY;
  bots.update(0.05, engine, (id, cmd) => engine.dispatch(id, cmd));

  // Deal >38% max HP damage early (staying above 26% wounded retreat threshold)
  m.hp = Math.round(m.maxHp * 0.55);

  // Before 4.5s of active door commitment, Monster must NOT prematurely flee
  const earlyCmds: GameCommand[] = [];
  for (let i = 0; i < 40; i++) {
    bots.update(0.05, engine, (actorId, cmd) => {
      if (actorId === m.id) earlyCmds.push(cmd);
      engine.dispatch(actorId, cmd);
    });
  }
  assert.equal(
    earlyCmds.some((c) => c.type === 'hiss'),
    false,
    'Monster must commit at least 4.5s at the door before turret-repel break-off',
  );

  // Continue active siege past 4.5s commitment -> now turret-repel (>38% HP loss) breaks off cleanly
  const lateCmds: GameCommand[] = [];
  for (let i = 0; i < 70; i++) {
    bots.update(0.05, engine, (actorId, cmd) => {
      if (actorId === m.id) lateCmds.push(cmd);
      engine.dispatch(actorId, cmd);
    });
    if (lateCmds.some((c) => c.type === 'hiss')) break;
  }

  assert.ok(
    lateCmds.some((c) => c.type === 'hiss'),
    'Monster bot should dispatch hiss command when repelled after >=4.5s door commitment',
  );
  const cd = m.playerTargetCooldownT ?? 0;
  assert.ok(
    cd >= 5.9 && cd <= 9.0,
    `Breaking off from Player door must apply 6-9s Player-Target Cooldown aligned with detour (got ${cd.toFixed(2)}s)`,
  );
});

test('Monster ignores ambient AI-bot gunfire when Player is sheltered during BUILD_UP, while still investigating Sound Decoys and exposed Player ripples', () => {
  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const bots = new BotController(nav, () => 0.1);

  engine.startMatch('survivor', GameEngine.buildRoster('survivor'));
  engine.phase = 'NIGHT';

  for (let i = 0; i < engine.survivors.length; i++) {
    const s = engine.survivors[i];
    const rm = engine.rooms[i];
    rm.ownerId = s.id;
    s.roomId = rm.id;
    s.x = rm.bed.x;
    s.y = rm.bed.y;
  }

  const m = engine.monster!;
  m.x = 360;
  m.y = 560;
  const bot = engine.survivors[1];

  // Ambient AI-bot noise ripple nearby while Player is safely in own room during BUILD_UP -> ignored!
  engine.noiseRipples = [];
  engine.emitNoiseRipple(360, 480, 260, '#fbbf24', bot.id);
  bots.update(0.05, engine, (id, cmd) => engine.dispatch(id, cmd));
  assert.equal(
    m.awarenessState,
    'PATROL',
    'Ambient AI-bot gunfire must NOT hijack Monster into 7s INVESTIGATE detours while Player is sheltered in BUILD_UP',
  );

  // Black Market Sound Decoy still triggers INVESTIGATE cleanly!
  engine.noiseRipples = [];
  engine.emitNoiseRipple(360, 480, 290, '#38bdf8', 'decoy');
  bots.update(0.05, engine, (id, cmd) => engine.dispatch(id, cmd));
  assert.equal(
    m.awarenessState,
    'INVESTIGATE',
    'Black Market Sound Decoy must still trigger INVESTIGATE',
  );

  // Exposed Human Player outside their room emitting loud noise still triggers INVESTIGATE!
  bots.reset();
  engine.noiseRipples = [];
  const player = engine.getPlayerSurvivor()!;
  player.x = 360;
  player.y = 430; // Outside Room 0, behind Monster's south-facing cone
  engine.emitNoiseRipple(360, 430, 260, '#fbbf24', player.id);
  bots.update(0.05, engine, (id, cmd) => engine.dispatch(id, cmd));
  assert.equal(
    m.awarenessState,
    'INVESTIGATE',
    'Loud noise from an exposed Human Player outside their room must still trigger INVESTIGATE',
  );
});

test('Monster bot has NO cross-map omniscience in Cursed Woods and only chases when survivor enters vision cone', () => {
  const nav = new GridNav();
  const engine = new GameEngine(new NullAudio(), nav);
  const bots = new BotController(nav, () => 0.1);

  const roster = GameEngine.buildRoster('survivor');
  engine.startMatch('survivor', roster);
  engine.phase = 'NIGHT';

  for (let i = 1; i < engine.survivors.length; i++) {
    const s = engine.survivors[i];
    const rm = engine.rooms[i];
    rm.ownerId = s.id;
    s.roomId = rm.id;
    s.x = rm.bed.x;
    s.y = rm.bed.y;
  }
  const player = engine.getPlayerSurvivor()!;
  player.roomId = 0;
  engine.rooms[0].ownerId = player.id;
  // Player roaming far away in North Cursed Woods (>900px from Monster)
  player.x = 360;
  player.y = -320;

  const m = engine.monster!;
  m.x = 360;
  m.y = 640;

  bots.update(0.05, engine, (actorId, cmd) => engine.dispatch(actorId, cmd));
  assert.notEqual(
    m.awarenessState,
    'CHASE',
    'Monster must NOT omnisciently chase a survivor 960px away in the forest',
  );
  assert.equal(m.hunterChaseActive, false);

  // Now step directly in front of the Monster's unobstructed South-facing vision cone (within 120px)
  player.x = 360;
  player.y = 750;
  bots.update(0.05, engine, (actorId, cmd) => engine.dispatch(actorId, cmd));
  assert.equal(
    m.awarenessState,
    'CHASE',
    'Monster must enter CHASE (!) when exposed survivor enters directional vision cone',
  );
  assert.equal(m.hunterChaseActive, true);
});

