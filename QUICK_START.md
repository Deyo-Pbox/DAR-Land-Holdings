# Quick Start Guide

## For Developers

### 1-2-3 Setup

```bash
# 1. Create database
mysql -u root -p land_holdings < database.sql

# 2. Edit api/config.php (add your password)
# Edit DB_PASS = 'your_password_here'

# 3. Open in browser (HTTPS required for PWA!)
https://your-domain.com/index.html
```

**That's it!** The app is ready to use.

---

## For Users

### First Time

1. **Open app** in browser
2. **Tap "Install"** (optional, makes it like a native app)
3. **Tap "Add Record"** to start
4. Changes save automatically

### Using Offline

```
No internet? No problem.
↓
App keeps working
↓
Click "Add Record" or edit existing
↓
Changes save locally
↓
Internet comes back?
↓
Changes sync automatically
```

### On Phone

**Android:**
1. Tap menu (three dots)
2. "Install app"

**iPhone:**
1. Tap Share
2. "Add to Home Screen"

---

## Features

| Feature | Works Offline | Auto Sync | Multiple Devices |
|---------|---|---|---|
| Search | ✅ | N/A | ✅ |
| Add record | ✅ | ✅ | ✅ |
| Edit record | ✅ | ✅ | ✅ |
| Delete record | ✅ | ✅ | ✅ |
| Export data | ✅ | N/A | N/A |

---

## Testing Offline

### Browser

1. F12 → Network tab
2. Check "Offline"
3. Click "Add Record"
4. Changes save locally
5. Uncheck "Offline"
6. Changes sync

### Phone

1. Airplane mode ON
2. Use app
3. Changes save
4. Airplane mode OFF
5. Changes sync

---

## Common Tasks

### Export All Data

Click "⬆ Export" button → downloads JSON file

### Sync Now

Click "Sync Now" button (usually automatic anyway)

### Search Records

Type owner name → click Search or press Enter

### Delete Everything

DevTools → Application → IndexedDB → Delete database

---

## Status Indicators

| Status | Meaning |
|--------|---------|
| ● Online | Connected to internet, syncing works |
| ⊘ Offline | No internet, changes saved locally |
| ⟳ Syncing | Uploading/downloading now |
| ✓ Synced | All changes uploaded successfully |
| ✕ Error | Sync failed, will retry |

---

## Troubleshooting

### "App won't load"

→ Check browser console (F12)  
→ Enable HTTPS  
→ Check api/config.php  

### "Changes not syncing"

→ Check internet  
→ Click "Sync Now"  
→ Check server error logs  

### "Where's my data?"

→ Open DevTools → Application → IndexedDB  
→ See if records are there  

### "Too slow"

→ Search locally (faster)  
→ Archive old records  
→ Use filters  

---

## Need Help?

1. **Browser issues:** Check console (F12)
2. **Sync issues:** Check Network tab (F12)
3. **Database issues:** Check phpMyAdmin
4. **Server issues:** Check error_log file

---

## Mobile Install Instructions

### Android
1. Open in Chrome
2. Tap menu (...)
3. "Install app"
4. Opens like native app
5. Works offline

### iPhone (iOS 15.1+)
1. Open in Safari
2. Tap Share button
3. "Add to Home Screen"
4. Opens like native app
5. Works offline

---

## Architecture

```
User Device              Cloud Server
┌──────────────┐         ┌──────────────┐
│ IndexedDB    │ ────→   │  MySQL DB    │
│ (Local)      │ ←────   │  (Server)    │
└──────────────┘         └──────────────┘
     ↓
All devices sync automatically
```

---

## Key Points

✅ **Works offline** - Internet not required  
✅ **Automatic sync** - Changes upload when online  
✅ **Cross-device** - Phone and laptop share data  
✅ **Fast** - Local search is instant  
✅ **Simple** - No setup needed for users  
✅ **One user** - Single person, multiple devices  
✅ **No conflicts** - Same person on both devices  

---

## Configuration

### Change Colors

`css/app.css` lines 1-10 - edit `:root` variables

### Change App Name

`manifest.json` - edit `name` and `short_name`

### Change Sync Interval

`js/sync.js` line 10 - change `5` to desired minutes

### Change Database Credentials

`api/config.php` - edit `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`

---

## Browser Support

| Chrome | Firefox | Safari | Edge |
|--------|---------|--------|------|
| ✅ Full | ✅ Partial | ✅ iOS 15.1+ | ✅ Full |

---

## File Structure

```
sir_aldon_system/
├── index.html          ← Open this
├── manifest.json       ← App configuration
├── offline.html        ← Shown when offline
├── css/app.css         ← All styling
├── js/
│   ├── db.js          ← Local storage
│   ├── sync.js        ← Sync logic
│   ├── app.js         ← App logic
│   └── sw.js          ← Service Worker
└── api/
    ├── config.php     ← Database config
    ├── sync.php       ← Receive changes
    └── getLands.php   ← Send all records
```

---

## Storage

- **Device Storage:** ~50-100MB (for records)
- **Server Storage:** Unlimited (MySQL)
- **Auto-cleanup:** Sync queue clears after successful sync

---

That's it! Your PWA is ready to use. 🚀

For more details, see README.md or DEPLOYMENT_GUIDE.md
