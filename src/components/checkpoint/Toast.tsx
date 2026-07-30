import { useEffect, useState } from "react";

type Listener = (msg: string) => void;
const listeners = new Set<Listener>();

export function showToast(msg: string) {
  listeners.forEach((l) => l(msg));
}

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const l: Listener = (m) => {
      setMsg(m);
      setKey((k) => k + 1);
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  useEffect(() => {
    if (!msg) return;
    const id = window.setTimeout(() => setMsg(null), 2600);
    return () => window.clearTimeout(id);
  }, [msg, key]);

  if (!msg) return null;
  return (
    <div
      key={key}
      role="status"
      style={{
        position: "fixed",
        // Clears the home indicator on a notched phone, where a flat 28px put
        // the toast underneath it.
        bottom: "calc(28px + env(safe-area-inset-bottom, 0px))",
        left: "50%",
        transform: "translateX(-50%)",
        background: "var(--raised2)",
        border: "1px solid var(--hairline)",
        borderRadius: 99,
        padding: "12px 22px",
        fontFamily: "var(--mono)",
        fontSize: 11,
        textTransform: "uppercase",
        letterSpacing: ".1em",
        color: "var(--text)",
        zIndex: 100,
        animation: "checkpoint-toast-in 350ms cubic-bezier(.2,.7,.2,1) both",
      }}
    >
      {msg}
    </div>
  );
}