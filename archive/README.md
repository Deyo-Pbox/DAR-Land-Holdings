# Archive - Old Files Reference

This folder contains the original API files before the PWA conversion.

## Old Files (No Longer Used)

### Original API Endpoints (Replaced by `/api/`)

- **api-create.php** - Old create endpoint → Replaced by `api/sync.php`
- **api-read.php** - Old read endpoint → Replaced by `api/getLands.php`
- **api-update.php** - Old update endpoint → Replaced by `api/sync.php`
- **api-delete.php** - Old delete endpoint → Replaced by `api/sync.php`
- **api-search.php** - Old search endpoint → Replaced by client-side search in `js/app.js`
- **api-export.php** - Old export endpoint → Replaced by client-side export in `js/app.js`
- **api-import.php** - Old import endpoint → Not needed (data syncs automatically)
- **api-sync.php** - Old sync endpoint → Replaced by new `api/sync.php`

### Other Old Files

- **db-connect.php** - Old database connection → Replaced by `api/config.php`
- **index.php** - Old PHP interface → Replaced by `index.html` (PWA)
- **service-worker.js** - Old service worker → Replaced by `js/sw.js` (improved)

## Why These Files Exist

These files represent the **previous architecture** before the PWA conversion:

### Old Architecture (Not Used Anymore)
```
Old Way:
User → index.php → Server → MySQL
(No offline, no sync, page reload per action)
```

### New Architecture (Current PWA)
```
New Way:
User → index.html
  ├─ Works Offline (IndexedDB)
  ├─ Auto-syncs via api/sync.php
  └─ Updates Cross-Device
```

## Reference Only

These files are kept for reference only. You can safely:

- **Keep them** as a reference for the old API structure
- **Delete them** if you don't need the history

## New Structure

See root directory or main README.md for the new PWA structure:

```
sir_aldon_system/
├── index.html                 ← NEW: PWA app
├── manifest.json              ← NEW: PWA config
├── offline.html               ← NEW: Offline page
│
├── js/
│   ├── app.js                ← NEW: App logic
│   ├── db.js                 ← NEW: Local storage
│   ├── sync.js               ← NEW: Auto sync
│   └── sw.js                 ← NEW: Service Worker
│
├── css/
│   └── app.css               ← NEW: Styling
│
└── api/
    ├── config.php            ← NEW: Database config
    ├── sync.php              ← NEW: Unified sync
    └── getLands.php          ← NEW: Get all records
```

## Migration Notes

The transition from old to new:

1. **Old DB connection** (`db-connect.php`) → **New** (`api/config.php`)
2. **Old API endpoints** (multiple files) → **New unified** (`api/sync.php` + `api/getLands.php`)
3. **Old interface** (`index.php`) → **New PWA** (`index.html`)
4. **Old Service Worker** → **New improved** (`js/sw.js`)
5. **Manual sync** → **Automatic sync** (every 5 minutes + on demand)

---

**Status:** Old architecture archived. New PWA in production.
