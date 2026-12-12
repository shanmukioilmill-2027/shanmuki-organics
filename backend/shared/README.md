# Shared backend

Existing authoritative SQL migrations, schemas and Edge Functions remain under `../supabase/` and `../schemas/`. Cloudflare API endpoints remain in the root worker. No duplicated authentication, database or payment backend is introduced.
