declare module "apollo-upload-client/UploadHttpLink.mjs" {
    import type { ApolloLink } from "@apollo/client/link";

    interface UploadHttpLinkOptions {
        uri?: string;
        credentials?: RequestCredentials;
        headers?: Record<string, string>;
        fetch?: typeof fetch;
    }

    export default class UploadHttpLink extends ApolloLink {
        constructor(options?: UploadHttpLinkOptions);
    }
}
