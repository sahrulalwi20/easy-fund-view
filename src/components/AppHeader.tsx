import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut, PiggyBank, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export function AppHeader() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const name = user?.user_metadata?.["full_name"] ?? user?.email ?? "";

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
            <PiggyBank className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-semibold">Kas Kelas 5B</span>
            <span className="block text-xs text-muted-foreground">Laporan keuangan terbuka</span>
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          {loading ? null : user ? (
            <>
              <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">
                {name}
              </span>
              {isAdmin && (
                <Button asChild size="sm" className="rounded-full">
                  <Link to="/admin">
                    <Settings2 className="size-4" />
                    <span className="hidden sm:inline">Kelola Kas</span>
                    <span className="sm:hidden">Admin</span>
                  </Link>
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={handleSignOut}
                aria-label="Keluar"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="outline" className="rounded-full">
              <Link to="/auth">
                <LogIn className="size-4" />
                Masuk Admin
              </Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
