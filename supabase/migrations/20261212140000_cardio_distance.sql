-- Cardio dans la séance : distance facultative d'un bloc (km). La durée reste dans reps (minutes).
-- Colonne ajoutée, nullable : aucune donnée existante n'est modifiée.
alter table public.workout_set_logs
  add column if not exists distance_km numeric
  check (distance_km is null or (distance_km >= 0 and distance_km <= 300));
