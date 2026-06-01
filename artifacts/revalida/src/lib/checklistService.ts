import { supabase } from "@/lib/supabase";
import type { Checklist, ChecklistSummary, ImpressoItem, PepBlock } from "@/lib/checklistStorage";

// ── Internal DB row types ────────────────────────────────────────────────────

/** Full row shape — used for admin CRUD and training detail fetch. */
type DbChecklist = {
  id: string;
  user_id: string;
  title: string;
  grande_area: string;
  subarea: string;
  cenario_atuacao: string;
  descricao_caso: string;
  tarefas: string;
  impressos: ImpressoItem[];
  roteiro_paciente: string;
  pep_blocks: PepBlock[];
  created_at: string;
  updated_at: string;
};

/**
 * Catalog row shape — lightweight subset for listing/filtering.
 * Heavy fields (descricao_caso, tarefas, roteiro_paciente, impressos) are
 * intentionally excluded from the query. pep_blocks is fetched only to derive
 * the block count; the content is discarded in the mapper.
 */
type DbChecklistCatalogRow = {
  id: string;
  title: string;
  grande_area: string;
  subarea: string;
  cenario_atuacao: string;
  pep_blocks: unknown[] | null;
  created_at: string;
  updated_at: string;
};

// ── Mappers ──────────────────────────────────────────────────────────────────

function toChecklist(row: DbChecklist): Checklist {
  return {
    id: row.id,
    title: row.title,
    grandeArea: row.grande_area,
    subarea: row.subarea,
    cenarioAtuacao: row.cenario_atuacao,
    descricaoCaso: row.descricao_caso,
    tarefas: row.tarefas,
    impressos: (row.impressos as ImpressoItem[]) ?? [],
    roteiroPaciente: row.roteiro_paciente,
    pepBlocks: (row.pep_blocks as PepBlock[]) ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDbPayload(cl: Checklist, userId: string) {
  return {
    user_id: userId,
    title: cl.title.trim() || "Checklist sem título",
    grande_area: cl.grandeArea,
    subarea: cl.subarea,
    cenario_atuacao: cl.cenarioAtuacao,
    descricao_caso: cl.descricaoCaso,
    tarefas: cl.tarefas,
    impressos: cl.impressos,
    roteiro_paciente: cl.roteiroPaciente,
    pep_blocks: cl.pepBlocks,
  };
}

// ── Catalog (lightweight listing) ────────────────────────────────────────────

/**
 * Returns a lightweight summary list for the station catalog UI.
 *
 * Security/performance split: only the columns needed for card rendering are
 * requested. Heavy exam-content fields are intentionally omitted:
 *   · descricao_caso   — full case scenario text
 *   · tarefas          — itemised answer keys / task list
 *   · roteiro_paciente — actor/patient script (cheat-sheet risk)
 *   · impressos        — printed materials with full conteudo
 *
 * pep_blocks is fetched solely to derive the count shown on cards; the block
 * content (including scoring texts) is discarded in the mapper and never stored
 * in React state. Full details are fetched by fetchChecklistDetailsForTraining()
 * only when the user confirms station selection.
 */
export async function listChecklistCatalog(): Promise<ChecklistSummary[]> {
  const { data, error } = await supabase
    .from("checklists")
    .select("id, title, grande_area, subarea, cenario_atuacao, pep_blocks, created_at, updated_at")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data as DbChecklistCatalogRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    grandeArea: row.grande_area,
    subarea: row.subarea,
    cenarioAtuacao: row.cenario_atuacao,
    // Only the array length matters here; block texts are never stored
    pepBlockCount: Array.isArray(row.pep_blocks) ? row.pep_blocks.length : 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

// ── Detail fetch (deferred — only on station start) ──────────────────────────

/**
 * Fetches the complete station dataset for a single checklist.
 *
 * Called exactly once per session, immediately before the countdown begins,
 * after the user has confirmed their station selection on the config screen.
 * This ensures heavy exam content (case scenario, actor script, PEP texts,
 * printed materials) is never present in the browser until the station is
 * actively running — students cannot inspect network payloads to preview
 * exam content during the station selection flow.
 */
export async function fetchChecklistDetailsForTraining(
  id: string,
): Promise<Checklist | null> {
  const { data, error } = await supabase
    .from("checklists")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // not found
    throw new Error(error.message);
  }
  return toChecklist(data as DbChecklist);
}

// ── Admin CRUD (full data — not used in student catalog) ─────────────────────

/** Lista todos os checklists com dados completos — uso exclusivo do painel admin. */
export async function listAllChecklists(): Promise<Checklist[]> {
  const { data, error } = await supabase
    .from("checklists")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as DbChecklist[]).map(toChecklist);
}

/** Busca um checklist por ID. */
export async function getChecklistById(id: string): Promise<Checklist | null> {
  const { data, error } = await supabase
    .from("checklists")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // not found
    throw new Error(error.message);
  }
  return toChecklist(data as DbChecklist);
}

/** Cria um checklist novo. */
export async function createChecklist(
  userId: string,
  cl: Checklist,
): Promise<Checklist> {
  const { data, error } = await supabase
    .from("checklists")
    .insert({ id: cl.id || undefined, ...toDbPayload(cl, userId) })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return toChecklist(data as DbChecklist);
}

/** Atualiza um checklist existente. */
export async function updateChecklist(
  id: string,
  userId: string,
  cl: Checklist,
): Promise<Checklist> {
  const { data, error } = await supabase
    .from("checklists")
    .update(toDbPayload(cl, userId))
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return toChecklist(data as DbChecklist);
}

/** Exclui um checklist. Só o dono pode excluir. */
export async function deleteChecklistById(
  id: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase
    .from("checklists")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
