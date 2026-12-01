'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useCreateUser } from '@/hooks/useUsers';
import { useRoles } from '@/hooks/useRoles';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const createUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().optional(),
  email: z.string().email('Invalid email address'),
  roleId: z.string().min(1, 'Role is required'),
  phone: z.string().optional(),
  reportingToUserId: z.string().optional(),
});

type CreateUserFormData = z.infer<typeof createUserSchema>;

export default function NewUserPage() {
  const router = useRouter();
  const { mutate: createUser, isPending, error: mutationError } = useCreateUser();
  const { data: rolesData } = useRoles({ limit: 100 });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
  });

  const onSubmit = (data: CreateUserFormData) => {
    createUser(data, {
      onSuccess: () => {
        router.push('/users');
      },
    });
  };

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
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Add User</h2>
            <p className="text-muted-foreground">Create a CRM profile for an existing company member. New people should register and join through a company invitation first.</p>
          </div>
        </div>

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

          <Input
            label="Email"
            type="email"
            placeholder="john@company.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Role</label>
            <select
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

          <div className="flex justify-end gap-3 pt-4">
            <Link href="/users">
              <Button variant="outline" type="button">Cancel</Button>
            </Link>
            <Button type="submit" isLoading={isPending}>
              Create User
            </Button>
          </div>
        </fieldset>
        </form>
      </div>
    </DashboardLayout>
  );
}
