/* The sky: one sphere, drawn once and never reloaded. Every page is a place the camera can stand. */
const Sky = (() => {
  const cv = document.getElementById('map'), c = cv.getContext('2d'), spark = new Image(); spark.src = 'artwork/sky/star.png';
  const still = matchMedia('(prefers-reduced-motion: reduce)'), ramp = (t,a,b) => { const u = Math.max(0,Math.min(1,(t-a)/(b-a))); return u*u*(3-2*u); };
  const FONT = "'Helvetica Neue', Helvetica, Arial, 'PingFang TC', 'PingFang SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif";
  let W = innerWidth, H = innerHeight, D = 1;
  const narrow = () => W < 900;
  /* where the camera stands: centre, radius, how visible the sky is */
  const PLACES = {
    home:() => narrow() ? {cx:.5,cy:.43,r:Math.min(W*.44,H*.3),a:1} : {cx:.5,cy:.495,r:Math.min(W*.46,H*.335),a:1},
    cat:() => narrow() ? {cx:.5,cy:.47,r:Math.min(W*.42,H*.28),a:1} : {cx:.66,cy:.495,r:Math.min(W*.46,H*.335),a:1},
    star:() => narrow() ? {cx:.5,cy:350/H,r:Math.min(W*.42,200),a:1} : {cx:.23,cy:.535,r:Math.min(W*.2116,H*.40)*.94,a:1},
    explore:() => narrow() ? {cx:.5,cy:290/H,r:W*.24,a:1} : {cx:.5,cy:.345,r:Math.min(W*.26,H*.235),a:1},
    thread:() => narrow() ? {cx:.5,cy:.36,r:Math.min(W*.42,H*.26),a:1} : {cx:.585,cy:.43,r:Math.min(W*.36,H*.345),a:1},
    away:() => ({cx:.5,cy:.5,r:Math.min(W*.46,H*.335)*.55,a:0})
  };
  const cam = {yaw:2.72,pitch:.2,cx:.5,cy:.5,r:200,a:0,zoom:1,hold:0}, S = {place:'home',focus:null,lock:false,cat:null,peek:null,hover:null,hot:null,threads:null,paused:false,zoom:1,cover:null,hide:null,lit:.2,scroll:0};
  let from = null, t = 1, dur = 1200, dive = 0, goal = null, spin = 0, calm = 0, wake = 0, time = 0, intro = 0, introDone = false, drag = null, thin = 1, cost = 6, lab = 0, mix = 0, catMix = 0, glow = .2, draw1 = 0;
  const mouse = {x:-999,y:-999,tx:-999,ty:-999,on:false,n:0};
  let nodes = new Map(), links = [], ghosts = [], draft = null, seen = [], paths = [], hooks = [], tag = null, tagFor = null, tagSpot = 0, tagSet = false, tagBox = null;
  const labels = new Map(), grow = {}, pics = {};
  const zh = s => /[㐀-鿿]/.test(s);

  /* ---- dust */
  const N = narrow() ? 4200 : 8200, dx = new Float32Array(N), dy = new Float32Array(N), dz = new Float32Array(N), da = new Float32Array(N), dr = new Float32Array(N); let cool = 0;
  (() => {
    let s = 7; const r = () => { s = (s*16807)%2147483647; return s/2147483647; }, g = () => Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.2832*r()), out = [];
    while (out.length < N) {
      const haze = out.length > N*.62, a = r()*6.2832; let lat = haze ? Math.asin(2*r()-1) : g()*(.13+.07*Math.sin(a*2+1))+.07*Math.sin(a*3);
      const clump = .5+.28*Math.sin(a*3+.6)+.22*Math.sin(a*7+lat*9); if (!haze && r() > clump) continue;
      const R = haze ? 1.04+.02*g() : .70+.36*Math.sqrt(r()), x = Math.cos(a)*Math.cos(lat)*R, y0 = Math.sin(lat)*R, z0 = Math.sin(a)*Math.cos(lat)*R;
      const y = y0*Math.cos(.52)-z0*Math.sin(.52), z = y0*Math.sin(.52)+z0*Math.cos(.52);
      out.push([x*Math.cos(.35)-y*Math.sin(.35),x*Math.sin(.35)+y*Math.cos(.35),z,(haze ? .34 : .85)*(.35+r()*r()*1.9),Math.abs(lat) < .06 && !haze ? 1 : 0,r()]);
    }
    const shuffle = l => { for (let i = l.length-1; i > 0; i--) { const j = Math.floor(r()*(i+1)); [l[i],l[j]] = [l[j],l[i]]; } return l; };
    const a = shuffle(out.filter(p => !p[4])), b = shuffle(out.filter(p => p[4])); cool = a.length;
    [...a,...b].forEach((p,i) => { dx[i] = p[0]; dy[i] = p[1]; dz[i] = p[2]; da[i] = p[3]; dr[i] = p[5]; });
  })();

  const pic = src => { if (!src) return null; if (!pics[src]) { const i = new Image(); i.onerror = () => Covers.miss(src); i.src = src; pics[src] = i; } const i = pics[src]; return i.complete && i.naturalWidth ? i : null; };
  const facing = p => [Math.atan2(p[0],-p[2]),Math.atan2(-p[1],Math.hypot(p[0],p[2]))];
  function turn(p) { const g = facing(p); while (g[0]-cam.yaw > Math.PI) g[0] -= 2*Math.PI; while (g[0]-cam.yaw < -Math.PI) g[0] += 2*Math.PI; goal = g; if (still.matches) { cam.yaw = g[0]; cam.pitch = g[1]; } }

  /* ---- what is in the sky follows the store: newcomers light up, what is gone fades */
  function sync(stagger) {
    const s = Store.s, want = new Map(Object.keys(s.stars).map(id => [id,s.stars[id].p])); if (draft) want.set(draft.id,draft.p);
    let i = 0; for (const [id,p] of want) {
      const w = draft && draft.id === id ? draft.work : Store.work(id); let n = nodes.get(id);
      if (!n) { const g = ghosts.find(x => x.id === id); n = {id,x:(g ? g.w : p)[0],y:(g ? g.w : p)[1],z:(g ? g.w : p)[2],app:0,wait:stagger ? .5+.07*i : 0}; nodes.set(id,n); }
      n.p = p; n.gone = false; n.name = w.title; n.cat = w.cat; n.lit = Math.min(1,((s.stars[id] || {}).note || '').length/170); i++;
    }
    for (const n of nodes.values()) if (!want.has(n.id)) n.gone = true;
    const all = [...s.links,...(draft ? draft.links.map(([id,why,k]) => [draft.id,id,k,why]) : [])], key = l => l[0] + '|' + l[1], old = new Map(links.map(l => [l.key,l]));
    const now = all.filter(l => want.has(l[0]) && want.has(l[1])).map((l,j) => { const o = old.get(key(l)); old.delete(key(l)); return Object.assign(o || {g:0,wait:stagger ? 1.1+.09*j : .25},{key:key(l),a:l[0],b:l[1],k:l[2],why:l[3],gone:false}); });
    links = [...now,...[...old.values()].map(l => Object.assign(l,{gone:true}))];
    if (stagger && still.matches) { nodes.forEach(n => { n.app = 1; n.wait = 0; }); links.forEach(l => { l.g = 1; l.wait = 0; }); }
  }
  const degree = () => { const g = {}; for (const l of links) if (!l.gone) { g[l.a] = (g[l.a] || 0)+1; g[l.b] = (g[l.b] || 0)+1; } return g; };

  /* ---- moving the camera */
  function go(place,o = {}) {
    const now = PLACES[place]();
    from = {cx:cam.cx,cy:cam.cy,r:cam.r,a:cam.a}; S.place = place; t = still.matches || o.cut ? 1 : 0; dur = o.dur || 1200; dive = o.dive || 0; if (t) Object.assign(cam,now);
    S.focus = o.focus || null; S.lock = !!o.lock; S.cat = o.cat || null; S.peek = null; S.hover = null; S.cover = o.cover || null; S.hot = null; S.threads = o.threads || null; S.scroll = 0; S.placed = false; draw1 = 0; S.hide = null; S.zoom = 1;
    if (o.focus !== tagFor) { tagSet = false; }
    if (o.focus && at(o.focus)) turn(at(o.focus)); else if (o.threads) { const p = [0,0,0]; o.threads.forEach(id => at(id).forEach((v,i) => p[i] += v)); turn(p); } else if (place === 'home') goal = null;
    if (!o.keepGhosts) ghosts.forEach(g => g.gone = true);
    wake = time + 1.2;
  }
  const at = id => { const n = nodes.get(id); return n ? n.p : null; };

  /* suggestions sit outside the sphere: not hers yet */
  function offer(list) {
    const p = at(S.focus); if (!p) return; const [yw,pt] = facing(p), co = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
    const spots = narrow() ? [[-1.25,-.55],[0,1.05],[1.2,-.35]] : [[-1.62,.18],[0,.98],[1.62,.18]];
    ghosts = ghosts.filter(g => !nodes.has(g.id)); ghosts.forEach(g => g.gone = !list.some(l => l.id === g.id));
    list.forEach((l,i) => { if (ghosts.some(g => g.id === l.id)) return; const [X,Y] = spots[i], Dp = -.5, Z = Dp*cp-Y*sp, y = Y*cp+Dp*sp; ghosts.push({id:l.id,name:Store.work(l.id).title,via:l.via.map(v => ({id:v,t:Store.work(v).title})),side:X,w:[X*co-Z*sy,y,X*sy+Z*co],app:0,wait:.45+.16*i,g:0}); });
  }

  /* ---- pointer */
  const hit = (x,y) => seen.filter(p => p.o > .2 && Math.hypot(p.X-x,p.Y-y) < Math.max(24,(p.half || 0))).sort((a,b) => Math.hypot(a.X-x,a.Y-y)-Math.hypot(b.X-x,b.Y-y))[0];
  let hold; const api = {};
  cv.addEventListener('pointerdown',e => { if (cam.a < .5) return; drag = {x:e.clientX,y:e.clientY,moved:false}; goal = null; try { cv.setPointerCapture(e.pointerId); } catch {} const s = hit(e.clientX,e.clientY); if (s && !S.lock && api.onhold) hold = setTimeout(() => { if (drag && !drag.moved) { drag.moved = true; api.onhold(s.id); } },560); });
  addEventListener('pointermove',e => { mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.on = e.pointerType !== 'touch' && cam.a > .5; });
  document.addEventListener('pointerleave',() => mouse.on = false);
  cv.addEventListener('pointermove',e => {
    if (!drag) { const s = hit(e.clientX,e.clientY); S.hover = s ? s.id : null; cv.style.cursor = s ? 'pointer' : 'grab'; return; }
    const x = e.clientX-drag.x, y = e.clientY-drag.y; if (!drag.moved && Math.hypot(x,y) < 6) return;
    drag.moved = true; clearTimeout(hold); cam.yaw += x*.005; cam.pitch = Math.max(-1.3,Math.min(1.3,cam.pitch+y*.005)); spin = x*.005; drag.x = e.clientX; drag.y = e.clientY; calm = 1.2; cv.style.cursor = 'grabbing';
  });
  const up = e => { clearTimeout(hold); if (!drag) return; if (!drag.moved && e.type === 'pointerup') { const s = hit(drag.x,drag.y); api.ontap && api.ontap(s ? s.id : null); } else if (S.focus && S.lock && !S.placed) { spin = 0; turn(at(S.focus)); } drag = null; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('pointerleave',() => { S.hover = null; });
  cv.addEventListener('wheel',e => { if (S.place !== 'home' && S.place !== 'cat') return; e.preventDefault(); api.zoom(S.zoom*Math.exp(-e.deltaY*.0012)); api.onzoom && api.onzoom(S.zoom); },{passive:false});

  /* ---- time */
  function step(dt) {
    const k = 1-Math.exp(-dt*3.4), q = 1-Math.exp(-dt*8); time += dt; calm = Math.max(0,calm-dt);
    if (!introDone) { intro = still.matches ? 1 : Math.min(1,intro+dt/2.4); introDone = intro === 1; }
    if (goal && !drag) { cam.yaw += (goal[0]-cam.yaw)*k; cam.pitch += (goal[1]-cam.pitch)*k; if (Math.abs(goal[0]-cam.yaw)+Math.abs(goal[1]-cam.pitch) < .002) goal = null; }
    else if (!drag) { if (spin) { cam.yaw += spin; spin *= Math.pow(.92,dt*60); if (Math.abs(spin) < .0004) spin = 0; } if (calm) wake = time; if (!S.paused && !S.focus && !S.peek && !S.threads && !still.matches && !calm && !S.hover && cam.a > .02) cam.yaw += dt*.068*Math.min(1,Math.max(0,time-wake)); }
    if (S.hover || S.focus) wake = time;
    const to = PLACES[S.place](); if (t < 1) t = Math.min(1,t+dt*1000/dur); const u = from ? ramp(t,.06,1) : 1, f = from || to;
    cam.cx = f.cx+(to.cx-f.cx)*u; cam.cy = f.cy+(to.cy-f.cy)*u; cam.r = f.r+(to.r-f.r)*u; cam.a = f.a+(to.a-f.a)*(to.a ? ramp(t,0,.5) : ramp(t,0,.6));
    cam.zoom += (S.zoom-cam.zoom)*k; cam.hold += ((S.lock && S.focus && !S.placed ? 1 : 0)-cam.hold)*(1-Math.exp(-dt*(S.placed ? 1.7 : 4)));
    mix += ((S.focus || S.threads ? 1 : 0)-mix)*k; catMix += ((S.cat ? 1 : 0)-catMix)*(still.matches ? 1 : k); glow += (S.lit-glow)*q*.5; lab += ((t < .62 && from ? 0 : 1)-lab)*q; if (t > .55) draw1 = Math.min(1,draw1+dt/1.5);
    for (const n of nodes.values()) { if (n.wait > 0) n.wait -= dt; else n.app = n.gone ? n.app-dt/.5 : Math.min(1,n.app+dt/.85); for (const i of [0,1,2]) { const a = 'xyz'[i]; n[a] += (n.p[i]-n[a])*(1-Math.exp(-dt*2.6)); } if (n.gone && n.app <= 0) nodes.delete(n.id); }
    links = links.filter(l => { if (l.wait > 0) l.wait -= dt; else l.g = l.gone ? l.g-dt/.35 : Math.min(1,l.g+dt/.9); return !(l.gone && l.g <= 0) && nodes.has(l.a) && nodes.has(l.b); });
    ghosts = ghosts.filter(g => { if (g.wait > 0 && !g.gone) g.wait -= dt; else g.app = g.gone ? g.app-dt/.4 : Math.min(1,g.app+dt/1.1); return g.app > 0 || !g.gone; });
    const fl = still.matches ? 1 : 1-Math.exp(-dt/.07); mouse.x += (mouse.tx-mouse.x)*fl; mouse.y += (mouse.ty-mouse.y)*fl; mouse.n += ((mouse.on && !drag && S.place !== 'star' ? 1 : 0)-mouse.n)*fl;
  }

  function draw() {
    cv.style.opacity = cam.a < .995 ? cam.a.toFixed(3) : ''; cv.style.visibility = cam.a < .01 ? 'hidden' : '';
    if (cam.a < .01) { seen = []; return; }
    if (cv.width !== Math.round(W*D) || cv.height !== Math.round(H*D)) { cv.width = Math.round(W*D); cv.height = Math.round(H*D); }
    c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,W,H);
    const bump = 1+dive*Math.sin(Math.PI*ramp(t,0,1)), cx = W*cam.cx, cy = H*cam.cy-S.scroll, R = cam.r*cam.zoom*bump, sy = Math.sin(cam.yaw), co = Math.cos(cam.yaw), sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
    let ox = 0, oy = 0;
    const P = (x,y,z) => { const X = x*co+z*sy, Z = z*co-x*sy, Y = y*cp-Z*sp, d = y*sp+Z*cp, s = 3.1/(3.1+d); return [cx+X*R*s+ox,cy+Y*R*s+oy,d,s,Math.max(0,Math.min(1,(1-d)/2))]; };
    const f = S.focus, fn = f && nodes.get(f); if (fn && cam.hold > .001) { const p = P(fn.x,fn.y,fn.z); ox = (cx-p[0])*cam.hold; oy = (cy-p[1])*cam.hold; }
    /* dust */
    c.globalCompositeOperation = 'lighter'; const dim = (1-.45*mix)*ramp(intro,0,.6), inn = 1-ramp(intro,0,1), zs = .8, zk = .75*Math.min(1.6,cam.zoom), near2 = 130*130, mn = mouse.n > .01;
    for (const part of [0,1]) {
      c.fillStyle = part ? '#f6e7d2' : '#bcd3df'; const a = part ? cool : 0, b = a+Math.floor((part ? N-cool : cool)/thin);
      for (let i = a; i < b; i++) {
        const e = inn ? 1+inn*(.25+1.1*dr[i]) : 1, x = dx[i]*e, y = dy[i]*e, z = dz[i]*e, X = x*co+z*sy, Z = z*co-x*sy, Y = y*cp-Z*sp, d = y*sp+Z*cp, s = 3.1/(3.1+d), n = d > 1 ? 0 : d < -1 ? 1 : (1-d)/2;
        let px = cx+X*R*s+ox, py = cy+Y*R*s+oy, o = da[i]*(.2+.8*n*n)*dim; if (px < 0 || py < 0 || px > W || py > H) continue;
        if (mn) { const mx = px-mouse.x, my = py-mouse.y, m2 = mx*mx+my*my; if (m2 < near2) { const m = Math.sqrt(m2)+.01, q = 1-m/130, w = mouse.n*q*q*(3-2*q); px += mx/m*15*w; py += my/m*15*w; o += .28*w; } }
        c.globalAlpha = o > 1 ? 1 : o; const w = zs+zk*n; c.fillRect(px,py,w,w);
      }
    }
    /* stars, before lines, so that lines know how near they are */
    const DEG = degree(), kin = f ? new Set(links.filter(l => !l.gone && (l.a === f || l.b === f)).map(l => l.a === f ? l.b : l.a)) : null, hot = S.threads && new Set(S.threads);
    seen = [...nodes.values()].map(n => { const p = P(n.x,n.y,n.z), ap = Math.max(0,n.app); let o = .22+.78*Math.pow(p[4],1.3); const base = o; if (f) o = n.id === f || kin.has(n.id) ? 1 : base*(1-.7*mix); if (hot) o = hot.has(n.id) ? 1 : base*(1-.72*mix); if (S.cat) o = n.cat === S.cat ? .45+.55*p[4] : base*.22; return {id:n.id,name:n.name,cat:n.cat,lit:n.lit,ap,X:p[0],Y:p[1],D:p[2],s:p[3],n:p[4],o:o*Math.min(1,ap*1.6)}; });
    const M = new Map(seen.map(s => [s.id,s])); paths = [];
    const arc = (A,B) => { const ra = Math.hypot(A.x,A.y,A.z), rb = Math.hypot(B.x,B.y,B.z), pts = []; for (let i = 0; i <= 22; i++) { const u = i/22, x = A.x+(B.x-A.x)*u, y = A.y+(B.y-A.y)*u, z = A.z+(B.z-A.z)*u, l = Math.hypot(x,y,z) || 1, m = ra+(rb-ra)*u; pts.push(P(x/l*m,y/l*m,z/l*m)); } return pts; };
    const trace = (pts,g) => { const n = (pts.length-1)*g, e = Math.floor(n); c.beginPath(); for (let i = 0; i <= e; i++) i ? c.lineTo(pts[i][0],pts[i][1]) : c.moveTo(pts[i][0],pts[i][1]); if (e < pts.length-1) { const w = n-e, a = pts[e], b = pts[e+1]; c.lineTo(a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w); } c.stroke(); };
    c.lineCap = 'round'; const through = new Set(S.place === 'explore' ? ghosts.filter(g => !g.gone).flatMap(g => g.via.map(v => v.id)) : []); S.through = through;
    for (const l of links) {
      const flip = f === l.b, A = nodes.get(flip ? l.b : l.a), B = nodes.get(flip ? l.a : l.b), on = f && (l.a === f || l.b === f), pts = arc(A,B), g = ramp(Math.max(0,l.g),0,1); paths.push(pts); if (g <= 0) continue;
      const n = (M.get(l.a).n+M.get(l.b).n)/2; let o = (.14+.62*n*n)*(f ? (on ? 1+.5*mix : 1-.75*mix) : 1); if (S.cat) o *= M.get(l.a).cat === S.cat || M.get(l.b).cat === S.cat ? 1 : .3; if (hot) o *= hot.has(l.a) && hot.has(l.b) ? 1.2 : 1-.7*mix; if (S.hover && !f && (l.a === S.hover || l.b === S.hover)) o = Math.max(o,.75);
      c.setLineDash([]); if (l.k !== 'guess') { c.strokeStyle = '#3fb9a4'; for (const [w,q] of [[16,.035],[8,.06]]) { c.lineWidth = w; c.globalAlpha = Math.min(1,o*q*(l.k === 'mine' ? 1.8 : 1)); trace(pts,g); } }
      c.strokeStyle = '#e6f2ee'; c.lineWidth = l.k === 'mine' ? 1.7 : l.k === 'guess' ? 1.6 : 1; c.setLineDash(l.k === 'guess' ? [.1,6] : []); c.globalAlpha = Math.min(1,o*(l.k === 'mine' ? 1 : l.k === 'guess' ? .8 : .55)); trace(pts,g);
    }
    /* a thread: one bright line through everything that shares it */
    if (S.threads) { const ns = S.threads.map(id => nodes.get(id)).filter(Boolean), n = ns.length-1; c.setLineDash([]); for (let i = 0; i < n; i++) { const g = ramp(draw1,i/n,(i+1)/n), pts = arc(ns[i],ns[i+1]); if (g <= 0) continue; c.strokeStyle = '#8fe3d3'; for (const [w,q] of [[18,.07],[7,.16],[1.6,1]]) { c.lineWidth = w; c.globalAlpha = q; trace(pts,g); } } }
    /* suggestions, outside the sphere */
    if (fn) for (const g of ghosts) { const a = P(fn.x,fn.y,fn.z), b = P(...g.w), lift = g.side ? -46 : 0, side = g.side ? 0 : 30, pts = [], ap = ramp(g.app,0,1), me = S.hot === g.id, o = ap*(S.hot && !me ? .35 : 1);  /* it leaves through the stars that are already here */
      const stops = [a]; for (const v of g.via) { const n = nodes.get(v.id); if (n && !n.gone) { const q = P(n.x,n.y,n.z); if (stops.length === 1 + g.via.indexOf(v)) stops.push(q); } } const real = stops.length-1, rest = g.via.length-real, e0 = stops[real], segs = [...stops.slice(1).map((s,i) => [stops[i],s,0]),[e0,b,1]], K = 22;
      for (const [p0,p1,bend] of segs) for (let i = pts.length ? 1 : 0; i <= K; i++) { const u = i/K, v = 4*u*(1-u)*bend; pts.push([p0[0]+(p1[0]-p0[0])*u+side*v,p0[1]+(p1[1]-p0[1])*u+lift*v,0]); }
      g.knots = g.via.slice(real).map((v,i) => ({t:v.t,at:real*K+Math.round(K*(i+1)/(rest+1))}));
      g.X = b[0]; g.Y = b[1]; g.pts = pts; g.o = o; c.strokeStyle = me ? '#8fe3d3' : '#e6f2ee'; c.lineWidth = me ? 2.2 : 1.7; c.setLineDash([.1,7]); c.globalAlpha = o*.85; trace(pts,ap); c.setLineDash([]);
      const u = Math.max(0,(ap-.7)/.3), w = (me ? 46 : 32)*u; if (u > 0) { const h = c.createRadialGradient(b[0],b[1],0,b[0],b[1],w+1); h.addColorStop(0,'rgba(170,230,222,.6)'); h.addColorStop(1,'rgba(120,200,190,0)'); c.globalAlpha = o; c.fillStyle = h; c.fillRect(b[0]-w,b[1]-w,w*2,w*2); c.fillStyle = '#fbfdfd'; c.beginPath(); c.arc(b[0],b[1],4.4*u,0,7); c.fill(); }
      g.knots.forEach(v => { const q = pts[v.at], k = Math.max(0,Math.min(1,(ap-v.at/(pts.length-1))*5)); c.globalAlpha = k*o; c.fillStyle = '#cfdedb'; c.beginPath(); c.arc(q[0],q[1],2.6,0,7); c.fill(); }); }
    for (const s of [...seen].sort((a,b) => b.D-a.D)) {
      const me = s.id === f, hov = s.id === S.hover, pop = s.ap < 1 ? 1+1.6*Math.sin(Math.PI*s.ap)*(1-s.ap*.4) : 1, r = (2.1+.55*Math.min(3,DEG[s.id] || 0)+.9*s.lit)*s.s*(hov ? 1.35 : 1)*pop*Math.min(1,s.ap*2), w = r*(me ? 9 : 6.2+1.6*s.lit); if (r <= .01) continue;
      const g = c.createRadialGradient(s.X,s.Y,0,s.X,s.Y,w); g.addColorStop(0,'rgba(226,240,246,.55)'); g.addColorStop(.3,'rgba(190,216,228,.14)'); g.addColorStop(1,'rgba(190,216,228,0)'); c.globalAlpha = s.o*(hov ? 1 : .85); c.fillStyle = g; c.fillRect(s.X-w,s.Y-w,w*2,w*2);
      c.fillStyle = '#fbfdfd'; c.globalAlpha = s.o; c.beginPath(); c.arc(s.X,s.Y,r,0,7); c.fill();
      if (introDone && s.ap > 0 && s.ap < 1) { c.strokeStyle = '#8fe3d3'; c.lineWidth = 1.2; c.globalAlpha = .7*(1-s.ap)*(1-s.ap); c.beginPath(); c.arc(s.X,s.Y,8+74*(1-Math.pow(1-s.ap,3)),0,7); c.stroke(); }
      if (me && spark.complete && spark.naturalWidth) { const h1 = cam.hold, z = ((S.lock || h1 > .05 ? 240+(160+260*glow)*h1 : 310))*(.97+.03*Math.sin(time*1.4)), lk = Math.max(h1,S.lock ? .3 : 0);
        if (lk > .02) { const h = c.createRadialGradient(s.X,s.Y,60,s.X,s.Y,300); h.addColorStop(0,'rgba(150,214,208,'+(.05+.30*glow)*lk+')'); h.addColorStop(.5,'rgba(96,170,170,'+(.02+.09*glow)*lk+')'); h.addColorStop(1,'rgba(60,130,130,0)'); c.globalAlpha = 1; c.fillStyle = h; c.fillRect(s.X-300,s.Y-300,600,600); }
        c.globalAlpha = (S.lock ? .35+.65*glow : .95)*mix*Math.min(1,s.ap); c.drawImage(spark,s.X-z/2,s.Y-z/2,z,z); }
    }
    c.globalCompositeOperation = 'source-over';
    /* covers, while one category is open */
    if (catMix > .02) for (const s of [...seen].sort((a,b) => b.D-a.D)) { if (s.cat !== (S.cat || S.lastCat) || s.id === S.hide) continue; const i = pic(Store.cover(s.id)); if (!i) continue; const want = s.id === S.peek ? (narrow() ? 120 : 148) : s.id === S.hover ? 84 : 64, g = grow[s.id] = (grow[s.id] || want)+(want-(grow[s.id] || want))*.14, z = g*(.72+.28*s.s)*catMix, q = Math.min(i.naturalWidth,i.naturalHeight); s.half = z/2;
      c.globalAlpha = catMix; c.fillStyle = '#040a0b'; c.save(); c.beginPath(); c.roundRect(s.X-z/2,s.Y-z/2,z,z,3); c.fill(); c.clip(); c.globalAlpha = (.28+.72*s.n)*catMix; c.drawImage(i,(i.naturalWidth-q)/2,(i.naturalHeight-q)/2,q,q,s.X-z/2,s.Y-z/2,z,z); c.restore(); }
    if (S.cat) S.lastCat = S.cat;
    c.globalAlpha = 1; if (tag && f && !S.lock) placeTag(M.get(f)); names(f,kin,hot,DEG);
  }

  /* the big name takes whichever corner round the star has no lines in it */
  function placeTag(s) {
    if (!s || narrow()) { tagBox = null; return; }
    const w = tag.offsetWidth, h = tag.offsetHeight, spots = [[46,30],[46,-h-34],[-w-46,30],[-w-46,-h-34]];
    const price = ([x,y]) => { const a = s.X+x-10, b = s.Y+y-10, e = a+w+20, g = b+h+20; let n = a < 24 || e > W-24 || b < 84 || g > H-150 ? 40 : 0; for (const q of paths) for (const p of q) if (p[0] > a && p[0] < e && p[1] > b && p[1] < g) n++; for (const o of seen) if (o.id !== s.id && o.X > a && o.X < e && o.Y > b && o.Y < g) n += 3; return n; };
    const set = !goal || Math.abs(goal[0]-cam.yaw)+Math.abs(goal[1]-cam.pitch) < .35; if (tagFor !== s.id || (set && !tagSet)) { let low = 1e9; spots.forEach((q,i) => { const n = price(q); if (n < low) { low = n; tagSpot = i; } }); tagFor = s.id; tagSet = set; }
    const q = spots[tagSpot], X = Math.max(20,Math.min(W-w-20,Math.round(s.X+q[0]))), Y = Math.round(s.Y+q[1]); tagBox = [X-8,Y-8,X+w+8,Y+h+8]; tag.style.transform = 'translate(' + X + 'px,' + Y + 'px)'; tag.dataset.set = tagSet && cam.a > .5 ? '1' : '';
  }

  function names(f,kin,hot,DEG) {
    const boxes = [], soft = []; c.textBaseline = 'middle'; c.shadowColor = '#030607'; c.shadowBlur = 8; const alive = new Set();
    if (f && !S.lock && tagBox) boxes.push(tagBox);
    if (S.lock && f && !S.placed && S.cover) { const [w,h,u] = S.cover, x = W*cam.cx, y = H*cam.cy-S.scroll; boxes.push([x-w/2-6,y-h/2-6,x+w/2+6,y+h/2+u]); }
    for (const s of seen) { const r = s.half || 9; boxes.push([s.X-r,s.Y-r,s.X+r,s.Y+r]); }
    for (const q of paths) for (const p of q) if (p[2] < .25) soft.push([p[0]-2,p[1]-2,p[0]+2,p[1]+2]);
    const wide = S.place === 'star' && !narrow() ? W*.47 : W, text = (str,x,y,o,col) => { c.globalAlpha = o; c.fillStyle = col; c.fillText(str,x,y); };
    for (const s of [...seen].sort((a,b) => (b.id === S.hover)-(a.id === S.hover)||b.n*2+(DEG[b.id] || 0)*.2-a.n*2-(DEG[a.id] || 0)*.2)) {
      const hov = s.id === S.hover, link = f && S.lock && S.place === 'star' ? links.find(l => !l.gone && ((l.a === f && l.b === s.id) || (l.b === f && l.a === s.id))) : null, why = link && !S.placed ? (link.k === 'guess' ? 'Suggested' : link.why.length > 30 ? (link.k === 'mine' ? 'My memory' : 'Fact') : link.why) : '';
      if (s.id === f && !S.placed) continue; let o = hov ? 1 : f ? (s.id === f || kin.has(s.id) || S.through.has(s.id) ? (S.place === 'explore' && !S.through.has(s.id) ? .55 : 1) : 0) : hot ? (hot.has(s.id) ? 1 : 0) : S.cat ? (s.cat === S.cat ? .35+.65*s.n : 0) : Math.max(0,Math.min(1,(s.n-.52)*4.2)); o *= Math.min(1,s.ap); if (o < .04) continue;
      c.font = (s.id === f ? '500 ' : '400 ')+'15px ' + FONT; const w = Math.max(c.measureText(s.name).width,why ? c.measureText(why).width : 0), h = why ? 40 : 18, y1 = why ? 32 : 24, cl = x => S.lock ? Math.max(16,Math.min(wide-16-w,x)) : x;
      const spots = why ? [[cl(s.X-w/2),s.Y+y1],[cl(s.X-w/2),s.Y-y1],[s.X+16,s.Y],[s.X-16-w,s.Y],[cl(s.X-8),s.Y-y1],[cl(s.X-8),s.Y+y1],[cl(s.X+8-w),s.Y-y1],[cl(s.X+8-w),s.Y+y1]] : s.half ? [[s.X-w/2,s.Y+s.half+16],[s.X+s.half+12,s.Y],[s.X-s.half-12-w,s.Y],[s.X-w/2,s.Y-s.half-16]] : [[s.X+16,s.Y],[s.X-16-w,s.Y],[s.X-w/2,s.Y+24],[s.X-w/2,s.Y-24],[s.X+12,s.Y+17],[s.X-12-w,s.Y+17],[s.X+12,s.Y-17],[s.X-12-w,s.Y-17]];
      const L = labels.get(s.id) || {i:-1,o:0}, order = [...spots.keys()]; if (L.i >= 0 && L.n === spots.length) order.unshift(L.i); let got = -1, box;
      for (const strict of [true,false]) { if (got >= 0 || (!strict && !(kin && kin.has(s.id)) && !s.half && !(hot && hot.has(s.id)))) break; for (const i of order) { const [x,y] = spots[i], b = [x-4,y-h/2,x+w+4,y+h/2]; if (b[0] < 12 || b[2] > wide-12 || b[1] < 70 || (strict ? boxes.concat(soft) : boxes).some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; got = i; box = b; break; } }
      if (got >= 0 && got !== L.i) { if (L.o > .3 && L.i >= 0 && L.n === spots.length) got = -1; else L.i = got; } L.n = spots.length; L.o += ((got >= 0 ? 1 : 0)-L.o)*(still.matches ? 1 : .16); labels.set(s.id,L); alive.add(s.id); if (L.i < 0 || L.i >= spots.length || L.o < .03) continue; if (box) boxes.push(box);
      const [x,y] = spots[L.i]; text(s.name,x,why ? y-10 : y,o*L.o*lab,'#eef4f2'); if (why) text(why,x,y+11,o*L.o*lab,'#A2ADAB');
    }
    for (const id of labels.keys()) if (!alive.has(id)) labels.delete(id);
    for (const g of ghosts) { if (!g.pts) continue; const k = Math.max(0,(g.app-.75)*4)*g.o; c.font = '500 15px ' + FONT; const w = c.measureText(g.name).width, x = Math.max(14,Math.min(W-14-w,g.X-w/2)); text(g.name,g.side ? x : g.X+16,g.side ? g.Y+26 : g.Y,k,'#eef4f2');
      c.font = '400 13px ' + FONT; g.knots.forEach((v,i) => { const q = g.pts[v.at], vw = c.measureText(v.t).width; if (!narrow()) text(v.t,g.side ? q[0]-vw/2 : q[0]+12,g.side ? q[1]-16-(i%2)*2 : q[1],k,'#A2ADAB'); }); }
    c.shadowBlur = 0; c.globalAlpha = 1;
  }

  const size = () => { W = innerWidth; H = innerHeight; D = Math.min(2,devicePixelRatio || 1); }; addEventListener('resize',size); size();
  let last = 0; function loop(ms) { requestAnimationFrame(loop); if (document.hidden) { last = ms; return; } const dt = Math.min(.05,(ms-last)/1000 || .016); last = ms; step(dt); const a = performance.now(); draw(); if (cam.a > .5) { cost = cost*.92+(performance.now()-a)*.08; thin = cost > 9 ? Math.min(4,thin+.04) : cost < 6 ? Math.max(1,thin-.01) : thin; } [...hooks].forEach(h => h(dt)); }
  return Object.assign(api,{
    S,cam,sync,go,offer,turn:id => turn(at(id)),still,ramp,narrow,hooks,
    start() { Object.assign(cam,PLACES[S.place]()); t = 1; if (goal) { cam.yaw = goal[0]; cam.pitch = goal[1]; } requestAnimationFrame(loop); },
    zoom(z) { S.zoom = Math.max(.6,Math.min(2.2,z)); },
    home() { goal = [2.72+Math.round((cam.yaw-2.72)/6.28318)*6.28318,.2]; S.zoom = 1; },
    setTag(el) { tag = el; tagSet = false; }, pos(id) { const s = seen.find(x => x.id === id); return s ? {x:s.X,y:s.Y,half:s.half || 0} : null; }, ghost(id) { const g = ghosts.find(x => x.id === id); return g ? {x:g.X,y:g.Y} : null; },
    draft(d) { draft = d; sync(); }, get flying() { return t < 1; }, tap:(x,y) => { const s = hit(x,y); api.ontap && api.ontap(s ? s.id : null); }
  });
})();
