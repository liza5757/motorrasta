import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, value) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(value));
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 16_384) throw new ApiError(413, 'Request body is too large.');
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON.');
  }
}

function createApiHandler(database) {
  const getPlayer = database.prepare(`
    SELECT device_id AS deviceId, username, best_score AS bestScore,
           play_count AS plays, last_played AS lastPlayed
    FROM players
    WHERE device_id = ?
  `);

  return async (request, response, pathname, searchParams) => {
    if (request.method === 'GET' && pathname === '/api/leaderboard') {
      const sort = searchParams.get('sort') ?? 'score';
      if (sort !== 'score' && sort !== 'recent') {
        throw new ApiError(400, 'Sort must be "score" or "recent".');
      }

      const ordering = sort === 'recent'
        ? 'last_played DESC, created_at ASC, device_id ASC'
        : 'best_score DESC, created_at ASC, device_id ASC';
      const users = database.prepare(`
        SELECT ROW_NUMBER() OVER (ORDER BY ${ordering}) AS position,
               device_id AS deviceId, username, best_score AS bestScore,
               play_count AS plays, last_played AS lastPlayed
        FROM players
        ORDER BY position
      `).all();
      sendJson(response, 200, { users });
      return;
    }

    if (request.method === 'GET' && pathname === '/api/health') {
      database.prepare('SELECT 1').get();
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'POST' && pathname === '/api/rides') {
      const body = await readJsonBody(request);
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw new ApiError(400, 'Request body must be an object.');
      }

      const { deviceId, runId, username, score } = body;
      if (typeof deviceId !== 'string' || !uuidPattern.test(deviceId) ||
          typeof runId !== 'string' || !uuidPattern.test(runId)) {
        throw new ApiError(400, 'A valid device ID and ride ID are required.');
      }
      if (typeof username !== 'string' || username.trim().length < 1 ||
          username.trim().length > 24 || /[\u0000-\u001f\u007f]/.test(username)) {
        throw new ApiError(400, 'Username must be 1 to 24 characters.');
      }
      if (!Number.isSafeInteger(score) || score < 0 || score > 1_000_000_000) {
        throw new ApiError(400, 'Score must be a non-negative whole number.');
      }

      const playedAt = new Date().toISOString();
      let savedPlayer;
      let personalBest = false;
      let duplicate = false;

      database.exec('BEGIN IMMEDIATE');
      try {
        const existingRide = database.prepare(
          'SELECT device_id AS deviceId FROM rides WHERE run_id = ?'
        ).get(runId);

        if (existingRide) {
          if (existingRide.deviceId !== deviceId) {
            throw new ApiError(409, 'This ride ID has already been used.');
          }
          duplicate = true;
          savedPlayer = getPlayer.get(deviceId);
        } else {
          const previousPlayer = getPlayer.get(deviceId);
          personalBest = !previousPlayer || score > previousPlayer.bestScore;

          database.prepare(`
            INSERT INTO players (device_id, username, created_at, last_played, play_count, best_score)
            VALUES (?, ?, ?, ?, 1, ?)
            ON CONFLICT(device_id) DO UPDATE SET
              username = excluded.username,
              last_played = excluded.last_played,
              play_count = players.play_count + 1,
              best_score = MAX(players.best_score, excluded.best_score)
          `).run(deviceId, username.trim(), playedAt, playedAt, score);

          database.prepare(`
            INSERT INTO rides (run_id, device_id, score, played_at)
            VALUES (?, ?, ?, ?)
          `).run(runId, deviceId, score, playedAt);
          savedPlayer = getPlayer.get(deviceId);
        }

        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }

      sendJson(response, 200, {
        saved: true,
        duplicate,
        personalBest,
        bestScore: savedPlayer.bestScore,
        plays: savedPlayer.plays
      });
      return;
    }

    if (pathname.startsWith('/api/')) {
      throw new ApiError(404, 'API endpoint not found.');
    }

    return false;
  };
}

export function createScoreDatabase(databasePath) {
  const resolvedDatabasePath = resolve(databasePath);
  mkdirSync(dirname(resolvedDatabasePath), { recursive: true });

  const database = new DatabaseSync(resolvedDatabasePath);
  database.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS players (
      device_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_played TEXT NOT NULL,
      play_count INTEGER NOT NULL CHECK (play_count > 0),
      best_score INTEGER NOT NULL CHECK (best_score >= 0)
    );
    CREATE TABLE IF NOT EXISTS rides (
      run_id TEXT PRIMARY KEY,
      device_id TEXT NOT NULL REFERENCES players(device_id),
      score INTEGER NOT NULL CHECK (score >= 0),
      played_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rides_by_device ON rides (device_id, played_at DESC);
  `);
  return database;
}

export function createScoreApi(database) {
  const handleApi = createApiHandler(database);
  return async (request, response) => {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (!url.pathname.startsWith('/api/')) return false;

    try {
      await handleApi(request, response, url.pathname, url.searchParams);
      return true;
    } catch (error) {
      if (error instanceof ApiError) {
        sendJson(response, error.status, { error: error.message });
        return true;
      }
      throw error;
    }
  };
}

export default function scoreApiPlugin() {
  let middleware;
  const getMiddleware = () => {
    if (middleware) return middleware;

    const databasePath = process.env.MOTOR_RASTA_DB_PATH
      ? resolve(process.env.MOTOR_RASTA_DB_PATH)
      : resolve(process.cwd(), 'data', 'motor-rasta.sqlite');
    const database = createScoreDatabase(databasePath);
    const scoreApi = createScoreApi(database);
    middleware = (request, response, next) => {
      void scoreApi(request, response)
        .then(handled => {
          if (handled === false && !response.writableEnded) next();
        })
        .catch(error => {
          console.error('SQLite score API request failed.', error);
          if (!response.writableEnded) {
            sendJson(response, 500, { error: 'Unable to process the score request.' });
          }
        });
    };

    return middleware;
  };

  return {
    name: 'motor-rasta-sqlite-score-api',
    configureServer(server) {
      server.middlewares.use(getMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(getMiddleware());
    }
  };
}
