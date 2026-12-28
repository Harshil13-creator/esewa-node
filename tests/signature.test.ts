import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildSignatureMessage, generateSignature } from "../src/signature";

describe("buildSignatureMessage", () => {
  it("formats fields in the exact order eSewa requires", () => {
    const msg = buildSignatureMessage("110.00", "11-201-13", "EPAYTEST");
    expect(msg).toBe("total_amount=110.00,transaction_uuid=11-201-13,product_code=EPAYTEST");
  });
});

describe("generateSignature", () => {
  const secretKey = "8gBm/:&EnhH.1/q"; // eSewa's publicly documented sandbox test secret

  it("matches an independently computed HMAC-SHA256/base64 digest", () => {
    const totalAmount = "110.00";
    const transactionUuid = "11-201-13";
    const productCode = "EPAYTEST";

    const expected = createHmac("sha256", secretKey)
      .update(`total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`)
      .digest("base64");

    const actual = generateSignature(totalAmount, transactionUuid, productCode, secretKey);
    expect(actual).toBe(expected);
  });

  it("is deterministic for the same inputs", () => {
    const a = generateSignature("500.00", "txn-abc", "EPAYTEST", secretKey);
    const b = generateSignature("500.00", "txn-abc", "EPAYTEST", secretKey);
    expect(a).toBe(b);
  });

  it("changes when total_amount changes", () => {
    const a = generateSignature("500.00", "txn-abc", "EPAYTEST", secretKey);
    const b = generateSignature("500.01", "txn-abc", "EPAYTEST", secretKey);
    expect(a).not.toBe(b);
  });

  it("changes when the secret key changes", () => {
    const a = generateSignature("500.00", "txn-abc", "EPAYTEST", secretKey);
    const b = generateSignature("500.00", "txn-abc", "EPAYTEST", "a-different-key");
    expect(a).not.toBe(b);
  });
});
