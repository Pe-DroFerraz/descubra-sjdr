# Descubra SJDR — homologação da candidata unificada

Data de referência: 29/12/2026 UTC (28/12 em Brasília). A [PR #21](https://github.com/Pe-DroFerraz/descubra-sjdr/pull/21) reúne as 19 PRs anteriores preservando seu histórico. Este registro atualiza o estado operacional descrito nos relatórios históricos de outubro e novembro; não é uma autorização para reaplicar procedimentos antigos.

## Evidências atuais

- Baseline `e80ee580`: [CI #147](https://github.com/Pe-DroFerraz/descubra-sjdr/actions/runs/52423770713), 118 testes unitários e 47 E2E aprovados, lint, build, migrations/seed descartáveis e backup sintético. Vercel Preview do baseline: READY. A URL de Preview é protegida por autenticação Vercel; não se alterou sua proteção para testar.
- Nova compilação local do baseline usando apenas URL e chave publishable autorizadas do Supabase. 22 verificações adicionais em Chromium real (390, 768 e 1440 px): home/fotos, catálogo HTTP real, busca/ficha, mapa 2D, roteiros/eventos, acesso administrativo negado a visitante, formulário comercial sem envio; mapa 3D/WebGL também verificado no celular emulado. As nove respostas de catálogo observadas foram HTTP 200. Não equivale a teste em aparelho físico ou a navegação autenticada na Preview.
- `npm run test:cloud` no projeto Cloud correto: 24 verificações HTTP aprovadas, inclusive catálogo publicado, fronteiras privadas, papel admin negado a visitante, RPCs públicas seguras e configuração pública de Auth. As dez sondagens de colunas editoriais passaram. Dois cenários autenticados não executados por ausência de contas reais.
- Supabase `itegpsgjtuclbsatcdxr`: 29 tabelas públicas com RLS; 11 migrations registradas (core, storage, tourist_catalog, security_hardening, admin_route_stops, editorial_provenance, admin_mfa_aal2, lead_intake_details, site_categories, commercial_plans e verified_heritage_places). Nomes e versões remotas nem sempre correspondem aos timestamps locais. **Não aplicar novamente nenhuma migration, seed, reset ou repair de histórico.** Conciliar hashes e contratos antes de mudanças futuras.
- Contagens reais: 5 lugares e 5 categorias visíveis, 3 planos publicados; 0 usuários Auth, 0 admins, 0 roteiros/eventos e 0 pagamentos. O guia editorial continua independente; não publicar dados simulados nem anunciar horários/agenda não confirmados.
- Variáveis de produção `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` preparadas na Vercel com chave publishable, sem mexer nas variáveis de Preview nem redeploy de produção.
- `partner-intake`: código remoto idêntico ao baseline. Preflight HTTP 204 para Preview única e domínio de produção, consentimento inválido rejeitado (400), origem não permitida rejeitada (403); nenhuma solicitação real foi registrada. Entrega do lead e antispam concorrente continuam pendentes de homologação com fixture isolada.
- `public-notices`: código remoto original retornou HTTP 200 com `available:false`, `partial:true`, 0 registros. O log da função registrou 6086 ms (compatível com o prazo anterior de 6 segundos); a API oficial do PNCP, consultada diretamente, retornou HTTP 200 nas três modalidades e 20 registros. A candidata agora amplia o limite paralelo a 15 segundos, trata HTTP 204 como resultado vazio válido, mantém a indicação de consultas parciais e registra apenas a categoria da falha. Quatro testes de contrato passaram; a implementação revisada executada localmente contra o PNCP retornou 20 registros, sem falha parcial. A correção do Edge Function ainda precisa de implantação controlada e nova verificação real no Supabase. [Manual oficial da API](https://pncp.gov.br/manual-consulta/pt-br/latest/singlehtml/).

## Gates para produção

| Gate | Estado / ação |
| --- | --- |
| Navegação pública, fotos, catálogo e 2D/3D | Verificada em build conectado ao Cloud; revalidar em URL final após deploy. |
| Auth / MFA / RLS | Email/signup habilitados, confirmação de e-mail exigida; não há conta proprietária real. Proprietário deve entrar pelo fluxo seguro, confirmar identidade, provisionar papel administrativo e configurar MFA; validar AAL1 negado, AAL2 autorizado, revogação e isolamento de anunciante com identidade própria. Nunca salvar senha ou token no repositório. |
| Storage | Teste local/SQL não comprova upload HTTP autenticado; validar com mídia licenciada e fixture isolada. |
| CRM/lead intake | Provas de rejeição e formulário presentes; falta uma entrega de fixture isolada ponta a ponta e operação do admin real. |
| Editais | Patch de timeout e vazio validado localmente; ainda não implantado no Edge remoto. |
| Pagamentos e mensagens | Não homologados: Asaas sandbox, credenciais privadas, webhook autenticado/idempotente, consentimento/opt-out de WhatsApp, monitoração e regras comerciais são dependências. Não ativar cobrança real nem emitir mensagens de teste para terceiros. |
| Conteúdo | 5 atrações publicadas; nenhuma agenda, roteiro ou pagamento no banco. Confirmar fontes/horários e aprovar conteúdos verificáveis no painel. |
| Backup e recuperação | Restauração sintética passou; restauração integral do backup do proprietário, Auth/Storage e rollback reais precisam de plano e ensaio autorizados. |

O deploy em produção anterior (`3d14509`) fica preservado até liberação. A publicação da nova versão exige gate de segurança, autenticação, conteúdo, integrações, CI, configuração de produção e recuperação. Se algum requisito crítico estiver pendente, manter a candidata na Preview; não declarar entrega integral nem fechar PRs antes da aprovação.

## Repetição

```sh
npm ci
npm run lint
npm test
npm run build
npm run test:e2e
npm run test:cloud # somente com configuração pública autorizada do projeto
```

Os testes E2E padrão usam respostas simuladas e a suíte de banco usa um PostgreSQL descartável. O smoke Cloud é somente leitura. Não aplicar o bootstrap de testes em produção.

## Fontes atualizadas do guia

- Conferidos os endereços da Catedral, São Francisco, Museu Regional, Solar da Baronesa e estação nos canais institucionais. O [guia do Ibram](https://museuregionaldesaojoaodelrei.museus.gov.br/guia-de-turismo/) informa atualização em julho/2025 e havia registrado reformas nas igrejas; não se afirma que ainda estão fechadas nem que já reabriram. O [Visite Museus](https://visite.museus.gov.br/instituicoes/museu-regional-de-sao-joao-del-rei/) e o guia apresentam horários distintos para o Museu Regional; a interface continua pedindo confirmação, sem publicar horário contraditório.
- [Centro Cultural UFSJ](https://ufsj.edu.br/centrocultural/contato.php): endereço institucional confirmado. Link incluído como referência editorial caso o catálogo ainda não tenha website.
- A [VLI anunciou a transição da operação](https://www.vli-logistica.com.br/novo-operador-recebe-autorizacao-para-transporte-de-passageiros-e-vli-conclui-sua-gestao-no-complexo-ferroviario-de-sao-joao-del-rei-e-tiradentes/) para a ABPF; o [site atual EFOM/ABPF](https://efom.org.br/informacoes/) confirma o operador e fornece bilhetes/horários. O roteiro e a ficha ferroviária passam a encaminhar o visitante ao canal oficial, sem fixar tarifas ou programação sujeitas a alteração.
- Nenhum registro real foi alterado, nenhuma reserva/compra ou comunicação externa foi feita. Essas referências podem ser incorporadas aos registros no painel quando o administrador real aprovar.

## Endurecimento comercial (candidata, não implantado)

O teste de rejeição no endpoint antigo não comprovava a proteção contra concorrência. A implementação anterior fazia COUNT e INSERT em transações separadas e aceitava um honeypot malformado nulo. A candidata corrige:

- Validação estrita de consentimento, honeypot, origem e porta HTTPS, conteúdo JSON e tamanho real em bytes (stream limitado), sem registrar contatos no log.
- RPC `submit_partner_interest` preparada pela migration `20261229030932_partner_intake_rate_limit.sql`: invoker, EXECUTE revogado de anon/authenticated, somente service_role; serializa o mesmo email normalizado com lock transacional, limita duas solicitações nas últimas 24 horas, insere consentimento e registro na mesma transação. Sem envio de mensagens ou cobranças. Falha da RPC retorna 503 sem fallback inseguro.
- A suíte de DB continua validando o histórico original e agora clona esse baseline para exercer a cadeia posterior completa, incluindo MFA AAL1/AAL2 em fixture, ACL do RPC e seis conexões concorrentes do mesmo email (apenas duas inserções).
- Não aplicar no Cloud antes da revisão da nova migration, backup e aprovação dos gates; se liberado, aplicar somente o SQL novo após reconciliar o histórico, verificar ACL com leitura de metadados e fazer deploy controlado dos dois arquivos da Edge Function. Reverter a função Edge para a versão anterior é possível, mas recupera a limitação antiga. Não remover índice/RPC nem apagar leads como rollback automático.
- CORS não autentica clientes de API, e limite por email não elimina spam distribuído por endereços distintos. Antes de divulgar o formulário amplamente, decidir/validar proteção antiabuso adicional (WAF/Turnstile ou equivalente, com chaves privadas em ambiente autorizado), monitoramento e política de retenção/consentimento. Sem provedor ou chaves fornecidos, não inventar configuração.
