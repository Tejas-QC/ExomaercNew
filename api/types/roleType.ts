export interface GetRoleArgs {
    id?: number;
    first?: number;
    after?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
}

export interface CreateRoleArgs {
    name: string;
    description?: string;
    permissionIDs: number[];
}

export interface UpdateRoleArgs {
    id: number;
    name: string;
    description?: string;
    permissionIDs: number[];
}

export interface DeleteRoleArgs {
    id: number;
}