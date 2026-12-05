import type { HistoryItem } from './calculatorEngine';

export const HISTORY_TTL_MS = 24 * 60 * 60 * 1000; // 1 day (24 hours)

export interface CloudHistoryItem extends HistoryItem {
  expiresAt: number;
}

export function createExpiryTimestamp(createdAt: number): number {
  return createdAt + HISTORY_TTL_MS;
}

export function isHistoryItemActive(
  item: CloudHistoryItem,
  now = Date.now()
): boolean {
  return item.expiresAt > now;
}

export function filterActiveHistory(
  items: CloudHistoryItem[],
  now = Date.now()
): CloudHistoryItem[] {
  return items.filter((item) => isHistoryItemActive(item, now));
}
