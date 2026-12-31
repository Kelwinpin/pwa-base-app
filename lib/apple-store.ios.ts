import {
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  getPendingTransactionsIOS,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  showManageSubscriptionsIOS,
  syncIOS,
  type Purchase,
} from "expo-iap";
import { StoreError, type StoreProduct, type StorePurchase } from "./apple-store.types";

let connection: Promise<unknown> | null = null;
let purchasing = false;

function connect(): Promise<unknown> {
  connection ??= initConnection().catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
}

function toStorePurchase({ id, purchaseToken }: Purchase): StorePurchase[] {
  return purchaseToken ? [{ transactionId: id, signedTransaction: purchaseToken }] : [];
}

function toStoreError(code: unknown): StoreError {
  switch (code) {
    case ErrorCode.UserCancelled:
      return new StoreError("Compra cancelada.", "cancelled");
    case ErrorCode.Pending:
    case ErrorCode.DeferredPayment:
      return new StoreError(
        "A compra está aguardando aprovação. O plano é liberado assim que ela for aprovada.",
        "pending",
      );
    default:
      return new StoreError("A App Store não concluiu a compra. Tente de novo.");
  }
}

export async function fetchStoreProducts(productIds: string[]): Promise<StoreProduct[]> {
  await connect();
  const products = (await fetchProducts({ skus: productIds, type: "subs" })) ?? [];
  return products.map(({ id, displayPrice }) => ({ productId: id, price: displayPrice }));
}

export async function purchaseSubscription(
  productId: string,
  accountToken: string,
): Promise<StorePurchase> {
  if (purchasing) throw new StoreError("Já existe uma compra em andamento.");
  purchasing = true;
  try {
    await connect();
    return await waitForPurchase(productId, accountToken);
  } finally {
    purchasing = false;
  }
}

function waitForPurchase(productId: string, accountToken: string): Promise<StorePurchase> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      updated.remove();
      failed.remove();
    };
    const fail = (code: unknown) => {
      stop();
      reject(toStoreError(code));
    };
    const updated = purchaseUpdatedListener((purchase) => {
      if (purchase.productId !== productId) return;
      const [storePurchase] = toStorePurchase(purchase);
      if (!storePurchase) return;
      stop();
      resolve(storePurchase);
    });
    const failed = purchaseErrorListener((error) => fail(error.code));

    requestPurchase({
      request: { apple: { sku: productId, appAccountToken: accountToken } },
      type: "subs",
    }).catch((error: { code?: unknown }) => fail(error?.code));
  });
}

export async function fetchUnfinishedPurchases(): Promise<StorePurchase[]> {
  await connect();
  return (await getPendingTransactionsIOS()).flatMap(toStorePurchase);
}

export async function restoreStorePurchases(): Promise<StorePurchase[]> {
  await connect();
  await syncIOS();
  const purchases = await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
  return purchases.flatMap(toStorePurchase);
}

export async function finishPurchase(transactionId: string): Promise<void> {
  await connect();
  const pending = await getPendingTransactionsIOS();
  const purchase = pending.find(({ id }) => id === transactionId);
  if (purchase) await finishTransaction({ purchase, isConsumable: false });
}

export async function openManageSubscriptions(): Promise<void> {
  await connect();
  await showManageSubscriptionsIOS();
}
