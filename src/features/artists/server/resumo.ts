import { calcularRitmo, type PeriodoCota } from "./ritmo";

export type CotaRow = {
  id: string;
  contrato_id: string | null;
  tipo: string;
  rotulo: string;
  quantidade: number;
  periodo: PeriodoCota;
  inicia_em: string;
  termina_em: string;
  inicio_entregas_em: string | null;
  observacao: string;
};

export type ContagemRow = {
  cota_id: string | null;
  situacao: string;
  fora_do_escopo: number;
  total: number;
};

type Contagem = {
  entregues: number;
  em_andamento: number;
  briefing: number;
};

const vazia = (): Contagem => ({ entregues: 0, em_andamento: 0, briefing: 0 });

/**
 * Monta o resumo do contador de um artista.
 *
 * - Cada cota recebe o ritmo calculado em ritmo.ts.
 * - Entrega marcada como fora do escopo não conta para nenhuma cota: aparece em
 *   `extras` (é o alerta de "entregando demais").
 * - Entrega sem cota (ou com cota de outro artista) e dentro do escopo aparece
 *   em `sem_cota` para ser vinculada.
 */
export function resumirEntregas(
  cotas: CotaRow[],
  contagens: ContagemRow[],
  hoje: string,
) {
  const idsDeCotas = new Set(cotas.map((cota) => cota.id));
  const porCota = new Map<string, Contagem>();
  const extras = vazia();
  const semCota = vazia();

  for (const linha of contagens) {
    let alvo: Contagem;
    if (linha.fora_do_escopo) alvo = extras;
    else if (linha.cota_id && idsDeCotas.has(linha.cota_id)) {
      alvo = porCota.get(linha.cota_id) ?? vazia();
      porCota.set(linha.cota_id, alvo);
    } else alvo = semCota;

    if (linha.situacao === "entregue") alvo.entregues += linha.total;
    else if (linha.situacao === "briefing") alvo.briefing += linha.total;
    else alvo.em_andamento += linha.total;
  }

  return {
    hoje,
    cotas: cotas.map((cota) => {
      const contagem = porCota.get(cota.id) ?? vazia();
      return {
        id: cota.id,
        contrato_id: cota.contrato_id,
        tipo: cota.tipo,
        rotulo: cota.rotulo,
        quantidade: cota.quantidade,
        periodo: cota.periodo,
        inicia_em: cota.inicia_em,
        termina_em: cota.termina_em,
        inicio_entregas_em: cota.inicio_entregas_em,
        observacao: cota.observacao,
        em_andamento: contagem.em_andamento,
        em_briefing: contagem.briefing,
        ...calcularRitmo(cota, contagem.entregues, hoje),
      };
    }),
    extras,
    sem_cota: semCota,
  };
}
