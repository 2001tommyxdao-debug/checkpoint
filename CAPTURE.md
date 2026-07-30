# Checkpoint source capture

Snapshot of the Lovable project (c77e8731) taken 2026-07-28, 168 of 169 files.

- The only file not captured is public/favicon.ico (binary, could not transfer byte for byte). Drop any .ico in public/ to replace it.
- bun.lock is included, so `bun install` reproduces the exact dependency tree. `npm install` also works if you prefer, it will just regenerate its own lockfile.
- .env contains only the Supabase URL and publishable key, which are public by design. Real secrets (ANTHROPIC_API_KEY, SUPABASE_SERVICE_ROLE_KEY) live in the Lovable Supabase secrets panel and are NOT in this repo. To run live mode locally you would set them as environment variables yourself and never commit them.
- To run: `bun install` then `bun run dev` (TanStack Start + Vite).
- supabase/migrations/ holds the full database schema including RLS policies, so the backend is reproducible on any fresh Supabase project.

This copy is a working duplicate for experiments. The Lovable project remains the source of truth until we decide otherwise.
