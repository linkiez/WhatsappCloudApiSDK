# Cadastro incorporado

## Visão geral

Monta os `extras` do Embedded Signup, incluindo `featureType` da coexistência.

## API / Assinatura

`buildEmbeddedSignupExtras(options)`, `WhatsAppEmbeddedSignupFeatureType`, `WhatsAppEmbeddedSignupExtras`.

## Tratamento de erros e casos-limite

Sem `featureType` devolve o cadastro padrão; `sessionInfoVersion` assume `'3'`. O SDK só monta a configuração do `FB.login`, não executa o fluxo.

## Dependências e integrações

Nenhuma.
