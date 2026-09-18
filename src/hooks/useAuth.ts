import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface AuthState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, isAdmin: false, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function resolve(user: User | null) {
      if (!user) {
        if (!cancelled) setState({ user: null, isAdmin: false, loading: false });
        return;
      }
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (!cancelled) setState({ user, isAdmin: Boolean(data), loading: false });
    }

    supabase.auth.getSession().then(({ data }) => resolve(data.session?.user ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer any backend call out of the auth callback.
      setTimeout(() => resolve(session?.user ?? null), 0);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}
