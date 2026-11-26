import storefrontResolver from "./storefrontResolver.js";
import pricingResolver from "./pricingResolver.js";
import inventoryResolver from "./inventoryResolver.js";
import productResolver from "./productResolver.js";
import catalogResolver from "./catalogResolver.js";
import { customerAccountResolver } from "./customerAccountResolver.js";
import customerResolver from "./customerResolver.js";
import adminResolver from "./adminResolver.js";
import adminAuthResolver from "./adminAuthResolver.js";
import uploadResolver from "./uploadResolver.js";
import roleResolver from "./roleResolver.js";

const resolvers = {
  Upload: uploadResolver.Upload,
  CustomerAccount: customerResolver.CustomerAccount,
  MediaAsset: catalogResolver.MediaAsset,
  CatalogImage: catalogResolver.CatalogImage,
  ...productResolver.types,
  ...pricingResolver.types,

  Query: {
    ...roleResolver.Query,
    ...adminResolver.Query,
    ...customerResolver.Query,
    ...customerAccountResolver.Query,
    ...catalogResolver.Query,
    ...productResolver.Query,
    ...inventoryResolver.Query,
    ...pricingResolver.Query,
    ...storefrontResolver.Query,
  },

  Mutation: {
    ...roleResolver.Mutation,
    ...adminResolver.Mutation,
    ...customerResolver.Mutation,
    ...customerAccountResolver.Mutation,
    ...catalogResolver.Mutation,
    ...productResolver.Mutation,
    ...inventoryResolver.Mutation,
    ...pricingResolver.Mutation,
    ...storefrontResolver.Mutation,
    ...adminAuthResolver.Mutation,
  },
};

export default resolvers;
