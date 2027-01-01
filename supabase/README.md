# Supabase

> **Local only.** `config.jsonc` configures the local stack used by `supabase db start` / `supabase test db` (CI's database tests). It is **not** the hosted project's config: never run `supabase config push` or `supabase link` + push from here, or these local defaults could overwrite the dev/production Auth settings. Change hosted settings in the Supabase dashboard.

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.
