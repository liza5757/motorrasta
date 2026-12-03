# Motor Rasta

## Run the game

Use Node.js 22.13 or newer, then run:

```sh
npm install
npm run dev
```

The development server provides the game and its SQLite score API. Ride scores are saved when a ride ends. A random browser/device ID and rider name are kept in that browser's local storage; the username can be changed on the start screen.

The SQLite database is created at `data/motor-rasta.sqlite`. The leaderboard lists each device once, ordered by best score or recent activity, and shows its play count. The database is local to the server; devices share a leaderboard only when they use the same hosted server.

To preview a production build, run `npm run build` and then `npm run preview`. The SQLite API is available in both the development and preview servers.

## Run the production server

```sh
npm ci
npm run build
npm start
```

The production server serves the built game and SQLite API together. For public hosting and persistent leaderboard data, follow [DEPLOY.md](./DEPLOY.md).
