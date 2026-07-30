# Checkpoint security notes

Written for a reviewer. Short by design. Read this alongside VERIFICATION.md.

## What is protected

User data lives in three tables: `public.profiles`, `public.custom_kits`, `public.plans`. RLS is enabled on all three. Every policy is scoped `TO authenticated` and uses `auth.uid() = <owner column>`. There is no `anon` policy on any of these tables, and no policy uses `USING (true)` or `WITH CHECK (true)`. Owner columns are `NOT NULL` and reference `auth.users(id) ON DELETE CASCADE`, so deleting an account removes the account's rows.

`handle_new_user` runs `SECURITY DEFINER` with `SET search_path = ''` and inserts into `public.profiles` with the fully qualified name, so a search path attack cannot redirect the write.

## What an attacker cannot reach and why

- Cross user reads. An unauthenticated request presents only the publishable key. With RLS enabled and no `anon` policy, `SELECT` returns an empty set and `INSERT`, `UPDATE`, `DELETE` return 401 with a row level security violation. Verified this pass against the live REST API for all three tables.
- Cross user reads while signed in. Policies scope every row to `auth.uid()`. A user's `select`, `update`, `delete` on a row they do not own resolves to zero affected rows.
- Service role key in the browser. The service role is only imported by `src/integrations/supabase/client.server.ts`, and only through `await import()` inside `.handler()` bodies of server functions and one API route. The filename suffix keeps it out of the client graph.
- Third party keys in the browser. `ANTHROPIC_API_KEY`, `SERPAPI_API_KEY`, `GOOGLE_PLACES_API_KEY` are read only through `process.env` inside `.handler()` bodies, never at module scope.
- Password reset replay. The recovery link exchanges a single use code through `exchangeCodeForSession`. Supabase invalidates the code on first use; a second visit fails to establish a session and the reset form refuses to update.
- Redirected reset to an attacker's host. Blocked by the Supabase redirect allowlist. See below for the setting that must be right by hand.

## What a reviewer should look at first

1. `supabase/migrations/*` for the `profiles`, `custom_kits`, `plans` schema: confirm every policy is `TO authenticated`, every `WITH CHECK` matches its `USING`, and RLS is `ENABLE`d on the table.
2. `src/integrations/supabase/client.server.ts` and every `.functions.ts` under `src/lib/live/` and `src/routes/api/`: confirm no top level secret access and no top level import of `client.server` from a client reachable module.

## Settings that must be right by hand

These are configured in Cloud auth settings, not in code:

- Redirect allowlist restricted to `${site_origin}/auth/callback` and `${site_origin}/auth/reset`. Nothing else. This prevents a reset link from being sent that points at another host.
- Email confirmations required on sign up. Auto confirm must stay off.
- Password HIBP check on. Minimum length 8. Rate limit for auth emails set to the project's expected volume, not left at the default 2 per hour.
- Site URL matches the deployed origin so email templates render correct links.

If any of these change, revisit VERIFICATION.md before treating the app as safe to invite users into.

## Distress detection boundaries

The legal-deadline matcher in `src/lib/distress.ts` is deliberately narrow and deliberately ephemeral. Three boundaries a reviewer can check by reading the code:

- In-memory only. The signal is a module-level variable, cleared on kit change and on upload error. It is never assigned into `store.bill`, `store.answers`, `SavedPlan`, or any field serialized by `src/lib/persistence.ts`.
- Not in the approved cards array. The `DistressPhase` is a route between BRIEF and WORK; `submitBrief` in `Run.tsx` returns early without touching the plan. It is not recorded as a decision.
- Not in outbound request bodies. `runs.ts` sends only monotonic session fields to `/api/r`. `agent-cards`, `travel-search`, and `places-verify` accept `briefAnswers` and `profile` shapes that carry no distress key; a grep for `distress` in those files returns zero hits.

## Paywall scaffolding: what is safe to add later

Tables `projects`, `cost_samples`, and the columns `plans.project_id`, `plans.entitlement_snapshot`, `plans.data_provenance` are in place. When entitlements, purchases, and webhook rows are added:

- `entitlements` and `purchases` must have RLS on with owner-scoped SELECT and zero client INSERT or UPDATE policies. Writes come from a verified Stripe webhook only.
- `stripe_webhook_events` must be keyed on the Stripe `event.id` with a unique constraint to make replay a no-op.
- The webhook handler must verify `Stripe-Signature` with the endpoint secret before any DB write and use the service role client, not the publishable key. Under `src/routes/api/public/*`, which is unauthenticated by design.
- The single call site remains `checkEntitlement` in `src/lib/live/entitlement.server.ts`. Do not add a second one. Callers pass `projectId` and `userId`; the DB function decides.
- `plans.entitlement_snapshot` and `plans.data_provenance` must be written at plan-create time and never overwritten. A verified plan stays verified when the user's Pass lapses; a scripted plan stays scripted after the user activates a Pass.

## Run instrument

`public.runs` has RLS enabled with zero policies and no anon or authenticated grants. Writes come only from `/api/r`, which uses the service role client server-side. The client library in `src/lib/runs.ts` sends only monotonic counters, kit slug, referrer host, device class, and a session id kept in `sessionStorage`. It does not send IPs, cookies, fingerprints, or plan contents.