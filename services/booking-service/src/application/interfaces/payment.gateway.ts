export interface CreateGatewayOrderInput {
  amountMinor: number;
  currency: string;
  receipt: string;
  notes: Record<string, string>;
}

export interface CreateGatewayOrderResult {
  orderId: string;
}

export interface GatewayPaymentDetails {
  paymentId: string;
  orderId: string | null;
  amountMinor: number;
  currency: string;
  status: string;
  captured: boolean;
}

export interface PaymentGateway {
  createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult>;

  verifyPaymentSignature(input: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): boolean;

  fetchPayment(paymentId: string): Promise<GatewayPaymentDetails>;
}