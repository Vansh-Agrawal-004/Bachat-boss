# Supabase migration history after a manual SQL setup

The production app's original migration was applied manually in the SQL editor. The Supabase GitHub integration is now reporting `relation "workspaces" already exists` while attempting that same migration again. The application CI and Vercel deployment passed; this separate integration warning does not invalidate the hosted application checks.

Do not reset the database, delete tables, rerun the baseline, or rewrite the applied migration to hide the duplicate relation. An owner with database access should first compare migration history with the actual schema, then mark the already-applied version as applied using Supabase's supported repair command.

From an authenticated Supabase CLI, linked to the correct project:

```sh
npx --yes supabase@latest migration list --remote
npx --yes supabase@latest migration repair --status applied 202612260001 --remote
```

The owner must verify the target project and that `202612260001_workspace.sql` is fully applied before confirming the repair. The repair updates migration tracking; it does not execute or revert the application's schema SQL. Rerun/recreate the affected preview check afterward and confirm it is green. Do not pass database passwords in command-line arguments or put administrative keys in the web app.

The developer's available dashboard session is not authenticated for this administrative operation, so no remote migration metadata was changed during final packaging. This is separate from the user-confirmed production authentication and the passing hosted app tests.

Official procedure: https://supabase.com/docs/guides/deployment/database-migrations
