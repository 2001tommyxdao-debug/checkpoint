import { Link } from "@tanstack/react-router";
import { useAuth } from "../../lib/auth/useAuth";

/**
 * Signed-in vs signed-out footer copy. The old strings claimed accounts
 * arrive with v1, which is no longer true.
 */
export function AppFooter() {
  const { status } = useAuth();
  return (
    <footer
      style={{
        marginTop: "auto",
        textAlign: "center",
        padding: 26,
        borderTop: "1px solid var(--hairline)",
        fontFamily: "var(--mono)",
        fontSize: 9.5,
        letterSpacing: ".14em",
        textTransform: "uppercase",
        color: "var(--muted)",
      }}
    >
      {status === "signed-in" ? (
        <>Signed in / Your plans and your team's training sync across devices</>
      ) : (
        <>
          Plans saved on this device /{" "}
          <Link to="/auth" style={{ color: "var(--accent)", textDecoration: "none" }}>
            Sign in to keep them
          </Link>
        </>
      )}
    </footer>
  );
}