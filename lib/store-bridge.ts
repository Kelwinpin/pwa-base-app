import {
  fetchStoreProducts,
  fetchUnfinishedPurchases,
  finishPurchase,
  openManageSubscriptions,
  purchaseSubscription,
  restoreStorePurchases,
} from "./apple-store";
import { StoreError } from "./apple-store.types";

export interface StoreRequest {
  type: "STORE_REQUEST";
  requestId: string;
  action: string;
  payload?: Record<string, unknown>;
}

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;

const ACTIONS: Record<string, (payload: Record<string, unknown>) => Promise<unknown>> = {
  products: async ({ productIds }) => {
    if (!Array.isArray(productIds) || !productIds.every(isText)) throw new StoreError("Pedido inválido.");
    return fetchStoreProducts(productIds);
  },
  purchase: async ({ productId, accountToken }) => {
    if (!isText(productId) || !isText(accountToken)) throw new StoreError("Pedido inválido.");
    return purchaseSubscription(productId, accountToken);
  },
  unfinished: () => fetchUnfinishedPurchases(),
  restore: () => restoreStorePurchases(),
  finish: async ({ transactionId }) => {
    if (!isText(transactionId)) throw new StoreError("Pedido inválido.");
    return finishPurchase(transactionId);
  },
  manage: () => openManageSubscriptions(),
};

export function isStoreRequest(data: unknown): data is StoreRequest {
  const request = data as Partial<StoreRequest> | null;
  return request?.type === "STORE_REQUEST" && isText(request.requestId) && isText(request.action);
}

export async function answerStoreRequest({ requestId, action, payload }: StoreRequest): Promise<string> {
  const answer = async () => {
    const run = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : undefined;
    if (!run) throw new StoreError("Pedido inválido.");
    return { requestId, data: (await run(payload ?? {})) ?? null };
  };
  const detail = await answer().catch((error: unknown) => {
    if (!(error instanceof StoreError)) console.warn("[App Store] Falha em", action, error);
    return {
      requestId,
      error:
        error instanceof StoreError
          ? { code: error.code, message: error.message }
          : { code: "failed", message: "Não foi possível falar com a App Store. Tente de novo." },
    };
  });
  return `window.dispatchEvent(new CustomEvent('native:store-result', { detail: ${JSON.stringify(detail)} }));`;
}
