import { checkPermission } from "../../middleware/permissionMiddleware.js";
import { catalogService, type BrandInput, type CategoryInput } from "../../services/catalogService.js";
import { mediaService, type MediaInput } from "../../services/mediaService.js";
import storageService, { type MediaImageUpload } from "../../services/storageService.js";

type ListArgs = { search: string; first: number; after?: number | null };

function url(asset: { storageKey: string }) {
    return storageService.getFileUrl(asset.storageKey);
}

const catalogResolver = {
    CatalogImage: { url },
    MediaAsset: {
        url,
        productImages: (asset: { productImages: { product: { id: number; name: string } }[] }) =>
            asset.productImages.map(({ product }) => product),
        variantImages: (asset: { variantImages: { variant: { id: number; sku: string } }[] }) =>
            asset.variantImages.map(({ variant }) => ({ id: variant.id, name: variant.sku })),
        tags: (asset: { tags: Array<{ mediaTag: { name: string; slug: string } }> }) =>
            asset.tags.map(({ mediaTag }) => mediaTag),
    },
    Query: {
        mediaAssets: checkPermission("list-media")(
            (_: unknown, { search, tag = null, first, after = null }: ListArgs & { tag?: string | null }) =>
                mediaService.list(search, tag, first, after),
        ),
        mediaAsset: checkPermission("edit-media")(
            (_: unknown, { id }: { id: number }) => mediaService.get(id),
        ),
        catalogCategories: checkPermission("list-categories", "add-categories", "edit-categories")(
            () => catalogService.listCategories(),
        ),
        catalogBrands: checkPermission("list-brands")(
            (_: unknown, { search, first, after = null }: ListArgs) =>
                catalogService.listBrands(search, first, after),
        ),
        catalogBrand: checkPermission("edit-brands")(
            (_: unknown, { id }: { id: number }) => catalogService.getBrand(id),
        ),
        publicCategories: () => catalogService.listCategories(true),
        publicBrands: (_: unknown, { first, after = null }: Omit<ListArgs, "search">) =>
            catalogService.listBrands("", first, after, true),
    },
    Mutation: {
        uploadMediaAsset: checkPermission("add-media")(
            (_: unknown, { file, input }: { file: MediaImageUpload; input: MediaInput }, context: { admin: { id: number } }) =>
                mediaService.upload(file, input, context.admin.id),
        ),
        updateMediaAsset: checkPermission("edit-media")(
            (_: unknown, { id, input }: { id: number; input: MediaInput }) => mediaService.update(id, input),
        ),
        deleteMediaAsset: checkPermission("delete-media")(
            (_: unknown, { id }: { id: number }) => mediaService.remove(id),
        ),
        createCategory: checkPermission("add-categories")(
            (_: unknown, { input }: { input: CategoryInput }) => catalogService.saveCategory(null, input),
        ),
        updateCategory: checkPermission("edit-categories")(
            (_: unknown, { id, input }: { id: number; input: CategoryInput }) => catalogService.saveCategory(id, input),
        ),
        deleteCategory: checkPermission("delete-categories")(
            (_: unknown, { id }: { id: number }) => catalogService.removeCategory(id),
        ),
        createBrand: checkPermission("add-brands")(
            (_: unknown, { input }: { input: BrandInput }) => catalogService.saveBrand(null, input),
        ),
        updateBrand: checkPermission("edit-brands")(
            (_: unknown, { id, input }: { id: number; input: BrandInput }) => catalogService.saveBrand(id, input),
        ),
        deleteBrand: checkPermission("delete-brands")(
            (_: unknown, { id }: { id: number }) => catalogService.removeBrand(id),
        ),
    },
};

export default catalogResolver;
