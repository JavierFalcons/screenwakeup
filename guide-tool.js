/* The on/off button inside the guides: a real wake lock, plus the small floating bar on Chrome and Edge for computers.
   Everything else (timers, clock, Safari's mini window) stays in the full tool, one link away. */
(function(){
var box = document.getElementById('swuTool'), btn = document.getElementById('swuToolBtn');
if(!box || !btn) return;
if(!('wakeLock' in navigator)){ btn.addEventListener('click', function(){ location.href = box.dataset.full; }); return; }   // old browser: the full tool has a fallback
var title = document.getElementById('swuToolT'), note = document.getElementById('swuToolS'), off = [title.textContent, note.textContent];
var on = false, lock = null, win = null, winLock = null, since = 0, tick = 0, d = box.dataset;
var PWR = btn.innerHTML, canFloat = 'documentPictureInPicture' in window;
function track(n, p){ try{ if(window.gtag) gtag('event', n, p || {}); }catch(_){} }
function ask(nav, done){ try{ nav.wakeLock.request('screen').then(done).catch(function(){ done(null); }); }catch(_){ done(null); } }
function hold(){
  if(!on || lock || document.visibilityState !== 'visible') return;
  ask(navigator, function(l){
    if(!on){ if(l) l.release(); return; }
    if(!l){ if(!win){ set(false); note.textContent = d.lost; } return; }   // battery saver, usually
    lock = l; l.addEventListener('release', function(){ if(lock === l) lock = null; });
  });
}
function paint(){
  box.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on));
  title.textContent = on ? d.on : off[0];
  note.textContent = on ? (win ? d.float : d.keep) : off[1];
  bar();
}
function set(v){
  if(v === on) return;
  on = v;
  if(on){ since = Date.now(); hold(); track('activate_wakelock', { duration_min:0, place:'guide' }); }
  else {
    track('deactivate_wakelock', { session_sec:Math.floor((Date.now() - since) / 1000), place:'guide' });
    [lock, winLock].forEach(function(l){ if(l) l.release().catch(function(){}); }); lock = winLock = null;
  }
  paint();
}
/* Same little bar as the main page */
var CSS = 'html,body{margin:0;height:100%;background:#1E2A78;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}.bar{height:100%;display:flex;align-items:center;gap:10px;padding:0 8px 0 14px;box-sizing:border-box;color:#fff}'
  + '.dot{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35)}.on .dot{background:#34C759;box-shadow:0 0 0 4px rgba(52,199,89,.28)}.t{flex:1;font-weight:700;font-size:20px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}'
  + 'button{width:38px;height:38px;border:0;border-radius:50%;padding:0;cursor:pointer;display:grid;place-items:center;background:#4A58C8}.on button{background:#34C759}svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round}';
function bar(){
  if(!win) return;
  var b = win.document.querySelector('.bar'); if(!b) return;
  b.classList.toggle('on', on);
  var s = Math.floor((Date.now() - since) / 1000), two = function(n){ return String(n).padStart(2, '0'); };
  b.querySelector('.t').textContent = on ? (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60) : 'Off';
  if(on && !winLock){ winLock = 1; ask(win.navigator, function(l){ if(!on || !win){ if(l) l.release(); winLock = null; return; } winLock = l; if(l) l.addEventListener('release', function(){ winLock = null; }); }); }
}
function float(){
  documentPictureInPicture.requestWindow({ width:240, height:56 }).then(function(w){
    win = w; w.document.title = 'ScreenWakeUp';
    var st = w.document.createElement('style'); st.textContent = CSS; w.document.head.appendChild(st);
    w.document.body.innerHTML = '<div class="bar"><span class="dot"></span><span class="t"></span><button type="button" aria-label="Power">' + PWR + '</button></div>';
    w.document.querySelector('button').addEventListener('click', function(){ set(!on); });
    w.addEventListener('pagehide', function(){ w.clearInterval(tick); win = null; winLock = null; paint(); hold(); });
    tick = w.setInterval(bar, 1000); paint(); track('pip_enter', { mode:'document', place:'guide' });
  }).catch(function(){});
}
btn.addEventListener('click', function(){ set(!on); if(on && canFloat && !win) float(); else if(!on && win) win.close(); });
document.addEventListener('visibilitychange', hold);
})();
