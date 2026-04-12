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
import { Sheet, Plus, Trash2, Loader2, CalendarDays, UserMinus, PlusCircle } from "lucide-react";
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

const DEFAULT_FORM = {
  sheet_id: "",
  sheet_name: "Sheet1",
  type: "onboarding" as "onboarding" | "offboarding",
  email_column: "Email",
  name_column: "Name",
  date_column: "Date of Joining",
  triggers: [{ days_before: 0, template_id: "" }] as SheetTrigger[],
  enabled: true,
};

const DAY_OPTIONS = [0, 1, 2, 3, 4, 5, 7, 8, 10, 14, 21, 30, 45, 60];

function extractSheetId(input: string): string {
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
    if (res.ok) {
      const cfgs = await res.json();
      const normalizedConfigs = Array.isArray(cfgs) ? cfgs.map((c: any) => ({
        ...c,
        triggers: Array.isArray(c.triggers) ? c.triggers.map((t: any) => ({
          days_before: t.days_before !== undefined ? t.days_before : -(t.day_offset || 0),
          template_id: t.template_id
        })) : []
      })) : [];
      setConfigs(normalizedConfigs);
    }
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/sheets/config").then((r) => r.json()),
      fetch("/api/templates").then((r) => r.json()),
    ]).then(([cfgs, tpls]) => {
      const normalizedConfigs = Array.isArray(cfgs) ? cfgs.map((c: any) => ({
        ...c,
        triggers: Array.isArray(c.triggers) ? c.triggers.map((t: any) => ({
          days_before: t.days_before !== undefined ? t.days_before : -(t.day_offset || 0),
          template_id: t.template_id
        })) : []
      })) : [];
      setConfigs(normalizedConfigs);
      setTemplates(Array.isArray(tpls) ? tpls : []);
      setLoading(false);
    });
  }, []);

  const handleTypeChange = (type: "onboarding" | "offboarding") => {
    setFormData({
      ...formData,
      type,
      date_column: type === "onboarding" ? "Date of Joining" : "Exit Date",
    });
  };

  const addTrigger = () => {
    setFormData({
      ...formData,
      triggers: [...formData.triggers, { days_before: 0, template_id: "" }],
    });
  };

  const removeTrigger = (index: number) => {
    setFormData({
      ...formData,
      triggers: formData.triggers.filter((_, i) => i !== index),
    });
  };

  const updateTrigger = (index: number, updates: Partial<SheetTrigger>) => {
    const triggers = formData.triggers.map((t, i) =>
      i === index ? { ...t, ...updates } : t
    );
    setFormData({ ...formData, triggers });
  };

  const handleCreate = async () => {
    if (!formData.sheet_id) { toast.error("Paste the Google Sheet URL or ID"); return; }
    if (formData.triggers.length === 0) { toast.error("Please add at least one email step"); return; }
    if (formData.triggers.some((t) => !t.template_id)) {
      toast.error("Please assign a template to every trigger"); return;
    }

    setSaving(true);
    // Sort triggers by days_before DESC (so the ones further away come first in display, or ASC if preferred)
    // ASC means 0, then 1, then 2. DESC means 30, then 10, then 1.
    const sortedTriggers = [...formData.triggers].sort((a, b) => b.days_before - a.days_before);

    const res = await fetch("/api/sheets/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formData,
        triggers: sortedTriggers,
        sheet_id: extractSheetId(formData.sheet_id),
      }),
    });

    if (res.ok) {
      toast.success("Sheet connected");
      setFormData(DEFAULT_FORM);
      setOpen(false);
      await fetchConfigs();
    } else {
      const err = await res.json();
      toast.error(err.error || "Failed to save configuration");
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

  const getDayLabel = (days: number, type: "onboarding" | "offboarding") => {
    const event = type === "onboarding" ? "joining" : "exit";
    if (days === 0) return `On ${event} day`;
    return `${days} day${days !== 1 ? "s" : ""} before ${event}`;
  };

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
          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Connect Google Sheet</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 pt-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-foreground/80">Google Sheet URL or ID</label>
                <Input
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={formData.sheet_id}
                  onChange={(e) => setFormData({ ...formData, sheet_id: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">Paste the full URL or the extracted ID</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground/80">Sheet / Tab Name</label>
                  <Input
                    placeholder="Sheet1"
                    value={formData.sheet_name}
                    onChange={(e) => setFormData({ ...formData, sheet_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground/80">Automation Type</label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) => handleTypeChange(v as "onboarding" | "offboarding")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[100]">
                      <SelectItem value="onboarding">Onboarding</SelectItem>
                      <SelectItem value="offboarding">Offboarding</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground/80">Name Column</label>
                  <Input
                    placeholder="Name"
                    value={formData.name_column}
                    onChange={(e) => setFormData({ ...formData, name_column: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground/80">Email Column</label>
                  <Input
                    placeholder="Email"
                    value={formData.email_column}
                    onChange={(e) => setFormData({ ...formData, email_column: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-foreground/80">Date Column</label>
                  <Input
                    placeholder={formData.type === "onboarding" ? "Date of Joining" : "Exit Date"}
                    value={formData.date_column}
                    onChange={(e) => setFormData({ ...formData, date_column: e.target.value })}
                  />
                </div>
              </div>

              {/* Dynamic Triggers */}
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-foreground">Email Sequence</label>
                  <Button type="button" variant="outline" size="sm" onClick={addTrigger} className="h-8 gap-1">
                    <PlusCircle size={14} />
                    Add Step
                  </Button>
                </div>

                <div className="space-y-2">
                  {formData.triggers.length === 0 && (
                    <div className="text-center py-6 border-2 border-dashed rounded-lg text-muted-foreground text-sm">
                      No steps added yet. Click &quot;Add Step&quot; to begin your email flow.
                    </div>
                  )}
                  {formData.triggers.map((trigger, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 rounded-lg border bg-muted/20 relative">
                      <div className="w-28 shrink-0">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Days Before</label>
                        <Select
                          value={String(trigger.days_before)}
                          onValueChange={(v) => updateTrigger(i, { days_before: parseInt(v) })}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="z-[100]">
                            {DAY_OPTIONS.map((days) => (
                              <SelectItem key={days} value={String(days)}>
                                {days === 0 ? "On the day" : `${days} day${days !== 1 ? "s" : ""}`}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Select Template</label>
                        <Select
                          value={trigger.template_id}
                          onValueChange={(v) => updateTrigger(i, { template_id: v })}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Pick template…" />
                          </SelectTrigger>
                          <SelectContent className="z-[100]">
                            {templates.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="pt-5 flex items-center h-full">
                        <Button variant="ghost" size="icon" onClick={() => removeTrigger(i)} className="h-9 w-9 text-muted-foreground hover:text-destructive">
                          <Trash2 size={16} />
                        </Button>
                      </div>
                      <div className="absolute -bottom-2 left-3 bg-background border px-1.5 py-0.5 rounded text-[10px] font-medium text-muted-foreground">
                        {getDayLabel(trigger.days_before, formData.type)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={handleCreate} disabled={saving} className="min-w-[100px]">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : "Save Flow"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-l-blue-500 shadow-sm">
          <p className="text-sm text-muted-foreground mb-1">Connected Sheets</p>
          <p className="text-2xl font-bold">{configs.length}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-emerald-500 shadow-sm">
          <p className="text-sm text-muted-foreground mb-1">Onboarding Flows</p>
          <p className="text-2xl font-bold">{configs.filter((c) => c.type === "onboarding").length}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-orange-500 shadow-sm">
          <p className="text-sm text-muted-foreground mb-1">Offboarding Flows</p>
          <p className="text-2xl font-bold">{configs.filter((c) => c.type === "offboarding").length}</p>
        </Card>
      </div>

      {/* Configs list */}
      <div className="grid grid-cols-1 gap-4">
        {configs.map((config) => (
          <Card key={config.id} className="p-5 hover:border-primary/20 transition-all group shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className={`p-3 rounded-xl mt-1 ${config.type === "onboarding" ? "bg-emerald-500/10" : "bg-orange-500/10"}`}>
                  {config.type === "onboarding"
                    ? <CalendarDays size={20} className="text-emerald-600" />
                    : <UserMinus size={20} className="text-orange-600" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-lg font-bold">{config.sheet_name}</h3>
                    <Badge variant={config.type === "onboarding" ? "secondary" : "outline"} className="capitalize">
                      {config.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-mono bg-muted/40 px-2 py-0.5 rounded-full inline-block">
                    {config.sheet_id.slice(0, 32)}…
                  </p>
                  
                  <div className="flex gap-4 mt-4 text-sm">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase text-muted-foreground font-bold leading-tight">Name Col</span>
                      <span className="font-medium text-foreground/80">{config.name_column}</span>
                    </div>
                    <div className="flex flex-col border-l pl-4">
                      <span className="text-[10px] uppercase text-muted-foreground font-bold leading-tight">Email Col</span>
                      <span className="font-medium text-foreground/80">{config.email_column}</span>
                    </div>
                    <div className="flex flex-col border-l pl-4">
                      <span className="text-[10px] uppercase text-muted-foreground font-bold leading-tight">Date Col</span>
                      <span className="font-medium text-foreground/80">{config.date_column}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-5">
                    {config.triggers.map((t, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary/40 text-secondary-foreground text-xs font-semibold border border-secondary/60">
                        <span className="opacity-70">{t.days_before}d before</span>
                        <div className="w-1 h-1 rounded-full bg-current opacity-30" />
                        <span>Step {i + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-12">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end mr-1">
                    <span className="text-[10px] font-bold uppercase text-muted-foreground mb-1">Automation</span>
                    <Switch checked={config.enabled} onCheckedChange={() => toggleConfig(config)} />
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteConfig(config.id)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                    <Trash2 size={18} />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}

        {configs.length === 0 && (
          <Card className="p-16 text-center border-2 border-dashed bg-muted/5 shadow-none">
            <div className="w-20 h-20 bg-muted/10 rounded-full flex items-center justify-center mx-auto mb-6 border">
              <Sheet size={40} className="text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-foreground/90">No active flows</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mb-8">
              Connect your Google sheets to start sending automated onboarding and offboarding sequences based on dynamic dates.
            </p>
            <Button onClick={() => setOpen(true)} className="gap-2 shadow-sm">
              <PlusCircle size={18} />
              Connect your first sheet
            </Button>
          </Card>
        )}
      </div>

      {configs.length > 0 && (
        <Card className="p-6 bg-blue-50/20 border-blue-100/50 shadow-none relative overflow-hidden backdrop-blur-sm">
          <div className="absolute right-0 top-0 w-32 h-32 bg-blue-500/5 -mr-8 -mt-8 rounded-full blur-2xl" />
          <h3 className="font-bold text-blue-900/80 mb-2 flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">!</div>
            Flow Information
          </h3>
          <p className="text-sm text-blue-800/60 leading-relaxed max-w-2xl">
            Emails are triggered based on the number of days <strong>before</strong> the date in your sheet. 
            0 days means the exact date. The system automatically handles scheduling and prevents duplicate emails.
          </p>
        </Card>
      )}
    </div>
  );
}
