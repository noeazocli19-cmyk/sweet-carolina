/**
 * Prestataire de paiement Mobile Money en ligne — point d'extension.
 *
 * ÉTAT ACTUEL : aucun prestataire n'est configuré. Aucun paiement en ligne n'est
 * proposé tant que les variables d'environnement ne sont pas renseignées.
 * La boutique fonctionne alors en paiement à la livraison / Mobile Money manuel
 * (instructions communiquées par le vendeur), sans jamais simuler un paiement.
 *
 * Pour activer Kkiapay (MTN Moov / Moov Africa / Celtis Cash au Bénin) :
 *   1. Renseigner KKIAPAY_PUBLIC_KEY / KKIAPAY_PRIVATE_KEY / KKIAPAY_SECRET_KEY dans .env
 *   2. Implémenter createPayment() avec l'API officielle du prestataire et tester en sandbox.
 */
export interface OnlinePaymentRequest {
  orderReference: string;
  amount: number; // FCFA
  customerPhone: string;
  description: string;
}

export interface OnlinePaymentResult {
  transactionId: string;
  redirectUrl?: string;
}

export interface OnlinePaymentProvider {
  name: string;
  configured: boolean;
  createPayment(request: OnlinePaymentRequest): Promise<OnlinePaymentResult>;
}

const notConfigured = (name: string): OnlinePaymentProvider => ({
  name,
  configured: false,
  async createPayment() {
    throw new Error(`Prestataire de paiement « ${name} » non configuré (variables d'environnement absentes).`);
  },
});

export function getOnlinePaymentProvider(): OnlinePaymentProvider {
  const name = (process.env.PAYMENT_PROVIDER || 'kkiapay').toLowerCase();
  const keys = ['KKIAPAY_PUBLIC_KEY', 'KKIAPAY_PRIVATE_KEY', 'KKIAPAY_SECRET_KEY'];
  const ready = keys.every((k) => !!process.env[k]);
  if (!ready) return notConfigured(name);
  // Clés présentes : l'implémentation réelle de l'API reste à brancher et à tester en sandbox.
  return {
    name,
    configured: true,
    async createPayment() {
      throw new Error(`L'intégration « ${name} » est configurée mais non implémentée : branchez l'API du prestataire ici.`);
    },
  };
}
