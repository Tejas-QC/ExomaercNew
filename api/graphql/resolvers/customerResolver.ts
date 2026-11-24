import storageService from "../../services/storageService.js";
import { checkPermission } from "../../middleware/permissionMiddleware.js";
import { customerService, type AddressInput, type CustomerInput } from "../../services/customerService.js";

const customerResolver = {
    CustomerAccount: {
        profileImage: (customer: { profileImage?: string | null }) => storageService.getFileUrl(customer.profileImage),
        addresses: (customer: { addresses?: unknown[] }) => customer.addresses ?? [],
    },
    Query: {
        getCustomers: checkPermission("list-customers")(
            (_: unknown, { search, first, after }: { search: string; first: number; after?: number }) =>
                customerService.list(search, first, after),
        ),
        getCustomerForEdit: checkPermission("edit-customers")(
            (_: unknown, { id }: { id: number }) => customerService.get(id),
        ),
    },
    Mutation: {
        createCustomer: checkPermission("add-customers")(
            (_: unknown, { input }: { input: CustomerInput & { password: string } }) => customerService.create(input),
        ),
        updateCustomer: checkPermission("edit-customers")(
            (_: unknown, { id, input }: { id: number; input: CustomerInput }) => customerService.update(id, input),
        ),
        setCustomerActive: checkPermission("edit-customers")(
            (_: unknown, { id, isActive }: { id: number; isActive: boolean }) => customerService.setActive(id, isActive),
        ),
        deleteCustomer: checkPermission("delete-customers")(
            (_: unknown, { id }: { id: number }) => customerService.remove(id),
        ),
        addCustomerAddress: checkPermission("edit-customers")(
            (_: unknown, args: { customerId: number; input: AddressInput }) =>
                customerService.addAddress(args.customerId, args.input),
        ),
        updateCustomerAddress: checkPermission("edit-customers")(
            (_: unknown, args: { customerId: number; id: number; input: AddressInput }) =>
                customerService.updateAddress(args.customerId, args.id, args.input),
        ),
        makeDefaultCustomerAddress: checkPermission("edit-customers")(
            (_: unknown, args: { customerId: number; id: number }) => customerService.makeDefault(args.customerId, args.id),
        ),
        deleteCustomerAddress: checkPermission("edit-customers")(
            (_: unknown, args: { customerId: number; id: number }) => customerService.removeAddress(args.customerId, args.id),
        ),
    },
};

export default customerResolver;
