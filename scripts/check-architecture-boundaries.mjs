import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontendRoot = path.join(root, 'src');
const apiRoot = path.join(root, 'server');
const contractsRoot = path.join(root, 'packages', 'contracts');

const legacyApiImports = new Set([
  'src/lib/carteGriseWorkflow.ts',
  'src/lib/orderWorkflow.ts',
  'src/lib/partnerNetworkEngine.ts',
  'src/lib/placesService.ts',
  'src/lib/pricingEngine.ts',
  'src/types/adminPlatform.ts',
  'src/types/carteGrise.ts',
  'src/types/order.ts',
  'src/types/partnerNetwork.ts',
  'src/types/workshopListing.ts',
]);

const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts']);
const violations = [];

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function collectSourceFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(filePath);
    return sourceExtensions.has(path.extname(entry.name)) ? [filePath] : [];
  });
}

function resolveInternalImport(importer, specifier) {
  if (specifier.startsWith('@/')) {
    return path.resolve(root, specifier.slice(2));
  }
  if (specifier.startsWith('@contracts/')) {
    return path.resolve(contractsRoot, specifier.slice('@contracts/'.length));
  }
  if (specifier.startsWith('.')) {
    return path.resolve(path.dirname(importer), specifier);
  }
  return null;
}

function moduleSpecifiers(sourceFile) {
  const specifiers = new Set();
  const staticImports = /^[ \t]*(?:import|export)\s+(?:type\s+)?[\s\S]*?\bfrom\s*(['"])([^'"]+)\1\s*;?/gm;
  const sideEffectImports = /^[ \t]*import\s*(['"])([^'"]+)\1\s*;?/gm;
  const dynamicImports = /\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g;
  for (const pattern of [staticImports, sideEffectImports, dynamicImports]) {
    for (const match of sourceFile.matchAll(pattern)) specifiers.add(match[2]);
  }
  return specifiers;
}

function relativeProjectPath(absolutePath) {
  return path.relative(root, absolutePath).split(path.sep).join('/');
}

for (const sourceRoot of [frontendRoot, apiRoot, contractsRoot]) {
  for (const filePath of collectSourceFiles(sourceRoot)) {
    const source = fs.readFileSync(filePath, 'utf8');

    for (const specifier of moduleSpecifiers(source)) {
      const importedPath = resolveInternalImport(filePath, specifier);
      if (
        isWithin(contractsRoot, filePath) &&
        !specifier.startsWith('.') &&
        !specifier.startsWith('@contracts/')
      ) {
        violations.push(`${relativeProjectPath(filePath)} adds an external contracts dependency ${specifier}`);
      }

      if (!importedPath) continue;

      if (isWithin(frontendRoot, filePath) && isWithin(apiRoot, importedPath)) {
        violations.push(`${relativeProjectPath(filePath)} imports API implementation ${specifier}`);
      }

      if (isWithin(apiRoot, filePath) && isWithin(frontendRoot, importedPath)) {
        const target = relativeProjectPath(importedPath);
        if (!legacyApiImports.has(target)) {
          violations.push(`${relativeProjectPath(filePath)} adds an unapproved API-to-frontend import ${specifier}`);
        }
      }

      if (isWithin(contractsRoot, filePath) && (isWithin(frontendRoot, importedPath) || isWithin(apiRoot, importedPath))) {
        violations.push(`${relativeProjectPath(filePath)} makes contracts depend on application code ${specifier}`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Architecture boundary violations:');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exitCode = 1;
} else {
  console.log('Architecture boundaries passed (legacy API imports remain allowlisted).');
}
