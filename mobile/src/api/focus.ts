import { focusProblem } from '@/features/focus/focus-errors';
import { ApiError, apiJson, apiRequest, jsonBody, parseResponse } from './client';
export type FocusSettings = { focusMinutes: number; pointsPerSession: number };
export type Reward = { id: string; name: string; requiredPoints: number; status: 'Locked' | 'Unlocked' | 'Claimed'; missingPoints: number; claimedAt: string | null };
export type FocusPoints = { totalPoints: number; nextReward: Reward | null };
export type FocusSessionInput = { id: string; minutes: number; points: number; startedAt: string; endedAt: string };
export type FocusSession = FocusSessionInput;
export type FocusBundle = { settings: FocusSettings; points: FocusPoints; rewards: Reward[]; sessions: FocusSession[] };
export type RecordSessionResponse = { session: FocusSession; points: FocusPoints; unlockedRewards: Reward[] };
export async function loadFocus(signal: AbortSignal): Promise<FocusBundle> {
  const [settings, points, rewards, sessions] = await Promise.all([
    apiJson<FocusSettings>('/focus-settings', { signal }), apiJson<FocusPoints>('/points', { signal }),
    apiJson<Reward[]>('/rewards', { signal }), apiJson<FocusSession[]>('/pomodoro-sessions', { signal }),
  ]);
  return { settings, points, rewards, sessions };
}
async function focusWrite<T>(path: string, init: RequestInit): Promise<T> {
  const response = await apiRequest('/api/v1' + path, init);
  if (response.ok) return parseResponse<T>(response);
  const problem = focusProblem(await response.clone().json().catch(() => null));
  try { return await parseResponse<T>(response); }
  catch (error) {
    if (!(error instanceof ApiError)) throw error;
    throw new ApiError(problem.message ?? error.message, error.status, problem.fields, error.code);
  }
}
export const saveFocusSettings = (value: FocusSettings) => focusWrite<FocusSettings>('/focus-settings', jsonBody('PUT', value));
export const recordFocusSession = (value: FocusSessionInput) => focusWrite<RecordSessionResponse>('/pomodoro-sessions', jsonBody('POST', value));
export const saveReward = (value: { name: string; requiredPoints: number }, id?: string) => focusWrite<Reward>(id ? '/rewards/' + id : '/rewards', jsonBody(id ? 'PUT' : 'POST', value));
export const claimReward = (id: string) => focusWrite<Reward>('/rewards/' + id + '/claim', { method: 'POST' });
export const deleteReward = (id: string) => focusWrite<void>('/rewards/' + id, { method: 'DELETE' });
