-- Tables V2 : les comptes connectés n'ont besoin que de lire, ajouter, modifier et supprimer leurs propres lignes (RLS).
-- TRUNCATE ignore la RLS ; REFERENCES et TRIGGER ne servent pas à l'app. Même niveau que les tables V1 (voir harden_public_table_privileges).
-- Aucune donnée modifiée.
revoke truncate, references, trigger on table
  public.cycles, public.cycle_sessions, public.cycle_exercises, public.cycle_cardio,
  public.workouts, public.workout_exercises, public.workout_set_logs, public.cardio_logs,
  public.user_exercises
from authenticated, anon;
