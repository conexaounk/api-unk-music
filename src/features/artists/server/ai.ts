import { z } from "zod";
import type { ArtistWorkerEnv } from "./types";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  readJson,
  requireIntakeAdmin,
} from "./worker";

const promptSchema = z.string().trim().min(1).max(100000);

type AIKind = "chat" | "summary" | "dossier";

function normalizeBaseUrl(env: ArtistWorkerEnv): string {
  const raw = env.SERVICE_URL_HERMESAGENT?.trim()
    || env.SERVICE_FQDN_HERMESAGENT?.trim()
    || "";
  if (!raw) throw new ApiError("O serviço Hermes não está configurado.", 503);
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

function hermesText(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (!isRecord(value)) return null;
  const choices = value.choices;
  if (Array.isArray(choices) && isRecord(choices[0])) {
    const message = choices[0].message;
    if (isRecord(message)) {
      if (typeof message.content === "string") return message.content;
      if (Array.isArray(message.content)) {
        const text = message.content
          .filter(isRecord)
          .map((item) => typeof item.text === "string" ? item.text : "")
          .join("");
        if (text) return text;
      }
    }
  }
  for (const key of ["output_text", "response", "answer", "text", "message"] as const) {
    if (typeof value[key] === "string") return value[key];
  }
  return null;
}

function systemPrompt(kind: AIKind): string {
  if (kind === "summary") {
    return "Você é o assistente editorial da UNK Music. Gere uma síntese estratégica curta em português brasileiro, fiel aos dados fornecidos e sem inventar informações.";
  }
  if (kind === "dossier") {
    return "Você é o assistente editorial da UNK Music. Gere o dossiê artístico em português brasileiro, exclusivamente a partir dos dados fornecidos, sem inventar informações pessoais ou privadas. Responda em JSON válido.";
  }
  return "Você é o assistente da UNK Music. Responda em português brasileiro de forma clara, segura e fiel ao contexto fornecido.";
}

export async function hermesAIRequest(
  request: Request,
  env: ArtistWorkerEnv,
  kind: AIKind,
): Promise<Response> {
  return handleApi(async () => {
    await requireIntakeAdmin(request, env);

    const body = await readJson(request);
    if (!isRecord(body)) throw new ApiError("Corpo inválido.", 400);

    const promptValue = promptSchema.safeParse(body.prompt);
    if (!promptValue.success) throw new ApiError("Informe um prompt válido.", 400);

    const password = env.SERVICE_PASSWORD_HERMESAGENT?.trim();
    if (!password) throw new ApiError("A chave do Hermes não está configurada.", 503);

    let messages: unknown[] = [];
    if (Array.isArray(body.messages)) {
      messages = body.messages;
    } else {
      messages = [
        { role: "system", content: systemPrompt(kind) },
        { role: "user", content: promptValue.data },
      ];
    }

    const model = typeof body.model === "string" && body.model.trim()
      ? body.model.trim()
      : "hermes";
    const payload: Record<string, unknown> = {
      model,
      messages,
      temperature: typeof body.temperature === "number" ? body.temperature : 0.2,
    };
    if (kind === "dossier" || body.response_format !== undefined) {
      payload.response_format = body.response_format ?? { type: "json_object" };
    }

    const baseUrl = normalizeBaseUrl(env);
    const paths = ["/v1/chat/completions", "/chat/completions"];
    let upstreamResponse: Response | null = null;
    let upstreamText = "";

    for (const path of paths) {
      upstreamResponse = await fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: {
          "authorization": `Bearer ${password}`,
          "x-api-key": password,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(120000),
      });
      upstreamText = await upstreamResponse.text();
      if (upstreamResponse.status !== 404) break;
    }

    if (!upstreamResponse) throw new ApiError("O Hermes não respondeu.", 502);
    let parsed: unknown = null;
    try {
      parsed = upstreamText ? JSON.parse(upstreamText) : null;
    } catch {
      parsed = upstreamText;
    }

    if (!upstreamResponse.ok) {
      const message = isRecord(parsed) && typeof parsed.error === "string"
        ? parsed.error
        : isRecord(parsed) && isRecord(parsed.error) && typeof parsed.error.message === "string"
          ? parsed.error.message
          : "Não foi possível processar a solicitação no Hermes.";
      throw new ApiError(message, upstreamResponse.status >= 500 ? 502 : upstreamResponse.status);
    }

    const text = hermesText(parsed);
    if (!text) throw new ApiError("O Hermes respondeu em formato não reconhecido.", 502);

    let structured: unknown = text;
    if (kind === "dossier" || typeof body.response_format !== "undefined") {
      try {
        structured = JSON.parse(text);
      } catch {
        // Mantém o texto bruto quando o modelo não retornou JSON válido.
      }
    }
    return json({ kind, text, data: structured }, 200);
  });
}
