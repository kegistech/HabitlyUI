/** Errors of the Stats endpoints: the API sends a message key (`stats.errors.*`), never a sentence. */
import i18n from '../../localization/i18n';

export class StatsApiError extends Error {
  constructor(readonly messageKey?: string) {
    super(messageKey || 'Request failed');
    this.name = 'StatsApiError';
  }
}

/** Reads the key from a `succeeded: false` body or from the body of an HTTP error. */
export const toStatsError = (source: any): StatsApiError => {
  const body = source?.response?.data ?? source;
  const key = [body?.messageKey, body?.message].find(v => typeof v === 'string' && v.startsWith('stats.errors.'));
  return new StatsApiError(key);
};

/** The translated server message when we have it, else the screen's own generic message. */
export const statsErrorText = (error: unknown, fallback: string): string => {
  const key = error instanceof StatsApiError ? error.messageKey : undefined;
  return key && i18n.exists(key) ? i18n.t(key) : fallback;
};
