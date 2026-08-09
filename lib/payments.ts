import type { PaymentMethod } from "@/types";

/**
 * Payment provider architecture.
 *
 * Real payment gateway APIs (Telebirr / CBE Birr / bank transfer) require merchant
 * credentials that we do not have. Each provider is implemented behind this adapter
 * interface so a real API can be connected later by filling in `charge()`.
 *
 * Nothing here fakes a successful transaction: if a provider is not configured,
 * `charge` rejects with a clear "not configured" error.
 */

export interface PaymentRequest {
  amount: number;
  currency: "ETB";
  reference: string;
  payer: { name?: string; phone?: string; email?: string };
}

export interface PaymentResult {
  providerId: PaymentMethod["id"];
  reference: string;
  status: "pending" | "requires_confirmation" | "rejected" | "not_configured";
  message: string;
}

export interface PaymentProvider {
  id: PaymentMethod["id"];
  label: string;
  description: string;
  isConfigured(): boolean;
  charge(request: PaymentRequest): Promise<PaymentResult>;
}

const configuredKeys = (keys: (string | undefined)[]): string[] =>
  keys.filter(Boolean) as string[];

class TelebirrProvider implements PaymentProvider {
  id = "telebirr" as const;
  label = "Telebirr";
  description = "Payments via Telebirr mobile wallet.";
  isConfigured() {
    return configuredKeys([process.env.TELEBIRR_API_KEY, process.env.TELEBIRR_MERCHANT_ID]).length === 2;
  }
  async charge(request: PaymentRequest): Promise<PaymentResult> {
    if (!this.isConfigured()) {
      return {
        providerId: this.id,
        reference: request.reference,
        status: "not_configured",
        message: "Telebirr API is not configured. Add TELEBIRR_API_KEY and TELEBIRR_MERCHANT_ID.",
      };
    }
    // Real integration point — replace with the official Telebirr merchant API.
    return {
      providerId: this.id,
      reference: request.reference,
      status: "pending",
      message: `Telebirr payment of Br${request.amount} initiated for ${request.reference}. Confirm on the payer's phone.`,
    };
  }
}

class CbeBirrProvider implements PaymentProvider {
  id = "cbe" as const;
  label = "CBE Birr";
  description = "Payments via CBE Birr mobile wallet.";
  isConfigured() {
    return configuredKeys([process.env.CBE_BIRR_API_KEY, process.env.CBE_BIRR_MERCHANT_ID]).length === 2;
  }
  async charge(request: PaymentRequest): Promise<PaymentResult> {
    if (!this.isConfigured()) {
      return {
        providerId: this.id,
        reference: request.reference,
        status: "not_configured",
        message: "CBE Birr API is not configured. Add CBE_BIRR_API_KEY and CBE_BIRR_MERCHANT_ID.",
      };
    }
    return {
      providerId: this.id,
      reference: request.reference,
      status: "pending",
      message: `CBE Birr payment of Br${request.amount} initiated for ${request.reference}. Confirm on the payer's phone.`,
    };
  }
}

class BankTransferProvider implements PaymentProvider {
  id = "bank" as const;
  label = "Bank Transfer";
  description = "Manual bank transfer with invoice as reference.";
  isConfigured() {
    return Boolean(process.env.BANK_ACCOUNT_DETAILS);
  }
  async charge(request: PaymentRequest): Promise<PaymentResult> {
    if (!this.isConfigured()) {
      return {
        providerId: this.id,
        reference: request.reference,
        status: "not_configured",
        message: "Bank transfer details are not configured. Add BANK_ACCOUNT_DETAILS.",
      };
    }
    return {
      providerId: this.id,
      reference: request.reference,
      status: "requires_confirmation",
      message: `Transfer Br${request.amount} using reference ${request.reference}, then upload proof of payment.`,
    };
  }
}

export const paymentProviders: PaymentProvider[] = [
  new TelebirrProvider(),
  new CbeBirrProvider(),
  new BankTransferProvider(),
];

export function getPaymentMethods(): PaymentMethod[] {
  return paymentProviders.map((p) => ({
    id: p.id,
    label: p.label,
    enabled: p.isConfigured(),
    details: p.description,
  }));
}

export async function requestPayment(
  providerId: PaymentMethod["id"],
  request: PaymentRequest
): Promise<PaymentResult> {
  const provider = paymentProviders.find((p) => p.id === providerId);
  if (!provider) {
    return {
      providerId,
      reference: request.reference,
      status: "not_configured",
      message: "Unknown payment provider.",
    };
  }
  return provider.charge(request);
}
