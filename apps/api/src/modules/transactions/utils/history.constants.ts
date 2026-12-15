export const TRANSACTION_RECORD_SELECT = {
  id: true,
  type: true,
  sourceWalletId: true,
  destinationWalletId: true,
  amount: true,
  currency: true,
  createdAt: true,
} as const;
