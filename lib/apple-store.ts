import { StoreError, type StoreProduct, type StorePurchase } from "./apple-store.types";

function unavailable(): never {
  throw new StoreError("A compra pela Apple só existe no iPhone.");
}

export async function fetchStoreProducts(_productIds: string[]): Promise<StoreProduct[]> {
  return unavailable();
}

export async function purchaseSubscription(
  _productId: string,
  _accountToken: string,
): Promise<StorePurchase> {
  return unavailable();
}

export async function fetchUnfinishedPurchases(): Promise<StorePurchase[]> {
  return unavailable();
}

export async function restoreStorePurchases(): Promise<StorePurchase[]> {
  return unavailable();
}

export async function finishPurchase(_transactionId: string): Promise<void> {
  return unavailable();
}

export async function openManageSubscriptions(): Promise<void> {
  return unavailable();
}
