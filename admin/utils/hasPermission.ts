export const PERMISSIONS = {
    NO_PERMISSION: "NO_PERMISSION",

    ROLE: {
        VIEW: "list-roles",
        ADD: "add-roles",
        EDIT: "edit-roles",
        DELETE: "delete-roles",
    },

    ADMIN: {
        VIEW: "list-admins",
        ADD: "add-admins",
        EDIT: "edit-admins",
        DELETE: "delete-admins",
        LOGIN_AS: "login-as-another-admin",
    },

    CUSTOMER: {
        VIEW: "list-customers",
        ADD: "add-customers",
        EDIT: "edit-customers",
        DELETE: "delete-customers",
    },

    MEDIA: { VIEW: "list-media", ADD: "add-media", EDIT: "edit-media", DELETE: "delete-media" },
    CATEGORY: { VIEW: "list-categories", ADD: "add-categories", EDIT: "edit-categories", DELETE: "delete-categories" },
    BRAND: { VIEW: "list-brands", ADD: "add-brands", EDIT: "edit-brands", DELETE: "delete-brands" },
    PRODUCT: { VIEW: "list-products", ADD: "add-products", EDIT: "edit-products", DELETE: "delete-products", IMPORT: "import-products", EXPORT: "export-products" },
    INVENTORY: { VIEW: "list-inventory", ADJUST: "adjust-inventory", TRANSFER: "transfer-inventory",
        HISTORY: "list-stock-history", LOCATIONS: "manage-stock-locations" },
    ATTRIBUTE: { VIEW: "list-attributes", ADD: "add-attributes", EDIT: "edit-attributes", DELETE: "delete-attributes" },

    GENERAL_SETTINGS: {
        VIEW: "list-general-settings",
        EDIT: "edit-general-settings",
    },

    AGE_GROUP: {
        VIEW: "list-age-groups",
        ADD: "add-age-groups",
        EDIT: "edit-age-groups",
        DELETE: "delete-age-groups",
    },

    GENDER: {
        VIEW: "list-genders",
        ADD: "add-genders",
        EDIT: "edit-genders",
        DELETE: "delete-genders",
    },

    LANGUAGE: {
        VIEW: "list-languages",
        ADD: "add-languages",
        EDIT: "edit-languages",
    },

    LANGUAGE_TRANSLATION: {
        EDIT: "edit-translation"
    },

    MESSAGE_TRANSLATIONS: {
        VIEW: "list-messages",
        EDIT: "edit-messages",
    },

    VISITOR: {
        VIEW: "list-visitors",
        ADD: "add-visitors",
        EDIT: "edit-visitors",
        DELETE: "delete-visitors",
    },

    PARTNER_TYPES: {
        VIEW: "list-partner-types",
        ADD: "add-partner-types",
        EDIT: "edit-partner-types",
        DELETE: "delete-partner-types",
    },

    PARTNER: {
        VIEW: "list-partners",
        ADD: "add-partners",
        EDIT: "edit-partners",
        DELETE: "delete-partners",
    },

    PARTNER_URL: {
        VIEW: "list-partner-urls",
        ADD: "add-partner-urls",
        EDIT: "edit-partner-urls",
        DELETE: "delete-partner-urls",
    },

    PARTNER_LICENSE: {
        VIEW: "list-partner-licenses",
        ADD: "add-partner-licenses",
        EDIT: "edit-partner-licenses",
    },

    PACKAGE: {
        VIEW: "list-packages",
        ADD: "add-packages",
        EDIT: "edit-packages",
        DELETE: "delete-packages",
    },

    DOMAIN: {
        VIEW: "list-domains",
        ADD: "add-domains",
        EDIT: "edit-domains",
        DELETE: "delete-domains",
    },

    QUESTION: {
        VIEW: "list-questions",
        ADD: "add-questions",
        EDIT: "edit-questions",
        DELETE: "delete-questions",
        MAP: "map-questions",
    },

    ASSESSMENT_TAGS: {
        VIEW: "list-assessment-tags",
        ADD: "add-assessment-tags",
        EDIT: "edit-assessment-tags",
        DELETE: "delete-assessment-tags",
    },

    ASSESSMENT: {
        VIEW: "list-assessments",
        ADD: "add-assessments",
        EDIT: "edit-assessments",
        DELETE: "delete-assessments",
    },

    ASSESSMENT_PURCHASE: {
        VIEW: "list-assessment-purchases",
        DETAIL_VIEW: "view-assessment-purchase-details",
    },

    COUPON: {
        VIEW: "list-coupons",
        ADD: "add-coupons",
        EDIT: "edit-coupons",
        DELETE: "delete-coupons",
    },

    SHIPPING: { VIEW: "list-shipping", EDIT: "edit-shipping" },
    PRICING_PREVIEW: "preview-pricing",
    TAX: {
        VIEW: "list-taxes",
        ADD: "add-taxes",
        EDIT: "edit-taxes",
        DELETE: "delete-taxes",
    }
} as const;

export type Permission =
    | typeof PERMISSIONS.NO_PERMISSION
    | (typeof PERMISSIONS.ROLE)[keyof typeof PERMISSIONS.ROLE]
    | (typeof PERMISSIONS.ADMIN)[keyof typeof PERMISSIONS.ADMIN]
    | (typeof PERMISSIONS.CUSTOMER)[keyof typeof PERMISSIONS.CUSTOMER]
    | (typeof PERMISSIONS.MEDIA)[keyof typeof PERMISSIONS.MEDIA]
    | (typeof PERMISSIONS.CATEGORY)[keyof typeof PERMISSIONS.CATEGORY]
    | (typeof PERMISSIONS.BRAND)[keyof typeof PERMISSIONS.BRAND]
    | (typeof PERMISSIONS.PRODUCT)[keyof typeof PERMISSIONS.PRODUCT]
    | (typeof PERMISSIONS.INVENTORY)[keyof typeof PERMISSIONS.INVENTORY]
    | (typeof PERMISSIONS.ATTRIBUTE)[keyof typeof PERMISSIONS.ATTRIBUTE]
    | (typeof PERMISSIONS.GENERAL_SETTINGS)[keyof typeof PERMISSIONS.GENERAL_SETTINGS]
    | (typeof PERMISSIONS.AGE_GROUP)[keyof typeof PERMISSIONS.AGE_GROUP]
    | (typeof PERMISSIONS.GENDER)[keyof typeof PERMISSIONS.GENDER]
    | (typeof PERMISSIONS.LANGUAGE)[keyof typeof PERMISSIONS.LANGUAGE]
    | (typeof PERMISSIONS.LANGUAGE_TRANSLATION)[keyof typeof PERMISSIONS.LANGUAGE_TRANSLATION]
    | (typeof PERMISSIONS.MESSAGE_TRANSLATIONS)[keyof typeof PERMISSIONS.MESSAGE_TRANSLATIONS]
    | (typeof PERMISSIONS.VISITOR)[keyof typeof PERMISSIONS.VISITOR]
    | (typeof PERMISSIONS.PARTNER_TYPES)[keyof typeof PERMISSIONS.PARTNER_TYPES]
    | (typeof PERMISSIONS.PARTNER)[keyof typeof PERMISSIONS.PARTNER]
    | (typeof PERMISSIONS.PARTNER_LICENSE)[keyof typeof PERMISSIONS.PARTNER_LICENSE]
    | (typeof PERMISSIONS.PARTNER_URL)[keyof typeof PERMISSIONS.PARTNER_URL]
    | (typeof PERMISSIONS.PACKAGE)[keyof typeof PERMISSIONS.PACKAGE]
    | (typeof PERMISSIONS.DOMAIN)[keyof typeof PERMISSIONS.DOMAIN]
    | (typeof PERMISSIONS.QUESTION)[keyof typeof PERMISSIONS.QUESTION]
    | (typeof PERMISSIONS.ASSESSMENT_TAGS)[keyof typeof PERMISSIONS.ASSESSMENT_TAGS]
    | (typeof PERMISSIONS.ASSESSMENT)[keyof typeof PERMISSIONS.ASSESSMENT]
    | (typeof PERMISSIONS.ASSESSMENT_PURCHASE)[keyof typeof PERMISSIONS.ASSESSMENT_PURCHASE]
    | (typeof PERMISSIONS.COUPON)[keyof typeof PERMISSIONS.COUPON]
    | (typeof PERMISSIONS.SHIPPING)[keyof typeof PERMISSIONS.SHIPPING]
    | typeof PERMISSIONS.PRICING_PREVIEW
    | (typeof PERMISSIONS.TAX)[keyof typeof PERMISSIONS.TAX];

export interface User {
    isSuperAdmin: boolean;
    permissions: string[];
}

export const hasPermission = (user: User | null | undefined, requiredPermission: Permission): boolean => {
    if (requiredPermission === PERMISSIONS.NO_PERMISSION) return true;
    if (!user) return false;

    if (user.isSuperAdmin) return true;

    return user.permissions.includes(requiredPermission);
};
