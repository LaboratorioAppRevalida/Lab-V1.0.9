import { supabase } from "@/lib/supabase";

export type RatingResult = {
  ok: boolean;
  newAvg: number | null;
};

/**
 * Submete uma avaliação de 0-5 estrelas para um parceiro de estação.
 *
 * SECURITY NOTE: This function previously performed three raw client-side
 * mutations (upsert session_ratings, select all ratings, update profiles).
 * The profiles UPDATE was blocked by the profiles_update_own_secure RLS policy
 * (migration 009) which restricts users to updating only their own row.
 *
 * It now calls the SECURITY DEFINER RPC fn_submit_peer_rating which executes
 * all three operations server-side, bypassing RLS safely under controlled
 * conditions (auth check + self-rating guard + 0-5 clamp).
 */
export async function submitRating(
  sessionId: string,
  raterId: string,
  ratedId: string,
  rating: number,
): Promise<RatingResult> {
  const clampedRating = Math.min(5, Math.max(0, Math.round(rating)));

  const { data, error } = await supabase.rpc("fn_submit_peer_rating", {
    p_session_id: sessionId,
    p_rated_id:   ratedId,
    p_rating:     clampedRating,
  });

  if (error) {
    console.warn("[ratingService] submitRating RPC error:", error.message);
    return { ok: false, newAvg: null };
  }

  const result = data as { ok: boolean; newAvg: number | null } | null;
  if (!result?.ok) {
    return { ok: false, newAvg: null };
  }

  return { ok: true, newAvg: result.newAvg ?? null };
}

/**
 * Busca a média de avaliação de um usuário.
 */
export async function fetchUserAvgRating(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from("profiles")
    .select("avg_rating")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return 0;
  return (data.avg_rating as number | null) ?? 0;
}

/**
 * Busca avg_rating de múltiplos usuários em lote (usado em UsuariosLista).
 */
export async function fetchBatchRatings(
  userIds: string[],
): Promise<Record<string, number>> {
  if (userIds.length === 0) return {};
  const { data, error } = await supabase
    .from("profiles")
    .select("id, avg_rating")
    .in("id", userIds);

  if (error || !data) return {};
  const result: Record<string, number> = {};
  for (const row of data as { id: string; avg_rating: number | null }[]) {
    result[row.id] = row.avg_rating ?? 0;
  }
  return result;
}
