import { describe, expect, it, vi } from "vitest";
import { checkTransactionStatus } from "../src/verify";
import type { EsewaConfig, StatusCheckResponse } from "../src/types";

const config: EsewaConfig = {
  productCode: "EPAYTEST",
  secretKey: "8gBm/:&EnhH.1/q",
  environment: "test",
};

describe("checkTransactionStatus", () => {
  it("queries the sandbox status endpoint with the right params and returns the parsed body", async () => {
    const mockResponse: StatusCheckResponse = {
      product_code: "EPAYTEST",
      transaction_uuid: "order-42",
      total_amount: "110.00",
      status: "COMPLETE",
      ref_id: "0000000",
    };

    const fetchMock = vi.fn(async (url: string | URL) => {
      expect(url.toString()).toContain("rc.esewa.com.np/api/epay/transaction/status/");
      expect(url.toString()).toContain("transaction_uuid=order-42");
      expect(url.toString()).toContain("total_amount=110.00");
      return new Response(JSON.stringify(mockResponse), { status: 200 });
    });

    const result = await checkTransactionStatus(
      config,
      { transactionUuid: "order-42", totalAmount: 110 },
      fetchMock as unknown as typeof fetch
    );

    expect(result).toEqual(mockResponse);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws when eSewa returns a non-OK status", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 500 }));

    await expect(
      checkTransactionStatus(
        config,
        { transactionUuid: "order-42", totalAmount: 110 },
        fetchMock as unknown as typeof fetch
      )
    ).rejects.toThrow(/HTTP 500/);
  });
});
