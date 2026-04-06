"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Mail, Shield, CheckCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: session } = useSession();

  const hasGoogle = !!(session as any)?.accessToken;

  // Password change state
  const [showPwForm, setShowPwForm] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const handleChangePassword = async () => {
    if (newPw !== confirmPw) { toast.error("New passwords do not match"); return; }
    if (newPw.length < 6) { toast.error("Password must be at least 6 characters"); return; }

    setPwSaving(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("Password updated successfully");
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      setShowPwForm(false);
    } else {
      toast.error(data.error || "Failed to update password");
    }
    setPwSaving(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and integrations</p>
      </div>

      {/* Account */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-6">Account</h2>
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">Email</label>
            <Input value={session?.user?.email || ""} disabled className="bg-muted" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Name</label>
            <Input value={session?.user?.name || ""} disabled className="bg-muted" />
          </div>

          <div className="pt-2">
            {!showPwForm ? (
              <Button variant="outline" onClick={() => setShowPwForm(true)}>
                Change Password
              </Button>
            ) : (
              <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                <p className="font-medium text-sm">Change Password</p>

                {/* Only show current password field if user has a password set */}
                <div className="space-y-1">
                  <label className="text-sm text-muted-foreground">Current Password</label>
                  <div className="relative">
                    <Input
                      type={showCurrent ? "text" : "password"}
                      placeholder="Leave blank if signed in via Google"
                      value={currentPw}
                      onChange={(e) => setCurrentPw(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowCurrent(!showCurrent)}
                    >
                      {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm text-muted-foreground">New Password</label>
                  <div className="relative">
                    <Input
                      type={showNew ? "text" : "password"}
                      placeholder="Min. 6 characters"
                      value={newPw}
                      onChange={(e) => setNewPw(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowNew(!showNew)}
                    >
                      {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm text-muted-foreground">Confirm New Password</label>
                  <Input
                    type="password"
                    placeholder="Repeat new password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setShowPwForm(false); setCurrentPw(""); setNewPw(""); setConfirmPw(""); }}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleChangePassword} disabled={pwSaving}>
                    {pwSaving && <Loader2 size={14} className="mr-2 animate-spin" />}
                    Update Password
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Integrations */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-6">Google Integrations</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <Mail size={20} className="text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold">Gmail</h3>
                <p className="text-sm text-muted-foreground">Send emails and manage inbox rules</p>
              </div>
            </div>
            {hasGoogle ? (
              <Badge variant="secondary" className="flex items-center gap-1">
                <CheckCircle size={14} />
                Connected
              </Badge>
            ) : (
              <Button size="sm" onClick={() => window.location.href = "/api/auth/signin/google"}>
                Connect
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-green-600 fill-current">
                  <path d="M19.188 2H4.813A2.813 2.813 0 0 0 2 4.813v14.375A2.813 2.813 0 0 0 4.813 22h14.375A2.813 2.813 0 0 0 22 19.188V4.813A2.813 2.813 0 0 0 19.188 2zM9 17H7v-7h2v7zm-1-8a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm9 8h-2v-3.5c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5V17h-2v-7h2v1.1c.52-.77 1.37-1.1 2-1.1 1.93 0 3 1.57 3 3.5V17z"/>
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">Google Sheets</h3>
                <p className="text-sm text-muted-foreground">Read employee data for automation</p>
              </div>
            </div>
            {hasGoogle ? (
              <Badge variant="secondary" className="flex items-center gap-1">
                <CheckCircle size={14} />
                Connected
              </Badge>
            ) : (
              <Button size="sm" onClick={() => window.location.href = "/api/auth/signin/google"}>
                Connect
              </Button>
            )}
          </div>

          {!hasGoogle && (
            <p className="text-sm text-muted-foreground p-3 bg-amber-50 border border-amber-200 rounded-lg">
              Sign in with Google to enable Gmail and Sheets integrations. Go to{" "}
              <a href="/login" className="text-primary underline">Login page</a> and click "Continue with Google".
            </p>
          )}
        </div>
      </Card>

      {/* Security */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Security</h2>
        <div className="p-4 border rounded-lg bg-blue-50 border-blue-200">
          <div className="flex items-start gap-3">
            <Shield size={20} className="text-blue-600 mt-1 shrink-0" />
            <div>
              <p className="font-medium text-blue-900">Session Security</p>
              <p className="text-sm text-blue-700 mt-1">
                Signed in as <strong>{session?.user?.email}</strong>.
                {hasGoogle
                  ? " Your Google OAuth tokens are securely stored and used only to access your Gmail and Sheets."
                  : " Using email/password authentication."}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Cron Info */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Automation Schedule</h2>
        <p className="text-sm text-muted-foreground mb-3">
          To run sheet-based automations automatically, call this endpoint daily (e.g. via cron-job.org or GitHub Actions):
        </p>
        <div className="p-3 bg-muted rounded-lg font-mono text-sm break-all">
          POST {typeof window !== "undefined" ? window.location.origin : "https://your-domain.com"}/api/cron/send-scheduled-emails
          <br />
          Authorization: Bearer {process.env.NEXT_PUBLIC_CRON_SECRET || "dev-secret"}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Set <code>CRON_SECRET</code> in your environment to change the secret.
        </p>
      </Card>
    </div>
  );
}
