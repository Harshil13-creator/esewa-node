import { ESEWA_ENDPOINTS } from "./payment";
import type { EsewaConfig, StatusCheckRequest, StatusCheckResponse } from "./types";

/**
 * Calls eSewa's transaction status endpoint to confirm what actually happened to a
 * transaction, independent of whatever the client reports after redirect. Always verify
 * server-side via this call before marking an order paid — never trust the success_url
 * redirect alone, since a client can hit that URL without eSewa ever having been reached.
 */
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
