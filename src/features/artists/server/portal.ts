import { modulesFrom } from "../lib/artist-program";
import { ApiError, handleApi, json, parseJson, requireUserId } from "./worker";
import type { ArtistWorkerEnv } from "./types";

type PortalArtistRow = {
  intake_id: string;
  artist_name: string;
  genre: string;
  avatar_url: string | null;
  bio: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  youtube_url: string | null;
  portfolio_url: string | null;
  contract_id: string;
  contract_status: string;
  contract_kind: string | null;
  contract_starts_on: string;
  contract_ends_on: string | null;
  contract_modules: string;
  contract_total: number;
  contract_paid_amount: number;
};

async function activeArtist(
  env: ArtistWorkerEnv,
  userId: string,
): Promise<PortalArtistRow> {
  const row = await env.DB.prepare(
    `SELECT i.id AS intake_id, i.nome_artista AS artist_name, i.genero AS genre,
            p.url_avatar AS avatar_url, p.biografia AS bio, p.url_instagram AS instagram_url,
            p.url_tiktok AS tiktok_url, p.url_youtube AS youtube_url,
            p.url_portfolio AS portfolio_url, c.id AS contract_id, c.situacao AS contract_status,
            c.tipo AS contract_kind, c.inicia_em AS contract_starts_on,
            c.termina_em AS contract_ends_on, c.modulos AS contract_modules,
            c.valor_total AS contract_total, c.valor_pago AS contract_paid_amount
       FROM cadastros_artistas i
       JOIN contratos_artistas_unk c ON c.cadastro_artista_id = i.id
       LEFT JOIN perfis p ON p.id = i.usuario_artista_id
      WHERE i.usuario_artista_id = ? AND c.usuario_artista_id = ? AND c.situacao = 'active'
        AND date(c.inicia_em) <= date('now')
        AND (c.termina_em IS NULL OR date(c.termina_em) >= date('now'))
      ORDER BY c.criado_em DESC
      LIMIT 1`,
  )
    .bind(userId, userId)
    .first<PortalArtistRow>();
  if (!row)
    throw new ApiError("Não há um contrato ativo vinculado a esta conta.", 404);
  return row;
}

export async function getArtistPortal(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const artist = await activeArtist(env, userId);
    const modules = modulesFrom(parseJson(artist.contract_modules));
    const has = (module: string) =>
      modules.includes(module as (typeof modules)[number]);

    const [
      dossierRow,
      postsResult,
      filesResult,
      milestonesResult,
      agendaResult,
    ] = await Promise.all([
      has("branding")
        ? env.DB.prepare(
            `SELECT documento_publicado, publicado_em
               FROM dossies_artistas_unk
              WHERE cadastro_artista_id = ? AND documento_publicado IS NOT NULL`,
          )
            .bind(artist.intake_id)
            .first<{
              documento_publicado: string;
              publicado_em: string | null;
            }>()
        : Promise.resolve(null),
      has("social")
        ? env.DB.prepare(
            `SELECT id, titulo, descricao, canal, situacao, agendado_para, legenda, roteiro,
                    marcadores, url_midia, link, feedback_artista, aprovado_em, criado_em
               FROM publicacoes_area_artista
              WHERE cadastro_artista_id = ? AND visivel_portal = 1
              ORDER BY COALESCE(agendado_para, criado_em) DESC
              LIMIT 100`,
          )
            .bind(artist.intake_id)
            .all<Record<string, unknown>>()
        : Promise.resolve({ results: [], success: true }),
      has("studio")
        ? env.DB.prepare(
            `SELECT id, nome, pasta, tipo, tamanho, criado_em
               FROM arquivos_area_artista
              WHERE cadastro_artista_id = ? AND aprovacao = 'approved'
              ORDER BY criado_em DESC
              LIMIT 100`,
          )
            .bind(artist.intake_id)
            .all<Record<string, unknown>>()
        : Promise.resolve({ results: [], success: true }),
      has("evolution")
        ? env.DB.prepare(
            `SELECT id, titulo, fase, concluido, concluido_em
               FROM marcos_area_artista
              WHERE cadastro_artista_id = ?
              ORDER BY fase ASC, criado_em ASC
              LIMIT 100`,
          )
            .bind(artist.intake_id)
            .all<Record<string, unknown>>()
        : Promise.resolve({ results: [], success: true }),
      has("agenda")
        ? env.DB.prepare(
            `SELECT id, titulo, descricao, data, categoria, situacao
               FROM itens_agenda
              WHERE cadastro_artista_id = ? AND (data IS NULL OR data >= datetime('now'))
              ORDER BY data ASC
              LIMIT 100`,
          )
            .bind(artist.intake_id)
            .all<Record<string, unknown>>()
        : Promise.resolve({ results: [], success: true }),
    ]);

    if (
      !postsResult.success ||
      !filesResult.success ||
      !milestonesResult.success ||
      !agendaResult.success
    ) {
      throw new Error("Não foi possível carregar o workspace do artista.");
    }

    let publishedDossier: unknown = null;
    if (dossierRow) {
      publishedDossier = parseJson(dossierRow.documento_publicado);
      if (
        !publishedDossier ||
        typeof publishedDossier !== "object" ||
        Array.isArray(publishedDossier)
      ) {
        throw new Error("O dossiê publicado está inválido.");
      }
    }

    return json({
      profile: {
        intake_id: artist.intake_id,
        artist_name: artist.artist_name,
        genre: artist.genre,
        avatar_url: artist.avatar_url,
        bio: artist.bio,
        instagram_url: artist.instagram_url,
        tiktok_url: artist.tiktok_url,
        youtube_url: artist.youtube_url,
        portfolio_url: artist.portfolio_url,
      },
      contract: {
        id: artist.contract_id,
        status: artist.contract_status,
        kind: artist.contract_kind,
        starts_on: artist.contract_starts_on,
        ends_on: artist.contract_ends_on,
        modules,
        total: artist.contract_total,
        paid_amount: artist.contract_paid_amount,
      },
      dossier: publishedDossier,
      dossier_published_at: dossierRow?.publicado_em ?? null,
      posts: postsResult.results,
      files: filesResult.results,
      milestones: milestonesResult.results,
      agenda: agendaResult.results,
    });
  });
}

export async function getArtistPortalFile(
  request: Request,
  env: ArtistWorkerEnv,
  fileId: string,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireUserId(request, env);
    const artist = await activeArtist(env, userId);
    const modules = modulesFrom(parseJson(artist.contract_modules));
    if (!modules.includes("studio"))
      throw new ApiError("O Creative Studio não está no seu contrato.", 403);
    if (!/^[0-9a-f-]{36}$/i.test(fileId))
      throw new ApiError("Material não encontrado.", 404);
    const file = await env.DB.prepare(
      `SELECT nome, caminho_armazenamento, tipo
         FROM arquivos_area_artista
        WHERE id = ? AND cadastro_artista_id = ? AND aprovacao = 'approved'`,
    )
      .bind(fileId, artist.intake_id)
      .first<{
        nome: string;
        caminho_armazenamento: string | null;
        tipo: string | null;
      }>();
    if (!file?.caminho_armazenamento)
      throw new ApiError("Material não encontrado.", 404);
    const requiredPrefix = `artist/${artist.intake_id}/`;
    if (
      !file.caminho_armazenamento.startsWith(requiredPrefix) ||
      file.caminho_armazenamento.includes("..")
    ) {
      throw new ApiError("Material não encontrado.", 404);
    }
    const object = await env.ARTIST_FILES.get(file.caminho_armazenamento);
    if (!object)
      throw new ApiError("Material não encontrado no armazenamento.", 404);
    const safeName = file.nome.replace(/[\r\n"\\]/g, "_");
    return new Response(object.body, {
      headers: {
        "content-type":
          file.tipo ??
          object.httpMetadata?.contentType ??
          "application/octet-stream",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });
}
