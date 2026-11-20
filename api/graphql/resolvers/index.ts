import { customerAccountResolver } from "./customerAccountResolver.js";
import customerResolver from "./customerResolver.js";
import adminResolver from "./adminResolver.js";
import adminAuthResolver from "./adminAuthResolver.js";
import uploadResolver from "./uploadResolver.js";
import roleResolver from "./roleResolver.js";

const resolvers = {
  Upload: uploadResolver.Upload,
  CustomerAccount: customerResolver.CustomerAccount,

  Query: {
    ...roleResolver.Query,
    ...adminResolver.Query,
    ...customerResolver.Query,
    ...customerAccountResolver.Query,
  },

  Mutation: {
    ...roleResolver.Mutation,
    ...adminResolver.Mutation,
    ...customerResolver.Mutation,
    ...customerAccountResolver.Mutation,
    ...adminAuthResolver.Mutation,
  },
};

export default resolvers;
