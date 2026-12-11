/**
 * Writes a file to the app cache and opens the share sheet (Stats report card PNG, CSV export).
 * - Android: own native module HabitlyShare (FileProvider, android/.../share/HabitlyShareModule.kt).
 * - iOS: React Native `Share` with the file URL (UIActivityViewController).
 * No new library: files are written with react-native-blob-util (already installed).
 */
import { NativeModules, Platform, Share } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

const SHARE_DIR = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/habitly_share`;

const ensureDir = async () => {
  if (!(await ReactNativeBlobUtil.fs.isDir(SHARE_DIR))) {
    await ReactNativeBlobUtil.fs.mkdir(SHARE_DIR);
  }
};

/** Writes `data` (utf8 text or base64) to the share folder and returns the file path. */
export const writeShareFile = async (fileName: string, data: string, encoding: 'utf8' | 'base64'): Promise<string> => {
  await ensureDir();
  const path = `${SHARE_DIR}/${fileName}`;
  if (await ReactNativeBlobUtil.fs.exists(path)) {
    await ReactNativeBlobUtil.fs.unlink(path);
  }
  await ReactNativeBlobUtil.fs.writeFile(path, data, encoding);
  return path;
};

/** Opens the share sheet for a written file. Resolves false when the user dismissed it (iOS) or it failed. */
export const shareFile = async (path: string, mimeType: string, title: string): Promise<boolean> => {
  try {
    if (Platform.OS === 'android') {
      const mod = NativeModules.HabitlyShare;
      if (!mod?.shareFile) {
        return false;
      }
      return Boolean(await mod.shareFile(path, mimeType, title));
    }
    const res = await Share.share({ url: `file://${path}`, title }, { subject: title });
    return res.action === Share.sharedAction;
  } catch (e) {
    if (__DEV__) {
      console.warn('[Stats] share failed', e);
    }
    return false;
  }
};
