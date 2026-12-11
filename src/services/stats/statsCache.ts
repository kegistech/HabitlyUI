/**
 * Offline copy and short-lived memory cache for the Stats API calls.
 *
 * - Memory: each response is reused for `ttlMs` (switching tabs does not refetch everything).
 * - Disk: the last good response of each call is saved in ONE AsyncStorage entry per user
 *   (`stats_cache_v1:<userId>`, a new key), so another account on the same phone never sees it.
 *   It is only read when the network call fails ("offline, showing saved data").
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'stats_cache_v1:';
const MAX_ENTRIES = 400;
const SAVE_DELAY_MS = 1500;

interface Entry {
  /** Saved at, ms since epoch. */
  t: number;
  v: unknown;
}

let userId: string | null = null;
let disk: Record<string, Entry> | null = null;
let loading: Promise<void> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const memory = new Map<string, Entry>();

const storageKey = () => `${KEY_PREFIX}${userId ?? 'anonymous'}`;

const ensureLoaded = async () => {
  const id = await AsyncStorage.getItem('id');
  if (id !== userId) {
    // Another account signed in: forget everything from the previous one.
    userId = id;
    disk = null;
    loading = null;
    memory.clear();
  }
  if (disk) {
    return;
  }
  if (!loading) {
    loading = AsyncStorage.getItem(storageKey())
      .then(raw => {
        disk = raw ? (JSON.parse(raw) as Record<string, Entry>) : {};
      })
      .catch(() => {
        disk = {};
      });
  }
  await loading;
};

const scheduleSave = () => {
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (!disk) {
      return;
    }
    const keys = Object.keys(disk);
    if (keys.length > MAX_ENTRIES) {
      keys
        .sort((a, b) => disk![a].t - disk![b].t)
        .slice(0, keys.length - MAX_ENTRIES)
        .forEach(k => delete disk![k]);
    }
    AsyncStorage.setItem(storageKey(), JSON.stringify(disk)).catch(() => {});
  }, SAVE_DELAY_MS);
};

export interface CachedResult<T> {
  value: T;
  /** Set when the value is the saved copy because the network failed. */
  offlineSince: number | null;
}

/**
 * Network first. Within `ttlMs` the memory copy is reused. When `fetcher` fails, the saved copy
 * is returned with `offlineSince`; with no saved copy the error is thrown.
 */
export const cached = async <T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<CachedResult<T>> => {
  await ensureLoaded();
  const mem = memory.get(key);
  if (mem && Date.now() - mem.t < ttlMs) {
    return { value: mem.v as T, offlineSince: null };
  }
  try {
    const value = await fetcher();
    const entry = { t: Date.now(), v: value };
    memory.set(key, entry);
    if (disk) {
      disk[key] = entry;
      scheduleSave();
    }
    return { value, offlineSince: null };
  } catch (error) {
    const saved = disk?.[key] ?? mem;
    if (saved) {
      return { value: saved.v as T, offlineSince: saved.t };
    }
    throw error;
  }
};

/** Drops the memory copies (pull to refresh / retry); the offline copy stays. */
export const clearStatsMemoryCache = () => memory.clear();
