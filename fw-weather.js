/* WRESTLING BUZZ FREE WORLD: real-world weather.
   If it is raining outside in real life, it rains in the game, the same way day and night follow your real clock.
   - In Buzz City it uses the weather where YOU are (your device location, or a guess from your time zone).
   - When you fly abroad it uses the real weather in that city (Lagos, Johannesburg, London, Dubai, New York, Tokyo).
   Weather data: Open-Meteo (free, no key). It drives FWLife.setWeather(), so the rain, clouds and sky from fw-life.js are reused. */
(function(){
"use strict";
var KEY = "wb_fw_wx", LOC_KEY = "wb_fw_wx_loc", EVERY = 10*60*1000, URL = "https://api.open-meteo.com/v1/forecast";
var S = null, say = null, timer = 0, watch = 0, lastZone = "?", lastSaid = "", cache = {}, here = null, busy = false, info = {where:"", code:null, mode:"cloudy", real:false};

/* each destination city, by the time zone the travel file reports */
var CITY = {"Africa/Lagos":[6.5244,3.3792,"Lagos"], "Africa/Johannesburg":[-26.2041,28.0473,"Johannesburg"], "Europe/London":[51.5074,-0.1278,"London"],
  "Asia/Dubai":[25.2048,55.2708,"Dubai"], "America/New_York":[40.7128,-74.006,"New York"], "Asia/Tokyo":[35.6762,139.6503,"Tokyo"]};
/* a rough guess for home if the player does not share their location: the main city of their time zone */
var TZ = {"Africa/Lagos":[6.5244,3.3792], "Africa/Accra":[5.6037,-0.187], "Africa/Nairobi":[-1.2921,36.8219], "Africa/Cairo":[30.0444,31.2357], "Africa/Johannesburg":[-26.2041,28.0473],
  "Europe/London":[51.5074,-0.1278], "Europe/Paris":[48.8566,2.3522], "Europe/Berlin":[52.52,13.405], "Europe/Madrid":[40.4168,-3.7038], "Europe/Rome":[41.9028,12.4964],
  "America/New_York":[40.7128,-74.006], "America/Chicago":[41.8781,-87.6298], "America/Denver":[39.7392,-104.9903], "America/Los_Angeles":[34.0522,-118.2437], "America/Toronto":[43.6532,-79.3832],
  "America/Sao_Paulo":[-23.5505,-46.6333], "America/Mexico_City":[19.4326,-99.1332], "Asia/Dubai":[25.2048,55.2708], "Asia/Kolkata":[28.6139,77.209], "Asia/Karachi":[24.8607,67.0011],
  "Asia/Dhaka":[23.8103,90.4125], "Asia/Bangkok":[13.7563,100.5018], "Asia/Singapore":[1.3521,103.8198], "Asia/Manila":[14.5995,120.9842], "Asia/Shanghai":[31.2304,121.4737],
  "Asia/Tokyo":[35.6762,139.6503], "Asia/Seoul":[37.5665,126.978], "Australia/Sydney":[-33.8688,151.2093], "Pacific/Auckland":[-36.8485,174.7633]};

function store(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){} return null; }
function mode(){ var m = store(KEY); return m === "manual" ? "manual" : "real"; }    /* real weather is the default */

/* Open-Meteo weather codes -> the three skies fw-life.js can draw */
function skyFor(code, precip, cloud){
  if(precip >= 0.1) return "rain";
  if(code >= 51 && code <= 67) return "rain";            /* drizzle, rain, freezing rain */
  if(code >= 80 && code <= 82) return "rain";            /* rain showers */
  if(code >= 95) return "rain";                          /* thunderstorm */
  if(code >= 71 && code <= 77 || code === 85 || code === 86) return "cloudy";   /* snow: no snow sky yet, so overcast */
  if(code === 45 || code === 48 || code === 3) return "cloudy";
  if(code === 2 || cloud >= 70) return "cloudy";
  return "clear";
}

function where(){                                         /* [lat, lon, label] for wherever the player is right now */
  var z = window.FWTravel && window.FWTravel.zone ? window.FWTravel.zone() : null;
  if(z && CITY[z]) return {key:z, lat:CITY[z][0], lon:CITY[z][1], label:CITY[z][2]};
  if(here) return {key:"home", lat:here[0], lon:here[1], label:"your location"};
  var tz = ""; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone; }catch(e){}
  if(TZ[tz]) return {key:"tz:"+tz, lat:TZ[tz][0], lon:TZ[tz][1], label:tz.split("/").pop().replace(/_/g, " ")};
  return null;
}

function apply(sky, label, code){
  info.where = label; info.code = code; info.mode = sky; info.real = true;
  try{ if(window.FWLife && window.FWLife.weather() !== sky) window.FWLife.setWeather(sky); }catch(e){}
  if(S && say && lastSaid !== label + sky){ lastSaid = label + sky; try{ say(sky === "rain" ? "RAINING IN " + label.toUpperCase() + " RIGHT NOW" : sky === "cloudy" ? "OVERCAST IN " + label.toUpperCase() : "CLEAR SKIES IN " + label.toUpperCase()); }catch(e){} }
}

function refresh(force){
  if(mode() !== "real" || !S || busy) return; var w = where(); if(!w) return;
  var c = cache[w.key]; if(c && !force && Date.now() - c.t < EVERY){ apply(c.sky, w.label, c.code); return; }
  busy = true;
  var u = URL + "?latitude=" + w.lat.toFixed(3) + "&longitude=" + w.lon.toFixed(3) + "&current=weather_code,precipitation,cloud_cover&timezone=auto";
  var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function(){ if(ctl) ctl.abort(); }, 8000);
  fetch(u, ctl ? {signal:ctl.signal} : undefined).then(function(r){ return r.json(); }).then(function(j){
    clearTimeout(to); busy = false; var n = j && j.current; if(!n) return;
    var sky = skyFor(n.weather_code, n.precipitation || 0, n.cloud_cover || 0); cache[w.key] = {t:Date.now(), sky:sky, code:n.weather_code};
    if(mode() === "real" && S) apply(sky, w.label, n.weather_code);
  }).catch(function(){ clearTimeout(to); busy = false; /* offline: leave the sky as it is */ });
}

function locate(){                                         /* ask once; remembered on this device only, rounded to about a kilometre */
  var v = store(LOC_KEY); if(v){ try{ var a = JSON.parse(v); if(a && a.length === 2) here = a; }catch(e){} }
  if(here || store(LOC_KEY + "_no") || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(function(p){ here = [Math.round(p.coords.latitude*100)/100, Math.round(p.coords.longitude*100)/100]; store(LOC_KEY, JSON.stringify(here)); refresh(true); },
    function(){ store(LOC_KEY + "_no", "1"); }, {maximumAge:3600000, timeout:8000});
}

function start(s, o){
  stop(); S = s; say = o && o.say || null; lastSaid = ""; lastZone = "?"; locate();
  if(mode() === "real") refresh(true);
  timer = setInterval(function(){ refresh(false); }, EVERY);
  watch = setInterval(function(){                          /* flew somewhere new: switch to that city's real weather straight away */
    var z = window.FWTravel && window.FWTravel.zone ? String(window.FWTravel.zone()) : "home"; if(z !== lastZone){ lastZone = z; refresh(true); } }, 1500);
}
function stop(){ clearInterval(timer); clearInterval(watch); timer = watch = 0; S = null; busy = false; }

/* the settings menu: "real" follows the real world, anything else is the old manual choice */
function setMode(m){
  if(m === "real"){ store(KEY, "real"); refresh(true); return; }
  store(KEY, "manual"); info.real = false;
  try{ if(window.FWLife) window.FWLife.setWeather(m); }catch(e){}
}

window.FWWeather = {start:start, stop:stop, setMode:setMode, mode:mode, refresh:function(){ refresh(true); }, info:function(){ return info; }, skyFor:skyFor};
})();
