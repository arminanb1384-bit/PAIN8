export const MATCH_LOGS_STORAGE_KEY = 'yna_match_logs_v1';
export const MAX_MATCH_LOGS = 50;

export type MatchLogOutcome = 'WIN' | 'LOSS';

export interface MatchLogRecord {
  id: string;
  matchNumber: number;
  timestamp: number;
  playerName: string;
  accountLevel: number;
  outcome: MatchLogOutcome;
  deathCause: string;
  durationSec: number;
  roomCashEarned: number;
  forestCashEarned: number;
  emeraldsLooted: number;
  emeraldsExtracted: number;
  outsideForestPct: number;
  maxDoorLv: number;
  maxTurretLv: number;
  bossFinalLv: number;
  bossFinalHpPct: number;
  contractName: string;
  weapons: string[];
  talentsSummary: string;
  bmItemsUsed: number;
}

export type NewMatchLogInput = Omit<MatchLogRecord, 'id' | 'matchNumber' | 'timestamp'>;

interface StoredMatchLogsPayload {
  nextMatchNumber: number;
  logs: MatchLogRecord[];
}

function readStore(): StoredMatchLogsPayload {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { nextMatchNumber: 1, logs: [] };
  }
  try {
    const raw = window.localStorage.getItem(MATCH_LOGS_STORAGE_KEY);
    if (!raw) return { nextMatchNumber: 1, logs: [] };
    const parsed = JSON.parse(raw) as Partial<StoredMatchLogsPayload> | MatchLogRecord[] | null;
    if (Array.isArray(parsed)) {
      const logs = parsed.slice(0, MAX_MATCH_LOGS);
      const maxNum = logs.reduce((acc, item) => Math.max(acc, item.matchNumber || 0), 0);
      return { nextMatchNumber: maxNum + 1, logs };
    }
    if (parsed && Array.isArray(parsed.logs)) {
      const logs = parsed.logs.slice(0, MAX_MATCH_LOGS);
      const maxNum = logs.reduce((acc, item) => Math.max(acc, item.matchNumber || 0), 0);
      const nextNum =
        typeof parsed.nextMatchNumber === 'number' && Number.isFinite(parsed.nextMatchNumber)
          ? Math.max(maxNum + 1, Math.floor(parsed.nextMatchNumber))
          : maxNum + 1;
      return { nextMatchNumber: nextNum, logs };
    }
  } catch {
    // Ignore corrupted storage and return clean empty state
  }
  return { nextMatchNumber: 1, logs: [] };
}

function writeStore(payload: StoredMatchLogsPayload): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const bounded: StoredMatchLogsPayload = {
      nextMatchNumber: Math.max(1, Math.floor(payload.nextMatchNumber)),
      logs: payload.logs.slice(0, MAX_MATCH_LOGS),
    };
    window.localStorage.setItem(MATCH_LOGS_STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore storage quota or restricted-mode failures
  }
}

export function getMatchLogs(): MatchLogRecord[] {
  return readStore().logs;
}

export function logMatchResult(input: NewMatchLogInput): MatchLogRecord | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  const store = readStore();
  const timestamp = Date.now();
  const matchNumber = store.nextMatchNumber;
  const record: MatchLogRecord = {
    ...input,
    id: `m_${matchNumber}_${timestamp}`,
    matchNumber,
    timestamp,
    accountLevel: Math.max(1, Math.round(input.accountLevel || 1)),
    durationSec: Math.max(0, Math.round(input.durationSec || 0)),
    roomCashEarned: Math.max(0, Math.round(input.roomCashEarned || 0)),
    forestCashEarned: Math.max(0, Math.round(input.forestCashEarned || 0)),
    emeraldsLooted: Math.max(0, Math.round(input.emeraldsLooted || 0)),
    emeraldsExtracted: Math.max(0, Math.round(input.emeraldsExtracted || 0)),
    outsideForestPct: Math.max(0, Math.min(100, Math.round(input.outsideForestPct || 0))),
    maxDoorLv: Math.max(0, Math.round(input.maxDoorLv || 0)),
    maxTurretLv: Math.max(0, Math.round(input.maxTurretLv || 0)),
    bossFinalLv: Math.max(1, Math.round(input.bossFinalLv || 1)),
    bossFinalHpPct: Math.max(0, Math.min(100, Math.round(input.bossFinalHpPct || 0))),
    bmItemsUsed: Math.max(0, Math.round(input.bmItemsUsed || 0)),
    weapons: input.weapons.length > 0 ? [...input.weapons] : ['Pistol'],
    contractName: input.contractName || 'None',
    talentsSummary: input.talentsSummary || 'None',
    playerName: input.playerName || 'Player',
    deathCause: input.deathCause || (input.outcome === 'WIN' ? 'Survived' : 'Boss'),
  };
  const nextLogs = [record, ...store.logs].slice(0, MAX_MATCH_LOGS);
  writeStore({
    nextMatchNumber: matchNumber + 1,
    logs: nextLogs,
  });
  return record;
}

export function deleteMatchLog(id: string): MatchLogRecord[] {
  const store = readStore();
  const nextLogs = store.logs.filter((entry) => entry.id !== id);
  writeStore({
    nextMatchNumber: store.nextMatchNumber,
    logs: nextLogs,
  });
  return nextLogs;
}

export function clearAllMatchLogs(): MatchLogRecord[] {
  writeStore({
    nextMatchNumber: 1,
    logs: [],
  });
  return [];
}

export function formatMatchDuration(durationSec: number): string {
  const safe = Math.max(0, Math.floor(durationSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface TierStats {
  label: string;
  wins: number;
  losses: number;
}

function summarizeTiers(logs: readonly MatchLogRecord[]): string {
  const tiers: TierStats[] = [
    { label: 'Lv.1-4', wins: 0, losses: 0 },
    { label: 'Lv.5-9', wins: 0, losses: 0 },
    { label: 'Lv.10-14', wins: 0, losses: 0 },
    { label: 'Lv.15+', wins: 0, losses: 0 },
  ];
  for (let i = 0; i < logs.length; i++) {
    const l = logs[i];
    const tierIdx =
      l.accountLevel <= 4 ? 0 : l.accountLevel <= 9 ? 1 : l.accountLevel <= 14 ? 2 : 3;
    if (l.outcome === 'WIN') {
      tiers[tierIdx].wins += 1;
    } else {
      tiers[tierIdx].losses += 1;
    }
  }
  return tiers
    .map((t) => {
      const total = t.wins + t.losses;
      if (total === 0) return `${t.label} (0m)`;
      const wr = Math.round((t.wins / total) * 100);
      return `${t.label} (${t.wins}W-${t.losses}L, ${wr}%)`;
    })
    .join(' | ');
}

export function formatPlaytestReport(logs: readonly MatchLogRecord[], limit?: number): string {
  const subset =
    typeof limit === 'number' && limit > 0 ? logs.slice(0, limit) : logs.slice();
  const total = subset.length;
  const wins = subset.reduce((acc, item) => acc + (item.outcome === 'WIN' ? 1 : 0), 0);
  const losses = total - wins;
  const wr = total > 0 ? Math.round((wins / total) * 100) : 0;
  const playerName = subset[0]?.playerName || 'Player';
  const tierLine = summarizeTiers(subset);

  const lines: string[] = [
    "=== YOU'RE NOT ALONE — PLAYTEST REPORT ===",
    `Player: ${playerName} | Total Logged: ${total} Matches (${wins}W - ${losses}L | ${wr}%)`,
    `By Tier: ${tierLine}`,
    '',
  ];

  if (total === 0) {
    lines.push('No matches logged yet.');
    return lines.join('\n');
  }

  for (let i = 0; i < subset.length; i++) {
    const m = subset[i];
    const timeStr = formatMatchDuration(m.durationSec);
    const weaponsStr = m.weapons.length > 0 ? m.weapons.join('+') : 'Pistol';
    lines.push(
      `#${m.matchNumber} | Lv.${m.accountLevel} | ${m.outcome} (${timeStr} - ${m.deathCause}) | Room:$${m.roomCashEarned} Forest:$${m.forestCashEarned} | E:${m.emeraldsLooted}/${m.emeraldsExtracted} | Out:${m.outsideForestPct}% | Door:L${m.maxDoorLv} Turret:L${m.maxTurretLv} | Boss:Lv.${m.bossFinalLv} (${m.bossFinalHpPct}% HP) | ${weaponsStr} | Card:${m.contractName} | Talents:${m.talentsSummary} | BM:${m.bmItemsUsed}`,
    );
  }

  return lines.join('\n');
}
