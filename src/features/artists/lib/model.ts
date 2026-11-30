export type Answer = string | string[];
export type Answers = Record<string, Answer>;
export type Question = {
  id: string;
  stage: 0 | 1 | 2;
  title: string;
  hint?: string;
  type: "text" | "choice" | "multi" | "visual" | "logo";
  options?: string[];
  optional?: boolean;
  visualSet?: "layout" | "color" | "type";
};
export const stages = ["Seu momento", "Nossa parceria", "Sua expressão"] as const;
export const questions: Question[] = [
  {
    id: "career_stage",
    stage: 0,
    title: "Em que momento está sua carreira?",
    type: "choice",
    options: [
      "Estou começando",
      "Já me apresento e quero crescer",
      "Estou reposicionando meu projeto",
      "Estou retomando minha carreira",
    ],
  },
  {
    id: "career_story",
    stage: 0,
    title: "Como seu projeto chegou até aqui?",
    hint: "Conte os passos importantes, experiências e o que faz hoje.",
    type: "text",
  },
  {
    id: "goals",
    stage: 0,
    title: "Qual mudança você quer conquistar nos próximos meses?",
    hint: "Pode ser um lançamento, uma presença mais consistente ou uma nova fase.",
    type: "text",
  },
  {
    id: "obstacles",
    stage: 0,
    title: "O que mais atrapalha seu próximo passo?",
    type: "multi",
    options: [
      "Não tenho uma direção clara",
      "Minha imagem não me representa",
      "Falta consistência nas redes",
      "Não sei o que comunicar",
      "Falta tempo ou equipe",
      "Não tenho materiais profissionais",
      "Ainda não sei identificar",
    ],
  },
  {
    id: "image_satisfaction",
    stage: 0,
    title: "Sua imagem atual representa o artista que você é?",
    type: "choice",
    options: [
      "Sim, me representa",
      "Em parte, precisa evoluir",
      "Não me representa mais",
      "Ainda não tenho uma imagem definida",
    ],
  },
  {
    id: "logo_satisfaction",
    stage: 0,
    title: "Como você se sente em relação à sua logo?",
    type: "choice",
    options: [
      "Estou satisfeito e quero manter",
      "Gosto, mas precisa de ajustes",
      "Não me representa e quero mudar",
      "Ainda não tenho logo",
      "Não sei avaliar",
    ],
  },
  {
    id: "instagram",
    stage: 0,
    title: "Onde podemos conhecer seu Instagram?",
    hint: "Informe seu @ ou um link de perfil. Ele ficará disponível para a equipe analisar.",
    type: "text",
    optional: true,
  },
  {
    id: "logo",
    stage: 0,
    title: "Quer nos mostrar sua logo atual?",
    hint: "PNG, JPG ou WEBP, até 5 MB. Se não tiver, pode continuar sem anexar.",
    type: "logo",
    optional: true,
  },
  {
    id: "wanted_services",
    stage: 1,
    title: "O que você imagina construir com a UNK?",
    hint: "Marque o que procura agora. Isso não limita o que podemos conversar depois.",
    type: "multi",
    options: [
      "Mídias sociais e conteúdo",
      "Identidade visual e logo",
      "Posicionamento e direção artística",
      "Bio, release e press kit",
      "Campanha de lançamento",
      "Acompanhamento contínuo",
      "Preciso entender por onde começar",
    ],
  },
  {
    id: "expectations",
    stage: 1,
    title: "O que faria essa parceria valer a pena para você?",
    hint: "Descreva o que espera receber e o que gostaria de sentir ao final.",
    type: "text",
  },
  {
    id: "timing",
    stage: 1,
    title: "Existe uma data importante para essa mudança?",
    hint: "Um lançamento, evento ou prazo. Se não houver, conte que está em aberto.",
    type: "text",
  },
  {
    id: "availability",
    stage: 1,
    title: "Como você consegue participar do processo?",
    type: "choice",
    options: [
      "Consigo produzir e participar toda semana",
      "Tenho pouco tempo e preciso de orientação",
      "Tenho equipe ou alguém para ajudar",
      "Preciso alinhar minha disponibilidade",
    ],
  },
  {
    id: "not_me",
    stage: 2,
    title: "O que você não quer transmitir como artista?",
    hint: "Escolha até três características que não combinam com a sua expressão.",
    type: "multi",
    options: [
      "Distância ou frieza",
      "Excesso ou exagero",
      "Agressividade",
      "Informalidade demais",
      "Uma imagem genérica",
      "Seriedade excessiva",
      "Uma imagem muito comercial",
    ],
  },
  {
    id: "layout_rejection",
    stage: 2,
    title: "Qual dessas composições menos representa você?",
    hint: "Ignore o texto. Observe o espaço, a organização e a intensidade visual.",
    type: "visual",
    visualSet: "layout",
    options: ["Editorial e espaçado", "Expressivo e sobreposto", "Modular e organizado"],
  },
  {
    id: "color_rejection",
    stage: 2,
    title: "Qual dessas atmosferas você evitaria?",
    hint: "A composição é a mesma. Desta vez, observe apenas as cores.",
    type: "visual",
    visualSet: "color",
    options: ["Neutros e contraste", "Cores elétricas", "Tons terrosos"],
  },
  {
    id: "type_rejection",
    stage: 2,
    title: "Qual dessas letras menos combina com seu nome?",
    hint: "A cor e a composição são iguais. Considere apenas a tipografia.",
    type: "visual",
    visualSet: "type",
    options: ["Serifada editorial", "Sem serifa geométrica", "Monoespaçada técnica"],
  },
  {
    id: "avoid_reason",
    stage: 2,
    title: "O que incomodou nas referências que você rejeitou?",
    hint: "Não precisa usar termos de design. Pode dizer “frio”, “cheio demais” ou simplesmente contar a sensação.",
    type: "text",
    optional: true,
  },
  {
    id: "boundaries",
    stage: 2,
    title: "O que não pode se perder nessa nova fase?",
    hint: "Uma história, um valor, uma atitude ou uma característica sua. Pode também dizer o que nunca quer parecer.",
    type: "text",
  },
];
export const visualAlternatives = ["Nenhuma das três me representa", "Ainda não sei avaliar"];
export function instagramUrl(value: string): string | null {
  const clean = value.trim();
  if (!clean) return null;
  const handle = clean.replace(/^@/, "");
  if (/^[a-zA-Z0-9._]{1,30}$/.test(handle)) return `https://www.instagram.com/${handle}/`;
  try {
    const url = new URL(clean.startsWith("http") ? clean : `https://${clean}`);
    if (!["instagram.com", "www.instagram.com"].includes(url.hostname) || url.protocol !== "https:")
      return null;
    const profile = url.pathname.split("/").filter(Boolean);
    if (
      profile.length !== 1 ||
      !/^[a-zA-Z0-9._]{1,30}$/.test(profile[0]) ||
      ["p", "reel", "stories", "explore"].includes(profile[0])
    )
      return null;
    return `https://www.instagram.com/${profile[0]}/`;
  } catch {
    return null;
  }
}
export function questionValid(question: Question, answer: Answer | undefined) {
  if (question.optional) return true;
  if (question.type === "multi" && !Array.isArray(answer)) return false;
  if (question.type !== "multi" && Array.isArray(answer)) return false;
  if (Array.isArray(answer))
    return (
      answer.length > 0 &&
      (question.id !== "not_me" || answer.length <= 3) &&
      answer.every((v) => question.options?.includes(v))
    );
  if (!answer?.trim()) return false;
  if (question.type === "choice") return question.options?.includes(answer) || false;
  if (question.type === "visual")
    return [...question.options!, ...visualAlternatives].includes(answer);
  return answer.trim().length >= 3;
}
export type Opportunity = { title: string; evidence: string; question: string };
export function opportunities(answers: Answers): Opportunity[] {
  const result: Opportunity[] = [];
  const wanted = Array.isArray(answers.wanted_services) ? answers.wanted_services : [];
  if (
    [
      "Gosto, mas precisa de ajustes",
      "Não me representa e quero mudar",
      "Ainda não tenho logo",
    ].includes(String(answers.logo_satisfaction))
  ) {
    result.push({
      title: wanted.includes("Identidade visual e logo")
        ? "Identidade visual já solicitada"
        : "Conversar sobre identidade visual",
      evidence: `Sobre a logo: “${answers.logo_satisfaction}”.`,
      question: "Você quer manter o foco inicial ou avaliar também a identidade visual?",
    });
  }
  if (
    [
      "Em parte, precisa evoluir",
      "Não me representa mais",
      "Ainda não tenho uma imagem definida",
    ].includes(String(answers.image_satisfaction))
  ) {
    result.push({
      title: "Investigar alinhamento de imagem",
      evidence: `Sobre a imagem: “${answers.image_satisfaction}”.`,
      question: "Em quais situações sua imagem deixa de representar você?",
    });
  }
  const obstacles = Array.isArray(answers.obstacles) ? answers.obstacles : [];
  if (
    obstacles.includes("Não tenho uma direção clara") ||
    obstacles.includes("Não sei o que comunicar")
  )
    result.push({
      title: "Avaliar uma etapa de posicionamento",
      evidence: obstacles
        .filter((v) => ["Não tenho uma direção clara", "Não sei o que comunicar"].includes(v))
        .join(" · "),
      question: "Faz sentido definir sua direção antes de produzir os materiais?",
    });
  return result;
}
