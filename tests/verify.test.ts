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

  it.each([
    { product_code: "OTHER" },
    { transaction_uuid: "another-order" },
    { total_amount: "1.00" },
    { total_amount: "110.001" },
    { total_amount: "" },
    { total_amount: null },
    { status: "UNKNOWN" },
    { ref_id: null },
  ])("rejects mismatched or malformed response %j", async (override) => {
    const body = { product_code: "EPAYTEST", transaction_uuid: "order-42", total_amount: "110.00",
      status: "COMPLETE", ref_id: "reference-1", ...override };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body)));
    await expect(checkTransactionStatus(config, { transactionUuid: "order-42", totalAmount: 110 },
      fetchMock as unknown as typeof fetch)).rejects.toThrow();
  });

  it("accepts a numeric response amount and normalizes it", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      product_code: "EPAYTEST", transaction_uuid: "order-42", total_amount: 110,
      status: "PENDING", ref_id: null,
    })));
    const result = await checkTransactionStatus(config, { transactionUuid: "order-42", totalAmount: 110 },
      fetchMock as unknown as typeof fetch);
    expect(result.total_amount).toBe("110.00");
    expect(result.status).toBe("PENDING");
  });

  it("rejects invalid request amounts before making a request", async () => {
    const fetchMock = vi.fn();
    for (const totalAmount of [NaN, Infinity, -1, 0]) {
      await expect(checkTransactionStatus(config, { transactionUuid: "order-42", totalAmount },
        fetchMock as unknown as typeof fetch)).rejects.toThrow();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
