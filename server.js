/* Wrestling Buzz Free World multiplayer server (Colyseus 0.15).
   Start with:  npm start     Needs Node 18 or newer. */
"use strict";
const http = require("http");
const express = require("express");
const { Server } = require("colyseus");
const { WebSocketTransport } = require("@colyseus/ws-transport");
const { FreeWorldRoom } = require("./room.js");

const PORT = Number(process.env.PORT) || 2567;      /* Render gives the port in PORT */
const app = express();
app.get("/", function(req, res){ res.type("text").send("Wrestling Buzz Free World server is running."); });
app.get("/health", function(req, res){ res.json({ok: true, time: Date.now()}); });

const server = http.createServer(app);
const gameServer = new Server({ transport: new WebSocketTransport({ server: server }) });
gameServer.define("freeworld", FreeWorldRoom);
gameServer.listen(PORT).then(function(){ console.log("Free World server listening on port "+PORT); });

/* Render's free plan puts a server to sleep after 15 quiet minutes. Render tells us our own public address in
   RENDER_EXTERNAL_URL, so we visit it every 10 minutes to stay awake. Set KEEP_AWAKE=0 to turn this off. */
if(process.env.RENDER_EXTERNAL_URL && process.env.KEEP_AWAKE !== "0"){
  setInterval(function(){ fetch(process.env.RENDER_EXTERNAL_URL+"/health").catch(function(){}); }, 10*60*1000);
}
process.on("unhandledRejection", function(e){ console.error("unhandled", e); });
process.on("uncaughtException", function(e){ console.error("uncaught", e); });
