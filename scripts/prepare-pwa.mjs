import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const publicDir = path.resolve(process.cwd(), 'public');
const baseUrl = (process.env.EXPO_BASE_URL || '').replace(/\/+$/, '');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// 1. Copy public PWA assets (manifest, service worker, apple-touch-icon, icons)
copyRecursive(publicDir, distDir);

// 2. Write .nojekyll so GitHub Pages serves `_expo/` without Jekyll filtering
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

// 3. Patch dist/index.html with full iPhone Safari PWA meta tags, safe-area styling, and SW registration
const indexPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  throw new Error(`Missing ${indexPath}. Run expo export --platform web first.`);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Ensure viewport includes viewport-fit=cover for iPhone notch/Dynamic Island standalone mode
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

// Rewrite root-absolute asset links if Expo did not prefix baseUrl
if (baseUrl) {
  html = html.replace(/href="\/(?!\/)/g, (m) =>
    m.includes(baseUrl) ? m : `href="${baseUrl}/`
  );
  html = html.replace(/src="\/(?!\/)/g, (m) =>
    m.includes(baseUrl) ? m : `src="${baseUrl}/`
  );
  // Deduplicate if baseUrl was already prefixed by Expo
  const doublePrefix = `${baseUrl}${baseUrl}/`;
  while (html.includes(doublePrefix)) {
    html = html.replaceAll(doublePrefix, `${baseUrl}/`);
  }
}

const pwaHeadTags = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="IELTS Studio" />
    <meta name="application-name" content="IELTS Studio" />
    <meta name="theme-color" content="#1E2A5E" />
    <meta name="description" content="Interactive IELTS Speaking & Writing preparation coach inspired by IELTS Flex, Stimuler AI, and Cambridge Write & Improve." />
    <link rel="manifest" href="${baseUrl}/manifest.json" />
    <link rel="apple-touch-icon" sizes="180x180" href="${baseUrl}/apple-touch-icon.png" />
    <style id="ios-pwa-safe-area">
      html, body {
        background-color: #1E2A5E;
        overscroll-behavior-y: none;
        -webkit-tap-highlight-color: transparent;
      }
      #root {
        padding-top: env(safe-area-inset-top);
        padding-bottom: env(safe-area-inset-bottom);
        box-sizing: border-box;
      }
    </style>
`;

if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `${pwaHeadTags}  </head>`);
}

const swRegisterScript = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('${baseUrl}/sw.js').catch(function () {});
      });
    }
  </script>
`;

if (!html.includes('serviceWorker')) {
  html = html.replace('</body>', `${swRegisterScript}</body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');
// SPA fallback for GitHub Pages
fs.writeFileSync(path.join(distDir, '404.html'), html, 'utf8');

// 4. Verify font/asset URLs inside generated web JS bundle work under baseUrl
if (baseUrl) {
  const jsDir = path.join(distDir, '_expo', 'static', 'js', 'web');
  if (fs.existsSync(jsDir)) {
    for (const file of fs.readdirSync(jsDir)) {
      if (!file.endsWith('.js')) continue;
      const fullPath = path.join(jsDir, file);
      let js = fs.readFileSync(fullPath, 'utf8');
      // Patch any unprefixed "/assets/" asset URIs if Expo emitted root-relative paths
      const before = js;
      js = js.replaceAll('"/assets/', `"${baseUrl}/assets/`);
      js = js.replaceAll(`"${baseUrl}${baseUrl}/assets/`, `"${baseUrl}/assets/`);
      if (js !== before) {
        fs.writeFileSync(fullPath, js, 'utf8');
        console.log(`Patched subpath asset URIs in ${file}`);
      }
    }
  }
}

console.log(`PWA build prepared in ${distDir} (baseUrl="${baseUrl || '/'}")`);
