import { ESEWA_ENDPOINTS } from "./payment";
import type { EsewaConfig, StatusCheckRequest, StatusCheckResponse } from "./types";

// Confirms what actually happened to a transaction on eSewa's side. Don't trust the
// success_url redirect alone, someone can hit that URL without ever paying.
export async function checkTransactionStatus(
  config: EsewaConfig,
  req: StatusCheckRequest,
  fetchImpl: typeof fetch = fetch
): Promise<StatusCheckResponse> {
  const endpoint = ESEWA_ENDPOINTS[config.environment].status;
  const url = new URL(endpoint);
  url.searchParams.set("product_code", config.productCode);
  url.searchParams.set("total_amount", req.totalAmount.toFixed(2));
  url.searchParams.set("transaction_uuid", req.transactionUuid);

  const res = await fetchImpl(url.toString());
  if (!res.ok) {
    throw new Error(`eSewa status check failed: HTTP ${res.status}`);
  }
  return (await res.json()) as StatusCheckResponse;
}
