import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";

const dataDir = path.join(process.cwd(), ".data");
const usersFile = path.join(dataDir, "users.json");
const templatesFile = path.join(dataDir, "templates.json");
const emailsFile = path.join(dataDir, "scheduled_emails.json");
const logsFile = path.join(dataDir, "activity_logs.json");
const inboxRulesFile = path.join(dataDir, "inbox_rules.json");
const sheetConfigsFile = path.join(dataDir, "sheet_configs.json");

async function ensureDataDir() {
  try {
    await fs.mkdir(dataDir, { recursive: true });
  } catch {}
}

async function readJSON(filePath: string, defaultValue: any = []) {
  try {
    await ensureDataDir();
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
  } catch {
    return defaultValue;
  }
}

async function writeJSON(filePath: string, data: any) {
  try {
    await ensureDataDir();
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Failed to write to ${filePath}:`, error);
  }
}

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash?: string;
  google_id?: string;
  google_refresh_token?: string;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  user_id: string;
  name: string;
  subject: string;
  body: string;
  variables?: string[];
  created_at: string;
  updated_at: string;
}

export interface ScheduledEmail {
  id: string;
  user_id: string;
  template_id: string;
  recipient_email: string;
  recipient_name?: string;
  variables?: Record<string, string>;
  scheduled_for: string;
  status: "pending" | "sent" | "failed";
  sent_at?: string;
  error_message?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  type: string;
  title: string;
  description?: string;
  status?: string;
  created_at: string;
}

/** Inbox rule: either filter by sender → apply Gmail label,
 *  or detect keyword in subject/body → create a draft reply */
export interface InboxRule {
  id: string;
  user_id: string;
  name: string;
  /** "sender_label" moves emails from a sender into a Gmail label.
   *  "keyword_draft" creates a draft reply when subject/body matches a keyword. */
  type: "sender_label" | "keyword_draft";
  /** Sender email (for sender_label) or keyword (for keyword_draft) */
  condition: string;
  /** Gmail label name to apply (for sender_label) */
  label_name?: string;
  /** Template ID to use as draft body (for keyword_draft) */
  template_id?: string;
  enabled: boolean;
  matches: number;
  created_at: string;
}

export interface SheetTrigger {
  days_before: number;
  template_id: string;
}

/** Config for a Google Sheet that drives onboarding/offboarding emails */
export interface SheetConfig {
  id: string;
  user_id: string;
  sheet_id: string;
  sheet_name: string;
  type: "onboarding" | "offboarding";
  /** Column header name for the employee email */
  email_column: string;
  /** Column header name for the employee name */
  name_column: string;
  /** Column header name for the relevant date (joining / offboarding) */
  date_column: string;
  /** List of day-before triggers, each with a template to send */
  triggers: SheetTrigger[];
  enabled: boolean;
  created_at: string;
}

// ─── User operations ────────────────────────────────────────────────────────

export async function createUser(data: {
  email: string;
  name: string;
  password?: string;
  googleId?: string;
}): Promise<User> {
  const users = await readJSON(usersFile, []);
  const id = randomUUID();
  const now = new Date().toISOString();

  const user: User = { id, email: data.email, name: data.name, created_at: now };
  if (data.password) user.password_hash = bcrypt.hashSync(data.password, 10);
  if (data.googleId) user.google_id = data.googleId;

  users.push(user);
  await writeJSON(usersFile, users);
  return user;
}

export async function getUserById(id: string): Promise<User | null> {
  const users = await readJSON(usersFile, []);
  return users.find((u: User) => u.id === id) || null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const users = await readJSON(usersFile, []);
  return users.find((u: User) => u.email === email) || null;
}

export async function getAllUsers(): Promise<User[]> {
  return readJSON(usersFile, []);
}

export async function updateUserGoogleToken(
  userId: string,
  refreshToken: string
): Promise<void> {
  const users = await readJSON(usersFile, []);
  const idx = users.findIndex((u: User) => u.id === userId);
  if (idx !== -1) {
    users[idx].google_refresh_token = refreshToken;
    await writeJSON(usersFile, users);
  }
}

// ─── Email template operations ───────────────────────────────────────────────

export async function createTemplate(
  userId: string,
  name: string,
  subject: string,
  body: string,
  variables?: string[]
): Promise<string> {
  const templates = await readJSON(templatesFile, []);
  const id = randomUUID();
  const now = new Date().toISOString();

  templates.push({ id, user_id: userId, name, subject, body, variables: variables || [], created_at: now, updated_at: now });
  await writeJSON(templatesFile, templates);
  return id;
}

export async function getTemplates(userId: string): Promise<EmailTemplate[]> {
  const templates = await readJSON(templatesFile, []);
  return templates
    .filter((t: EmailTemplate) => t.user_id === userId)
    .sort((a: EmailTemplate, b: EmailTemplate) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
}

export async function getTemplate(id: string): Promise<EmailTemplate | null> {
  const templates = await readJSON(templatesFile, []);
  return templates.find((t: EmailTemplate) => t.id === id) || null;
}

export async function updateTemplate(
  id: string,
  name: string,
  subject: string,
  body: string,
  variables?: string[]
): Promise<void> {
  const templates = await readJSON(templatesFile, []);
  const index = templates.findIndex((t: EmailTemplate) => t.id === id);
  if (index !== -1) {
    templates[index] = { ...templates[index], name, subject, body, variables: variables || [], updated_at: new Date().toISOString() };
    await writeJSON(templatesFile, templates);
  }
}

export async function deleteTemplate(id: string): Promise<void> {
  const templates = await readJSON(templatesFile, []);
  await writeJSON(templatesFile, templates.filter((t: EmailTemplate) => t.id !== id));
}

// ─── Scheduled email operations ──────────────────────────────────────────────

export async function scheduleEmail(
  userId: string,
  templateId: string,
  recipientEmail: string,
  scheduledFor: Date,
  recipientName?: string,
  variables?: Record<string, string>
): Promise<string> {
  const emails = await readJSON(emailsFile, []);
  const id = randomUUID();
  const now = new Date().toISOString();

  emails.push({
    id, user_id: userId, template_id: templateId,
    recipient_email: recipientEmail, recipient_name: recipientName,
    variables: variables || {},
    scheduled_for: scheduledFor.toISOString(),
    status: "pending", created_at: now,
  });

  await writeJSON(emailsFile, emails);
  return id;
}

export async function getScheduledEmails(userId: string): Promise<ScheduledEmail[]> {
  const emails = await readJSON(emailsFile, []);
  return emails
    .filter((e: ScheduledEmail) => e.user_id === userId)
    .sort((a: ScheduledEmail, b: ScheduledEmail) =>
      new Date(b.scheduled_for).getTime() - new Date(a.scheduled_for).getTime()
    )
    .slice(0, 50);
}

export async function getPendingScheduledEmails(): Promise<ScheduledEmail[]> {
  const emails = await readJSON(emailsFile, []);
  const now = new Date();
  return emails.filter(
    (e: ScheduledEmail) => e.status === "pending" && new Date(e.scheduled_for) <= now
  );
}

export async function updateScheduledEmailStatus(
  id: string,
  status: "pending" | "sent" | "failed",
  errorMessage?: string
): Promise<void> {
  const emails = await readJSON(emailsFile, []);
  const index = emails.findIndex((e: ScheduledEmail) => e.id === id);
  if (index !== -1) {
    emails[index] = {
      ...emails[index],
      status,
      sent_at: status === "sent" ? new Date().toISOString() : emails[index].sent_at,
      error_message: errorMessage || null,
    };
    await writeJSON(emailsFile, emails);
  }
}

// ─── Activity log operations ─────────────────────────────────────────────────

export async function logActivity(
  userId: string,
  type: string,
  title: string,
  description?: string,
  status?: string
): Promise<string> {
  const logs = await readJSON(logsFile, []);
  const id = randomUUID();
  logs.push({ id, user_id: userId, type, title, description: description || null, status: status || null, created_at: new Date().toISOString() });
  await writeJSON(logsFile, logs);
  return id;
}

export async function getActivityLogs(userId: string, limit = 50): Promise<ActivityLog[]> {
  const logs = await readJSON(logsFile, []);
  return logs
    .filter((l: ActivityLog) => l.user_id === userId)
    .sort((a: ActivityLog, b: ActivityLog) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, limit);
}

// ─── Inbox rule operations ───────────────────────────────────────────────────

export async function createInboxRule(
  userId: string,
  data: Omit<InboxRule, "id" | "user_id" | "matches" | "created_at">
): Promise<InboxRule> {
  const rules = await readJSON(inboxRulesFile, []);
  const rule: InboxRule = {
    id: randomUUID(),
    user_id: userId,
    matches: 0,
    created_at: new Date().toISOString(),
    ...data,
  };
  rules.push(rule);
  await writeJSON(inboxRulesFile, rules);
  return rule;
}

export async function getInboxRules(userId: string): Promise<InboxRule[]> {
  const rules = await readJSON(inboxRulesFile, []);
  return rules
    .filter((r: InboxRule) => r.user_id === userId)
    .sort((a: InboxRule, b: InboxRule) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
}

export async function updateInboxRule(
  id: string,
  userId: string,
  data: Partial<InboxRule>
): Promise<void> {
  const rules = await readJSON(inboxRulesFile, []);
  const idx = rules.findIndex((r: InboxRule) => r.id === id && r.user_id === userId);
  if (idx !== -1) {
    rules[idx] = { ...rules[idx], ...data };
    await writeJSON(inboxRulesFile, rules);
  }
}

export async function incrementRuleMatches(id: string): Promise<void> {
  const rules = await readJSON(inboxRulesFile, []);
  const idx = rules.findIndex((r: InboxRule) => r.id === id);
  if (idx !== -1) {
    rules[idx].matches = (rules[idx].matches || 0) + 1;
    await writeJSON(inboxRulesFile, rules);
  }
}

export async function deleteInboxRule(id: string, userId: string): Promise<void> {
  const rules = await readJSON(inboxRulesFile, []);
  await writeJSON(inboxRulesFile, rules.filter((r: InboxRule) => !(r.id === id && r.user_id === userId)));
}

// ─── Sheet config operations ─────────────────────────────────────────────────

export async function createSheetConfig(
  userId: string,
  data: Omit<SheetConfig, "id" | "user_id" | "created_at">
): Promise<SheetConfig> {
  const configs = await readJSON(sheetConfigsFile, []);
  const config: SheetConfig = {
    id: randomUUID(),
    user_id: userId,
    created_at: new Date().toISOString(),
    ...data,
  };
  configs.push(config);
  await writeJSON(sheetConfigsFile, configs);
  return config;
}

export async function getSheetConfigs(userId: string): Promise<SheetConfig[]> {
  const configs = await readJSON(sheetConfigsFile, []);
  return configs.filter((c: SheetConfig) => c.user_id === userId);
}

export async function getAllSheetConfigs(): Promise<SheetConfig[]> {
  return readJSON(sheetConfigsFile, []);
}

export async function updateSheetConfig(
  id: string,
  userId: string,
  data: Partial<SheetConfig>
): Promise<void> {
  const configs = await readJSON(sheetConfigsFile, []);
  const idx = configs.findIndex((c: SheetConfig) => c.id === id && c.user_id === userId);
  if (idx !== -1) {
    configs[idx] = { ...configs[idx], ...data };
    await writeJSON(sheetConfigsFile, configs);
  }
}

export async function deleteSheetConfig(id: string, userId: string): Promise<void> {
  const configs = await readJSON(sheetConfigsFile, []);
  await writeJSON(sheetConfigsFile, configs.filter((c: SheetConfig) => !(c.id === id && c.user_id === userId)));
}
