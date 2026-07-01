/**
 * Main App Logic
 * Handles UI interactions and local data management
 */

let currentPage = 1;
let recordModal = null;
const PAGE_SIZE = 15;
let allRecords = [];
let filteredRecords = [];

async function init() {
  console.log("Initializing Land Holdings App...");
  const modalEl = document.getElementById("recordModal");
  if (modalEl) {
    recordModal = new bootstrap.Modal(modalEl);
  }

  if (landDB && typeof landDB.init === "function") {
    await landDB.init();
  }

  // Initialize sync manager if present
  if (
    typeof syncManager !== "undefined" &&
    syncManager &&
    typeof syncManager.init === "function"
  ) {
    try {
      syncManager.init();
    } catch (e) {
      console.warn("syncManager.init failed", e);
    }
  }

  // If online and there are pending sync items, trigger a sync at startup
  if (navigator.onLine && typeof syncManager !== "undefined" && syncManager) {
    (async () => {
      try {
        const stats = await syncManager.getSyncStats();
        if (stats && stats.pendingCount > 0) await syncManager.syncAll();
      } catch (e) {
        console.warn("Startup sync check failed", e);
      }
    })();
  }

  await loadRecords();
}

async function getCachedRecords() {
  try {
    if (landDB && landDB.db) {
      const persistentRecords = await landDB.getAllLands();
      if (Array.isArray(persistentRecords) && persistentRecords.length) {
        return persistentRecords;
      }
    }
  } catch (err) {
    console.warn("Failed to load records from IndexedDB", err);
  }

  try {
    const raw = localStorage.getItem("land_holdings_records");
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn("Failed to parse cached records", err);
    return [];
  }
}

async function cacheRecords(records) {
  try {
    localStorage.setItem(
      "land_holdings_records",
      JSON.stringify(records || []),
    );
  } catch (err) {
    console.warn("Failed to cache records to localStorage", err);
  }

  if (landDB && landDB.db) {
    try {
      await landDB.clearAllLands();
      for (const record of records || []) {
        await landDB.addLand(record);
      }
    } catch (err) {
      console.warn("Failed to cache records to IndexedDB", err);
    }
  }
}

async function parseJsonResponse(response) {
  // Read as text first so we can handle HTML error pages gracefully
  const text = await response.text();
  const ct = (response.headers.get("content-type") || "").toLowerCase();

  if (!ct.includes("application/json")) {
    // Strip HTML tags for a concise error message
    const stripped = text
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    throw new Error(
      `Invalid JSON response from server: ${stripped.slice(0, 200)}`,
    );
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`Failed to parse JSON response: ${text.slice(0, 200)}`);
  }
}

async function loadRecords() {
  console.log("Loading records...");

  const cached = await getCachedRecords();
  if (cached.length) {
    allRecords = cached;
    filteredRecords = [...allRecords];
    currentPage = 1;
    updateDashboard(allRecords);
    displayRecords(filteredRecords);
  } else {
    allRecords = [];
    filteredRecords = [];
    currentPage = 1;
    updateDashboard(allRecords);
    displayRecords(filteredRecords);
  }

  if (!navigator.onLine) {
    if (!cached.length) {
      showAlert(
        "No cached data available. Connect online to load records.",
        "warning",
      );
    }
    return;
  }

  fetch("api/getLands.php")
    .then((response) => parseJsonResponse(response))
    .then((data) => {
      if (data.success) {
        allRecords = data.data || [];
        filteredRecords = [...allRecords];
        currentPage = 1;
        cacheRecords(allRecords);
        updateDashboard(allRecords);
        displayRecords(filteredRecords);
      } else {
        showNetworkOverlay("Failed to refresh records", "error");
      }
    })
    .catch((error) => {
      console.error("Load error:", error);
      if (cached.length) {
        showNetworkOverlay("Unable to refresh. Showing cached records", "info");
      } else {
        showAlert("Failed to load records", "danger");
      }
    });
}

function updateDashboard(records) {
  const totalRecords = records.length || 0;
  const accomplishedCount = records.filter(
    (record) => record.status === "ACCOMPLISHED",
  ).length;
  const ongoingCount = records.filter(
    (record) => record.status === "ON-GOING",
  ).length;
  const forwardedCount = records.filter(
    (record) => record.status === "FORWARDED",
  ).length;

  const totalEl = document.getElementById("totalRecords");
  const accomplishedEl = document.getElementById("accomplishedCount");
  const ongoingEl = document.getElementById("ongoingCount");
  const forwardedEl = document.getElementById("forwardedCount");
  const recentListEl = document.getElementById("recentRecordsList");

  if (totalEl) totalEl.textContent = totalRecords;
  if (accomplishedEl) accomplishedEl.textContent = accomplishedCount;
  if (ongoingEl) ongoingEl.textContent = ongoingCount;
  if (forwardedEl) forwardedEl.textContent = forwardedCount;

  if (recentListEl) {
    if (!records.length) {
      recentListEl.innerHTML =
        '<div class="text-muted">No records yet. Add one to start tracking landholding updates.</div>';
      return;
    }

    const recentRecords = [...records]
      .sort((a, b) => {
        const dateA = new Date(
          a.date_accomplished || a.date_started || 0,
        ).getTime();
        const dateB = new Date(
          b.date_accomplished || b.date_started || 0,
        ).getTime();
        return dateB - dateA;
      })
      .slice(0, 3);

    recentListEl.innerHTML = recentRecords
      .map(
        (record) => `
      <div class="recent-item">
        <strong>${escapeHtml(record.title || "Untitled Record")}</strong>
        <span>${escapeHtml(record.claimant_landowner || "No owner listed")} • ${escapeHtml(record.location || "No location")}</span>
      </div>
    `,
      )
      .join("");
  }
}

function displayRecords(records) {
  const tableBody = document.getElementById("tableBody");
  const cardsContainer = document.getElementById("mobileCardsContainer");

  if (records.length === 0) {
    if (cardsContainer) {
      cardsContainer.innerHTML =
        '<div class="text-center py-4 text-muted small"><em>No records found</em></div>';
    }
    if (tableBody) {
      tableBody.innerHTML =
        '<tr><td colspan="10" class="text-center py-4"><em>No records found</em></td></tr>';
    }
    updateSummary(0, records.length);
    setupPagination(records.length);
    return;
  }

  // Paginate records
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const endIdx = startIdx + PAGE_SIZE;
  const pageRecords = records.slice(startIdx, endIdx);

  if (cardsContainer) {
    renderMobileCards(pageRecords, startIdx);
  } else if (tableBody) {
    tableBody.innerHTML = pageRecords
      .map(
        (record, index) => `
      <tr onclick="showRecord(${record.id}, ${startIdx + index + 1})" style="cursor: pointer;">
        <td>${startIdx + index + 1}</td>
        <td>${escapeHtml(record.lhid || "")}</td>
        <td>${escapeHtml(record.title || "")}</td>
        <td>${escapeHtml(record.survey_no || record.lot_no || "")}</td>
        <td>${escapeHtml(record.landholding || "")}</td>
        <td>${parseFloat(record.area_has || 0).toFixed(4)}</td>
        <td>${escapeHtml(record.claimant_landowner || "")}</td>
        <td>${escapeHtml(record.location || "")}</td>
        <td>${escapeHtml(record.status || "")}</td>
        <td onclick="event.stopPropagation()">
          <div class="table-action-group">
            <button class="btn btn-sm btn-primary table-action-btn" onclick="editRecord(${record.id})" title="Edit">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-danger table-action-btn" onclick="deleteRecord(${record.id})" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `,
      )
      .join("");
  }

  setupPagination(records.length);
  updateSummary(pageRecords.length, records.length);
}

function renderMobileCards(records, startIdx) {
  const cardsContainer = document.getElementById("mobileCardsContainer");
  if (!cardsContainer) return;

  cardsContainer.innerHTML = records
    .map(
      (record, index) => `
    <div class="mobile-record-card" onclick="showRecord(${record.id}, ${startIdx + index + 1})" style="cursor: pointer;">
      <div class="m-card-header">
        <div>
          <div class="m-title">${escapeHtml(record.title || "Untitled Record")}</div>
          <div class="m-lhid">${escapeHtml(record.lhid || "")}</div>
        </div>
        <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); editRecord(${record.id})"><i class="fas fa-edit"></i></button>
      </div>
      <div class="m-detail-row">
        <span class="m-label">Owner</span>
        <span class="m-value">${escapeHtml(record.claimant_landowner || "N/A")}</span>
      </div>
      <div class="m-detail-row">
        <span class="m-label">Location</span>
        <span class="m-value">${escapeHtml(record.location || "N/A")}</span>
      </div>
      <div class="m-detail-row">
        <span class="m-label">Status</span>
        <span class="m-value">${escapeHtml(record.status || "N/A")}</span>
      </div>
      <div class="m-detail-row">
        <span class="m-label">Area</span>
        <span class="m-value">${parseFloat(record.area_has || 0).toFixed(4)}</span>
      </div>
      <div class="m-card-actions">
        <button class="btn btn-secondary w-100" onclick="event.stopPropagation(); deleteRecord(${record.id})"><i class="fas fa-trash"></i> Delete</button>
      </div>
    </div>
  `,
    )
    .join("");
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function getStatusColor(status) {
  const colors = {
    ACCOMPLISHED: "success",
    "ON-GOING": "warning",
    FORWARDED: "info",
  };
  return colors[status] || "secondary";
}

function formatDate(date) {
  if (!date) return "";
  try {
    return new Date(date).toLocaleDateString();
  } catch (e) {
    return "";
  }
}

function setupPagination(total) {
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const pagination = document.getElementById("pagination");
  if (!pagination) return;

  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  const createPageItem = (
    label,
    page,
    isActive = false,
    isDisabled = false,
    isEllipsis = false,
  ) => {
    const li = document.createElement("li");
    li.className = `page-item ${isActive ? "active" : ""} ${isDisabled ? "disabled" : ""}`;

    if (isEllipsis) {
      li.innerHTML = '<span class="page-link">…</span>';
      return li;
    }

    const link = document.createElement("a");
    link.className = "page-link";
    link.href = "#";
    link.textContent = label;
    link.onclick = () => {
      changePage(page);
      return false;
    };
    li.appendChild(link);
    return li;
  };

  pagination.appendChild(
    createPageItem(
      "Previous",
      Math.max(1, currentPage - 1),
      false,
      currentPage === 1,
    ),
  );

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) {
      pagination.appendChild(createPageItem(String(i), i, i === currentPage));
    }
  } else {
    pagination.appendChild(createPageItem("1", 1, currentPage === 1));

    if (currentPage > 4) {
      pagination.appendChild(createPageItem("…", 1, false, false, true));
    }

    const startPage = Math.max(2, currentPage - 1);
    const endPage = Math.min(totalPages - 1, currentPage + 1);

    for (let i = startPage; i <= endPage; i++) {
      pagination.appendChild(createPageItem(String(i), i, i === currentPage));
    }

    if (currentPage < totalPages - 3) {
      pagination.appendChild(
        createPageItem("…", totalPages, false, false, true),
      );
    }

    pagination.appendChild(
      createPageItem(
        String(totalPages),
        totalPages,
        currentPage === totalPages,
      ),
    );
  }

  pagination.appendChild(
    createPageItem(
      "Next",
      Math.min(totalPages, currentPage + 1),
      false,
      currentPage === totalPages,
    ),
  );
}

function changePage(page) {
  const totalPages = Math.ceil(filteredRecords.length / PAGE_SIZE);
  if (page < 1) page = 1;
  if (page > totalPages) page = totalPages;
  currentPage = page;
  displayRecords(filteredRecords);
  window.scrollTo(0, 0);
}

function updateSummary(displayed, total) {
  const summaryText = document.getElementById("summaryText");
  if (summaryText) {
    if (total === 0) {
      summaryText.textContent = "No records found";
    } else {
      const startNum = (currentPage - 1) * PAGE_SIZE + 1;
      const endNum = Math.min(currentPage * PAGE_SIZE, total);
      summaryText.textContent = `Showing ${startNum} to ${endNum} of ${total} records`;
    }
  }
}

function searchRecords(e) {
  if (e) e.preventDefault();

  const isSubmit = e && e.type === "submit";
  const searchInput = document.getElementById("searchInput")
    ? document.getElementById("searchInput").value.trim()
    : "";
  const statusFilter = document.getElementById("statusFilter")
    ? document.getElementById("statusFilter").value.trim().toUpperCase()
    : "";
  let filtered = [...allRecords];

  if (searchInput || statusFilter) {
    filtered = filtered.filter((record) => {
      const matchesSearch =
        !searchInput ||
        (record.lhid &&
          record.lhid.toLowerCase().includes(searchInput.toLowerCase())) ||
        (record.title &&
          record.title.toLowerCase().includes(searchInput.toLowerCase())) ||
        (record.claimant_landowner &&
          record.claimant_landowner
            .toLowerCase()
            .includes(searchInput.toLowerCase())) ||
        (record.location &&
          record.location.toLowerCase().includes(searchInput.toLowerCase()));

      const matchesStatus =
        !statusFilter ||
        (record.status && record.status.toUpperCase() === statusFilter);

      return matchesSearch && matchesStatus;
    });
  }

  filteredRecords = filtered;
  currentPage = 1;
  displayRecords(filteredRecords);

  // If this search was triggered by submitting the form (user clicked Search),
  // auto-close the modal and show a brief message with the number of results.
  if (isSubmit) {
    const modalEl = document.getElementById("searchModal");
    if (modalEl) {
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
    }

    const count = filtered.length || 0;
    // Show count as overlay/toast instead of alert
    if (typeof showNetworkOverlay === "function") {
      showNetworkOverlay(
        `${count} record${count === 1 ? "" : "s"} found`,
        "info",
      );
    } else {
      showAlert(`${count} record${count === 1 ? "" : "s"} found`, "info");
    }
  }
}

function resetSearch() {
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");

  if (searchInput) searchInput.value = "";
  if (statusFilter) statusFilter.value = "";

  filteredRecords = [...allRecords];
  currentPage = 1;
  displayRecords(filteredRecords);
}

function showSearchModal() {
  const modalEl = document.getElementById("searchModal");
  if (!modalEl) {
    showAlert("Search modal is unavailable", "warning");
    return;
  }
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function showCreateModal() {
  const modalEl = document.getElementById("recordModal");
  if (!recordModal && modalEl) {
    recordModal = new bootstrap.Modal(modalEl);
  }

  if (!recordModal) {
    showAlert("Create record modal is unavailable", "warning");
    return;
  }

  const recordIdField = document.getElementById("recordId");
  const recordForm = document.getElementById("recordForm");
  const modalTitle = document.getElementById("modalTitle");

  if (recordIdField) recordIdField.value = "";
  if (recordForm) recordForm.reset();
  if (modalTitle) modalTitle.textContent = "Add New Record";

  recordModal.show();
}

function showRecord(id, rowNumber) {
  const record = allRecords.find((r) => parseInt(r.id) === parseInt(id));
  if (!record) {
    showAlert("Record not found", "danger");
    return;
  }

  const modalEl = document.getElementById("recordViewModal");
  if (!modalEl) {
    showAlert("View modal is unavailable", "warning");
    return;
  }

  const modalTitle = modalEl.querySelector(".modal-title");
  if (modalTitle) {
    modalTitle.textContent = `View Record #${rowNumber || record.id || ""}`;
  }

  const detailsBody = document.getElementById("recordViewBody");
  if (detailsBody) {
    detailsBody.innerHTML = `
      <div class="record-view-form">
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label">LHID</label>
            <div class="record-view-value">${escapeHtml(record.lhid || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Title No.</label>
            <div class="record-view-value">${escapeHtml(record.title || "")}</div>
          </div>
            <div class="col-md-6">
            <label class="form-label">Lot No.</label>
            <div class="record-view-value">${escapeHtml(record.lot_no || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Survey No.</label>
            <div class="record-view-value">${escapeHtml(record.survey_no || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Landholding</label>
            <div class="record-view-value">${escapeHtml(record.landholding || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Area (has)</label>
            <div class="record-view-value">${parseFloat(record.area_has || 0).toFixed(4)}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Claimant / Landowner</label>
            <div class="record-view-value">${escapeHtml(record.claimant_landowner || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Location</label>
            <div class="record-view-value">${escapeHtml(record.location || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Status</label>
            <div class="record-view-value">${escapeHtml(record.status || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Date Started</label>
            <div class="record-view-value">${escapeHtml(record.date_started || "")}</div>
          </div>
          <div class="col-md-6">
            <label class="form-label">Date Accomplished</label>
            <div class="record-view-value">${escapeHtml(record.date_accomplished || "")}</div>
          </div>
          <div class="col-md-12">
            <label class="form-label">Accomplished</label>
            <div class="record-view-value">${escapeHtml(record.accomplished || "")}</div>
          </div>
          <div class="col-md-12">
            <label class="form-label">Request</label>
            <div class="record-view-value">${escapeHtml(record.request || "")}</div>
          </div>
          <div class="col-md-12">
            <label class="form-label">Remarks</label>
            <div class="record-view-value">${escapeHtml(record.remarks || "")}</div>
          </div>
          <div class="col-md-12">
            <label class="form-label">Update / Problem Encountered</label>
            <div class="record-view-value">${escapeHtml(record.update_problem || "")}</div>
          </div>
        </div>
      </div>
    `;
  }

  bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function editRecord(id) {
  // Find record from all records (not just filtered)
  // Handle both string and integer IDs
  const record = allRecords.find((r) => parseInt(r.id) === parseInt(id));
  if (!record) {
    showAlert("Record not found", "danger");
    return;
  }

  document.getElementById("recordId").value = record.id || "";

  // Populate all form fields
  const fields = {
    lhid: "lhid",
    title: "title",
    lot_no: "lot_no",
    survey_no: "survey_no",
    landholding: "landholding",
    area_has: "area_has",
    claimant_landowner: "claimant_landowner",
    location: "location",
    date_started: "date_started",
    date_accomplished: "date_accomplished",
    accomplished: "accomplished",
    status: "status",
    request: "request",
    remarks: "remarks",
    update_problem: "update_problem",
  };

  Object.keys(fields).forEach((fieldId) => {
    const elem = document.getElementById(fieldId);
    if (elem) {
      elem.value = record[fields[fieldId]] || "";
    }
  });

  document.getElementById("modalTitle").textContent = "Edit Record";
  recordModal.show();
}

async function deleteRecord(id) {
  const confirmed = await showConfirmOverlay(
    "Are you sure you want to delete this record?",
    "warning",
    "Delete",
    "Cancel",
  );
  if (!confirmed) {
    return;
  }
  // If offline, queue delete locally and sync later
  if (!navigator.onLine) {
    (async () => {
      try {
        await landDB.deleteLand(parseInt(id));
        // remove from in-memory list
        allRecords = allRecords.filter((r) => parseInt(r.id) !== parseInt(id));
        filteredRecords = filteredRecords.filter(
          (r) => parseInt(r.id) !== parseInt(id),
        );
        await cacheRecords(allRecords);
        if (typeof syncManager !== "undefined" && syncManager) {
          await syncManager.queueChange("delete", { id: parseInt(id) });
        }
        showNetworkOverlay("Record queued for deletion (offline)", "info");
        displayRecords(filteredRecords);
        updateDashboard(allRecords);
      } catch (err) {
        console.error("Offline delete error:", err);
        showNetworkOverlay("Failed to queue delete", "error");
      }
    })();
    return;
  }

  const formData = new FormData();
  formData.append("id", parseInt(id));

  fetch("api/getLands.php?action=delete", {
    method: "POST",
    body: formData,
  })
    .then((response) => parseJsonResponse(response))
    .then((data) => {
      if (data.success) {
        showNetworkOverlay("Record deleted successfully", "success");
        loadRecords();
      } else {
        showNetworkOverlay(data.message || "Failed to delete record", "error");
      }
    })
    .catch((error) => {
      console.error("Delete error:", error);
      showNetworkOverlay("Failed to delete record", "error");
    });
}

function handleFormSubmit(e) {
  e.preventDefault();

  const formData = new FormData();
  const recordId = document.getElementById("recordId").value;

  if (recordId) {
    formData.append("action", "update");
    formData.append("id", parseInt(recordId));
  } else {
    formData.append("action", "create");
  }

  // Append all form fields
  const fields = [
    "lhid",
    "title",
    "lot_no",
    "survey_no",
    "landholding",
    "area_has",
    "claimant_landowner",
    "location",
    "date_started",
    "date_accomplished",
    "accomplished",
    "status",
    "request",
    "remarks",
    "update_problem",
  ];

  fields.forEach((field) => {
    const elem = document.getElementById(field);
    if (elem) {
      formData.append(field, elem.value);
    }
  });
  // If offline, save to IndexedDB/local cache and queue change for later sync
  if (!navigator.onLine) {
    (async () => {
      try {
        // Build a record object from fields
        const newRecord = {};
        fields.forEach((field) => {
          const elem = document.getElementById(field);
          newRecord[field] = elem ? elem.value : "";
        });

        if (recordId) {
          newRecord.id = parseInt(recordId);
          // update in-memory
          const idx = allRecords.findIndex(
            (r) => parseInt(r.id) === parseInt(recordId),
          );
          if (idx !== -1)
            allRecords[idx] = { ...allRecords[idx], ...newRecord };
          await landDB.updateLand(newRecord);
          await cacheRecords(allRecords);

          if (typeof syncManager !== "undefined" && syncManager) {
            if (newRecord.id < 0) {
              const pending = await landDB.getAllSyncQueueItems();
              const pendingAdd = pending.find(
                (item) =>
                  item.action === "add" &&
                  item.data &&
                  parseInt(item.data.id) === newRecord.id,
              );
              if (pendingAdd) {
                pendingAdd.data = { ...pendingAdd.data, ...newRecord };
                await landDB.updateSyncQueueItem(
                  pendingAdd.queueId,
                  pendingAdd,
                );
                showNetworkOverlay(
                  "Offline record updated locally and merged with pending create",
                  "info",
                );
              } else {
                await syncManager.queueChange("update", newRecord);
                showNetworkOverlay(
                  "Record queued for update (offline)",
                  "info",
                );
              }
            } else {
              await syncManager.queueChange("update", newRecord);
              showNetworkOverlay("Record queued for update (offline)", "info");
            }
          } else {
            showNetworkOverlay("Record updated locally (offline)", "info");
          }
        } else {
          // create temporary negative id to avoid collision with server ids
          const tempId = -Date.now();
          newRecord.id = tempId;
          allRecords.unshift(newRecord);
          await landDB.addLand(newRecord);
          await cacheRecords(allRecords);
          if (typeof syncManager !== "undefined" && syncManager)
            await syncManager.queueChange("add", newRecord);
          showNetworkOverlay("Record queued for creation (offline)", "info");
        }

        recordModal.hide();
        filteredRecords = [...allRecords];
        displayRecords(filteredRecords);
        updateDashboard(allRecords);
      } catch (err) {
        console.error("Offline save error:", err);
        showNetworkOverlay("Failed to queue record", "error");
      }
    })();
    return;
  }

  // Online: send to server as before
  fetch("api/getLands.php", {
    method: "POST",
    body: formData,
  })
    .then((response) => parseJsonResponse(response))
    .then((data) => {
      if (data.success) {
        // Show overlay success message
        showNetworkOverlay(
          recordId
            ? "Record updated successfully"
            : "Record created successfully",
          "success",
        );
        recordModal.hide();
        loadRecords();
      } else {
        showNetworkOverlay(data.message || "Failed to save record", "error");
      }
    })
    .catch((error) => {
      console.error("Form submit error:", error);
      showNetworkOverlay("Failed to save record", "error");
    });
}

function showAlert(message, type = "info") {
  // Use the same overlay mechanism for all alerts
  showNetworkOverlay(message, type);
}

function showConfirmOverlay(
  message,
  type = "warning",
  confirmText = "Yes",
  cancelText = "No",
) {
  return new Promise((resolve) => {
    let confirmEl = document.getElementById("confirmOverlay");
    if (!confirmEl) {
      confirmEl = document.createElement("div");
      confirmEl.id = "confirmOverlay";
      confirmEl.style.position = "fixed";
      confirmEl.style.top = "0";
      confirmEl.style.left = "0";
      confirmEl.style.width = "100%";
      confirmEl.style.height = "100%";
      confirmEl.style.backgroundColor = "rgba(0,0,0,0.45)";
      confirmEl.style.zIndex = "3000";
      confirmEl.style.display = "flex";
      confirmEl.style.alignItems = "center";
      confirmEl.style.justifyContent = "center";
      confirmEl.style.padding = "16px";
      confirmEl.innerHTML = `
        <div class="confirm-card" style="background:#fff;border-radius:16px;max-width:420px;width:100%;box-shadow:0 24px 80px rgba(0,0,0,0.25);overflow:hidden;">
          <div class="confirm-card-body" style="padding:24px;">
            <div id="confirmOverlayMessage" style="font-weight:700;font-size:1rem;color:#111;margin-bottom:14px;"></div>
            <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;">
              <button id="confirmOverlayCancel" type="button" class="btn btn-outline-secondary" style="flex:1 1 auto;min-width:96px;">${cancelText}</button>
              <button id="confirmOverlayConfirm" type="button" class="btn btn-primary" style="flex:1 1 auto;min-width:96px;">${confirmText}</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(confirmEl);
    }

    const messageEl = document.getElementById("confirmOverlayMessage");
    const confirmBtn = document.getElementById("confirmOverlayConfirm");
    const cancelBtn = document.getElementById("confirmOverlayCancel");

    if (messageEl) messageEl.textContent = message;
    if (confirmBtn) confirmBtn.textContent = confirmText;
    if (cancelBtn) cancelBtn.textContent = cancelText;

    const cleanup = () => {
      if (confirmEl) confirmEl.remove();
    };

    const handleConfirm = () => {
      cleanup();
      resolve(true);
    };
    const handleCancel = () => {
      cleanup();
      resolve(false);
    };

    confirmBtn.addEventListener("click", handleConfirm, { once: true });
    cancelBtn.addEventListener("click", handleCancel, { once: true });
    confirmEl.addEventListener("click", (event) => {
      if (event.target === confirmEl) handleCancel();
    });
  });
}

function showNetworkOverlay(message, type = "info") {
  // Create or reuse overlay element
  let overlay = document.getElementById("networkOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "networkOverlay";
    overlay.style.position = "fixed";
    overlay.style.top = "12px";
    overlay.style.left = "50%";
    overlay.style.transform = "translateX(-50%)";
    overlay.style.zIndex = 2000;
    overlay.style.padding = "8px 14px";
    overlay.style.borderRadius = "999px";
    overlay.style.fontWeight = "700";
    overlay.style.fontSize = "0.9rem";
    overlay.style.backdropFilter = "blur(8px)";
    overlay.style.boxShadow = "0 6px 18px rgba(0,0,0,0.45)";
    overlay.style.transition = "opacity 300ms ease, transform 300ms ease";
    overlay.style.opacity = "0";
    document.body.appendChild(overlay);
  }

  // Styling by type
  if (type === "offline") {
    overlay.style.background = "rgba(255, 162, 0, 0.12)";
    overlay.style.color = "#ffb433";
    overlay.style.border = "1px solid rgba(255,162,0,0.25)";
  } else if (type === "online") {
    overlay.style.background = "rgba(16, 185, 129, 0.12)";
    overlay.style.color = "#10b981";
    overlay.style.border = "1px solid rgba(16,185,129,0.25)";
  } else if (type === "success") {
    overlay.style.background = "rgba(16, 185, 129, 0.14)";
    overlay.style.color = "#064e3b";
    overlay.style.border = "1px solid rgba(16,185,129,0.25)";
  } else if (type === "error" || type === "danger") {
    overlay.style.background = "rgba(220, 38, 38, 0.12)";
    overlay.style.color = "#b91c1c";
    overlay.style.border = "1px solid rgba(220,38,38,0.25)";
  } else {
    overlay.style.background = "rgba(0,0,0,0.45)";
    overlay.style.color = "#ecfdf5";
    overlay.style.border = "1px solid rgba(255,255,255,0.06)";
  }

  overlay.textContent = message;
  // show
  overlay.style.opacity = "1";
  overlay.style.transform = "translateX(-50%) translateY(0)";

  // Auto-hide after 3.5s
  clearTimeout(overlay._hideTimer);
  overlay._hideTimer = setTimeout(() => {
    overlay.style.opacity = "0";
    overlay.style.transform = "translateX(-50%) translateY(-6px)";
  }, 3500);
}

function updateNetworkStatusBanner() {
  // Keep the existing banner element hidden to avoid double UI
  const banner = document.getElementById("networkStatusBanner");
  if (banner) banner.classList.add("d-none");

  if (!navigator.onLine) {
    // Brief overlay notifying offline
    showNetworkOverlay("Offline", "offline");
  } else {
    // Brief overlay notifying online restoration
    showNetworkOverlay("Online — connection restored", "online");
    // When coming back online, attempt to sync any pending items
    if (typeof syncManager !== "undefined" && syncManager && navigator.onLine) {
      (async () => {
        try {
          const stats = await syncManager.getSyncStats();
          if (stats && stats.pendingCount > 0) await syncManager.syncAll();
        } catch (e) {
          console.warn("Automatic sync on reconnect failed", e);
        }
      })();
    }
  }
}

// Setup form submission and event listeners
document.addEventListener("DOMContentLoaded", () => {
  init();

  // Form submit handler
  const form = document.getElementById("recordForm");
  if (form) {
    form.addEventListener("submit", handleFormSubmit);
  }

  // Header search form submit
  const searchForm = document.getElementById("headerSearchForm");
  if (searchForm) {
    searchForm.addEventListener("submit", searchRecords);
  }

  // Real-time search
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", searchRecords);
  }

  updateNetworkStatusBanner();
  window.addEventListener("online", updateNetworkStatusBanner);
  window.addEventListener("offline", updateNetworkStatusBanner);
});
