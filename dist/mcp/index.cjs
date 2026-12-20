Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_rolldown_runtime = require("../rolldown-runtime-CmQyd0Gu.cjs");
let node_fs = require("node:fs");
let node_path = require("node:path");
let node_url = require("node:url");
let node_module = require("node:module");
let _modelcontextprotocol_sdk_server_mcp_js = require("@modelcontextprotocol/sdk/server/mcp.js");
let zod = require("zod");
let _trpc_client = require("@trpc/client");
node_fs = require_rolldown_runtime.__toESM(node_fs, 1);
node_path = require_rolldown_runtime.__toESM(node_path, 1);
// src/mcp/utils/urlHelper.ts
function buildFullUrl(baseUrl, relativePath) {
	if (!baseUrl || !relativePath) return null;
	return `${baseUrl.replace(/\/+$/, "")}${relativePath.startsWith("/") ? relativePath : `/${relativePath}`}`;
}
function enrichWithUrls(target, baseUrl) {
	if (!baseUrl || !target || typeof target !== "object") return target;
	if (Array.isArray(target)) return target.map((item) => enrichWithUrls(item, baseUrl));
	const obj = target;
	const result = {};
	for (const [key, value] of Object.entries(obj)) if (value && typeof value === "object") result[key] = enrichWithUrls(value, baseUrl);
	else result[key] = value;
	if (result.webPath && !result.viewUrl) result.viewUrl = buildFullUrl(baseUrl, result.webPath);
	if (result.dashboardPath && !result.manageUrl) result.manageUrl = buildFullUrl(baseUrl, result.dashboardPath);
	if (!result.viewUrl && (result.orgSlug || result.organization?.slug) && (result.siteSlug || result.site?.slug) && result.slug && (result.hasPublishedVersion || result.publishedVersionId)) result.viewUrl = buildFullUrl(baseUrl, `/orgs/${result.orgSlug || result.organization?.slug}/cores/${result.siteSlug || result.site?.slug}/posts/${result.slug}`);
	if (!result.manageUrl && (result.orgSlug || result.organization?.slug) && (result.siteSlug || result.site?.slug) && (result.slug || result.hasPublishedVersion !== void 0 || result.publishedVersionId !== void 0 || result.postId) && (result.id || result.postId)) result.manageUrl = buildFullUrl(baseUrl, `/dashboard/organizations/${result.orgSlug || result.organization?.slug}/cores/${result.siteSlug || result.site?.slug}/posts/${result.id || result.postId}`);
	if (!result.viewUrl && (result.organizationSlug || result.orgSlug) && result.slug && (result.accessMode !== void 0 || result.organizationId !== void 0)) result.viewUrl = buildFullUrl(baseUrl, `/orgs/${result.organizationSlug || result.orgSlug}/cores/${result.slug}`);
	if (!result.manageUrl && (result.organizationSlug || result.orgSlug) && result.slug && (result.accessMode !== void 0 || result.organizationId !== void 0)) result.manageUrl = buildFullUrl(baseUrl, `/dashboard/organizations/${result.organizationSlug || result.orgSlug}/cores/${result.slug}`);
	if (!result.viewUrl && result.slug && (result.memberCount !== void 0 || result.siteCount !== void 0)) result.viewUrl = buildFullUrl(baseUrl, `/orgs/${result.slug}`);
	if (!result.manageUrl && result.slug && (result.memberCount !== void 0 || result.siteCount !== void 0)) result.manageUrl = buildFullUrl(baseUrl, `/dashboard/organizations/${result.slug}`);
	if (!result.manageUrl && result.id && (result.orgSlug || result.organizationSlug || result.organizationId) && (result.siteSlug !== void 0 || result.siteId !== void 0)) {
		const org = result.orgSlug || result.organizationSlug;
		if (org) result.manageUrl = buildFullUrl(baseUrl, `/dashboard/organizations/${org}/experts/${result.id}`);
	}
	return result;
}
// src/mcp/manifest/mcpCheatSheetManifest.ts
const MCP_CHEAT_SHEET_MANIFEST = [{
	title: "AUTHENTICATED / PROTECTED (Requires Login)",
	description: "Use for user-specific data, authoring, management, and mutations.",
	categories: [
		{
			name: "Identity & Permissions",
			routes: ["iam.me"]
		},
		{
			name: "Organizations",
			routes: ["organizations.getMyOrganizations", "organizations.getOrganizationBySlugOrId"]
		},
		{
			name: "Cores / Sites",
			routes: [
				"site.listAccessible",
				"site.listByOrganization",
				"site.getBySlugOrId"
			]
		},
		{
			name: "Posts & Drafts",
			routes: [
				"post.listBySite",
				"post.get",
				"post.createDraft",
				"post.delete",
				"post.discardDraft"
			]
		},
		{
			name: "Taxonomy",
			routes: [
				"taxonomy.upsertCategory",
				"taxonomy.upsertTag",
				"taxonomy.deleteCategory",
				"taxonomy.deleteTag"
			]
		},
		{
			name: "AI Agents",
			routes: [
				"agent.listAccessible",
				"agent.listByOrganization",
				"agent.listBySite",
				"agent.get"
			]
		}
	]
}, {
	title: "PUBLIC / GUEST (No Login Required)",
	description: "Use when unauthenticated or querying public reader content.",
	categories: [{
		name: "Reader Access",
		routes: [
			"organizations.listReaderOrganizations",
			"organizations.getReaderOrganization",
			"site.getReaderData",
			"post.listReaderPosts",
			"post.getReaderData"
		]
	}, {
		name: "Discovery",
		routes: ["search.global"]
	}]
}];
// src/mcp/api/ApiRegistryService.ts
/**
* Formats an OpenAPI / JSON Schema field definition into a concise human-readable type string.
* Properly unwraps `anyOf` / `oneOf` (e.g. Zod `.nullable()`), `enum`, `array<T>`, and `object`.
*/
function formatSchemaType(schema) {
	if (!schema) return "any";
	if (Array.isArray(schema.anyOf) && schema.anyOf.length > 0) return Array.from(new Set(schema.anyOf.map((s) => formatSchemaType(s)))).join(" | ");
	if (Array.isArray(schema.oneOf) && schema.oneOf.length > 0) return Array.from(new Set(schema.oneOf.map((s) => formatSchemaType(s)))).join(" | ");
	if (Array.isArray(schema.enum) && schema.enum.length > 0) return `enum (${schema.enum.join(" | ")})`;
	if (schema.const !== void 0) return JSON.stringify(schema.const);
	if (schema.type === "array") return schema.items ? `array<${formatSchemaType(schema.items)}>` : "array";
	if (Array.isArray(schema.type)) return schema.type.join(" | ");
	if (typeof schema.type === "string") return schema.type;
	if (schema.properties) return "object";
	return "any";
}
function extractPrimaryType(schema) {
	if (!schema) return void 0;
	if (typeof schema.type === "string") return schema.type;
	const variants = Array.isArray(schema.anyOf) ? schema.anyOf : Array.isArray(schema.oneOf) ? schema.oneOf : void 0;
	if (variants) {
		const nonNull = variants.find((v) => v?.type && v.type !== "null");
		if (nonNull?.type && typeof nonNull.type === "string") return nonNull.type;
	}
}
var ApiRegistryService = class {
	logger;
	initialDoc;
	endpoints = [];
	routeIndex = /* @__PURE__ */ new Map();
	pathIndex = /* @__PURE__ */ new Map();
	operationIdIndex = /* @__PURE__ */ new Map();
	isLoaded = false;
	constructor(logger, initialDoc) {
		this.logger = logger;
		this.initialDoc = initialDoc;
		if (this.initialDoc) {
			this.indexOpenApiDoc(this.initialDoc);
			this.isLoaded = true;
		}
	}
	/**
	* Loads and indexes openapi.json
	*/
	load() {
		if (this.isLoaded) return;
		const openApiPath = this.resolveOpenApiPath();
		if (!openApiPath || !node_fs.default.existsSync(openApiPath)) {
			this.logger?.warn?.(`[ApiRegistryService] openapi.json not found at ${openApiPath}`);
			return;
		}
		try {
			const content = node_fs.default.readFileSync(openApiPath, "utf-8");
			const openApiDoc = JSON.parse(content);
			this.indexOpenApiDoc(openApiDoc);
			this.isLoaded = true;
		} catch (err) {
			this.logger?.error?.(`[ApiRegistryService] Failed to load openapi.json: ${err?.message ?? String(err)}`);
		}
	}
	/**
	* Find an endpoint by route & procedure or by REST path / operationId.
	*/
	findEndpoint(routeOrPath, procedure) {
		this.load();
		const normalizedArg = (routeOrPath || "").trim();
		const normalizedProc = (procedure || "").trim();
		if (normalizedArg && normalizedProc) {
			const key = `${normalizedArg.toLowerCase()}.${normalizedProc.toLowerCase()}`;
			if (this.routeIndex.has(key)) return this.routeIndex.get(key);
			const opId = `${normalizedArg.toLowerCase()}-${normalizedProc.toLowerCase()}`.replace(/\./g, "-");
			if (this.operationIdIndex.has(opId)) return this.operationIdIndex.get(opId);
			return null;
		}
		const dotKey = normalizedArg.toLowerCase();
		if (this.routeIndex.has(dotKey)) return this.routeIndex.get(dotKey);
		const pathKey = normalizedArg.startsWith("/") ? normalizedArg : `/${normalizedArg}`;
		if (this.pathIndex.has(pathKey)) return this.pathIndex.get(pathKey);
		if (this.operationIdIndex.has(dotKey)) return this.operationIdIndex.get(dotKey);
		return null;
	}
	/**
	* Check if a given string is a top-level router or subrouter name.
	*/
	isRouter(name) {
		this.load();
		const clean = (name || "").trim().toLowerCase().replace(/^\/+/, "");
		return this.listRouters().some((r) => r.name.toLowerCase() === clean);
	}
	/**
	* List all top-level routers with summary counts and sample procedures.
	*/
	listRouters() {
		this.load();
		const grouped = /* @__PURE__ */ new Map();
		for (const ep of this.endpoints) {
			const segments = ep.routePath.split(".");
			const routerName = segments[0];
			if (!grouped.has(routerName)) grouped.set(routerName, {
				procedures: [],
				subrouters: /* @__PURE__ */ new Set()
			});
			const entry = grouped.get(routerName);
			entry.procedures.push(ep);
			if (segments.length > 2) entry.subrouters.add(segments[1]);
		}
		const summaries = [];
		for (const [name, data] of grouped.entries()) {
			const directProcs = data.procedures.map((p) => {
				return p.routePath.split(".").slice(1).join(".");
			});
			summaries.push({
				name,
				procedureCount: data.procedures.length,
				sampleProcedures: directProcs.slice(0, 4),
				subrouters: Array.from(data.subrouters)
			});
		}
		return summaries.sort((a, b) => a.name.localeCompare(b.name));
	}
	/**
	* Find all procedures belonging to a specific router or subrouter.
	*/
	findRouter(routerName, subrouter) {
		this.load();
		const rName = (routerName || "").trim().toLowerCase().replace(/^\/+/, "");
		const sName = (subrouter || "").trim().toLowerCase();
		const targetPrefix = sName ? `${rName}.${sName}.` : `${rName}.`;
		const exactSubrouterPrefix = `${rName}.${sName}`;
		const matching = this.endpoints.filter((ep) => {
			const lower = ep.routePath.toLowerCase();
			if (sName) return lower.startsWith(targetPrefix) || lower === exactSubrouterPrefix;
			return lower.startsWith(targetPrefix);
		});
		if (matching.length === 0) return null;
		const directProcedures = [];
		const subrouters = /* @__PURE__ */ new Map();
		for (const ep of matching) {
			const parts = (sName ? ep.routePath.slice(targetPrefix.length) : ep.routePath.slice(targetPrefix.length)).split(".");
			if (parts.length > 1 && !sName) {
				const subName = parts[0];
				const group = subrouters.get(subName) || [];
				group.push(ep);
				subrouters.set(subName, group);
			} else directProcedures.push(ep);
		}
		return {
			name: rName,
			subrouter: sName || void 0,
			procedures: directProcedures,
			subrouters
		};
	}
	/**
	* List all indexed endpoints.
	*/
	listEndpoints() {
		this.load();
		return this.endpoints;
	}
	/**
	* Search endpoints by keyword matching routePath, restPath, operationId, summary, description, or tags.
	*/
	searchEndpoints(query) {
		this.load();
		const q = (query || "").trim().toLowerCase();
		if (!q) return this.endpoints;
		return this.endpoints.filter((ep) => {
			const matchRoute = ep.routePath.toLowerCase().includes(q);
			const matchRest = ep.restPath.toLowerCase().includes(q);
			const matchOp = ep.operationId.toLowerCase().includes(q);
			const matchSummary = (ep.summary || "").toLowerCase().includes(q);
			const matchDesc = (ep.description || "").toLowerCase().includes(q);
			const matchTags = (ep.tags || []).some((t) => t.toLowerCase().includes(q));
			return matchRoute || matchRest || matchOp || matchSummary || matchDesc || matchTags;
		});
	}
	/**
	* Formats top-level router directory for `aibl api --help`.
	*/
	formatTopLevelHelp() {
		const routers = this.listRouters();
		const lines = [];
		lines.push("\n\x1B[1mAvailable Top-Level API Routers:\x1B[0m");
		for (const r of routers) {
			const nameCol = `  • \x1b[1m\x1b[36m${r.name.padEnd(20)}\x1b[0m`;
			const countCol = `\x1b[90m(${r.procedureCount} procedure${r.procedureCount === 1 ? "" : "s"})\x1b[0m`.padEnd(22);
			const subInfo = r.subrouters.length > 0 ? ` [subrouters: ${r.subrouters.join(", ")}]` : "";
			const samples = r.sampleProcedures.length > 0 ? ` e.g. ${r.sampleProcedures.slice(0, 3).join(", ")}...` : "";
			lines.push(`${nameCol} ${countCol}${subInfo}${samples}`);
		}
		lines.push("\n\x1B[1mContextual Help Discovery:\x1B[0m");
		lines.push("  • View router procedures:    \x1B[32maibl api <router> --help\x1B[0m (e.g. \x1B[32maibl api agent\x1B[0m)");
		lines.push("  • View subrouter procedures: \x1B[32maibl api <router> <subrouter> --help\x1B[0m (e.g. \x1B[32maibl api agent install\x1B[0m)");
		lines.push("  • View procedure schema:     \x1B[32maibl api <route> <procedure> --help\x1B[0m (e.g. \x1B[32maibl api agent create --help\x1B[0m)\n");
		return lines.join("\n");
	}
	/**
	* Formats router or subrouter procedure directory for `aibl api <router> --help`.
	*/
	formatRouterHelp(routerName, subrouter) {
		const detail = this.findRouter(routerName, subrouter);
		if (!detail) return `\n❌ Router "${routerName}${subrouter ? ` ${subrouter}` : ""}" not found.\n   Run \`aibl api --help\` to view all available routers.\n`;
		const title = detail.subrouter ? `API Subrouter: ${detail.name}.${detail.subrouter}` : `API Router: ${detail.name}`;
		const totalCount = detail.procedures.length + Array.from(detail.subrouters.values()).reduce((sum, eps) => sum + eps.length, 0);
		const lines = [];
		lines.push("\n=============================================================================");
		lines.push(`  \x1b[1m\x1b[36m${title}\x1b[0m (${totalCount} procedure${totalCount === 1 ? "" : "s"})`);
		lines.push("=============================================================================\n");
		if (detail.procedures.length > 0) {
			lines.push("\x1B[1mProcedures:\x1B[0m");
			for (const ep of detail.procedures) {
				const methodStr = `${ep.method === "GET" ? "\x1B[32m" : "\x1B[33m"}${ep.method.padEnd(6)}\x1b[0m`;
				const pathStr = ep.routePath.padEnd(38);
				const descStr = ep.summary || ep.description || "";
				lines.push(`  ${methodStr} \x1b[1m${pathStr}\x1b[0m ${descStr}`);
			}
			lines.push("");
		}
		if (detail.subrouters.size > 0) {
			lines.push("\x1B[1mSubrouters:\x1B[0m");
			for (const [subName, subEps] of detail.subrouters.entries()) {
				lines.push(`  📁 \x1b[1m\x1b[36m${detail.name}.${subName}\x1b[0m (${subEps.length} procedure${subEps.length === 1 ? "" : "s"}):`);
				for (const ep of subEps) {
					const methodStr = `${ep.method === "GET" ? "\x1B[32m" : "\x1B[33m"}${ep.method.padEnd(6)}\x1b[0m`;
					const pathStr = ep.routePath.padEnd(36);
					const descStr = ep.summary || ep.description || "";
					lines.push(`     ${methodStr} \x1b[1m${pathStr}\x1b[0m ${descStr}`);
				}
				lines.push("");
			}
		}
		lines.push("\x1B[1mNext Steps:\x1B[0m");
		const [r, ...p] = (detail.procedures[0]?.routePath || `${detail.name}.example`).split(".");
		lines.push(`  • View procedure schema:  \x1b[32maibl api ${r} ${p.join(".")} --help\x1b[0m`);
		lines.push(`  • Execute procedure:      \x1b[32maibl api ${r} ${p.join(".")} -f key=value\x1b[0m\n`);
		return lines.join("\n");
	}
	/**
	* Format help text for a specific procedure based on OpenAPI specifications.
	*/
	formatHelp(endpoint) {
		const lines = [];
		lines.push("\n=============================================================================");
		lines.push(`  API Endpoint: \x1b[1m\x1b[36m${endpoint.routePath}\x1b[0m (${endpoint.restPath})`);
		lines.push("=============================================================================\n");
		if (endpoint.summary) lines.push(`\x1b[1mSummary:\x1b[0m     ${endpoint.summary}`);
		if (endpoint.description) lines.push(`\x1b[1mDescription:\x1b[0m ${endpoint.description}`);
		lines.push(`\x1b[1mHTTP Method:\x1b[0m \x1b[32m${endpoint.method}\x1b[0m (${endpoint.procedureType})`);
		lines.push(`\x1b[1mtRPC Route:\x1b[0m  ${endpoint.routePath}`);
		lines.push(`\x1b[1mREST Path:\x1b[0m   ${endpoint.restPath}\n`);
		if (endpoint.parameters.length > 0) {
			lines.push("\x1B[1mQuery & Path Parameters:\x1B[0m");
			for (const p of endpoint.parameters) {
				const reqStr = p.required ? "\x1B[31m[required]\x1B[0m" : "\x1B[90m[optional]\x1B[0m";
				const typeStr = formatSchemaType(p.schema);
				const desc = p.description ? ` - ${p.description}` : "";
				lines.push(`  • \x1b[1m${p.name}\x1b[0m (${typeStr}) ${reqStr}${desc}`);
			}
			lines.push("");
		}
		const bodyProps = Object.entries(endpoint.requestBodyProperties);
		if (bodyProps.length > 0) {
			lines.push("\x1B[1mRequest Body Fields:\x1B[0m");
			for (const [propName, schema] of bodyProps) {
				const reqStr = endpoint.requiredBodyProperties.includes(propName) ? "\x1B[31m[required]\x1B[0m" : "\x1B[90m[optional]\x1B[0m";
				const typeStr = formatSchemaType(schema);
				const desc = schema.description ? ` - ${schema.description}` : "";
				lines.push(`  • \x1b[1m${propName}\x1b[0m (${typeStr}) ${reqStr}${desc}`);
			}
			lines.push("");
		}
		lines.push("\x1B[1mExamples:\x1B[0m");
		const [r, ...p] = endpoint.routePath.split(".");
		const proc = p.join(".");
		if (endpoint.procedureType === "query" && bodyProps.length === 0 && endpoint.parameters.length === 0) lines.push(`  aibl api ${r} ${proc}`);
		else {
			const sampleField = bodyProps[0]?.[0] || endpoint.parameters[0]?.name || "id";
			const sampleType = extractPrimaryType(endpoint.parameters.find((p) => p.name === sampleField)?.schema || endpoint.requestBodyProperties[sampleField]);
			const isTyped = sampleType === "integer" || sampleType === "number" || sampleType === "boolean";
			const flag = isTyped ? "-F" : "-f";
			const sampleVal = isTyped ? sampleType === "boolean" ? "true" : "1" : "<value>";
			lines.push(`  aibl api ${r} ${proc} ${flag} ${sampleField}=${sampleVal}`);
			lines.push(`  aibl api ${r} ${proc} '{"${sampleField}": ${isTyped ? sampleVal : "\"<value>\""}}'`);
		}
		lines.push("\n" + "".padEnd(77, "=") + "\n");
		return lines.join("\n");
	}
	/**
	* Resolves the location of openapi.json across monorepo, SDK package root, and runtime environments.
	*/
	resolveOpenApiPath() {
		const currentDir = typeof __dirname !== "undefined" ? __dirname : node_path.default.dirname((0, node_url.fileURLToPath)(require("url").pathToFileURL(__filename).href));
		const candidates = [
			node_path.default.resolve(currentDir, "../../../openapi.json"),
			node_path.default.resolve(currentDir, "../../openapi.json"),
			node_path.default.resolve(currentDir, "../openapi.json"),
			node_path.default.resolve(currentDir, "./openapi.json")
		];
		try {
			const resolvedFromSdk = (0, node_module.createRequire)(require("url").pathToFileURL(__filename).href).resolve("@op-media-inc/aibl-author-sdk/openapi.json");
			if (resolvedFromSdk && node_fs.default.existsSync(resolvedFromSdk)) return resolvedFromSdk;
		} catch {}
		for (const candidate of candidates) if (candidate && node_fs.default.existsSync(candidate)) return candidate;
		const extendedCandidates = [
			node_path.default.resolve(currentDir, "../../../../packages/@aibl-author/sdk/openapi.json"),
			node_path.default.resolve(currentDir, "../../../node_modules/@op-media-inc/aibl-author-sdk/openapi.json"),
			node_path.default.resolve(currentDir, "../../../../node_modules/@op-media-inc/aibl-author-sdk/openapi.json"),
			node_path.default.resolve(process.env.HOME || "", ".aibl/runtime/lib/node_modules/@op-media-inc/aibl-author-sdk/openapi.json"),
			node_path.default.resolve(process.env.HOME || "", ".aibl/runtime/lib/node_modules/@op-media-inc/aibl-author-cli/node_modules/@op-media-inc/aibl-author-sdk/openapi.json"),
			node_path.default.resolve(currentDir, "../../../../apps/aibl-author-web/src/app/api/openapi.json")
		];
		for (const candidate of extendedCandidates) if (candidate && node_fs.default.existsSync(candidate)) return candidate;
		return candidates[0];
	}
	/**
	* Traverses and indexes openapi.json endpoints and aliases.
	*/
	indexOpenApiDoc(doc) {
		if (!doc?.paths) return;
		for (const [restPath, pathItem] of Object.entries(doc.paths)) for (const methodKey of [
			"get",
			"post",
			"put",
			"delete",
			"patch"
		]) {
			const op = pathItem[methodKey];
			if (!op) continue;
			const method = methodKey.toUpperCase();
			const operationId = op.operationId || "";
			const summary = op.summary;
			const description = op.description;
			const tags = op.tags;
			const routePath = this.deriveRoutePath(operationId, restPath);
			const procedureType = method === "GET" ? "query" : "mutation";
			const parameters = (op.parameters || []).map((p) => ({
				name: p.name,
				in: p.in,
				required: Boolean(p.required),
				description: p.description,
				schema: p.schema
			}));
			const requestBodySchema = op.requestBody?.content?.["application/json"]?.schema || {};
			const requestBodyProperties = requestBodySchema.properties || {};
			const requiredBodyProperties = requestBodySchema.required || [];
			const meta = {
				routePath,
				restPath,
				method,
				procedureType,
				operationId,
				summary,
				description,
				tags,
				protect: Boolean(op.security && op.security.length > 0) || op.protect === true,
				parameters,
				requestBodyProperties,
				requiredBodyProperties
			};
			this.endpoints.push(meta);
			this.routeIndex.set(routePath.toLowerCase(), meta);
			this.pathIndex.set(restPath.toLowerCase(), meta);
			if (operationId) this.operationIdIndex.set(operationId.toLowerCase(), meta);
			this.registerEndpointAliases(routePath, meta);
		}
	}
	registerEndpointAliases(routePath, meta) {
		if (routePath === "agent.listEligibleSubAgents") {
			this.routeIndex.set("agent.delegation.listeligible", meta);
			this.routeIndex.set("agent.delegation.list", meta);
		}
	}
	deriveRoutePath(operationId, restPath) {
		if (operationId) return operationId.replace(/-/g, ".");
		return restPath.replace(/^\/+/, "").replace(/\//g, ".");
	}
};
// src/mcp/manifest/McpInstructionBuilder.ts
/**
* Builds dynamic, OpenAPI-inferred system instructions and API route cheat sheet
* for the AIBL Author MCP Server.
*/
function buildMcpInstructions(apiRegistry, manifest, baseUrl, authMode = "cli") {
	try {
		apiRegistry.load();
	} catch {}
	const cleanBaseUrl = baseUrl ? baseUrl.replace(/\/+$/, "") : "http://localhost:3000";
	const authRuleByMode = {
		"remote-public": `2. You are connected in Public Read-Only mode (no account required). Use Public Reader routes (e.g. \`organization.listPublic\`, \`site.listPublic\`, \`post.listPublic\`, \`post.getReaderData\`) to browse and read public content. When the user wants to publish, create drafts, comment, or manage content, guide them to sign in or create a free account at ${cleanBaseUrl} and connect the authenticated MCP endpoint at ${cleanBaseUrl}/api/mcp (OAuth Client ID: \`mcp-connector\` if prompted in advanced settings).`,
		"remote-authenticated": `2. You are connected via an authenticated remote MCP session. Call \`iam.me\` first to inspect the signed-in user's organizations, cores, and permissions before authoring or managing content.`,
		cli: `2. Check authentication first via \`iam.me\`. If unauthenticated (public/guest mode), use Public Reader routes and advise the user to run \`aibl auth\` in their terminal to log in.`
	};
	const lines = [
		`You are connected to the official AIBL Author platform MCP server.`,
		`Base Web URL: ${cleanBaseUrl}`,
		``,
		`### Dual URL Standards:`,
		`When referencing entities, always output both their Dashboard Management URL and their Public Reader View URL:`,
		`- Organizations:`,
		`  • Management:   ${cleanBaseUrl}/dashboard/organizations/{orgSlug}`,
		`  • Public View:  ${cleanBaseUrl}/orgs/{orgSlug}`,
		`- Cores / Sites:`,
		`  • Management:   ${cleanBaseUrl}/dashboard/organizations/{orgSlug}/cores/{coreSlug}`,
		`  • Public View:  ${cleanBaseUrl}/orgs/{orgSlug}/cores/{coreSlug}`,
		`- Posts & Articles:`,
		`  • Management:   ${cleanBaseUrl}/dashboard/organizations/{orgSlug}/cores/{coreSlug}/posts/{postSlugOrId}`,
		`  • Public View:  ${cleanBaseUrl}/orgs/{orgSlug}/cores/{coreSlug}/posts/{postSlug}`,
		``,
		`### Operating Rules:`,
		`1. Never present raw database IDs (CUIDs/UUIDs) to the user when human-readable names, slugs, or links can be resolved.`,
		authRuleByMode[authMode],
		`3. To invoke ANY procedure, call the \`aibl_api_call\` tool.`,
		`   - Example: \`aibl_api_call({ route: "<route_name>", input: { <params> } })\``,
		`   - For procedures with no required parameters (e.g. \`iam.me\`), omit the \`input\` argument.`,
		``,
		`### API Route Cheat Sheet:`
	];
	for (const section of manifest) {
		lines.push(`\n--- ${section.title} ---`);
		if (section.description) lines.push(`(${section.description})`);
		for (const category of section.categories) {
			lines.push(`\n• ${category.name}:`);
			for (const route of category.routes) try {
				const ep = apiRegistry.findEndpoint(route);
				if (!ep) {
					lines.push(`  - route: "${route}"`);
					continue;
				}
				const sampleInput = {};
				for (const p of ep.parameters || []) if (p.required) sampleInput[p.name] = `<${p.schema?.type || "string"}>`;
				for (const [propName, schema] of Object.entries(ep.requestBodyProperties || {})) if (ep.requiredBodyProperties?.includes(propName)) sampleInput[propName] = `<${schema?.type || (schema?.enum ? `enum(${schema.enum.join("|")})` : "string")}>`;
				const summaryComment = ep.summary ? ` // ${ep.summary}` : "";
				if (Object.keys(sampleInput).length === 0) lines.push(`  - route: "${route}"${summaryComment}`);
				else {
					const inputJson = JSON.stringify(sampleInput);
					lines.push(`  - route: "${route}", input: ${inputJson}${summaryComment}`);
				}
			} catch {
				lines.push(`  - route: "${route}"`);
			}
		}
	}
	lines.push(`\n--- EXTENSIONS & LONG-TAIL DISCOVERY ---`);
	lines.push(`For platform endpoints not listed above (e.g. invite members, workflows, B2B marketplace, media operations), use \`aibl_api_describe({ query: "<topic>" })\` or \`aibl_api_describe({ route: "<route>" })\` to inspect parameter schemas, then invoke via \`aibl_api_call\`.`);
	return lines.join("\n");
}
// src/mcp/tools/apiDescribeTool.ts
/**
* Formats a specific endpoint into a clean schema object for AI consumption.
*/
function formatEndpointSchema(ep) {
	const queryAndPathParameters = ep.parameters.map((p) => ({
		name: p.name,
		type: formatSchemaType(p.schema),
		required: Boolean(p.required),
		description: p.description || ""
	}));
	const requestBodyProperties = {};
	for (const [propName, propSchema] of Object.entries(ep.requestBodyProperties)) {
		const isRequired = ep.requiredBodyProperties.includes(propName);
		requestBodyProperties[propName] = {
			type: formatSchemaType(propSchema),
			required: isRequired,
			description: propSchema.description || "",
			...propSchema.enum ? { enum: propSchema.enum } : {}
		};
	}
	const sampleInput = {};
	for (const p of ep.parameters) if (p.required) sampleInput[p.name] = p.schema?.type === "number" ? 1 : p.schema?.type === "boolean" ? true : `<${p.name}>`;
	for (const [propName, propSchema] of Object.entries(ep.requestBodyProperties)) if (ep.requiredBodyProperties.includes(propName)) sampleInput[propName] = propSchema.type === "number" ? 1 : propSchema.type === "boolean" ? true : `<${propName}>`;
	return {
		route: ep.routePath,
		procedureType: ep.procedureType,
		httpMethod: ep.method,
		restPath: ep.restPath,
		accessLevel: ep.protect ? "protected (authenticated session required)" : "public (unauthenticated)",
		isProtected: ep.protect,
		summary: ep.summary || ep.description || "",
		description: ep.description || "",
		tags: ep.tags,
		parameters: queryAndPathParameters,
		requestBody: requestBodyProperties,
		executionExample: {
			tool: "aibl_api_call",
			arguments: {
				route: ep.routePath,
				input: sampleInput,
				method: ep.procedureType
			}
		}
	};
}
function registerApiDescribeTool(server, ctx) {
	server.registerTool("aibl_api_describe", {
		description: "Introspects and discovers API procedures, parameter schemas, and documentation across all AIBL Author platform endpoints. Use this tool to discover route names, required arguments, and JSON payload types before executing `aibl_api_call`.",
		inputSchema: {
			route: zod.z.string().optional().describe("Specific procedure route in dot notation (e.g. \"media.rename\", \"agent.createDraft\", \"workflow.createDefinition\") to inspect its exact parameters and types."),
			router: zod.z.string().optional().describe("Top-level router name (e.g. \"agent\", \"media\", \"post\", \"site\", \"workflow\", \"organizations\") to list all procedures within that router."),
			query: zod.z.string().optional().describe("Search keyword across all endpoints to find procedures matching a capability (e.g. \"upload\", \"token\", \"category\", \"delegate\", \"billing\").")
		}
	}, async ({ route, router, query }) => {
		try {
			if (route) {
				const endpoint = ctx.apiRegistry.findEndpoint(route);
				if (!endpoint) {
					const suggestions = ctx.apiRegistry.searchEndpoints(route).slice(0, 5);
					return { content: [{
						type: "text",
						text: JSON.stringify({
							error: `Procedure route "${route}" not found.`,
							suggestions: suggestions.map((s) => ({
								route: s.routePath,
								summary: s.summary
							})),
							hint: "Use `query` to search for capabilities or `router` to list all procedures in a router."
						}, null, 2)
					}] };
				}
				const schema = formatEndpointSchema(endpoint);
				return { content: [{
					type: "text",
					text: JSON.stringify(schema, null, 2)
				}] };
			}
			if (router) {
				const routerDetail = ctx.apiRegistry.findRouter(router);
				if (!routerDetail) {
					const allRouters = ctx.apiRegistry.listRouters().map((r) => r.name);
					return { content: [{
						type: "text",
						text: JSON.stringify({
							error: `Router "${router}" not found.`,
							availableRouters: allRouters
						}, null, 2)
					}] };
				}
				const procedures = routerDetail.procedures.map((p) => ({
					route: p.routePath,
					method: p.procedureType,
					httpMethod: p.method,
					accessLevel: p.protect ? "protected" : "public",
					summary: p.summary || p.description || "",
					requiredFields: [...p.parameters.filter((param) => param.required).map((param) => param.name), ...p.requiredBodyProperties]
				}));
				const subrouterSummary = {};
				for (const [subName, subProcs] of routerDetail.subrouters.entries()) subrouterSummary[`${routerDetail.name}.${subName}`] = subProcs.length;
				return { content: [{
					type: "text",
					text: JSON.stringify({
						router: routerDetail.name,
						procedureCount: procedures.length + Object.values(subrouterSummary).reduce((a, b) => a + b, 0),
						procedures,
						subrouters: subrouterSummary,
						hint: "Call `aibl_api_describe` with `route: \"<route_name>\"` to inspect full parameter schemas for any procedure."
					}, null, 2)
				}] };
			}
			if (query) {
				const matches = ctx.apiRegistry.searchEndpoints(query);
				const formattedMatches = matches.slice(0, 20).map((m) => ({
					route: m.routePath,
					method: m.procedureType,
					accessLevel: m.protect ? "protected" : "public",
					summary: m.summary || m.description || "",
					requiredFields: [...m.parameters.filter((param) => param.required).map((param) => param.name), ...m.requiredBodyProperties]
				}));
				return { content: [{
					type: "text",
					text: JSON.stringify({
						query,
						totalMatches: matches.length,
						results: formattedMatches,
						hint: "Call `aibl_api_describe` with `route: \"<route_name>\"` to inspect full parameter schemas for any procedure."
					}, null, 2)
				}] };
			}
			const allEndpoints = ctx.apiRegistry.listEndpoints();
			const routers = ctx.apiRegistry.listRouters().map((r) => ({
				name: r.name,
				procedureCount: r.procedureCount,
				subrouters: r.subrouters,
				sampleProcedures: r.sampleProcedures.slice(0, 3).map((p) => `${r.name}.${p}`)
			}));
			return { content: [{
				type: "text",
				text: JSON.stringify({
					overview: `AIBL Author API Catalog (${allEndpoints.length} platform procedures across ${routers.length} routers)`,
					routers,
					instructions: {
						search: "Call `aibl_api_describe` with `query: \"<term>\"` to search for procedures.",
						router: "Call `aibl_api_describe` with `router: \"<name>\"` to list procedures in a router.",
						inspect: "Call `aibl_api_describe` with `route: \"<route>\"` to view exact parameter schemas and access levels.",
						execute: "Call `aibl_api_call` with `route` and `input` to execute any procedure."
					}
				}, null, 2)
			}] };
		} catch (error) {
			return {
				isError: true,
				content: [{
					type: "text",
					text: `Error describing API: ${error?.message ?? String(error)}`
				}]
			};
		}
	});
}
// src/mcp/tools/apiCallTool.ts
function registerApiCallTool(server, ctx) {
	server.registerTool("aibl_api_call", {
		description: "Universal programmatic API tool for AIBL Author. Allows executing any procedure across all platform endpoints (e.g. \"media.rename\", \"iam.me\", \"agent.createDraft\", \"site.listTiers\"). If you do not know the exact route name or required parameters, call `aibl_api_describe` first to inspect the schema.",
		inputSchema: {
			route: zod.z.string().describe("API route in dot notation (e.g. \"media.rename\", \"iam.me\", \"agent.install.list\") or REST path (\"/iam/me\")"),
			input: zod.z.record(zod.z.string(), zod.z.any()).optional().describe("Input payload parameters for the procedure. Omit for zero-argument/void endpoints."),
			method: zod.z.enum([
				"auto",
				"query",
				"mutation"
			]).optional().describe("Procedure method: \"query\" (GET) or \"mutation\" (POST). Defaults to auto-detection.")
		}
	}, async ({ route, input, method = "auto" }) => {
		try {
			const endpoint = ctx.apiRegistry.findEndpoint(route);
			const pathSegments = endpoint?.routePath ? endpoint.routePath.split(".") : route.replace(/^\/+/, "").replace(/\//g, ".").split(".");
			const isMutation = method === "mutation" || method === "auto" && endpoint?.procedureType === "mutation";
			let current = ctx.client;
			for (const seg of pathSegments) {
				if (current === void 0 || current === null) throw new Error(`Invalid route segment "${seg}"`);
				current = current[seg];
			}
			if (current === void 0 || current === null) throw new Error(`Procedure "${route}" not found on tRPC client.`);
			const isHttpClient = Boolean(typeof _trpc_client.getUntypedClient === "function" && (0, _trpc_client.getUntypedClient)(ctx.client));
			const executeCall = async (payload) => {
				if (!isHttpClient && typeof current === "function") return await current(payload);
				if (isMutation) {
					if (typeof current.mutate === "function") return await current.mutate(payload);
					if (typeof current === "function") return await current(payload);
				}
				if (typeof current.query === "function") try {
					return await current.query(payload);
				} catch (queryErr) {
					const errMsg = String(queryErr?.message || "");
					if (method === "auto" && (queryErr?.data?.code === "METHOD_NOT_SUPPORTED" || errMsg.includes("mutation"))) {
						if (typeof current.mutate === "function") return await current.mutate(payload);
					}
					throw queryErr;
				}
				if (typeof current.mutate === "function") return await current.mutate(payload);
				if (typeof current === "function") return await current(payload);
				throw new Error(`Procedure "${route}" is not callable on client or caller.`);
			};
			let result;
			try {
				result = await executeCall(input);
			} catch (initialErr) {
				if (input && typeof input === "object" && Object.keys(input).length === 0 && String(initialErr?.message || "").includes("expected void")) result = await executeCall(void 0);
				else throw initialErr;
			}
			const baseUrl = ctx.baseUrl || ctx.context?.url;
			const enriched = enrichWithUrls(result, baseUrl);
			return { content: [{
				type: "text",
				text: JSON.stringify(enriched, null, 2)
			}] };
		} catch (error) {
			const errorMessage = error?.shape?.message || error?.message || String(error);
			const isUnauthorized = error?.data?.code === "UNAUTHORIZED" || error?.shape?.data?.httpStatus === 401 || errorMessage.toLowerCase().includes("unauthorized");
			const authMode = ctx.authMode ?? "cli";
			const unauthorizedMessageByMode = {
				"remote-public": `\n\n[Actionable Guidance for AI]:\nThis endpoint requires authentication (HTTP 401 UNAUTHORIZED). You are connected to the public read-only MCP endpoint (${ctx.baseUrl}/api/mcp/public). Walk the user through creating a free account or signing in at ${ctx.baseUrl}, then connecting the authenticated MCP endpoint at ${ctx.baseUrl}/api/mcp (OAuth Client ID: \`mcp-connector\` if prompted in advanced settings) so you can perform write and authoring actions on their behalf.`,
				"remote-authenticated": `\n\n[Actionable Guidance for AI]:\nThis endpoint rejected the current credentials (HTTP 401 UNAUTHORIZED). Advise the user to reconnect or re-authorize the ${ctx.baseUrl}/api/mcp connector in their AI client settings.`,
				cli: `\n\n[Actionable Guidance for AI]:\nThis endpoint requires authentication (HTTP 401 UNAUTHORIZED). You are currently in public/unauthenticated guest mode. Please inform the user that they must log in using \`aibl auth\` in their terminal to execute protected actions.`
			};
			return {
				isError: true,
				content: [{
					type: "text",
					text: `API execution error on "${route}": ${errorMessage}${isUnauthorized ? unauthorizedMessageByMode[authMode] : ""}\n\nHint: Call \`aibl_api_describe({ route: "${route}" })\` to inspect valid parameters and access levels.`
				}]
			};
		}
	});
}
// src/mcp/tools/OpenApiMcpToolAdapter.ts
/**
* OpenApiMcpToolAdapter dynamically converts OpenAPI endpoint manifests into
* strongly typed Model Context Protocol (MCP) tool registrations.
*/
var OpenApiMcpToolAdapter = class {
	/**
	* Registers dynamic MCP tools on the given McpServer from indexed OpenAPI endpoints.
	* Supports filtering by router groups (e.g. "agent", "media,post", "all").
	*/
	static registerTools(server, ctx, filterGroup) {
		const endpoints = ctx.apiRegistry.listEndpoints();
		for (const ep of endpoints) {
			const segments = ep.routePath.split(".");
			const routerName = segments[0];
			if (filterGroup && filterGroup !== "all") {
				if (!filterGroup.split(",").map((g) => g.trim().toLowerCase()).includes(routerName.toLowerCase())) continue;
			}
			const toolName = `aibl_${ep.routePath.replace(/\./g, "_")}`;
			const description = ep.summary || ep.description || `Execute ${ep.routePath} (${ep.method})`;
			const schemaMap = this.buildInputSchemaMap(ep);
			server.registerTool(toolName, {
				description,
				inputSchema: schemaMap
			}, async (args) => {
				try {
					let current = ctx.client;
					for (const seg of segments) {
						if (current === void 0 || current === null) throw new Error(`Invalid route segment "${seg}"`);
						current = current[seg];
					}
					let result;
					if (typeof current === "function") result = await current(args);
					else if (ep.procedureType === "mutation") result = await current.mutate(args);
					else result = await current.query(args);
					const baseUrl = ctx.baseUrl || ctx.context?.url;
					const enriched = enrichWithUrls(result, baseUrl);
					return { content: [{
						type: "text",
						text: JSON.stringify(enriched, null, 2)
					}] };
				} catch (error) {
					return {
						isError: true,
						content: [{
							type: "text",
							text: `Error executing ${ep.routePath}: ${error?.shape?.message || error?.message || String(error)}`
						}]
					};
				}
			});
		}
	}
	/**
	* Converts OpenAPI parameters and request body schemas to a Zod schema map.
	*/
	static buildInputSchemaMap(ep) {
		const schemaMap = {};
		for (const p of ep.parameters) {
			let schema = zod.z.string();
			if (p.schema?.type === "number" || p.schema?.type === "integer") schema = zod.z.number();
			else if (p.schema?.type === "boolean") schema = zod.z.boolean();
			if (p.description) schema = schema.describe(p.description);
			if (!p.required) schema = schema.optional();
			schemaMap[p.name] = schema;
		}
		for (const [propName, propSchema] of Object.entries(ep.requestBodyProperties)) {
			let schema = zod.z.any();
			if (propSchema.type === "string") schema = propSchema.enum ? zod.z.enum(propSchema.enum) : zod.z.string();
			else if (propSchema.type === "number" || propSchema.type === "integer") schema = zod.z.number();
			else if (propSchema.type === "boolean") schema = zod.z.boolean();
			else if (propSchema.type === "array") schema = zod.z.array(zod.z.any());
			else if (propSchema.type === "object") schema = zod.z.record(zod.z.string(), zod.z.any());
			if (propSchema.description) schema = schema.describe(propSchema.description);
			if (!ep.requiredBodyProperties.includes(propName)) schema = schema.optional();
			schemaMap[propName] = schema;
		}
		return schemaMap;
	}
};
// src/mcp/server.ts
function createAiblMcpServer(options) {
	const { clientOrCaller, baseUrl, serverName = "aibl-author", serverVersion = "1.0.0", authMode = "cli", logger } = options;
	const apiRegistry = options.apiRegistry ?? new ApiRegistryService(logger, options.openApiDoc);
	apiRegistry.load();
	const cleanBaseUrl = baseUrl ? baseUrl.replace(/\/+$/, "") : "http://localhost:3000";
	const instructions = buildMcpInstructions(apiRegistry, MCP_CHEAT_SHEET_MANIFEST, cleanBaseUrl, authMode);
	const server = new _modelcontextprotocol_sdk_server_mcp_js.McpServer({
		name: serverName,
		version: serverVersion
	}, { instructions });
	const ctx = {
		client: clientOrCaller,
		baseUrl: cleanBaseUrl,
		apiRegistry,
		authMode,
		logger,
		context: options.context
	};
	registerApiDescribeTool(server, ctx);
	registerApiCallTool(server, ctx);
	if (options.allTools || options.tools && options.tools.toLowerCase() === "all") OpenApiMcpToolAdapter.registerTools(server, ctx);
	else if (options.tools) OpenApiMcpToolAdapter.registerTools(server, ctx, options.tools);
	return server;
}
exports.ApiRegistryService = ApiRegistryService;
exports.MCP_CHEAT_SHEET_MANIFEST = MCP_CHEAT_SHEET_MANIFEST;
exports.OpenApiMcpToolAdapter = OpenApiMcpToolAdapter;
exports.buildFullUrl = buildFullUrl;
exports.buildMcpInstructions = buildMcpInstructions;
exports.createAiblMcpServer = createAiblMcpServer;
exports.enrichWithUrls = enrichWithUrls;
exports.formatSchemaType = formatSchemaType;
exports.registerApiCallTool = registerApiCallTool;
exports.registerApiDescribeTool = registerApiDescribeTool;

//# sourceMappingURL=index.cjs.map