import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

const serverEntry = path.resolve(process.cwd(), 'server.ts');

function runProdBoot(envOverrides: Record<string, string>) {
  const cleanEnv: NodeJS.ProcessEnv = {
    PATH: process.env.PATH,
    NODE_ENV: 'production',
    DOTENV_CONFIG_PATH: '/dev/null',
    ...envOverrides,
  };
  return spawnSync(process.execPath, ['--import', 'tsx', serverEntry], {
    env: cleanEnv,
    encoding: 'utf8',
    timeout: 8000,
  });
}

test('prod boot fails fast when SESSION_SECRET is missing', () => {
  const res = runProdBoot({
    SESSION_SECRET: '',
    ADMIN_PASSCODE: 'StrongAdminPass!2026',
    RETENTION_KYC_DAYS: '30',
  });
  assert.notEqual(res.status, 0);
  const output = `${res.stdout}\n${res.stderr}`;
  assert.match(output, /SESSION_SECRET/);
});

test('prod boot fails fast when ADMIN_PASSCODE is missing', () => {
  const res = runProdBoot({
    SESSION_SECRET: 'prod-session-secret-0123456789abcdef',
    ADMIN_PASSCODE: '',
    RETENTION_KYC_DAYS: '30',
  });
  assert.notEqual(res.status, 0);
  const output = `${res.stdout}\n${res.stderr}`;
  assert.match(output, /ADMIN_PASSCODE/);
});

test('prod boot fails fast when RETENTION_KYC_DAYS is missing', () => {
  const res = runProdBoot({
    SESSION_SECRET: 'prod-session-secret-0123456789abcdef',
    ADMIN_PASSCODE: 'StrongAdminPass!2026',
    RETENTION_KYC_DAYS: '',
  });
  assert.notEqual(res.status, 0);
  const output = `${res.stdout}\n${res.stderr}`;
  assert.match(output, /RETENTION_KYC_DAYS/);
});
