# Pickletown (online 1v1)

Keyboard pickleball with offline play against bots and online 1v1 with a friend via a 4-letter room code.

```
server.js        the game server (serves the game + pairs two players, nothing else)
package.json     tells the host to install the one dependency (ws)
public/index.html  the whole game in one file
render.yaml      optional one-click config for Render.com
```

## Try it on your own computer first (5 minutes)

1. Install Node.js (version 18 or newer) from https://nodejs.org (choose "LTS").
2. Open a terminal in this folder and run:
   `npm install`
   `npm start`
3. Open http://localhost:3000 in two browser tabs (or two windows).
4. In tab 1: Play online -> Create room. Copy the 4-letter code.
5. In tab 2: Play online -> type the code -> Join. The match starts.

## Put it on the internet (free, about 15 minutes)

1. Make a free GitHub account at https://github.com.
2. Click the "+" at the top right -> New repository. Name it `pickletown`, keep it Public, click Create.
3. On the new repo page click "uploading an existing file". Drag in everything from this folder
   (`server.js`, `package.json`, `render.yaml`, `.gitignore`, and the `public` folder with `index.html` inside it).
   Click "Commit changes". Check the repo now shows `public/index.html`.
4. Make a free account at https://render.com (sign up with GitHub is easiest).
5. In Render: New + -> Web Service -> pick your `pickletown` repo -> Connect.
   Use these settings: Runtime `Node`, Build Command `npm install`, Start Command `npm start`, Instance type `Free`.
   Click Create Web Service.
6. Wait for the build to say "Live". Render shows your link, like `https://pickletown.onrender.com`.
7. Open the link. Send it to a friend. One of you clicks Play online -> Create room, the other joins with the code.

Notes
- On Render's free plan the server sleeps after 15 minutes with nobody connected, and the first visit after that takes about a minute to wake up. Matches in progress keep it awake.
- Online matches are 1v1 singles, with no slow-motion (it would favour one side). The host's computer runs the match, so the host has the lowest lag.
- Offline play (bots, levels, unlocks, tutorial) works exactly as before on the same page. Level unlocks are saved per browser.
- To update the game later, replace `public/index.html` in the GitHub repo. Render redeploys automatically.
