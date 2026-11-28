create table if not exists post_rate_limits (
  key text primary key,
  timestamps bigint[] not null default '{}',
  updated_at timestamptz not null default now()
);

create index if not exists post_rate_limits_updated_at_idx on post_rate_limits (updated_at);
