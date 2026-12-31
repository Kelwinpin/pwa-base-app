export interface StoreProduct {
  productId: string;
  price: string;
}

export interface StorePurchase {
  transactionId: string;
  signedTransaction: string;
}

export class StoreError extends Error {
  constructor(
    message: string,
    readonly code: "cancelled" | "pending" | "failed" = "failed",
  ) {
    super(message);
  }
}
