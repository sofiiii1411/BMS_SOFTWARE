import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = process.cwd();
const tmpOutDir = path.join(rootDir, '.standalone_tmp');

async function run() {
  await build({
    root: rootDir,
    plugins: [react()],
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      outDir: tmpOutDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      minify: 'esbuild',
      lib: {
        entry: path.join(rootDir, 'src', 'main.tsx'),
        name: 'SentinelAiX3D',
        formats: ['iife'],
        fileName: () => 'bundle.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  const jsFiles = fs.readdirSync(tmpOutDir).filter((f) => f.endsWith('.js'));
  const cssFiles = fs.readdirSync(tmpOutDir).filter((f) => f.endsWith('.css'));

  const jsCode = jsFiles
    .map((f) => fs.readFileSync(path.join(tmpOutDir, f), 'utf8'))
    .join('\n')
    .replace(/<\/script>/gi, '<\\/script>');
  const cssCode = cssFiles
    .map((f) => fs.readFileSync(path.join(tmpOutDir, f), 'utf8'))
    .join('\n')
    .replace(/<\/style>/gi, '<\\/style>');

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SENTINEL AI-X — 3D Commercial Architectural Twin &amp; BMS</title>
    <style>
${cssCode}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
${jsCode}
    </script>
  </body>
</html>
`;

  const outHtmlPath = path.join(rootDir, 'sentinel_ai_x_3d_website.html');
  fs.writeFileSync(outHtmlPath, html, 'utf8');
  fs.rmSync(tmpOutDir, { recursive: true, force: true });
  console.log(`Generated standalone 3D website: ${outHtmlPath} (${(html.length / 1024).toFixed(1)} KB)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

