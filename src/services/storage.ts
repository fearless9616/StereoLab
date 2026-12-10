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
  lastBackedUpAt: string | null;
  autoBackupEnabled: boolean;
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
        lastBackedUpAt: parsed.lastBackedUpAt ?? null,
        autoBackupEnabled: parsed.autoBackupEnabled !== false,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    molecules: [],
    scans: [],
    quizStats: { ...DEFAULT_QUIZ_STATS },
    lastBackedUpAt: null,
    autoBackupEnabled: true,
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
    const [molecules, scans, quizStats, lastBackedUpAt, autoBackupEnabled] =
      await Promise.all([
        getAllFromStore<Molecule3D>(db, STORE_MOLECULES),
        getAllFromStore<SavedScanRecord>(db, STORE_SCANS),
        getMetaValue<QuizStats>(db, 'quizStats'),
        getMetaValue<string | null>(db, 'lastBackedUpAt'),
        getMetaValue<boolean>(db, 'autoBackupEnabled'),
      ]);
    db.close();

    molecules.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    scans.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));

    return {
      molecules,
      scans,
      quizStats: quizStats ?? { ...DEFAULT_QUIZ_STATS },
      lastBackedUpAt: lastBackedUpAt ?? null,
      autoBackupEnabled: autoBackupEnabled !== false,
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

export async function saveBackupMetaLocal(
  lastBackedUpAt: string | null,
  autoBackupEnabled?: boolean,
): Promise<void> {
  try {
    const db = await openDatabase();
    if (lastBackedUpAt !== undefined) {
      await putMetaValue(db, 'lastBackedUpAt', lastBackedUpAt);
    }
    if (autoBackupEnabled !== undefined) {
      await putMetaValue(db, 'autoBackupEnabled', autoBackupEnabled);
    }
    db.close();
  } catch {
    const snap = readLocalStorageFallback();
    snap.lastBackedUpAt = lastBackedUpAt;
    if (autoBackupEnabled !== undefined) {
      snap.autoBackupEnabled = autoBackupEnabled;
    }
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
