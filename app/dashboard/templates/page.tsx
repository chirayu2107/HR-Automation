"use client";

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Zap, Plus, MoreHorizontal, Trash2, Edit, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
  variables: string[];
  created_at: string;
}

function extractVariables(text: string): string[] {
  const matches = text.match(/\{\{(\w+)\}\}/g) || [];
  return [...new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, "")))];
}

const EMPTY_FORM = { name: "", subject: "", body: "" };

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const fetchTemplates = useCallback(async () => {
    const res = await fetch("/api/templates");
    if (res.ok) setTemplates(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const handleSave = async () => {
    if (!formData.name || !formData.subject || !formData.body) {
      toast.error("Please fill in all fields");
      return;
    }

    setSaving(true);
    const variables = extractVariables(`${formData.subject} ${formData.body}`);

    if (editingId) {
      const res = await fetch(`/api/templates/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, variables }),
      });
      if (res.ok) {
        toast.success("Template updated");
        setOpen(false);
        setEditingId(null);
        setFormData(EMPTY_FORM);
        await fetchTemplates();
      } else {
        toast.error("Failed to update template");
      }
    } else {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, variables: {} }),
      });
      if (res.ok) {
        toast.success("Template created");
        setOpen(false);
        setFormData(EMPTY_FORM);
        await fetchTemplates();
      } else {
        toast.error("Failed to create template");
      }
    }
    setSaving(false);
  };

  const handleEdit = (t: Template) => {
    setFormData({ name: t.name, subject: t.subject, body: t.body });
    setEditingId(t.id);
    setOpen(true);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Template deleted");
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } else {
      toast.error("Failed to delete template");
    }
  };

  const previewVars = (t: Template) => {
    const vars = t.variables?.length
      ? t.variables
      : extractVariables(`${t.subject} ${t.body}`);
    return vars;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted-foreground" size={32} />
      </div>
    );
  }

  const dialogContent = (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>{editingId ? "Edit Template" : "Create Template"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm font-medium">Template Name</label>
          <Input
            placeholder="e.g., Welcome Email"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Subject Line</label>
          <Input
            placeholder="e.g., Welcome to the team, {{name}}!"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">Use {`{{variableName}}`} for dynamic content</p>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Email Body</label>
          <Textarea
            placeholder={`Hi {{name}},\n\nWelcome to the team! Your joining date is {{date}}.\n\nBest regards,\nHR Team`}
            value={formData.body}
            onChange={(e) => setFormData({ ...formData, body: e.target.value })}
            rows={8}
          />
        </div>
        {(formData.subject || formData.body) && (
          <div className="flex flex-wrap gap-1">
            <span className="text-xs text-muted-foreground mr-1">Detected variables:</span>
            {extractVariables(`${formData.subject} ${formData.body}`).map((v) => (
              <Badge key={v} variant="secondary" className="text-xs">{`{{${v}}}`}</Badge>
            ))}
          </div>
        )}
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => { setOpen(false); setEditingId(null); setFormData(EMPTY_FORM); }}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 size={16} className="mr-2 animate-spin" />}
            {editingId ? "Update" : "Create"} Template
          </Button>
        </div>
      </div>
    </DialogContent>
  );

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-4">
        <div className="space-y-1">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-glow">Templates</h1>
          <p className="text-lg text-foreground/40 font-medium tracking-tight">
            Create and manage email templates with <span className="text-foreground">dynamic variables</span>.
          </p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditingId(null); setFormData(EMPTY_FORM); } }}>
          <DialogTrigger asChild>
            <Button className="h-12 px-8 shadow-xl">
              <Plus size={18} strokeWidth={2.5} className="mr-2" />
              New Template
            </Button>
          </DialogTrigger>
          {dialogContent}
        </Dialog>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => {
          const vars = previewVars(template);
          return (
            <Card key={template.id} className="p-6 hover:shadow-lg transition-all duration-300 flex flex-col h-full">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="p-2 bg-primary/10 rounded-lg shrink-0">
                    <Zap size={16} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{template.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {new Date(template.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Dialog>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(template)}>
                        <Edit size={16} className="mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => handleDelete(template.id)}
                      >
                        <Trash2 size={16} className="mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Dialog>
              </div>

              <div className="space-y-3 flex-1">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Subject</p>
                  <p className="text-sm font-medium line-clamp-2">{template.subject}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Body preview</p>
                  <p className="text-sm text-muted-foreground line-clamp-3">{template.body}</p>
                </div>
              </div>

              {vars.length > 0 && (
                <div className="flex gap-1 flex-wrap pt-4 border-t mt-4">
                  {vars.slice(0, 4).map((v) => (
                    <Badge key={v} variant="secondary" className="text-xs">{`{{${v}}}`}</Badge>
                  ))}
                  {vars.length > 4 && (
                    <Badge variant="secondary" className="text-xs">+{vars.length - 4}</Badge>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {templates.length === 0 && (
        <Card className="p-12 text-center">
          <Zap size={48} className="mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No templates yet</h3>
          <p className="text-muted-foreground mb-6">
            Create your first email template to use in inbox rules and sheet automations.
          </p>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Create Template</Button>
            </DialogTrigger>
            {dialogContent}
          </Dialog>
        </Card>
      )}
    </div>
  );
}
