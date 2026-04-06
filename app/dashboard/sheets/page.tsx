"use client";

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, Plus, Trash2, Loader2, CalendarDays, UserMinus } from "lucide-react";
import { toast } from "sonner";

interface SheetTrigger {
  days_before: number;
  template_id: string;
}

interface SheetConfig {
  id: string;
  sheet_id: string;
  sheet_name: string;
  type: "onboarding" | "offboarding";
  email_column: string;
  name_column: string;
  date_column: string;
  triggers: SheetTrigger[];
  enabled: boolean;
}

interface Template {
  id: string;
  name: string;
}

// Default triggers for onboarding and offboarding
const ONBOARDING_TRIGGERS: SheetTrigger[] = [
  { days_before: 2, template_id: "" },
  { days_before: 1, template_id: "" },
];

const OFFBOARDING_TRIGGERS: SheetTrigger[] = [
  { days_before: 10, template_id: "" },
  { days_before: 6, template_id: "" },
  { days_before: 4, template_id: "" },
];

const DEFAULT_FORM = {
  sheet_id: "",
  sheet_name: "Sheet1",
  type: "onboarding" as "onboarding" | "offboarding",
  email_column: "Email",
  name_column: "Name",
  date_column: "Date of Joining",
  triggers: ONBOARDING_TRIGGERS,
  enabled: true,
};

function extractSheetId(input: string): string {
  // Accept full URL or raw ID
  const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : input.trim();
}

export default function SheetsPage() {
  const [configs, setConfigs] = useState<SheetConfig[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_FORM);

  const fetchConfigs = useCallback(async () => {
    const res = await fetch("/api/sheets/config");
    if (res.ok) setConfigs(await res.json());
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/sheets/config").then((r) => r.json()),
      fetch("/api/templates").then((r) => r.json()),
    ]).then(([cfgs, tpls]) => {
      setConfigs(Array.isArray(cfgs) ? cfgs : []);
      setTemplates(Array.isArray(tpls) ? tpls : []);
      setLoading(false);
    });
  }, []);

  const handleTypeChange = (type: "onboarding" | "offboarding") => {
    setFormData({
      ...formData,
      type,
      date_column: type === "onboarding" ? "Date of Joining" : "Offboarding Date",
      triggers: type === "onboarding"
        ? ONBOARDING_TRIGGERS.map((t) => ({ ...t }))
        : OFFBOARDING_TRIGGERS.map((t) => ({ ...t })),
    });
  };

  const setTriggerTemplate = (index: number, template_id: string) => {
    const triggers = formData.triggers.map((t, i) =>
      i === index ? { ...t, template_id } : t
    );
    setFormData({ ...formData, triggers });
  };

  const handleCreate = async () => {
    if (!formData.sheet_id) { toast.error("Paste the Google Sheet URL or ID"); return; }
    if (formData.triggers.some((t) => !t.template_id)) {
      toast.error("Please assign a template to every trigger"); return;
    }

    setSaving(true);
    const res = await fetch("/api/sheets/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formData,
        sheet_id: extractSheetId(formData.sheet_id),
      }),
    });

    if (res.ok) {
      toast.success("Sheet connected");
      setFormData(DEFAULT_FORM);
      setOpen(false);
      await fetchConfigs();
    } else {
      toast.error("Failed to save configuration");
    }
    setSaving(false);
  };

  const toggleConfig = async (config: SheetConfig) => {
    await fetch(`/api/sheets/config/${config.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !config.enabled }),
    });
    setConfigs((prev) =>
      prev.map((c) => (c.id === config.id ? { ...c, enabled: !c.enabled } : c))
    );
  };

  const deleteConfig = async (id: string) => {
    await fetch(`/api/sheets/config/${id}`, { method: "DELETE" });
    setConfigs((prev) => prev.filter((c) => c.id !== id));
    toast.success("Sheet removed");
  };

  const triggerLabel = (days: number, type: "onboarding" | "offboarding") =>
    `${days} day${days !== 1 ? "s" : ""} before ${type === "onboarding" ? "joining" : "offboarding"}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted-foreground" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Google Sheets Automation</h1>
          <p className="text-muted-foreground mt-1">
            Connect sheets to auto-send onboarding &amp; offboarding emails based on dates
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus size={16} className="mr-2" />
              Connect Sheet
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Connect Google Sheet</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1">
                <label className="text-sm font-medium">Google Sheet URL or ID</label>
                <Input
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={formData.sheet_id}
                  onChange={(e) => setFormData({ ...formData, sheet_id: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">Paste the full URL — the ID is extracted automatically</p>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Sheet / Tab Name</label>
                <Input
                  placeholder="Sheet1"
                  value={formData.sheet_name}
                  onChange={(e) => setFormData({ ...formData, sheet_name: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Automation Type</label>
                <Select
                  value={formData.type}
                  onValueChange={(v) => handleTypeChange(v as "onboarding" | "offboarding")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="onboarding">Onboarding (Date of Joining)</SelectItem>
                    <SelectItem value="offboarding">Offboarding (Exit Date)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Name Column</label>
                  <Input
                    placeholder="Name"
                    value={formData.name_column}
                    onChange={(e) => setFormData({ ...formData, name_column: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Email Column</label>
                  <Input
                    placeholder="Email"
                    value={formData.email_column}
                    onChange={(e) => setFormData({ ...formData, email_column: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Date Column</label>
                  <Input
                    placeholder="Date of Joining"
                    value={formData.date_column}
                    onChange={(e) => setFormData({ ...formData, date_column: e.target.value })}
                  />
                </div>
              </div>

              {/* Triggers */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Email Triggers</label>
                {templates.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No templates yet — create them in the Templates page first.
                  </p>
                )}
                {formData.triggers.map((trigger, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 rounded-lg border bg-muted/30">
                    <span className="text-sm font-medium whitespace-nowrap w-36 shrink-0">
                      {triggerLabel(trigger.days_before, formData.type)}
                    </span>
                    <Select
                      value={trigger.template_id}
                      onValueChange={(v) => setTriggerTemplate(i, v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Pick template…" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={handleCreate} disabled={saving}>
                  {saving && <Loader2 size={16} className="mr-2 animate-spin" />}
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Connected Sheets</p>
          <p className="text-2xl font-bold">{configs.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Onboarding</p>
          <p className="text-2xl font-bold">{configs.filter((c) => c.type === "onboarding").length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Offboarding</p>
          <p className="text-2xl font-bold">{configs.filter((c) => c.type === "offboarding").length}</p>
        </Card>
      </div>

      {/* Configs list */}
      <div className="space-y-3">
        {configs.map((config) => (
          <Card key={config.id} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className={`p-2 rounded-lg mt-1 ${config.type === "onboarding" ? "bg-emerald-500/10" : "bg-orange-500/10"}`}>
                  {config.type === "onboarding"
                    ? <CalendarDays size={16} className="text-emerald-600" />
                    : <UserMinus size={16} className="text-orange-600" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold">{config.sheet_name}</h3>
                    <Badge variant={config.type === "onboarding" ? "secondary" : "outline"}>
                      {config.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    Sheet ID: {config.sheet_id.slice(0, 24)}…
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Columns: <span className="font-medium">{config.name_column}</span> ·{" "}
                    <span className="font-medium">{config.email_column}</span> ·{" "}
                    <span className="font-medium">{config.date_column}</span>
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {config.triggers.map((t, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {t.days_before}d before → email {i + 1}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={config.enabled} onCheckedChange={() => toggleConfig(config)} />
                <Button variant="ghost" size="sm" onClick={() => deleteConfig(config.id)}>
                  <Trash2 size={16} className="text-destructive" />
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {configs.length === 0 && (
          <Card className="p-12 text-center">
            <Sheet size={48} className="mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No sheets connected</h3>
            <p className="text-muted-foreground mb-2">
              Connect your Google Sheet to auto-send emails based on joining or offboarding dates.
            </p>
            <p className="text-sm text-muted-foreground">
              Onboarding: sends 2 days + 1 day before joining.
              <br />
              Offboarding: sends 10, 6, and 4 days before exit.
            </p>
          </Card>
        )}
      </div>

      {configs.length > 0 && (
        <Card className="p-5 bg-gradient-to-r from-indigo-50 to-blue-50 border-indigo-200">
          <h3 className="font-semibold mb-1">How it works</h3>
          <p className="text-sm text-foreground/70">
            The cron job (<code>POST /api/cron/send-scheduled-emails</code>) runs daily, reads each
            connected sheet using your Google account, and automatically sends the right email on the
            configured days. Use variables like <code>{`{{name}}`}</code> and <code>{`{{email}}`}</code> in
            your templates — they are filled from the sheet row.
          </p>
        </Card>
      )}
    </div>
  );
}
