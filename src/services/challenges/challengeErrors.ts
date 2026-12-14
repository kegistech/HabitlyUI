/**
 * Errors of `api/challenges`: the API sends a message key (e.g. `CHALLENGE_LOCKED`) and args, never a sentence.
 * The app shows `challenges.errors.<KEY>` when that translation exists, else a generic message.
 * No response at all (offline, timeout) becomes `OFFLINE`. Nothing is queued: the user retries.
 */
import i18n from '../../localization/i18n';

export class ChallengeApiError extends Error {
  constructor(
    readonly messageKey: string,
    readonly args: Record<string, unknown> = {},
    readonly status?: number,
  ) {
    super(messageKey);
    this.name = 'ChallengeApiError';
  }
}

const KEY_PATTERN = /^[A-Z][A-Z0-9_]+$/;

/** Builds the error from a `succeeded: false` body or from an axios error. */
export const toChallengeError = (source: any): ChallengeApiError => {
  if (source instanceof ChallengeApiError) {
    return source;
  }
  const isHttpError = Boolean(source?.isAxiosError || source?.request || source?.response);
  if (isHttpError && !source?.response) {
    return new ChallengeApiError('OFFLINE');
  }
  const body = source?.response?.data ?? source;
  const status = source?.response?.status ?? body?.status;
  const key = [body?.messageKey, body?.message].find(v => typeof v === 'string' && KEY_PATTERN.test(v));
  const args = body?.messageArgs && typeof body.messageArgs === 'object' ? body.messageArgs : {};
  return new ChallengeApiError(key ?? 'GENERIC', args, typeof status === 'number' ? status : undefined);
};

/** Translated text of an error (or of a validation key from challengeValidation). */
export const challengeErrorText = (error: unknown): string => {
  const e = error instanceof ChallengeApiError ? error : toChallengeError(error);
  const key = `challenges.errors.${e.messageKey}`;
  return i18n.exists(key) ? String(i18n.t(key, e.args as Record<string, string>)) : String(i18n.t('challenges.errors.GENERIC'));
};

export const isErrorKey = (error: unknown, key: string) => error instanceof ChallengeApiError && error.messageKey === key;
