import { ESEWA_ENDPOINTS } from "./payment";
import type { EsewaConfig, StatusCheckRequest, StatusCheckResponse } from "./types";
import { formatMinorUnits, toMinorUnits } from "./money";

const STATUSES = new Set([
  "COMPLETE", "PENDING", "FULL_REFUND", "PARTIAL_REFUND", "AMBIGUOUS", "NOT_FOUND", "CANCELED",
]);

// Confirms what actually happened to a transaction on eSewa's side. Don't trust the
// success_url redirect alone, someone can hit that URL without ever paying.
export async function checkTransactionStatus(
  config: EsewaConfig,
  req: StatusCheckRequest,
  fetchImpl: typeof fetch = fetch
): Promise<StatusCheckResponse> {
  const expectedMinor = toMinorUnits(req.totalAmount, "totalAmount");
  if (expectedMinor === 0) throw new Error("totalAmount must be at least 0.01");
  if (typeof req.transactionUuid !== "string" || !req.transactionUuid.trim()) {
    throw new Error("transactionUuid must not be empty");
  }
  const endpoint = ESEWA_ENDPOINTS[config.environment].status;
  const url = new URL(endpoint);
  url.searchParams.set("product_code", config.productCode);
  url.searchParams.set("total_amount", formatMinorUnits(expectedMinor));
  url.searchParams.set("transaction_uuid", req.transactionUuid);

  const res = await fetchImpl(url.toString(), { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    throw new Error(`eSewa status check failed: HTTP ${res.status}`);
  }
  const body: unknown = await res.json();
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("Invalid eSewa status response");
  }
  const data = body as Record<string, unknown>;
  if (typeof data.status !== "string" || !STATUSES.has(data.status)) {
    throw new Error("Invalid eSewa transaction status");
  }
  if (data.product_code !== config.productCode || data.transaction_uuid !== req.transactionUuid) {
    throw new Error("eSewa response does not match the requested transaction");
  }
  const rawAmount = data.total_amount;
  if ((typeof rawAmount !== "number" && typeof rawAmount !== "string") ||
      (typeof rawAmount === "string" && !/^\d+(?:\.\d{1,2}0*)?$/.test(rawAmount))) {
    throw new Error("Invalid eSewa response amount");
  }
  const responseAmount = Number(rawAmount);
  if (!Number.isFinite(responseAmount) || responseAmount !== Number(formatMinorUnits(expectedMinor))) {
    throw new Error("eSewa response amount does not match the expected order total");
  }
  if (data.ref_id !== null && typeof data.ref_id !== "string") {
    throw new Error("Invalid eSewa reference ID");
  }
  if (data.status === "COMPLETE" && !data.ref_id) {
    throw new Error("Completed eSewa transaction is missing its reference ID");
  }
  return { ...data, total_amount: formatMinorUnits(expectedMinor) } as unknown as StatusCheckResponse;
}
