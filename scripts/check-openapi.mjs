import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const specPath = path.join(root, 'packages/contracts/openapi.json');
const serverDir = path.join(root, 'server');
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const httpMethods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace']);
const errors = [];

if (spec.openapi !== '3.1.0') errors.push(`Expected OpenAPI 3.1.0, got ${spec.openapi ?? 'missing'}`);
if (!spec.info?.title || !spec.info?.version || !spec.paths) errors.push('Missing required OpenAPI info or paths');

function resolvePointer(reference) {
  if (!reference.startsWith('#/')) return undefined;
  return reference.slice(2).split('/').map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce((value, part) => value?.[part], spec);
}

function inspectRefs(value, location = 'document') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectRefs(item, `${location}[${index}]`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  if (typeof value.$ref === 'string' && !resolvePointer(value.$ref)) {
    errors.push(`Unresolved reference ${value.$ref} at ${location}`);
  }
  for (const [key, child] of Object.entries(value)) inspectRefs(child, `${location}.${key}`);
}

function collectServerRoutes(directory) {
  const routes = new Set();
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      for (const route of collectServerRoutes(filePath)) routes.add(route);
    } else if (/\.(?:ts|js|mjs)$/.test(entry.name)) {
      const source = fs.readFileSync(filePath, 'utf8');
      const routePattern = /\bapp\.(get|post|put|patch|delete|options|head)\s*\(\s*(['"])(\/[^'"]*)\2/g;
      for (const match of source.matchAll(routePattern)) {
        const routePath = match[3].replace(/:([A-Za-z0-9_]+)/g, '{$1}');
        if (!routePath.startsWith('/api-docs')) routes.add(`${match[1].toLowerCase()} ${routePath}`);
      }
    }
  }
  return routes;
}

function pathParameterNames(routePath) {
  return [...routePath.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
}

const actualRoutes = collectServerRoutes(serverDir);
const documentedRoutes = new Set();
const operationIds = new Set();
for (const [routePath, pathItem] of Object.entries(spec.paths ?? {})) {
  for (const [method, operation] of Object.entries(pathItem)) {
    if (!httpMethods.has(method)) continue;
    const route = `${method} ${routePath}`;
    documentedRoutes.add(route);
    if (!operation.operationId) errors.push(`${route} is missing operationId`);
    else if (operationIds.has(operation.operationId)) errors.push(`Duplicate operationId ${operation.operationId}`);
    else operationIds.add(operation.operationId);
    if (!operation.responses || !Object.keys(operation.responses).some((status) => /^[2-5]\d\d$/.test(status) || status === 'default')) {
      errors.push(`${route} is missing responses`);
    }
    if (operation.responses && !operation.responses.default) errors.push(`${route} is missing the standard default error response`);
    for (const requirement of operation.security ?? []) {
      for (const scheme of Object.keys(requirement)) {
        if (!spec.components?.securitySchemes?.[scheme]) errors.push(`${route} references unknown security scheme ${scheme}`);
      }
    }
    const declaredPathParams = new Set(
      (operation.parameters ?? [])
        .map((parameter) => parameter.$ref ? resolvePointer(parameter.$ref) : parameter)
        .filter((parameter) => parameter?.in === 'path')
        .map((parameter) => parameter.name)
    );
    for (const name of pathParameterNames(routePath)) {
      if (!declaredPathParams.has(name)) errors.push(`${route} is missing path parameter ${name}`);
    }
    for (const name of declaredPathParams) {
      if (!pathParameterNames(routePath).includes(name)) errors.push(`${route} declares unused path parameter ${name}`);
    }
  }
}

for (const route of actualRoutes) {
  if (!documentedRoutes.has(route)) errors.push(`Route missing from OpenAPI: ${route}`);
}
for (const route of documentedRoutes) {
  if (!actualRoutes.has(route)) errors.push(`OpenAPI operation missing from server: ${route}`);
}
inspectRefs(spec);

// ---- DTO <-> TypeScript contract parity check (#11) ----
function extractTsInterfaceProps(filePath, typeName, visited = new Set()) {
  if (visited.has(typeName)) return new Set();
  visited.add(typeName);
  const src = fs.readFileSync(filePath, 'utf8');
  const declRe = new RegExp(
    `export\\s+(?:interface|type)\\s+${typeName}(?:\\s+extends\\s+([A-Za-z0-9_,\\s]+))?(?:\\s*=)?\\s*\\{`
  );
  const match = src.match(declRe);
  if (!match) return null;

  const props = new Set();
  if (match[1]) {
    for (const baseName of match[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      const baseProps = extractTsInterfaceProps(filePath, baseName, visited);
      if (baseProps) {
        for (const p of baseProps) props.add(p);
      }
    }
  }

  let idx = match.index + match[0].length;
  let depth = 1;
  let body = '';
  while (idx < src.length && depth > 0) {
    const ch = src[idx];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    if (depth > 0) body += ch;
    idx += 1;
  }

  let innerDepth = 0;
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (
      innerDepth === 0 &&
      trimmed &&
      !trimmed.startsWith('//') &&
      !trimmed.startsWith('*') &&
      !trimmed.startsWith('/*')
    ) {
      const propMatch = trimmed.match(/^([A-Za-z0-9_]+)\??\s*:/);
      if (propMatch) props.add(propMatch[1]);
    }
    for (const ch of line) {
      if (ch === '{') innerDepth += 1;
      else if (ch === '}') innerDepth -= 1;
    }
  }
  return props;
}

const dtoContractPairs = [
  { schema: 'ApiErrorResponse', file: 'packages/contracts/http.ts', type: 'ApiErrorResponse' },
  { schema: 'AdminAccountDto', file: 'packages/contracts/types/adminPlatform.ts', type: 'AdminAccountRecord' },
  { schema: 'AdminOrderDto', file: 'packages/contracts/types/adminPlatform.ts', type: 'ServerOrderRecord' },
  { schema: 'ServerAuditDto', file: 'packages/contracts/types/adminPlatform.ts', type: 'ServerAuditEntry' },
  {
    schema: 'NetworkOrderDto',
    file: 'packages/contracts/types/partnerNetwork.ts',
    type: 'NetworkOrderRecord',
    allowedTsOnly: ['handoffPinHash', 'handoffPinSalt'], // Redacted from API responses
  },
  { schema: 'PartnerDto', file: 'packages/contracts/types/partnerNetwork.ts', type: 'PartnerRecord' },
  { schema: 'DispatchOfferDto', file: 'packages/contracts/types/partnerNetwork.ts', type: 'DispatchOfferRecord' },
  { schema: 'CommissionLedgerEntryDto', file: 'packages/contracts/types/partnerNetwork.ts', type: 'CommissionLedgerEntry' },
  { schema: 'PartnerReviewDto', file: 'packages/contracts/types/partnerNetwork.ts', type: 'PartnerReviewRecord' },
  { schema: 'GeoPoint', file: 'packages/contracts/types/partnerNetwork.ts', type: 'GeoPoint' },
  { schema: 'CarteGriseDossierDto', file: 'packages/contracts/types/carteGrise.ts', type: 'CarteGriseDossier' },
  {
    schema: 'UserDto',
    file: 'src/lib/adminApiClient.ts',
    type: 'AuthUser',
    allowedOaOnly: ['partnerId'], // Optional partnerId only used by partner network auth
  },
  { schema: 'UserDto', file: 'src/lib/partnerApiClient.ts', type: 'NetworkAuthUser' },
  { schema: 'FileUploadRequest', file: 'src/lib/carteGriseApiClient.ts', type: 'FileUploadPayload' },
];

for (const pair of dtoContractPairs) {
  const oaPropsObj = spec.components?.schemas?.[pair.schema]?.properties;
  if (!oaPropsObj) {
    errors.push(`OpenAPI schema missing or has no properties: ${pair.schema}`);
    continue;
  }
  const tsProps = extractTsInterfaceProps(path.join(root, pair.file), pair.type);
  if (!tsProps) {
    errors.push(`TypeScript contract not found: ${pair.type} in ${pair.file}`);
    continue;
  }
  const oaProps = new Set(Object.keys(oaPropsObj));
  const allowedOaOnly = new Set(pair.allowedOaOnly ?? []);
  const allowedTsOnly = new Set(pair.allowedTsOnly ?? []);

  for (const prop of oaProps) {
    if (!tsProps.has(prop) && !allowedOaOnly.has(prop)) {
      errors.push(`DTO drift (${pair.schema} -> ${pair.type}): OpenAPI property "${prop}" missing in ${pair.file}`);
    }
  }
  for (const prop of tsProps) {
    if (!oaProps.has(prop) && !allowedTsOnly.has(prop)) {
      errors.push(`DTO drift (${pair.type} -> ${pair.schema}): TS property "${prop}" missing in OpenAPI schema ${pair.schema}`);
    }
  }
}

if (errors.length) {
  console.error(`OpenAPI check failed (${errors.length}):\n- ${errors.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    `OpenAPI 3.1 OK: ${documentedRoutes.size} operations match server routes; ${dtoContractPairs.length} DTO/TS contracts aligned; local references resolve.`
  );
}
