# ADR 0001: modular monolith with an isolated demo adapter

Accepted: 2026-12-26. One TypeScript deployment minimizes operational work. Feature domains are framework-independent; external boundaries use typed adapters. Production uses Supabase user sessions and relational PostgreSQL constraints. A synthetic-only demo uses an ephemeral in-process repository, sharing application services. It is not production storage and does not promise persistence across restarts or multiple instances. Provider integrations remain optional to keep the core financial flow available during outages.
