// TypeScript kaynaklarını Node'da çalıştırmak için küçük yükleyici (derleme gerektirmez).
// Yerel modüller sahte (stub) nesnelerle değiştirilir; yalnızca saf mantık test edilir.
let ts;
try { ts = require('typescript'); } catch { ts = require(require('child_process').execSync('npm root -g').toString().trim() + '/typescript'); }
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const cache = new Map();
const mem = {}; // sahte AsyncStorage
const anyProxy = () => new Proxy(function () {}, { get: (_, k) => (k === '__esModule' ? true : anyProxy()), apply: () => anyProxy(), construct: () => anyProxy() });
const stubs = {
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => (k in mem ? mem[k] : null),
      setItem: async (k, v) => { mem[k] = String(v); },
      removeItem: async (k) => { delete mem[k]; },
    },
  },
};
function resolveFile(spec, from) {
  const base = path.resolve(path.dirname(from), spec);
  for (const c of [base, base + '.ts', base + '.tsx', base + '.json', base + '/index.ts']) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  throw new Error('çözümlenemedi: ' + spec + ' <- ' + from);
}
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} }; cache.set(file, mod);
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const req = (spec) => {
    if (stubs[spec]) return stubs[spec];
    if (spec.startsWith('.')) return load(resolveFile(spec, file));
    if (spec === 'pako') { try { return require('pako'); } catch { return require('/opt/node-tools/node_modules/pako'); } }
    return anyProxy();
  };
  new Function('module', 'exports', 'require', out)(mod, mod.exports, req);
  return mod.exports;
}
module.exports = { ROOT, load, mem, ts };
