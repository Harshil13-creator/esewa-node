import { createHmac } from "node:crypto";

/**
 * eSewa ePay v2 signs a fixed, comma-separated "field=value" message with HMAC-SHA256,
 * then base64-encodes the digest. The signed fields and their order matter — eSewa
 * verifies the signature against the exact same field order on their end.
 */
export const SIGNED_FIELD_ORDER = ["total_amount", "transaction_uuid", "product_code"] as const;

export function buildSignatureMessage(
  totalAmount: string,
  transactionUuid: string,
  productCode: string
): string {
  return `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
}

export function generateSignature(
  totalAmount: string,
  transactionUuid: string,
  productCode: string,
  secretKey: string
): string {
  const message = buildSignatureMessage(totalAmount, transactionUuid, productCode);
  return createHmac("sha256", secretKey).update(message).digest("base64");
}
