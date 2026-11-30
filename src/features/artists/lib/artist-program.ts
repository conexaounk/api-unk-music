export const PORTAL_MODULES = [
  {
    key: "branding",
    label: "Identidade & diagnóstico",
    detail: "Dossiê, posicionamento, bios e plano de ação.",
  },
  {
    key: "tasks",
    label: "Tarefas",
    detail: "Acompanhamento das atividades do projeto.",
  },
  {
    key: "studio",
    label: "Creative Studio",
    detail: "Materiais, arquivos e aprovações.",
  },
  {
    key: "social",
    label: "Social Hub",
    detail: "Planejamento e aprovação de redes sociais.",
  },
  {
    key: "evolution",
    label: "Evolução",
    detail: "Marcos e decisões do projeto.",
  },
  { key: "agenda", label: "Agenda", detail: "Reuniões e compromissos." },
] as const;
export type PortalModule = (typeof PORTAL_MODULES)[number]["key"];
export function modulesFrom(value: unknown): PortalModule[] {
  return Array.isArray(value)
    ? PORTAL_MODULES.filter((m) => value.includes(m.key)).map((m) => m.key)
    : [];
}
export function moduleForPath(path: string): PortalModule | null {
  const first = path.split("/")[1];
  return (
    (
      {
        branding: "branding",
        tasks: "tasks",
        studio: "studio",
        social: "social",
        evolution: "evolution",
        agenda: "agenda",
      } as Record<string, PortalModule>
    )[first || ""] ?? null
  );
}
export type Dossier = {
  artistName: string;
  subtitle: string;
  city: string;
  genre: string;
  coverUrl: string;
  summary: string;
  story: string;
  positioning: string;
  audience: string;
  promise: string;
  personality: string;
  tone: string;
  visualDirection: string;
  avoid: string;
  palette: { name: string; hex: string }[];
  diagnosis: {
    title: string;
    current: string;
    recommendation: string;
    priority: "alta" | "média" | "baixa";
  }[];
  bios: { title: string; text: string }[];
  actions: { title: string; description: string; due: string; owner: string }[];
  links: { label: string; url: string; note: string }[];
  socialAudit: { piece: string; metrics: string; interpretation: string; test: string }[];
  storyChapters: { title: string; show: string; audienceGets: string }[];
  channels: { channel: string; changes: string; role: string }[];
  contentPlan: { day: string; theme: string; format: string; objective: string }[];
  roadmap: { phase: string; deliverables: string; owners: string }[];
  metrics: { name: string; method: string; target: string }[];
  strategyNotes: { management: string; weeklyRoutine: string; scopeLimits: string };
};
export const emptyDossier = (name = ""): Dossier => ({
  artistName: name,
  subtitle: "Direção de marca & próximos movimentos",
  city: "",
  genre: "",
  coverUrl: "",
  summary: "",
  story: "",
  positioning: "",
  audience: "",
  promise: "",
  personality: "",
  tone: "",
  visualDirection: "",
  avoid: "",
  palette: [],
  diagnosis: [],
  bios: [],
  actions: [],
  links: [],
  socialAudit: [],
  storyChapters: [],
  channels: [],
  contentPlan: [],
  roadmap: [],
  metrics: [],
  strategyNotes: { management: "", weeklyRoutine: "", scopeLimits: "" },
});

const dossierArrayKeys = [
  "palette",
  "diagnosis",
  "bios",
  "actions",
  "links",
  "socialAudit",
  "storyChapters",
  "channels",
  "contentPlan",
  "roadmap",
  "metrics",
] as const;

export function textValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";

  const record = value as Record<string, unknown>;
  const labels: Record<string, string> = {
    assessment: "Avaliação",
    priorities: "Prioridades",
    positioning_status: "Status do posicionamento",
    proposed_positioning: "Posicionamento proposto",
  };
  const parts = Object.entries(record).flatMap(([key, nested]) => {
    const text = Array.isArray(nested)
      ? nested.map(textValue).filter(Boolean).join("; ")
      : textValue(nested);
    return text ? [`${labels[key] ?? key}: ${text}`] : [];
  });

  return parts.join("\n");
}

export function normalizeDossier(value: unknown, artistName = ""): Dossier {
  const defaults = emptyDossier(artistName);
  const saved =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const normalized = { ...defaults, ...saved } as Dossier;
  const textKeys = [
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

  for (const key of textKeys) {
    (normalized as unknown as Record<string, unknown>)[key] = textValue(
      saved[key] ?? defaults[key],
    );
  }

  for (const key of dossierArrayKeys) {
    let collection = saved[key];
    if (typeof collection === "string") {
      try {
        collection = JSON.parse(collection);
      } catch {
        collection = undefined;
      }
    }
    (normalized as unknown as Record<string, unknown>)[key] = Array.isArray(collection)
      ? collection
      : defaults[key];
  }

  const strategyNotes = saved.strategyNotes;
  normalized.strategyNotes = {
    ...defaults.strategyNotes,
    ...(strategyNotes && typeof strategyNotes === "object" && !Array.isArray(strategyNotes)
      ? (strategyNotes as Record<string, unknown>)
      : {}),
  };

  return normalized;
}

export function safeWebUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
export type ArtistContract = {
  id: string;
  intake_id: string;
  proposal_id: string;
  artist_user_id: string;
  kind: "project" | "roster";
  status: "active" | "suspended" | "closed";
  starts_on: string;
  ends_on: string | null;
  modules: PortalModule[];
  total: number;
  paid_amount: number;
  paid_at: string;
  payment_method: string;
  payment_reference: string;
  created_at: string;
};
export type ArtistAccess = {
  active: boolean;
  intake_id: string | null;
  modules: PortalModule[];
  contracts: ArtistContract[];
};
