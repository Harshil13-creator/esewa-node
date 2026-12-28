import { generateSignature, SIGNED_FIELD_ORDER } from "./signature";
import type { EsewaConfig, EsewaFormFields, PaymentRequest } from "./types";
import { formatMinorUnits, toMinorUnits } from "./money";

export const ESEWA_ENDPOINTS = {
  test: {
    form: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://rc.esewa.com.np/api/epay/transaction/status/",
  },
  live: {
    form: "https://epay.esewa.com.np/api/epay/main/v2/form",
    status: "https://epay.esewa.com.np/api/epay/transaction/status/",
  },
} as const;

// Builds the field set + signature eSewa's form POST expects. Doesn't hit the network itself,
// the caller renders these as hidden inputs and posts them to ESEWA_ENDPOINTS[env].form
export function buildPaymentForm(config: EsewaConfig, req: PaymentRequest): EsewaFormFields {
  const amount = toMinorUnits(req.amount, "amount");
  if (amount === 0) {
    throw new Error("amount must be at least 0.01 after rounding");
  }
  if (typeof req.transactionUuid !== "string" || !req.transactionUuid.trim()) {
    throw new Error("transactionUuid must not be empty");
  }

  const taxAmount = toMinorUnits(req.taxAmount ?? 0, "taxAmount");
  const serviceCharge = toMinorUnits(req.productServiceCharge ?? 0, "productServiceCharge");
  const deliveryCharge = toMinorUnits(req.productDeliveryCharge ?? 0, "productDeliveryCharge");
  const totalAmount = amount + taxAmount + serviceCharge + deliveryCharge;

  const totalAmountStr = formatMinorUnits(totalAmount);
  const signature = generateSignature(
    totalAmountStr,
    req.transactionUuid,
    config.productCode,
    config.secretKey
  );

  return {
    amount: formatMinorUnits(amount),
    tax_amount: formatMinorUnits(taxAmount),
    total_amount: totalAmountStr,
    transaction_uuid: req.transactionUuid,
    product_code: config.productCode,
    product_service_charge: formatMinorUnits(serviceCharge),
    product_delivery_charge: formatMinorUnits(deliveryCharge),
    success_url: req.successUrl,
    failure_url: req.failureUrl,
    signed_field_names: SIGNED_FIELD_ORDER.join(","),
    signature,
  };
}
