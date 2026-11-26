import storefrontSchema from "./storefrontSchema.js";
import pricingSchema from "./pricingSchema.js";
import inventorySchema from "./inventorySchema.js";
import productSchema from "./productSchema.js";
import catalogSchema from "./catalogSchema.js";
import customerAccountSchema from "./customerAccountSchema.js";
import customerSchema from "./customerSchema.js";
import adminSchema from "./adminSchema.js";
import adminAuthSchema from "./adminAuthSchema.js";
import roleSchema from "./roleSchema.js";
import commonSchema from "./commonSchema.js";

const typeDefs = `#graphql
  ${commonSchema}
  ${roleSchema}
  ${adminAuthSchema}
  ${adminSchema}
  ${customerSchema}
  ${customerAccountSchema}
  ${catalogSchema}
  ${productSchema}
  ${inventorySchema}
  ${pricingSchema}
  ${storefrontSchema}
`;

export default typeDefs;