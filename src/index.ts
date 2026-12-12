import type { ArtistWorkerEnv } from "./features/artists/server/types";
import {
  createArtistIntake,
  getArtistAnswers,
  getArtistIntakes,
  getArtistIntakeLogo,
  publicArtistIntake,
  saveManagedArtistIntake,
  uploadArtistIntakeLogo,
} from "./features/artists/server/worker";
import {
  getArtistDossierCover,
  getArtistDossier,
  saveArtistDossier,
  unpublishArtistDossier,
} from "./features/artists/server/dossiers";
import {
  createArtistServiceRequest,
  publicArtistProposal,
  saveArtistProposalDraft,
  sendArtistProposal,
} from "./features/artists/server/proposals";
import { activateArtistContract } from "./features/artists/server/contracts";
import {
  getArtistPortal,
  getArtistPortalFile,
} from "./features/artists/server/portal";
import {
  deleteProducer,
  getDj,
  getMyProfile,
  getPermissions,
  getProducer,
  getProfile,
  getProfiles,
  listDjs,
  listProducers,
  saveProducer,
  updateProfile,
} from "./features/people/server/worker";
import {
  appDashboardRequest,
  appDjMediaFileRequest,
  appFileRequest,
  appPublicDjProfileRequest,
  appPublicPresskitFileRequest,
  appPublicPresskitRequest,
  appResourceRequest,
} from "./features/app/server/worker";
import {
  createArtistGrowthSnapshot,
  generateWithHermes,
  getArtistGrowth,
} from "./features/artists/server/hermes";
import {
  createCreativeProject,
  getCreativeProjectMessages,
  listCreativeProjects,
  sendCreativeProjectMessage,
} from "./features/artists/server/creative";
import { getArtistDeliverySummary } from "./features/artists/server/entregas";

const jsonHeaders = { "content-type": "application/json; charset=utf-8" };

function allowedOrigins(env: ArtistWorkerEnv): Set<string> {
  return new Set(
    (env.CORS_ORIGINS ?? "https://sejaunk.app")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
}

function withCors(
  response: Response,
  request: Request,
  env: ArtistWorkerEnv,
): Response {
  const origin = request.headers.get("origin");
  const headers = new Headers(response.headers);
  const origins = allowedOrigins(env);
  const allowAnyOrigin = origins.has("*");
  if (origin && (allowAnyOrigin || origins.has(origin))) {
    headers.set("access-control-allow-origin", allowAnyOrigin ? "*" : origin);
    headers.set("access-control-allow-headers", "authorization, content-type");
    headers.set(
      "access-control-allow-methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    );
    headers.set("access-control-max-age", "86400");
    if (!allowAnyOrigin) headers.append("vary", "Origin");
  }
  headers.set("x-content-type-options", "nosniff");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function notFound(): Response {
  return new Response(JSON.stringify({ error: "Rota não encontrada." }), {
    status: 404,
    headers: jsonHeaders,
  });
}

function methodNotAllowed(): Response {
  return new Response(JSON.stringify({ error: "Método não permitido." }), {
    status: 405,
    headers: {
      ...jsonHeaders,
      allow: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    },
  });
}

async function route(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (path === "/health" && method === "GET") {
    return Response.json({ ok: true, service: "api-unk-music" });
  }
  if (path === "/api/openrouter-credits" && method === "GET") {
    if (!env.OPENROUTER_API_KEY?.trim()) {
      return Response.json(
        { error: "OPENROUTER_API_KEY não está configurada no Worker." },
        { status: 503 },
      );
    }

    const response = await fetch("https://openrouter.ai/api/v1/credits", {
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      },
    });

    if (!response.ok) {
      return Response.json(
        { error: "Falha ao consultar OpenRouter" },
        { status: response.status },
      );
    }

    const json = (await response.json()) as {
      data?: { total_credits?: unknown; total_usage?: unknown };
    };
    const total = Number(json.data?.total_credits ?? 0);
    const used = Number(json.data?.total_usage ?? 0);

    return Response.json({
      total_credits: total,
      total_usage: used,
      remaining: Number((total - used).toFixed(4)),
    });
  }
  if (path === "/api/perfis" && method === "GET")
    return getProfiles(request, env);
  if (path === "/api/perfis/me" && method === "GET")
    return getMyProfile(request, env);
  if (path === "/api/permissoes/me" && method === "GET")
    return getPermissions(request, env);
  if (path === "/api/djs" && method === "GET") return listDjs(request, env);
  if (path === "/api/produtores" && method === "GET")
    return listProducers(request, env);
  if (path === "/api/produtores" && method === "POST")
    return saveProducer(request, env);
  if (path === "/api/artist-intakes" && method === "GET")
    return getArtistIntakes(request, env);
  if (path === "/api/hermes/generate" && method === "POST")
    return generateWithHermes(request, env);
  if (path === "/api/artist-growth" && method === "GET")
    return getArtistGrowth(request, env);
  if (path === "/api/artist-growth" && method === "POST")
    return createArtistGrowthSnapshot(request, env);
  if (path === "/api/artist-deliveries/summary" && method === "GET")
    return getArtistDeliverySummary(request, env);
  if (path === "/api/creative-projects" && method === "GET")
    return listCreativeProjects(request, env);
  if (path === "/api/creative-projects" && method === "POST")
    return createCreativeProject(request, env);
  const creativeMessages = path.match(/^\/api\/creative-projects\/([^/]+)\/messages$/);
  if (creativeMessages && method === "GET")
    return getCreativeProjectMessages(request, env, creativeMessages[1]!);
  if (creativeMessages && method === "POST")
    return sendCreativeProjectMessage(request, env, creativeMessages[1]!);
  if (path === "/api/artist-intakes" && method === "POST")
    return createArtistIntake(request, env);
  if (path === "/api/artist-intakes/managed" && method === "POST")
    return saveManagedArtistIntake(request, env);
  if (path === "/api/artist-intakes/public" && method === "POST")
    return publicArtistIntake(request, env);
  if (path === "/api/artist-intakes/logo" && method === "GET")
    return getArtistIntakeLogo(request, env);
  if (path === "/api/artist-intakes/logo" && method === "POST")
    return uploadArtistIntakeLogo(request, env);
  if (path === "/api/artist-portal" && method === "GET")
    return getArtistPortal(request, env);
  const artistPortalFile = path.match(/^\/api\/artist-portal\/files\/([^/]+)$/);
  if (artistPortalFile && method === "GET")
    return getArtistPortalFile(request, env, artistPortalFile[1]!);
  if (path === "/api/artist-proposals/draft" && method === "POST")
    return saveArtistProposalDraft(request, env);
  if (
    path === "/api/artist-proposals/public" &&
    ["GET", "POST"].includes(method)
  )
    return publicArtistProposal(request, env);
  if (path === "/api/artist-proposals/respond" && method === "POST")
    return publicArtistProposal(request, env);
  if (path === "/api/artist-contracts/activate" && method === "POST")
    return activateArtistContract(request, env);
  if (path === "/api/app/dashboard" && method === "GET")
    return appDashboardRequest(request, env);
  if (path === "/api/app/dj-media/file" && method === "GET")
    return appDjMediaFileRequest(request, env);
  if (path === "/api/app/public/presskit" && method === "GET")
    return appPublicPresskitRequest(request, env);
  if (path === "/api/app/public/presskit/file" && method === "GET")
    return appPublicPresskitFileRequest(request, env);
  if (path === "/api/app/public/dj-profile" && method === "GET")
    return appPublicDjProfileRequest(request, env);

  const appFile = path.match(/^\/api\/app\/files\/([^/]+)$/);
  if (appFile && ["GET", "POST", "DELETE"].includes(method))
    return appFileRequest(request, env, appFile[1]!);
  const appResource = path.match(/^\/api\/app\/([^/]+)(?:\/([^/]+))?$/);
  if (appResource && ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method))
    return appResourceRequest(request, env, appResource[1]!, appResource[2]);

  const intakeAnswers = path.match(/^\/api\/artist-intakes\/([^/]+)\/answers$/);
  if (intakeAnswers && method === "GET")
    return getArtistAnswers(request, env, intakeAnswers[1]!);
  const intakeRequest = path.match(/^\/api\/artist-intakes\/([^/]+)\/request$/);
  if (intakeRequest && method === "POST")
    return createArtistServiceRequest(request, env, intakeRequest[1]!);
  const intakeUnpublish = path.match(
    /^\/api\/artist-intakes\/([^/]+)\/dossier\/unpublish$/,
  );
  if (intakeUnpublish && method === "POST")
    return unpublishArtistDossier(request, env, intakeUnpublish[1]!);
  const intakeDossierCover = path.match(/^\/api\/artist-intakes\/([^/]+)\/dossier\/cover$/);
  if (intakeDossierCover && method === "GET")
    return getArtistDossierCover(request, env, intakeDossierCover[1]!);
  const intakeDossier = path.match(/^\/api\/artist-intakes\/([^/]+)\/dossier$/);
  if (intakeDossier && method === "GET")
    return getArtistDossier(request, env, intakeDossier[1]!);
  if (intakeDossier && method === "PUT")
    return saveArtistDossier(request, env, intakeDossier[1]!);
  const proposalSend = path.match(/^\/api\/artist-proposals\/([^/]+)\/send$/);
  if (proposalSend && method === "POST")
    return sendArtistProposal(request, env, proposalSend[1]!);

  const profile = path.match(/^\/api\/perfis\/([^/]+)$/);
  if (profile && method === "GET") return getProfile(request, env, profile[1]!);
  if (profile && method === "PUT")
    return updateProfile(request, env, profile[1]!);
  const dj = path.match(/^\/api\/djs\/([^/]+)$/);
  if (dj && method === "GET") return getDj(request, env, dj[1]!);
  const producer = path.match(/^\/api\/produtores\/([^/]+)$/);
  if (producer && method === "GET")
    return getProducer(request, env, producer[1]!);
  if (producer && method === "PUT")
    return saveProducer(request, env, producer[1]!);
  if (producer && method === "DELETE")
    return deleteProducer(request, env, producer[1]!);

  return path.startsWith("/api/")
    ? method === "OPTIONS"
      ? methodNotAllowed()
      : notFound()
    : notFound();
}

export default {
  async fetch(request: Request, env: ArtistWorkerEnv): Promise<Response> {
    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }), request, env);
    }
    try {
      return withCors(await route(request, env), request, env);
    } catch (error) {
      console.error("[api-unk-music] unhandled error", error);
      return withCors(
        Response.json(
          { error: "O serviço não conseguiu concluir a solicitação." },
          { status: 500 },
        ),
        request,
        env,
      );
    }
  },
};
