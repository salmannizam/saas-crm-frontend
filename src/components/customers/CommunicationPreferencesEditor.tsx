 'use client';

import { CommunicationPreferences } from '@/types/communication';
import Input from '@/components/ui/Input';

const defaults: CommunicationPreferences = { email: 'unknown', sms: 'unknown', whatsapp: 'unknown', phone: 'unknown', marketingConsent: 'unknown', source: '' };
export default function CommunicationPreferencesEditor({ value, onChange, disabled = false }: { value?: CommunicationPreferences; onChange: (value: CommunicationPreferences) => void; disabled?: boolean }) {
  const current = { ...defaults, ...value };
  const change = (key: keyof CommunicationPreferences, next: string) => {
    const { email, sms, whatsapp, phone, marketingConsent, source } = current;
    onChange({ email, sms, whatsapp, phone, marketingConsent, source, [key]: next });
  };
  return <fieldset disabled={disabled} className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
    <legend className="px-1 text-sm font-semibold text-foreground">Communication preferences</legend>
    <p className="text-sm text-muted-foreground">Promotional email requires recorded consent and email permission. Blocked email stops CRM messages. Account security emails use a separate flow. SMS, WhatsApp and phone preferences are stored for future integrations.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      {(['email', 'sms', 'whatsapp', 'phone'] as const).map(channel => <label key={channel} className="space-y-1 text-sm font-medium text-foreground">
        <span className="block">{({ email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp', phone: 'Phone calls' })[channel]}</span>
        <select value={current[channel]} onChange={event => change(channel, event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="unknown">Not recorded</option><option value="allowed">Allowed</option><option value="blocked">Blocked / opted out</option>
        </select>
      </label>)}
      <label className="space-y-1 text-sm font-medium text-foreground"><span className="block">Marketing consent</span>
        <select value={current.marketingConsent} onChange={event => change('marketingConsent', event.target.value)} className="h-10 w-full rounded-lg border border-input bg-background px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="unknown">Not recorded</option><option value="granted">Consent granted</option><option value="denied">Consent declined / withdrawn</option>
        </select>
      </label>
      <Input label="Consent source / reference" value={current.source || ''} maxLength={250} required={current.marketingConsent === 'granted'} onChange={event => change('source', event.target.value)} placeholder="Form reference or documented request" />
    </div>
    <p className="text-xs text-muted-foreground">Only record consent that you can substantiate. A new email address needs its own consent. Conflicting duplicate records prevent promotional delivery.</p>
  </fieldset>;
}
