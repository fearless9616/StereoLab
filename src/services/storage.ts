import type {
  Molecule3D,
  QuizStats,
  SavedScanRecord,
  StereoLabBackupPayload,
} from '../types/chemistry';

const DB_NAME = 'StereoLab3D_DB';
const DB_VERSION = 1;

const STORE_MOLECULES = 'molecules';
const STORE_SCANS = 'scans';
const STORE_META = 'meta';

const LS_FALLBACK_KEY = 'stereolab_3d_local_state_v1';

export interface LocalStudySnapshot {
  molecules: Molecule3D[];
  scans: SavedScanRecord[];
  quizStats: QuizStats;
  lastExportedAt: string | null;
}

export const DEFAULT_QUIZ_STATS: QuizStats = {
  totalAnswered: 0,
  totalCorrect: 0,
  bestStreak: 0,
  currentStreak: 0,
  updatedAt: new Date().toISOString(),
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MOLECULES)) {
        db.createObjectStore(STORE_MOLECULES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SCANS)) {
        db.createObjectStore(STORE_SCANS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorageFallback(): LocalStudySnapshot {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        molecules: Array.isArray(parsed.molecules) ? parsed.molecules : [],
        scans: Array.isArray(parsed.scans) ? parsed.scans : [],
        quizStats: parsed.quizStats ?? { ...DEFAULT_QUIZ_STATS },
        lastExportedAt: parsed.lastExportedAt ?? parsed.lastBackedUpAt ?? null,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    molecules: [],
    scans: [],
    quizStats: { ...DEFAULT_QUIZ_STATS },
    lastExportedAt: null,
  };
}

function writeLocalStorageFallback(snapshot: LocalStudySnapshot): void {
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

async function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function getMetaValue<T>(db: IDBDatabase, key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result ? (req.result.value as T) : null);
    req.onerror = () => reject(req.error);
  });
}

async function putMetaValue<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadLocalStudyData(): Promise<LocalStudySnapshot> {
  try {
    const db = await openDatabase();
    const [molecules, scans, quizStats, lastExportedAt, legacyLastBackedUpAt] =
      await Promise.all([
        getAllFromStore<Molecule3D>(db, STORE_MOLECULES),
        getAllFromStore<SavedScanRecord>(db, STORE_SCANS),
        getMetaValue<QuizStats>(db, 'quizStats'),
        getMetaValue<string | null>(db, 'lastExportedAt'),
        getMetaValue<string | null>(db, 'lastBackedUpAt'),
      ]);
    db.close();

    molecules.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    scans.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));

    return {
      molecules,
      scans,
      quizStats: quizStats ?? { ...DEFAULT_QUIZ_STATS },
      lastExportedAt: lastExportedAt ?? legacyLastBackedUpAt ?? null,
    };
  } catch {
    return readLocalStorageFallback();
  }
}

export async function saveMoleculeLocal(molecule: Molecule3D): Promise<void> {
  const now = new Date().toISOString();
  const record: Molecule3D = {
    ...molecule,
    createdAt: molecule.createdAt || now,
    updatedAt: now,
  };
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MOLECULES, 'readwrite');
      tx.objectStore(STORE_MOLECULES).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.molecules = [record, ...snap.molecules.filter((m) => m.id !== record.id)];
    writeLocalStorageFallback(snap);
  }
}

export async function deleteMoleculeLocal(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MOLECULES, 'readwrite');
      tx.objectStore(STORE_MOLECULES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.molecules = snap.molecules.filter((m) => m.id !== id);
    writeLocalStorageFallback(snap);
  }
}

export async function saveScanLocal(scan: SavedScanRecord): Promise<void> {
  const now = new Date().toISOString();
  const record: SavedScanRecord = {
    ...scan,
    createdAt: scan.createdAt || now,
    updatedAt: now,
  };
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readwrite');
      tx.objectStore(STORE_SCANS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.scans = [record, ...snap.scans.filter((s) => s.id !== record.id)];
    writeLocalStorageFallback(snap);
  }
}

export async function deleteScanLocal(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readwrite');
      tx.objectStore(STORE_SCANS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.scans = snap.scans.filter((s) => s.id !== id);
    writeLocalStorageFallback(snap);
  }
}

export async function saveQuizStatsLocal(stats: QuizStats): Promise<void> {
  const updated: QuizStats = { ...stats, updatedAt: new Date().toISOString() };
  try {
    const db = await openDatabase();
    await putMetaValue(db, 'quizStats', updated);
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.quizStats = updated;
    writeLocalStorageFallback(snap);
  }
}

export async function saveLastExportedAtLocal(lastExportedAt: string): Promise<void> {
  try {
    const db = await openDatabase();
    await putMetaValue(db, 'lastExportedAt', lastExportedAt);
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.lastExportedAt = lastExportedAt;
    writeLocalStorageFallback(snap);
  }
}

export async function replaceAllLocalData(
  payload: StereoLabBackupPayload,
): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_MOLECULES, STORE_SCANS, STORE_META], 'readwrite');
      const molStore = tx.objectStore(STORE_MOLECULES);
      const scanStore = tx.objectStore(STORE_SCANS);
      const metaStore = tx.objectStore(STORE_META);

      molStore.clear();
      scanStore.clear();

      for (const mol of payload.molecules || []) {
        molStore.put(mol);
      }
      for (const scan of payload.scans || []) {
        scanStore.put(scan);
      }
      metaStore.put({
        key: 'quizStats',
        value: payload.quizStats ?? { ...DEFAULT_QUIZ_STATS },
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.molecules = payload.molecules || [];
    snap.scans = payload.scans || [];
    snap.quizStats = payload.quizStats ?? { ...DEFAULT_QUIZ_STATS };
    writeLocalStorageFallback(snap);
  }
}

export function buildBackupPayload(snapshot: LocalStudySnapshot): StereoLabBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    molecules: snapshot.molecules,
    scans: snapshot.scans,
    quizStats: snapshot.quizStats,
  };
}

export function parseBackupJson(rawText: string): StereoLabBackupPayload {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid StereoLab backup file.');
  }
  if (!Array.isArray(parsed.molecules) && !Array.isArray(parsed.scans)) {
    throw new Error('Backup JSON must contain molecules or scans arrays.');
  }
  return {
    version: 1,
    exportedAt:
      typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : new Date().toISOString(),
    molecules: Array.isArray(parsed.molecules) ? parsed.molecules : [],
    scans: Array.isArray(parsed.scans) ? parsed.scans : [],
    quizStats:
      parsed.quizStats && typeof parsed.quizStats === 'object'
        ? {
            totalAnswered: Number(parsed.quizStats.totalAnswered) || 0,
            totalCorrect: Number(parsed.quizStats.totalCorrect) || 0,
            bestStreak: Number(parsed.quizStats.bestStreak) || 0,
            currentStreak: Number(parsed.quizStats.currentStreak) || 0,
            updatedAt:
              typeof parsed.quizStats.updatedAt === 'string'
                ? parsed.quizStats.updatedAt
                : new Date().toISOString(),
          }
        : { ...DEFAULT_QUIZ_STATS },
  };
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Exports a portable JSON backup using the Web Share API (allowing users to save
 * directly to Google Drive, Gmail, or Files on supported devices), falling back
 * cleanly to a standard browser download when file sharing is unsupported.
 */
export async function exportBackupWithWebShare(
  payload: StereoLabBackupPayload,
  preferShare: boolean,
): Promise<{ status: 'shared' | 'downloaded' | 'cancelled'; filename: string }> {
  const filename = `stereolab-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json' });

  if (preferShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: 'application/json' });
      const canShareFiles =
        typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false;

      if (canShareFiles) {
        await navigator.share({
          title: 'StereoLab 3D Study Backup',
          text: `StereoLab 3D backup (${payload.molecules.length} molecules, ${payload.scans.length} scans). Save to Google Drive, Gmail, or local storage.`,
          files: [file],
        });
        return { status: 'shared', filename };
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { status: 'cancelled', filename };
      }
      // Fall through to direct download if Web Share rejects in this browser/iframe
    }
  }

  triggerFileDownload(blob, filename);
  return { status: 'downloaded', filename };
}
