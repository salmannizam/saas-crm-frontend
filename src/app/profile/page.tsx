'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuthStore } from '@/stores/authStore';
import { useUpdateUser } from '@/hooks/useUsers';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Mail, Shield } from 'lucide-react';

const profileSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  phone: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user } = useAuthStore();
  const updateUser = useUpdateUser();
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      phone: user?.phone || '',
    },
  });

const onSubmit = (data: ProfileFormData) => {
    if (!user?.id) return;  // CHANGE FROM user?.userId TO user?.id
    updateUser.mutate(
      { id: user.id, data },  // CHANGE FROM user.userId TO user.id
      {
        onSuccess: () => setIsEditing(false),
      }
    );
  };

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-muted-foreground">Not authenticated</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Profile Header */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-brand text-2xl font-bold">
            {user.firstName?.charAt(0).toUpperCase() || 'U'}
            {user.lastName?.charAt(0).toUpperCase() || ''}
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              {user.firstName} {user.lastName}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary">{user.roleName}</Badge>
              {user.isSuperAdmin && <Badge variant="default">Super Admin</Badge>}
            </div>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-4 w-4 text-brand" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm font-medium text-foreground">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-4 w-4 text-brand" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Permissions</p>
              <p className="text-sm font-medium text-foreground">{user.permissions?.length || 0} granted</p>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-lg font-semibold text-foreground">Profile Information</h3>
            <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)}>
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </Button>
          </div>

          {isEditing ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Last Name"
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>
              <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                Sign-in email is managed on your shared <a href="/account" className="text-brand underline">account</a>.
              </div>
              <Input
                label="Phone"
                error={errors.phone?.message}
                {...register('phone')}
              />
              <div className="flex justify-end gap-3 pt-4">
                <Button type="submit" isLoading={updateUser.isPending}>
                  Save Changes
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">First Name</p>
                  <p className="text-sm font-medium text-foreground">{user.firstName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Last Name</p>
                  <p className="text-sm font-medium text-foreground">{user.lastName || '—'}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium text-foreground">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="text-sm font-medium text-foreground">{user.phone || '—'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Permissions */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-foreground mb-4">Permissions</h3>
          <div className="flex flex-wrap gap-2">
            {user.permissions?.map((permission) => (
              <Badge key={permission} variant="outline">
                {permission}
              </Badge>
            )) || <p className="text-sm text-muted-foreground">No permissions</p>}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
