// Test-only: creates real confirmed users via the Supabase Admin API,
// runs cross-user RLS isolation probes, and cleans up in a finally block.
// NEVER imported from the client bundle. Run with:
//   node scripts/auth-e2e.mjs
// Requires env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_PUBLISHABLE_KEY

import { createClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!URL || !SERVICE || !ANON) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_PUBLISHABLE_KEY");
  process.exit(2);
}

// Some deployments issue new-style sb_* keys that are not JWTs; the JS
// client sends them as apikey correctly, but strips a duplicate Authorization
// bearer via our own fetch. Match the pattern used in client.server.ts.
function makeFetch(key) {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    if ((key.startsWith("sb_publishable_") || key.startsWith("sb_secret_")) &&
        headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

const admin = createClient(URL, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: makeFetch(SERVICE) },
});

function anonClient() {
  return createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: makeFetch(ANON) },
  });
}

const stamp = Date.now();
const emails = {
  a: `cp-test-a-${stamp}@example.invalid`,
  b: `cp-test-b-${stamp}@example.invalid`,
  c: `cp-test-c-${stamp}@example.invalid`,
};
const PW_A = "correct-horse-battery-A1";
const PW_B = "correct-horse-battery-B1";

const created = [];
const results = { ok: [], fail: [] };
function log(label, detail) {
  const line = `  ${label}: ${detail}`;
  console.log(line);
  return line;
}
function pass(label, detail = "") { results.ok.push({ label, detail }); log("PASS", `${label} ${detail}`.trim()); }
function fail(label, detail = "") { results.fail.push({ label, detail }); log("FAIL", `${label} ${detail}`.trim()); }

async function createConfirmed(email, password) {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`createUser(${email}): ${error.message}`);
  created.push(data.user.id);
  return data.user;
}
async function createUnconfirmed(email, password) {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: false });
  if (error) throw new Error(`createUnconfirmed(${email}): ${error.message}`);
  created.push(data.user.id);
  return data.user;
}

async function signIn(email, password) {
  const c = anonClient();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`signIn(${email}): ${error.message}`);
  return { client: c, user: data.user };
}

async function insertSeedRow(client, userId, tag) {
  const plan = {
    user_id: userId,
    kit_key: `test_${tag}`,
    kit_name: `Test ${tag}`,
    title: `Plan ${tag}`,
    approved: [{ step: 1, choice: "seed" }],
    answers: { seed: true },
  };
  const p = await client.from("plans").insert(plan).select("id").single();
  if (p.error) throw new Error(`insert plan(${tag}): ${p.error.message}`);
  const kit = { user_id: userId, name: `Kit ${tag}`, steps: [{ id: 1 }] };
  const k = await client.from("custom_kits").insert(kit).select("id").single();
  if (k.error) throw new Error(`insert kit(${tag}): ${k.error.message}`);
  return { planId: p.data.id, kitId: k.data.id, profileId: userId };
}

function describe(res) {
  if (res.error) return `error: ${res.error.code || ""} ${res.error.message}`;
  if (Array.isArray(res.data)) return `rows: ${res.data.length}`;
  return `data: ${JSON.stringify(res.data)}`;
}

async function crossUserProbe(attackerLabel, attackerClient, victimIds) {
  // Nine attempts: {plans, custom_kits, profiles} x {select, update, delete}
  const attempts = [];
  const cases = [
    ["plans", "id", victimIds.planId, { title: "PWNED" }],
    ["custom_kits", "id", victimIds.kitId, { name: "PWNED" }],
    ["profiles", "id", victimIds.profileId, { display_name: "PWNED" }],
  ];
  for (const [table, keyCol, id, patch] of cases) {
    const sel = await attackerClient.from(table).select("*").eq(keyCol, id);
    attempts.push({ op: `SELECT ${table}`, result: describe(sel) });
    const upd = await attackerClient.from(table).update(patch).eq(keyCol, id).select("*");
    attempts.push({ op: `UPDATE ${table}`, result: describe(upd) });
    const del = await attackerClient.from(table).delete().eq(keyCol, id).select("*");
    attempts.push({ op: `DELETE ${table}`, result: describe(del) });
  }
  console.log(`\n[${attackerLabel} attacking victim]`);
  for (const a of attempts) console.log(`  ${a.op.padEnd(22)} -> ${a.result}`);
  return attempts;
}

async function verifyStillIntact(label, ids, expected) {
  // Use service role to read the actual current rows.
  const p = await admin.from("plans").select("title").eq("id", ids.planId).maybeSingle();
  const k = await admin.from("custom_kits").select("name").eq("id", ids.kitId).maybeSingle();
  const pr = await admin.from("profiles").select("display_name").eq("id", ids.profileId).maybeSingle();
  const okPlan = p.data?.title === expected.title;
  const okKit = k.data?.name === expected.kitName;
  // display_name may be null initially and we did not seed it.
  const okProfile = pr.data?.display_name === expected.displayName;
  if (okPlan && okKit && okProfile) pass(`${label} rows unchanged after attack`);
  else fail(`${label} rows changed`, `plan=${p.data?.title} kit=${k.data?.name} profile=${pr.data?.display_name}`);
}

async function testFailureSentences() {
  console.log("\n[Failure sentences]");
  // Wrong password
  {
    const c = anonClient();
    const { error } = await c.auth.signInWithPassword({ email: emails.a, password: "wrong-password" });
    log("wrong-password", error?.message || "(no error)");
  }
  // Unconfirmed email at sign in: user C.
  {
    const c = anonClient();
    const { error } = await c.auth.signInWithPassword({ email: emails.c, password: PW_A });
    log("unconfirmed", error?.message || "(no error)");
  }
  // Duplicate signup on an existing address.
  {
    const c = anonClient();
    const { error } = await c.auth.signUp({ email: emails.a, password: PW_A });
    log("duplicate-signup", error?.message || "(no error, response is opaque as designed)");
  }
  // Short password on signup.
  {
    const c = anonClient();
    const { error } = await c.auth.signUp({ email: `cp-short-${stamp}@example.invalid`, password: "abc" });
    log("short-password", error?.message || "(no error)");
  }
  // Mismatched confirm field is a client-only check; verified in code review, not through the API.
  log("mismatched-confirm", "client-only check in CreateForm; API accepts server password directly");
}

async function main() {
  console.log("== Auth E2E ==");
  console.log("Users:", emails);

  await createConfirmed(emails.a, PW_A);
  await createConfirmed(emails.b, PW_B);
  await createUnconfirmed(emails.c, PW_A);

  const A = await signIn(emails.a, PW_A);
  const B = await signIn(emails.b, PW_B);
  pass("sign-in A"); pass("sign-in B");

  const aIds = await insertSeedRow(A.client, A.user.id, "A");
  const bIds = await insertSeedRow(B.client, B.user.id, "B");
  pass("A seeded", `plan=${aIds.planId} kit=${aIds.kitId}`);
  pass("B seeded", `plan=${bIds.planId} kit=${bIds.kitId}`);

  // Baseline own-read must work.
  {
    const own = await A.client.from("plans").select("id").eq("id", aIds.planId);
    if (own.data?.length === 1) pass("A reads own plan"); else fail("A reads own plan", describe(own));
  }

  const aAttack = await crossUserProbe("A", A.client, bIds);
  const bAttack = await crossUserProbe("B", B.client, aIds);

  // All nine SELECTs should return 0 rows; UPDATE/DELETE should return 0 rows.
  // Under RLS, PostgREST returns { data: [], error: null } for filtered rows.
  const summarize = (label, attempts) => {
    let leaks = 0;
    for (const a of attempts) {
      // Any success with data.length > 0 = leak.
      const m = a.result.match(/rows: (\d+)/);
      if (m && Number(m[1]) > 0) leaks++;
    }
    if (leaks === 0) pass(`${label} nine-attempt isolation`);
    else fail(`${label} nine-attempt isolation`, `${leaks} leaks`);
  };
  summarize("A->B", aAttack);
  summarize("B->A", bAttack);

  await verifyStillIntact("B", bIds, { title: "Plan B", kitName: "Kit B", displayName: null });
  await verifyStillIntact("A", aIds, { title: "Plan A", kitName: "Kit A", displayName: null });

  // Password change: use admin to change A's password; sign in with new and confirm old fails.
  {
    const NEW = "new-horse-battery-A2";
    await admin.auth.admin.updateUserById(A.user.id, { password: NEW });
    const oldTry = await anonClient().auth.signInWithPassword({ email: emails.a, password: PW_A });
    if (oldTry.error) pass("old password rejected", oldTry.error.message);
    else fail("old password still works");
    const newTry = await anonClient().auth.signInWithPassword({ email: emails.a, password: NEW });
    if (!newTry.error) pass("new password works");
    else fail("new password rejected", newTry.error.message);
  }

  // Account deletion: rows cascade.
  {
    const uid = A.user.id;
    const del = await admin.auth.admin.deleteUser(uid);
    if (del.error) fail("delete A", del.error.message);
    else pass("delete A");
    const remaining = await admin.from("plans").select("id").eq("user_id", uid);
    const remainingK = await admin.from("custom_kits").select("id").eq("user_id", uid);
    const remainingP = await admin.from("profiles").select("id").eq("id", uid);
    if ((remaining.data?.length ?? 0) === 0 && (remainingK.data?.length ?? 0) === 0 && (remainingP.data?.length ?? 0) === 0) {
      pass("cascade delete removed all rows for A");
    } else {
      fail("cascade delete leftovers", `plans=${remaining.data?.length} kits=${remainingK.data?.length} profiles=${remainingP.data?.length}`);
    }
    // A already deleted; drop from cleanup list.
    const idx = created.indexOf(uid);
    if (idx >= 0) created.splice(idx, 1);
  }

  await testFailureSentences();
}

async function cleanup() {
  for (const id of created) {
    try { await admin.auth.admin.deleteUser(id); } catch (e) { console.error("cleanup failed for", id, e?.message); }
  }
}

let exitCode = 0;
try {
  await main();
} catch (e) {
  console.error("FATAL:", e?.stack || e);
  exitCode = 1;
} finally {
  await cleanup();
  console.log("\n== Summary ==");
  console.log(`pass: ${results.ok.length}  fail: ${results.fail.length}`);
  if (results.fail.length) {
    for (const f of results.fail) console.log(`  FAIL: ${f.label} ${f.detail}`);
    exitCode = 1;
  }
  process.exit(exitCode);
}