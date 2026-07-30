import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth, displayNameFromUser } from "@/lib/auth/useAuth";
import { getSupabaseBrowser } from "@/lib/auth/supabase-browser";
import { useStore } from "@/state/store";

export function AuthPill() {
  const { user, status } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);
  const patch = useStore((s) => s.patch);
  const userName = useStore((s) => s.userName);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (status === "loading") return null;

  if (status === "signed-out") {
    return (
      <Link
        to="/auth"
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          padding: "6px 12px",
          borderRadius: 999,
          background: "transparent",
          border: "1px solid var(--hairline)",
          color: "var(--text)",
          textDecoration: "none",
        }}
      >
        Sign in
      </Link>
    );
  }

  const label = displayNameFromUser(user, userName);

  async function signOut() {
    setOpen(false);
    const supabase = getSupabaseBrowser();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div ref={menuRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          fontFamily: "var(--mono)",
          fontSize: 10,
          letterSpacing: ".14em",
          textTransform: "uppercase",
          padding: "6px 12px",
          borderRadius: 999,
          background: "transparent",
          border: "1px solid var(--hairline)",
          color: "var(--text)",
          cursor: "pointer",
        }}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {label || "Account"}
      </button>
      {open && (
        <div
          role="menu"
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            minWidth: 180,
            background: "var(--raised2)",
            border: "1px solid var(--hairline)",
            borderRadius: 10,
            padding: 6,
            zIndex: 20,
          }}
        >
          <MenuItem
            onClick={() => {
              setOpen(false);
              patch({ screen: "dash" });
              navigate({ to: "/app" });
            }}
          >
            My desk
          </MenuItem>
          <MenuItem
            onClick={() => {
              setOpen(false);
              navigate({ to: "/account" });
            }}
          >
            Account
          </MenuItem>
          <MenuItem onClick={signOut}>Sign out</MenuItem>
        </div>
      )}
    </div>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      style={{
        display: "block",
        width: "100%",
        textAlign: "left",
        padding: "8px 10px",
        borderRadius: 6,
        background: "transparent",
        border: "none",
        color: "var(--text)",
        fontFamily: "var(--sans)",
        fontSize: 14,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}