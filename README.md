# Wrestling Buzz Free World: multiplayer server

This is the server that lets players see each other in Free World.

## Put it online (about 10 minutes, free)

1. **GitHub**: go to github.com, sign in, tap **New repository**, name it `wb-freeworld-server`, then **Upload files**
   and add everything from this folder (`server.js`, `room.js`, `fw-core.js`, `package.json`, `render.yaml`, `.gitignore`).
   Do not upload a `node_modules` folder.
2. **Render**: go to render.com and sign in with GitHub. Tap **New +**, then **Web Service**, and pick your repo.
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: **Free**
   Tap **Create Web Service**. (Or use **New + > Blueprint**, which reads `render.yaml` for you.)
3. Wait for **Live**. Open the address Render shows, like `https://wb-freeworld.onrender.com`.
   You should see: "Wrestling Buzz Free World server is running."
4. **Switch it on in the game**: in `freeworld.js` change
   `var FW_SERVER = "";`
   to
   `var FW_SERVER = "wss://wb-freeworld.onrender.com";`
   (use your own address, and `wss://` instead of `https://`). Redeploy the website.

No settings are needed. It already knows your Supabase address and key. You can override them with the
environment variables `SUPABASE_URL` and `SUPABASE_KEY`.

## How it behaves
- Only logged-in players can join (guests see "Log in to see other players").
- One sign-in per account: signing in on a second device disconnects the first.
- Players who stay idle for 2.5 minutes are disconnected and reconnect when they come back.
- Up to 40 players per room (change with `MAX_PLAYERS`); a new room opens when one is full.
- Outfits and the active car are read from your Supabase `fw_me` function using the player's own login.
- The server keeps itself awake on Render's free plan (set `KEEP_AWAKE=0` to turn that off).
  The first connection after a deploy can still take up to a minute.

## Keep `fw-core.js` in sync
The server uses the same `fw-core.js` as the website (for parking bays and car types).
If you change that file on the website, copy the new one here too.
