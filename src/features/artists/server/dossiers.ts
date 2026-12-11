import { z } from "zod";
import { emptyDossier, safeWebUrl } from "../lib/artist-program";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  parseJson,
  readJson,
  requireIntakeAdmin,
} from "./worker";
import type { ArtistWorkerEnv } from "./types";

const textFields = [
  "artistName",
  "subtitle",
  "city",
  "genre",
  "coverUrl",
  "summary",
  "story",
  "positioning",
  "audience",
  "promise",
  "personality",
  "tone",
  "visualDirection",
  "avoid",
] as const;
const listFields = ["palette", "diagnosis", "bios", "actions", "links"] as const;

const saveSchema = z.object({
  document: z.record(z.unknown()),
  publish: z.boolean(),
  expectedRevision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

const unpublishSchema = z.object({
  expectedRevision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

function validateDossier(document: Record<string, unknown>, publish: boolean): void {
  if (new TextEncoder().encode(JSON.stringify(document)).length > 500000) {
    throw new ApiError("Documento inválido ou maior que 500 KB.", 400);
  }
  for (const key of textFields) {
    if (typeof document[key] !== "string") {
      throw new ApiError(`Campo textual inválido: ${key}`, 400);
    }
  }
  for (const key of listFields) {
    const list = document[key];
    if (!Array.isArray(list) || list.length > 100 || !list.every(isRecord)) {
      throw new ApiError(`Lista inválida: ${key}`, 400);
    }
  }

  const coverUrl = document.coverUrl;
  if (typeof coverUrl === "string" && coverUrl && !safeWebUrl(coverUrl)) {
    throw new ApiError("A capa deve usar uma URL HTTP ou HTTPS.", 400);
  }
  const links = document.links;
  if (
    Array.isArray(links) &&
    links.some((item) => !isRecord(item) || typeof item.url !== "string" || !safeWebUrl(item.url))
  ) {
    throw new ApiError("Informe URLs HTTP ou HTTPS válidas para os links.", 400);
  }
  const artistName = document.artistName;
  const summary = document.summary;
  if (
    publish &&
    (typeof artistName !== "string" ||
      typeof summary !== "string" ||
      !artistName.trim() ||
      !summary.trim())
  ) {
    throw new ApiError("Preencha nome e síntese estratégica antes de publicar.", 400);
  }
}

export async function getArtistDossier(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);
    if (!z.string().uuid().safeParse(intakeId).success) {
      throw new ApiError("Artista não encontrado.", 404);
    }
    const intake = await env.DB.prepare("SELECT nome_artista FROM cadastros_artistas WHERE id = ?")
      .bind(intakeId)
      .first<{ nome_artista: string }>();
    if (!intake) throw new ApiError("Artista não encontrado.", 404);

    const row = await env.DB.prepare(
      `SELECT documento, documento_publicado, publicado_em, atualizado_em, revisao
         FROM dossies_artistas_unk
        WHERE cadastro_artista_id = ?`,
    )
      .bind(intakeId)
      .first<{
        documento: string | null;
        documento_publicado: string | null;
        publicado_em: string | null;
        atualizado_em: string | null;
        revisao: number | null;
      }>();
    if (!row) {
      return json({
        document: emptyDossier(intake.nome_artista),
        publishedDocument: null,
        publishedAt: null,
        updatedAt: null,
        revision: 0,
        exists: false,
      });
    }

    const savedDocument = parseJson(row.documento);
    const publishedDocument = parseJson(row.documento_publicado);
    if (
      (savedDocument !== null && !isRecord(savedDocument)) ||
      (publishedDocument !== null && !isRecord(publishedDocument))
    ) {
      throw new Error("O dossiê contém um documento inválido.");
    }
    return json({
      document: isRecord(savedDocument) ? savedDocument : emptyDossier(intake.nome_artista),
      publishedDocument,
      publishedAt: row.publicado_em,
      updatedAt: row.atualizado_em,
      revision: Number(row.revisao ?? 0),
      exists: true,
    });
  });
}

export async function getArtistDossierCover(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    if (request.method !== "GET" || !z.string().uuid().safeParse(intakeId).success) {
      throw new ApiError("Arquivo não encontrado.", 404);
    }
    const key = new URL(request.url).searchParams.get("key");
    const prefix = `artist/${intakeId}/dossier-covers/`;
    if (!key || key.length > 1000 || key.includes("..") || !key.startsWith(prefix)) {
      throw new ApiError("Arquivo não encontrado.", 404);
    }
    const object = await env.ARTIST_FILES.get(key);
    if (!object) throw new ApiError("Arquivo não encontrado.", 404);
    return new Response(object.body, {
      headers: {
        "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
        "content-length": String(object.size),
      },
    });
  });
}

export async function saveArtistDossier(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    if (!z.string().uuid().safeParse(intakeId).success) {
      throw new ApiError("Artista não encontrado.", 404);
    }
    const parsed = saveSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Dados do dossiê inválidos.", 400);
    validateDossier(parsed.data.document, parsed.data.publish);

    const intake = await env.DB.prepare("SELECT 1 AS present FROM cadastros_artistas WHERE id = ?")
      .bind(intakeId)
      .first<{ present: number }>();
    if (!intake) throw new ApiError("Artista não encontrado.", 404);

    const revision = parsed.data.expectedRevision + 1;
    const now = new Date().toISOString();
    const document = JSON.stringify(parsed.data.document);
    const dossierWrite =
      parsed.data.expectedRevision === 0
        ? env.DB.prepare(
            `INSERT INTO dossies_artistas_unk (
               cadastro_artista_id, documento, documento_publicado, revisao,
               publicado_em, atualizado_em, atualizado_por
             ) VALUES (?, ?, CASE WHEN ? = 1 THEN ? ELSE NULL END, ?, ?, ?, ?)
             ON CONFLICT(cadastro_artista_id) DO UPDATE SET
               documento = excluded.documento,
               documento_publicado = CASE WHEN ? = 1
                 THEN excluded.documento ELSE dossies_artistas_unk.documento_publicado END,
               revisao = excluded.revisao,
               publicado_em = CASE WHEN ? = 1
                 THEN excluded.publicado_em ELSE dossies_artistas_unk.publicado_em END,
               atualizado_em = excluded.atualizado_em,
               atualizado_por = excluded.atualizado_por
             WHERE COALESCE(dossies_artistas_unk.revisao, 0) = 0`,
          ).bind(
            intakeId,
            document,
            Number(parsed.data.publish),
            document,
            revision,
            parsed.data.publish ? now : null,
            now,
            userId,
            Number(parsed.data.publish),
            Number(parsed.data.publish),
          )
        : env.DB.prepare(
            `UPDATE dossies_artistas_unk
                SET documento = ?,
                    documento_publicado = CASE WHEN ? = 1 THEN ? ELSE documento_publicado END,
                    revisao = ?,
                    publicado_em = CASE WHEN ? = 1 THEN ? ELSE publicado_em END,
                    atualizado_em = ?, atualizado_por = ?
              WHERE cadastro_artista_id = ? AND COALESCE(revisao, 0) = ?`,
          ).bind(
            document,
            Number(parsed.data.publish),
            document,
            revision,
            Number(parsed.data.publish),
            parsed.data.publish ? now : null,
            now,
            userId,
            intakeId,
            parsed.data.expectedRevision,
          );
    const results = await env.DB.batch([
      dossierWrite,
      env.DB.prepare(
        `INSERT INTO auditoria_dossies_artistas_unk (
           cadastro_artista_id, ator_id, acao, detalhes, criado_em
         )
         SELECT ?, ?, ?, ?, ?
          WHERE changes() = 1`,
      ).bind(
        intakeId,
        userId,
        parsed.data.publish ? "dossier_published" : "dossier_draft_saved",
        JSON.stringify({ revision }),
        now,
      ),
    ]);
    if (results.some((result) => !result.success)) {
      throw new Error("Não foi possível salvar o dossiê no D1.");
    }
    if (results[0]?.meta?.changes !== 1) {
      throw new ApiError(
        "Outra edição foi salva. Copie seus ajustes e recarregue antes de salvar novamente.",
        409,
      );
    }
    return json({ revision });
  });
}

export async function unpublishArtistDossier(
  request: Request,
  env: ArtistWorkerEnv,
  intakeId: string,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    if (!z.string().uuid().safeParse(intakeId).success) {
      throw new ApiError("Artista não encontrado.", 404);
    }
    const parsed = unpublishSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Versão do dossiê inválida.", 400);

    const revision = parsed.data.expectedRevision + 1;
    const now = new Date().toISOString();
    const results = await env.DB.batch([
      env.DB.prepare(
        `UPDATE dossies_artistas_unk
            SET documento_publicado = NULL, publicado_em = NULL, revisao = ?,
                atualizado_por = ?, atualizado_em = ?
          WHERE cadastro_artista_id = ? AND COALESCE(revisao, 0) = ?`,
      ).bind(revision, userId, now, intakeId, parsed.data.expectedRevision),
      env.DB.prepare(
        `INSERT INTO auditoria_dossies_artistas_unk (
           cadastro_artista_id, ator_id, acao, criado_em
         )
         SELECT ?, ?, 'dossier_unpublished', ?
          WHERE changes() = 1`,
      ).bind(intakeId, userId, now),
    ]);
    if (results.some((result) => !result.success)) {
      throw new Error("Não foi possível retirar a publicação do dossiê no D1.");
    }
    if (results[0]?.meta?.changes !== 1) {
      throw new ApiError("Versão alterada. Atualize antes de retirar a publicação.", 409);
    }
    return json({ revision });
  });
}
