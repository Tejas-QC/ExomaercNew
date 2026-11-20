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
`;

export default typeDefs;