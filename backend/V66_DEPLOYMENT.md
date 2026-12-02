# V66 deployment order
1. Back up the production Supabase database. Confirm it is the project configured in Cloudflare. Do not share credentials.
2. In Supabase SQL Editor, run `backend/supabase/migrations/20261202020000_banner_reviews_repair_v66.sql`. Stop if any error appears; do not run unrelated schema resets. This additive repair covers existing banner/review tables, not fresh installations or photo storage setup.
3. In Supabase Edge Functions, open the existing `demo-payment-kit` function and replace its index.ts with `backend/supabase/functions/demo-payment-kit/index.ts`. Deploy updates. Keep existing secrets and authentication settings unchanged.
4. Commit changed source files to the existing GitHub repository and deploy Cloudflare. Do not overwrite unrelated production settings.
5. Hard refresh admin. Test desktop and mobile alignment for each banner section, reopen after save, and check storefront. Test Reviews refresh, moderation and approved-only storefront visibility with a test review. No production verification performed here.
