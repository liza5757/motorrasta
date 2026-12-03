# Deploy Motor Rasta

This project includes a production Node.js server. It serves the game and SQLite score API from the same origin, so the leaderboard works alongside the game.

## Before you start

- A GitHub account and a hosting account.
- Node.js 22.13 or newer. This is required for the built-in `node:sqlite` module.

## 1. Project repository

The project is published at [github.com/liza5757/motorrasta](https://github.com/liza5757/motorrasta). Future code changes can be pushed from the project folder:

```sh
git add .
git commit -m "Describe your change"
git push
```

## 2. Deploy on cPanel with Node.js support

The hosting provider must enable cPanel's **Setup Node.js App** (or **Application Manager**) and offer Node.js 22.13 or newer. Ask the provider to confirm that the account can run `node:sqlite` and that the app can write to a persistent directory. If Node applications are unavailable, static upload will not support the SQLite leaderboard; use a Node-capable plan or VPS instead.

### Create the game subdomain

1. In cPanel, open **Domains** and create `game.liza5757.com`.
2. Confirm its DNS points to this hosting account. If DNS is managed elsewhere, add the DNS record your hosting provider specifies.
3. Enable SSL/AutoSSL for the subdomain before sharing it publicly.

### Clone the GitHub repository

1. In cPanel, open **Git Version Control** and choose **Create**.
2. Enable **Clone a Repository** and enter `https://github.com/liza5757/motorrasta.git`.
3. Set the repository path to `game` in your home directory (for example, `/home/CPANEL_USER/game`). Do not put it in `public_html`; the Node application serves the website, and the SQLite database should not be exposed as a public file.
4. Finish cloning the repository's `main` branch.

The repository is public. If you later make it private, configure an SSH deploy key in cPanel rather than putting a GitHub password or token in the URL.

You can also upload the provided `game.zip` instead of cloning: upload it to your cPanel home directory and extract it there. It contains a top-level `game/` folder. This upload method does not create a Git checkout, so use Git Version Control if you want to update the server directly from GitHub later.

### Configure the Node application

1. Open **Setup Node.js App** or **Application Manager**, and create an application.
2. Select Node.js **22.13 or newer** and production mode.
3. Set the application root to `game`.
4. Set the application URL to `game.liza5757.com` at `/`.
5. Set the startup file to `server/production.mjs`.
6. Add the environment variable `MOTOR_RASTA_DB_PATH` with an absolute path outside the repository and web root, for example `/home/CPANEL_USER/motor-rasta-data/motor-rasta.sqlite`. Replace `CPANEL_USER` with the cPanel account's actual home-directory name.
7. Save/create the application. cPanel should provide the app's `PORT` environment variable; do not hardcode a port.

### Install, build, and start

In cPanel **Terminal** (or SSH), run the following, replacing the example home path with the actual one:

```sh
cd ~/game
mkdir -p ~/motor-rasta-data
npm ci
npm run build
```

In the Node application page, run **Restart**. If the panel has a **Run NPM Install** action instead, use it to install the dependencies, then run `npm run build` in Terminal and restart the app.

The SQLite file is stored in `~/motor-rasta-data`, outside the Git checkout. Keep this directory when updating the code and include it in your hosting backups. The directory must be writable by the cPanel account running the Node app.

### Verify the live site

- Visit `https://game.liza5757.com/` and confirm the game loads.
- Visit `https://game.liza5757.com/api/health`; a healthy app responds with `{"ok":true}`.
- Finish a ride and confirm its score appears in the leaderboard.
- Test from another browser/device to confirm both use the same server leaderboard.

### Update after a code change

1. Commit and push your changes to the GitHub `main` branch.
2. In cPanel **Git Version Control**, use **Update from Remote** for the repository.
3. In Terminal, run `cd ~/game && npm ci && npm run build`.
4. Restart the Node application in cPanel.

Do not delete `~/motor-rasta-data` when updating the app; that directory contains leaderboard scores.

## 3. Alternative: deploy on Render

The included `render.yaml` configures a Render web service and persistent disk. This is an alternative if the cPanel account does not support Node.js 22.13 or the built-in SQLite module. Render hosting and its persistent disk may be paid resources; review current pricing before creating them.

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the `liza5757/motorrasta` GitHub repository.
3. Review the service and its 1 GB persistent disk mounted at `/var/data`.
4. Confirm creation and wait for the first deploy to finish.
5. Open the `onrender.com` URL shown on the Render service page.

The Blueprint sets `MOTOR_RASTA_DB_PATH=/var/data/motor-rasta.sqlite`. Keep the persistent disk attached; deleting it deletes saved scores.

### Check the live game

- Open the service URL and finish a ride. Its score should appear in the leaderboard.
- Open `/api/health` after the service URL. A healthy service responds with `{"ok":true}`.
- Open the game on another browser/device using the same service URL to see the shared leaderboard. Each browser/device has its own saved rider name.

## Local production test

```sh
npm ci
npm run build
npm start
```

Then open `http://localhost:3000`. To use another local port, set `PORT`; to use another database file, set `MOTOR_RASTA_DB_PATH`.
