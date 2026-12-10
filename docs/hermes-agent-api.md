# Hermes Agent API — notas de integração UNK

Fonte oficial consultada: [Hermes Agent API Server](https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server).

A API é compatível com OpenAI e recebe `POST /v1/chat/completions`; autentica com `Authorization: Bearer <API_SERVER_KEY>`. O modelo padrão é `hermes-agent`. A resposta de chat segue o envelope compatível, com conteúdo em `choices[0].message.content`.

No Worker UNK, `SERVICE_URL_HERMESAGENT` é tratada como URL base, URL terminada em `/v1` ou endpoint completo `/v1/chat/completions`; a chamada final é feita apenas server-side. `SERVICE_PASSWORD_HERMESAGENT` é usada como `API_SERVER_KEY`, nunca enviada ao navegador. A opção `stream: false` simplifica a validação e persistência da resposta JSON. A URL deve usar HTTPS e não pode conter credenciais, query string ou fragmento.

O código valida o envelope e o JSON gerado, aplica timeout e limite de tamanho, não publica conteúdo automaticamente e requer autorização administrativa UNK nas rotas de geração. O perfil de agente deve permanecer restrito, sem ferramentas de terminal, arquivos ou navegador, conforme configuração aprovada pela usuária.
