import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { managedIntakeSchema } from "../lib/managedIntake";
import { journeyStage } from "../lib/journey";
import { modulesFrom } from "../lib/artist-program";
import { questions, questionValid, type Answers } from "../lib/model";
import type { ArtistWorkerEnv, D1Database } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type IntakeRow = {
  id: string;
  nome_artista: string;
  genero: string;
  situacao: string | null;
  criado_em: string;
  enviado_em: string | null;
  usuario_artista_id: string | null;
  caminho_logo: string | null;
  area_liberada_em: string | null;
};

export function json(
  data: unknown,
  status = 200,
  headers?: HeadersInit,
): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders,
  });
}

export async function handleApi(
  action: () => Promise<Response>,
): Promise<Response> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof ApiError)
      return json({ error: error.message }, error.status);
    console.error("[artist-worker]", error);
    return json(
      { error: "O serviço não conseguiu concluir a solicitação." },
      500,
    );
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Corpo JSON inválido.", 400);
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseJson(value: string | null): unknown {
  if (value === null) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    throw new Error("A base contém um campo JSON inválido.");
  }
}

export function jsonObject(value: string | null): Record<string, unknown> {
  const parsed = parseJson(value);
  return isRecord(parsed) ? parsed : {};
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export async function requireUserId(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<string> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    throw new ApiError("Sessão não autorizada.", 401);
  const token = authorization.slice("Bearer ".length).trim();
  if (!token || token.split(".").length !== 3)
    throw new ApiError("Sessão não autorizada.", 401);

  const supabaseUrl =
    env.SUPABASE_URL?.trim() || "https://ezbbifzmnghlzdcxrbqj.supabase.co";
  const publishableKey =
    env.SUPABASE_PUBLISHABLE_KEY?.trim() || env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !publishableKey) {
    console.error("[artist-worker] Supabase auth configuration missing", {
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasPublishableKey: Boolean(publishableKey),
    });
    throw new ApiError("A autenticação do Worker não está configurada.", 503);
  }
  const supabase = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || typeof userId !== "string")
    throw new ApiError("Sessão expirada ou inválida.", 401);
  return userId;
}

export async function requireIntakeAdmin(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<string> {
  const userId = await requireUserId(request, env);
  const admin = await env.DB.prepare(
    `SELECT 1 AS permitted
       FROM administradores_cadastros_artistas
      WHERE usuario_id = ?
     UNION ALL
     SELECT 1 AS permitted
       FROM perfis
      WHERE id = ? AND e_administrador = 1
      LIMIT 1`,
  )
    .bind(userId, userId)
    .first<{ permitted: number }>();
  if (!admin)
    throw new ApiError(
      "Apenas gestores autorizados podem acessar este recurso.",
      403,
    );
  return userId;
}

async function requirePublicIntake(
  env: ArtistWorkerEnv,
  token: string,
  writable: boolean,
): Promise<IntakeRow> {
  if (!/^[a-f0-9]{64}$/.test(token))
    throw new ApiError("Convite inválido ou indisponível.", 404);
  const statusFilter = writable
    ? "AND situacao IN ('draft', 'in_progress')"
    : "AND situacao <> 'revoked'";
  const row = await env.DB.prepare(
    `SELECT id, nome_artista, genero, situacao, criado_em, enviado_em,
            usuario_artista_id, caminho_logo, area_liberada_em
       FROM cadastros_artistas
      WHERE hash_token = ?
        AND julianday(expira_em) > julianday('now')
        ${statusFilter}`,
  )
    .bind(await sha256(token))
    .first<IntakeRow>();
  if (!row) {
    const message = writable
      ? "Convite indisponível para respostas."
      : "Este link não está disponível. Ele pode ter expirado ou sido encerrado.";
    throw new ApiError(message, 404);
  }
  return row;
}

function createAnswersSchema() {
  return z.record(
    z.union([z.string().max(4000), z.array(z.string().max(4000)).max(10)]),
  );
}

function validateAnswers(answers: Answers, finish: boolean): void {
  if (new TextEncoder().encode(JSON.stringify(answers)).length > 70000) {
    throw new ApiError(
      "As respostas ultrapassam o limite do questionário.",
      400,
    );
  }

  for (const [key, answer] of Object.entries(answers)) {
    const question = questions.find(
      (item) => item.id === key && item.type !== "logo",
    );
    if (!question)
      throw new ApiError(
        "O questionário contém um campo não reconhecido.",
        400,
      );
    if (question.type === "multi" && !Array.isArray(answer)) {
      throw new ApiError("Seleção inválida.", 400);
    }
    if (question.type !== "multi" && Array.isArray(answer)) {
      throw new ApiError("Resposta inválida.", 400);
    }
    if (!questionValid(question, answer)) {
      throw new ApiError(`Revise: ${question.title}`, 400);
    }
  }

  if (finish) {
    const missing = questions.find(
      (question) =>
        !question.optional &&
        question.type !== "logo" &&
        !questionValid(question, answers[question.id]),
    );
    if (missing) throw new ApiError("Questionário incompleto.", 400);
  }
}

async function createIntake(
  env: ArtistWorkerEnv,
  userId: string,
  artistName: string,
  genre: string,
): Promise<{ id: string; token: string }> {
  const token = randomToken();
  const id = crypto.randomUUID();
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(
    now.getTime() + 30 * 24 * 60 * 60 * 1000,
  ).toISOString();
  const result = await env.DB.prepare(
    `INSERT INTO cadastros_artistas (
       id, nome_artista, genero, criado_por, hash_token, versao_questionario,
       situacao, respostas, criado_em, atualizado_em, expira_em
     ) VALUES (?, ?, ?, ?, ?, 1, 'draft', '{}', ?, ?, ?)`,
  )
    .bind(
      id,
      artistName.trim(),
      genre.trim(),
      userId,
      await sha256(token),
      createdAt,
      createdAt,
      expiresAt,
    )
    .run();
  if (!result.success)
    throw new Error("Não foi possível criar o cadastro no D1.");
  return { id, token };
}

function createRequestSchema() {
  return z.object({
    artistName: z.string().trim().min(2).max(120),
    genre: z.string().trim().min(2).max(120),
  });
}

export async function getArtistIntakes(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    const intakeResult = await env.DB.prepare(
      `SELECT id, nome_artista, genero, situacao, criado_em, enviado_em,
              usuario_artista_id, caminho_logo, area_liberada_em
         FROM cadastros_artistas
        ORDER BY criado_em DESC`,
    ).all<IntakeRow>();
    if (!intakeResult.success)
      throw new Error("Não foi possível consultar os cadastros no D1.");
    const intakes = intakeResult.results;
    if (!intakes.length) return json([]);

    const intakeIds = intakes.map((row) => row.id);
    const userIds = [
      ...new Set(
        intakes.flatMap((row) =>
          row.usuario_artista_id ? [row.usuario_artista_id] : [],
        ),
      ),
    ];
    const placeholders = (values: string[]) => values.map(() => "?").join(", ");
    const [requests, contracts, profiles] = await Promise.all([
      env.DB.prepare(
        `SELECT id, cadastro_origem_id
           FROM solicitacoes_servico_artistico
          WHERE cadastro_origem_id IN (${placeholders(intakeIds)})`,
      )
        .bind(...intakeIds)
        .all<{ id: string; cadastro_origem_id: string | null }>(),
      env.DB.prepare(
        `SELECT id, cadastro_artista_id, situacao, tipo, modulos, inicia_em, termina_em,
                valor_pago, valor_total, criado_em
           FROM contratos_artistas_unk
          WHERE cadastro_artista_id IN (${placeholders(intakeIds)})
          ORDER BY criado_em DESC`,
      )
        .bind(...intakeIds)
        .all<{
          id: string;
          cadastro_artista_id: string;
          situacao: string | null;
          tipo: string | null;
          modulos: string;
          inicia_em: string;
          termina_em: string | null;
          valor_pago: number;
          valor_total: number;
          criado_em: string;
        }>(),
      userIds.length
        ? env.DB.prepare(
            `SELECT id, url_avatar FROM perfis WHERE id IN (${placeholders(userIds)})`,
          )
            .bind(...userIds)
            .all<{ id: string; url_avatar: string | null }>()
        : Promise.resolve({ results: [], success: true }),
    ]);
    if (!requests.success || !contracts.success || !profiles.success) {
      throw new Error(
        "Não foi possível carregar todos os dados dos artistas no D1.",
      );
    }

    const requestByIntake = new Map<string, string>();
    for (const row of requests.results) {
      if (
        row.cadastro_origem_id &&
        !requestByIntake.has(row.cadastro_origem_id)
      ) {
        requestByIntake.set(row.cadastro_origem_id, row.id);
      }
    }
    const requestIds = [...requestByIntake.values()];
    const proposals = requestIds.length
      ? await env.DB.prepare(
          `SELECT id, solicitacao_id, situacao, titulo, valor_total, versao, enviado_em, aceito_em
             FROM propostas_servico_artistico
            WHERE solicitacao_id IN (${placeholders(requestIds)})
            ORDER BY COALESCE(versao, 0) DESC, criado_em DESC`,
        )
          .bind(...requestIds)
          .all<{
            id: string;
            solicitacao_id: string;
            situacao: string | null;
            titulo: string;
            valor_total: number | null;
            versao: number | null;
            enviado_em: string | null;
            aceito_em: string | null;
          }>()
      : { results: [], success: true };
    if (!proposals.success)
      throw new Error("Não foi possível carregar as propostas do D1.");

    const proposalByRequest = new Map<
      string,
      (typeof proposals.results)[number]
    >();
    for (const proposal of proposals.results) {
      if (!proposalByRequest.has(proposal.solicitacao_id)) {
        proposalByRequest.set(proposal.solicitacao_id, proposal);
      }
    }
    const contractByIntake = new Map<
      string,
      (typeof contracts.results)[number]
    >();
    for (const contract of contracts.results) {
      if (!contractByIntake.has(contract.cadastro_artista_id)) {
        contractByIntake.set(contract.cadastro_artista_id, contract);
      }
    }
    const avatarByUser = new Map(
      profiles.results.map((profile) => [profile.id, profile.url_avatar]),
    );

    return json(
      intakes.map((intake) => {
        const requestId = requestByIntake.get(intake.id) ?? null;
        const proposal = requestId
          ? (proposalByRequest.get(requestId) ?? null)
          : null;
        const contract = contractByIntake.get(intake.id) ?? null;
        return {
          id: intake.id,
          artist_name: intake.nome_artista,
          genre: intake.genero,
          status: intake.situacao ?? "draft",
          created_at: intake.criado_em,
          submitted_at: intake.enviado_em,
          artist_user_id: intake.usuario_artista_id,
          logo_path: intake.caminho_logo,
          workspace_released_at: intake.area_liberada_em,
          avatarUrl: intake.usuario_artista_id
            ? (avatarByUser.get(intake.usuario_artista_id) ?? null)
            : null,
          requestId,
          proposal: proposal
            ? {
                id: proposal.id,
                request_id: proposal.solicitacao_id,
                status: proposal.situacao ?? "",
                title: proposal.titulo,
                total: proposal.valor_total,
                version: proposal.versao ?? 0,
                sent_at: proposal.enviado_em,
                accepted_at: proposal.aceito_em,
              }
            : null,
          contract: contract
            ? {
                id: contract.id,
                intake_id: contract.cadastro_artista_id,
                status: contract.situacao ?? "",
                kind: contract.tipo,
                modules: modulesFrom(parseJson(contract.modulos)),
                starts_on: contract.inicia_em,
                ends_on: contract.termina_em,
                paid_amount: contract.valor_pago,
                total: contract.valor_total,
                created_at: contract.criado_em,
              }
            : null,
          stage: journeyStage({
            intakeStatus: intake.situacao ?? "draft",
            proposalStatus: proposal?.situacao ?? null,
            contractStatus: contract?.situacao ?? null,
          }),
        };
      }),
    );
  });
}

export async function createArtistIntake(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    const parsed = createRequestSchema().safeParse(await readJson(request));
    if (!parsed.success)
      throw new ApiError("Informe nome artístico e vertente válidos.", 400);
    return json(
      await createIntake(
        env,
        userId,
        parsed.data.artistName,
        parsed.data.genre,
      ),
      201,
    );
  });
}

const publicRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get"), token: z.string() }),
  z.object({
    action: z.literal("save"),
    token: z.string(),
    answers: createAnswersSchema(),
    logoPath: z.string().nullable(),
    logoName: z.string().max(250).nullable(),
    finish: z.boolean(),
    consent: z.boolean(),
  }),
]);

export async function publicArtistIntake(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const parsed = publicRequestSchema.safeParse(await readJson(request));
    if (!parsed.success)
      throw new ApiError("Dados do questionário inválidos.", 400);

    if (parsed.data.action === "get") {
      const intake = await requirePublicIntake(env, parsed.data.token, false);
      const record = await env.DB.prepare(
        `SELECT respostas, nome_logo, consentimento_em, versao_questionario
           FROM cadastros_artistas
          WHERE id = ?`,
      )
        .bind(intake.id)
        .first<{
          respostas: string | null;
          nome_logo: string | null;
          consentimento_em: string | null;
          versao_questionario: number | null;
        }>();
      if (!record) throw new ApiError("Este link não está disponível.", 404);
      return json({
        id: intake.id,
        artist_name: intake.nome_artista,
        genre: intake.genero,
        answers: jsonObject(record.respostas),
        status: intake.situacao ?? "draft",
        logo_path: intake.caminho_logo,
        logo_name: record.nome_logo,
        consent_at: record.consentimento_em,
        questionnaire_version: record.versao_questionario,
      });
    }

    const input = parsed.data;
    if (!input.consent)
      throw new ApiError("Confirme o uso dos dados para continuar.", 400);
    validateAnswers(input.answers, input.finish);
    const intake = await requirePublicIntake(env, input.token, true);
    if (input.logoPath !== null) {
      if (!input.logoPath.startsWith(`avatar-artistas/${intake.id}/`) || !input.logoName) {
        throw new ApiError("Logo não encontrada para este convite.", 400);
      }
      if (!(await env.FILES.get(input.logoPath))) {
        throw new ApiError("Logo não encontrada para este convite.", 400);
      }
    }

    const now = new Date().toISOString();
    const result = await env.DB.prepare(
      `UPDATE cadastros_artistas
          SET respostas = ?, caminho_logo = ?, nome_logo = ?, consentimento_em = COALESCE(consentimento_em, ?),
              atualizado_em = ?, situacao = ?, enviado_em = ?
        WHERE id = ? AND hash_token = ? AND julianday(expira_em) > julianday('now')
          AND situacao IN ('draft', 'in_progress')`,
    )
      .bind(
        JSON.stringify(input.answers),
        input.logoPath,
        input.logoPath === null ? null : input.logoName,
        now,
        now,
        input.finish ? "completed" : "in_progress",
        input.finish ? now : null,
        intake.id,
        await sha256(input.token),
      )
      .run();
    if (!result.success)
      throw new Error("Não foi possível salvar as respostas no D1.");
    if (result.meta?.changes === 0) {
      throw new ApiError("Convite indisponível para respostas.", 409);
    }
    return json({ saved: true, completed: input.finish });
  });
}

export async function uploadArtistIntakeLogo(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const form = await request.formData();
    const token = form.get("token");
    const file = form.get("file");
    if (typeof token !== "string" || !(file instanceof File)) {
      throw new ApiError("Arquivo ou convite inválido.", 400);
    }
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size < 1 ||
      file.size > 5 * 1024 * 1024
    ) {
      throw new ApiError(
        "Escolha uma imagem PNG, JPG ou WEBP de até 5 MB.",
        400,
      );
    }
    if (!file.name.trim() || file.name.length > 250) {
      throw new ApiError("Nome de arquivo inválido.", 400);
    }

    const intake = await requirePublicIntake(env, token, true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `avatar-artistas/${intake.id}/${crypto.randomUUID()}-${safeName}`;
    await env.FILES.put(path, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type },
    });
    return json({ path }, 201);
  });
}

export async function saveManagedArtistIntake(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    const parsed = managedIntakeSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Revise os dados do artista.", 400);
    const data = parsed.data;
    let intakeId = data.intakeId;
    if (!intakeId) {
      const created = await createIntake(
        env,
        userId,
        data.artistName,
        data.genre,
      );
      intakeId = created.id;
    }
    const previous = await env.DB.prepare(
      "SELECT situacao, respostas, enviado_em FROM cadastros_artistas WHERE id = ?",
    )
      .bind(intakeId)
      .first<{
        situacao: string | null;
        respostas: string | null;
        enviado_em: string | null;
      }>();
    if (!previous || previous.situacao === "revoked") {
      throw new ApiError("Cadastro indisponível para edição.", 404);
    }
    const answers = { ...jsonObject(previous.respostas), ...data.answers };
    const status =
      data.finish || previous.situacao === "completed"
        ? "completed"
        : "in_progress";
    const submittedAt = data.finish
      ? (previous.enviado_em ?? new Date().toISOString())
      : previous.enviado_em;
    const now = new Date().toISOString();
    const result = await env.DB.prepare(
      `UPDATE cadastros_artistas
          SET nome_artista = ?, genero = ?, respostas = ?, situacao = ?, enviado_em = ?, atualizado_em = ?
        WHERE id = ? AND situacao <> 'revoked'`,
    )
      .bind(
        data.artistName,
        data.genre,
        JSON.stringify(answers),
        status,
        submittedAt,
        now,
        intakeId,
      )
      .run();
    if (!result.success)
      throw new Error("Não foi possível salvar o cadastro no D1.");

    const serviceRequest = await env.DB.prepare(
      `SELECT id, dados_projeto, objetivos
         FROM solicitacoes_servico_artistico
        WHERE cadastro_origem_id = ?
        ORDER BY criado_em DESC
        LIMIT 1`,
    )
      .bind(intakeId)
      .first<{
        id: string;
        dados_projeto: string | null;
        objetivos: string | null;
      }>();
    if (serviceRequest) {
      const project = {
        ...jsonObject(serviceRequest.dados_projeto),
        genre: data.genre,
        answers,
      };
      const objectives = {
        ...jsonObject(serviceRequest.objetivos),
        goals: data.answers.goals ?? "",
        expectations: data.answers.expectations ?? "",
        timing: data.answers.timing ?? "",
      };
      const updateRequest = await env.DB.prepare(
        `UPDATE solicitacoes_servico_artistico
            SET nome_artista = ?, dados_projeto = ?, objetivos = ?, necessidades = ?, atualizado_em = ?
          WHERE id = ?`,
      )
        .bind(
          data.artistName,
          JSON.stringify(project),
          JSON.stringify(objectives),
          JSON.stringify(
            Array.isArray(data.answers.wanted_services)
              ? data.answers.wanted_services
              : [],
          ),
          now,
          serviceRequest.id,
        )
        .run();
      if (!updateRequest.success) {
        throw new Error(
          "Respostas salvas, mas os dados da solicitação não foram sincronizados.",
        );
      }
    }
    return json({ intakeId });
  });
}

export async function getArtistAnswers(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    const intake = await env.DB.prepare(
      "SELECT nome_artista, genero, respostas, caminho_logo, nome_logo FROM cadastros_artistas WHERE id = ?",
    )
      .bind(intakeId)
      .first<{
        nome_artista: string;
        genero: string;
        respostas: string | null;
        caminho_logo: string | null;
        nome_logo: string | null;
      }>();
    if (!intake) throw new ApiError("Artista não encontrado.", 404);

    const row = await env.DB.prepare(
      `SELECT id, dados_projeto, dados_identidade, links, necessidades, objetivos, anexos,
              email, whatsapp, cidade_estado
         FROM solicitacoes_servico_artistico
        WHERE cadastro_origem_id = ?
        ORDER BY criado_em DESC
        LIMIT 1`,
    )
      .bind(intakeId)
      .first<{
        id: string;
        dados_projeto: string | null;
        dados_identidade: string | null;
        links: string | null;
        necessidades: string | null;
        objetivos: string | null;
        anexos: string | null;
        email: string;
        whatsapp: string;
        cidade_estado: string | null;
      }>();

    const answersRecord = jsonObject(intake.respostas);
    const answers: Answers = Object.fromEntries(
      Object.entries(answersRecord).filter(
        ([, value]) =>
          typeof value === "string" ||
          (Array.isArray(value) &&
            value.every((item) => typeof item === "string")),
      ),
    ) as Answers;
    const attachmentsValue = row ? parseJson(row.anexos) : null;
    const attachments = Array.isArray(attachmentsValue)
      ? attachmentsValue.map((value) => {
          const item = isRecord(value) ? value : {};
          return {
            name: String(item.name ?? item.file_name ?? "Anexo"),
            path: typeof item.path === "string" ? item.path : null,
            url: typeof item.url === "string" ? item.url : null,
          };
        })
      : [];
    return json({
      artistName: intake.nome_artista,
      genre: intake.genero,
      answers,
      logoPath: intake.caminho_logo,
      logoName: intake.nome_logo,
      request: row
        ? {
            id: row.id,
            project: jsonObject(row.dados_projeto),
            identity: jsonObject(row.dados_identidade),
            links: Object.fromEntries(
              Object.entries(jsonObject(row.links)).map(([key, value]) => [
                key,
                String(value),
              ]),
            ),
            needs: parseJson(row.necessidades) ?? [],
            objectives: jsonObject(row.objetivos),
            attachments,
            email: row.email,
            whatsapp: row.whatsapp,
            city: row.cidade_estado,
          }
        : null,
    });
  });
}

export async function getArtistIntakeLogo(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    const path = new URL(request.url).searchParams.get("path");
    if (!path) throw new ApiError("Arquivo não encontrado.", 404);
    const intakeId = path.split("/", 1)[0];
    const linked = await env.DB.prepare(
      "SELECT 1 AS linked FROM cadastros_artistas WHERE id = ? AND caminho_logo = ?",
    )
      .bind(intakeId, path)
      .first<{ linked: number }>();
    if (!linked) throw new ApiError("Arquivo não encontrado.", 404);
    const object = await env.FILES.get(path);
    if (!object) throw new ApiError("Arquivo não encontrado.", 404);
    return new Response(object.body, {
      headers: {
        "content-type":
          object.httpMetadata?.contentType ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
        "x-content-type-options": "nosniff",
      },
    });
  });
}
