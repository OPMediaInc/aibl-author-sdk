Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_rolldown_runtime = require("./rolldown-runtime-CmQyd0Gu.cjs");
let _trpc_client = require("@trpc/client");
let superjson = require("superjson");
superjson = require_rolldown_runtime.__toESM(superjson, 1);
// src/client.ts
/**
* Creates a strongly typed AIBL Author tRPC client.
*
* @example
* ```typescript
* import { createAiblClient } from '@op-media-inc/aibl-author-sdk';
*
* const client = createAiblClient({
*   baseUrl: 'https://author.example.com',
*   getAccessToken: () => 'my-jwt-access-token',
* });
*
* const me = await client.iam.me.query();
* console.log('Authenticated as:', me.name);
* ```
*/
function createAiblClient(options) {
	const normalizedBaseUrl = options.baseUrl.replace(/\/+$/, "");
	const trpcUrl = normalizedBaseUrl.endsWith("/api/trpc") ? normalizedBaseUrl : `${normalizedBaseUrl}/api/trpc`;
	return (0, _trpc_client.createTRPCClient)({ links: [(0, _trpc_client.httpBatchLink)({
		url: trpcUrl,
		transformer: superjson.default,
		fetch: options.fetch,
		headers: async () => {
			const resolvedHeaders = {};
			if (options.headers) {
				const extra = typeof options.headers === "function" ? await options.headers() : options.headers;
				Object.assign(resolvedHeaders, extra);
			}
			if (options.getAccessToken) {
				const token = await options.getAccessToken();
				if (token) resolvedHeaders["Authorization"] = `Bearer ${token}`;
			}
			return resolvedHeaders;
		}
	})] });
}
exports.createAiblClient = createAiblClient;

//# sourceMappingURL=index.cjs.map