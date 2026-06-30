/**
 * Main App Logic
 * Handles UI interactions and local data management
 */

class LandHoldingsApp {
  constructor() {
    this.currentEditId = null;
    this.currentPage = 1;
    this.itemsPerPage = 15;
  }

  /**
   * Initialize the app
   */
  async init() {
    console.log('Initializing Land Holdings App...');

    try {
      // Initialize database
      await landDB.init();
      console.log('Database initialized');

      // Initialize sync manager
      syncManager.init();

      // Load existing data from local storage
      await this.loadAndDisplayLands();

      // Setup event listeners
      this.setupEventListeners();

      // Show initial status
      syncManager.updateSyncStatus(navigator.onLine ? 'online' : 'offline');

      console.log('App initialized successfully');
    } catch (error) {
      console.error('Initialization error:', error);
      this.showError('Failed to initialize app: ' + error.message);
    }
  }

  /**
   * Setup DOM event listeners
   */
  setupEventListeners() {
    // Form submission
    const form = document.getElementById('recordForm');
    if (form) {
      form.addEventListener('submit', (e) => this.handleFormSubmit(e));
    }

    // Search
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => this.handleSearch());
    }

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.handleSearch();
      });
    }

    // Add Record button
    const addBtn = document.getElementById('addRecordBtn');
    if (addBtn) {
      addBtn.addEventListener('click', () => this.showAddForm());
    }

    // Close modal
    const closeBtn = document.querySelector('[data-dismiss="modal"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeModal());
    }

    // Manual sync
    const syncBtn = document.getElementById('syncNowBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => syncManager.syncNow());
    }

    // Export
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportData());
    }
  }

  /**
   * Load lands from database and display
   */
  async loadAndDisplayLands() {
    try {
      const lands = await landDB.getAllLands();
      this.displayLands(lands);
    } catch (error) {
      console.error('Load error:', error);
      this.showError('Failed to load records');
    }
  }

  /**
   * Display lands in table
   */
  displayLands(lands) {
    const tableBody = document.getElementById('landsTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (lands.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No records found</td></tr>';
      return;
    }

    lands.forEach((land, index) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td>${land.lhid || ''}</td>
        <td>${land.owner || ''}</td>
        <td>${land.location || ''}</td>
        <td>${land.area || ''}</td>
        <td>${land.status || ''}</td>
        <td>
          <button class="btn btn-sm btn-warning" onclick="app.editRecord(${land.id})">
            <i class="fas fa-edit"></i> Edit
          </button>
        </td>
        <td>
          <button class="btn btn-sm btn-danger" onclick="app.deleteRecord(${land.id})">
            <i class="fas fa-trash"></i> Delete
          </button>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }

  /**
   * Handle search
   */
  async handleSearch() {
    const query = document.getElementById('searchInput')?.value || '';
    
    if (!query.trim()) {
      await this.loadAndDisplayLands();
      return;
    }

    try {
      const results = await landDB.searchByOwner(query);
      this.displayLands(results);
    } catch (error) {
      console.error('Search error:', error);
      this.showError('Search failed');
    }
  }

  /**
   * Show add record form
   */
  showAddForm() {
    this.currentEditId = null;
    document.getElementById('recordForm').reset();
    document.getElementById('modalTitle').textContent = 'Add New Record';
    this.openModal();
  }

  /**
   * Edit record
   */
  async editRecord(id) {
    try {
      const land = await landDB.getLand(id);
      if (!land) {
        this.showError('Record not found');
        return;
      }

      this.currentEditId = id;
      document.getElementById('modalTitle').textContent = 'Edit Record';

      // Populate form
      document.getElementById('lhid').value = land.lhid || '';
      document.getElementById('owner').value = land.owner || '';
      document.getElementById('location').value = land.location || '';
      document.getElementById('area').value = land.area || '';
      document.getElementById('status').value = land.status || '';

      this.openModal();
    } catch (error) {
      console.error('Edit error:', error);
      this.showError('Failed to load record');
    }
  }

  /**
   * Handle form submission
   */
  async handleFormSubmit(e) {
    e.preventDefault();

    try {
      const formData = {
        id: this.currentEditId,
        lhid: document.getElementById('lhid')?.value || '',
        owner: document.getElementById('owner')?.value || '',
        location: document.getElementById('location')?.value || '',
        area: document.getElementById('area')?.value || '',
        status: document.getElementById('status')?.value || '',
        timestamp: Date.now()
      };

      if (!formData.owner.trim()) {
        this.showError('Owner name is required');
        return;
      }

      if (this.currentEditId) {
        // Update existing
        formData.id = this.currentEditId;
        await landDB.updateLand(formData);
        await syncManager.queueChange('update', formData);
        this.showSuccess('Record updated');
      } else {
        // Add new
        delete formData.id;
        const id = await landDB.addLand(formData);
        formData.id = id;
        await syncManager.queueChange('add', formData);
        this.showSuccess('Record added');
      }

      this.closeModal();
      await this.loadAndDisplayLands();
    } catch (error) {
      console.error('Form submit error:', error);
      this.showError('Failed to save record: ' + error.message);
    }
  }

  /**
   * Delete record
   */
  async deleteRecord(id) {
    if (!confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      const land = await landDB.getLand(id);
      await landDB.deleteLand(id);
      await syncManager.queueChange('delete', { id });
      this.showSuccess('Record deleted');
      await this.loadAndDisplayLands();
    } catch (error) {
      console.error('Delete error:', error);
      this.showError('Failed to delete record');
    }
  }

  /**
   * Export data as JSON
   */
  async exportData() {
    try {
      const lands = await landDB.getAllLands();
      const dataStr = JSON.stringify(lands, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lands-export-${Date.now()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      this.showSuccess('Data exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      this.showError('Failed to export data');
    }
  }

  /**
   * Open modal
   */
  openModal() {
    const modal = document.getElementById('recordModal');
    if (modal) {
      modal.style.display = 'block';
      modal.classList.add('show');
    }
  }

  /**
   * Close modal
   */
  closeModal() {
    const modal = document.getElementById('recordModal');
    if (modal) {
      modal.style.display = 'none';
      modal.classList.remove('show');
    }
    document.getElementById('recordForm')?.reset();
    this.currentEditId = null;
  }

  /**
   * Show success message
   */
  showSuccess(message) {
    this.showAlert(message, 'success');
  }

  /**
   * Show error message
   */
  showError(message) {
    this.showAlert(message, 'danger');
  }

  /**
   * Show alert message
   */
  showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.innerHTML = `
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    const container = document.querySelector('.container-fluid') || document.body;
    container.insertBefore(alertDiv, container.firstChild);

    // Auto-close after 5 seconds
    setTimeout(() => alertDiv.remove(), 5000);
  }
}

// Create and export singleton instance
const app = new LandHoldingsApp();
window.app = app;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => app.init());
