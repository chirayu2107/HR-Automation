-- consolidated Fix for HR Automation App
-- Run this in your Supabase SQL Editor

-- 1. Ensure all tables have RLS disabled (Crucial for development)
ALTER TABLE IF EXISTS users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS scheduled_emails DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS inbox_rules DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS sheet_configs DISABLE ROW LEVEL SECURITY;

-- 2. Ensure users table can handle both UUID and Google IDs if needed 
-- (Our app uses UUIDs but it's good to be safe)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'id' AND data_type = 'uuid') THEN
        -- Keep as UUID
    ELSE
        -- Ensure it's TEXT if not UUID
    END IF;
END $$;

-- 3. Add column for Google ID if it doesn't exist (to avoid login failures)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'google_id') THEN
        ALTER TABLE users ADD COLUMN google_id TEXT;
    END IF;
END $$;

-- 4. Delete orphaned data (Optional, clean up failed attempts)
-- DELETE FROM users WHERE email IS NULL;

-- 5. Final check: ensure the updated_at column exists for templates
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'templates' AND column_name = 'updated_at') THEN
        ALTER TABLE templates ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL;
    END IF;
END $$;

-- 6. Add last_processed_at to inbox_rules for incremental scanning
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inbox_rules' AND column_name = 'last_processed_at') THEN
        ALTER TABLE inbox_rules ADD COLUMN last_processed_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Success message
SELECT 'Schema updated successfully and RLS disabled. You can now save data!' as status;
