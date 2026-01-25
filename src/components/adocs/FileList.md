# Documentação do Componente: `FileList.tsx`

O `FileList.tsx` é o componente central da interface de usuário. Ele atua como o **orquestrador do lado do cliente**, responsável não apenas por exibir os arquivos selecionados, mas também por gerenciar a lógica complexa de reordenação (Drag-and-Drop) e executar o fluxo de upload e fusão (Merge) em três estágios.

---

## Visão Geral e Responsabilidades

Este componente é um "Client Component" (`"use client"`) que gerencia:

1.  **Visualização:** Lista de cartões com ícone, nome, tamanho e barra de progresso.
2.  **Interatividade:** Reordenação via arrastar e soltar (Drag-and-Drop) e remoção de itens.
3.  **Fluxo de Negócio:** Executa a sequência: *Obter URLs -> Upload S3 -> Solicitar Merge*.
4.  **Feedback:** Notificações (Toasts) e indicadores visuais de progresso granular.

---

## API do Componente (Props)

O componente é controlado, dependendo de estados gerenciados pelo componente pai (geralmente a página principal).

```tsx
type FileListProps = {
  // Lista de arquivos nativos do JavaScript (File API)
  files: File[];

  // Callback para remover um arquivo específico pelo nome
  onRemoveFile: (fileName: string) => void;

  // Callback chamado toda vez que a ordem muda (Drag-and-Drop)
  onReorderFiles: (files: File[]) => void;

  // Callback para limpar toda a lista
  onClearAll: () => void;

  // Callback chamado APENAS quando o processo termina com sucesso.
  // Recebe a URL final assinada para download do PDF gerado.
  onMergeSuccess: (downloadUrl: string) => void;
};