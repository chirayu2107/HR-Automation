import { promises as fs } from "fs";
import path from "path";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

// Load environment variables
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const dataDir = path.join(process.cwd(), ".data");

async function readJSON(filename: string) {
  try {
    const filePath = path.join(dataDir, filename);
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.log(`No ${filename} found, skipping.`);
    return [];
  }
}

async function migrate() {
  console.log("🚀 Starting migration to Supabase...");

  // 1. Migrate Users
  const users = await readJSON("users.json");
  if (users.length > 0) {
    console.log(`Migrating ${users.length} users...`);
    const { error } = await supabase.from("users").upsert(users);
    if (error) console.error("Error migrating users:", error);
  }

  // 2. Migrate Templates
  const templates = await readJSON("templates.json");
  if (templates.length > 0) {
    console.log(`Migrating ${templates.length} templates...`);
    const { error } = await supabase.from("templates").upsert(templates);
    if (error) console.error("Error migrating templates:", error);
  }

  // 3. Migrate Scheduled Emails
  const emails = await readJSON("scheduled_emails.json");
  if (emails.length > 0) {
    console.log(`Migrating ${emails.length} scheduled emails...`);
    const { error } = await supabase.from("scheduled_emails").upsert(emails);
    if (error) console.error("Error migrating scheduled emails:", error);
  }

  // 4. Migrate Inbox Rules
  const rules = await readJSON("inbox_rules.json");
  if (rules.length > 0) {
    console.log(`Migrating ${rules.length} inbox rules...`);
    const { error } = await supabase.from("inbox_rules").upsert(rules);
    if (error) console.error("Error migrating inbox rules:", error);
  }

  // 5. Migrate Activity Logs
  const logs = await readJSON("activity_logs.json");
  if (logs.length > 0) {
    console.log(`Migrating ${logs.length} activity logs...`);
    const { error } = await supabase.from("activity_logs").upsert(logs);
    if (error) console.error("Error migrating activity logs:", error);
  }

  // 6. Migrate Sheet Configs
  const configs = await readJSON("sheet_configs.json");
  if (configs.length > 0) {
    console.log(`Migrating ${configs.length} sheet configs...`);
    // Convert nested triggers to JSON for Supabase
    const formattedConfigs = configs.map((c: any) => ({
      ...c,
      triggers: c.triggers || [],
    }));
    const { error } = await supabase.from("sheet_configs").upsert(formattedConfigs);
    if (error) console.error("Error migrating sheet configs:", error);
  }

  console.log("✅ Migration completed!");
}

migrate().catch(console.error);
