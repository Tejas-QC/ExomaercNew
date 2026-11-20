import adminAuthResolver from "./adminAuthResolver.js";
import uploadResolver from "./uploadResolver.js";
import roleResolver from "./roleResolver.js";

const resolvers = {
  Upload: uploadResolver.Upload,

  Query: {
    ...roleResolver.Query,
  },

  Mutation: {
    ...roleResolver.Mutation,
    ...adminAuthResolver.Mutation,
  },
};

export default resolvers;
