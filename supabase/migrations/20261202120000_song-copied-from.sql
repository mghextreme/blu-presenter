alter table public.songs
  add column "copiedFromId" integer references public.songs (id) on delete set null,
  add column "copiedAt" timestamp;

create index songs_copied_from_id_idx on public.songs ("copiedFromId");
