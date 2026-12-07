// STEROID — suppression du compte de l'utilisateur connecté (exigée par l'App Store et Google Play).
// POST + Authorization: Bearer <jeton utilisateur> + { confirm: "SUPPRIMER" }.
// Toutes les données du compte sont effacées par cascade (clés étrangères sur auth.users), plus les copies de la sauvegarde
// et les photos du suivi du corps (espace de stockage privé).
// Aucun secret dans le dépôt : la clé de service est fournie par Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://nolabernard.github.io", "capacitor://localhost", "https://localhost"];
const corsFor = (origin: string | null): Record<string, string> => ({ "Access-Control-Allow-Origin": ORIGINS.includes(origin ?? "") ? origin! : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null);
  if (req.method !== "POST") return json({ error: "Méthode non prise en charge." }, 405);
  try {
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!u?.user) return json({ error: "Connexion requise." }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.confirm !== "SUPPRIMER") return json({ error: "Confirmation manquante." }, 400);
    const uid = u.user.id;
    // Alertes de repos en attente pour ses appareils.
    const { data: subs } = await db.from("push_subscriptions").select("id").eq("user_id", uid);
    for (const s of subs || []) await db.from("push_config").delete().eq("key", "rest:" + s.id);
    // Photos du suivi du corps : <uid>/<date>/<pose>.jpg dans l'espace privé (les lignes partent par cascade).
    const bucket = db.storage.from("body-photos");
    const { data: days, error: le } = await bucket.list(uid, { limit: 1000 });
    if (le) throw le;
    for (const d of days || []) {
      const { data: files } = await bucket.list(uid + "/" + d.name, { limit: 100 });
      const paths = (files || []).map(f => uid + "/" + d.name + "/" + f.name);
      if (paths.length) { const { error: re } = await bucket.remove(paths); if (re) throw re; }
    }
    const { error: be } = await db.rpc("delete_user_backup", { uid });
    if (be) throw be;
    const { error } = await db.auth.admin.deleteUser(uid);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: "Suppression impossible pour le moment. Réessaie plus tard." }, 500);
  }
}

Deno.serve(async (req) => {
  const res = await handle(req);
  for (const [k, v] of Object.entries(corsFor(req.headers.get("origin")))) res.headers.set(k, v);
  return res;
});
