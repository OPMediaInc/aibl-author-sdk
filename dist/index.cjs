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
// src/upload.ts
/**
* Uploads a local/binary media file to the AIBL Author instance via multipart `POST /api/media/upload`.
*/
async function uploadMedia(options) {
	const uploadUrl = `${options.baseUrl.replace(/\/+$/, "").replace(/\/api\/trpc$/, "")}/api/media/upload`;
	const formData = new FormData();
	const fileBlob = options.file instanceof Blob ? options.file : new Blob([new Uint8Array(options.file)], { type: options.mimeType || "application/octet-stream" });
	formData.append("file", fileBlob, options.filename);
	formData.append("orgSlugOrId", options.orgSlugOrId);
	formData.append("filename", options.filename);
	if (options.coreSlugOrId !== void 0) formData.append("coreSlugOrId", options.coreSlugOrId);
	if (options.postSlugOrId !== void 0) formData.append("postSlugOrId", options.postSlugOrId);
	if (options.scope !== void 0) formData.append("scope", options.scope);
	if (options.assetId !== void 0) formData.append("assetId", options.assetId);
	if (options.altText !== void 0) formData.append("altText", options.altText);
	if (options.transcript !== void 0) formData.append("transcript", options.transcript);
	if (options.submitForReview !== void 0) formData.append("submitForReview", String(options.submitForReview));
	const headers = { ...options.headers || {} };
	if (options.getAccessToken) {
		const token = await options.getAccessToken();
		if (token) headers["Authorization"] = `Bearer ${token}`;
	}
	const response = await (options.fetch ?? fetch)(uploadUrl, {
		method: "POST",
		headers,
		body: formData
	});
	if (!response.ok) {
		let errorMessage = `Upload failed with status ${response.status}`;
		try {
			const errorBody = await response.json();
			if (errorBody?.error || errorBody?.message) errorMessage = errorBody.error || errorBody.message || errorMessage;
		} catch {
			const text = await response.text().catch(() => "");
			if (text) errorMessage = `${errorMessage}: ${text}`;
		}
		throw new Error(errorMessage);
	}
	return await response.json();
}
exports.createAiblClient = createAiblClient;
exports.uploadMedia = uploadMedia;

//# sourceMappingURL=index.cjs.map