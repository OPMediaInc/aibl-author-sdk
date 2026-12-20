import { lw as AppRouter } from "../index-BvJbc0-K.cjs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
export interface ILogger {
  debug?: (msg: string, ...args: any[]) => void;
  info?: (msg: string, ...args: any[]) => void;
  warn?: (msg: string, ...args: any[]) => void;
  error?: (msg: string, ...args: any[]) => void;
}
export type McpAuthMode = "cli" | "remote-public" | "remote-authenticated";
export interface McpServerContext {
  /**
   * Either a tRPC client (CLI remote over HTTP) or an in-memory tRPC caller (Web SSE / server).
   */
  client: any;
  baseUrl: string;
  apiRegistry: any;
  authMode?: McpAuthMode;
  logger?: ILogger;
  /**
   * Optional context metadata (e.g. CLI context config or server metadata).
   */
  context?: {
    url?: string;
    [key: string]: any;
  };
}
export interface CreateAiblMcpServerOptions {
  /**
   * Either an instantiated tRPC client or in-memory tRPC caller (e.g. createCaller(ctx)).
   */
  clientOrCaller: any;
  baseUrl?: string;
  serverName?: string;
  serverVersion?: string;
  apiRegistry?: any;
  openApiDoc?: any;
  allTools?: boolean;
  tools?: string;
  authMode?: McpAuthMode;
  logger?: ILogger;
  context?: {
    url?: string;
    [key: string]: any;
  };
}
export declare function buildFullUrl(baseUrl?: string | null, relativePath?: string | null): string | null;
export declare function enrichWithUrls<T>(target: T, baseUrl?: string | null): T;
/**
 * Derives strongly-typed dot-notation procedure paths from AppRouter.
 * e.g. "organizations.getMyOrganizations" | "iam.me" | "site.getBySlugOrId" | "agent.install.list"
 */
type ProcedureKeys<TRouter> = { [K in keyof TRouter & string]: TRouter[K] extends {
  _def: any;
} ? K : TRouter[K] extends Record<string, any> ? `${K}.${ProcedureKeys<TRouter[K]>}` : never; }[keyof TRouter & string];
export type AiblApiRoute = ProcedureKeys<AppRouter>;
export interface CheatSheetCategory {
  name: string;
  routes: AiblApiRoute[];
}
export interface CheatSheetSection {
  title: string;
  description?: string;
  categories: CheatSheetCategory[];
}
export declare const MCP_CHEAT_SHEET_MANIFEST: CheatSheetSection[];
export interface ApiParameterMeta {
  name: string;
  in: "query" | "path" | "header";
  required: boolean;
  description?: string;
  schema?: Record<string, any>;
}
export interface ApiEndpointMeta {
  routePath: string;
  restPath: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  procedureType: "query" | "mutation";
  operationId: string;
  summary?: string;
  description?: string;
  tags?: string[];
  protect: boolean;
  parameters: ApiParameterMeta[];
  requestBodyProperties: Record<string, any>;
  requiredBodyProperties: string[];
}
export interface RouterSummary {
  name: string;
  procedureCount: number;
  sampleProcedures: string[];
  subrouters: string[];
}
export interface RouterDetail {
  name: string;
  subrouter?: string;
  procedures: ApiEndpointMeta[];
  subrouters: Map<string, ApiEndpointMeta[]>;
}
/**
 * Formats an OpenAPI / JSON Schema field definition into a concise human-readable type string.
 * Properly unwraps `anyOf` / `oneOf` (e.g. Zod `.nullable()`), `enum`, `array<T>`, and `object`.
 */
export declare function formatSchemaType(schema?: Record<string, any>): string;
export declare class ApiRegistryService {
  private logger?;
  private initialDoc?;
  private endpoints;
  private routeIndex;
  private pathIndex;
  private operationIdIndex;
  private isLoaded;
  constructor(logger?: ILogger | undefined, initialDoc?: any | undefined);
  /**
   * Loads and indexes openapi.json
   */
  load(): void;
  /**
   * Find an endpoint by route & procedure or by REST path / operationId.
   */
  findEndpoint(routeOrPath: string, procedure?: string): ApiEndpointMeta | null;
  /**
   * Check if a given string is a top-level router or subrouter name.
   */
  isRouter(name: string): boolean;
  /**
   * List all top-level routers with summary counts and sample procedures.
   */
  listRouters(): RouterSummary[];
  /**
   * Find all procedures belonging to a specific router or subrouter.
   */
  findRouter(routerName: string, subrouter?: string): RouterDetail | null;
  /**
   * List all indexed endpoints.
   */
  listEndpoints(): ApiEndpointMeta[];
  /**
   * Search endpoints by keyword matching routePath, restPath, operationId, summary, description, or tags.
   */
  searchEndpoints(query: string): ApiEndpointMeta[];
  /**
   * Formats top-level router directory for `aibl api --help`.
   */
  formatTopLevelHelp(): string;
  /**
   * Formats router or subrouter procedure directory for `aibl api <router> --help`.
   */
  formatRouterHelp(routerName: string, subrouter?: string): string;
  /**
   * Format help text for a specific procedure based on OpenAPI specifications.
   */
  formatHelp(endpoint: ApiEndpointMeta): string;
  /**
   * Resolves the location of openapi.json across monorepo, SDK package root, and runtime environments.
   */
  private resolveOpenApiPath;
  /**
   * Traverses and indexes openapi.json endpoints and aliases.
   */
  private indexOpenApiDoc;
  private registerEndpointAliases;
  private deriveRoutePath;
}
/**
 * Builds dynamic, OpenAPI-inferred system instructions and API route cheat sheet
 * for the AIBL Author MCP Server.
 */
export declare function buildMcpInstructions(apiRegistry: ApiRegistryService, manifest: CheatSheetSection[], baseUrl: string, authMode?: McpAuthMode): string;
export declare function registerApiDescribeTool(server: McpServer, ctx: McpServerContext): void;
export declare function registerApiCallTool(server: McpServer, ctx: McpServerContext): void;
/**
 * OpenApiMcpToolAdapter dynamically converts OpenAPI endpoint manifests into
 * strongly typed Model Context Protocol (MCP) tool registrations.
 */
export declare class OpenApiMcpToolAdapter {
  /**
   * Registers dynamic MCP tools on the given McpServer from indexed OpenAPI endpoints.
   * Supports filtering by router groups (e.g. "agent", "media,post", "all").
   */
  static registerTools(server: McpServer, ctx: McpServerContext, filterGroup?: string): void;
  /**
   * Converts OpenAPI parameters and request body schemas to a Zod schema map.
   */
  static buildInputSchemaMap(ep: ApiEndpointMeta): Record<string, z.ZodTypeAny>;
}
export declare function createAiblMcpServer(options: CreateAiblMcpServerOptions): McpServer;
export {};