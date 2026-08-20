export interface SyncQueueItem {
  id: string;
  action: 'create_expense' | 'create_sale' | 'save_disease' | 'create_listing' | 'create_inquiry';
  payload: any;
  timestamp: string;
}

const SYNC_QUEUE_KEY = 'farmguard_sync_queue';
const OFFLINE_MODE_KEY = 'farmguard_offline_simulated';
const CACHE_PREFIX = 'farmguard_cache_';

export const offlineStorage = {
  getQueue(): SyncQueueItem[] {
    try {
      const data = localStorage.getItem(SYNC_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  enqueue(action: SyncQueueItem['action'], payload: any) {
    const queue = this.getQueue();
    const item: SyncQueueItem = {
      id: `queue-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      action,
      payload,
      timestamp: new Date().toISOString(),
    };
    queue.push(item);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    return item;
  },

  clearQueue() {
    localStorage.removeItem(SYNC_QUEUE_KEY);
  },

  removeQueueItem(id: string) {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(this.getQueue().filter((item) => item.id !== id)));
  },

  cache<T>(key: string, value: T) {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify({ value, savedAt: Date.now() }));
  },

  getCached<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(`${CACHE_PREFIX}${key}`) || 'null')?.value ?? null;
    } catch {
      return null;
    }
  },

  isOfflineSimulated(): boolean {
    return localStorage.getItem(OFFLINE_MODE_KEY) === 'true';
  },

  setOfflineSimulated(val: boolean) {
    localStorage.setItem(OFFLINE_MODE_KEY, String(val));
  },
};
