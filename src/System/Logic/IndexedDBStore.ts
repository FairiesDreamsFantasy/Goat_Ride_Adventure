export interface SessionLogEntry {
  id?: number;
  timestamp: string;
  totalScore: number;
  levelReached: number;
  rider: string;
  goat: string;
}

const DB_NAME = 'GoatRideAdventureDB';
const DB_VERSION = 1;
const STORE_NAME = 'sessions';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export class IndexedDBStore {
  private static memoryFallback: SessionLogEntry[] = [];

  static async logSession(data: Record<string, any>): Promise<void> {
    const entry: SessionLogEntry = {
      timestamp: String(data.timestamp || new Date().toISOString()),
      totalScore: Number(data.totalScore || 0),
      levelReached: Number(data.levelReached || 1),
      rider: String(data.rider || 'Rider'),
      goat: String(data.goat || 'white_standard')
    };

    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.add(entry);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      });
    } catch {
      this.memoryFallback.push(entry);
    }
  }

  static async getLogs(): Promise<SessionLogEntry[]> {
    try {
      const db = await openDatabase();
      return await new Promise<SessionLogEntry[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          db.close();
          resolve((req.result as SessionLogEntry[]) || []);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      });
    } catch {
      return [...this.memoryFallback];
    }
  }
}
