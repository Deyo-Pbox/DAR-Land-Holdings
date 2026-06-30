# Complete Deployment Guide to Vercel (Free)

Deploy your Land Holdings PWA to Vercel in 10 minutes. Works on phone and laptop with cross-device sync.

---

## What is Vercel?

**Vercel** is a cloud platform optimized for deploying web applications. It's free for hobby projects and offers:
- ✅ Free tier with generous limits
- ✅ Automatic deployments from GitHub
- ✅ PHP support via serverless functions
- ✅ Global CDN for fast loading
- ✅ Custom domains included

---

## Step 1: Prepare Your Code

### 1.1 Create a `.gitignore` file

Create file: `Sir Aldon's System/.gitignore`

```
node_modules/
.env.local
.DS_Store
*.log
database.sql
```

### 1.2 Ensure `api/config.php` uses environment variables

✅ Already configured! Your `api/config.php` supports both local and cloud deployment.

---

## Step 2: Push to GitHub

### 2.1 Create a GitHub repository

1. Go to [github.com/new](https://github.com/new)
2. Create a new repository called `land-holdings-pwa`
3. Don't initialize with README (you have one)

### 2.2 Push your code

```bash
cd "Sir Aldon's System"
git init
git add .
git commit -m "Initial commit: Land Holdings PWA"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/land-holdings-pwa.git
git push -u origin main
```

---

## Step 3: Deploy to Vercel

### 3.1 Connect Vercel to GitHub

1. Go to [vercel.com](https://vercel.com)
2. Click **"Sign Up"** and choose **GitHub**
3. Authorize Vercel to access your GitHub account

### 3.2 Import Your Project

1. Click **"New Project"**
2. Find and select `land-holdings-pwa`
3. Click **"Import"**

### 3.3 Configure Environment Variables

In the Vercel dashboard:

1. Go to **Settings** > **Environment Variables**
2. Add these variables (you'll get these from your database provider):

```
DB_HOST     = your-database-host.com
DB_USER     = your-database-user
DB_PASS     = your-database-password
DB_NAME     = land_holdings
```

> **Where to get these?** See "Setup Database" section below.

### 3.4 Deploy

1. Click **"Deploy"**
2. Wait 1-2 minutes
3. Get your live URL: `https://your-project.vercel.app`

---

## Step 4: Setup Database

You have two options:

### Option A: Use Render PostgreSQL (Free)

1. Go to [render.com](https://render.com)
2. Click **"New"** > **"PostgreSQL"**
3. Choose **Free** tier
4. Get your connection details
5. Add to Vercel environment variables

### Option B: Use Railway MySQL (Free)

1. Go to [railway.app](https://railway.app)
2. Create a new project
3. Add MySQL
4. Get connection details
5. Add to Vercel environment variables

### Option C: Use Planetscale MySQL (Free)

1. Go to [planetscale.com](https://planetscale.com)
2. Create a free MySQL database
3. Get connection string
4. Parse credentials and add to Vercel

---

## Step 5: Import Database Schema

### 5.1 From Your Database Provider's Console

1. Open your database management console
2. Create new database: `land_holdings`
3. Import the schema from `database.sql`:
   - Copy contents of `database.sql`
   - Paste into your database console
   - Execute

Or your database provider may have an import tool.

---

## Testing Your Deployment

### 1. Test the API

Open in your browser:
```
https://your-project.vercel.app/api/getLands.php
```

Should return JSON (even if empty at first):
```json
{"success": true, "lands": []}
```

### 2. Test the Web App

Open in your browser:
```
https://your-project.vercel.app
```

Should load the Land Holdings app with all features working.

### 3. Test Offline Mode

1. Open the app
2. Press F12 (DevTools) > **Application** tab
3. Check **Offline** checkbox
4. Try adding a record
5. Should work without internet
6. Go back online and sync

---

## Common Issues

### API returns 404

- Check `vercel.json` is in project root
- Ensure PHP files are in `/api/` folder
- Verify environment variables are set

### Database connection fails

- Check database host, user, password in Vercel environment variables
- Ensure your database allows remote connections
- Test connection using a database client

### Static files not loading

- Check file paths in HTML are relative (e.g., `/css/app.css`)
- Ensure all CSS/JS files are committed to Git

---

## Update Your App

Every time you push to GitHub:

```bash
git add .
git commit -m "Your changes"
git push
```

Vercel automatically deploys!

---

## Next Steps

### Monitor Your App

In Vercel Dashboard:
- **Deployments** tab shows build history
- **Monitoring** tab shows performance
- **Logs** tab shows errors

### Enable Custom Domain

1. Go to project **Settings** > **Domains**
2. Add your domain
3. Follow DNS instructions

### Upgrade if Needed

As your app grows:
- Free tier covers most hobby projects
- Pro tier: $20/month (no limits)
- Enterprise: custom pricing

---

## Support

- Vercel Docs: https://vercel.com/docs
- PHP on Vercel: https://vercel.com/docs/functions/serverless-functions/runtimes/php
- GitHub Issues: Create an issue in your repository

---

**That's it! Your app is now live on Vercel.** 🎉
