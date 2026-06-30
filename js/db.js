/**
 * IndexedDB Manager
 * Handles all local database operations for offline-first functionality
 */

class LandDatabase {
  constructor() {
    this.dbName = 'LandHoldingsDB';
    this.version = 1;
    this.db = null;
    this.storeName = 'lands';
    this.syncQueueStore = 'syncQueue';
  }

  /**
   * Initialize the database
   */
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(new Error('Failed to open IndexedDB'));
      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Create lands object store
        if (!db.objectStoreNames.contains(this.storeName)) {
          const landsStore = db.createObjectStore(this.storeName, { keyPath: 'id' });
          landsStore.createIndex('owner', 'owner', { unique: false });
          landsStore.createIndex('lhid', 'lhid', { unique: true });
        }

        // Create sync queue store
        if (!db.objectStoreNames.contains(this.syncQueueStore)) {
          db.createObjectStore(this.syncQueueStore, { keyPath: 'queueId', autoIncrement: true });
        }
      };
    });
  }

  /**
   * Get all lands
   */
  async getAllLands() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Get single land by ID
   */
  async getLand(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Search lands by owner name
   */
  async searchByOwner(query) {
    const allLands = await this.getAllLands();
    return allLands.filter(land =>
      land.owner?.toLowerCase().includes(query.toLowerCase())
    );
  }

  /**
   * Add new land
   */
  async addLand(landData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const landToAdd = { ...landData };

      if (landToAdd.id === undefined || landToAdd.id === null || landToAdd.id === '') {
        landToAdd.id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      }

      const request = store.add(landToAdd);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Update existing land
   */
  async updateLand(landData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(landData);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Delete land
   */
  async deleteLand(id) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Clear all lands (for refresh/sync)
   */
  async clearAllLands() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Add to sync queue
   */
  async addToSyncQueue(action, landData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.syncQueueStore], 'readwrite');
      const store = transaction.objectStore(this.syncQueueStore);
      const queueItem = {
        action,
        data: landData,
        timestamp: Date.now(),
        synced: false
      };
      const request = store.add(queueItem);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Get all pending sync items
   */
  async getPendingSyncItems() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.syncQueueStore], 'readonly');
      const store = transaction.objectStore(this.syncQueueStore);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const items = request.result.filter(item => !item.synced);
        resolve(items);
      };
    });
  }

  /**
   * Mark sync item as synced
   */
  async markAsSynced(queueId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.syncQueueStore], 'readwrite');
      const store = transaction.objectStore(this.syncQueueStore);
      const request = store.get(queueId);

      request.onsuccess = () => {
        const item = request.result;
        item.synced = true;
        store.put(item);
        resolve(true);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Clear sync queue
   */
  async clearSyncQueue() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([this.syncQueueStore], 'readwrite');
      const store = transaction.objectStore(this.syncQueueStore);
      const request = store.clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }
}

// Create and export singleton instance
const landDB = new LandDatabase();
