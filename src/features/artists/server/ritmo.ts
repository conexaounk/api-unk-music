// Cálculo do ritmo de entregas de uma cota. Sem dependências: roda no Worker
// e em qualquer script de teste.
//
// Regra: antes de `inicio_entregas_em` o esperado é 0; a partir daí cresce de
// forma linear até a quantidade total em `termina_em`. Estar a até
// TOLERANCIA_ENTREGAS de distância do esperado conta como "no ritmo".

export type PeriodoCota = "total" | "mensal";

export type CotaRitmo = {
  quantidade: number;
  periodo: PeriodoCota;
  inicia_em: string; // AAAA-MM-DD
  termina_em: string; // AAAA-MM-DD
  inicio_entregas_em: string | null; // AAAA-MM-DD
};

export type StatusRitmo =
  | "nao_iniciado"
  | "atrasado"
  | "no_ritmo"
  | "adiantado"
  | "concluido"
  | "excedido"
  | "encerrado";

export type ResultadoRitmo = {
  total_contratado: number;
  entregues: number;
  esperado: number; // uma casa decimal
  diferenca: number; // entregues - esperado, uma casa decimal
  restantes: number;
  dia_do_ciclo: number; // 0 antes do início, limitado a dias_do_ciclo
  dias_do_ciclo: number;
  dias_restantes: number;
  status: StatusRitmo;
};

export const TOLERANCIA_ENTREGAS = 1;

const DIA_MS = 86_400_000;

function utc(dia: string): number {
  const [ano, mes, dd] = dia.split("-").map(Number) as [number, number, number];
  return Date.UTC(ano, mes - 1, dd);
}

export function diasEntre(inicio: string, fim: string): number {
  return Math.round((utc(fim) - utc(inicio)) / DIA_MS);
}

/** Dia civil atual em America/Sao_Paulo, formato AAAA-MM-DD. */
export function hojeEmSaoPaulo(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

const umaCasa = (valor: number) => Math.round(valor * 10) / 10;

/** Cotas mensais valem `quantidade` por bloco de 30 dias do ciclo (mínimo 1). */
export function totalContratado(cota: CotaRitmo): number {
  if (cota.periodo === "total") return cota.quantidade;
  const dias = diasEntre(cota.inicia_em, cota.termina_em) + 1;
  return cota.quantidade * Math.max(1, Math.round(dias / 30));
}

export function esperadoNaData(cota: CotaRitmo, hoje: string): number {
  const total = totalContratado(cota);
  const comeco = cota.inicio_entregas_em ?? cota.inicia_em;
  if (hoje < comeco) return 0;
  if (hoje >= cota.termina_em) return total;
  const trecho = diasEntre(comeco, cota.termina_em);
  if (trecho <= 0) return total;
  return (total * diasEntre(comeco, hoje)) / trecho;
}

export function calcularRitmo(
  cota: CotaRitmo,
  entregues: number,
  hoje: string,
): ResultadoRitmo {
  const total = totalContratado(cota);
  const esperadoBruto = esperadoNaData(cota, hoje);
  const diferencaBruta = entregues - esperadoBruto;
  const comeco = cota.inicio_entregas_em ?? cota.inicia_em;
  const diasDoCiclo = diasEntre(cota.inicia_em, cota.termina_em) + 1;
  const diaDoCiclo = Math.min(
    diasDoCiclo,
    Math.max(0, diasEntre(cota.inicia_em, hoje) + 1),
  );

  let status: StatusRitmo;
  if (entregues > total) status = "excedido";
  else if (entregues === total) status = "concluido";
  else if (hoje > cota.termina_em) status = "encerrado";
  else if (hoje < comeco) status = entregues > 0 ? "adiantado" : "nao_iniciado";
  else if (diferencaBruta < -TOLERANCIA_ENTREGAS) status = "atrasado";
  else if (diferencaBruta > TOLERANCIA_ENTREGAS) status = "adiantado";
  else status = "no_ritmo";

  return {
    total_contratado: total,
    entregues,
    esperado: umaCasa(esperadoBruto),
    diferenca: umaCasa(diferencaBruta),
    restantes: Math.max(0, total - entregues),
    dia_do_ciclo: diaDoCiclo,
    dias_do_ciclo: diasDoCiclo,
    dias_restantes: Math.max(0, diasEntre(hoje, cota.termina_em)),
    status,
  };
}
