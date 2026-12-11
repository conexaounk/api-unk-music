import { z } from "zod";
import type { ArtistWorkerEnv } from "../../artists/server/types";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  readJson,
  requireIntakeAdmin,
  requireUserId,
} from "../../artists/server/worker";

const idSchema = z.string().uuid();
const roleSchema = z.enum(["admin", "producer", "dj", "user", "artist", "produtor", "usuario", "artista"]);

function parseId(value: string): string {
  const result = idSchema.safeParse(value);
  if (!result.success) throw new ApiError("Identificador inválido.", 400);
  return value;
}

async function requireProfileAdmin(request: Request, env: ArtistWorkerEnv): Promise<string> {
  const userId = await requireUserId(request, env);
  const permitted = await env.DB.prepare(
    `SELECT 1 AS permitido FROM perfis
      WHERE id = ? AND (e_administrador = 1 OR papel IN ('admin', 'administrador'))
     UNION ALL
     SELECT 1 AS permitido FROM administradores WHERE id = ?
     LIMIT 1`,
  ).bind(userId, userId).first<{ permitido: number }>();
  if (!permitted) throw new ApiError("Apenas administradores podem acessar este recurso.", 403);
  return userId;
}

function parseRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new ApiError("Corpo JSON inválido.", 400);
  return value;
}

const profileFields = [
  "id", "nome_completo", "email", "nome_artista", "localizacao", "data_nascimento", "chave_pix",
  "url_portfolio", "url_instagram", "url_youtube", "url_avatar", "e_administrador", "criado_em",
  "atualizado_em", "url_soundcloud", "url_video1", "url_tiktok", "url_instagram_unk", "papel", "genero",
  "metas", "situacao", "cpf", "whatsapp", "telefone", "biografia", "inicio_programa", "requisitos_rider",
  "emoji_avatar", "cor_texto", "cor_fundo", "url_fundo", "tema_aparencia", "permissoes",
].join(", ");

export async function getProfiles(request: Request, env: ArtistWorkerEnv): Promise<Response> {
  return handleApi(async () => {
    await requireProfileAdmin(request, env);
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100), 1), 500);
    const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
    const rows = await env.DB.prepare(`SELECT ${profileFields} FROM perfis ORDER BY atualizado_em DESC, criado_em DESC LIMIT ? OFFSET ?`)
      .bind(limit, offset).all();
    return json({ data: rows.results, limit, offset });
  });
}


function profileApiRow(row: Record<string, unknown>): Record<string, unknown> {
  return {
    ...row,
    id: row.id, email: row.email, full_name: row.nome_completo, artist_name: row.nome_artista,
    location: row.localizacao, birth_date: row.data_nascimento, pix_key: row.chave_pix,
    portfolio_url: row.url_portfolio, instagram_url: row.url_instagram, youtube_url: row.url_youtube,
    avatar_url: row.url_avatar, is_admin: Boolean(row.e_administrador), role: row.papel,
    phone: row.telefone, whatsapp: row.whatsapp, genre: row.genero, base_price: row.preco_base,
    rider_requirements: row.requisitos_rider, goals: row.metas, program_start: row.inicio_programa,
    bio: row.biografia, created_at: row.criado_em, updated_at: row.atualizado_em,
  };
}

export async function getMyProfile(request: Request, env: ArtistWorkerEnv): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const row = await env.DB.prepare(`SELECT ${profileFields} FROM perfis WHERE id = ?`).bind(userId).first();
    if (!row) throw new ApiError("Perfil não encontrado.", 404);
    return json({ data: profileApiRow(row as Record<string, unknown>) });
  });
}

export async function getProfile(request: Request, env: ArtistWorkerEnv, rawId: string): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const id = parseId(rawId);
    if (id !== userId) await requireProfileAdmin(request, env);
    const row = await env.DB.prepare(`SELECT ${profileFields} FROM perfis WHERE id = ?`).bind(id).first();
    if (!row) throw new ApiError("Perfil não encontrado.", 404);
    return json({ data: row });
  });
}

export async function updateProfile(request: Request, env: ArtistWorkerEnv, rawId: string): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const id = parseId(rawId);
    const body = parseRecord(await readJson(request));
    if (id !== userId) await requireProfileAdmin(request, env);
    const aliases: Record<string, string> = { full_name: "nome_completo", artist_name: "nome_artista", location: "localizacao", birth_date: "data_nascimento", pix_key: "chave_pix", portfolio_url: "url_portfolio", instagram_url: "url_instagram", youtube_url: "url_youtube", avatar_url: "url_avatar", soundcloud_url: "url_soundcloud", tiktok_url: "url_tiktok", instagram_unk_url: "url_instagram_unk", genre: "genero", goals: "metas", status: "situacao", phone: "telefone", bio: "biografia", program_start: "inicio_programa", rider_requirements: "requisitos_rider", avatar_emoji: "emoji_avatar", text_color: "cor_texto", background_color: "cor_fundo", background_url: "url_fundo", appearance_theme: "tema_aparencia" };
    const normalizedBody = Object.fromEntries(Object.entries(body).map(([key, value]) => [aliases[key] ?? key, value]));
    const allowed = ["nome_completo", "email", "nome_artista", "localizacao", "data_nascimento", "chave_pix", "url_portfolio", "url_instagram", "url_youtube", "url_avatar", "url_soundcloud", "url_video1", "url_tiktok", "url_instagram_unk", "genero", "metas", "situacao", "cpf", "whatsapp", "telefone", "biografia", "inicio_programa", "requisitos_rider", "emoji_avatar", "cor_texto", "cor_fundo", "url_fundo", "tema_aparencia"];
    const entries = Object.entries(normalizedBody).filter(([key]) => allowed.includes(key));
    if (!entries.length) throw new ApiError("Nenhum campo de perfil válido foi informado.", 400);
    const assignments = entries.map(([key]) => `${key} = ?`).join(", ");
    const values = entries.map(([, value]) => typeof value === "object" && value !== null ? JSON.stringify(value) : value == null ? null : String(value));
    await env.DB.prepare(`UPDATE perfis SET ${assignments}, atualizado_em = CURRENT_TIMESTAMP WHERE id = ?`).bind(...values, id).run();
    const row = await env.DB.prepare(`SELECT ${profileFields} FROM perfis WHERE id = ?`).bind(id).first();
    return json({ data: row });
  });
}

export async function getPermissions(request: Request, env: ArtistWorkerEnv): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const row = await env.DB.prepare(
      `SELECT p.id, p.papel, p.e_administrador, p.permissoes,
              a.pode_gerenciar_usuarios, a.pode_gerenciar_financas, a.permissoes AS permissoes_administrador
         FROM perfis p LEFT JOIN administradores a ON a.id = p.id WHERE p.id = ?`,
    ).bind(userId).first<Record<string, unknown>>();
    if (!row) throw new ApiError("Perfil não encontrado.", 404);
    return json({ data: row });
  });
}

const djFields = "id, nome_completo, email, nome_artista, localizacao, data_nascimento, chave_pix, url_portfolio, url_instagram, url_youtube, usuario_autenticacao_id, whatsapp, url_tiktok, url_soundcloud, cpf, genero, preco_base, url_imagem_fundo, url_avatar, esta_ativo, unkash_ativo, url_identidade_visual, identidade_visual, criado_em, atualizado_em";
const producerFields = "id, perfil_id, nome_empresa, nome_fantasia, cnpj, endereco, cidade, estado, cep, telefone_comercial, telefone_contato, pessoa_contato, nome_responsavel, avaliacao, notas_administrativas, url_avatar, criado_em, atualizado_em, email, chave_pix, agencia, numero_conta, nome_banco, conta_bancaria, url_logo, site, taxa_comissao_padrao";

export async function listDjs(request: Request, env: ArtistWorkerEnv): Promise<Response> {
  return handleApi(async () => {
    await requireProfileAdmin(request, env);
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100), 1), 500);
    const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
    const rows = await env.DB.prepare(`SELECT ${djFields} FROM djs ORDER BY atualizado_em DESC, criado_em DESC LIMIT ? OFFSET ?`).bind(limit, offset).all();
    return json({ data: rows.results, limit, offset });
  });
}

export async function getDj(request: Request, env: ArtistWorkerEnv, rawId: string): Promise<Response> {
  return handleApi(async () => {
    await requireUserId(request, env);
    const row = await env.DB.prepare(`SELECT ${djFields} FROM djs WHERE id = ?`).bind(parseId(rawId)).first();
    if (!row) throw new ApiError("DJ não encontrado.", 404);
    return json({ data: row });
  });
}

export async function listProducers(request: Request, env: ArtistWorkerEnv): Promise<Response> {
  return handleApi(async () => {
    await requireProfileAdmin(request, env);
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 100), 1), 500);
    const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
    const rows = await env.DB.prepare(`SELECT ${producerFields} FROM produtores ORDER BY atualizado_em DESC, criado_em DESC LIMIT ? OFFSET ?`).bind(limit, offset).all();
    return json({ data: rows.results, limit, offset });
  });
}

export async function getProducer(request: Request, env: ArtistWorkerEnv, rawId: string): Promise<Response> {
  return handleApi(async () => {
    await requireUserId(request, env);
    const row = await env.DB.prepare(`SELECT ${producerFields} FROM produtores WHERE id = ?`).bind(parseId(rawId)).first();
    if (!row) throw new ApiError("Produtor não encontrado.", 404);
    return json({ data: row });
  });
}

export async function saveProducer(request: Request, env: ArtistWorkerEnv, rawId?: string): Promise<Response> {
  return handleApi(async () => {
    await requireProfileAdmin(request, env);
    const body = parseRecord(await readJson(request));
    const id = rawId ? parseId(rawId) : crypto.randomUUID();
    const fields = ["perfil_id", "nome_empresa", "nome_fantasia", "cnpj", "endereco", "cidade", "estado", "cep", "telefone_comercial", "telefone_contato", "pessoa_contato", "nome_responsavel", "avaliacao", "notas_administrativas", "url_avatar", "email", "chave_pix", "agencia", "numero_conta", "nome_banco", "conta_bancaria", "url_logo", "site", "taxa_comissao_padrao"];
    const values: (string | number | null)[] = fields.map((field) => {
      const value = body[field];
      if (value == null) return null;
      if (typeof value === "object") return JSON.stringify(value);
      if (typeof value === "string" || typeof value === "number") return value;
      return String(value);
    });
    if (!body.nome_empresa || !body.nome_fantasia || !body.cidade || !body.estado || !body.pessoa_contato) throw new ApiError("Nome da empresa, nome fantasia, cidade, estado e pessoa de contato são obrigatórios.", 400);
    if (rawId) {
      const assignments = fields.map((field) => `${field} = ?`).join(", ");
      await env.DB.prepare(`UPDATE produtores SET ${assignments}, atualizado_em = CURRENT_TIMESTAMP WHERE id = ?`).bind(...values, id).run();
    } else {
      await env.DB.prepare(`INSERT INTO produtores (id, ${fields.join(", ")}, criado_em, atualizado_em) VALUES (?, ${fields.map(() => "?").join(", ")}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`).bind(id, ...values).run();
    }
    return json({ data: await env.DB.prepare(`SELECT ${producerFields} FROM produtores WHERE id = ?`).bind(id).first() }, rawId ? 200 : 201);
  });
}

export async function deleteProducer(request: Request, env: ArtistWorkerEnv, rawId: string): Promise<Response> {
  return handleApi(async () => {
    await requireProfileAdmin(request, env);
    const id = parseId(rawId);
    await env.DB.prepare("DELETE FROM produtores WHERE id = ?").bind(id).run();
    return json({ ok: true });
  });
}

export { roleSchema };
