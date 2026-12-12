export type PaymentGateway = "paymob" | "fawry" | "instapay";

export interface PaymentRequest {
  amount: number;
  currency: string;
  userId: string;
  planId: string;
  description: string;
  customerPhone: string;
  customerEmail: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId: string;
  gatewayReference?: string;
  redirectUrl?: string;
  error?: string;
}

function sandboxPayment(req: PaymentRequest): PaymentResponse {
  console.info(`[Payment Sandbox] Processing ${req.amount} ${req.currency} for plan ${req.planId}`);
  return {
    success: true,
    transactionId: `sandbox-${Date.now()}`,
    gatewayReference: `sandbox-ref-${Date.now()}`,
  };
}

export async function processPayment(req: PaymentRequest, gateway: PaymentGateway = "paymob"): Promise<PaymentResponse> {
  if (req.amount === 0) {
    return sandboxPayment(req);
  }
  if (gateway === "instapay") {
    return sandboxPayment(req);
  }
  return {
    success: false,
    transactionId: "",
    error: "Client-side payment processing is disabled for security. Gateway not configured for client-side use.",
  };
}

export const PAYMENT_GATEWAYS: { id: PaymentGateway; name: string; nameAr: string; icon: string }[] = [
  { id: "paymob", name: "Paymob (Visa/Mastercard)", nameAr: "بطاقة ائتمان (فيزا/ماستركارد)", icon: "credit_card" },
  { id: "fawry", name: "Fawry", nameAr: "فوري", icon: "account_balance" },
  { id: "instapay", name: "InstaPay", nameAr: "إنستا باي", icon: "payments" },
];
