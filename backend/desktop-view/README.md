# Desktop presentation settings

Device-specific backend settings belong here. The current banner alignment migration already stores `desktop` values in `public.banners.image_settings`. Run the optional read-only audit only in the correct Supabase project, after the existing V65 migration. No schema changes or writes are performed. Shared OTP, payments, catalog, admin authorization and migrations remain at their existing paths.
