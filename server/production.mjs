import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createScoreApi, createScoreDatabase } from './score-api.mjs';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const distDirectory = resolve(projectRoot, 'dist');
const indexPath = resolve(distDirectory, 'index.html');
if (!existsSync(indexPath)) {
  throw new Error('Production files are missing. Run "npm run build" before starting the server.');
}

const databasePath = process.env.MOTOR_RASTA_DB_PATH
  ? resolve(process.env.MOTOR_RASTA_DB_PATH)
  : resolve(projectRoot, 'data', 'motor-rasta.sqlite');
const database = createScoreDatabase(databasePath);
const scoreApi = createScoreApi(database);

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp']
]);

function sendText(response, status, message) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.end(message);
}

async function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  if (await scoreApi(request, response)) return;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendText(response, 405, 'Method not allowed.');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendText(response, 400, 'Invalid URL path.');
    return;
  }

  let filePath = resolve(distDirectory, `.${pathname}`);
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${sep}`)) {
    sendText(response, 403, 'Forbidden.');
    return;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = resolve(filePath, 'index.html');
  }

  if (!existsSync(filePath)) {
    if (pathname.startsWith('/assets/') || extname(pathname)) {
      sendText(response, 404, 'Not found.');
      return;
    }
    filePath = indexPath;
  }

  const stats = statSync(filePath);
  if (!stats.isFile()) {
    sendText(response, 404, 'Not found.');
    return;
  }

  response.statusCode = 200;
  response.setHeader('Content-Type', contentTypes.get(extname(filePath)) ?? 'application/octet-stream');
  response.setHeader('Content-Length', stats.size);
  response.setHeader('Last-Modified', stats.mtime.toUTCString());
  response.setHeader(
    'Cache-Control',
    pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
  );
  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', error => {
    console.error('Unable to serve a production file.', error);
    if (!response.headersSent) sendText(response, 500, 'Unable to load the requested file.');
    else response.destroy(error);
  });
  stream.pipe(response);
}

const server = createServer((request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('X-Frame-Options', 'DENY');

  void handleRequest(request, response).catch(error => {
    console.error('Production request failed.', error);
    if (!response.headersSent) {
      response.statusCode = 500;
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.end(JSON.stringify({ error: 'Internal server error.' }));
    } else {
      response.destroy(error);
    }
  });
});

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be a valid TCP port.');
}

server.listen(port, '0.0.0.0', () => {
  console.log(`Motor Rasta is listening on port ${port}.`);
  console.log(`SQLite database: ${databasePath}`);
});

function stopServer() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
