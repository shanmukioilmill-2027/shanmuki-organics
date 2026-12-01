# V37 — fonts setup (Tamil / English / rupee)

This ZIP includes source code and the two user-supplied SVG icons only. **No font binaries** are redistributed here.

1. From your uploaded **Web Fonts.zip**, copy the following files from `Web Fonts/Poppins/` to your project at `frontend/assets/fonts/Poppins/`:
   - `Poppins-Regular.woff2`
   - `Poppins-Medium.woff2`
   - `Poppins-SemiBold.woff2`
   - `Poppins-Bold.woff2`
   - `Poppins-ExtraBold.woff2`
2. From your uploaded `IndianRupeeFont-3w4Z.ttf`, place the original file at `frontend/assets/fonts/IndianRupeeFont-3w4Z.ttf`. The **Product Card** uses its mapped glyph on successful load and falls back to ordinary `₹` until it loads. Other pages continue showing normal Unicode `₹` so they remain readable.
3. The uploaded `Tam-Tamil197 Bold.ttf` **cannot** be used directly for Unicode Tamil text: its cmap has **zero Unicode Tamil letters**. Tamil text therefore continues using Noto Sans Tamil. To apply one Tamil font throughout the site without corrupting text, provide a **Unicode Tamil font** (TTF/OTF or WOFF/WOFF2 with U+0B80–U+0BFF coverage).
4. Replace the modified files at their matching repository paths and deploy Cloudflare. Font assets must be copied by you separately from your own original uploads.

Existing product data, image hover, cart, admin data, Supabase and credentials are untouched.
