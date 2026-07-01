/**
 * IndexedDB-backed persistence for Land Holdings
 * Stores cached records and sync queue items across browser restarts.
 */

class LandDatabase {
  constructor() {
    this.dbName = "LandHoldingsDB";
    this.dbVersion = 1;
    this.db = null;
    this.landsStore = "lands";
    this.syncQueueStore = "syncQueue";
  }

  init() {
    return new Promise((resolve) => {
      if (!("indexedDB" in window)) {
        console.warn("IndexedDB not supported; falling back to localStorage");
        return resolve(false);
      }

      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.landsStore)) {
          db.createObjectStore(this.landsStore, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(this.syncQueueStore)) {
          db.createObjectStore(this.syncQueueStore, {
            keyPath: "queueId",
            autoIncrement: true,
          });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(true);
      };

      request.onerror = (event) => {
        console.error("IndexedDB open error:", event.target.error);
        resolve(false);
      };
    });
  }

  getAllLands() {
    if (!this.db) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.landsStore], "readonly");
      const store = tx.objectStore(this.landsStore);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  getLand(id) {
    if (!this.db) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.landsStore], "readonly");
      const store = tx.objectStore(this.landsStore);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  addLand(data) {
    if (!this.db) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.landsStore], "readwrite");
      const store = tx.objectStore(this.landsStore);
      const request = store.put(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  updateLand(data) {
    return this.addLand(data);
  }

  deleteLand(id) {
    if (!this.db) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.landsStore], "readwrite");
      const store = tx.objectStore(this.landsStore);
      const request = store.delete(id);
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  clearAllLands() {
    if (!this.db) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.landsStore], "readwrite");
      const store = tx.objectStore(this.landsStore);
      const request = store.clear();
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  getPendingSyncItems() {
    if (!this.db) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readonly");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.getAll();
      request.onsuccess = () =>
        resolve((request.result || []).filter((item) => !item.synced));
      request.onerror = () => reject(request.error);
    });
  }

  markAsSynced(queueId) {
    if (!this.db) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readwrite");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.get(queueId);
      request.onsuccess = () => {
        const item = request.result;
        if (!item) {
          return resolve(false);
        }
        item.synced = true;
        const updateRequest = store.put(item);
        updateRequest.onsuccess = () => resolve(true);
        updateRequest.onerror = () => reject(updateRequest.error);
      };
      request.onerror = () => reject(request.error);
    });
  }

  updateSyncQueueItem(queueId, updatedItem) {
    if (!this.db) return Promise.resolve(false);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readwrite");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.put({ ...updatedItem, queueId });
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  deleteSyncQueueItem(queueId) {
    if (!this.db) return Promise.resolve(false);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readwrite");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.delete(queueId);
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  getAllSyncQueueItems() {
    if (!this.db) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readonly");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  clearSyncQueue() {
    if (!this.db) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readwrite");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.clear();
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }

  addToSyncQueue(action, data) {
    if (!this.db) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([this.syncQueueStore], "readwrite");
      const store = tx.objectStore(this.syncQueueStore);
      const request = store.add({
        action,
        data,
        synced: false,
        createdAt: Date.now(),
      });
      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }
}

// Create singleton instance
const landDB = new LandDatabase();
