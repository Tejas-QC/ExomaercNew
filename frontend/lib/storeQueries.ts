export const productQuery = `query StoreProduct($slug: String!, $currency: String) {
  publicProduct(slug: $slug, currency: $currency) {
    name slug shortDescription description seoTitle metaDescription currency
    images { url altText }
    variants { id sku price availableQuantity stockPolicy options { attribute value } images { url altText } }
  }
}`;

export const catalogueQuery = `query StoreCatalogue($search: String, $category: String, $brand: String, $sort: StoreSort, $page: Int, $currency: String) {
  storefrontCatalogue(search: $search, category: $category, brand: $brand, sort: $sort, page: $page, currency: $currency) {
    total currency pageSize products { id name slug brandName simpleVariantId simpleQuantityLimit minPrice maxPrice stockStatus image { url altText } }
  }
}`;
