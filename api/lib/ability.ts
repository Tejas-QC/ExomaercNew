import { AbilityBuilder, createMongoAbility, } from "@casl/ability";

/**
 * Defines an ability for a user based on their permissions.
 *
 * @param {User} user - The user object for whom the ability is being defined.
 * @returns {Ability} - The defined ability for the user.
 */
export const defineAbility = (permissions: string[], isSuperAdmin: boolean) => {

    const { can, build } = new AbilityBuilder(createMongoAbility);

    if (isSuperAdmin) {
        can("manage", "all");
        return build();
    }

    permissions.forEach(permission => {
        can(permission, "all");
    });

    return build();
};