export interface CommunicationPreferences {
  email: 'unknown' | 'allowed' | 'blocked';
  sms: 'unknown' | 'allowed' | 'blocked';
  whatsapp: 'unknown' | 'allowed' | 'blocked';
  phone: 'unknown' | 'allowed' | 'blocked';
  marketingConsent: 'unknown' | 'granted' | 'denied';
  source?: string;
  updatedAt?: string;
  updatedBy?: string;
}
