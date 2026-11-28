#!/usr/bin/env node
/**
 * MudanzaFlow — Script de inicio automático
 * 1. Comprueba dependencias del servidor (raíz) y del frontend; instala las que falten.
 * 2. Comprueba si el frontend necesita compilarse y genera frontend/dist si falta o hay cambios.
 * 3. Arranca el servidor web / API REST en http://localhost:3001 y abre el navegador.
 *
 * Opciones CLI:
 *   --no-open      No abre el navegador automáticamente al arrancar
 *   --rebuild      Fuerza la recompilación del frontend aunque dist exista
 *   --check-only   Solo comprueba/instala dependencias y compila el frontend, sin arrancar el servidor
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const net = require('net');
const { spawn, spawnSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const PORT = Number(process.env.PORT) || 3001;
const URL = `http://localhost:${PORT}`;

const args = new Set(process.argv.slice(2));
const NO_OPEN = args.has('--no-open') || process.env.NO_OPEN === '1';
const FORCE_REBUILD = args.has('--rebuild');
const CHECK_ONLY = args.has('--check-only');
const IS_WIN = process.platform === 'win32';

function logStep(step, message) {
  console.log(`\n[${step}] ${message}`);
}

function logOk(message) {
  console.log(`  ✓ ${message}`);
}

function logInfo(message) {
  console.log(`  → ${message}`);
}

function logWarn(message) {
  console.warn(`  ! ${message}`);
}

function logErr(message) {
  console.error(`  ✗ ${message}`);
}

/**
 * Verifica que todas las librerías declaradas en package.json existan en node_modules
 */
function checkPackageDependencies(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    return { ok: true, missing: [], total: 0 };
  }

  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
  const allDeps = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {})
  };
  const depNames = Object.keys(allDeps);
  const nodeModulesDir = path.join(projectDir, 'node_modules');

  if (!fs.existsSync(nodeModulesDir)) {
    return { ok: false, missing: depNames, total: depNames.length };
  }

  const missing = depNames.filter((depName) => {
    const depPkgPath = path.join(nodeModulesDir, ...depName.split('/'), 'package.json');
    return !fs.existsSync(depPkgPath);
  });

  return { ok: missing.length === 0, missing, total: depNames.length };
}

function runNpm(npmArgs, cwd) {
  const result = IS_WIN
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `npm ${npmArgs.join(' ')}`], {
        cwd,
        stdio: 'inherit'
      })
    : spawnSync('npm', npmArgs, {
        cwd,
        stdio: 'inherit'
      });

  if (result.error) {
    throw new Error(`No se pudo ejecutar npm ${npmArgs.join(' ')}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`npm ${npmArgs.join(' ')} terminó con código de salida ${result.status}`);
  }
}

function ensureDependencies(label, projectDir) {
  const status = checkPackageDependencies(projectDir);
  if (status.ok) {
    logOk(`${label}: todas las librerías (${status.total}) están instaladas.`);
    return false;
  }

  const preview =
    status.missing.length <= 5
      ? status.missing.join(', ')
      : `${status.missing.slice(0, 5).join(', ')} y ${status.missing.length - 5} más`;
  logWarn(`${label}: faltan ${status.missing.length} librería(s) (${preview}).`);
  logInfo(`Instalando dependencias en ${path.relative(ROOT_DIR, projectDir) || 'raíz del proyecto'}...`);
  runNpm(['install'], projectDir);

  const after = checkPackageDependencies(projectDir);
  if (!after.ok) {
    throw new Error(
      `${label}: tras ejecutar npm install siguen faltando librerías (${after.missing.join(', ')}).`
    );
  }
  logOk(`${label}: librerías instaladas correctamente.`);
  return true;
}

/**
 * Obtiene la fecha de modificación más reciente de forma recursiva en una ruta
 */
function getLatestMtimeMs(targetPath) {
  if (!fs.existsSync(targetPath)) return 0;
  const stat = fs.statSync(targetPath);
  if (!stat.isDirectory()) return stat.mtimeMs;

  let latest = stat.mtimeMs;
  const entries = fs.readdirSync(targetPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const childLatest = getLatestMtimeMs(path.join(targetPath, entry.name));
    if (childLatest > latest) latest = childLatest;
  }
  return latest;
}

function needsFrontendBuild() {
  if (FORCE_REBUILD) return { needed: true, reason: 'recompilación forzada (--rebuild)' };

  const distIndex = path.join(FRONTEND_DIR, 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) {
    return { needed: true, reason: 'no existe frontend/dist/index.html' };
  }

  const distMtime = fs.statSync(distIndex).mtimeMs;
  const watchedPaths = [
    path.join(FRONTEND_DIR, 'src'),
    path.join(FRONTEND_DIR, 'index.html'),
    path.join(FRONTEND_DIR, 'package.json'),
    path.join(FRONTEND_DIR, 'tailwind.config.js'),
    path.join(FRONTEND_DIR, 'vite.config.js'),
    path.join(FRONTEND_DIR, 'postcss.config.js')
  ];

  const latestSourceMtime = watchedPaths.reduce((max, p) => Math.max(max, getLatestMtimeMs(p)), 0);
  if (latestSourceMtime > distMtime) {
    return { needed: true, reason: 'se detectaron cambios en el código fuente del frontend' };
  }

  return { needed: false, reason: '' };
}

function checkHealth() {
  return new Promise((resolve) => {
    const req = http.get(`${URL}/api/health`, { timeout: 1200 }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ ok: res.statusCode === 200 && json.service === 'MudanzaFlow API', data: json });
        } catch {
          resolve({ ok: false });
        }
      });
    });
    req.on('error', () => resolve({ ok: false }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false });
    });
  });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', () => resolve(false))
      .once('listening', () => {
        tester.once('close', () => resolve(true)).close();
      })
      .listen(port);
  });
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await checkHealth();
    if (res.ok) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function openBrowser(url) {
  if (NO_OPEN) return;
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    } else {
      spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  } catch (err) {
    logWarn(`No se pudo abrir el navegador automáticamente (${err.message}). Abre manualmente: ${url}`);
  }
}

async function main() {
  console.log('======================================================');
  console.log('  MudanzaFlow — Inicio Automático y Comprobación');
  console.log('======================================================');
  logInfo(`Node.js detectado: ${process.version}`);

  // 1. Comprobar e instalar librerías necesarias
  logStep('1/3', 'Comprobando librerías del servidor y del frontend...');
  ensureDependencies('Backend (raíz)', ROOT_DIR);
  ensureDependencies('Frontend (React + Vite)', FRONTEND_DIR);

  // 2. Comprobar / compilar frontend de producción
  logStep('2/3', 'Comprobando compilación del frontend...');
  const buildCheck = needsFrontendBuild();
  if (buildCheck.needed) {
    logInfo(`Compilando frontend (${buildCheck.reason})...`);
    runNpm(['run', 'build'], FRONTEND_DIR);
    logOk('Frontend compilado correctamente en frontend/dist.');
  } else {
    logOk('Frontend ya compilado y actualizado en frontend/dist.');
  }

  if (CHECK_ONLY) {
    logOk('Modo --check-only finalizado correctamente.');
    return;
  }

  // 3. Arrancar el endpoint web
  logStep('3/3', `Iniciando endpoint web en ${URL}...`);

  const alreadyRunning = await checkHealth();
  if (alreadyRunning.ok) {
    logOk(`MudanzaFlow ya está en ejecución en ${URL}`);
    openBrowser(URL);
    return;
  }

  const portFree = await isPortFree(PORT);
  if (!portFree) {
    throw new Error(
      `El puerto ${PORT} ya está ocupado por otro programa. Cierra ese proceso o ejecuta con PORT=3002.`
    );
  }

  const serverProcess = spawn(process.execPath, [path.join(ROOT_DIR, 'server.js')], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(PORT) }
  });

  const shutdown = (signal) => {
    if (!serverProcess.killed) {
      serverProcess.kill(signal);
    }
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  serverProcess.on('exit', (code) => {
    process.exit(code ?? 0);
  });

  const healthy = await waitForHealth(15000);
  if (healthy) {
    console.log('');
    logOk(`Aplicación lista en: ${URL}`);
    logInfo('Pulsa Ctrl+C en esta ventana para detener el servidor.');
    openBrowser(URL);
  } else {
    logWarn(`El servidor tardó en responder en ${URL}/api/health. Revisa los mensajes anteriores.`);
  }
}

main().catch((err) => {
  console.log('');
  logErr(err.message || err);
  process.exit(1);
});
