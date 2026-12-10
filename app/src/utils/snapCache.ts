import { requireOptionalNativeModule } from 'expo';

/**
 * Pictures of heavy drawings (Store boards, celebration posters, board previews): kept in memory and
 * saved on the phone, so a board drawn once opens at once next time — also after the app restarts.
 * The file part needs the expo-file-system native module (older builds: memory only).
 * Bump VERSION when a drawing changes so old pictures are not reused.
 */
const VERSION = 'v2';
const mem = new Map<string, string>();

type Fs = typeof import('expo-file-system');
let fs: Fs | null | undefined;
function files(): Fs | null {
  if (fs === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      fs = requireOptionalNativeModule('FileSystem') ? (require('expo-file-system') as Fs) : null;
    } catch {
      fs = null;
    }
  }
  return fs;
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
const fileName = (key: string) => `snap_${VERSION}_${hash(key)}.png`;

/** The saved picture for this drawing (memory, else the file on the phone), or undefined. */
export function snapGet(key: string): string | undefined {
  const m = mem.get(key);
  if (m) return m;
  const F = files();
  if (!F) return undefined;
  try {
    const f = new F.File(F.Paths.cache, fileName(key));
    if (f.exists) {
      mem.set(key, f.uri);
      return f.uri;
    }
  } catch {
    // no file: draw it
  }
  return undefined;
}

/** Keeps a freshly drawn picture (PNG base64); returns the uri to show now. */
export function snapPut(key: string, b64: string): string {
  const uri = `data:image/png;base64,${b64}`;
  mem.set(key, uri);
  const F = files();
  if (F) {
    try {
      const f = new F.File(F.Paths.cache, fileName(key));
      f.write(b64, { encoding: 'base64' });
    } catch {
      // memory copy is enough
    }
  }
  return uri;
}
