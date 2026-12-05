-- Suppression de compte : efface aussi les copies de la sauvegarde du 24/11/2026 (schéma non exposé).
-- Appelable seulement par le serveur (service_role), jamais par un compte.
create or replace function public.delete_user_backup(uid uuid) returns void
language sql security definer set search_path = '' as $$
  delete from backup_20261124.workout_set_logs where user_id = uid;
  delete from backup_20261124.workout_exercises where user_id = uid;
  delete from backup_20261124.workouts where user_id = uid;
$$;
revoke all on function public.delete_user_backup(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_backup(uuid) to service_role;
