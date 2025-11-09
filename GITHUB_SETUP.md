# GitHub Repository Setup Guide

## Step 1: Create a New Repository on GitHub

1. Go to [GitHub](https://github.com) and sign in to your account
2. Click the "+" icon in the top right corner and select "New repository"
3. Fill in the repository details:
   - **Repository name**: `AniTrackerr` (or your preferred name)
   - **Description**: "An Electron-based desktop application for tracking and managing anime and manga watchlists"
   - **Visibility**: Choose Public or Private
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
4. Click "Create repository"

## Step 2: Connect Your Local Repository to GitHub

After creating the repository on GitHub, you'll see instructions. Use these commands:

```bash
# Remove the old upstream reference (if any)
git branch --unset-upstream

# Add the new remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/AniTrackerr.git

# Or if you prefer SSH:
# git remote add origin git@github.com:YOUR_USERNAME/AniTrackerr.git

# Stage all files
git add .

# Commit your changes
git commit -m "Initial commit: AniTrackerr - Anime and Manga tracker app"

# Push to GitHub (use -u to set upstream)
git push -u origin main
```

## Step 3: Verify Your Repository

1. Go to your repository on GitHub
2. Verify that all files are uploaded correctly
3. Check that the README.md displays properly

## Step 4: Update Repository URL in package.json

After pushing to GitHub, update the repository URL in `package.json`:

1. Replace `yourusername` with your actual GitHub username
2. The URL should match your repository URL

## Optional: Add Topics/Tags on GitHub

On your GitHub repository page:
1. Click on the gear icon next to "About"
2. Add topics like: `anime`, `manga`, `electron`, `desktop-app`, `tracker`, `watchlist`

## Troubleshooting

### If you get "remote origin already exists" error:
```bash
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/AniTrackerr.git
```

### If you need to force push (use with caution):
```bash
git push -u origin main --force
```

### If your branch is named "master" instead of "main":
```bash
git branch -M main
git push -u origin main
```

