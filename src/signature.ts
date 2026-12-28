import { createHmac } from "node:crypto";

// eSewa signs a comma-separated "field=value" string with HMAC-SHA256 then base64-encodes it.
// Field order matters here, eSewa checks the signature against the same order on their side.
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
