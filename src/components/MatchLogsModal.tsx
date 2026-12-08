import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAllMatchLogs,
  deleteMatchLog,
  formatMatchDuration,
  formatPlaytestReport,
  getMatchLogs,
  type MatchLogRecord,
} from '../services/matchLogger';

interface MatchLogsModalProps {
  onClose: () => void;
}

type LogFilterMode = 'all' | '10' | '5';

function ClipboardGeomIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function LogsHeaderIcon({ className = 'w-4 h-4' }: { className?: string }) {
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
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>
  );
}

export function MatchLogsModal({ onClose }: MatchLogsModalProps) {
  const [logs, setLogs] = useState<MatchLogRecord[]>(() => getMatchLogs());
  const [filterMode, setFilterMode] = useState<LogFilterMode>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const [showRawBox, setShowRawBox] = useState(false);

  const hiddenTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const rawTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!confirmClear) return;
    const t = window.setTimeout(() => setConfirmClear(false), 3200);
    return () => window.clearTimeout(t);
  }, [confirmClear]);

  useEffect(() => {
    if (copyStatus === 'idle') return;
    const t = window.setTimeout(() => setCopyStatus('idle'), 2400);
    return () => window.clearTimeout(t);
  }, [copyStatus]);

  const filterLimit = filterMode === '10' ? 10 : filterMode === '5' ? 5 : undefined;

  const visibleLogs = useMemo(
    () => (filterLimit ? logs.slice(0, filterLimit) : logs),
    [logs, filterLimit],
  );

  const summary = useMemo(() => {
    const total = visibleLogs.length;
    const wins = visibleLogs.reduce((acc, item) => acc + (item.outcome === 'WIN' ? 1 : 0), 0);
    const losses = total - wins;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;

    const tiers = [
      { label: 'Lv.1-4', wins: 0, total: 0 },
      { label: 'Lv.5-9', wins: 0, total: 0 },
      { label: 'Lv.10-14', wins: 0, total: 0 },
      { label: 'Lv.15+', wins: 0, total: 0 },
    ];
    for (let i = 0; i < visibleLogs.length; i++) {
      const l = visibleLogs[i];
      const idx =
        l.accountLevel <= 4 ? 0 : l.accountLevel <= 9 ? 1 : l.accountLevel <= 14 ? 2 : 3;
      tiers[idx].total += 1;
      if (l.outcome === 'WIN') tiers[idx].wins += 1;
    }
    return { total, wins, losses, winRate, tiers };
  }, [visibleLogs]);

  const reportText = useMemo(
    () => formatPlaytestReport(logs, filterLimit),
    [logs, filterLimit],
  );

  const copyUsingHiddenTextarea = (text: string): boolean => {
    const el = hiddenTextareaRef.current;
    if (!el) return false;
    try {
      el.value = text;
      el.removeAttribute('disabled');
      el.focus();
      el.select();
      el.setSelectionRange(0, text.length);
      return document.execCommand('copy');
    } catch {
      return false;
    }
  };

  const handleCopyReport = async () => {
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(reportText);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      copied = copyUsingHiddenTextarea(reportText);
    }
    if (copied) {
      setCopyStatus('copied');
    } else {
      setCopyStatus('fallback');
      setShowRawBox(true);
    }
  };

  const handleDeleteOne = (id: string) => {
    setLogs(deleteMatchLog(id));
  };

  const handleClearAllClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setLogs(clearAllMatchLogs());
    setConfirmClear(false);
  };

  return (
    <div
      data-testid="match-logs-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Playtest Match Logs"
      className="absolute inset-0 z-50 flex flex-col bg-[#050811]/96 text-slate-100 overflow-hidden"
    >
      {/* Hidden offscreen textarea for bulletproof mobile/iframe execCommand fallback */}
      <textarea
        ref={hiddenTextareaRef}
        readOnly
        aria-hidden="true"
        tabIndex={-1}
        value={reportText}
        className="fixed -left-[9999px] top-0 w-1 h-1 opacity-0 pointer-events-none"
      />

      {/* Sticky Header + Summary + Controls */}
      <div className="shrink-0 bg-[#090f1d] border-b border-white/12 px-3 pt-2.5 pb-2.5 flex flex-col gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
              <LogsHeaderIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black tracking-wide uppercase text-white leading-none">
                Playtest Match Logs
              </h2>
              <p className="text-[10px] text-slate-400 leading-tight mt-0.5 truncate">
                Last {logs.length}/50 stored locally · AI balance report
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="match-logs-close-btn"
            aria-label="Close Match Logs"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/14 text-slate-200 text-sm font-black flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Top Stats Summary + Tier Breakdown */}
        <div className="rounded-xl bg-[#060b16] border border-white/10 p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span
                data-testid="match-logs-total"
                className="text-sm font-black font-mono-num tabular-nums text-white"
              >
                {summary.total} {summary.total === 1 ? 'Match' : 'Matches'}
              </span>
              <span className="text-[11px] font-extrabold font-mono-num tabular-nums text-slate-300">
                <span className="text-emerald-300">{summary.wins}W</span>
                {' - '}
                <span className="text-rose-300">{summary.losses}L</span>
              </span>
            </div>
            <span
              data-testid="match-logs-winrate"
              className="text-xs font-black font-mono-num tabular-nums text-sky-300"
            >
              {summary.winRate}% WR
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {summary.tiers.map((tier) => {
              const tierWr = tier.total > 0 ? Math.round((tier.wins / tier.total) * 100) : null;
              return (
                <div
                  key={tier.label}
                  className="rounded-md bg-[#0b1324] border border-white/8 px-1.5 py-1 flex flex-col leading-tight min-w-0"
                >
                  <span className="text-[8.5px] font-bold text-slate-400 truncate">
                    {tier.label}
                  </span>
                  <span className="text-[10px] font-black font-mono-num tabular-nums text-slate-100 truncate">
                    {tier.total > 0 ? `${tier.wins}/${tier.total} · ${tierWr}%` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter Chips + Copy Report + Raw Toggle + Clear All */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#060b16] border border-white/10">
            {(
              [
                { id: 'all', label: 'All' },
                { id: '10', label: 'Last 10' },
                { id: '5', label: 'Last 5' },
              ] as const
            ).map((chip) => {
              const active = filterMode === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  data-testid={`logs-filter-${chip.id}`}
                  aria-pressed={active}
                  onClick={() => setFilterMode(chip.id)}
                  className={`min-h-[28px] px-2 rounded-md text-[10px] font-extrabold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="logs-raw-toggle-btn"
              onClick={() => setShowRawBox((prev) => !prev)}
              className={`min-h-[30px] px-2 rounded-lg border text-[10px] font-extrabold tracking-wide cursor-pointer whitespace-nowrap ${
                showRawBox
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-[#0c1426] border-white/14 text-slate-300 hover:text-white'
              }`}
            >
              Raw
            </button>

            <button
              type="button"
              data-testid="logs-clear-all-btn"
              disabled={logs.length === 0}
              onClick={handleClearAllClick}
              className={`min-h-[30px] px-2.5 rounded-lg border text-[10px] font-extrabold tracking-wide cursor-pointer whitespace-nowrap transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                confirmClear
                  ? 'bg-rose-600 border-rose-300 text-white'
                  : 'bg-[#170b12] border-rose-500/40 text-rose-200 hover:border-rose-400'
              }`}
            >
              {confirmClear ? 'Confirm Clear?' : 'Clear All'}
            </button>
          </div>
        </div>

        {/* Primary 1-Click Copy Report Button + Copied! Feedback Badge */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="logs-copy-report-btn"
            onClick={handleCopyReport}
            className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black tracking-wide uppercase flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 transition-transform shadow-[0_4px_14px_rgba(16,185,129,0.28)]"
          >
            <ClipboardGeomIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Copy Balance Report</span>
          </button>

          {copyStatus === 'copied' && (
            <span
              data-testid="logs-copied-badge"
              className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-950/90 border border-emerald-400/70 text-[10.5px] font-black text-emerald-200 whitespace-nowrap"
            >
              Copied!
            </span>
          )}
          {copyStatus === 'fallback' && (
            <span
              data-testid="logs-copy-fallback-badge"
              className="shrink-0 px-2 py-1.5 rounded-lg bg-amber-950/90 border border-amber-400/70 text-[10px] font-extrabold text-amber-200 whitespace-nowrap"
            >
              Select Below
            </span>
          )}
        </div>

        {/* Expandable Raw Text Fallback Box */}
        {showRawBox && (
          <div className="flex flex-col gap-1 pt-0.5">
            <div className="flex items-center justify-between text-[9.5px] text-slate-400">
              <span>Raw Copyable Report ({visibleLogs.length} runs)</span>
              <button
                type="button"
                onClick={() => {
                  const el = rawTextareaRef.current;
                  if (el) {
                    el.focus();
                    el.select();
                    el.setSelectionRange(0, el.value.length);
                  }
                }}
                className="text-sky-300 font-bold hover:underline cursor-pointer"
              >
                Select All
              </button>
            </div>
            <textarea
              ref={rawTextareaRef}
              data-testid="logs-raw-textarea"
              readOnly
              value={reportText}
              rows={5}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg bg-[#04070e] border border-white/15 p-2 text-[10px] font-mono text-slate-200 leading-relaxed resize-none focus:outline-none focus:border-sky-400"
            />
          </div>
        )}
      </div>

      {/* Scrollable Match Cards List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 flex flex-col gap-2">
        {visibleLogs.length === 0 ? (
          <div
            data-testid="match-logs-empty"
            className="my-auto py-10 px-4 text-center rounded-2xl border border-dashed border-white/12 bg-[#090f1d]/60 flex flex-col items-center gap-1.5"
          >
            <span className="text-xs font-black uppercase tracking-wider text-slate-300">
              No Matches Logged Yet
            </span>
            <p className="text-[11px] text-slate-400 max-w-[250px] leading-snug">
              Complete a match (win or loss) and every telemetry metric will automatically appear here.
            </p>
          </div>
        ) : (
          visibleLogs.map((entry) => {
            const isWin = entry.outcome === 'WIN';
            return (
              <article
                key={entry.id}
                data-testid={`match-log-card-${entry.matchNumber}`}
                className={`rounded-xl border p-2.5 flex flex-col gap-1.5 ${
                  isWin
                    ? 'bg-[#071813]/92 border-emerald-500/45'
                    : 'bg-[#190910]/92 border-rose-500/45'
                }`}
              >
                {/* Card Header: #num, Lv, Outcome, Time - Cause, Delete */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-[11px] font-black font-mono-num text-slate-200">
                      #{entry.matchNumber}
                    </span>
                    <span className="text-[10.5px] font-extrabold font-mono-num text-sky-300">
                      Lv.{entry.accountLevel}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-black tracking-wider uppercase ${
                        isWin
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/45'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-400/45'
                      }`}
                    >
                      {entry.outcome}
                    </span>
                    <span className="text-[10.5px] font-bold font-mono-num text-slate-200 whitespace-nowrap">
                      {formatMatchDuration(entry.durationSec)} · {entry.deathCause}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid={`delete-match-log-${entry.matchNumber}`}
                    aria-label={`Delete match #${entry.matchNumber}`}
                    onClick={() => handleDeleteOne(entry.id)}
                    className="w-6 h-6 rounded-md bg-white/8 hover:bg-rose-500/30 border border-white/10 text-slate-300 hover:text-white text-xs font-black flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-colors"
                  >
                    ×
                  </button>
                </div>

                {/* Economy & Extraction Row */}
                <div className="grid grid-cols-4 gap-1 text-[10px] font-mono-num tabular-nums">
                  <div className="rounded bg-black/25 px-1.5 py-1 border border-white/6 truncate">
                    <span className="text-slate-400">Room </span>
                    <span className="font-extrabold text-amber-300">${entry.roomCashEarned}</span>
                  </div>
                  <div className="rounded bg-black/25 px-1.5 py-1 border border-white/6 truncate">
                    <span className="text-slate-400">Woods </span>
                    <span className="font-extrabold text-emerald-300">${entry.forestCashEarned}</span>
                  </div>
                  <div className="rounded bg-black/25 px-1.5 py-1 border border-white/6 truncate">
                    <span className="text-slate-400">E </span>
                    <span className="font-extrabold text-teal-200">
                      {entry.emeraldsLooted}/{entry.emeraldsExtracted}
                    </span>
                  </div>
                  <div className="rounded bg-black/25 px-1.5 py-1 border border-white/6 truncate">
                    <span className="text-slate-400">Out </span>
                    <span className="font-extrabold text-sky-200">{entry.outsideForestPct}%</span>
                  </div>
                </div>

                {/* Defense, Boss, Loadout Row */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-300 font-mono-num">
                  <span>
                    Door:L{entry.maxDoorLv} · Turret:L{entry.maxTurretLv}
                  </span>
                  <span className="text-rose-200 font-bold">
                    Boss:Lv.{entry.bossFinalLv} ({entry.bossFinalHpPct}%)
                  </span>
                  <span className="text-slate-200 font-sans font-semibold">
                    {entry.weapons.join('+')}
                  </span>
                  <span className="text-amber-200 font-sans font-semibold">
                    Card:{entry.contractName}
                  </span>
                  <span>Talents:{entry.talentsSummary}</span>
                  <span>BM:{entry.bmItemsUsed}</span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
