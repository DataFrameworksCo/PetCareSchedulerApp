import { Client, Environment } from 'squareup';

interface SquareConfig {
  applicationId: string;
  accessToken: string;
  environment: 'sandbox' | 'production';
  locationId: string;
}

class SquareService {
  private client: Client | null = null;
  private config: SquareConfig | null = null;

  initialize(config: SquareConfig) {
    this.config = config;
    this.client = new Client({
      accessToken: config.accessToken,
      environment: config.environment === 'production' ? Environment.Production : Environment.Sandbox,
    });
  }

  isConfigured(): boolean {
    return this.client !== null && this.config !== null;
  }

  async createPayment(amount: string, sourceId: string, idempotencyKey: string) {
    if (!this.client || !this.config) {
      throw new Error('Square not configured. Please provide Square credentials.');
    }

    try {
      const { result } = await this.client.paymentsApi.createPayment({
        sourceId,
        idempotencyKey,
        amountMoney: {
          amount: BigInt(Math.round(parseFloat(amount) * 100)), // Convert to cents
          currency: 'USD',
        },
        locationId: this.config.locationId,
      });

      return result.payment;
    } catch (error) {
      console.error('Square payment error:', error);
      throw error;
    }
  }

  async createInvoice(appointmentData: any) {
    if (!this.client || !this.config) {
      throw new Error('Square not configured. Please provide Square credentials.');
    }

    try {
      const { result } = await this.client.invoicesApi.createInvoice({
        invoice: {
          locationId: this.config.locationId,
          orderRequest: {
            order: {
              locationId: this.config.locationId,
              lineItems: [{
                quantity: '1',
                basePriceMoney: {
                  amount: BigInt(Math.round(parseFloat(appointmentData.price || '0') * 100)),
                  currency: 'USD',
                },
                name: `${appointmentData.type} - ${appointmentData.pet.name}`,
              }],
            },
          },
          paymentRequests: [{
            requestMethod: 'EMAIL',
            requestType: 'BALANCE',
          }],
          deliveryMethod: 'EMAIL',
          invoiceNumber: `INV-${Date.now()}`,
          title: 'Pet Grooming Service',
          description: `${appointmentData.type} service for ${appointmentData.pet.name}`,
          primaryRecipient: {
            recipient: {
              givenName: appointmentData.client.name.split(' ')[0],
              familyName: appointmentData.client.name.split(' ').slice(1).join(' ') || '',
              emailAddress: appointmentData.client.email,
            },
          },
        },
      });

      return result.invoice;
    } catch (error) {
      console.error('Square invoice error:', error);
      throw error;
    }
  }

  async getPayment(paymentId: string) {
    if (!this.client) {
      throw new Error('Square not configured. Please provide Square credentials.');
    }

    try {
      const { result } = await this.client.paymentsApi.getPayment(paymentId);
      return result.payment;
    } catch (error) {
      console.error('Square get payment error:', error);
      throw error;
    }
  }

  async refundPayment(paymentId: string, amountMoney: { amount: bigint; currency: string }, idempotencyKey: string) {
    if (!this.client) {
      throw new Error('Square not configured. Please provide Square credentials.');
    }

    try {
      const { result } = await this.client.refundsApi.refundPayment({
        paymentId,
        idempotencyKey,
        amountMoney,
      });

      return result.refund;
    } catch (error) {
      console.error('Square refund error:', error);
      throw error;
    }
  }
}

export const squareService = new SquareService();

// Initialize Square if environment variables are present
if (process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_APPLICATION_ID && process.env.SQUARE_LOCATION_ID) {
  squareService.initialize({
    applicationId: process.env.SQUARE_APPLICATION_ID,
    accessToken: process.env.SQUARE_ACCESS_TOKEN,
    environment: (process.env.SQUARE_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
    locationId: process.env.SQUARE_LOCATION_ID,
  });
}