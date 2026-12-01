'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateEmailTemplate } from '@/hooks/useEmails';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const templateSchema = z.object({
  code: z.string().min(1, 'Code is required').max(80).regex(/^[A-Za-z0-9_]+$/, 'Use letters, numbers and underscores'),
  type: z.enum(['TRANSACTIONAL', 'PROMOTIONAL']),
  name: z.string().min(1, 'Name is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
});

type TemplateFormData = z.infer<typeof templateSchema>;

export default function NewEmailTemplatePage() {
  const router = useRouter();
  const { mutate: createTemplate, isPending, error: mutationError } = useCreateEmailTemplate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TemplateFormData>({
    resolver: zodResolver(templateSchema),
    defaultValues: { type: 'TRANSACTIONAL' },
  });

  const onSubmit = (data: TemplateFormData) => {
    createTemplate(
      data,
      {
        onSuccess: () => router.push('/emails'),
      }
    );
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/emails">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">New Email Template</h2>
            <p className="text-muted-foreground">Create a reusable email template</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <Input label="Template code" placeholder="WELCOME_CLIENT" error={errors.code?.message} {...register('code')} />
          <label className="block space-y-2 text-sm font-medium text-foreground"><span>Message purpose</span>
            <select {...register('type')} className="h-10 w-full rounded-lg border border-input bg-background px-3">
              <option value="TRANSACTIONAL">Transactional: requested/service messages</option>
              <option value="PROMOTIONAL">Promotional: marketing with recorded consent</option>
            </select>
          </label>
          <p className="text-sm text-muted-foreground">Classify messages accurately. Marketing requires recorded consent and email permission; blocked recipients cannot receive CRM email.</p>
          <Input
            label="Template Name"
            placeholder="Welcome Email"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Subject"
            placeholder="Welcome to our platform!"
            error={errors.subject?.message}
            {...register('subject')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Body</label>
            <textarea
              rows={10}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-mono"
              placeholder="Hello {{name}},&#10;&#10;Welcome to {{company}}!"
              {...register('body')}
            />
            {errors.body && (
              <p className="mt-1 text-sm text-danger">{errors.body.message}</p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Use {'{{variable}}'} syntax for dynamic content. Variables will be auto-detected.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/emails">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create Template
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}