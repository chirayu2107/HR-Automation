import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { supabaseAdmin as supabase } from "./supabase";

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

export interface InboxRule {
  id: string;
  user_id: string;
  name: string;
  type: "sender_label" | "keyword_draft";
  condition: string;
  label_name?: string;
  template_id?: string;
  enabled: boolean;
  matches: number;
  last_processed_at?: string;
  created_at: string;
}

export interface SheetTrigger {
  days_before: number;
  template_id: string;
}

export interface SheetConfig {
  id: string;
  user_id: string;
  sheet_id: string;
  sheet_name: string;
  type: "onboarding" | "offboarding";
  email_column: string;
  name_column: string;
  date_column: string;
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
  try {
    const password_hash = data.password ? bcrypt.hashSync(data.password, 10) : undefined;
    
    // Attempt to insert the user, generating a new UUID if none is provided
    const { data: user, error } = await supabase
      .from("users")
      .insert([{
        id: randomUUID(), // Generate a unique ID upfront to be safe
        email: data.email,
        name: data.name,
        password_hash,
        google_id: data.googleId,
      }])
      .select()
      .single();

    if (error) {
      console.error("DB Error in createUser:", error);
      throw error;
    }
    return user as User;
  } catch (err) {
    console.error("Critical error in createUser:", err);
    throw err;
  }
}

export async function getUserById(id: string): Promise<User | null> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("DB Error in getUserById:", error);
    return null;
  }
  return data as User;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error("DB Error in getUserByEmail:", error);
    return null;
  }
  return data as User;
}

export async function getAllUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from("users")
    .select("*");

  if (error) {
    console.error("DB Error in getAllUsers:", error);
    return [];
  }
  return data as User[];
}

export async function updateUserGoogleToken(
  userId: string,
  refreshToken: string
): Promise<void> {
  const { error } = await supabase
    .from("users")
    .update({ google_refresh_token: refreshToken })
    .eq("id", userId);

  if (error) {
    console.error("DB Error in updateUserGoogleToken:", error);
    throw error;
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
  const { data, error } = await supabase
    .from("templates")
    .insert([{
      user_id: userId,
      name,
      subject,
      body,
      variables: variables || [],
    }])
    .select("id")
    .single();

  if (error) {
    console.error("DB Error in createTemplate:", error);
    throw error;
  }
  return data.id;
}

export async function getTemplates(userId: string): Promise<EmailTemplate[]> {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("DB Error in getTemplates:", error);
    return [];
  }
  return data as EmailTemplate[];
}

export async function getTemplate(id: string): Promise<EmailTemplate | null> {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("DB Error in getTemplate:", error);
    return null;
  }
  return data as EmailTemplate;
}

export async function updateTemplate(
  id: string,
  name: string,
  subject: string,
  body: string,
  variables?: string[]
): Promise<void> {
  const { error } = await supabase
    .from("templates")
    .update({
      name,
      subject,
      body,
      variables: variables || [],
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("DB Error in updateTemplate:", error);
    throw error;
  }
}

export async function deleteTemplate(id: string): Promise<void> {
  const { error } = await supabase
    .from("templates")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("DB Error in deleteTemplate:", error);
    throw error;
  }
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
  const { data, error } = await supabase
    .from("scheduled_emails")
    .insert([{
      user_id: userId,
      template_id: templateId,
      recipient_email: recipientEmail,
      recipient_name: recipientName,
      variables: variables || {},
      scheduled_for: scheduledFor.toISOString(),
      status: "pending",
    }])
    .select("id")
    .single();

  if (error) {
    console.error("DB Error in scheduleEmail:", error);
    throw error;
  }
  return data.id;
}

export async function checkEmailScheduled(
  userId: string,
  templateId: string,
  recipientEmail: string,
  date: Date
): Promise<boolean> {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const { data, error } = await supabase
    .from("scheduled_emails")
    .select("id")
    .eq("user_id", userId)
    .eq("template_id", templateId)
    .eq("recipient_email", recipientEmail)
    .gte("scheduled_for", startOfDay.toISOString())
    .lte("scheduled_for", endOfDay.toISOString())
    .maybeSingle();

  if (error) {
    console.error("DB Error in checkEmailScheduled:", error);
    return false;
  }
  return !!data;
}

export async function getScheduledEmails(userId: string): Promise<ScheduledEmail[]> {
  const { data, error } = await supabase
    .from("scheduled_emails")
    .select("*")
    .eq("user_id", userId)
    .order("scheduled_for", { ascending: false })
    .limit(50);

  if (error) {
    console.error("DB Error in getScheduledEmails:", error);
    return [];
  }
  return data as ScheduledEmail[];
}

export async function getPendingScheduledEmails(): Promise<ScheduledEmail[]> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("scheduled_emails")
    .select("*")
    .eq("status", "pending")
    .lte("scheduled_for", now);

  if (error) {
    console.error("DB Error in getPendingScheduledEmails:", error);
    return [];
  }
  return data as ScheduledEmail[];
}

export async function updateScheduledEmailStatus(
  id: string,
  status: "pending" | "sent" | "failed",
  errorMessage?: string
): Promise<void> {
  const updateData: any = { status };
  if (status === "sent") updateData.sent_at = new Date().toISOString();
  if (errorMessage) updateData.error_message = errorMessage;

  const { error } = await supabase
    .from("scheduled_emails")
    .update(updateData)
    .eq("id", id);

  if (error) {
    console.error("DB Error in updateScheduledEmailStatus:", error);
    throw error;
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
  const { data, error } = await supabase
    .from("activity_logs")
    .insert([{
      user_id: userId,
      type,
      title,
      description,
      status,
    }])
    .select("id")
    .single();

  if (error) {
    console.error("DB Error in logActivity:", error);
    throw error;
  }
  return data.id;
}

export async function getActivityLogs(userId: string, limit = 50): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("DB Error in getActivityLogs:", error);
    return [];
  }
  return data as ActivityLog[];
}

// ─── Inbox rule operations ───────────────────────────────────────────────────

export async function createInboxRule(
  userId: string,
  data: Omit<InboxRule, "id" | "user_id" | "matches" | "created_at">
): Promise<InboxRule> {
  try {
    const { data: rule, error } = await supabase
      .from("inbox_rules")
      .insert([{
        user_id: userId,
        ...data,
        matches: 0,
      }])
      .select()
      .single();

    if (error) {
      console.error("DB Error in createInboxRule:", error);
      console.error("Attempted with userId:", userId);
      throw error;
    }
    return rule as InboxRule;
  } catch (err) {
    console.error("Critical error in createInboxRule:", err);
    throw err;
  }
}

export async function getInboxRules(userId: string): Promise<InboxRule[]> {
  const { data, error } = await supabase
    .from("inbox_rules")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("DB Error in getInboxRules:", error);
    return [];
  }
  return data as InboxRule[];
}

export async function updateInboxRule(
  id: string,
  userId: string,
  data: Partial<InboxRule>
): Promise<void> {
  const { error } = await supabase
    .from("inbox_rules")
    .update(data)
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    console.error("DB Error in updateInboxRule:", error);
    throw error;
  }
}

export async function incrementRuleMatches(id: string): Promise<void> {
  try {
    const { data: currentRule, error: fetchError } = await supabase
      .from("inbox_rules")
      .select("matches")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    if (currentRule) {
      const { error: updateError } = await supabase
        .from("inbox_rules")
        .update({ matches: (currentRule.matches || 0) + 1 })
        .eq("id", id);
      if (updateError) throw updateError;
    }
  } catch (err) {
    console.error("DB Error in incrementRuleMatches:", err);
  }
}

export async function deleteInboxRule(id: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from("inbox_rules")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    console.error("DB Error in deleteInboxRule:", error);
    throw error;
  }
}

export async function updateRuleProcessedTimestamp(id: string): Promise<void> {
  const { error } = await supabase
    .from("inbox_rules")
    .update({ last_processed_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("DB Error in updateRuleProcessedTimestamp:", error);
  }
}

// ─── Sheet config operations ─────────────────────────────────────────────────

export async function createSheetConfig(
  userId: string,
  data: Omit<SheetConfig, "id" | "user_id" | "created_at">
): Promise<SheetConfig> {
  const { data: config, error } = await supabase
    .from("sheet_configs")
    .insert([{
      user_id: userId,
      ...data,
    }])
    .select()
    .single();

  if (error) {
    console.error("DB Error in createSheetConfig:", error);
    throw error;
  }
  return config as SheetConfig;
}

export async function getSheetConfigs(userId: string): Promise<SheetConfig[]> {
  const { data, error } = await supabase
    .from("sheet_configs")
    .select("*")
    .eq("user_id", userId);

  if (error) {
    console.error("DB Error in getSheetConfigs:", error);
    return [];
  }
  return data as SheetConfig[];
}

export async function getAllSheetConfigs(): Promise<SheetConfig[]> {
  const { data, error } = await supabase
    .from("sheet_configs")
    .select("*");

  if (error) {
    console.error("DB Error in getAllSheetConfigs:", error);
    return [];
  }
  return data as SheetConfig[];
}

export async function updateSheetConfig(
  id: string,
  userId: string,
  data: Partial<SheetConfig>
): Promise<void> {
  const { error } = await supabase
    .from("sheet_configs")
    .update(data)
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    console.error("DB Error in updateSheetConfig:", error);
    throw error;
  }
}

export async function deleteSheetConfig(id: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from("sheet_configs")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    console.error("DB Error in deleteSheetConfig:", error);
    throw error;
  }
}
