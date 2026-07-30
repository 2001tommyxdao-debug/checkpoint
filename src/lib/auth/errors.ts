// Map Supabase auth errors to honest, human sentences.
// Returned text is user-facing; never surface raw upstream strings.
export function humanAuthError(e: any): string {
  const raw = String(e?.message || e?.error_description || e?.error || e || "");
  const msg = raw.toLowerCase();
  const status = e?.status;
  if (status === 429 || msg.includes("rate limit") || msg.includes("too many")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (msg.includes("email not confirmed") || msg.includes("not confirmed")) {
    return "This email hasn't been confirmed yet. Check your inbox for the link.";
  }
  if (msg.includes("invalid login") || msg.includes("invalid credentials") || msg.includes("invalid grant")) {
    return "That email and password don't match.";
  }
  if (msg.includes("pwned") || msg.includes("breach") || (msg.includes("password") && msg.includes("weak"))) {
    return "That password has appeared in a data breach. Pick a different one.";
  }
  if (msg.includes("already registered") || msg.includes("already exists") || msg.includes("user already")) {
    return "That email already has an account. Try signing in.";
  }
  if (msg.includes("password should be at least") || msg.includes("password is too short")) {
    return "Password must be at least 8 characters.";
  }
  if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
    return "That email address looks off.";
  }
  if (msg.includes("expired") || msg.includes("invalid token") || msg.includes("otp_expired")) {
    return "This link has expired or was already used.";
  }
  if (msg.includes("same as the existing") || msg.includes("new password should be different")) {
    return "New password must be different from the current one.";
  }
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "Network hiccup. Check your connection and try again.";
  }
  return "That didn't work. Try again in a moment.";
}

export function normalizeEmail(v: string): string {
  return v.trim().toLowerCase();
}

export function isEmailShaped(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}