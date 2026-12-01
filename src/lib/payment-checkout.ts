type CashfreeClient = {
  checkout(input: { paymentSessionId: string; redirectTarget: string }): Promise<{ error?: { message?: string } }>;
  subscriptionsCheckout(input: { subsSessionId: string; redirectTarget: string }): Promise<{ error?: { message?: string } }>;
};
declare global { interface Window { Cashfree?: (options: { mode: 'sandbox' | 'production' }) => CashfreeClient } }
let sdk: Promise<void> | undefined;
async function loadCashfree() {
  if (window.Cashfree) return;
  sdk ||= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(() => { script.remove(); sdk = undefined; reject(new Error('Payment checkout timed out. Please retry.')); }, 20000);
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js'; script.async = true;
    script.onload = () => { clearTimeout(timeout); if (window.Cashfree) resolve(); else { sdk = undefined; reject(new Error('Payment checkout is unavailable.')); } };
    script.onerror = () => { clearTimeout(timeout); script.remove(); sdk = undefined; reject(new Error('Could not load payment checkout. Please retry.')); };
    document.head.appendChild(script);
  });
  await sdk;
}

export async function launchPaymentCheckout(input: { checkoutUrl?: string; cashfreeSessionId?: string; checkoutType?: string; environment?: 'sandbox' | 'production' }): Promise<boolean> {
  if (input.cashfreeSessionId) {
    await loadCashfree();
    const cashfree = window.Cashfree!({ mode: input.environment === 'production' ? 'production' : 'sandbox' });
    const result = input.checkoutType === 'subscription'
      ? await cashfree.subscriptionsCheckout({ subsSessionId: input.cashfreeSessionId, redirectTarget: '_self' })
      : await cashfree.checkout({ paymentSessionId: input.cashfreeSessionId, redirectTarget: '_self' });
    if (result?.error) throw new Error(result.error.message || 'Payment checkout is unavailable.');
    return true;
  }
  if (input.checkoutUrl) {
    const url = new URL(input.checkoutUrl);
    if (url.protocol !== 'https:' || !['rzp.io', 'rzp.sh', 'razorpay.com'].some(host => url.hostname === host || url.hostname.endsWith(`.${host}`))) throw new Error('Invalid payment checkout address');
    window.location.assign(url.href); return true;
  }
  return false;
}
