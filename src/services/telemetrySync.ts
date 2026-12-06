/**
 * Contrato entre o cliente que envia telemetria e a rota que a recebe.
 *
 * Existe como módulo próprio por um motivo prático: `src/app/api/sync/route.ts`
 * não pode exportar constante nenhuma (o `next build` só aceita handlers HTTP e
 * as configs de segmento num arquivo de rota), e o hook do jogo não pode
 * importar da rota sem arrastar o Prisma para dentro do bundle do navegador.
 * Sem este arquivo, o mesmo número ficaria copiado em três lugares e
 * dessincronizaria na primeira vez que alguém mexesse nele.
 */

/**
 * Máximo de eventos por requisição em `POST /api/sync`.
 *
 * O servidor responde 413 acima disso — de propósito, em vez de aceitar só o
 * começo do lote: aceitar em silêncio faria o cliente marcar tudo como
 * sincronizado e apagar do aparelho o que nunca chegou ao banco. Do outro lado,
 * `useTelemetry` fatia a fila offline neste tamanho, para que quem jogou semanas
 * sem rede consiga esvaziar a fila em vez de bater no teto para sempre.
 */
export const TAMANHO_MAX_LOTE_TELEMETRIA = 100;
