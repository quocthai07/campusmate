export type FocusTimer = {
  id: string;
  minutes: number;
  points: number;
  startedAt: number;
  runningSince: number | null;
  remainingMs: number;
};

export type CompletedFocusPayload = {
  id: string; minutes: number; points: number; startedAt: string; endedAt: string;
};

export function startFocusTimer(id: string, minutes: number, points: number, now: number): FocusTimer {
  return { id, minutes, points, startedAt: now, runningSince: now, remainingMs: minutes * 60_000 };
}

export function remainingFocusMs(timer: FocusTimer, now: number) {
  return Math.max(0, timer.remainingMs - (timer.runningSince === null ? 0 : Math.max(0, now - timer.runningSince)));
}

export function pauseFocusTimer(timer: FocusTimer, now: number): FocusTimer {
  return { ...timer, remainingMs: remainingFocusMs(timer, now), runningSince: null };
}

export function resumeFocusTimer(timer: FocusTimer, now: number): FocusTimer {
  return timer.runningSince === null ? { ...timer, runningSince: now } : timer;
}

export function completedFocusPayload(timer: FocusTimer, now: number): CompletedFocusPayload | undefined {
  if (remainingFocusMs(timer, now) > 0) return undefined;
  return {
    id: timer.id, minutes: timer.minutes, points: timer.points,
    startedAt: new Date(timer.startedAt).toISOString(), endedAt: new Date(now).toISOString(),
  };
}

export function focusClock(milliseconds: number) {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
