import adminResolver from "./adminResolver.js";
import adminAuthResolver from "./adminAuthResolver.js";
import uploadResolver from "./uploadResolver.js";
import roleResolver from "./roleResolver.js";

const resolvers = {
  Upload: uploadResolver.Upload,

  Query: {
    ...roleResolver.Query,
    ...adminResolver.Query,
  },

  Mutation: {
    ...roleResolver.Mutation,
    ...adminResolver.Mutation,
    ...adminAuthResolver.Mutation,
  },
};

export default resolvers;
