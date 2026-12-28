export interface EsewaConfig {
  /** Merchant product code issued by eSewa (use "EPAYTEST" for the sandbox). */
  productCode: string;
  /** HMAC secret key issued by eSewa for this merchant. */
  secretKey: string;
  /** "test" targets eSewa's sandbox (rc-epay / rc), "live" targets production. */
  environment: "test" | "live";
}

export interface PaymentRequest {
  /** Base price of goods/services, excluding tax and service/delivery charges. */
  amount: number;
  taxAmount?: number;
  productServiceCharge?: number;
  productDeliveryCharge?: number;
  /** Must be unique per transaction attempt. */
  transactionUuid: string;
  successUrl: string;
  failureUrl: string;
}

/** The exact field set eSewa's ePay v2 form POST expects. */
export interface EsewaFormFields {
  amount: string;
  tax_amount: string;
  total_amount: string;
  transaction_uuid: string;
  product_code: string;
  product_service_charge: string;
  product_delivery_charge: string;
  success_url: string;
  failure_url: string;
  signed_field_names: string;
  signature: string;
}

export interface StatusCheckRequest {
  transactionUuid: string;
  totalAmount: number;
}

export type EsewaTransactionStatus =
  | "COMPLETE"
  | "PENDING"
  | "FULL_REFUND"
  | "PARTIAL_REFUND"
  | "AMBIGUOUS"
  | "NOT_FOUND"
  | "CANCELED";

export interface StatusCheckResponse {
  product_code: string;
  transaction_uuid: string;
  total_amount: string;
  status: EsewaTransactionStatus;
  ref_id: string | null;
}
