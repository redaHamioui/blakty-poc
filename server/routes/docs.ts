/**
 * Local OpenAPI / Swagger UI documentation route mounting.
 */
import type { Express } from "express";
import { mountOpenApiDocs } from "../openapiDocs.ts";

export function mountDocsRoutes(app: Express, isProd: boolean) {
  mountOpenApiDocs(app, !isProd);
}
