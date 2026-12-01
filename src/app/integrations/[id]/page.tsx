'use client';

import { useRouter, useParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useIntegration, useUpdateIntegration } from '@/hooks/useIntegrations';
import { useUsers } from '@/hooks/useUsers';
import { useRoles } from '@/hooks/useRoles';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';

const updateIntegrationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  provider: z.string().min(1, 'Provider is required'),
  isActive: z.boolean(),
  assignmentMode: z.enum(['FIXED_USER', 'ROUND_ROBIN', 'ROLE_BASED']),
  assignedUserId: z.string().optional(),
  assignedRoleId: z.string().optional(),
  credentials: z.record(z.string(), z.string()).optional(),
});

type UpdateIntegrationFormData = z.infer<typeof updateIntegrationSchema>;

export default function EditIntegrationPage() {
  const router = useRouter();
  const params = useParams();
  const integrationId = params.id as string;

  const { data: integration, isLoading: integrationLoading } = useIntegration(integrationId);
  const { mutate: updateIntegration, isPending, error: mutationError } = useUpdateIntegration();
  const { data: usersData } = useUsers({ limit: 100, isActive: 'true' });
  const { data: rolesData } = useRoles({ limit: 100 });

  const {
    register,
    handleSubmit,
    reset,
    control,

    formState: { errors },
  } = useForm<UpdateIntegrationFormData>({
    resolver: zodResolver(updateIntegrationSchema),
  });

  const [credentialDraft, setCredentialFields] = useState<{ key: string; value: string }[] | null>(null);
  const credentialFields = credentialDraft || Object.entries(integration?.credentials || {}).map(([key, value]) => ({ key, value }));

  const assignmentMode = useWatch({ control, name: 'assignmentMode' });

  useEffect(() => {
    if (integration) {
      reset({
        name: integration.name,
        provider: integration.provider,
        isActive: integration.isActive,
        assignmentMode: integration.assignmentMode || 'ROUND_ROBIN',
        assignedUserId: integration.assignedUserId || '',
        assignedRoleId: integration.assignedRoleId || '',
      });


    }
  }, [integration, reset]);

  const addCredentialField = () => {
    setCredentialFields([...credentialFields, { key: '', value: '' }]);
  };

  const removeCredentialField = (index: number) => {
    setCredentialFields(credentialFields.filter((_, i) => i !== index));
  };

  const updateCredentialField = (index: number, field: 'key' | 'value', value: string) => {
    const updated = [...credentialFields];
    updated[index][field] = value;
    setCredentialFields(updated);
  };

  const onSubmit = (data: UpdateIntegrationFormData) => {
    const credentials: Record<string, string> = {};
    credentialFields.forEach(({ key, value }) => {
      if (key.trim()) {
        credentials[key.trim()] = value;
      }
    });

    updateIntegration({
      id: integrationId,
      data: {
        ...data,
        credentials: Object.keys(credentials).length > 0 ? credentials : undefined,
      },
    }, {
      onSuccess: () => {
        router.push('/integrations');
      },
    });
  };

  if (integrationLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!integration) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Integration not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/integrations">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Integration</h2>
            <p className="text-muted-foreground">{integration.name}</p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">Custom webhooks require a webhookSecret; Google lead forms require google_key. Use a random value of at least 32 characters. Existing secrets are kept unless you enter a replacement.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="Facebook Lead Ads"
              error={errors.name?.message}
              {...register('name')}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Provider</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('provider')}
              >
                <option value="meta">Meta (Facebook)</option>
                <option value="google">Google Ads</option>
                <option value="linkedin">LinkedIn</option>
                <option value="custom">Custom Webhook</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              className="h-4 w-4 rounded border-border"
              {...register('isActive')}
            />
            <label htmlFor="isActive" className="text-sm text-foreground">
              Active
            </label>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Assignment Mode</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('assignmentMode')}
            >
              <option value="FIXED_USER">Fixed User</option>
              <option value="ROUND_ROBIN">Round Robin</option>
              <option value="ROLE_BASED">Role Based</option>
            </select>
          </div>

          {assignmentMode === 'FIXED_USER' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Assigned User</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('assignedUserId')}
              >
                <option value="">Select user</option>
                {usersData?.items.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.firstName} {user.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {assignmentMode === 'ROLE_BASED' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Assigned Role</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                {...register('assignedRoleId')}
              >
                <option value="">Select role</option>
                {rolesData?.items.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Credentials */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <label className="text-sm font-medium text-foreground">Credentials</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addCredentialField}
              >
                <Plus className="mr-1 h-3 w-3" />
                Add Field
              </Button>
            </div>
            <div className="space-y-2">
              {credentialFields.map((field, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder="Key"
                    value={field.key}
                    onChange={(e) => updateCredentialField(index, 'key', e.target.value)}
                  />
                  <Input
                    placeholder="Value"
                    type="password"
                    value={field.value}
                    onChange={(e) => updateCredentialField(index, 'value', e.target.value)}
                  />
                  {credentialFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCredentialField(index)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/integrations">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Save Changes
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}