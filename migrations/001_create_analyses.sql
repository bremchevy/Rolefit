create table if not exists analyses (
  id text primary key,
  session_id text not null,
  created_at timestamptz not null default now(),
  preset_id text,
  job_title text not null,
  overall_score integer not null,
  verdict text not null,
  resume_hash text not null,
  jd_hash text not null,
  resume_text text not null,
  jd_text text not null,
  report jsonb not null
);

create index if not exists analyses_session_created_idx
  on analyses (session_id, created_at desc);
