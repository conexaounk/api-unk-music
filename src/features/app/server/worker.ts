import { z } from "zod";
import {
  ApiError,
  handleApi,
  isRecord,
  json,
  readJson,
  requireIntakeAdmin,
  requireUserId,
} from "../../artists/server/worker";
import type { ArtistWorkerEnv } from "../../artists/server/types";

type ResourceConfig = {
  table: string;
  primaryKey: string;
  fields: Record<string, string>;
  readOnlyFields?: string[];
  intakeScoped?: boolean;
  jsonFields?: string[];
  booleanFields?: string[];
  ownerField?: string;
  ownerIntakeScoped?: boolean;
};

const AUDIO_PREFIX = "audio/";
const DJ_AVATAR_PREFIX = "avatar-djs/";
const DJ_MEDIA_PREFIX = "dj-media/";

const resources: Record<string, ResourceConfig> = {
  profiles: {
    table: "perfis",
    primaryKey: "id",
    jsonFields: ["appearance_theme"],
    booleanFields: ["admin"],
    fields: {
      id: "id",
      email: "email",
      full_name: "nome_completo",
      artist_name: "nome_artista",
      avatar_url: "url_avatar",
      background_url: "url_fundo",
      admin: "e_administrador",
      role: "papel",
      status: "situacao",
      phone: "telefone",
      whatsapp: "whatsapp",
      location: "localizacao",
      pix_key: "chave_pix",
      instagram_url: "url_instagram",
      instagram_unk_url: "url_instagram_unk",
      soundcloud_url: "url_soundcloud",
      tiktok_url: "url_tiktok",
      youtube_url: "url_youtube",
      portfolio_url: "url_portfolio",
      bio: "biografia",
      birth_date: "data_nascimento",
      cpf: "cpf",
      genre: "genero",
      base_price: "preco_base",
      goals: "metas",
      rider_requirements: "requisitos_rider",
      program_start: "inicio_programa",
      text_color: "cor_texto",
      background_color: "cor_fundo",
      avatar_emoji: "emoji_avatar",
      appearance_theme: "tema_aparencia",
      updated_at: "atualizado_em",
      created_at: "criado_em",
      intake_id: "cadastro_artista_id",
    },
  },
  "company-settings": {
    table: "configuracoes_empresa",
    primaryKey: "id",
    booleanFields: ["shared_with_admin"],
    fields: {
      id: "id",
      company_name: "nome_empresa",
      name: "nome_empresa",
      address: "endereco",
      city: "cidade",
      state: "estado",
      cnpj: "cnpj",
      email: "email",
      phone: "telefone",
      whatsapp_number: "numero_whatsapp",
      instagram_url: "url_instagram",
      website: "site",
      logo_url: "url_logo",
      bank_name: "nome_banco",
      bank_account: "conta_bancaria",
      pix_key: "chave_pix",
      default_commission_rate: "taxa_comissao_padrao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "user-projects": {
    table: "projetos_usuarios",
    primaryKey: "id",
    ownerField: "usuario_id",
    fields: {
      id: "id",
      user_id: "usuario_id",
      title: "titulo",
      description: "descricao",
      status: "situacao",
      theme: "tema",
      progress: "progresso",
      shared_with_admin: "compartilhado_com_administrador",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  djs: {
    table: "djs",
    primaryKey: "id",
    jsonFields: ["visual_identity"],
    booleanFields: ["active", "unkash_active"],
    fields: {
      id: "id",
      auth_user_id: "usuario_autenticacao_id",
      artist_name: "nome_artista",
      full_name: "nome_completo",
      email: "email",
      genre: "genero",
      location: "localizacao",
      birth_date: "data_nascimento",
      cpf: "cpf",
      whatsapp: "whatsapp",
      avatar_url: "url_avatar",
      background_url: "url_imagem_fundo",
      background_image_url: "url_imagem_fundo",
      instagram_url: "url_instagram",
      soundcloud_url: "url_soundcloud",
      tiktok_url: "url_tiktok",
      youtube_url: "url_youtube",
      portfolio_url: "url_portfolio",
      visual_identity_url: "url_identidade_visual",
      branding_url: "url_identidade_visual",
      visual_identity: "identidade_visual",
      base_price: "preco_base",
      active: "esta_ativo",
      is_active: "esta_ativo",
      unkash_active: "unkash_ativo",
      unkash_enabled: "unkash_ativo",
      pix_key: "chave_pix",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "dj-media": {
    table: "midias_dj",
    primaryKey: "id",
    booleanFields: ["active"],
    fields: {
      id: "id",
      dj_id: "dj_id",
      file_name: "nome_arquivo",
      file_url: "url_arquivo",
      file_type: "tipo_arquivo",
      file_size: "tamanho_arquivo",
      category: "categoria",
      description: "descricao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "admin-events": {
    table: "eventos_admin",
    primaryKey: "id",
    jsonFields: ["key_points", "next_steps"],
    fields: {
      id: "id",
      title: "titulo",
      event_name: "nome_evento",
      description: "descricao",
      event_date: "data_evento",
      event_time: "horario_evento",
      event_type: "tipo_evento",
      contract_type: "tipo_contrato",
      status: "situacao",
      location: "localizacao",
      place: "local",
      city: "cidade",
      creator_role: "papel_criador",
      dj_id: "dj_id",
      producer_id: "produtor_id",
      user_id: "usuario_id",
      cache_value: "valor_cache",
      commission_rate: "taxa_comissao",
      payment_status: "situacao_pagamento",
      payment_method: "metodo_pagamento",
      paid_at: "pago_em",
      payment_receipt_url: "url_comprovante_pagamento",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "agenda-items": {
    table: "itens_agenda",
    primaryKey: "id",
    ownerField: "usuario_id",
    jsonFields: ["deliverables", "required_ids", "included_ids"],
    fields: {
      id: "id",
      user_id: "usuario_id",
      dj_id: "dj_id",
      title: "titulo",
      description: "descricao",
      date: "data",
      category: "categoria",
      status: "situacao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-agenda": {
    table: "itens_agenda",
    primaryKey: "id",
    ownerField: "usuario_id",
    ownerIntakeScoped: true,
    intakeScoped: true,
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      user_id: "usuario_id",
      dj_id: "dj_id",
      title: "titulo",
      description: "descricao",
      date: "data",
      category: "categoria",
      status: "situacao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "event-djs": {
    table: "eventos_djs",
    primaryKey: "id",
    jsonFields: ["modules", "proposal_reference"],
    fields: {
      id: "id",
      event_id: "evento_id",
      dj_id: "dj_id",
      fee: "valor_cache",
      tax: "taxa",
      payment_status: "situacao_pagamento",
      payment_method: "metodo_pagamento",
      payment_approved_at: "pagamento_aprovado_em",
      payment_sent_at: "pagamento_enviado_em",
      receipt_url: "url_recibo_pagamento",
      producer_profile_id: "perfil_produtor_id",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  producers: {
    table: "produtores",
    primaryKey: "id",
    fields: {
      id: "id",
      profile_id: "perfil_id",
      responsible_name: "nome_responsavel",
      contact_name: "pessoa_contato",
      contact_phone: "telefone_contato",
      commercial_phone: "telefone_comercial",
      company_name: "nome_empresa",
      fantasy_name: "nome_fantasia",
      trade_name: "nome_fantasia",
      email: "email",
      cnpj: "cnpj",
      address: "endereco",
      city: "cidade",
      state: "estado",
      zip_code: "cep",
      avatar_url: "url_avatar",
      logo_url: "url_logo",
      website: "site",
      bank_name: "nome_banco",
      agency: "agencia",
      account_number: "numero_conta",
      bank_account: "conta_bancaria",
      unk_pix: "unk_pix",
      admin_notes: "notas_administrativas",
      commission_rate: "taxa_comissao_padrao",
      rating: "avaliacao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "shared-media-links": {
    table: "links_midias_compartilhadas",
    primaryKey: "id",
    fields: {
      id: "id",
      dj_id: "dj_id",
      user_id: "usuario_id",
      public_slug: "slug_publico",
      sent_to: "enviado_para",
      duration_days: "duracao_dias",
      duration_text: "duracao_dias_texto",
      expires_at: "expira_em",
      pin_window_start: "inicio_janela_pin",
      pin_failures: "falhas_pin",
      access_count: "quantidade_acessos",
      last_accessed_at: "ultimo_acesso_em",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "welcome-phrases": {
    table: "frases_boas_vindas",
    primaryKey: "id",
    fields: { id: "id", phrases: "frases" },
  },
  "audio-settings": {
    table: "configuracoes_audio_login",
    primaryKey: "id",
    booleanFields: ["is_active"],
    fields: {
      id: "id",
      profile_id: "perfil_id",
      audio_url: "url_audio",
      song_name: "nome_musica",
      composer: "compositor",
      audio_duration: "duracao_audio",
      trim_start: "inicio_corte",
      trim_end: "fim_corte",
      volume: "volume",
      is_active: "esta_ativo",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "service-calendar-items": {
    table: "itens_calendario_servico_artistico",
    primaryKey: "id",
    fields: {
      id: "id",
      project_id: "projeto_id",
      title: "titulo",
      theme: "tema",
      objective: "objetivo",
      summary: "resumo",
      type: "tipo",
      format: "formato",
      suggested_date: "data_sugerida",
      event_time: "horario_evento",
      location: "local",
      key_points: "pontos_chave",
      next_steps: "proximos_passos",
      guidance: "orientacoes",
      caption: "legenda",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  notifications: {
    table: "notificacoes_servico_artistico",
    primaryKey: "id",
    fields: {
      id: "id",
      recipient_id: "usuario_destinatario_id",
      request_id: "solicitacao_id",
      project_id: "projeto_id",
      type: "tipo",
      message: "mensagem",
      read_at: "lida_em",
      created_at: "criado_em",
    },
  },
  "service-catalog": {
    table: "catalogo_servicos_artistico",
    primaryKey: "id",
    fields: {
      id: "id",
      name: "nome",
      description: "descricao",
      deliverables: "entregaveis",
      unit_price: "preco_sugerido",
      billing_unit: "unidade_cobranca",
      active: "ativo",
      order: "ordem",
      kind: "tipo",
      required_ids: "ids_requeridos",
      included_ids: "ids_incluidos",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "investment-ranges": {
    table: "faixas_investimento_artistico",
    primaryKey: "id",
    fields: {
      id: "id",
      label: "rotulo",
      active: "ativo",
      order: "ordem",
      created_at: "criado_em",
    },
  },
  contracts: {
    table: "contratos_artistas_unk",
    primaryKey: "id",
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      artist_user_id: "usuario_artista_id",
      proposal_id: "proposta_id",
      project_id: "projeto_id",
      type: "tipo",
      modules: "modulos",
      status: "situacao",
      paid_amount: "valor_pago",
      total_value: "valor_total",
      paid_at: "pago_em",
      payment_method: "metodo_pagamento",
      payment_reference: "referencia_pagamento",
      proposal_reference: "proposta_referencia",
      starts_at: "inicia_em",
      ends_at: "termina_em",
      created_by: "criado_por",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-files": {
    table: "arquivos_area_artista",
    primaryKey: "id",
    intakeScoped: true,
    readOnlyFields: ["created_by", "version", "size", "type"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      name: "nome",
      folder: "pasta",
      approval: "aprovacao",
      size: "tamanho",
      storage_path: "caminho_armazenamento",
      type: "tipo",
      version: "versao",
      created_by: "criado_por",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-file-comments": {
    table: "comentarios_arquivos_artista",
    primaryKey: "id",
    readOnlyFields: ["file_id", "author_id", "author_name"],
    fields: {
      id: "id",
      file_id: "arquivo_id",
      author_id: "autor_id",
      author_name: "nome_autor",
      body: "conteudo",
      created_at: "criado_em",
    },
  },
  "artist-workspace-decisions": {
    table: "decisoes_area_artista",
    primaryKey: "id",
    intakeScoped: true,
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      title: "titulo",
      note: "observacao",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-posts": {
    table: "publicacoes_area_artista",
    primaryKey: "id",
    intakeScoped: true,
    booleanFields: ["portal_visible"],
    readOnlyFields: ["artist_feedback", "approved_at"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      title: "titulo",
      description: "descricao",
      channel: "canal",
      status: "situacao",
      scheduled_for: "agendado_para",
      caption: "legenda",
      script: "roteiro",
      hashtags: "marcadores",
      media_url: "url_midia",
      link: "link",
      artist_feedback: "feedback_artista",
      approved_at: "aprovado_em",
      portal_visible: "visivel_portal",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-tasks": {
    table: "tarefas_area_artista",
    primaryKey: "id",
    intakeScoped: true,
    jsonFields: ["checklist"],
    readOnlyFields: ["created_by"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      title: "titulo",
      description: "descricao",
      status: "situacao",
      priority: "prioridade",
      assignee: "responsavel",
      due_date: "data_limite",
      position: "posicao",
      checklist: "checklist",
      created_by: "criado_por",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-workspace-milestones": {
    table: "marcos_area_artista",
    primaryKey: "id",
    intakeScoped: true,
    booleanFields: ["done"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      title: "titulo",
      phase: "fase",
      done: "concluido",
      done_at: "concluido_em",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-quotas": {
    table: "cotas_entrega_artista",
    primaryKey: "id",
    intakeScoped: true,
    readOnlyFields: ["created_by"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      contract_id: "contrato_id",
      type: "tipo",
      label: "rotulo",
      quantity: "quantidade",
      period: "periodo",
      starts_on: "inicia_em",
      ends_on: "termina_em",
      delivery_starts_on: "inicio_entregas_em",
      note: "observacao",
      created_by: "criado_por",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-deliveries": {
    table: "entregas_artista",
    primaryKey: "id",
    intakeScoped: true,
    jsonFields: ["briefing"],
    booleanFields: ["out_of_scope"],
    readOnlyFields: ["created_by"],
    fields: {
      id: "id",
      intake_id: "cadastro_artista_id",
      quota_id: "cota_id",
      creative_project_id: "projeto_criativo_id",
      title: "titulo",
      format: "formato",
      status: "situacao",
      briefing: "briefing",
      out_of_scope: "fora_do_escopo",
      post_id: "publicacao_id",
      file_id: "arquivo_id",
      due_at: "prazo_em",
      delivered_at: "entregue_em",
      created_by: "criado_por",
      created_at: "criado_em",
      updated_at: "atualizado_em",
    },
  },
  "artist-intakes": {
    table: "cadastros_artistas",
    primaryKey: "id",
    jsonFields: ["answers"],
    readOnlyFields: ["created_by", "token_hash", "expires_at"],
    fields: {
      id: "id",
      artist_name: "nome_artista",
      artist_user_id: "usuario_artista_id",
      genre: "genero",
      status: "situacao",
      answers: "respostas",
      consented_at: "consentimento_em",
      created_at: "criado_em",
      created_by: "criado_por",
      expires_at: "expira_em",
      notes: "notas_internas",
      logo_name: "nome_logo",
      logo_path: "caminho_logo",
      questionnaire_version: "versao_questionario",
      submitted_at: "enviado_em",
      updated_at: "atualizado_em",
      workspace_released_at: "area_liberada_em",
      token_hash: "hash_token",
    },
  },
  "artistic-service-requests": {
    table: "solicitacoes_servico_artistico",
    primaryKey: "id",
    jsonFields: [
      "attachments",
      "identity_info",
      "links",
      "needs",
      "objectives",
      "project_info",
    ],
    booleanFields: ["privacy_confirmed"],
    fields: {
      id: "id",
      artist_name: "nome_artista",
      artist_user_id: "usuario_artista_id",
      attachments: "anexos",
      city_state: "cidade_estado",
      created_at: "criado_em",
      email: "email",
      full_name: "nome_completo",
      identity_info: "dados_identidade",
      internal_notes: "notas_internas",
      links: "links",
      needs: "necessidades",
      next_step: "proxima_etapa",
      objectives: "objetivos",
      privacy_confirmed: "privacidade_confirmada",
      project_info: "dados_projeto",
      source_intake_id: "cadastro_origem_id",
      status: "situacao",
      updated_at: "atualizado_em",
      website: "site",
      whatsapp: "whatsapp",
    },
  },
  "artistic-service-proposals": {
    table: "propostas_servico_artistico",
    primaryKey: "id",
    readOnlyFields: ["private_token", "created_by"],
    jsonFields: ["artist_selection", "scope"],
    fields: {
      id: "id",
      accepted_at: "aceito_em",
      accepted_name: "nome_aceite",
      artist_comment: "comentario_artista",
      artist_selection: "selecao_artista",
      artist_selection_saved_at: "selecao_artista_salva_em",
      created_at: "criado_em",
      created_by: "criado_por",
      private_token: "token_privado",
      request_id: "solicitacao_id",
      responded_at: "respondido_em",
      responded_by_user: "respondido_por_usuario",
      scope: "escopo",
      sent_at: "enviado_em",
      status: "situacao",
      title: "titulo",
      total: "valor_total",
      updated_at: "atualizado_em",
      valid_until: "valido_ate",
      version: "versao",
    },
  },
};

const resourceAliases: Record<string, string> = {
  agenda: "agenda-items",
  agenda_items: "agenda-items",
  "agenda-items": "agenda-items",
  "admin-events": "admin-events",
  admin_events: "admin-events",
  projects: "user-projects",
  "user-projects": "user-projects",
  settings: "company-settings",
  "company-settings": "company-settings",
  company_settings: "company-settings",
  contracts: "contracts",
  media: "dj-media",
  "dj-media": "dj-media",
  dj_media: "dj-media",
  "media-links": "shared-media-links",
  shared_media_links: "shared-media-links",
  "audio-settings": "audio-settings",
  audio_settings: "audio-settings",
  notifications: "notifications",
  intakes: "artist-intakes",
  "artist-intakes": "artist-intakes",
  requests: "artistic-service-requests",
  "artistic-service-requests": "artistic-service-requests",
  service_requests: "artistic-service-requests",
  proposals: "artistic-service-proposals",
  "artistic-service-proposals": "artistic-service-proposals",
  service_proposals: "artistic-service-proposals",
  "service-catalog": "service-catalog",
  service_catalog: "service-catalog",
  "investment-ranges": "investment-ranges",
  investment_ranges: "investment-ranges",
};

const idSchema = z.string().min(1).max(200);

function reverseFields(config: ResourceConfig): Record<string, string> {
  return Object.fromEntries(
    Object.entries(config.fields).map(([api, db]) => [db, api]),
  );
}

function dbRow(
  config: ResourceConfig,
  row: Record<string, unknown>,
): Record<string, unknown> {
  const reverse = reverseFields(config);
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const apiKey = reverse[key];
    if (!apiKey) continue;
    if (config.booleanFields?.includes(apiKey)) {
      mapped[apiKey] = value === null ? null : Boolean(value);
    } else if (
      config.jsonFields?.includes(apiKey) &&
      typeof value === "string"
    ) {
      try {
        mapped[apiKey] = JSON.parse(value) as unknown;
      } catch {
        throw new Error(`O campo ${apiKey} contém JSON inválido no D1.`);
      }
    } else {
      mapped[apiKey] = value;
    }
  }
  if (config.table === "djs") {
    mapped.background_image_url = mapped.background_url ?? null;
    mapped.branding_url = mapped.visual_identity_url ?? null;
    mapped.is_active = mapped.active ?? null;
    mapped.unkash_enabled = mapped.unkash_active ?? null;
  }
  return mapped;
}

function dbPayload(
  config: ResourceConfig,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (config.table === "djs") {
    payload = { ...payload };
    if (payload.background_image_url !== undefined && payload.background_url === undefined) payload.background_url = payload.background_image_url;
    if (payload.branding_url !== undefined && payload.visual_identity_url === undefined) payload.visual_identity_url = payload.branding_url;
    if (payload.is_active !== undefined && payload.active === undefined) payload.active = payload.is_active;
    if (payload.unkash_enabled !== undefined && payload.unkash_active === undefined) payload.unkash_active = payload.unkash_enabled;
    delete payload.background_image_url; delete payload.branding_url; delete payload.is_active; delete payload.unkash_enabled;
  }
  if (config.table === "configuracoes_audio_login") {
    payload = { ...payload };
    if (payload.duration !== undefined && payload.audio_duration === undefined) payload.audio_duration = payload.duration;
    if (payload.start !== undefined && payload.trim_start === undefined) payload.trim_start = payload.start;
    if (payload.end !== undefined && payload.trim_end === undefined) payload.trim_end = payload.end;
    if (payload.active !== undefined && payload.is_active === undefined) payload.is_active = payload.active;
    delete payload.duration; delete payload.start; delete payload.end; delete payload.active;
  }
  const reverse = reverseFields(config);
  for (const [key, value] of Object.entries(payload)) {
    const apiKey = config.fields[key] ? key : reverse[key];
    if (apiKey && config.readOnlyFields?.includes(apiKey)) {
      throw new ApiError(`Campo somente leitura: ${key}`, 400);
    }
    const dbKey = config.fields[key] ?? key;
    if (!Object.values(config.fields).includes(dbKey)) {
      throw new ApiError(`Campo não permitido: ${key}`, 400);
    }
    if (value === undefined) continue;
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      result[dbKey] = typeof value === "boolean" ? (value ? 1 : 0) : value;
    } else {
      result[dbKey] = JSON.stringify(value);
    }
  }
  return result;
}

function placeholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(", ");
}

async function requireResourceActor(
  request: Request,
  env: ArtistWorkerEnv,
  config: ResourceConfig,
  intakeId: string | null,
): Promise<string> {
  if (config.ownerIntakeScoped) {
    await requireIntakeAdmin(request, env);
    if (!intakeId) throw new ApiError("Informe o cadastro do artista.", 400);
    const intake = await env.DB.prepare(
      "SELECT usuario_artista_id FROM cadastros_artistas WHERE id = ?",
    )
      .bind(await assertIntakeExists(env, intakeId))
      .first<{ usuario_artista_id: string | null }>();
    if (!intake?.usuario_artista_id) {
      throw new ApiError(
        "O artista ainda não possui uma conta vinculada.",
        409,
      );
    }
    return intake.usuario_artista_id;
  }
  return config.ownerField
    ? requireUserId(request, env)
    : requireIntakeAdmin(request, env);
}

async function hashSha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function assertStudioFileScope(
  env: ArtistWorkerEnv,
  intakeId: string,
  fileId: string,
): Promise<void> {
  const file = await env.DB.prepare(
    `SELECT 1 AS present
       FROM arquivos_area_artista
      WHERE id = ? AND cadastro_artista_id = ?`,
  )
    .bind(fileId, intakeId)
    .first<{ present: number }>();
  if (!file)
    throw new ApiError("Material não encontrado para este artista.", 404);
}

async function assertIntakeExists(
  env: ArtistWorkerEnv,
  intakeId: unknown,
): Promise<string> {
  if (
    typeof intakeId !== "string" ||
    !z.string().uuid().safeParse(intakeId).success
  ) {
    throw new ApiError("Cadastro de artista inválido.", 400);
  }
  const intake = await env.DB.prepare(
    "SELECT 1 AS present FROM cadastros_artistas WHERE id = ?",
  )
    .bind(intakeId)
    .first<{ present: number }>();
  if (!intake) throw new ApiError("Cadastro de artista não encontrado.", 404);
  return intakeId;
}

export async function appResourceRequest(
  request: Request,
  env: ArtistWorkerEnv,
  resourceName: string,
  resourceId?: string,
): Promise<Response> {
  return handleApi(async () => {
    const canonicalResourceName = resourceAliases[resourceName] ?? resourceName;
    const config = resources[canonicalResourceName];
    if (!config) throw new ApiError("Recurso não encontrado.", 404);
    const url = new URL(request.url);
    const intakeScoped = config.intakeScoped || config.ownerIntakeScoped;
    const intakeId = intakeScoped ? url.searchParams.get("intake_id") : null;
    let authenticatedUserId: string | null = null;
    if (intakeScoped && request.method !== "POST") {
      authenticatedUserId = await requireIntakeAdmin(request, env);
      await assertIntakeExists(env, intakeId);
    }
    let scopedCommentBody: Record<string, unknown> | null = null;
    let scopedCommentFileId: string | null = null;
    let scopedCommentAuthorId: string | null = null;
    if (resourceName === "artist-workspace-file-comments") {
      scopedCommentAuthorId = await requireIntakeAdmin(request, env);
      const intakeId = url.searchParams.get("intake_id");
      if (!intakeId || !z.string().uuid().safeParse(intakeId).success) {
        throw new ApiError(
          "Informe o cadastro do artista para acessar os comentários.",
          400,
        );
      }
      if (request.method === "POST") {
        const body = await readJson(request);
        if (!isRecord(body) || typeof body.file_id !== "string") {
          throw new ApiError("Informe o material do comentário.", 400);
        }
        await assertStudioFileScope(env, intakeId, body.file_id);
        scopedCommentFileId = body.file_id;
        scopedCommentBody = { ...body };
        delete scopedCommentBody.file_id;
        delete scopedCommentBody.author_id;
        delete scopedCommentBody.author_name;
      } else {
        let fileId = url.searchParams.get("file_id");
        if (resourceId) {
          const comment = await env.DB.prepare(
            "SELECT arquivo_id FROM comentarios_arquivos_artista WHERE id = ?",
          )
            .bind(resourceId)
            .first<{ arquivo_id: string }>();
          if (!comment) throw new ApiError("Comentário não encontrado.", 404);
          fileId = comment.arquivo_id;
        }
        if (!fileId)
          throw new ApiError(
            "Informe o material para carregar comentários.",
            400,
          );
        await assertStudioFileScope(env, intakeId, fileId);
      }
    }

    if (
      resourceName === "shared-media-links" &&
      request.method === "POST" &&
      !resourceId
    ) {
      const userId = await requireIntakeAdmin(request, env);
      const body = await readJson(request);
      if (!isRecord(body) || typeof body.dj_id !== "string") {
        throw new ApiError("Informe o DJ para gerar o link.", 400);
      }
      const durationDays =
        body.duration_days === undefined ? 7 : body.duration_days;
      if (
        typeof durationDays !== "number" ||
        !Number.isInteger(durationDays) ||
        durationDays < 1 ||
        durationDays > 365
      ) {
        throw new ApiError(
          "A validade do link deve estar entre 1 e 365 dias.",
          400,
        );
      }
      const dj = await env.DB.prepare(
        "SELECT 1 AS present FROM djs WHERE id = ?",
      )
        .bind(body.dj_id)
        .first<{ present: number }>();
      if (!dj) throw new ApiError("DJ não encontrado.", 404);
      const token = Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (byte) => byte.toString(16).padStart(2, "0"),
      ).join("");
      const expiresAt = new Date(
        Date.now() + durationDays * 86400000,
      ).toISOString();
      const tokenHash = await hashSha256(token);
      const id = crypto.randomUUID();
      const result = await env.DB.prepare(
        `INSERT INTO links_midias_compartilhadas (
           id, dj_id, usuario_id, token_compartilhamento, hash_senha,
           duracao_dias, expira_em, criado_em, atualizado_em
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          id,
          body.dj_id,
          userId,
          token,
          tokenHash,
          durationDays,
          expiresAt,
          new Date().toISOString(),
          new Date().toISOString(),
        )
        .run();
      if (!result.success)
        throw new Error("Não foi possível gerar o link do presskit.");
      return json({ id, share_token: token, expires_at: expiresAt }, 201);
    }

    if (request.method === "GET" && !resourceId) {
      const resourceActorId = await requireResourceActor(
        request,
        env,
        config,
        intakeId,
      );
      const limit = Math.min(
        Number(url.searchParams.get("limit") ?? "100"),
        500,
      );
      if (!Number.isInteger(limit) || limit < 1)
        throw new ApiError("Limite inválido.", 400);
      const offset = Number(url.searchParams.get("offset") ?? "0");
      if (!Number.isInteger(offset) || offset < 0)
        throw new ApiError("Offset inválido.", 400);

      const allowedDbFields = new Set(Object.values(config.fields));
      const clauses: string[] = [];
      const values: (string | number | null)[] = [];
      if (config.intakeScoped && intakeId) {
        clauses.push(`${config.fields.intake_id} = ?`);
        values.push(intakeId);
      }
      if (config.ownerField) {
        clauses.push(`${config.ownerField} = ?`);
        values.push(resourceActorId);
      }
      for (const [apiKey, rawValue] of url.searchParams.entries()) {
        if (
          ["limit", "offset", "order", "direction", "intake_id"].includes(
            apiKey,
          )
        )
          continue;
        const dbKey = config.fields[apiKey];
        if (!dbKey || !allowedDbFields.has(dbKey))
          throw new ApiError(`Filtro não permitido: ${apiKey}`, 400);
        clauses.push(`${dbKey} = ?`);
        values.push(rawValue);
      }

      const orderParam = url.searchParams.get("order");
      const orderField = orderParam
        ? (config.fields[orderParam] ?? orderParam)
        : config.primaryKey;
      if (!allowedDbFields.has(orderField))
        throw new ApiError("Ordenação inválida.", 400);
      const direction =
        url.searchParams.get("direction")?.toLowerCase() === "desc"
          ? "DESC"
          : "ASC";
      const sql = `SELECT * FROM ${config.table}${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""} ORDER BY ${orderField} ${direction} LIMIT ? OFFSET ?`;
      const result = await env.DB.prepare(sql)
        .bind(...values, limit, offset)
        .all<Record<string, unknown>>();
      if (!result.success) throw new Error("Não foi possível consultar o D1.");
      return json({
        data: result.results.map((row) => dbRow(config, row)),
        limit,
        offset,
      });
    }

    if (request.method === "GET" && resourceId) {
      const resourceActorId = await requireResourceActor(
        request,
        env,
        config,
        intakeId,
      );
      if (!idSchema.safeParse(resourceId).success)
        throw new ApiError("Registro não encontrado.", 404);
      const row = await env.DB.prepare(
        `SELECT * FROM ${config.table} WHERE ${config.primaryKey} = ?${
          config.intakeScoped ? ` AND ${config.fields.intake_id} = ?` : ""
        }${config.ownerField ? ` AND ${config.ownerField} = ?` : ""}`,
      )
        .bind(
          resourceId,
          ...(config.intakeScoped ? [intakeId] : []),
          ...(config.ownerField ? [resourceActorId] : []),
        )
        .first<Record<string, unknown>>();
      if (!row) throw new ApiError("Registro não encontrado.", 404);
      return json(dbRow(config, row));
    }

    const resourceActorId = await requireResourceActor(
      request,
      env,
      config,
      intakeId,
    );

    if (request.method === "POST") {
      const input =
        resourceName === "artist-workspace-file-comments"
          ? scopedCommentBody
          : await readJson(request);
      if (!isRecord(input)) throw new ApiError("Corpo inválido.", 400);
      const safeInput = { ...input };
      if (resourceName === "artist-workspace-files") {
        delete safeInput.created_by;
        delete safeInput.version;
        delete safeInput.size;
        delete safeInput.type;
      } else if (config.readOnlyFields?.includes("created_by")) {
        delete safeInput.created_by;
      }
      if (config.ownerIntakeScoped && !config.intakeScoped)
        delete safeInput.intake_id;
      const payload = dbPayload(config, safeInput);
      if (config.ownerField) payload[config.ownerField] = resourceActorId;
      if (config.intakeScoped) {
        const requestedIntakeId =
          payload[config.fields.intake_id] ??
          (config.ownerIntakeScoped ? intakeId : undefined);
        payload[config.fields.intake_id] = await assertIntakeExists(
          env,
          requestedIntakeId,
        );
        if (
          config.ownerIntakeScoped &&
          payload[config.fields.intake_id] !== intakeId
        ) {
          throw new ApiError(
            "Não é permitido mover compromissos entre artistas.",
            400,
          );
        }
        authenticatedUserId = await requireIntakeAdmin(request, env);
        if (config.fields.created_by)
          payload[config.fields.created_by] = authenticatedUserId;
      }
      if (resourceName === "artist-workspace-files") {
        const filePath = payload.caminho_armazenamento;
        const requiredPrefix = `artist/${payload.cadastro_artista_id}/`;
        if (
          typeof filePath !== "string" ||
          !filePath.startsWith(requiredPrefix) ||
          filePath.includes("..")
        ) {
          throw new ApiError(
            "O arquivo deve estar no espaço deste artista.",
            400,
          );
        }
        const object = await env.FILES.get(filePath);
        if (!object)
          throw new ApiError(
            "Envie o arquivo ao R2 antes de registrá-lo.",
            400,
          );
        payload.versao = 1;
        payload.aprovacao = "pending";
        payload.tamanho = object.size;
        payload.tipo =
          object.httpMetadata?.contentType ?? "application/octet-stream";
      }
      if (resourceName === "artist-workspace-file-comments") {
        payload.arquivo_id = scopedCommentFileId;
        payload.autor_id = scopedCommentAuthorId;
        payload.nome_autor = "Gestor UNK";
      }
      const now = new Date().toISOString();
      if (
        Object.values(config.fields).includes("criado_em") &&
        !Object.keys(payload).includes("criado_em")
      ) {
        payload.criado_em = now;
      }
      if (
        Object.values(config.fields).includes("atualizado_em") &&
        !Object.keys(payload).includes("atualizado_em")
      ) {
        payload.atualizado_em = now;
      }
      if (!payload[config.primaryKey])
        payload[config.primaryKey] = crypto.randomUUID();
      const finalKeys = Object.keys(payload);
      if (!finalKeys.length) throw new ApiError("Nenhum campo informado.", 400);
      const values = finalKeys.map(
        (key) => payload[key] as string | number | null,
      );
      const result = await env.DB.prepare(
        `INSERT INTO ${config.table} (${finalKeys.join(", ")}) VALUES (${placeholders(finalKeys.length)})`,
      )
        .bind(...values)
        .run();
      if (!result.success)
        throw new Error("Não foi possível criar o registro no D1.");
      const createdId = payload[config.primaryKey] as string;
      const row = await env.DB.prepare(
        `SELECT * FROM ${config.table} WHERE ${config.primaryKey} = ?`,
      )
        .bind(createdId)
        .first<Record<string, unknown>>();
      if (!row) throw new Error("O registro criado não foi encontrado.");
      return json(dbRow(config, row), 201);
    }

    if (request.method === "PUT" || request.method === "PATCH") {
      if (!resourceId) throw new ApiError("Registro não encontrado.", 404);
      const body = await readJson(request);
      if (!isRecord(body)) throw new ApiError("Corpo inválido.", 400);
      const expectedUpdatedAt =
        typeof body.updated_at === "string" ? body.updated_at : null;
      const versionScoped = config.intakeScoped || config.ownerIntakeScoped;
      if (versionScoped && (!expectedUpdatedAt || !config.fields.updated_at)) {
        throw new ApiError("Informe a versão atualizada do registro.", 400);
      }
      const safeInput = { ...body };
      delete safeInput.updated_at;
      if (config.ownerIntakeScoped) delete safeInput.intake_id;
      if (resourceName === "artist-workspace-files") {
        delete safeInput.version;
        delete safeInput.size;
        delete safeInput.type;
      }
      const payload = dbPayload(config, safeInput);
      let existingStudioFile: {
        intake_id: string;
        version: number;
        storage_path: string | null;
      } | null = null;
      if (config.intakeScoped) {
        const fileColumns =
          resourceName === "artist-workspace-files"
            ? `, ${config.fields.version} AS version, ${config.fields.storage_path} AS storage_path`
            : "";
        const row = await env.DB.prepare(
          `SELECT ${config.fields.intake_id} AS intake_id${fileColumns} FROM ${config.table}
            WHERE ${config.primaryKey} = ? AND ${config.fields.intake_id} = ?`,
        )
          .bind(resourceId, intakeId)
          .first<{
            intake_id: string;
            version?: number;
            storage_path?: string | null;
          }>();
        if (!row)
          throw new ApiError("Registro não encontrado para este artista.", 404);
        if (resourceName === "artist-workspace-files") {
          existingStudioFile = {
            intake_id: row.intake_id,
            version: Number(row.version ?? 0),
            storage_path: row.storage_path ?? null,
          };
        }
        if (
          payload[config.fields.intake_id] !== undefined &&
          payload[config.fields.intake_id] !== intakeId
        ) {
          throw new ApiError(
            "Não é permitido mover registros entre artistas.",
            400,
          );
        }
        delete payload[config.fields.intake_id];
      }
      if (resourceName === "artist-workspace-files" && existingStudioFile) {
        const newPath = payload.caminho_armazenamento;
        if (
          newPath !== undefined &&
          newPath !== existingStudioFile.storage_path
        ) {
          const requiredPrefix = `artist/${existingStudioFile.intake_id}/`;
          if (
            typeof newPath !== "string" ||
            !newPath.startsWith(requiredPrefix) ||
            newPath.includes("..")
          ) {
            throw new ApiError(
              "O arquivo deve estar no espaço deste artista.",
              400,
            );
          }
          const object = await env.FILES.get(newPath);
          if (!object)
            throw new ApiError(
              "Envie o arquivo ao R2 antes de atualizar o material.",
              400,
            );
          payload.versao = existingStudioFile.version + 1;
          payload.aprovacao = "pending";
          payload.tamanho = object.size;
          payload.tipo =
            object.httpMetadata?.contentType ?? "application/octet-stream";
        }
      }
      delete payload[config.primaryKey];
      if (
        config.ownerField &&
        payload[config.ownerField] !== undefined &&
        payload[config.ownerField] !== resourceActorId
      ) {
        throw new ApiError(
          "Não é permitido alterar o proprietário do registro.",
          403,
        );
      }
      if (config.ownerField) delete payload[config.ownerField];
      if (Object.values(config.fields).includes("atualizado_em"))
        payload.atualizado_em = new Date().toISOString();
      const keys = Object.keys(payload);
      if (!keys.length) throw new ApiError("Nenhum campo informado.", 400);
      const result = await env.DB.prepare(
        `UPDATE ${config.table} SET ${keys.map((key) => `${key} = ?`).join(", ")} WHERE ${config.primaryKey} = ?${
          config.intakeScoped ? ` AND ${config.fields.intake_id} = ?` : ""
        }${config.ownerField ? ` AND ${config.ownerField} = ?` : ""}${
          versionScoped ? ` AND ${config.fields.updated_at} = ?` : ""
        }`,
      )
        .bind(
          ...keys.map((key) => payload[key] as string | number | null),
          resourceId,
          ...(config.intakeScoped ? [intakeId] : []),
          ...(config.ownerField ? [resourceActorId] : []),
          ...(versionScoped ? [expectedUpdatedAt] : []),
        )
        .run();
      if (!result.success)
        throw new Error("Não foi possível atualizar o registro no D1.");
      if (result.meta?.changes === 0) {
        throw new ApiError(
          versionScoped
            ? "O conteúdo foi alterado por outra pessoa. Atualize a página e tente novamente."
            : "Registro não encontrado.",
          versionScoped ? 409 : 404,
        );
      }
      const row = await env.DB.prepare(
        `SELECT * FROM ${config.table} WHERE ${config.primaryKey} = ?`,
      )
        .bind(resourceId)
        .first<Record<string, unknown>>();
      if (!row) throw new Error("O registro atualizado não foi encontrado.");
      return json(dbRow(config, row));
    }

    if (request.method === "DELETE") {
      if (!resourceId) throw new ApiError("Registro não encontrado.", 404);
      const expectedUpdatedAt = url.searchParams.get("updated_at");
      const versionScoped = config.intakeScoped || config.ownerIntakeScoped;
      if (versionScoped && (!expectedUpdatedAt || !config.fields.updated_at)) {
        throw new ApiError("Informe a versão atualizada do registro.", 400);
      }
      let djMediaFileKey: string | null = null;
      if (resourceName === "dj-media") {
        const media = await env.DB.prepare(
          `SELECT dj_id, url_arquivo FROM ${config.table} WHERE ${config.primaryKey} = ?`,
        )
          .bind(resourceId)
          .first<{ dj_id: string; url_arquivo: string | null }>();
        if (
          media?.url_arquivo &&
          (media.url_arquivo.startsWith(`${DJ_MEDIA_PREFIX}${media.dj_id}/`) ||
            media.url_arquivo.startsWith(`${media.dj_id}/`))
        ) {
          djMediaFileKey = media.url_arquivo;
        }
      }
      const result = await env.DB.prepare(
        `DELETE FROM ${config.table} WHERE ${config.primaryKey} = ?${
          config.intakeScoped ? ` AND ${config.fields.intake_id} = ?` : ""
        }${config.ownerField ? ` AND ${config.ownerField} = ?` : ""}${
          versionScoped ? ` AND ${config.fields.updated_at} = ?` : ""
        }`,
      )
        .bind(
          resourceId,
          ...(config.intakeScoped ? [intakeId] : []),
          ...(config.ownerField ? [resourceActorId] : []),
          ...(versionScoped ? [expectedUpdatedAt] : []),
        )
        .run();
      if (!result.success)
        throw new Error("Não foi possível excluir o registro no D1.");
      if (result.meta?.changes === 0) {
        throw new ApiError(
          versionScoped
            ? "O conteúdo foi alterado por outra pessoa. Atualize a página e tente novamente."
            : "Registro não encontrado.",
          versionScoped ? 409 : 404,
        );
      }
      if (djMediaFileKey && env.FILES.delete) {
        await env.FILES.delete(djMediaFileKey);
      }
      return json({ deleted: true, id: resourceId });
    }

    throw new ApiError("Método não permitido.", 405);
  });
}

export async function appDjMediaFileRequest(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    if (request.method !== "GET") throw new ApiError("Método não permitido.", 405);
    await requireIntakeAdmin(request, env);
    const params = new URL(request.url).searchParams;
    const djId = params.get("dj_id");
    const key = params.get("key");
    if (
      !djId ||
      !key ||
      key.length > 1000 ||
      key.includes("..") ||
      (!key.startsWith(`${DJ_MEDIA_PREFIX}${djId}/`) && !key.startsWith(`${djId}/`))
    ) {
      throw new ApiError("Arquivo não encontrado.", 404);
    }
    const media = await env.DB.prepare(
      "SELECT 1 AS present FROM midias_dj WHERE dj_id = ? AND url_arquivo = ?",
    )
      .bind(djId, key)
      .first<{ present: number }>();
    if (!media) throw new ApiError("Arquivo não encontrado.", 404);
    const object = await env.FILES.get(key);
    if (!object) throw new ApiError("Arquivo não encontrado.", 404);
    return new Response(object.body, {
      status: 200,
      headers: {
        "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
        "content-length": String(object.size),
        "content-disposition": `inline; filename="${key.split("/").pop()?.replace(/["\\\r\n]/g, "-") ?? "arquivo"}"`,
      },
    });
  });
}

export async function appFileRequest(
  request: Request,
  env: ArtistWorkerEnv,
  bucketName: string,
): Promise<Response> {
  return handleApi(async () => {
    const bucket = ["dj-presskit", "artist-files", "login-audio"].includes(bucketName)
      ? env.FILES
      : null;
    if (!bucket) throw new ApiError("Bucket não encontrado.", 404);

    if (request.method === "GET") {
      await requireIntakeAdmin(request, env);
      const key = new URL(request.url).searchParams.get("key");
      if (!key || key.length > 1000 || key.includes(".."))
        throw new ApiError("Arquivo não encontrado.", 404);
      if (
        bucketName === "login-audio" &&
        !key.startsWith(AUDIO_PREFIX) &&
        !key.startsWith("login-audio/")
      ) {
        throw new ApiError("Arquivo de áudio não encontrado.", 404);
      }
      const object = await bucket.get(key);
      if (!object) throw new ApiError("Arquivo não encontrado.", 404);
      return new Response(object.body, {
        status: 200,
        headers: {
          "content-type":
            object.httpMetadata?.contentType ?? "application/octet-stream",
          "cache-control": "private, max-age=300",
          "content-length": String(object.size),
        },
      });
    }

    await requireIntakeAdmin(request, env);

    if (request.method === "POST") {
      const contentType = request.headers.get("content-type") ?? "";
      let key: string;
      let file: File | Blob;
      if (contentType.includes("multipart/form-data")) {
        const form = await request.formData();
        const keyValue = form.get("key");
        const fileValue = form.get("file");
        if (typeof keyValue !== "string" || !(fileValue instanceof Blob)) {
          throw new ApiError("Envie key e file no multipart/form-data.", 400);
        }
        key = keyValue;
        file = fileValue;
      } else {
        const body = await readJson(request);
        if (
          !isRecord(body) ||
          typeof body.key !== "string" ||
          typeof body.base64 !== "string"
        ) {
          throw new ApiError(
            "Envie key e base64 no corpo da solicitação.",
            400,
          );
        }
        key = body.key;
        if (
          body.base64.length > 70 * 1024 * 1024 ||
          body.base64.length % 4 !== 0 ||
          !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
            body.base64,
          )
        ) {
          throw new ApiError(
            "O arquivo codificado é inválido ou excede o limite.",
            400,
          );
        }
        let decoded: Uint8Array;
        try {
          decoded = Uint8Array.from(atob(body.base64), (character) =>
            character.charCodeAt(0),
          );
        } catch {
          throw new ApiError("O arquivo codificado é inválido.", 400);
        }
        const bytes = new ArrayBuffer(decoded.byteLength);
        new Uint8Array(bytes).set(decoded);
        file = new Blob([bytes], {
          type:
            typeof body.contentType === "string"
              ? body.contentType
              : "application/octet-stream",
        });
      }

      if (!key.trim() || key.length > 1000 || key.includes("..")) {
        throw new ApiError("Nome do arquivo inválido.", 400);
      }
      if (bucketName === "artist-files" && !key.startsWith("artist/")) {
        throw new ApiError("O arquivo deve usar o prefixo artist/.", 400);
      }
      if (
        bucketName === "dj-presskit" &&
        !key.startsWith(DJ_AVATAR_PREFIX) &&
        !key.startsWith(DJ_MEDIA_PREFIX) &&
        !/^\w+\//.test(key)
      ) {
        throw new ApiError("O arquivo do DJ possui um prefixo inválido.", 400);
      }
      if (bucketName === "login-audio") {
        if (!key.startsWith(AUDIO_PREFIX)) throw new ApiError("O áudio deve usar o prefixo audio/.", 400);
        if (!file.type.startsWith("audio/")) throw new ApiError("O arquivo precisa ser um áudio.", 400);
      }
      const maxFileSize =
        bucketName === "artist-files" ? 20 * 1024 * 1024 : bucketName === "login-audio" ? 50 * 1024 * 1024 : 50 * 1024 * 1024;
      if (file.size > maxFileSize) {
        throw new ApiError(
          `O arquivo excede o limite de ${bucketName === "artist-files" ? "20" : "50"} MB.`,
          400,
        );
      }
      if (file.size === 0) throw new ApiError("O arquivo está vazio.", 400);
      await bucket.put(key, file, {
        httpMetadata: { contentType: file.type || "application/octet-stream" },
      });
      return json({ key, bucket: bucketName, size: file.size }, 201);
    }

    if (request.method === "DELETE") {
      const key = new URL(request.url).searchParams.get("key");
      if (!key || key.length > 1000 || key.includes(".."))
        throw new ApiError("Arquivo não encontrado.", 404);
      if (bucketName === "login-audio" && !key.startsWith(AUDIO_PREFIX) && !key.startsWith("login-audio/")) {
        throw new ApiError("Arquivo de áudio não encontrado.", 404);
      }
      if (!bucket.delete)
        throw new ApiError("Este bucket não permite exclusão.", 503);
      await bucket.delete(key);
      return json({ deleted: true, key });
    }

    throw new ApiError("Método não permitido.", 405);
  });
}

export async function appPublicDjProfileRequest(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    if (request.method !== "GET") throw new ApiError("Método não permitido.", 405);
    const key = new URL(request.url).searchParams.get("key");
    if (
      !key ||
      key.length > 1000 ||
      key.includes("..") ||
      !new RegExp(`^(?:${DJ_AVATAR_PREFIX}|profile/)[^/]+/(?:avatar|background)/[^/]+$`).test(key)
    ) {
      throw new ApiError("Imagem não encontrada.", 404);
    }
    const object = await env.FILES.get(key);
    if (!object) throw new ApiError("Imagem não encontrada.", 404);
    return new Response(object.body, {
      status: 200,
      headers: {
        "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
        // Cada upload usa uma chave única; ainda assim, force a revalidação
        // para evitar que uma camada intermediária sirva uma imagem antiga.
        "cache-control": "public, max-age=0, must-revalidate",
        "content-length": String(object.size),
      },
    });
  });
}

export async function appDashboardRequest(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    const userId = await requireIntakeAdmin(request, env);
    if (request.method !== "GET")
      throw new ApiError("Método não permitido.", 405);
    const today = new Date().toISOString().slice(0, 10);
    const [djs, artists, events, payments, tasks, notifications, phrases] = await Promise.all([
      env.DB.prepare(`SELECT id, nome_artista AS artist_name, nome_completo AS full_name, genero AS genre, url_avatar AS avatar_url FROM djs ORDER BY nome_artista ASC, nome_completo ASC`).all(),
      env.DB.prepare(`SELECT id, nome_artista AS artist_name, genero AS genre, usuario_artista_id AS artist_user_id FROM cadastros_artistas WHERE criado_por = ? ORDER BY nome_artista ASC`).bind(userId).all(),
      env.DB.prepare(`SELECT id, nome_evento AS event_name, data_evento AS event_date, horario_evento AS event_time, localizacao AS location, dj_id FROM eventos_admin WHERE usuario_id = ? AND data_evento >= ? ORDER BY data_evento ASC, horario_evento ASC LIMIT 12`).bind(userId, today).all(),
      env.DB.prepare(`SELECT id, nome_evento AS event_name, data_evento AS event_date, valor_cache AS cache_value, situacao_pagamento AS payment_status FROM eventos_admin WHERE usuario_id = ? AND situacao_pagamento IN ('pending', 'partial', 'overdue', 'pendente') ORDER BY data_evento ASC LIMIT 5`).bind(userId).all(),
      env.DB.prepare(`SELECT id, titulo AS title, data AS date, situacao AS status, categoria AS category FROM itens_agenda WHERE usuario_id = ? ORDER BY data ASC LIMIT 500`).bind(userId).all(),
      env.DB.prepare(`SELECT id, tipo AS title, mensagem AS message, criado_em AS created_at, CASE WHEN lida_em IS NULL THEN 0 ELSE 1 END AS is_read FROM notificacoes_servico_artistico WHERE usuario_destinatario_id = ? ORDER BY criado_em DESC LIMIT 20`).bind(userId).all(),
      env.DB.prepare("SELECT id, frases FROM frases_boas_vindas ORDER BY id").all(),
    ]);

    const eventRows = events.results as Array<{ id: string; dj_id: string | null }>;
    const associations = eventRows.length
      ? await env.DB.prepare(`SELECT evento_id AS event_id, dj_id FROM eventos_djs WHERE evento_id IN (${eventRows.map(() => "?").join(", ")})`).bind(...eventRows.map((event) => event.id)).all<{ event_id: string; dj_id: string }>()
      : { results: [] as Array<{ event_id: string; dj_id: string }> };
    const djByEventId = new Map(associations.results.map((association) => [association.event_id, association.dj_id]));
    const artistRows = artists.results as Array<{ artist_user_id: string | null }>;
    const artistProfileIds = [...new Set(artistRows.flatMap((artist) => artist.artist_user_id ? [artist.artist_user_id] : []))];
    const profiles = artistProfileIds.length
      ? await env.DB.prepare(`SELECT id, url_avatar AS avatar_url FROM perfis WHERE id IN (${artistProfileIds.map(() => "?").join(", ")})`).bind(...artistProfileIds).all<{ id: string; avatar_url: string | null }>()
      : { results: [] as Array<{ id: string; avatar_url: string | null }> };
    const avatarByProfileId = new Map(profiles.results.map((profile) => [profile.id, profile.avatar_url]));

    return json({ data: {
      djs: djs.results,
      artists: artistRows.map((artist) => ({ ...artist, avatar_url: artist.artist_user_id ? avatarByProfileId.get(artist.artist_user_id) ?? null : null })),
      events: eventRows.map((event) => ({ ...event, dj_id: event.dj_id || djByEventId.get(event.id) || null })),
      eventCount: eventRows.length,
      payments: payments.results,
      paymentCount: payments.results.length,
      tasks: tasks.results,
      notifications: (notifications.results as Array<Record<string, unknown>>).map((notification) => ({ ...notification, is_read: Boolean(notification.is_read) })),
      welcomePhrases: phrases.results,
    } });
  });
}

export async function appPublicPresskitFileRequest(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    if (request.method !== "GET") throw new ApiError("Método não permitido.", 405);
    const params = new URL(request.url).searchParams;
    const token = params.get("token");
    const key = params.get("key");
    if (!token || !/^[a-f0-9]{32,64}$/i.test(token) || !key || key.length > 1000 || key.includes("..")) {
      throw new ApiError("Arquivo não encontrado.", 404);
    }
    const link = await env.DB.prepare(
      `SELECT dj_id, hash_senha FROM links_midias_compartilhadas
        WHERE token_compartilhamento = ? AND julianday(expira_em) > julianday('now')`,
    ).bind(token).first<{ dj_id: string; hash_senha: string }>();
    if (!link || (link.hash_senha && (await hashSha256(token)) !== link.hash_senha)) {
      throw new ApiError("Arquivo não encontrado.", 404);
    }
    const media = await env.DB.prepare(
      "SELECT 1 AS present FROM midias_dj WHERE dj_id = ? AND url_arquivo = ?",
    ).bind(link.dj_id, key).first<{ present: number }>();
    if (!media) throw new ApiError("Arquivo não encontrado.", 404);
    const object = await env.FILES.get(key);
    if (!object) throw new ApiError("Arquivo não encontrado.", 404);
    return new Response(object.body, {
      status: 200,
      headers: {
        "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
        "content-length": String(object.size),
      },
    });
  });
}

export async function appPublicPresskitRequest(
  request: Request,
  env: ArtistWorkerEnv,
): Promise<Response> {
  return handleApi(async () => {
    if (request.method !== "GET")
      throw new ApiError("Método não permitido.", 405);
    const token = new URL(request.url).searchParams.get("token");
    if (!token || !/^[a-f0-9]{32,64}$/i.test(token)) {
      throw new ApiError("Presskit não encontrado.", 404);
    }
    const link = await env.DB.prepare(
      `SELECT dj_id, hash_senha
         FROM links_midias_compartilhadas
        WHERE token_compartilhamento = ? AND julianday(expira_em) > julianday('now')`,
    )
      .bind(token)
      .first<{ dj_id: string; hash_senha: string }>();
    if (
      !link ||
      (link.hash_senha && (await hashSha256(token)) !== link.hash_senha)
    ) {
      throw new ApiError("Presskit não encontrado ou expirado.", 404);
    }

    const dj = await env.DB.prepare(
      `SELECT id, nome_artista, nome_completo, genero, localizacao, url_avatar,
              url_instagram, url_soundcloud
         FROM djs
        WHERE id = ?`,
    )
      .bind(link.dj_id)
      .first<Record<string, unknown>>();
    if (!dj) throw new ApiError("Presskit não encontrado.", 404);
    const media = await env.DB.prepare(
      `SELECT id, dj_id, nome_arquivo, tipo_arquivo, tamanho_arquivo,
              categoria, descricao, url_arquivo, criado_em, atualizado_em
         FROM midias_dj
        WHERE dj_id = ?
        ORDER BY atualizado_em DESC`,
    )
      .bind(link.dj_id)
      .all<Record<string, unknown>>();
    if (!media.success)
      throw new Error("Não foi possível carregar o presskit.");
    const accessUpdate = await env.DB.prepare(
      `UPDATE links_midias_compartilhadas
          SET quantidade_acessos = COALESCE(quantidade_acessos, 0) + 1,
              ultimo_acesso_em = ?,
              atualizado_em = ?
        WHERE token_compartilhamento = ?`,
    )
      .bind(new Date().toISOString(), new Date().toISOString(), token)
      .run();
    if (!accessUpdate.success)
      throw new Error("Não foi possível registrar o acesso ao presskit.");
    return json({
      dj: dbRow(resources.djs, dj),
      media: media.results.map((row) => {
        const mapped = dbRow(resources["dj-media"], row);
        if (typeof mapped.file_url === "string") {
          mapped.file_url = `${new URL(request.url).origin}/api/app/public/presskit/file?token=${encodeURIComponent(token)}&key=${encodeURIComponent(mapped.file_url)}`;
        }
        return mapped;
      }),
    });
  });
}
