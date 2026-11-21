"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { requestAdminSession } from "@/lib/admin-session-request";
import { toast } from "@/hooks/use-toast";

export default function AdminLogin() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    // Start compiling the development route while the user enters their token.
    const controller = new AbortController();
    void fetch("/api/admin/session", { method: "HEAD", cache: "no-store", signal: controller.signal }).catch(() => undefined);
    return () => controller.abort();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);

    setError("");
    try {
      await requestAdminSession(token);
      toast({ title: "Authenticated successfully" });
      // Load the authenticated document rather than a previously cached login route.
      window.location.replace("/admin/dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign in. Please retry.";
      setError(message);
      toast({ title: "Sign-in failed", description: message, variant: "destructive" });
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="admin-shell flex min-h-screen items-center justify-center bg-[#f6f6f6] p-4">
      <Card className="w-full max-w-md rounded-lg border-neutral-200 shadow-none">
        <CardHeader className="space-y-2 pb-6 text-center">
          <CardTitle className="text-2xl font-semibold">HUME Admin</CardTitle>
          <CardDescription>Enter your API token to access operations.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="token" className="text-sm font-medium text-muted-foreground">API Token</Label>
              <Input
                id="token"
                type="password"
                autoComplete="current-password"
                disabled={loading}
                value={token}
                onChange={e => setToken(e.target.value)}
                placeholder="Paste your secure token"
                className="h-11 rounded-md bg-background"
                required
              />
            </div>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="h-11 w-full rounded-md" disabled={loading}>
              {loading ? "Authenticating..." : "Secure Login"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
