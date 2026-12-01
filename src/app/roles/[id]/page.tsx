'use client';

import { useRouter, useParams } from 'next/navigation';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useRole, useUpdateRole } from '@/hooks/useRoles';
import { useRoles, useRolePermissions } from '@/hooks/useRoles';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import { getActionFromPermission, getModuleFromPermission } from '@/lib/permissions';
import { ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';

const updateRoleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().min(1, 'Code is required').toUpperCase(),
  description: z.string().optional(),
  level: z.number().min(0, 'Level must be 0 or higher'),
  reportsToRoleId: z.string().optional(),
  permissions: z.array(z.string()).min(1, 'At least one permission is required'),
  canViewHierarchy: z.boolean(),
  officeScope: z.enum(['all', 'assigned']),
});

type UpdateRoleFormData = z.infer<typeof updateRoleSchema>;

export default function EditRolePage() {
    const router = useRouter();
    const params = useParams();
    const roleId = params.id as string;

    const { data: role, isLoading: roleLoading } = useRole(roleId);
    const { mutate: updateRole, isPending, error: saveError } = useUpdateRole();
    const { data: rolesData } = useRoles({ limit: 100 });
    const permissionCatalog = useRolePermissions();
    const availablePermissions = permissionCatalog.data || [];
    const permissionsReady = !!permissionCatalog.data && !permissionCatalog.isError;
    const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UpdateRoleFormData>({
    resolver: zodResolver(updateRoleSchema),
    defaultValues: {
      level: 1,
      permissions: [],
      canViewHierarchy: false,
      officeScope: 'assigned',
    },
  });

    const selectedPermissions = useWatch({ control, name: 'permissions' }) || [];

    useEffect(() => {
        if (role) {
            reset({
                name: role.name,
                code: role.code,
                description: role.description,
                level: role.level,
                reportsToRoleId: typeof role.reportsToRoleId === 'string' ? role.reportsToRoleId : role.reportsToRoleId?.id || '',
                permissions: role.permissions,
                canViewHierarchy: role.canViewHierarchy,
                officeScope: role.officeScope || 'assigned',
            });
        }
    }, [role, reset]);

    const toggleModule = (module: string) => {
        setExpandedModules((prev) => ({ ...prev, [module]: !prev[module] }));
    };

    const togglePermission = (permission: string) => {
        const current = selectedPermissions;
        if (current.includes(permission)) {
            setValue('permissions', current.filter((p) => p !== permission));
        } else {
            setValue('permissions', [...current, permission]);
        }
    };

    const toggleAllModulePermissions = (module: string, modulePerms: string[]) => {
        const current = selectedPermissions;
        const allSelected = modulePerms.every((p) => current.includes(p));

        if (allSelected) {
            setValue(
                'permissions',
                current.filter((p) => !modulePerms.includes(p))
            );
        } else {
            const newPerms = [...new Set([...current, ...modulePerms])];
            setValue('permissions', newPerms);
        }
    };

    const permissionsByModule = availablePermissions.reduce((acc, perm) => {
        const moduleName = getModuleFromPermission(perm);
        if (!acc[moduleName]) acc[moduleName] = [];
        acc[moduleName].push(perm);
        return acc;
    }, {} as Record<string, string[]>);

    const onSubmit = (data: UpdateRoleFormData) => {
        if (!permissionsReady) return;
        updateRole(
            { id: roleId, data },
            {
                onSuccess: () => {
                    router.push('/roles');
                },
            }
        );
    };

    if (roleLoading) {
        return (
            <DashboardLayout>
                <div className="flex h-96 items-center justify-center">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
            </DashboardLayout>
        );
    }

    if (!role) {
        return (
            <DashboardLayout>
                <div className="flex h-96 items-center justify-center">
                    <p className="text-muted-foreground">Role not found</p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="mx-auto max-w-3xl space-y-6">
                <div className="flex items-center gap-4">
                    <Link href="/roles">
                        <Button variant="ghost" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">Edit Role</h2>
                        <p className="text-muted-foreground">
                            {role.name} — {role.code}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-lg border border-border bg-card p-6 shadow-sm">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Name"
                            placeholder="Sales Manager"
                            error={errors.name?.message}
                            {...register('name')}
                        />
                        <Input
                            label="Code"
                            placeholder="SALES_MANAGER"
                            error={errors.code?.message}
                            {...register('code')}
                        />
                    </div>

                    <Input
                        label="Description"
                        placeholder="Role description..."
                        error={errors.description?.message}
                        {...register('description')}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Level"
                            type="number"
                            min={0}
                            placeholder="1"
                            error={errors.level?.message}
                            {...register('level', { valueAsNumber: true })}
                        />
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-foreground">Reports To</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                {...register('reportsToRoleId')}
                            >
                                <option value="">None (Top level)</option>
                                {rolesData?.items
                                    .filter((r) => r.id !== roleId)
                                    .map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name} (Level {r.level})
                                        </option>
                                    ))}
                            </select>
                        </div>
                    </div>

                    <Controller
                      name="canViewHierarchy"
                        control={control}
                        render={({ field }) => (
                            <Checkbox
                                label="Can view hierarchy (see subordinates' data)"
                                checked={field.value}
                                onChange={(e) => field.onChange(e.target.checked)}
                            />
                        )}
                    />

                    <Controller name="officeScope" control={control} render={({ field }) => (
                      <label className="block text-sm font-medium text-foreground">Office data scope
                        <select className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2" value={field.value} onChange={field.onChange}>
                          <option value="assigned">Only offices assigned to the member</option>
                          <option value="all">All company offices</option>
                        </select>
                      </label>
                    )} />

                    {saveError && <p role="alert" className="text-sm text-danger">{saveError.message || 'Could not save the role. Please try again.'}</p>}
                    {!permissionCatalog.data && !permissionCatalog.isError && <p role="status" className="text-sm text-muted-foreground">Loading available permissions…</p>}
                    {permissionCatalog.isError && <div role="alert" className="space-y-2 text-sm text-danger"><p>Could not load permissions. Reload them before saving this role.</p><Button type="button" variant="outline" onClick={() => permissionCatalog.refetch()}>Try again</Button></div>}
                    <p className="text-sm text-muted-foreground">Record access is limited to the member’s own records by default. Enable hierarchy for team records, or “Access all company records” for company-wide access. Office scope and each module’s action permissions still apply.</p>
                    {/* Permissions */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-foreground">
                            Permissions
                        </label>
                        {errors.permissions && (
                            <p className="mb-2 text-sm text-danger">{errors.permissions.message}</p>
                        )}

                        <div className="space-y-2 rounded-md border border-border">
                            {Object.entries(permissionsByModule).map(([module, perms]) => {
                                const isExpanded = expandedModules[module];
                                const allSelected = perms.every((p) => selectedPermissions.includes(p));
                                const someSelected = perms.some((p) => selectedPermissions.includes(p)) && !allSelected;

                                return (
                                    <div key={module} className="border-b border-border last:border-b-0">
                                        <div className="flex w-full items-center justify-between px-4 py-2 hover:bg-accent">
                                            <div className="flex items-center gap-3">
                                                <Checkbox
                                                    aria-label={`Select all ${module} permissions`}
                                                    checked={allSelected}
                                                    ref={(el) => {
                                                        if (el) el.indeterminate = someSelected;
                                                    }}
                                                    onChange={() => toggleAllModulePermissions(module, perms)}
                                                />
                                                <span className="text-sm font-medium uppercase text-foreground">
                                                    {module}
                                                </span>
                                            </div>
                                            <button type="button" onClick={() => toggleModule(module)} aria-expanded={!!isExpanded} aria-label={`Toggle ${module} permissions`} className="rounded p-2 hover:bg-muted">
                                            {isExpanded ? (
                                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                            ) : (
                                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                            )}
                                            </button>
                                        </div>

                                        {isExpanded && (
                                            <div className="px-4 pb-3 pl-10">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:grid-cols-4">
                                                    {perms.map((perm) => (
                                                        <Checkbox
                                                            key={perm}
                                                            label={getActionFromPermission(perm)}
                                                            checked={selectedPermissions.includes(perm)}
                                                            onChange={() => togglePermission(perm)}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Link href="/roles">
                            <Button variant="outline" type="button">Cancel</Button>
                        </Link>
                        <Button type="submit" isLoading={isPending} disabled={!permissionsReady}>
                            Save Changes
                        </Button>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
