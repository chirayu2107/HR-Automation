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
import { Mail, Plus, Trash2, CheckCircle, AlertCircle, Play, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface InboxRule {
  id: string;
  name: string;
  type: "sender_label" | "keyword_draft";
  condition: string;
  label_name?: string;
  template_id?: string;
  enabled: boolean;
  matches: number;
}

interface Template {
  id: string;
  name: string;
}

const DEFAULT_FORM = {
  name: "",
  type: "sender_label" as "sender_label" | "keyword_draft",
  condition: "",
  label_name: "",
  template_id: "",
};

export default function InboxAutomationPage() {
  const [rules, setRules] = useState<InboxRule[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_FORM);

  const fetchRules = useCallback(async () => {
    const res = await fetch("/api/inbox/rules");
    if (res.ok) setRules(await res.json());
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/inbox/rules").then((r) => r.json()),
      fetch("/api/templates").then((r) => r.json()),
    ]).then(([rulesData, templatesData]) => {
      setRules(Array.isArray(rulesData) ? rulesData : []);
      setTemplates(Array.isArray(templatesData) ? templatesData : []);
      setLoading(false);
    });
  }, []);

  const handleCreate = async () => {
    if (!formData.name || !formData.condition) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (formData.type === "sender_label" && !formData.label_name) {
      toast.error("Please enter a label name");
      return;
    }
    if (formData.type === "keyword_draft" && !formData.template_id) {
      toast.error("Please select a template for the draft");
      return;
    }

    setSaving(true);
    const res = await fetch("/api/inbox/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.name,
        type: formData.type,
        condition: formData.condition,
        label_name: formData.type === "sender_label" ? formData.label_name : undefined,
        template_id: formData.type === "keyword_draft" ? formData.template_id : undefined,
        enabled: true,
      }),
    });

    if (res.ok) {
      toast.success("Rule created");
      setFormData(DEFAULT_FORM);
      setOpen(false);
      await fetchRules();
    } else {
      toast.error("Failed to create rule");
    }
    setSaving(false);
  };

  const toggleRule = async (rule: InboxRule) => {
    await fetch(`/api/inbox/rules/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    setRules((prev) =>
      prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const deleteRule = async (id: string) => {
    await fetch(`/api/inbox/rules/${id}`, { method: "DELETE" });
    setRules((prev) => prev.filter((r) => r.id !== id));
    toast.success("Rule deleted");
  };

  const processInbox = async () => {
    setProcessing(true);
    const res = await fetch("/api/inbox/process", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      toast.success(`Inbox processed — ${data.processed} action(s) taken`);
      if (data.errors?.length) toast.error(`Some errors: ${data.errors[0]}`);
      await fetchRules();
    } else {
      toast.error(data.error || "Processing failed");
    }
    setProcessing(false);
  };

  const ruleDescription = (rule: InboxRule) => {
    if (rule.type === "sender_label")
      return `From: ${rule.condition} → Label: "${rule.label_name}"`;
    const tpl = templates.find((t) => t.id === rule.template_id);
    return `Subject/body contains "${rule.condition}" → Draft reply using "${tpl?.name ?? rule.template_id}"`;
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
          <h1 className="text-3xl font-bold">Inbox Automation</h1>
          <p className="text-muted-foreground mt-1">
            Auto-label emails by sender and create draft replies for keywords
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={processInbox} disabled={processing}>
            {processing ? (
              <Loader2 size={16} className="mr-2 animate-spin" />
            ) : (
              <Play size={16} className="mr-2" />
            )}
            {processing ? "Processing…" : "Run Now"}
          </Button>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus size={16} className="mr-2" />
                New Rule
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Automation Rule</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Rule Name</label>
                  <Input
                    placeholder="e.g., Sagar Pandey folder"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">Rule Type</label>
                  <Select
                    value={formData.type}
                    onValueChange={(v) =>
                      setFormData({ ...formData, type: v as typeof formData.type })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sender_label">
                        Filter by sender → apply Gmail label
                      </SelectItem>
                      <SelectItem value="keyword_draft">
                        Keyword in subject/body → create draft reply
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">
                    {formData.type === "sender_label" ? "Sender Email" : "Keyword"}
                  </label>
                  <Input
                    placeholder={
                      formData.type === "sender_label"
                        ? "e.g., sagar.pandey@lenskart.com"
                        : "e.g., covid certificate"
                    }
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                  />
                </div>

                {formData.type === "sender_label" && (
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Gmail Label / Folder Name</label>
                    <Input
                      placeholder="e.g., Sagar Pandey"
                      value={formData.label_name}
                      onChange={(e) => setFormData({ ...formData, label_name: e.target.value })}
                    />
                  </div>
                )}

                {formData.type === "keyword_draft" && (
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Draft Template</label>
                    {templates.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No templates yet — create one in the Templates page first.
                      </p>
                    ) : (
                      <Select
                        value={formData.template_id}
                        onValueChange={(v) => setFormData({ ...formData, template_id: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a template" />
                        </SelectTrigger>
                        <SelectContent>
                          {templates.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreate} disabled={saving}>
                    {saving && <Loader2 size={16} className="mr-2 animate-spin" />}
                    Create Rule
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Active Rules</p>
          <p className="text-2xl font-bold">{rules.filter((r) => r.enabled).length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Total Matches</p>
          <p className="text-2xl font-bold">{rules.reduce((sum, r) => sum + r.matches, 0)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground mb-1">Total Rules</p>
          <p className="text-2xl font-bold">{rules.length}</p>
        </Card>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {rules.map((rule) => (
          <Card key={rule.id} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className="p-2 bg-primary/10 rounded-lg mt-1">
                  <Mail size={16} className="text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold">{rule.name}</h3>
                    <Badge variant="outline" className="text-xs">
                      {rule.type === "sender_label" ? "Sender → Label" : "Keyword → Draft"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{ruleDescription(rule)}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {rule.enabled ? (
                      <>
                        <CheckCircle size={14} className="text-green-600" />
                        <span className="text-xs text-green-600">Active</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Inactive</span>
                      </>
                    )}
                    <span className="text-xs text-muted-foreground ml-2">
                      {rule.matches} matches
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={rule.enabled}
                  onCheckedChange={() => toggleRule(rule)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteRule(rule.id)}
                >
                  <Trash2 size={16} className="text-destructive" />
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {rules.length === 0 && (
          <Card className="p-12 text-center">
            <Mail size={48} className="mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No rules yet</h3>
            <p className="text-muted-foreground mb-4">
              Create rules to auto-label emails by sender or draft replies for keywords.
            </p>
            <p className="text-sm text-muted-foreground">
              Examples: move emails from <code>sagar.pandey@lenskart.com</code> to "Sagar Pandey" label,
              or auto-draft a reply when an email mentions "covid certificate".
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
