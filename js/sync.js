/**
 * Sync Manager
 * Handles automatic synchronization between device and cloud
 */

class SyncManager {
  constructor() {
    this.syncInterval = 5 * 60 * 1000; // 5 minutes
    this.apiBase = './api';
    this.isSyncing = false;
    this.lastSyncTime = localStorage.getItem('lastSyncTime') || 0;
  }

  /**
   * Initialize sync manager and set up intervals
   */
  init() {
    // Listen for online/offline events
    window.addEventListener('online', () => this.onOnline());
    window.addEventListener('offline', () => this.onOffline());

    // Periodic sync every 5 minutes if online
    setInterval(() => {
      if (navigator.onLine) {
        this.syncAll();
      }
    }, this.syncInterval);

    // Initial sync on load
    if (navigator.onLine) {
      this.syncAll();
    }

    console.log('Sync manager initialized');
  }

  /**
   * Called when connection comes online
   */
  async onOnline() {
    console.log('Connection restored');
    this.updateSyncStatus('online');
    await this.syncAll();
  }

  /**
   * Called when connection goes offline
   */
  onOffline() {
    console.log('Connection lost - offline mode');
    this.updateSyncStatus('offline');
  }

  /**
   * Sync all pending changes and fetch latest data
   */
  async syncAll() {
    if (this.isSyncing) return;

    this.isSyncing = true;
    this.updateSyncStatus('syncing');

    try {
      // Upload pending changes
      await this.uploadPendingChanges();

      // Download latest data
      await this.downloadLatestData();

      // Mark as successfully synced
      localStorage.setItem('lastSyncTime', Date.now());
      this.updateSyncStatus('synced');
      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Sync error:', error);
      this.updateSyncStatus('error');
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Upload pending changes to server
   */
  async uploadPendingChanges() {
    const pendingItems = await landDB.getPendingSyncItems();

    if (pendingItems.length === 0) {
      console.log('No pending changes to upload');
      return;
    }

    console.log(`Uploading ${pendingItems.length} changes...`);

    for (const item of pendingItems) {
      try {
        const response = await fetch(`${this.apiBase}/sync.php`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            action: item.action,
            data: item.data
          })
        });

        const result = await response.json();

        if (result.success) {
          if (item.action === 'add' && result.result?.id) {
            const existingLand = await landDB.getLand(item.data.id);
            if (existingLand) {
              await landDB.deleteLand(item.data.id);
              await landDB.addLand({ ...existingLand, id: result.result.id });
              console.log(`Updated local record ID from ${item.data.id} to ${result.result.id}`);
            }
          }

          await landDB.markAsSynced(item.queueId);
          console.log(`Synced ${item.action} for record ${item.data.id}`);
        } else {
          console.error(`Failed to sync: ${result.error}`);
        }
      } catch (error) {
        console.error(`Upload error for item ${item.queueId}:`, error);
        // Don't mark as synced - will retry next time
      }
    }
  }

  /**
   * Download latest data from server
   */
  async downloadLatestData() {
    try {
      console.log('Downloading latest data...');

      const response = await fetch(`${this.apiBase}/getLands.php`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (result.success && result.lands) {
        // Clear local lands
        await landDB.clearAllLands();

        // Add all lands from server
        for (const land of result.lands) {
          await landDB.updateLand(land);
        }

        console.log(`Downloaded ${result.lands.length} lands`);

        // Trigger UI update
        if (window.app) {
          window.app.loadAndDisplayLands();
        }
      } else {
        throw new Error(result.error || 'Failed to download lands');
      }
    } catch (error) {
      console.error('Download error:', error);
      throw error;
    }
  }

  /**
   * Queue a change for syncing
   */
  async queueChange(action, landData) {
    try {
      await landDB.addToSyncQueue(action, landData);
      console.log(`Queued ${action} for record ${landData.id}`);

      // If online, sync immediately
      if (navigator.onLine) {
        await this.syncAll();
      }
    } catch (error) {
      console.error('Queue error:', error);
      throw error;
    }
  }

  /**
   * Manually trigger sync (user action)
   */
  async syncNow() {
    console.log('Manual sync triggered');
    await this.syncAll();
  }

  /**
   * Update sync status indicator in UI
   */
  updateSyncStatus(status) {
    const indicator = document.getElementById('syncStatus');
    if (!indicator) return;

    const statusMap = {
      'online': { icon: '●', color: 'success', text: 'Online' },
      'offline': { icon: '⊘', color: 'warning', text: 'Offline' },
      'syncing': { icon: '⟳', color: 'info', text: 'Syncing' },
      'synced': { icon: '✓', color: 'success', text: 'Synced' },
      'error': { icon: '✕', color: 'danger', text: 'Error' }
    };

    const info = statusMap[status] || statusMap['online'];
    indicator.innerHTML = `<span class="badge bg-${info.color}">${info.icon} ${info.text}</span>`;
    indicator.className = `sync-status badge bg-${info.color}`;
  }

  /**
   * Get sync statistics
   */
  async getSyncStats() {
    const pendingItems = await landDB.getPendingSyncItems();
    return {
      isPending: pendingItems.length > 0,
      pendingCount: pendingItems.length,
      lastSyncTime: new Date(parseInt(this.lastSyncTime)),
      isOnline: navigator.onLine
    };
  }
}

// Create and export singleton instance
const syncManager = new SyncManager();
