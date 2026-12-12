-- Optional read-only check; requires existing V65 banner migration.
SELECT id, image_settings -> 'desktop' AS desktop_image_settings
FROM public.banners;
