import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig, type Plugin} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Serves pdf.js character maps (needed for some CJK/Hebrew PDFs) from the site itself
 * at `cmaps/`, so nothing is loaded from an outside CDN and the version always matches.
 */
function pdfjsCMaps(): Plugin {
  const dir = path.resolve(rootDir, 'node_modules/pdfjs-dist/cmaps');
  return {
    name: 'pdfjs-cmaps',
    configureServer(server) {
      server.middlewares.use('/cmaps', (req, res, next) => {
        const file = path.join(dir, path.basename((req.url ?? '').split('?')[0]));
        if (!file.endsWith('.bcmap') || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      for (const name of fs.readdirSync(dir)) {
        this.emitFile({type: 'asset', fileName: `cmaps/${name}`, source: fs.readFileSync(path.join(dir, name))});
      }
    },
  };
}

/**
 * Writes `third-party-licenses.txt` with the license text of every package that ends up in
 * the site, because minifying strips those notices from the code itself.
 */
function thirdPartyLicenses(): Plugin {
  const modules = path.resolve(rootDir, 'node_modules');
  const packageDir = (name: string, from: string): string | null => {
    for (let dir = from; dir.startsWith(rootDir); dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'node_modules', name);
      if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate;
    }
    return null;
  };
  return {
    name: 'third-party-licenses',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Tailwind's base styles are in the CSS, which has no module list
      const queue = [path.join(modules, 'tailwindcss')];
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of Object.keys(chunk.modules)) {
          const match = id.replace(/\\/g, '/').match(/^\0?(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//);
          if (match) queue.push(path.normalize(match[1]));
        }
      }
      // Prebuilt packages such as jszip carry their own dependencies inside
      const found = new Map<string, string>();
      for (let dir = queue.pop(); dir; dir = queue.pop()) {
        const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
        const key = `${pkg.name} ${pkg.version}`;
        if (found.has(key)) continue;
        const files = fs.readdirSync(dir).filter((file) => /^(licen[cs]e|notice)/i.test(file));
        const texts = files.map((file) => fs.readFileSync(path.join(dir!, file), 'utf8').trim());
        found.set(key, `${key} (${pkg.license})\n\n${texts.join('\n\n') || `License: ${pkg.license}`}`);
        for (const name of Object.keys(pkg.dependencies ?? {})) {
          const dependency = packageDir(name, dir);
          if (dependency) queue.push(dependency);
        }
      }
      const divider = `\n\n${'='.repeat(80)}\n\n`;
      this.emitFile({
        type: 'asset',
        fileName: 'third-party-licenses.txt',
        source: [...found.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, text]) => text).join(divider),
      });
    },
  };
}

/** Writes `version.json`, which open pages compare with their own version to find updates. */
function versionFile(version: string): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify({version})});
    },
  };
}

export default defineConfig(() => {
  // Build time in UTC, for example 2026.12.22.1638
  const version = new Date().toISOString().slice(0, 16).replace(/[-T]/g, '.').replace(':', '');
  return {
    // Relative paths, so the build works at a domain root and under any GitHub Pages sub-path.
    base: './',
    plugins: [react(), tailwindcss(), pdfjsCMaps(), thirdPartyLicenses(), versionFile(version)],
    define: {__APP_VERSION__: JSON.stringify(version)},
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      port: 3000,
      strictPort: true,
    },
  };
});
