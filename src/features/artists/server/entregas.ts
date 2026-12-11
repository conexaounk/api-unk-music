import { z } from "zod";
import { ApiError, handleApi, json, requireIntakeAdmin } from "./worker";
import { hojeEmSaoPaulo } from "./ritmo";
import { resumirEntregas, type ContagemRow, type CotaRow } from "./resumo";
import type { ArtistWorkerEnv } from "./types";

const uuid = z.string().uuid();

/** GET /api/artist-deliveries/summary?intake_id=… — contador de entregas do artista. */
export async function getArtistDeliverySummary(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    const intakeId = new URL(request.url).searchParams.get("intake_id");
    if (!intakeId || !uuid.safeParse(intakeId).success)
      throw new ApiError("Informe o cadastro do artista.", 400);
    const artist = await env.DB.prepare(
      "SELECT 1 AS present FROM cadastros_artistas WHERE id = ?",
    )
      .bind(intakeId)
      .first<{ present: number }>();
    if (!artist) throw new ApiError("Cadastro de artista não encontrado.", 404);

    const [cotas, contagens] = await Promise.all([
      env.DB.prepare(
        `SELECT id, contrato_id, tipo, rotulo, quantidade, periodo, inicia_em,
                termina_em, inicio_entregas_em, observacao
           FROM cotas_entrega_artista
          WHERE cadastro_artista_id = ?
          ORDER BY inicia_em DESC, criado_em DESC`,
      )
        .bind(intakeId)
        .all<CotaRow>(),
      env.DB.prepare(
        `SELECT cota_id, situacao, fora_do_escopo, COUNT(*) AS total
           FROM entregas_artista
          WHERE cadastro_artista_id = ?
          GROUP BY cota_id, situacao, fora_do_escopo`,
      )
        .bind(intakeId)
        .all<ContagemRow>(),
    ]);
    if (!cotas.success || !contagens.success)
      throw new Error("Não foi possível carregar o contador de entregas.");

    return json(
      resumirEntregas(cotas.results, contagens.results, hojeEmSaoPaulo()),
    );
  });
}
