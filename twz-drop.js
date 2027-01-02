/* TWZ countdown: the clock on the home page and on the TWZ page. */
(function(){
  if(window.TWZDrop) return;
  function get(){
    return fetch(SUPABASE_URL+"/rest/v1/rpc/twz_countdown", {method:"POST", headers:{"apikey":SUPABASE_KEY, "Content-Type":"application/json"}, body:"{}"})
      .then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
        if(d) d.skew = Date.parse(d.now) - Date.now();   /* trust the server's clock, not the phone's */
        return d;
      }).catch(function(){ return null; });
  }
  function counting(d){ return !!(d && !d.open && d.at); }
  function when(d){ return new Date(d.at).toLocaleString("en-GB",{timeZone:"Africa/Lagos", weekday:"long", hour:"numeric", minute:"2-digit", hour12:true}); }
  /* fills node with hours, minutes and seconds, then calls done once */
  function clock(node, d, done){
    var boxes = ["HOURS","MINS","SECS"].map(function(label){
      var b = el("span","twz-unit"), n = el("b",null,"00"); b.appendChild(n); b.appendChild(el("small",null,label)); node.appendChild(b); return n;
    });
    var timer = 0;
    function tick(){
      var left = Math.max(0, Math.ceil((Date.parse(d.at) - Date.now() - d.skew)/1000));
      [Math.floor(left/3600), Math.floor(left/60)%60, left%60].forEach(function(v,i){ boxes[i].textContent = (v<10?"0":"")+v; });
      if(!node.isConnected) return clearInterval(timer);
      if(!left){ clearInterval(timer); setTimeout(done, 1500); }
    }
    timer = setInterval(tick, 1000); tick();
  }
  window.TWZDrop = {get:get, counting:counting, when:when, clock:clock};

  var home = document.getElementById("v-home");
  if(home) get().then(function(d){
    if(!counting(d)) return;
    var a = el("a","twz-drop"); a.href = "#twz";
    var title = el("strong",null,"TWZ DROPS IN"), row = el("span","twz-clock"), sub = el("span",null,"The Wrestling Zone opens "+when(d)+" (Lagos)");
    a.appendChild(title); a.appendChild(row); a.appendChild(sub); home.insertBefore(a, home.firstChild);
    clock(row, d, function(){ get(); title.textContent = "TWZ IS LIVE"; sub.textContent = "Tap to enter The Wrestling Zone"; row.remove(); });
  });
})();
