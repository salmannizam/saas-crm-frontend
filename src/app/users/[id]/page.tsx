'use client';

import { useAuthStore } from '@/stores/authStore';

import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useUser, useUpdateUser } from '@/hooks/useUsers';
import { useRoles } from '@/hooks/useRoles';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const updateUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  roleId: z.string().optional(),
  phone: z.string().optional(),
  isActive: z.boolean().optional(),
});

type UpdateUserFormData = z.infer<typeof updateUserSchema>;

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id as string;
  const canManageRoles = useAuthStore(state => state.user?.permissions.includes('role.update') || false);

  const { data: user, isLoading: userLoading } = useUser(userId);
  const { mutate: updateUser, isPending, error: mutationError } = useUpdateUser();
  const { data: rolesData } = useRoles({ limit: 100 });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        roleId: user.roleId,
        phone: user.phone,
        isActive: user.isActive,
      });
    }
  }, [user, reset]);

  const onSubmit = (data: UpdateUserFormData) => {
    const payload: Record<string, unknown> = {};
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'roleId' && !canManageRoles) return;
      if (value !== undefined && value !== '') {
        payload[key] = value;
      }
    });

    updateUser(
      { id: userId, data: payload as UpdateUserFormData },
      {
        onSuccess: () => {
          router.push('/users');
        },
      }
    );
  };

  if (userLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">User not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
          <div className="flex items-center gap-4">
          <Link href="/users">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit User</h2>
            <p className="text-muted-foreground">
              {user.firstName} {user.lastName} — {user.email}
            </p>
            {user.accountId && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">Shared account: {user.accountId}</p>}
          </div>
        </div>

        <section className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm sm:grid-cols-3">
          <p><span className="text-muted-foreground">Shared account:</span> {user.accountStatus || 'unknown'}</p>
          <p><span className="text-muted-foreground">Company membership:</span> {user.membershipStatus || 'none'}</p>
          <p><span className="text-muted-foreground">CRM profile:</span> {user.isActive ? 'active' : 'inactive'}</p>
        </section>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
          {mutationError && <p role="alert" className="text-sm text-danger">{mutationError.message}</p>}
          <fieldset disabled={isPending} className="contents">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First Name"
              placeholder="John"
              error={errors.firstName?.message}
              {...register('firstName')}
            />
            <Input
              label="Last Name"
              placeholder="Doe"
              error={errors.lastName?.message}
              {...register('lastName')}
            />
          </div>

          <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            Sign-in email and password belong to the shared account. Update sign-in security in <Link href="/account" className="text-brand underline">account settings</Link>.
          </p>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Role</label>
            <select
              disabled={!canManageRoles}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              {...register('roleId')}
            >
              <option value="">Select a role</option>
              {rolesData?.items.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            {errors.roleId && (
              <p className="mt-1 text-sm text-danger">{errors.roleId.message}</p>
            )}
          </div>

          <Input
            label="Phone"
            placeholder="+1 234 567 890"
            error={errors.phone?.message}
            {...register('phone')}
          />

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

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/users">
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
