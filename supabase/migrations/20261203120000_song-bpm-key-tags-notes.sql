alter table public.songs
  add column "bpm" smallint,
  add column "musicalKey" varchar(4),
  add column "tags" text[] not null default '{}',
  add column "notes" text;

create index songs_org_id_idx on public.songs ("orgId");
create index songs_tags_idx on public.songs using gin ("tags");
