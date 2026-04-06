# HR Automation Dashboard - Setup Guide

## What Was Fixed

The initial build had a dependency issue where `next-auth@^5.0.0` doesn't exist. The latest stable version is `4.24.13`. Additionally, `better-sqlite3` was replaced with a JSON-based file storage system to avoid native binding issues.

### Key Changes:
- **NextAuth**: Updated from v5 (non-existent) to v4.24.13 (stable)
- **Database**: Switched from SQLite to JSON file-based storage
- **All async/await calls**: Made consistent throughout the codebase

## Environment Variables

Create a `.env.local` file with:

```env
# NextAuth
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Cron Jobs (optional)
CRON_SECRET=dev-secret
```

### Getting Google OAuth Credentials:
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable Gmail API and Google Sheets API
4. Create OAuth 2.0 credentials (OAuth client)
5. Set authorized redirect URI to `http://localhost:3000/api/auth/callback/google`
6. Copy the Client ID and Client Secret

## Installation & Running

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Open browser
# http://localhost:3000
```

## Data Storage

All data is stored in `.data/` directory as JSON files:
- `users.json` - User accounts and credentials
- `templates.json` - Email templates
- `scheduled_emails.json` - Scheduled emails
- `activity_logs.json` - Activity logs

The `.data/` directory is created automatically on first run.

## Features Ready to Use

✅ User registration and login (Email/Password and Google OAuth)
✅ Email template creation and management
✅ Email scheduling system
✅ Activity logging
✅ Dashboard with stats and charts
✅ Inbox automation rules
✅ Sheets data viewer
✅ Settings management

## Notes

- The cron job endpoint (`/api/cron/send-scheduled-emails`) is placeholder and requires external scheduling (Vercel Cron, EasyCron, etc.)
- In production, integrate with Gmail API for actual email sending
- Consider upgrading to a real database (PostgreSQL, MongoDB) for production use
