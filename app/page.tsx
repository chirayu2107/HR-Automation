"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Zap, Mail, Sheet, Gauge, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Navigation */}
      <nav className="border-b border-border/40 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary rounded-lg">
              <Zap className="text-primary-foreground" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold">HR Auto</h1>
              <p className="text-xs text-muted-foreground">Automation Suite</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/login">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 py-20 md:py-32">
        <div className="text-center space-y-6 mb-12">
          <h2 className="text-4xl md:text-6xl font-bold text-balance">
            Automate Your HR Workflows
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Send personalized emails, sync Google Sheets data, and manage employee
            lifecycle automation—all in one intelligent platform.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/login">
              <Button size="lg">
                Start Free Trial
                <ArrowRight size={16} className="ml-2" />
              </Button>
            </Link>
            <Button size="lg" variant="outline">
              Watch Demo
            </Button>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          <FeatureCard
            icon={Mail}
            title="Email Automation"
            description="Create templates and schedule personalized emails with dynamic variables"
          />
          <FeatureCard
            icon={Sheet}
            title="Google Sheets Sync"
            description="Automatically sync HR data from Google Sheets for real-time insights"
          />
          <FeatureCard
            icon={Gauge}
            title="Smart Rules"
            description="Set up intelligent automation rules for onboarding and offboarding"
          />
          <FeatureCard
            icon={Zap}
            title="Instant Actions"
            description="Trigger automated responses based on employee status changes"
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 py-16">
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border border-primary/20 rounded-2xl p-8 md:p-12 text-center">
          <h3 className="text-2xl md:text-3xl font-bold mb-4">
            Ready to streamline your HR operations?
          </h3>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join teams using HR Automation to save hours every week on repetitive tasks.
          </p>
          <Link href="/login">
            <Button size="lg">
              Start Your Free Trial
              <ArrowRight size={16} className="ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 mt-20 py-8">
        <div className="max-w-6xl mx-auto px-4 md:px-8 text-center text-sm text-muted-foreground">
          <p>© 2026 HR Automation Suite. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ size: number; className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-lg transition-all duration-300">
      <div className="p-3 bg-primary/10 rounded-lg w-fit mb-4">
        <Icon size={24} className="text-primary" />
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  );
}
