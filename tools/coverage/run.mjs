import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { createInstrumenter } from 'istanbul-lib-instrument';
import libCoverage from 'istanbul-lib-coverage';
import ts from 'typescript';

const root = new URL('../../', import.meta.url);
const files = ['src/ai.ts', 'src/drills.ts', 'src/engine.ts', 'src/main.ts', 'src/session.ts'];
const runtime = new Map();
const zero = {};
const out = process.env.SALT_CROWN_COVERAGE_DIR;
for (const file of files) {
  const url = new URL(file, root);
  const instrumenter = createInstrumenter({
    esModules: true, parserPlugins: ['typescript'], compact: false,
    coverageGlobalScope: 'globalThis', coverageGlobalScopeFunc: false,
  });
  const code = instrumenter.instrumentSync(fs.readFileSync(url, 'utf8'), file);
  zero[file] = instrumenter.lastFileCoverage();
  if (out) {
    let source;
    try { source = stripTypeScriptTypes(code); }
    catch (error) {
      if (error.code !== 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX') throw error;
      const result = ts.transpileModule(code, {
        fileName: file, reportDiagnostics: true,
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
      });
      if (result.diagnostics?.some(d => d.category === ts.DiagnosticCategory.Error)) throw new Error('Unable to emit ' + file);
      source = result.outputText;
    }
    runtime.set(url.href, source);
  }
}
if (out) {
  registerHooks({
    resolve(specifier, context, next) {
      if (specifier === './style.css' && context.parentURL === new URL('src/main.ts', root).href) {
        return { url: 'data:text/javascript,', shortCircuit: true };
      }
      if (context.parentURL?.startsWith('file:') && specifier.startsWith('.') && specifier.endsWith('.js')) {
        const exact = new URL(specifier.slice(0, -3) + '.ts', context.parentURL);
        if (runtime.has(exact.href)) return next(specifier.slice(0, -3) + '.ts', context);
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (runtime.has(url)) return { format: 'module', source: runtime.get(url), shortCircuit: true };
      return next(url, context);
    },
  });
  process.on('exit', () => fs.writeFileSync(
    path.join(out, process.pid + '.json'), JSON.stringify(globalThis.__coverage__ ?? {}),
  ));
} else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'salt-crown-coverage-'));
  try {
    const run = spawnSync(process.execPath, ['--import', fileURLToPath(import.meta.url), '--test',
      'tests/engine.test.ts', 'tests/session.test.ts',
      'tests/coverage/entry.test.mjs', 'tests/coverage/drills.test.mjs'],
    { cwd: root, stdio: 'inherit', env: { ...process.env, SALT_CROWN_COVERAGE_DIR: dir } });
    if (run.error) throw run.error;
    if (run.status !== 0) throw new Error('Salt Crown tests failed.');
    const map = libCoverage.createCoverageMap(zero);
    const observed = new Set();
    for (const file of fs.readdirSync(dir)) {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      for (const name of Object.keys(raw)) {
        if (!Object.hasOwn(zero, name)) throw new Error('Unexpected source: ' + name);
        observed.add(name);
      }
      map.merge(raw);
    }
    if (observed.size !== files.length) throw new Error('Missing authored runtime observations.');
    for (const kind of ['lines', 'branches']) {
      const { covered, total } = map.getCoverageSummary()[kind];
      console.log(`First-party app ${kind}: ${covered}/${total} (${(100 * covered / total).toFixed(2)}%)`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
