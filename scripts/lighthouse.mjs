/**
 * Lighthouse runner.
 *
 * Builds the site, serves `dist/` on a local port, audits the requested routes
 * with Lighthouse and fails when a category drops below the project budget.
 *
 * Usage:
 *   node scripts/lighthouse.mjs                 # home + key pages
 *   node scripts/lighthouse.mjs / /contacto/    # explicit routes
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';

const require = createRequire(import.meta.url);

const PORT = Number(process.env.LIGHTHOUSE_PORT ?? 4322);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUTPUT_DIR = path.resolve('reports/lighthouse');
const THRESHOLDS = { performance: 0.9, accessibility: 0.95, 'best-practices': 0.95, seo: 0.95 };
const DEFAULT_ROUTES = ['/', '/servicios/', '/contacto/', '/libro-de-reclamaciones/'];

const routes = process.argv.slice(2).filter((value) => value.startsWith('/'));
const targets = routes.length > 0 ? routes : DEFAULT_ROUTES;

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: true, ...options });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
    });
  });
}

async function findChromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;

  const { chromium } = require('playwright');
  const executablePath = chromium.executablePath();
  return executablePath;
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  console.log('› Building the site…');
  await run('npm', ['run', 'build']);

  console.log(`› Serving dist/ on ${BASE_URL}`);
  const server = spawn(
    'npx',
    ['astro', 'preview', '--port', String(PORT), '--host', '127.0.0.1'],
    { stdio: 'ignore', shell: true },
  );

  const stopServer = () => {
    if (!server.killed) server.kill();
  };
  process.on('exit', stopServer);
  process.on('SIGINT', () => {
    stopServer();
    process.exit(130);
  });

  // Wait for the preview server to answer.
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/`);
      if (response.ok) break;
    } catch {
      /* not ready yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  const lighthouseModule = require('lighthouse');
  const lighthouse = lighthouseModule.default ?? lighthouseModule;
  const chromeLauncher = require('chrome-launcher');
  const chromePath = await findChromePath();

  const chrome = await chromeLauncher.launch({
    chromePath,
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });

  const failures = [];

  try {
    for (const route of targets) {
      const url = `${BASE_URL}${route}`;
      console.log(`\n› Auditing ${url}`);

      const result = await lighthouse(
        url,
        { port: chrome.port, output: ['json', 'html'], logLevel: 'error' },
        {
          extends: 'lighthouse:default',
          settings: {
            formFactor: 'mobile',
            screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75 },
            throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 },
            onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
          },
        },
      );

      if (!result) throw new Error(`Lighthouse returned no result for ${route}`);

      const { lhr, report } = result;
      const slug = route === '/' ? 'home' : route.replace(/^\/|\/$/g, '').replace(/\//g, '-');
      const jsonPath = path.join(OUTPUT_DIR, `${slug}.json`);
      const htmlPath = path.join(OUTPUT_DIR, `${slug}.html`);
      await writeFile(jsonPath, Array.isArray(report) ? report[0] : report);
      await writeFile(htmlPath, Array.isArray(report) ? report[1] : report);

      const scores = {};
      for (const [category, threshold] of Object.entries(THRESHOLDS)) {
        const score = lhr.categories[category]?.score ?? 0;
        scores[category] = Math.round(score * 100);
        if (score < threshold) {
          failures.push(
            `${route}: ${category} ${Math.round(score * 100)} < ${Math.round(threshold * 100)}`,
          );
        }
      }

      console.log(
        `  performance ${scores.performance} · accessibility ${scores.accessibility} · best-practices ${scores['best-practices']} · seo ${scores.seo}`,
      );
      console.log(`  reports: ${path.relative(process.cwd(), htmlPath)}`);
    }
  } finally {
    chrome.kill();
    stopServer();
  }

  if (failures.length > 0) {
    console.error('\n✖ Lighthouse budget failures:');
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }

  console.log('\n✔ Lighthouse budgets met.');
  if (targets.includes('/')) {
    const homeReport = JSON.parse(await readFile(path.join(OUTPUT_DIR, 'home.json'), 'utf8'));
    const metrics = homeReport.audits;
    console.log(
      `  home LCP ${metrics['largest-contentful-paint']?.displayValue} · CLS ${metrics['cumulative-layout-shift']?.displayValue} · TBT ${metrics['total-blocking-time']?.displayValue}`,
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
