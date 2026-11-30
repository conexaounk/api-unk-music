import { z } from "zod";

export const proposalStatuses = [
  "Rascunho",
  "Enviada",
  "Ajustes solicitados",
  "Aceita",
  "Recusada",
  "Expirada",
] as const;

export type ProposalService = {
  service_id: string | null;
  name: string;
  description: string;
  deliverables: string[];
  billing_unit: string;
  unit_price: number;
  quantity: number;
  total: number;
};

export type ProposalScope = {
  services: ProposalService[];
  portal_modules: string[];
  duration_days: number;
  activation_amount: number;
  conditions: string;
  objective: string;
  [extra: string]: unknown;
};

export type ProposalRow = {
  id: string;
  request_id: string;
  title: string;
  version: number;
  status: string;
  total: number;
  valid_until: string | null;
  private_token: string;
  sent_at: string | null;
  accepted_at: string | null;
  accepted_name: string | null;
  responded_at: string | null;
  artist_comment: string | null;
  created_at: string;
  scope: ProposalScope;
};

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function normalizeScope(raw: unknown): ProposalScope {
  const s = asRecord(raw);
  const services = Array.isArray(s.services)
    ? s.services.map((x) => {
        const r = asRecord(x);
        const unit = Number(r.unit_price) || 0,
          qty = Number(r.quantity) || 1;
        return {
          service_id: typeof r.service_id === "string" ? r.service_id : null,
          name: String(r.name ?? ""),
          description: String(r.description ?? ""),
          deliverables: Array.isArray(r.deliverables) ? r.deliverables.map(String) : [],
          billing_unit: String(r.billing_unit ?? "projeto"),
          unit_price: unit,
          quantity: qty,
          total: unit * qty,
        };
      })
    : [];
  return {
    ...s,
    services,
    portal_modules: Array.isArray(s.portal_modules) ? s.portal_modules.map(String) : [],
    duration_days: Number(s.duration_days) || 90,
    activation_amount: Number(s.activation_amount) || 0,
    conditions: String(
      s.conditions ??
        "A contratação começa após confirmação das condições e do primeiro pagamento.",
    ),
    objective: String(s.objective ?? ""),
  };
}

/** Total da proposta = soma de preço × quantidade de cada serviço. */
export const proposalTotal = (services: Pick<ProposalService, "unit_price" | "quantity">[]) =>
  services.reduce((sum, s) => sum + (Number(s.unit_price) || 0) * (Number(s.quantity) || 0), 0);

export const sendableSchema = z
  .object({
    title: z.string().trim().min(3, "Dê um título à proposta."),
    services: z.array(z.object({ name: z.string() })).min(1, "Escolha ao menos um serviço."),
    portal_modules: z.array(z.string()).min(1, "Libere ao menos um módulo do portal."),
    duration_days: z
      .number()
      .int()
      .min(1, "Duração mínima de 1 dia.")
      .max(3660, "Duração máxima de 3660 dias."),
    total: z.number().positive("O total precisa ser maior que zero."),
    activation_amount: z.number().positive("Informe o valor de entrada."),
  })
  .refine((v) => v.activation_amount <= v.total, {
    message: "A entrada não pode passar do total.",
    path: ["activation_amount"],
  });

/** Primeiro erro que impede o envio, ou null. */
export function sendBlocker(input: z.input<typeof sendableSchema>): string | null {
  const r = sendableSchema.safeParse(input);
  return r.success ? null : (r.error.issues[0]?.message ?? "Proposta incompleta.");
}
