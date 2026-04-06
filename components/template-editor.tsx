"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import { interpolateTemplate } from "@/lib/google-apis";
import { Eye, Code } from "lucide-react";

interface TemplateEditorProps {
  template: {
    name: string;
    subject: string;
    body: string;
  };
  onChange: (template: any) => void;
  onSave: () => void;
  loading?: boolean;
}

const SAMPLE_VARIABLES = {
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  company: "Acme Corp",
  department: "Engineering",
  startDate: "2024-04-01",
  manager: "Jane Smith",
};

export function TemplateEditor({
  template,
  onChange,
  onSave,
  loading,
}: TemplateEditorProps) {
  const [previewMode, setPreviewMode] = useState(false);
  const [testVariables, setTestVariables] = useState(SAMPLE_VARIABLES);

  const extractVariables = (text: string) => {
    const regex = /{{(\w+)}}/g;
    const matches = text.match(regex) || [];
    return [...new Set(matches.map((m) => m.slice(2, -2)))];
  };

  const allVariables = [
    ...new Set([
      ...extractVariables(template.subject),
      ...extractVariables(template.body),
    ]),
  ];

  const interpolatedSubject = interpolateTemplate(template.subject, testVariables);
  const interpolatedBody = interpolateTemplate(template.body, testVariables);

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setPreviewMode(false)}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            !previewMode
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
        >
          <Code size={16} className="inline mr-2" />
          Edit
        </button>
        <button
          onClick={() => setPreviewMode(true)}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            previewMode
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
        >
          <Eye size={16} className="inline mr-2" />
          Preview
        </button>
      </div>

      {!previewMode ? (
        /* Edit Mode */
        <div className="space-y-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Template Name</FieldLabel>
              <Input
                id="name"
                value={template.name}
                onChange={(e) =>
                  onChange({ ...template, name: e.target.value })
                }
                placeholder="e.g., Welcome Email"
              />
            </Field>
          </FieldGroup>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="subject">Subject Line</FieldLabel>
              <Input
                id="subject"
                value={template.subject}
                onChange={(e) =>
                  onChange({ ...template, subject: e.target.value })
                }
                placeholder='e.g., Welcome to {{company}}, {{firstName}}!'
              />
              <p className="text-xs text-muted-foreground mt-1">
                Use {`{{variableName}}`} for dynamic content
              </p>
            </Field>
          </FieldGroup>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="body">Email Body (HTML)</FieldLabel>
              <Textarea
                id="body"
                value={template.body}
                onChange={(e) =>
                  onChange({ ...template, body: e.target.value })
                }
                placeholder="Hi {{firstName}}, welcome to {{company}}..."
                rows={10}
                className="font-mono text-sm"
              />
            </Field>
          </FieldGroup>

          {/* Variables List */}
          {allVariables.length > 0 && (
            <Card className="p-4 bg-muted/50">
              <p className="text-sm font-medium mb-2">Detected Variables:</p>
              <div className="flex gap-2 flex-wrap">
                {allVariables.map((v) => (
                  <Badge key={v} variant="secondary">
                    {v}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setPreviewMode(true)}>
              Preview
            </Button>
            <Button onClick={onSave} disabled={loading}>
              {loading ? "Saving..." : "Save Template"}
            </Button>
          </div>
        </div>
      ) : (
        /* Preview Mode */
        <div className="space-y-6">
          {/* Test Variables */}
          <Card className="p-4 bg-muted/50">
            <p className="text-sm font-medium mb-3">Test Variables</p>
            <div className="space-y-2">
              {allVariables.map((v) => (
                <div key={v} className="flex items-center gap-2">
                  <label className="text-sm font-medium w-24">{v}</label>
                  <Input
                    value={testVariables[v as keyof typeof testVariables] || ""}
                    onChange={(e) =>
                      setTestVariables({
                        ...testVariables,
                        [v]: e.target.value,
                      })
                    }
                    className="flex-1 text-sm"
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Preview */}
          <Card className="p-6 bg-white">
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">From:</p>
                <p className="font-medium">automation@example.com</p>
              </div>

              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground mb-1">Subject:</p>
                <p className="font-semibold text-lg">{interpolatedSubject}</p>
              </div>

              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground mb-2">Body:</p>
                <div
                  className="prose max-w-none text-sm"
                  dangerouslySetInnerHTML={{
                    __html: interpolatedBody || "<p>No content</p>",
                  }}
                />
              </div>
            </div>
          </Card>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setPreviewMode(false)}>
              Back to Edit
            </Button>
            <Button onClick={onSave} disabled={loading}>
              {loading ? "Saving..." : "Save Template"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
