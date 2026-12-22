# [2.0.0](https://github.com/linkiez/WhatsappCloudApiSDK/compare/v1.1.1...v2.0.0) (2026-12-22)


* refactor(sdk)!: remover cliente avançado, digitação em sendMessage e apiVersion opcional ([2507c34](https://github.com/linkiez/WhatsappCloudApiSDK/commit/2507c34814eb19dc2798e6654cea7940abb6dffe))


### Bug Fixes

* **sdk:** codificar na rota os ids de flow, modelo (unpause) e código do QR ([238ed39](https://github.com/linkiez/WhatsappCloudApiSDK/commit/238ed39f12b44b4ad5d37ab86b6f573e24e769cf))
* **sdk:** corrigir as extensões dos imports de testSupport ([b746b04](https://github.com/linkiez/WhatsappCloudApiSDK/commit/b746b0485244821819eba82e7cc71784dc8fac16))


### Features

* **sdk:** adicionar getApp e o cliente de troca do code OAuth sem vazar segredos ([3048356](https://github.com/linkiez/WhatsappCloudApiSDK/commit/304835682a00a21e0507995fc35000f4a137d603))
* **sdk:** adicionar número à WABA, boas-vindas e formato do QR na listagem ([6d82488](https://github.com/linkiez/WhatsappCloudApiSDK/commit/6d824888732d96e99020e812dc0b69ac08b58c86))
* **sdk:** administrar perfil, automação, QR e registro do número ([67dac33](https://github.com/linkiez/WhatsappCloudApiSDK/commit/67dac33ee5c059bb0ee1dcf0f50566f517494f47))
* **sdk:** biblioteca, previews, arquivamento e TTL de templates na gestão ([0a86c37](https://github.com/linkiez/WhatsappCloudApiSDK/commit/0a86c379df81e841f144e7fa0634fdfc8ceae3ce))
* **sdk:** cliente da Calling API com caminhos e SDP corretos ([61b81e6](https://github.com/linkiez/WhatsappCloudApiSDK/commit/61b81e6690c1dff0c1c787a107568d584872d854))
* **sdk:** cliente da Groups API com caminhos fixos ([fa128da](https://github.com/linkiez/WhatsappCloudApiSDK/commit/fa128dae6bb0f5a593cb857e9d03d2fe8b52c931))
* **sdk:** consultar analytics, preços e métricas de template na gestão ([b23c76a](https://github.com/linkiez/WhatsappCloudApiSDK/commit/b23c76ade30bbedb7c5e71d370126c087a5570e0))
* **sdk:** consultar saúde, apps inscritos e estado do número na gestão ([7b6a7e7](https://github.com/linkiez/WhatsappCloudApiSDK/commit/7b6a7e7d121d686c80c8bcdf43483d5671eaf2f4))
* **sdk:** enviar a mensagem por BSUID, com dados de retorno e indicador de digitação ([6c70d70](https://github.com/linkiez/WhatsappCloudApiSDK/commit/6c70d7042540516eccda9afed7e40bc67aac4938))
* **sdk:** enviar mensagem de marketing pela Marketing Messages API ([52431b9](https://github.com/linkiez/WhatsappCloudApiSDK/commit/52431b9ee813edaf73bf4a46b4f742e527b771a3))
* **sdk:** enviar mensagens de produto, lista de produtos e catálogo ([719e0e1](https://github.com/linkiez/WhatsappCloudApiSDK/commit/719e0e1ca4cfc8f96da1bb834c4bc55e075ee3ab))
* **sdk:** enviar order_details e order_status do Payments API Brasil ([3789c17](https://github.com/linkiez/WhatsappCloudApiSDK/commit/3789c17470852af7e7120c7ca104cc75bd4bd146))
* **sdk:** exigir apiVersion e expor calendário de versões da Graph API ([3a3b8ff](https://github.com/linkiez/WhatsappCloudApiSDK/commit/3a3b8ff26920f9d68b64d87aae123f4a3b5966e1))
* **sdk:** expor campos do erro da Graph API e postWithRetry ([904cc62](https://github.com/linkiez/WhatsappCloudApiSDK/commit/904cc62f48194d90690ed242cc030a9b9265fc73))
* **sdk:** gerenciar WhatsApp Flows na gestão ([697a346](https://github.com/linkiez/WhatsappCloudApiSDK/commit/697a3461e8133c91a9b661f2117bb3c77dab5bb2))
* **sdk:** ler e alterar as configurações de comércio do número ([29c36ff](https://github.com/linkiez/WhatsappCloudApiSDK/commit/29c36ff362b1e9c30d603501bbebda17073a5cd9))
* **sdk:** listar produtos do catálogo com WhatsAppCatalogClient ([d2c0897](https://github.com/linkiez/WhatsappCloudApiSDK/commit/d2c08977ef985e6a56f617850069415627e70c19))
* **sdk:** paginar modelos com after e expor hasNext em modelos, grupos e bloqueios ([438d6e8](https://github.com/linkiez/WhatsappCloudApiSDK/commit/438d6e889ac7b8a61939c46bbc588accfd01a055))
* **sdk:** sinais de leitura e digitação, voice_call e bloqueio de usuários ([df273d3](https://github.com/linkiez/WhatsappCloudApiSDK/commit/df273d3f76b575b205c4ce2baed2b54a32e82cb0))
* **sdk:** sincronizar dados do app e configurar featureType do Embedded Signup ([1aa65cf](https://github.com/linkiez/WhatsappCloudApiSDK/commit/1aa65cfa0536baf0c59e290cf0ab804c6291ee2e))
* **sdk:** tipar webhooks da Meta e verificar assinatura ([ed137a3](https://github.com/linkiez/WhatsappCloudApiSDK/commit/ed137a3c3f68f256798b9b3eb6eda04f899fe25f))
* **sdk:** tipar webhooks de pedido recebido e status de pagamento ([e13cf29](https://github.com/linkiez/WhatsappCloudApiSDK/commit/e13cf29db2f7a8fd54a52a839d898429fc6ace7f))
* **sdk:** upload retomável de mídia no WhatsAppMediaClient ([cd193a6](https://github.com/linkiez/WhatsappCloudApiSDK/commit/cd193a629cf37fc07ba1264671eabfd0575ce6f8))


### BREAKING CHANGES

* removidos WhatsAppAdvancedClient, WhatsAppAdvancedService
e a opção advanced.enabled; usar WhatsAppManagementClient e os demais
clientes especializados. sendMessage não aceita mais type "typing"; usar
typingIndicator. Os clientes de mídia e de gestão passam a exigir apiVersion
no construtor. Migração: trocar os imports removidos pelos clientes
especializados e informar apiVersion ao instanciar cada cliente.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>

## [1.1.1](https://github.com/linkiez/WhatsappCloudApiSDK/compare/v1.1.0...v1.1.1) (2026-11-11)


### Bug Fixes

* **ci:** corrigir setup do Yarn 4 ([68ff97c](https://github.com/linkiez/WhatsappCloudApiSDK/commit/68ff97ce3071615934c3ce812bc2203995f23055))

# [1.1.0](https://github.com/linkiez/WhatsappCloudApiSDK/compare/v1.0.0...v1.1.0) (2025-12-30)


### Features

* adicionar sendMessage tipado no WhatsAppClient ([9110cf2](https://github.com/linkiez/WhatsappCloudApiSDK/commit/9110cf2ab07c25c65312d8d4cb353f6fe63c55ea))

# 1.0.0 (2025-12-20)


### Bug Fixes

* ajustar ordem de exports e workflow ([79e34ad](https://github.com/linkiez/WhatsappCloudApiSDK/commit/79e34ad7b62f350af34e0b4b15dfb133f35ec155))
* **ci:** corrigir release com corepack ([ee06773](https://github.com/linkiez/WhatsappCloudApiSDK/commit/ee067737b6bd55036800c60722723234beca8d86))
* definir repository.url para validar provenance do npm ([4c12176](https://github.com/linkiez/WhatsappCloudApiSDK/commit/4c12176e2f8d50d1aa272a0460aaee527843a5ac))


### Features

* **sdk:** preparar sdk e publicar como pacote privado ([c89667c](https://github.com/linkiez/WhatsappCloudApiSDK/commit/c89667c4291347da180527159efa1960a7032957))

# 1.0.0 (2025-12-20)


### Bug Fixes

* ajustar ordem de exports e workflow ([79e34ad](https://github.com/linkiez/WhatsappCloudApiSDK/commit/79e34ad7b62f350af34e0b4b15dfb133f35ec155))
* **ci:** corrigir release com corepack ([ee06773](https://github.com/linkiez/WhatsappCloudApiSDK/commit/ee067737b6bd55036800c60722723234beca8d86))


### Features

* **sdk:** preparar sdk e publicar como pacote privado ([c89667c](https://github.com/linkiez/WhatsappCloudApiSDK/commit/c89667c4291347da180527159efa1960a7032957))

# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
