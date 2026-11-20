"use client";

import { FormEvent, useEffect, useMemo } from "react";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import InputField from "@/components/CommonComps/InputField";
import FormActions from "@/components/CommonComps/FormActions";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { CREATE_ROLE, UPDATE_ROLE } from "@/graphql/roles/rolesMutations";
import { GET_ROLE, GET_PERMISSIONS } from "@/graphql/roles/rolesQueries";
import { useCancelableMutation } from "@/hooks/useCancelableMutation";
import { useCancelableQuery } from "@/hooks/useCancelableQuery";
import { useFormHandler } from "@/hooks/useFormHandler";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { PERMISSIONS } from "@/utils/hasPermission";
import { getGraphQLError } from "@/utils/graphqlError";
import { toastStyles } from "@/utils/toastStyles";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import TextareaField from "@/components/CommonComps/TextareaField";

interface Permission {
    id: number;
    module?: string;
    name: string;
}

interface Role {
    id: number;
    name: string;
    slug: string;
    description?: string;
    permissions: Permission[];
}

interface GetRoleResponse {
    getRoles: {
        data: Role[];
    };
}

interface GetPermissionsResponse {
    getPermissions: Permission[];
}

type FormErrors = Partial<{
    name: string;
    permissionIDs: string;
}>;

export default function RoleAddEditPage({ roleId }: { roleId: string; }) {
    const router = useRouter();

    const isAddMode = roleId === "add";

    usePermissionGuard(isAddMode ? PERMISSIONS.ROLE.ADD : PERMISSIONS.ROLE.EDIT);

    const initialState = {
        name: "",
        description: "",
        permissionIDs: [] as number[],
    };

    const {
        form,
        setForm,
        handleChange,
        errors,
        setErrors,
    } = useFormHandler(initialState);

    const { data: permissionData, loading: permissionLoading } = useCancelableQuery<GetPermissionsResponse>(GET_PERMISSIONS, {
        fetchPolicy: "cache-and-network",
    });

    const { data, loading, error, } = useCancelableQuery<GetRoleResponse>(GET_ROLE, {
        variables: {
            id: Number(roleId),
        },
        skip: isAddMode,
        fetchPolicy: "cache-and-network",
    });

    const [createRole, { loading: creating }] = useCancelableMutation(CREATE_ROLE);

    const [updateRole, { loading: updating }] = useCancelableMutation(UPDATE_ROLE);

    useEffect(() => {
        if (!data || isAddMode) return;
        if (!data?.getRoles?.data?.length) return;

        const role = data.getRoles.data[0];

        setForm({
            name: role.name ?? "",
            description: role.description ?? "",
            permissionIDs: role.permissions?.map(permission => Number(permission.id)) ?? [],
        });
    }, [data, isAddMode, setForm]);

    const groupedPermissions = useMemo(() => {
        if (!permissionData?.getPermissions) return {};

        return permissionData.getPermissions.reduce<Record<string, Permission[]>>(
            (acc, permission) => {
                if (!permission?.module || permission.id == null || !permission.name) {
                    return acc;
                }

                const groupName = permission.module === "Assessment Purchase Details" ? "Assessment Purchases" : permission.module;

                if (!acc[groupName]) {
                    acc[groupName] = [];
                }

                acc[groupName].push({
                    id: permission.id,
                    module: groupName,
                    name: permission.name,
                });

                return acc;
            }, {}
        );
    }, [permissionData]);

    const allPermissionIds = permissionData?.getPermissions?.map((permission) => Number(permission.id)) ?? [];

    const validate = () => {
        const newErrors: FormErrors = {};

        if (!form.name.trim()) { newErrors.name = "Role name is required"; }
        if (form.permissionIDs.length === 0) { newErrors.permissionIDs = "Please select at least one permission"; }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSelectAll = () => {
        const isAllSelected = form.permissionIDs.length === allPermissionIds.length;

        setForm({
            ...form,
            permissionIDs: isAllSelected ? [] : allPermissionIds,
        });
    };

    const handleModuleToggle = (permissions: Permission[]) => {
        const ids = permissions.map((permission) => Number(permission.id));
        const isSelected = ids.every((id) => form.permissionIDs.includes(id));

        if (isSelected) {
            setForm({
                ...form,
                permissionIDs: form.permissionIDs.filter(
                    (id) => !ids.includes(id)
                ),
            });
        } else {
            setForm({ ...form, permissionIDs: [...new Set([...form.permissionIDs, ...ids])] });
        }
    };

    const handlePermissionToggle = (permissionId: number) => {
        if (form.permissionIDs.includes(permissionId)) {
            setForm({
                ...form,
                permissionIDs: form.permissionIDs.filter(
                    (id) => id !== permissionId
                ),
            });
        } else {
            setForm({
                ...form,
                permissionIDs: [...form.permissionIDs, permissionId],
            });
        }
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validate()) return;

        try {
            if (isAddMode) {
                await createRole({
                    variables: {
                        name: form.name,
                        description: form.description,
                        permissionIDs: form.permissionIDs,
                    },
                });

                toast.success("Role created successfully", toastStyles.success);
            } else {
                await updateRole({
                    variables: {
                        id: Number(roleId),
                        name: form.name,
                        description: form.description,
                        permissionIDs: form.permissionIDs,
                    },
                });

                toast.success("Role updated successfully", toastStyles.success);
            }

            router.push("/roles");
        } catch (error) {
            toast.error(getGraphQLError(error), toastStyles.error);
        }
    };

    return (
        <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl sm:text-2xl font-bold">
                        {isAddMode ? "Add Role" : "Edit Role"}
                    </h2>

                    <p className="text-brand-text-subtle text-sm sm:text-base">
                        {isAddMode ? "Create a new role." : "Update role details."}
                    </p>
                </div>

                <Breadcrumb
                    items={[
                        {
                            label: "Roles",
                            href: "/roles",
                        },
                        {
                            label: isAddMode ? "Add Role" : "Edit Role",
                        },
                    ]}
                />
            </div>

            {loading || permissionLoading ? (
                <AddEditPageSkeleton />
            ) : error ? (
                <div className="w-full bg-red-200 text-red-700 rounded-md border shadow-sm p-4">
                    <p>{getGraphQLError(error)}</p>
                </div>
            ) : (
                <div className="bg-white rounded-md border shadow-sm p-5">
                    <form onSubmit={handleSubmit}>
                        <div className="grid grid-cols-1 gap-5">
                            <InputField
                                label="Role Name"
                                value={form.name}
                                onChange={handleChange("name")}
                                error={errors.name ?? ""}
                                placeholder="Enter role name"
                                required
                            />

                            <TextareaField
                                label="Description"
                                value={form.description}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        description: e.target.value,
                                    })
                                }
                                placeholder="Enter description"
                                rows={2}
                            />

                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-base font-semibold">
                                        Permissions
                                    </h3>
                                    <label className="text-sm flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={
                                                allPermissionIds.length > 0 &&
                                                form.permissionIDs.length ===
                                                allPermissionIds.length
                                            }
                                            onChange={handleSelectAll}
                                            className="h-4 w-4 accent-brand-blue cursor-pointer"
                                        />
                                        <span>Select All</span>
                                    </label>

                                </div>

                                {errors.permissionIDs && (
                                    <p className="text-sm text-red-500 mb-4">
                                        {errors.permissionIDs}
                                    </p>
                                )}

                                <div className="space-y-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    {Object.entries(groupedPermissions).map(([module, permissions]) => {
                                        const moduleSelected = permissions.every((permission) =>
                                            form.permissionIDs.includes(Number(permission.id))
                                        );

                                        return (
                                            <div
                                                key={module}
                                                className="rounded-md border border-gray-200 bg-white shadow-sm hover:shadow-md transition h-full"
                                            >
                                                <div className="flex items-center justify-between border-b px-5 py-3 bg-gray-50 rounded-t-md">
                                                    <label className="flex items-center gap-3 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={moduleSelected}
                                                            onChange={() => handleModuleToggle(permissions)}
                                                            className="h-4 w-4 accent-brand-blue cursor-pointer"
                                                        />

                                                        <span className="font-semibold text-gray-800 capitalize">
                                                            {module}
                                                        </span>
                                                    </label>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3 px-5 py-3">
                                                    {permissions.map((permission) => (
                                                        <label
                                                            key={permission?.id}
                                                            className="flex items-center gap-2 cursor-pointer w-fit"
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={form.permissionIDs.includes(Number(permission?.id))}
                                                                onChange={() =>
                                                                    handlePermissionToggle(Number(permission?.id))
                                                                }
                                                                className="h-4 w-4 accent-brand-blue cursor-pointer"
                                                            />

                                                            <span className="text-sm text-gray-700">
                                                                {permission?.name}
                                                            </span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <FormActions
                            isLoading={creating || updating}
                            isEdit={!isAddMode}
                            name="Role"
                            cancelHref="/roles"
                        />
                    </form>
                </div>
            )}
        </section>
    );
}