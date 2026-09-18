import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Masuk Admin — Kas Kelas" },
      { name: "description", content: "Halaman masuk khusus guru kelas untuk mengelola kas kelas." },
      { property: "og:title", content: "Masuk Admin — Kas Kelas" },
      { property: "og:description", content: "Halaman masuk khusus guru kelas untuk mengelola kas kelas." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.9 1.5l2.6-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/admin", replace: true });
  }, [loading, user, navigate]);

  async function signIn() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Gagal masuk dengan Google. Silakan coba lagi.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/admin", replace: true });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border bg-card p-8 shadow-soft">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ShieldCheck className="size-7" />
        </span>
        <h1 className="mt-5 text-center text-2xl font-semibold">Masuk Admin</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Khusus guru kelas untuk mencatat pemasukan dan pengeluaran kas. Wali murid dan
          murid tidak perlu masuk.
        </p>
        <Button
          onClick={signIn}
          disabled={busy || loading}
          size="lg"
          className="mt-6 w-full rounded-full"
        >
          <GoogleIcon />
          {busy ? "Membuka Google…" : "Masuk dengan Google"}
        </Button>
        <Button asChild variant="ghost" className="mt-3 w-full rounded-full">
          <Link to="/">
            <ArrowLeft className="size-4" /> Kembali ke Dashboard
          </Link>
        </Button>
      </div>
    </main>
  );
}
