/**
 * Small loading helpers for the Challenges screens: one resource (detail, stats, leaderboard) or a
 * paged list. They keep loading / refreshing / error state and ignore answers that arrive after a
 * newer request or after unmount.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Page } from '../../services/challenges/types';

export interface Resource<T> {
  data: T | null;
  error: unknown;
  /** First load (no data yet). */
  loading: boolean;
  /** Pull-to-refresh in progress. */
  refreshing: boolean;
  /** Reloads; `pull` shows the pull-to-refresh spinner instead of the skeleton. */
  reload: (pull?: boolean) => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export const useResource = <T>(loader: (() => Promise<T>) | null, deps: unknown[]): Resource<T> => {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(Boolean(loader));
  const [refreshing, setRefreshing] = useState(false);
  const request = useRef(0);
  const mounted = useRef(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader ?? (() => Promise.resolve(null as T)), deps);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(
    async (pull = false) => {
      if (!loader) {
        return;
      }
      const id = ++request.current;
      if (pull) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const value = await load();
        if (mounted.current && id === request.current) {
          setData(value);
          setError(null);
        }
      } catch (e) {
        if (mounted.current && id === request.current) {
          setError(e);
        }
      } finally {
        if (mounted.current && id === request.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [load],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, refreshing, reload, setData };
};

export interface PagedList<T> {
  items: T[];
  total: number;
  error: unknown;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  /** Pull-to-refresh (page 1 again). */
  refresh: () => void;
  /** First load again (after an error). */
  retry: () => void;
  /** Next page, when there is one. */
  loadMore: () => void;
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  setTotal: React.Dispatch<React.SetStateAction<number>>;
}

export const usePagedList = <T>(fetchPage: (page: number) => Promise<Page<T>>, deps: unknown[]): PagedList<T> => {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(0);
  const mounted = useRef(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetcher = useCallback(fetchPage, deps);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(
    async (next: number, mode: 'first' | 'pull' | 'more') => {
      const id = ++request.current;
      if (mode === 'first') {
        setLoading(true);
      } else if (mode === 'pull') {
        setRefreshing(true);
      } else {
        setLoadingMore(true);
      }
      try {
        const result = await fetcher(next);
        if (!mounted.current || id !== request.current) {
          return;
        }
        setItems(prev => (next === 1 ? result.items : [...prev, ...result.items]));
        setTotal(result.total);
        setPage(next);
        setError(null);
      } catch (e) {
        if (mounted.current && id === request.current && mode !== 'more') {
          setError(e);
        }
      } finally {
        if (mounted.current && id === request.current) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [fetcher],
  );

  useEffect(() => {
    setItems([]);
    setTotal(0);
    load(1, 'first');
  }, [load]);

  const refresh = useCallback(() => {
    load(1, 'pull');
  }, [load]);
  const retry = useCallback(() => {
    load(1, 'first');
  }, [load]);
  const loadMore = useCallback(() => {
    if (!loading && !loadingMore && !refreshing && items.length < total) {
      load(page + 1, 'more');
    }
  }, [items.length, load, loading, loadingMore, page, refreshing, total]);

  return { items, total, error, loading, refreshing, loadingMore, refresh, retry, loadMore, setItems, setTotal };
};
