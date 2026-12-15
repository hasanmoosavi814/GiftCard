import type { MoneyOperation } from "@services/enums/money-operation.enum";
import type { MoneyReceiptDto, TopUpDto } from "@giftcard/api-client";
import type { TransferDto } from "@giftcard/api-client";

export type TopUpRequest = {
  operation: MoneyOperation.TOP_UP;
  key: string;
  body: TopUpDto;
};

export type TransferRequest = {
  operation: MoneyOperation.TRANSFER;
  key: string;
  body: TransferDto;
};

export type MoneyRequest = TopUpRequest | TransferRequest;

export type MoneyReceipt = MoneyReceiptDto & { isReplay: boolean };
