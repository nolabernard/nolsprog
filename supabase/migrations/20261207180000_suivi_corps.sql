-- STEROID — suivi du corps : poids et 3 photos (face, côté, dos) par date, rappel photo par appareil.
-- Migration additive. Photos dans un espace de stockage privé : chaque compte n'accède qu'à son dossier <user_id>/.

create table if not exists public.body_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  taken_on date not null,
  weight numeric(4,1) check (weight is null or weight between 30 and 300),
  front_path text check (front_path is null or (length(front_path) <= 200 and front_path like user_id::text || '/%')),
  side_path text check (side_path is null or (length(side_path) <= 200 and side_path like user_id::text || '/%')),
  back_path text check (back_path is null or (length(back_path) <= 200 and back_path like user_id::text || '/%')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, taken_on)
);
alter table public.body_checkins enable row level security;
create policy "body_checkins_select_own" on public.body_checkins for select to authenticated using ((select auth.uid()) = user_id);
create policy "body_checkins_insert_own" on public.body_checkins for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "body_checkins_update_own" on public.body_checkins for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "body_checkins_delete_own" on public.body_checkins for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on table public.body_checkins from anon;
revoke truncate, references, trigger on table public.body_checkins from authenticated;
create trigger body_checkins_updated_at before update on public.body_checkins for each row execute function public.steroid_touch_updated_at();

-- Stockage privé des photos (JPEG réduits côté app, 2 Mo au plus).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('body-photos', 'body-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;
create policy "body_photos_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "body_photos_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "body_photos_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "body_photos_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'body-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Rappel photo (par appareil), indépendant du rappel de séance. photo_day null = pas de rappel photo.
alter table public.push_subscriptions
  add column if not exists photo_day smallint check (photo_day between 0 and 6),
  add column if not exists photo_hour smallint not null default 7 check (photo_hour between 0 and 23),
  add column if not exists photo_minute smallint not null default 30 check (photo_minute in (0, 15, 30, 45)),
  add column if not exists photo_last_sent_on date;
