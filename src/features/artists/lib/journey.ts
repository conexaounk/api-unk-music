export const journeySteps = [
  "Pré-cadastro",
  "Respostas recebidas",
  "Proposta enviada",
  "Aceita",
  "Pagamento conferido",
  "Portal ativo",
] as const;

export type JourneyInput = {
  intakeStatus: string;
  proposalStatus: string | null;
  contractStatus: string | null;
};

const accepted = ["Aceita", "accepted"];
const sent = ["Enviada", "Ajustes solicitados", "sent"];

/** Índice da etapa atual da jornada (0..5). */
export function journeyStage({
  intakeStatus,
  proposalStatus,
  contractStatus,
}: JourneyInput): number {
  if (contractStatus === "active") return 5;
  if (contractStatus) return 4;
  if (proposalStatus && accepted.includes(proposalStatus)) return 3;
  if (proposalStatus && sent.includes(proposalStatus)) return 2;
  if (intakeStatus === "completed") return 1;
  return 0;
}
