# Documentação do `actions.ts`

Este documento descreve detalhadamente o arquivo `actions.ts`, responsável por conectar **componentes client-side do Next.js** a um **backend seguro na AWS (API Gateway + Lambda + S3)** utilizando **Next.js Server Actions**.

---

## Objetivo do arquivo

O `actions.ts` atua como uma **camada intermediária segura (Backend for Frontend – BFF)** entre:

- Componentes **Client** do Next.js (browser)
- Backend Python hospedado na AWS

### Principais responsabilidades:

- Evitar a exposição da URL do API Gateway no browser
- Centralizar chamadas ao backend
- Garantir uploads diretos ao S3 via URLs pré-assinadas
- Orquestrar o processo de merge de PDFs

---

## Segurança: `"use server"`

```ts
"use server";
```

Este comando garante que **todo o código neste arquivo seja executado exclusivamente no servidor**.

Consequências diretas:

- O código **não é enviado ao navegador**
- Variáveis de ambiente (`process.env`) permanecem protegidas
- O endpoint real da API nunca é exposto ao usuário final

---

## Tipagens (Contratos com o Backend)

### `PresignedUploadDetails`

Representa a resposta do backend ao solicitar URLs pré-assinadas para upload no S3.

```ts
type PresignedUploadDetails = {
  originalFileName: string;
  post_details: {
    url: string;
    fields: Record<string, string>;
  };
};
```

**Descrição dos campos:**

- `originalFileName`: nome original do arquivo.
- `post_details`: objeto contendo os dados de conexão.
    - `url`: endpoint do bucket S3 para upload.
    - `fields`: campos obrigatórios definidos pela política do S3.

📌 O upload ocorre **diretamente do browser para o S3**, sem passar pela Lambda.

---

### `MergeTriggerResult`

Define a resposta esperada após o processamento e merge dos PDFs.

```ts
type MergeTriggerResult = {
  message: string;
  downloadUrl: string;
};
```

- `message`: mensagem informativa retornada pelo backend
- `downloadUrl`: URL pré-assinada para download do PDF final

---

## Configuração da API

```ts
const API_URL = process.env.PDF_MERGE_API_URL;
```

A URL do backend é fornecida via **variável de ambiente**, definida pelo CloudFormation e injetada durante o build do Next.js.

### Benefícios:

- Nenhum endpoint sensível no código client
- Facilidade para múltiplos ambientes (dev / staging / prod)
- Compatível com Amplify Hosting

---

## Função utilitária: `apiPost`

```ts
async function apiPost(path: string, body: object)
```

Função genérica responsável por:

- Validar configuração da API
- Construir URLs
- Executar requisições POST
- Tratar erros de forma consistente

### Etapas internas:

#### Validação da variável de ambiente

Garante que a aplicação falhe rapidamente caso a API não esteja configurada.

#### Montagem da URL completa

Concatena a base da API com o path específico do endpoint.

#### Requisição server-side com `fetch`

- Método: POST
- Header: `Content-Type: application/json`
- Cache desativado (`no-store`)

📌 Essencial para geração de URLs únicas (presigned URLs).

#### Parsing defensivo da resposta

- Lê o corpo como texto
- Converte para JSON apenas se aplicável
- Evita crashes em respostas vazias ou inválidas

#### Tratamento de erros

- Prioriza mensagens retornadas pelo backend (`error`)
- Fallback para texto bruto ou status HTTP
- Lança exceções claras para debug

---

## Server Action: `getUploadUrls`

```ts
export async function getUploadUrls(
  files: { name: string }[]
): Promise<PresignedUploadDetails[]>
```

### Função

Solicita ao backend URLs pré-assinadas para upload de arquivos no S3.

### Fluxo:

1. Client seleciona arquivos
2. Server Action envia apenas os nomes ao backend
3. Lambda gera políticas e URLs seguras
4. Client realiza upload direto no S3

### Segurança:

- O client não controla bucket, path ou permissões
- Toda a política de acesso é definida na Lambda

---

## Server Action: `triggerPdfMerge`

```ts
export async function triggerPdfMerge(
  fileKeys: string[]
): Promise<MergeTriggerResult>
```

### Função

Dispara o processo de merge dos PDFs previamente enviados ao S3.

### Responsabilidade do backend:

- Download dos arquivos
- Processamento via Python
- Upload do PDF final
- Geração da URL de download

📌 O Next.js atua apenas como **orquestrador**, sem processamento pesado.

---

## Visão Geral da Arquitetura

```
[Browser]
   ↓ (Server Action)
[Next.js Server]
   ↓ (fetch interno)
[API Gateway]
   ↓
[Lambda Python]
   ↓           ↓
[S3 Upload]  [S3 PDF Final]
```

---

## Benefícios da abordagem

- 🔐 Segurança (nenhum endpoint exposto)
- ⚡ Performance (uploads diretos no S3)
- 💸 Redução de custos (sem proxy de arquivos)
- 🧩 Arquitetura limpa e escalável
- 🚀 Pronta para SaaS e multi-tenant

---

## Conclusão

O `actions.ts` implementa uma camada **robusta, segura e alinhada às boas práticas AWS e Next.js**, sendo adequada tanto para produtos comerciais quanto para projetos de portfólio avançados.

