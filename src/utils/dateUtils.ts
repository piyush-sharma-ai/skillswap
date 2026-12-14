export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDateOnly(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatTimeRange(startIso: string, endIso: string): string {
  return `${formatTimeOnly(startIso)} – ${formatTimeOnly(endIso)}`;
}

export function isPast(iso: string, nowMs: number = Date.now()): boolean {
  return new Date(iso).getTime() <= nowMs;
}

export function isFuture(iso: string, nowMs: number = Date.now()): boolean {
  return new Date(iso).getTime() > nowMs;
}

export function hasStartPassed(iso: string, nowMs: number = Date.now()): boolean {
  return nowMs >= new Date(iso).getTime();
}

export function hoursUntil(iso: string, nowMs: number = Date.now()): number {
  return (new Date(iso).getTime() - nowMs) / (1000 * 60 * 60);
}

export function doIntervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = new Date(startA).getTime();
  const a1 = new Date(endA).getTime();
  const b0 = new Date(startB).getTime();
  const b1 = new Date(endB).getTime();
  return a0 < b1 && b0 < a1;
}

export function addMinutesIso(startIso: string, minutes: number): string {
  const ms = new Date(startIso).getTime() + minutes * 60 * 1000;
  return new Date(ms).toISOString();
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const mins = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${mins}`;
}
