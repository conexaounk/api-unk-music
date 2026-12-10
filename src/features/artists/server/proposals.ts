import { z } from "zod";
import { proposalTotal, sendBlocker } from "../lib/proposal";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  jsonObject,
  parseJson,
  readJson,
  requireIntakeAdmin,
} from "./worker";
import type { ArtistWorkerEnv } from "./types";

const serviceSchema = z
  .object({
    service_id: z.string().max(100).nullable().optional(),
    name: z.string().trim().min(1).max(200),
    description: z.string().max(4000),
    deliverables: z.array(z.string().max(1000)).max(30),
    billing_unit: z.string().min(1).max(100),
    unit_price: z.number().finite().min(0),
    quantity: z.number().finite().positive().max(100000),
    total: z.number().finite().optional(),
  })
  .passthrough();

const proposalScopeSchema = z
  .object({
    services: z.array(serviceSchema).max(100),
    portal_modules: z.array(z.string().min(1).max(100)).max(50),
    duration_days: z.number().int().min(1).max(3660),
    activation_amount: z.number().finite().min(0),
    conditions: z.string().max(10000),
    objective: z.string().max(4000),
  })
  .passthrough();

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  });

const draftSchema = z.object({
  intakeId: z.string().uuid(),
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(200),
  valid_until: dateSchema.nullable().optional(),
  scope: z.record(z.unknown()),
});

type ServiceRequestIntake = {
  id: string;
  nome_artista: string;
  genero: string;
  situacao: string | null;
  usuario_artista_id: string | null;
  respostas: string | null;
  nome_logo: string | null;
};

async function ensureServiceRequest(env: ArtistWorkerEnv, intakeId: string): Promise<string> {
  const intake = await env.DB.prepare(
    `SELECT id, nome_artista, genero, situacao, usuario_artista_id, respostas, nome_logo
       FROM cadastros_artistas
      WHERE id = ?`,
  )
    .bind(intakeId)
    .first<ServiceRequestIntake>();
  if (!intake) throw new ApiError("Pré-cadastro não encontrado.", 404);
  if (intake.situacao !== "completed") {
    throw new ApiError("O questionário precisa estar concluído antes da proposta.", 409);
  }

  const existing = await env.DB.prepare(
    "SELECT id FROM solicitacoes_servico_artistico WHERE cadastro_origem_id = ?",
  )
    .bind(intake.id)
    .first<{ id: string }>();
  if (existing) return existing.id;

  const answers = jsonObject(intake.respostas);
  const fullName =
    typeof answers.full_name === "string" && answers.full_name.trim()
      ? answers.full_name.trim()
      : intake.nome_artista;
  const email =
    typeof answers.email === "string" && answers.email.trim()
      ? answers.email.trim().toLowerCase()
      : `intake+${intake.id.replaceAll("-", "")}@unk.com`;
  const instagram = typeof answers.instagram === "string" ? answers.instagram : "";
  const whatsapp =
    typeof answers.whatsapp === "string" && answers.whatsapp.trim()
      ? answers.whatsapp.trim()
      : "Não informado";
  const city =
    typeof answers.city_state === "string" && answers.city_state.trim()
      ? answers.city_state.trim()
      : null;
  const services = Array.isArray(answers.wanted_services)
    ? answers.wanted_services.filter((value): value is string => typeof value === "string")
    : [];
  const project = JSON.stringify({
    genre: intake.genero,
    answers,
    logo_name: intake.nome_logo,
  });
  const objectives = JSON.stringify({
    expectations: typeof answers.expectations === "string" ? answers.expectations : null,
    goals: typeof answers.goals === "string" ? answers.goals : null,
    timing: typeof answers.timing === "string" ? answers.timing : null,
  });
  const now = new Date().toISOString();
  const result = await env.DB.prepare(
    `INSERT INTO solicitacoes_servico_artistico (
       id, nome_completo, nome_artista, email, whatsapp, cidade_estado, links,
       dados_projeto, dados_identidade, necessidades, objetivos, privacidade_confirmada,
       cadastro_origem_id, usuario_artista_id, situacao, criado_em, atualizado_em
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'Em análise', ?, ?)
     ON CONFLICT(cadastro_origem_id) DO NOTHING`,
  )
    .bind(
      crypto.randomUUID(),
      fullName,
      intake.nome_artista,
      email,
      whatsapp,
      city,
      JSON.stringify({ instagram }),
      project,
      JSON.stringify({ visual_intake: true }),
      JSON.stringify(services),
      objectives,
      intake.id,
      intake.usuario_artista_id,
      now,
      now,
    )
    .run();
  if (!result.success) throw new Error("Não foi possível preparar a solicitação no D1.");

  const created = await env.DB.prepare(
    "SELECT id FROM solicitacoes_servico_artistico WHERE cadastro_origem_id = ?",
  )
    .bind(intake.id)
    .first<{ id: string }>();
  if (!created) throw new Error("A solicitação não foi encontrada após a criação.");
  return created.id;
}

export async function createArtistServiceRequest(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    if (!z.string().uuid().safeParse(intakeId).success) {
      throw new ApiError("Pré-cadastro não encontrado.", 404);
    }
    const requestId = await ensureServiceRequest(env, intakeId);
    return json({ requestId });
  });
}

export async function saveArtistProposalDraft(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    const parsed = draftSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Revise os dados da proposta.", 400);
    if (new TextEncoder().encode(JSON.stringify(parsed.data)).length > 500000) {
      throw new ApiError("Os dados da proposta ultrapassam o limite permitido.", 400);
    }
    const scopeResult = proposalScopeSchema.safeParse(parsed.data.scope);
    if (!scopeResult.success) throw new ApiError("Revise o escopo da proposta.", 400);
    const scope = {
      ...scopeResult.data,
      services: scopeResult.data.services.map((service) => ({
        ...service,
        total: service.unit_price * service.quantity,
      })),
    };
    const total = proposalTotal(scope.services);
    if (!Number.isFinite(total)) {
      throw new ApiError("O total da proposta é inválido.", 400);
    }
    const requestId = await ensureServiceRequest(env, parsed.data.intakeId);
    const now = new Date().toISOString();

    if (parsed.data.id) {
      const result = await env.DB.prepare(
        `UPDATE propostas_servico_artistico
            SET titulo = ?, valido_ate = ?, escopo = ?, valor_total = ?, atualizado_em = ?
          WHERE id = ? AND solicitacao_id = ? AND situacao = 'Rascunho'`,
      )
        .bind(
          parsed.data.title,
          parsed.data.valid_until ?? null,
          JSON.stringify(scope),
          total,
          now,
          parsed.data.id,
          requestId,
        )
        .run();
      if (!result.success) throw new Error("Não foi possível atualizar o rascunho no D1.");
      if (result.meta?.changes === 0) {
        throw new ApiError("O rascunho não está mais disponível para edição.", 409);
      }
      return json({ id: parsed.data.id, requestId, total });
    }

    const latest = await env.DB.prepare(
      `SELECT COALESCE(MAX(versao), 0) AS version
         FROM propostas_servico_artistico
        WHERE solicitacao_id = ?`,
    )
      .bind(requestId)
      .first<{ version: number }>();
    if (!latest) throw new Error("Não foi possível conferir a versão atual da proposta.");

    const id = crypto.randomUUID();
    const privateToken = crypto.randomUUID();
    try {
      const result = await env.DB.prepare(
        `INSERT INTO propostas_servico_artistico (
           id, solicitacao_id, titulo, versao, situacao, valor_total, valido_ate,
           token_privado, escopo, criado_por, criado_em, atualizado_em
         ) VALUES (?, ?, ?, ?, 'Rascunho', ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          id,
          requestId,
          parsed.data.title,
          Number(latest.version) + 1,
          total,
          parsed.data.valid_until ?? null,
          privateToken,
          JSON.stringify(scope),
          userId,
          now,
          now,
        )
        .run();
      if (!result.success) throw new Error("Não foi possível criar o rascunho no D1.");
    } catch (error) {
      if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
        throw new ApiError(
          "Outra proposta foi criada ao mesmo tempo. Recarregue e tente novamente.",
          409,
        );
      }
      throw error;
    }
    return json({ id, requestId, version: Number(latest.version) + 1, total }, 201);
  });
}

type ProposalRow = {
  id: string;
  solicitacao_id: string;
  titulo: string;
  versao: number | null;
  situacao: string | null;
  valor_total: number | null;
  valido_ate: string | null;
  token_privado: string | null;
  escopo: string | null;
  usuario_artista_id: string | null;
};

export async function sendArtistProposal(
  request: Request,
  env: ArtistWorkerEnv,
  proposalId: string,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    if (!z.string().uuid().safeParse(proposalId).success) {
      throw new ApiError("Proposta não encontrada.", 404);
    }
    const proposal = await env.DB.prepare(
      `SELECT p.id, p.solicitacao_id, p.titulo, p.versao, p.situacao, p.valor_total,
              p.valido_ate, p.token_privado, p.escopo, r.usuario_artista_id
         FROM propostas_servico_artistico p
         JOIN solicitacoes_servico_artistico r ON r.id = p.solicitacao_id
        WHERE p.id = ?`,
    )
      .bind(proposalId)
      .first<ProposalRow>();
    if (!proposal || proposal.situacao !== "Rascunho") {
      throw new ApiError("Somente propostas em rascunho podem ser enviadas.", 409);
    }
    const today = new Date().toISOString().slice(0, 10);
    if (proposal.valido_ate && proposal.valido_ate < today) {
      throw new ApiError("A validade não pode ser anterior à data de envio.", 400);
    }
    const scope = proposalScopeSchema.safeParse(parseJson(proposal.escopo));
    if (!scope.success) throw new ApiError("Revise o escopo da proposta antes de enviá-la.", 400);
    const total = proposalTotal(scope.data.services);
    if (!Number.isFinite(total)) throw new ApiError("O total da proposta é inválido.", 400);
    const blocker = sendBlocker({
      title: proposal.titulo,
      services: scope.data.services,
      portal_modules: scope.data.portal_modules,
      duration_days: scope.data.duration_days,
      total,
      activation_amount: scope.data.activation_amount,
    });
    if (blocker) throw new ApiError(blocker, 400);
    if (!proposal.token_privado) throw new Error("A proposta não possui token privado.");

    const now = new Date().toISOString();
    const results = await env.DB.batch([
      env.DB.prepare(
        `UPDATE propostas_servico_artistico
            SET situacao = 'Enviada', enviado_em = ?, atualizado_em = ?
          WHERE id = ? AND situacao = 'Rascunho'
            AND (valido_ate IS NULL OR date(valido_ate) >= date(?))`,
      ).bind(now, now, proposal.id, today),
      env.DB.prepare(
        `INSERT INTO notificacoes_servico_artistico (
           id, usuario_destinatario_id, solicitacao_id, tipo, mensagem, criado_em
         )
         SELECT lower(hex(randomblob(16))), ?, ?, 'proposal_available',
                'Uma proposta de Estratégia e Direcionamento Artístico está disponível para consulta.', ?
          WHERE changes() = 1 AND ? IS NOT NULL`,
      ).bind(
        proposal.usuario_artista_id,
        proposal.solicitacao_id,
        now,
        proposal.usuario_artista_id,
      ),
      env.DB.prepare(
        `UPDATE solicitacoes_servico_artistico
            SET situacao = 'Proposta enviada', atualizado_em = ?
          WHERE id = ? AND situacao <> 'Convertida em projeto'
            AND EXISTS (
              SELECT 1 FROM propostas_servico_artistico
               WHERE id = ? AND situacao = 'Enviada' AND enviado_em = ?
            )`,
      ).bind(now, proposal.solicitacao_id, proposal.id, now),
    ]);
    if (results.some((result) => !result.success)) {
      throw new Error("Não foi possível enviar a proposta no D1.");
    }
    if (results[0]?.meta?.changes === 0) {
      throw new ApiError("A proposta deixou de estar disponível para envio.", 409);
    }
    return json({ id: proposal.id, private_token: proposal.token_privado, sent_at: now });
  });
}

const publicProposalActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get"), token: z.string().uuid() }),
  z.object({
    action: z.literal("respond"),
    token: z.string().uuid(),
    decision: z.enum(["Aceita", "Ajustes solicitados", "Recusada"]),
    name: z.string().max(200).optional(),
    comment: z.string().max(4000).optional(),
  }),
]);

export async function publicArtistProposal(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const input = request.method === "GET"
      ? { action: "get", token: new URL(request.url).searchParams.get("token") }
      : await readJson(request);
    const compatibilityInput = new URL(request.url).pathname.endsWith("/respond") && isRecord(input)
      ? { ...input, action: "respond" }
      : input;
    const parsed = publicProposalActionSchema.safeParse(compatibilityInput);
    if (!parsed.success) throw new ApiError("Dados da proposta inválidos.", 400);

    if (parsed.data.action === "get") {
      const proposal = await env.DB.prepare(
        `SELECT p.id, p.titulo, p.versao, p.situacao, p.valor_total, p.valido_ate,
                p.aceito_em, p.nome_aceite, p.escopo, r.nome_artista
           FROM propostas_servico_artistico p
           JOIN solicitacoes_servico_artistico r ON r.id = p.solicitacao_id
          WHERE p.token_privado = ? AND p.situacao <> 'Rascunho'
          LIMIT 1`,
      )
        .bind(parsed.data.token)
        .first<{
          id: string;
          titulo: string;
          versao: number | null;
          situacao: string;
          valor_total: number | null;
          valido_ate: string | null;
          aceito_em: string | null;
          nome_aceite: string | null;
          escopo: string | null;
          nome_artista: string;
        }>();
      if (!proposal) throw new ApiError("Proposta não encontrada ou ainda não enviada.", 404);
      const scope = parseJson(proposal.escopo);
      if (!isRecord(scope)) throw new Error("A proposta contém um escopo inválido.");
      return json({
        id: proposal.id,
        title: proposal.titulo,
        version: Number(proposal.versao ?? 0),
        status: proposal.situacao,
        total: Number(proposal.valor_total ?? 0),
        valid_until: proposal.valido_ate,
        accepted_at: proposal.aceito_em,
        accepted_name: proposal.nome_aceite,
        artist_name: proposal.nome_artista,
        scope,
      });
    }

    const { token, decision } = parsed.data;
    const acceptedName = parsed.data.name?.trim() ?? "";
    if (decision === "Aceita" && acceptedName.length < 2) {
      throw new ApiError("Informe seu nome para registrar o aceite comercial.", 400);
    }
    const proposal = await env.DB.prepare(
      `SELECT id, solicitacao_id, situacao, valido_ate
         FROM propostas_servico_artistico
        WHERE token_privado = ?`,
    )
      .bind(token)
      .first<{
        id: string;
        solicitacao_id: string;
        situacao: string | null;
        valido_ate: string | null;
      }>();
    if (!proposal || proposal.situacao !== "Enviada") {
      throw new ApiError("Esta proposta não está disponível para resposta.", 409);
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    if (proposal.valido_ate && proposal.valido_ate < today) {
      const expired = await env.DB.prepare(
        `UPDATE propostas_servico_artistico
            SET situacao = 'Expirada', atualizado_em = ?
          WHERE id = ? AND situacao = 'Enviada' AND date(valido_ate) < date(?)`,
      )
        .bind(now, proposal.id, today)
        .run();
      if (!expired.success) throw new Error("Não foi possível expirar a proposta no D1.");
      if (expired.meta?.changes !== 1) {
        throw new ApiError("Esta proposta não está mais disponível para resposta.", 409);
      }
      return json({ id: proposal.id, status: "Expirada", responded_at: now });
    }

    const responseComment = parsed.data.comment?.trim() || null;
    const results = await env.DB.batch([
      env.DB.prepare(
        `UPDATE propostas_servico_artistico
            SET situacao = ?, aceito_em = ?, nome_aceite = ?, comentario_artista = ?,
                respondido_em = ?, respondido_por_usuario = NULL, atualizado_em = ?
          WHERE id = ? AND situacao = 'Enviada'
            AND (valido_ate IS NULL OR date(valido_ate) >= date(?))`,
      ).bind(
        decision,
        decision === "Aceita" ? now : null,
        decision === "Aceita" ? acceptedName : null,
        responseComment,
        now,
        now,
        proposal.id,
        today,
      ),
      env.DB.prepare(
        `INSERT INTO notificacoes_servico_artistico (
           id, usuario_destinatario_id, solicitacao_id, tipo, mensagem, criado_em
         )
         SELECT lower(hex(randomblob(16))), admins.usuario_id, ?, 'proposal_response',
                ?, ?
           FROM (
             SELECT usuario_id FROM administradores_cadastros_artistas
             UNION
             SELECT id AS usuario_id FROM perfis WHERE e_administrador = 1
           ) admins
          WHERE changes() = 1`,
      ).bind(proposal.solicitacao_id, `O artista respondeu à proposta: ${decision}`, now),
    ]);
    if (results.some((result) => !result.success)) {
      throw new Error("Não foi possível registrar a resposta à proposta no D1.");
    }
    if (results[0]?.meta?.changes === 0) {
      throw new ApiError("Esta proposta não está mais disponível para resposta.", 409);
    }
    return json({ id: proposal.id, status: decision, responded_at: now });
  });
}
