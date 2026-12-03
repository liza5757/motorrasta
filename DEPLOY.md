# Publish Motor Rasta on Render

This project includes a production Node.js server and a Render Blueprint. The server hosts the built game and SQLite score API on the same origin. A persistent disk keeps leaderboard scores across deploys and restarts.

## Before you start

- A GitHub account and a Render account.
- Node.js 22.13 or newer for local testing.
- The Render service and persistent disk are paid resources. Review the current price shown in Render before creating them.

## 1. Project repository

The project is published at [github.com/liza5757/motorrasta](https://github.com/liza5757/motorrasta). To publish future updates from your local project folder, run:

```sh
git add .
git commit -m "Prepare Motor Rasta for deployment"
git push
```

If Git reports that your local branch has no upstream the first time, run `git push -u origin main`.

## 2. Deploy using the Blueprint

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the `liza5757/motorrasta` GitHub repository.
3. Review the resources from `render.yaml`. The service uses a paid Starter plan and creates a 1 GB persistent disk mounted at `/var/data`.
4. Confirm creation and wait for the first deploy to finish.
5. Open the `onrender.com` URL shown on the Render service page.

The Blueprint sets `MOTOR_RASTA_DB_PATH=/var/data/motor-rasta.sqlite`, so the leaderboard database stays on the persistent disk. Keep that disk attached; deleting it deletes saved scores.

## 3. Check the live game

- Open the service URL and finish a ride. Its score should appear in the leaderboard.
- Open `/api/health` after the service URL. A healthy service responds with `{"ok":true}`.
- Open the game on another browser/device using the same service URL to see the shared leaderboard. Each browser/device has its own saved rider name.

## Update the live game

After changing the code, commit and push the changes to GitHub. Render will build and deploy the updated version.

## Local production test

```sh
npm ci
npm run build
npm start
```

Then open `http://localhost:3000`. To use another local port, set `PORT`; to use another database file, set `MOTOR_RASTA_DB_PATH`.
