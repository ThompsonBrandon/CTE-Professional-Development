"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function AuthPanel() {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setEmail(data.session?.user.email ?? null);
    };

    loadSession();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setEmail(session?.user.email ?? null);
      }
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (provider: "google" | "azure") => {
    setLoading(true);
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}`
      }
    });
    setLoading(false);
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  };

  return (
    <div className="panel stack">
      <div>
        <div className="tag">Access</div>
        <h3>Teacher Sign-In</h3>
        <p className="note">
          MVP uses SSO. In production, restrict access to Milton Hershey School
          domains.
        </p>
      </div>
      {email ? (
        <div className="stack">
          <div className="badge">Signed in as {email}</div>
          <button className="button secondary" onClick={signOut} disabled={loading}>
            Sign out
          </button>
        </div>
      ) : (
        <div className="actions">
          <button
            className="button"
            onClick={() => signIn("google")}
            disabled={loading}
          >
            Continue with Google
          </button>
          <button
            className="button secondary"
            onClick={() => signIn("azure")}
            disabled={loading}
          >
            Continue with Microsoft
          </button>
        </div>
      )}
    </div>
  );
}
