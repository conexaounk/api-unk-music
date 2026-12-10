import { z } from "zod";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  readJson,
  requireIntakeAdmin,
} from "./worker";
import type { ArtistWorkerEnv } from "./types";

const activationSchema = z.object({
  artist_user_id: z.string().uuid(),
  paid_amount: z.number().finite().positive(),
  paid_at: z.string().datetime(),
  payment_method: z.string().trim().min(1).max(100),
  payment_reference: z.string().trim().min(1).max(500),
  proposal_id: z.string().uuid(),
  starts_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function activateArtistContract(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const adminId = await requireIntakeAdmin(request, env);
    const input = await readJson(request);
    if (!isRecord(input)) throw new ApiError("Corpo JSON inválido.", 400);
    const parsed = activationSchema.safeParse(input);
    if (!parsed.success)
      throw new ApiError("Revise os dados do pagamento e do contrato.", 400);

    const proposal = await env.DB.prepare(
      `SELECT p.id, p.solicitacao_id, p.titulo, p.escopo, p.valor_total, p.situacao,
              r.cadastro_origem_id, r.usuario_artista_id
         FROM propostas_servico_artistico p
         JOIN solicitacoes_servico_artistico r ON r.id = p.solicitacao_id
        WHERE p.id = ?`,
    )
      .bind(parsed.data.proposal_id)
      .first<{
        id: string;
        solicitacao_id: string;
        titulo: string;
        escopo: string | null;
        valor_total: number | null;
        situacao: string | null;
        cadastro_origem_id: string | null;
        usuario_artista_id: string | null;
      }>();

    if (!proposal || proposal.situacao !== "Aceita") {
      throw new ApiError(
        "A proposta precisa estar aceita antes da ativação.",
        409,
      );
    }
    if (proposal.usuario_artista_id !== parsed.data.artist_user_id) {
      throw new ApiError(
        "O usuário do contrato não corresponde à proposta.",
        409,
      );
    }
    if (!proposal.cadastro_origem_id) {
      throw new ApiError(
        "A proposta não possui cadastro de artista vinculado.",
        409,
      );
    }
    if (
      proposal.valor_total !== null &&
      parsed.data.paid_amount > proposal.valor_total
    ) {
      throw new ApiError(
        "O valor pago não pode ser maior que o total da proposta.",
        400,
      );
    }

    const existing = await env.DB.prepare(
      "SELECT id FROM contratos_artistas_unk WHERE proposta_id = ?",
    )
      .bind(proposal.id)
      .first<{ id: string }>();
    if (existing)
      throw new ApiError("Esta proposta já possui um contrato.", 409);

    const now = new Date().toISOString();
    const projectId = crypto.randomUUID();
    const contractId = crypto.randomUUID();
    const scope = proposal.escopo ?? "{}";
    let portalModules: string[] = [];
    try {
      const parsedScope: unknown = JSON.parse(scope);
      if (
        parsedScope &&
        typeof parsedScope === "object" &&
        !Array.isArray(parsedScope)
      ) {
        const selected = (parsedScope as Record<string, unknown>)
          .portal_modules;
        const allowed = new Set([
          "branding",
          "tasks",
          "studio",
          "social",
          "evolution",
          "agenda",
        ]);
        if (Array.isArray(selected)) {
          portalModules = [
            ...new Set(
              selected.filter(
                (module): module is string =>
                  typeof module === "string" && allowed.has(module),
              ),
            ),
          ];
        }
      }
    } catch {
      throw new ApiError("O escopo da proposta contém dados inválidos.", 409);
    }
    const total = Number(proposal.valor_total ?? parsed.data.paid_amount);

    const results = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO projetos_servico_artistico
           (id, proposta_id, solicitacao_id, usuario_artista_id, escopo, titulo, valor_acordado, situacao, data_inicio, criado_em, atualizado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'ativo', ?, ?, ?)`,
      ).bind(
        projectId,
        proposal.id,
        proposal.solicitacao_id,
        parsed.data.artist_user_id,
        scope,
        proposal.titulo,
        total,
        parsed.data.starts_on,
        now,
        now,
      ),
      env.DB.prepare(
        `INSERT INTO contratos_artistas_unk
           (id, usuario_artista_id, criado_por, proposta_id, projeto_id, cadastro_artista_id,
            tipo, modulos, situacao, valor_pago, valor_total, pago_em, metodo_pagamento,
            referencia_pagamento, proposta_referencia, inicia_em, criado_em, atualizado_em)
         VALUES (?, ?, ?, ?, ?, ?, 'artistic_service', ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        contractId,
        parsed.data.artist_user_id,
        adminId,
        proposal.id,
        projectId,
        proposal.cadastro_origem_id,
        JSON.stringify(portalModules),
        parsed.data.paid_amount,
        total,
        parsed.data.paid_at,
        parsed.data.payment_method,
        parsed.data.payment_reference,
        JSON.stringify({ proposal_id: proposal.id, title: proposal.titulo }),
        parsed.data.starts_on,
        now,
        now,
      ),
      env.DB.prepare(
        `UPDATE cadastros_artistas
            SET usuario_artista_id = ?, area_liberada_em = ?, atualizado_em = ?
          WHERE id = ?`,
      ).bind(parsed.data.artist_user_id, now, now, proposal.cadastro_origem_id),
    ]);
    if (results.some((result) => !result.success)) {
      throw new Error("Não foi possível ativar o contrato no D1.");
    }

    return json(
      {
        id: contractId,
        project_id: projectId,
        intake_id: proposal.cadastro_origem_id,
        status: "active",
        started_at: parsed.data.starts_on,
      },
      201,
    );
  });
}
