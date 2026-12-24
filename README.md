# Day bucket

Log where your 24 hours went, then compare the day with your ideal one.

Live: https://shrey120.github.io/day-bucket/

- `index.html`: the whole interface, plain HTML, CSS and JavaScript with no build step
- `store.js`: sign-in and saving, through Supabase
- `supabase.js`: supabase-js 2.49.4, unmodified (MIT)
- `supabase/migrations/`: the two tables and their row level security

Data is kept in the `taskstreak` Supabase project, in `bucket_days` and `bucket_settings`. Each account can only read and write its own rows. GitHub Pages serves the `main` branch, so a push goes live.
