# Test Credentials

## How to Create Test Accounts

Since the app uses a credentials provider, you can create test accounts directly through the registration page.

### Quick Start - Register a Test Account

1. Go to http://localhost:3000/login
2. Click "Don't have an account? Sign up"
3. Fill in the registration form:
   - **Email**: `test@example.com`
   - **Name**: `Test User`
   - **Password**: `TestPassword123!`
4. Click "Sign Up"
5. You'll be redirected to the login page
6. Log in with your new credentials

## Pre-Generated Test Accounts

If you want pre-populated test data, you can manually add users to the `.data/users.json` file:

### Option 1: Manual Database Entry

Create/edit `.data/users.json` and add:

```json
{
  "users": [
    {
      "id": "test-user-1",
      "email": "demo@example.com",
      "name": "Demo User",
      "password_hash": "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86xVXD.syy2",
      "googleId": null,
      "createdAt": "2026-04-06T00:00:00Z"
    },
    {
      "id": "test-user-2",
      "email": "hr@example.com",
      "name": "HR Manager",
      "password_hash": "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86xVXD.syy2",
      "googleId": null,
      "createdAt": "2026-04-06T00:00:00Z"
    }
  ]
}
```

Both pre-generated test accounts use password: `password123`

### Option 2: Use Registration Page (Recommended)

The registration page is fully functional:

1. Navigate to http://localhost:3000/login
2. Click the sign-up link
3. Register with any credentials you want
4. Log in immediately

## Demo Account Credentials (Pre-Generated)

If you manually create the `.data/users.json` with the above content:

- **Email**: `demo@example.com`
- **Password**: `password123`
- **Name**: `Demo User`

OR

- **Email**: `hr@example.com`
- **Password**: `password123`
- **Name**: `HR Manager`

## Troubleshooting

### Can't log in?
- Make sure you're entering the correct email and password
- Check that the `.data/users.json` file exists in the project root
- Ensure the database is being created properly (check the application logs)

### Password hash in the JSON?
The password hash `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86xVXD.syy2` is a bcrypt hash of `password123`. You can generate your own using bcrypt.

### Want to create more test accounts?
Use the registration page - it's the easiest way!

## Application Features to Test

Once logged in, you can test:

- **Dashboard** - View activity overview and stats
- **Inbox Automation** - Create and manage email rules
- **Templates** - Create email templates with variables
- **Sheets Data** - View connected spreadsheet data
- **Activity Log** - See all system activity
- **Settings** - Manage account and preferences
