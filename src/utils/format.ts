/**
 * Small formatting helpers used across screens.
 */

export function formatDate(unixSecondsOrIso: string | number | undefined | null): string {
  if (!unixSecondsOrIso) return '—';
  const n = typeof unixSecondsOrIso === 'string' ? Number(unixSecondsOrIso) : unixSecondsOrIso;
  let date: Date;
  if (!Number.isNaN(n) && n > 0) {
    date = new Date(n * 1000);
  } else if (typeof unixSecondsOrIso === 'string') {
    date = new Date(unixSecondsOrIso);
  } else {
    return '—';
  }
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelative(unixSecondsOrIso: string | number | undefined | null): string {
  if (!unixSecondsOrIso) return '—';
  const n = typeof unixSecondsOrIso === 'string' ? Number(unixSecondsOrIso) : unixSecondsOrIso;
  let ts: number;
  if (!Number.isNaN(n) && n > 0) {
    ts = n * 1000;
  } else if (typeof unixSecondsOrIso === 'string') {
    ts = new Date(unixSecondsOrIso).getTime();
  } else {
    return '—';
  }
  if (Number.isNaN(ts)) return '—';
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d}d ago`;
  return formatDate(unixSecondsOrIso);
}

export function compactNumber(n: number | string | undefined | null): string {
  const num = typeof n === 'string' ? Number(n) : n;
  if (num === undefined || num === null || Number.isNaN(num as number)) return '0';
  const v = num as number;
  if (v < 1000) return String(v);
  if (v < 1_000_000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}
