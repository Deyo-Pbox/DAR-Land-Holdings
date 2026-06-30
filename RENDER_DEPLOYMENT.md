# Complete Deployment Guide to Render.com (Free)

Deploy your Land Holdings PWA to the cloud in 15 minutes. Works on phone and laptop with cross-device sync.

---

## Step 1: Prepare Your Code for Deployment

### 1.1 Create a `.gitignore` file

Create file: `Sir Aldon's System/.gitignore`

```
node_modules/
.env
.DS_Store
*.log
```

### 1.2 Update `api/config.php` for deployment

The config will use environment variables (safer for cloud).

Edit `api/config.php`:

```php
<?php
/**
 * Database Configuration
 * Uses environment variables for cloud deployment
 */

// Get from environment variables, fallback to defaults for local dev
$db_host = getenv('DB_HOST') ?: 'localhost';
$db_user = getenv('DB_USER') ?: 'root';
$db_pass = getenv('DB_PASS') ?: '';
$db_name = getenv('DB_NAME') ?: 'land_holdings';

define('DB_HOST', $db_host);
define('DB_USER', $db_user);
define('DB_PASS', $db_pass);
define('DB_NAME', $db_name);

// Create connection
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS);

// ... rest of config.php stays the same
?>
```

### 1.3 Create a `render.yaml` file

Create file: `Sir Aldon's System/render.yaml`

```yaml
services:
  - type: web
    name: land-holdings-pwa
    runtime: php
    buildCommand: "composer install 2>/dev/null || true"
    startCommand: "php -S 0.0.0.0:8080"
    envVars:
      - key: DB_HOST
        value: mysql.render.com
      - key: DB_USER
        value: ${{ secrets.DB_USER }}
      - key: DB_PASS
        value: ${{ secrets.DB_PASS }}
      - key: DB_NAME
        value: ${{ secrets.DB_NAME }}

databases:
  - name: land-holdings-db
    databaseName: land_holdings
    user: ${{ secrets.DB_USER }}
```

---

## Step 2: Push Code to GitHub

### 2.1 Create GitHub Account (if you don't have one)
- Go to [github.com](https://github.com)
- Sign up (free)

### 2.2 Create a New Repository

1. Click **+** (top right) → **New repository**
2. Name: `land-holdings-pwa`
3. Description: "DAR Land Holdings PWA - Offline first, cross-device sync"
4. Select **Public** or **Private** (either works)
5. Click **Create repository**

### 2.3 Upload Your Code to GitHub

**Option A: Using Git (Command line)**

```bash
cd "C:\laragon\www\Sir Aldon's System"

git init
git add .
git commit -m "Initial commit - PWA with offline sync"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/land-holdings-pwa.git
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

**Option B: Using GitHub Desktop (GUI)**

1. Download [GitHub Desktop](https://desktop.github.com)
2. Sign in with your GitHub account
3. Click **File** → **Clone repository** → search for your repo
4. Or click **File** → **Add local repository** → select your folder

---

## Step 3: Set Up MySQL Database on Render

### 3.1 Create Render Account

1. Go to [render.com](https://render.com)
2. Click **Sign up** (free)
3. Sign in with GitHub (easiest) or email

### 3.2 Create MySQL Database

1. From dashboard, click **New +** → **MySQL**
2. Database name: `land-holdings-db`
3. Region: Choose closest to you
4. Click **Create Database**
5. **Wait 2-3 minutes** for it to initialize

### 3.3 Get Database Credentials

After creation, you'll see:
- **External Database URL** (copy this)
- **Host**: `xxx.render.com`
- **Database**: `land_holdings`
- **User**: (shown in URL)
- **Password**: (shown in URL)

**Example URL:**
```
mysql://user_123:password_xyz@mysql.render.com/land_holdings
```

**Save these somewhere safe - you'll need them.**

---

## Step 4: Deploy PHP App to Render

### 4.1 Create Web Service

1. From Render dashboard, click **New +** → **Web Service**
2. Select **Deploy existing repository** → find `land-holdings-pwa`
3. Fill in details:
   - **Name**: `land-holdings-pwa`
   - **Runtime**: `PHP`
   - **Build command**: (leave empty)
   - **Start command**: `php -S 0.0.0.0:8080`

### 4.2 Add Environment Variables

Before deploying, click **Environment** and add:

```
DB_HOST = xxx.render.com
DB_USER = your_username
DB_PASS = your_password
DB_NAME = land_holdings
```

### 4.3 Deploy

Click **Deploy**

**Wait 3-5 minutes** for deployment to finish.

You'll see a green checkmark when done.

---

## Step 5: Import Database Schema

### 5.1 Connect to Your Cloud Database

Use [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) or [DBeaver](https://dbeaver.io/download/) (free):

1. Download and install
2. Create new connection:
   - Host: `xxx.render.com`
   - User: your username
   - Password: your password
   - Port: 3306

### 5.2 Import Database Schema

1. Open `database.sql` from your project
2. In Workbench/DBeaver, go to **File** → **Open SQL Script** → select `database.sql`
3. Click **Execute** (or Ctrl+Enter)
4. Wait for it to complete

**Your data is now in the cloud!**

---

## Step 6: Get Your Live URL

1. Go back to Render dashboard
2. Click your web service `land-holdings-pwa`
3. Copy the **URL** at the top (looks like `https://land-holdings-pwa.onrender.com`)
4. This is your app URL!

---

## Step 7: Test on Laptop Browser

1. Open the URL in your browser
2. You should see your Land Holdings app
3. Search and view records - should work!
4. Try adding a new record
5. Check it appears in the table

---

## Step 8: Install on Phone

### For Android:

1. Open the URL in **Chrome** on your phone
2. You'll see **Install app** option (or the menu icon)
3. Tap it
4. The app installs to your home screen
5. Tap to open - it works like a normal app!
6. Try using it offline (airplane mode)

### For iPhone:

1. Open the URL in **Safari** on your iPhone
2. Tap the **Share** button (bottom)
3. Select **Add to Home Screen**
4. Name it "Land Holdings"
5. It installs to your home screen
6. Works offline too!

---

## Step 9: Test Cross-Device Sync

### Test Scenario:

**On Phone:**
1. Open the app
2. Add a record: "TEST OWNER" at "TEST LOCATION"
3. Internet turns on (or airplane mode off)
4. Wait 10 seconds - it syncs automatically

**On Laptop:**
1. Refresh the page or open the app
2. You'll see the record you added on phone!
3. Edit it on laptop
4. Phone automatically receives the update

---

## Troubleshooting

### "Connection Refused" or "Cannot connect to database"

**Cause:** Environment variables not set or database not ready

**Fix:**
1. Go to Render dashboard
2. Click your web service
3. Go to **Environment**
4. Verify DB_HOST, DB_USER, DB_PASS are correct
5. Redeploy (click **Manual Deploy**)

### "App loads but no records show"

**Cause:** Database schema not imported

**Fix:**
1. Open your database connection in DBeaver/Workbench
2. Run the SQL from `database.sql` again
3. Verify table exists: `SHOW TABLES;`

### "Phone can't reach the URL"

**Cause:** Phone not on same internet as laptop, or using localhost

**Fix:**
- Use the Render URL (https://your-app.onrender.com)
- Phone and laptop don't need same WiFi
- URL works from anywhere with internet

### "Changes not syncing"

**Cause:** Sync interval or offline mode

**Fix:**
1. Click "Sync Now" button
2. Check browser console (F12) for errors
3. Verify internet connection

---

## How It All Works Now

```
Phone PWA                    Render Cloud                Laptop PWA
┌─────────────┐             ┌──────────────┐            ┌─────────────┐
│ IndexedDB   │─────────→   │ PHP API      │  ←─────────│ IndexedDB   │
│ (local)     │  sync      │ MySQL DB     │  download  │ (local)     │
└─────────────┘  changes   └──────────────┘  latest    └─────────────┘
     ↓                            ↓                           ↓
  Works offline            Cloud backup         Works offline
  User can search,         All data synced      User can search,
  edit, add, delete        between devices      edit, add, delete
```

---

## Next Steps

- **Add more fields**: Edit `index.html` form and `js/app.js` to show title, lot_no, etc.
- **Customize colors**: Edit `css/app.css`
- **Add notifications**: Show "Synced!" messages
- **Password protect**: Add login page (optional for single user)

---

## Quick Reference

| What | Where |
|------|-------|
| App URL | https://land-holdings-pwa.onrender.com |
| Database Admin | MySQL Workbench / DBeaver |
| Code Updates | Push to GitHub → auto-redeploys |
| Offline Works | Yes - IndexedDB stores all data |
| Phone & Laptop | Yes - same cloud database |
| Cost | Free (first 750 hours/month) |

---

**Done!** Your Land Holdings system is now live, installable on phone and laptop, and works offline with automatic sync.
