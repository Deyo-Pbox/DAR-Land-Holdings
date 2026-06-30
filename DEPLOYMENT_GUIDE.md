# DAR Land Holdings PWA - Deployment & Setup Guide

## Overview

Your Land Holdings System is now a **Progressive Web App (PWA)** that works completely offline and syncs automatically when connected to the internet.

### Key Features

✅ **Offline-First** - Works without internet  
✅ **Cross-Device Sync** - Phone & laptop automatically share data  
✅ **Installable** - Works like a native app  
✅ **Automatic Sync** - Changes sync every 5 minutes when online  
✅ **Zero Setup** - Users just install and use  
✅ **Fast** - Local search is instant  

---

## Project Structure

```
sir_aldon_system/
├── index.html              ← Main app (load this)
├── manifest.json           ← PWA configuration
├── database.sql            ← MySQL database schema
│
├── css/
│   └── app.css            ← All styling
│
├── js/
│   ├── db.js              ← IndexedDB manager
│   ├── sync.js            ← Sync manager
│   ├── app.js             ← Main logic
│   └── sw.js              ← Service Worker (offline)
│
└── api/
    ├── config.php         ← Database connection
    ├── sync.php           ← Receive device changes
    └── getLands.php       ← Return all records
```

---

## Setup Instructions

### 1. Database Setup

Create the MySQL database using the `database.sql` file:

```bash
mysql -u root -p land_holdings < database.sql
```

Alternatively, import via phpMyAdmin:
1. Open phpMyAdmin
2. Click "Import"
3. Select `database.sql`
4. Click "Go"

### 2. Configure PHP API

Edit `api/config.php`:

```php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', 'your_password');  // ← Change this
define('DB_NAME', 'land_holdings');
```

### 3. Enable HTTPS (Required for PWA)

PWAs require HTTPS. Options:

#### Local Development (not for production)
```bash
# Using PHP built-in server (not recommended for PWA features)
php -S localhost:8000
```

#### Production (AWS, Heroku, DigitalOcean, etc.)
1. Deploy to a hosting provider that supports HTTPS
2. Ensure your domain has an SSL certificate
3. All PWA features require HTTPS

#### Local Testing with HTTPS
```bash
# Using ngrok for secure tunnel
ngrok http 8000
# Then use the ngrok URL in your browser
```

### 4. Deploy Files

Upload to your web server:

```
public_html/
├── index.html
├── manifest.json
├── css/
├── js/
└── api/
```

### 5. Access the App

Open in browser:
```
https://yourdomain.com/index.html
```

---

## How It Works

### First Time

1. User opens the app
2. Service Worker caches all files
3. App downloads all records from database
4. Records stored locally in IndexedDB
5. "Install app" prompt appears (optional)

### Working Offline

User can:
- ✅ Search records
- ✅ Add new record
- ✅ Edit record
- ✅ Delete record

All changes saved locally. App shows "Offline" status.

### Going Back Online

1. Connection detected
2. App automatically uploads pending changes
3. App downloads latest records from all devices
4. All devices sync automatically
5. Status changes to "Synced"

### Manual Sync

Click "Sync Now" button to sync immediately (even if online).

---

## Data Flow Diagram

### Adding a Record Offline

```
User enters data
    ↓
Save to local IndexedDB
    ↓
Show "Offline mode" status
    ↓
Change queued locally (sync.js)
```

### Going Online

```
Connection detected
    ↓
Upload all pending changes to sync.php
    ↓
sync.php processes each change to MySQL
    ↓
Download latest records from getLands.php
    ↓
Update local IndexedDB
    ↓
All devices see new data
```

---

## API Endpoints

### `GET /api/getLands.php`

Returns all land records:

**Response:**
```json
{
  "success": true,
  "lands": [
    { "id": 1, "lhid": "LH001", "owner": "Juan Dela Cruz", ... },
    ...
  ],
  "count": 100,
  "timestamp": 1686321600000
}
```

### `POST /api/sync.php`

Receives device changes:

**Request:**
```json
{
  "action": "add|update|delete",
  "data": {
    "id": 1,
    "lhid": "LH001",
    "owner": "Owner Name",
    "location": "Location",
    "area": "23.8773",
    "status": "ACCOMPLISHED"
  }
}
```

**Response:**
```json
{
  "success": true,
  "action": "add",
  "result": { "id": 1, ... }
}
```

---

## Configuration

### Change Sync Interval

**File:** `js/sync.js` (line 10)

```javascript
this.syncInterval = 5 * 60 * 1000; // Change 5 to desired minutes
```

### Change Colors

**File:** `css/app.css` (lines 1-10)

```css
:root {
  --primary-color: #4dff85;      /* Change colors */
  --primary-dark: #04120d;
  --accent-color: #00ff78;
  /* ... */
}
```

### Change App Name

**File:** `manifest.json`

```json
{
  "name": "Your App Name",
  "short_name": "App Name",
  ...
}
```

Also update `index.html`:

```html
<title>Your App Name</title>
```

---

## Mobile Installation

### Android

1. Open app in Chrome
2. Tap menu (three dots)
3. "Install app"
4. Confirm
5. App appears on home screen

### iPhone

1. Open app in Safari
2. Tap Share (bottom of screen)
3. Scroll → "Add to Home Screen"
4. Enter name
5. Tap "Add"
6. App appears on home screen

---

## Testing Offline Mode

### In Browser DevTools

1. Open DevTools (F12)
2. Go to Network tab
3. Check "Offline" checkbox
4. App continues to work
5. Changes are queued locally
6. Uncheck offline → changes sync

### From Command Line

```bash
# Stop internet (Windows)
ipconfig /release

# Restart internet
ipconfig /renew
```

---

## Troubleshooting

### App Won't Load

**Solution:** Check browser console (F12 → Console tab)
- If Service Worker error: HTTPS might not be enabled
- If API error: Check `api/config.php` database settings

### Changes Not Syncing

**Solution:**
1. Check internet connection
2. Open DevTools → Network tab → check API calls
3. Look for errors in browser console
4. Check server logs: `error_log` in `api/` folder

### IndexedDB Too Large

**Solution:** Archive old records

```javascript
// Run in browser console
await landDB.deleteLand(1); // Remove old record by ID
```

### Slow on Mobile

**Solution:**
1. Search locally instead of loading all records
2. Add filters to getLands.php
3. Archive old records to separate table

---

## Database Schema

```sql
CREATE TABLE land_holdings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lhid VARCHAR(255),
  owner VARCHAR(255),
  location VARCHAR(255),
  area DECIMAL(10,4),
  status VARCHAR(50),
  created_at DATETIME,
  updated_at DATETIME,
  INDEX (owner),
  INDEX (lhid)
);
```

---

## Browser Support

| Browser | Offline | Install | Sync |
|---------|---------|---------|------|
| Chrome | ✅ | ✅ | ✅ |
| Firefox | ✅ | ❌ | ✅ |
| Safari (iOS 15.1+) | ✅ | ✅ | ⚠️ |
| Edge | ✅ | ✅ | ✅ |

---

## Storage Limits

| Component | Size | Limit | Solution |
|-----------|------|-------|----------|
| Service Worker Cache | ~10-20MB | 50MB | Clean cache |
| IndexedDB | ~30-50MB | 50MB+ | Archive records |
| Sync Queue | <1MB | N/A | Auto-clears after sync |

---

## Security Considerations

1. **Use HTTPS** - Always, even for development
2. **Validate Input** - All PHP endpoints validate data
3. **Database Permissions** - Use least privilege
4. **API Rate Limit** - Consider adding in production
5. **Backup Database** - Regular backups essential

---

## Performance Tips

1. **Search Locally** - Users search their device first (instant)
2. **Limit Records** - Archive records older than 1 year
3. **Optimize Database** - Add indexes on frequently searched fields
4. **Batch Operations** - Upload multiple changes at once
5. **Compress Images** - If storing photos later

---

## Production Deployment Checklist

- [ ] HTTPS enabled
- [ ] Database backups automated
- [ ] Error logging configured
- [ ] Database credentials secure
- [ ] Manifest icons sized correctly
- [ ] Service Worker cache versioned
- [ ] API endpoints rate-limited
- [ ] Database queries indexed
- [ ] Mobile tested on Android & iOS
- [ ] Offline mode tested
- [ ] Sync tested across devices
- [ ] Error messages user-friendly

---

## Common Tasks

### Add a New Field

1. Update MySQL table:
```sql
ALTER TABLE land_holdings ADD COLUMN remarks TEXT;
```

2. Update form in `index.html` (add input)

3. Update `app.js` (add to form handling)

4. Update `api/sync.php` (add to INSERT/UPDATE)

### Export Data

Click "Export" button → downloads as JSON file

### Reset All Data

Clear IndexedDB in DevTools:
1. DevTools → Application
2. IndexedDB → LandHoldingsDB → Delete

### Debug Sync Issues

Open console (F12):
```javascript
// Check pending changes
const pending = await landDB.getPendingSyncItems();
console.log(pending);

// Get sync stats
const stats = await syncManager.getSyncStats();
console.log(stats);

// Manual sync
await syncManager.syncAll();
```

---

## Support & Updates

### Reporting Issues

Include:
1. Browser & version
2. Steps to reproduce
3. Console errors (F12)
4. Network tab screenshot (if API issue)
5. Server error logs

### Getting Help

1. Check browser console for errors
2. Review `api/` folder error logs
3. Test API endpoints manually:
   ```
   curl https://yourdomain.com/api/getLands.php
   ```
4. Check database with phpMyAdmin

---

## Version History

- **v1.0** - Initial PWA implementation
  - Offline-first with IndexedDB
  - Automatic sync
  - Cross-device support
  - Mobile installable

---

## License

This system is proprietary and for DAR use only.

---

## Next Steps

1. ✅ Upload all files to server
2. ✅ Configure `api/config.php`
3. ✅ Create database from `database.sql`
4. ✅ Test in browser
5. ✅ Test on mobile (Android & iOS)
6. ✅ Install app on devices
7. ✅ Test offline mode
8. ✅ Test sync between devices

Your Land Holdings System is ready! 🚀
