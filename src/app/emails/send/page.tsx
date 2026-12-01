 'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useEmailTemplates, useSendEmail } from '@/hooks/useEmails';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Link from 'next/link';

const schema = z.object({ to: z.string().email('Enter a valid email address'), templateCode: z.string().min(1, 'Choose a template') });
type FormData = z.infer<typeof schema>;
export default function SendEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: templates, isLoading, error } = useEmailTemplates();
  const { mutate: sendEmail, isPending, error: mutationError } = useSendEmail();
  const [variables, setVariables] = useState<Record<string, string>>({});
  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { to: '', templateCode: '' } });
  const code = useWatch({ control, name: 'templateCode' });
  const template = templates?.find(item => item.code === code);
  const requested = templates?.find(item => item.id === searchParams.get('template'));
  useEffect(() => { if (requested) setValue('templateCode', requested.code); }, [requested, setValue]);
  return <DashboardLayout><div className="mx-auto max-w-2xl space-y-6">
    <div><h2 className="text-2xl font-bold text-foreground">Send email</h2><p className="text-muted-foreground">Choose an active template and fill its variables. Recipient preferences are checked before enqueue and delivery.</p></div>
    <form onSubmit={handleSubmit(data => { if (!isPending) sendEmail({ ...data, variables: Object.fromEntries((template?.variables || []).map(key => [key, variables[`${code}:${key}`] || ''])) }, { onSuccess: () => router.push('/emails?tab=logs') }); })} className="space-y-4 rounded-xl border border-border bg-card p-6">
      {(error || mutationError) && <p role="alert" className="text-sm text-danger">{(error || mutationError)?.message}</p>}
      <fieldset disabled={isPending || isLoading} className="space-y-4">
        <Input label="Recipient email" type="email" {...register('to')} error={errors.to?.message} />
        <label className="block space-y-2 text-sm font-medium text-foreground"><span>Template</span><select {...register('templateCode')} className="h-10 w-full rounded-lg border border-input bg-background px-3"><option value="">{isLoading ? 'Loading templates…' : 'Choose a template'}</option>{templates?.filter(item => item.isActive).map(item => <option key={item.id} value={item.code}>{item.name} ({item.type.toLowerCase()})</option>)}</select></label>
        {errors.templateCode && <p role="alert" className="text-sm text-danger">{errors.templateCode.message}</p>}
        {!isLoading && !error && !templates?.some(item => item.isActive) && <p className="text-sm text-muted-foreground">No active templates are available. Ask an authorized administrator to create one.</p>}
        {template && <><p className="text-sm text-muted-foreground">{template.type === 'PROMOTIONAL' ? 'Promotional email requires explicit consent and email permission.' : 'Transactional email still respects blocked email preferences.'}</p><div className="space-y-2 rounded-lg bg-muted p-4"><p className="text-sm font-medium">{template.subject}</p><pre className="whitespace-pre-wrap break-words font-sans text-sm text-muted-foreground">{template.body}</pre></div>{template.variables.map(key => <Input key={`${code}:${key}`} label={key} value={variables[`${code}:${key}`] || ''} maxLength={2000} onChange={event => setVariables(current => ({ ...current, [`${code}:${key}`]: event.target.value }))} />)}</>}
        <div className="flex justify-end gap-3"><Link href="/emails"><Button type="button" variant="outline">Cancel</Button></Link><Button type="submit" isLoading={isPending} disabled={!template?.isActive}>Queue email</Button></div>
      </fieldset>
    </form>
  </div></DashboardLayout>;
}
