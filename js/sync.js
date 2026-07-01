/**
 * Sync Manager Stub
 * Placeholder for compatibility
 */

class SyncManager {
  constructor() {
    this.syncInterval = 5 * 60 * 1000;
    this.apiBase = "./api";
    this.isSyncing = false;
  }

  init() {
    console.log("Sync manager stub initialized");
  }

  updateSyncStatus(status) {
    const statusEl = document.getElementById("syncStatus");
    if (statusEl) {
      statusEl.textContent = status;
    }
  }

  async syncNow() {
    console.log("Sync requested");
  }

  async syncAll() {
    console.log("Syncing all changes");
    // Process upload queue then download latest data
    try {
      await this.processUploadQueue();
      await this.downloadLatestData();
      // Notify user of successful sync
      if (typeof showNetworkOverlay === "function") {
        showNetworkOverlay("Sync complete", "success");
      }
    } catch (err) {
      console.error("SyncAll error:", err);
      if (typeof showNetworkOverlay === "function") {
        showNetworkOverlay("Sync failed", "error");
      }
    }
  }

  /**
   * Process upload queue (stubbed)
   */
  async processUploadQueue() {
    try {
      const pending = await landDB.getPendingSyncItems();
      for (const item of pending) {
        try {
          let response;
          if (item.action === "delete") {
            const formData = new FormData();
            formData.append("id", item.data.id);
            response = await fetch(
              `${this.apiBase}/getLands.php?action=delete`,
              {
                method: "POST",
                body: formData,
              },
            );
          } else {
            const formData = new FormData();
            formData.append(
              "action",
              item.action === "add" ? "create" : "update",
            );
            Object.entries(item.data || {}).forEach(([key, value]) => {
              if (value !== undefined && value !== null) {
                formData.append(key, value);
              }
            });
            response = await fetch(`${this.apiBase}/getLands.php`, {
              method: "POST",
              body: formData,
            });
          }

          const result = await response.json();
          if (result.success) {
            // handle id remapping for added items
            if (item.action === "add" && result.id) {
              const existingLand = await landDB.getLand(item.data.id);
              if (existingLand) {
                await landDB.deleteLand(item.data.id);
                await landDB.addLand({ ...existingLand, id: result.id });
                console.log(
                  `Updated local record ID from ${item.data.id} to ${result.id}`,
                );
              }
            }

            await landDB.markAsSynced(item.queueId);
            console.log(`Synced ${item.action} for record ${item.data.id}`);
          } else {
            console.error(`Failed to sync: ${result.error}`);
          }
        } catch (error) {
          console.error(`Upload error for item ${item.queueId}:`, error);
        }
      }
    } catch (err) {
      console.error("processUploadQueue error:", err);
    }
  }

  /**
   * Download latest data from server
   */
  async downloadLatestData() {
    try {
      console.log("Downloading latest data...");
      const response = await fetch(`${this.apiBase}/getLands.php`);
      const result = await response.json();

      if (result.success && Array.isArray(result.data)) {
        await landDB.clearAllLands();
        for (const land of result.data) {
          await landDB.updateLand(land);
        }
        console.log(`Downloaded ${result.data.length} lands`);
        if (typeof loadRecords === "function") {
          await loadRecords();
        } else if (window.app && typeof window.app.loadRecords === "function") {
          await window.app.loadRecords();
        }
        if (typeof showNetworkOverlay === "function") {
          showNetworkOverlay(
            `Downloaded ${result.data.length} records`,
            "success",
          );
        }
      } else {
        console.error("Failed to download lands", result.error || result);
        if (typeof showNetworkOverlay === "function") {
          showNetworkOverlay("Failed to download data", "error");
        }
      }
    } catch (error) {
      console.error("Download error:", error);
      if (typeof showNetworkOverlay === "function") {
        showNetworkOverlay("Error downloading latest data", "error");
      }
    }
  }

  /**
   * Queue a change for syncing
   */
  async queueChange(action, landData) {
    try {
      await landDB.addToSyncQueue(action, landData);
      console.log(`Queued ${action} for record ${landData.id}`);
      if (navigator.onLine) await this.syncAll();
    } catch (error) {
      console.error("Queue error:", error);
    }
  }

  /**
   * Manually trigger sync (user action)
   */
  async syncNow() {
    console.log("Manual sync triggered");
    await this.syncAll();
  }

  /**
   * Update sync status indicator in UI
   */
  updateSyncStatus(status) {
    const indicator = document.getElementById("syncStatus");
    if (!indicator) return;

    const statusMap = {
      online: { icon: "●", color: "success", text: "Online" },
      offline: { icon: "⊘", color: "warning", text: "Offline" },
      syncing: { icon: "⟳", color: "info", text: "Syncing" },
      synced: { icon: "✓", color: "success", text: "Synced" },
      error: { icon: "✕", color: "danger", text: "Error" },
    };

    const info = statusMap[status] || statusMap.online;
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
      lastSyncTime: this.lastSyncTime
        ? new Date(parseInt(this.lastSyncTime))
        : null,
      isOnline: navigator.onLine,
    };
  }
}

// Create and export singleton instance
const syncManager = new SyncManager();
