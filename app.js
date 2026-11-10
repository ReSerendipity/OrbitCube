'use strict';
/* ================= 常量（几何/调色板源自视频实测，见 docs/01 与 evidence/slots_ordered.json） ================= */
const DW = 1202, DH = 1080;
const BG = '#f8f5ec', INK = '#2b2b28', RING_COL = '#a7a195', BODY = '#f0f0ee', SEAM = '#c9c9c6';
const COLORS = { U:'#f4b943', R:'#ee8331', F:'#346d4d', D:'#fffffd', L:'#db342e', B:'#15448a' };
const SHADE = { U:1.0, R:1.0, F:0.82, L:0.86, B:0.90, D:0.72 };
const FACES = ['U','R','F','D','L','B'];
const SLOTS = {
  U: [[869.7,443.4],[901.8,462.2],[928.3,486.9],[837.5,462.2],[869.8,475.3],[895.7,494.4],[811.4,486.9],[843.4,494.2],[869.9,509.5]],
  R: [[956.8,536.9],[934.5,561.2],[908.3,576.0],[960.7,576.3],[932.5,596.3],[902.4,608.1],[965.5,609.4],[933.1,627.8],[898.6,637.9]],
  F: [[782.5,537.1],[805.1,561.1],[831.3,576.2],[770.2,567.3],[796.6,590.1],[825.4,604.6],[773.9,609.3],[806.4,627.6],[840.7,638.0]],
  D: [[869.7,673.8],[895.7,689.2],[928.0,696.5],[843.6,689.2],[869.8,708.1],[902.0,721.2],[811.4,696.5],[837.4,721.0],[869.6,740.0]],
  L: [[775.4,431.8],[741.2,442.5],[708.6,461.0],[765.6,463.7],[736.2,476.8],[708.8,498.3],[765.8,493.9],[739.6,508.9],[717.3,533.3]],
  B: [[964.1,432.4],[1000.1,448.5],[1030.9,461.1],[973.7,464.0],[1003.4,482.7],[1030.5,498.4],[973.7,494.1],[998.3,514.7],[1022.4,533.3]]
};
/* WO-B10：源右图六簇各沿本簇环向排网格，其 9 点 cell 序与 app 的 SLOTS 索引不一致（R/D/L/B 各差一个二面体置换）。
 * 下表由 16 个静置态按“同屏位同色”反解得到（每面 0 误差，见 reports/WO-B10-orbitcube-sequence.md）：
 * 约定 new[σ(i)] = old[i]，σ 写在 label 里；9 个坐标集合不变，纯索引语义修正，须在 SLOT_LIST 之前执行。 */
for(const f of ['R','D','L','B']){ const a=SLOTS[f], b=a.slice();
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){
    const s = f==='R' ? [r,2-c] : f==='L' ? [c,r] : [c,2-r];   /* R:MIRV  L:TRANS  D/B:R90 */
    b[s[0]*3+s[1]] = a[r*3+c]; }
  SLOTS[f]=b; }
const SLOT_LIST = [];
for(let f=0;f<6;f++){ const arr=SLOTS[FACES[f]]; for(let k=0;k<9;k++) SLOT_LIST.push(arr[k]); }
const RINGS = [
  {cx:872,cy:534,r:218},{cx:872,cy:534,r:160},{cx:872,cy:534,r:104},
  {cx:760,cy:596,r:120},{cx:760,cy:596,r:90},{cx:760,cy:596,r:60},
  {cx:985,cy:596,r:120},{cx:985,cy:596,r:90},{cx:985,cy:596,r:60}
];
const DIAG_C = {x:872,y:534};
const CUBE_C = {x:300,y:535}, EDGE = 300, GRout = 7, STICK_R = 14;
const DOT_R = 12, DOT_LW = 4, RING_LW = 4;
/* 片尾右图圆族旋转收拢（WO-S07）：顶族固定；左右族绕 DIAG_C 逆时针旋转。
 * 参数拟自 evidence/hi 帧（t17.4 与 t18.0 掩码拟合/差分）：圆族以旋转为主
 * （约 36°），圆心距基本不变（shrink≈1.0）；"收拢"观感来自圆环交叉图案变化。
 * 非源视频精确反解；t13–t17 圆心稳定，收拢发生在 flyOut（16.85）→ erase（18.0）。 */
const TAIL_COLLAPSE = { start:16.85, end:18.0, angle:36*Math.PI/180, shrink:1.0 };

/* ================= 小数学 ================= */
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const lerp = (a,b,t) => a+(b-a)*t;
const easeIO = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const easeIOQ = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
const easeOB = t => { const c=1.70158; return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2); };
const easeIS = t => 1-Math.cos(t*Math.PI/2);
function ident(){ return [1,0,0, 0,1,0, 0,0,1]; }
function mmul(a,b){ const r=new Array(9); for(let i=0;i<3;i++)for(let j=0;j<3;j++){ let s=0; for(let k=0;k<3;k++) s+=a[i*3+k]*b[k*3+j]; r[i*3+j]=s; } return r; }
function mvec(m,v){ return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2], m[3]*v[0]+m[4]*v[1]+m[5]*v[2], m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]; }
function rotAxis(ax,ang){ const c=Math.cos(ang), s=Math.sin(ang);
  if(ax===0) return [1,0,0, 0,c,-s, 0,s,c];
  if(ax===1) return [c,0,s, 0,1,0, -s,0,c];
  return [c,-s,0, s,c,0, 0,0,1]; }
const round3 = v => v.map(x => Math.round(x));
function shade(hex,f){ const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  r=clamp(Math.round(r*f),0,255); g=clamp(Math.round(g*f),0,255); b=clamp(Math.round(b*f),0,255);
  return `rgb(${r},${g},${b})`; }
function bez(p0,p1,p2,t){ const u=1-t; return [u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0], u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]]; }
function rr(c2,x,y,w,h,r){ r=Math.min(r,w/2,h/2); c2.moveTo(x+r,y);
  c2.arcTo(x+w,y,x+w,y+h,r); c2.arcTo(x+w,y+h,x,y+h,r); c2.arcTo(x,y+h,x,y,r); c2.arcTo(x,y,x+w,y,r); c2.closePath(); }
function hopCtrl(a,b){ const mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2; let dx=mx-DIAG_C.x, dy=my-DIAG_C.y;
  const d=Math.hypot(dx,dy)||1, dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [mx+dx/d*dist*0.28, my+dy/d*dist*0.28]; }
/* WO-S18：环带弧段拖尾参数。half=径向半宽(px)，col=弧段颜色（拟源实测 mean_rgb 均值），
 * pad=角向外扩(rad)，peak=alpha 峰值，a0/a1=渐显/渐隐端点（pr 归一）。 */
const TRAIL_ARC = { half:12, col:'rgb(91,109,118)', pad:6*Math.PI/180, peak:1.0, a0:0.0, a1:1.0, opaque:true };
/* 由 hop 端点的角向区间并集，推导各环带上的弧段（每环取覆盖 hop 角度并集的最小区间）。 */
function trailArcs(hops){
  if(!hops || !hops.length) return [];
  const angs = hops.map(hp => Math.atan2(hp.from[1]-DIAG_C.y, hp.from[0]-DIAG_C.x));
  /* 以各 hop 起止角均值为主轴，取并集覆盖区间 */
  const list = hops.map(hp => {
    const a0 = Math.atan2(hp.from[1]-DIAG_C.y, hp.from[0]-DIAG_C.x);
    const a1 = Math.atan2(hp.to[1]-DIAG_C.y, hp.to[0]-DIAG_C.x);
    /* 归一化到 (-π, π]，取短弧方向 */
    let d = a1 - a0;
    d = ((d + Math.PI) % (2*Math.PI) + 2*Math.PI) % (2*Math.PI) - Math.PI;
    return d >= 0 ? [a0, a0 + d] : [a0 + d, a0];
  });
  /* 并集：排序后合并重叠区间 */
  list.sort((p,q) => p[0]-q[0]);
  const merged = [];
  for(const seg of list){
    const last = merged[merged.length-1];
    if(last && seg[0] <= last[1] + 0.02) last[1] = Math.max(last[1], seg[1]);
    else merged.push([seg[0], seg[1]]);
  }
  const out = [];
  for(const [a0, a1] of merged){
    let span = a1 - a0;
    if(span < 0.05) continue;
    /* 归一化到 [0, 2π)，保证 a1 > a0（Canvas arc 顺时针绘制）；跨度 ≥ 2π 时画全环 */
    let s = ((a0 % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI);
    let e;
    if(span >= 2*Math.PI - 2*TRAIL_ARC.pad){ s = 0; e = 2*Math.PI; }
    else { e = s + span; if(e >= 2*Math.PI) e -= 2*Math.PI; if(e <= s) e += 2*Math.PI; }
    const p0 = (e - s >= 2*Math.PI - 1e-6) ? 0 : ((s - TRAIL_ARC.pad) % (2*Math.PI) + 2*Math.PI) % (2*Math.PI);
    const p1 = (e - s >= 2*Math.PI - 1e-6) ? 2*Math.PI : p0 + (e - s) + 2*TRAIL_ARC.pad;
    out.push({ring:RINGS[0], a0:p0, a1:p1});
  }
  return out;
}
/* alpha 曲线：pr 从 a0 到 peak 渐显，peak 到 a1 渐隐，两端归零。opaque 时直接返回 1（源拖尾不透明）。 */
function trailAlpha(pr){
  const {a0, a1, peak, opaque} = TRAIL_ARC;
  if(pr <= a0 || pr >= a1) return 0;
  if(opaque) return 1;
  if(pr < peak) return peak * easeIS((pr-a0)/(peak-a0));
  return peak * (1 - easeIS((pr-peak)/(a1-peak)));
}
/* 片尾圆族旋转收拢：返回 fam（0 顶 / 1 左 / 2 右）在进度 prog 下的族心。
 * 顶族固定；左右族绕 DIAG_C 整体逆时针旋转并向中心收拢。 */
function tailFamCenter(fam, prog){
  const base = {x:RINGS[fam*3].cx, y:RINGS[fam*3].cy};
  if(fam===0 || prog<=0) return base;
  const dx = base.x-DIAG_C.x, dy = base.y-DIAG_C.y;
  const r = Math.hypot(dx,dy), th = Math.atan2(dy,dx);
  const r2 = r*(1-(1-TAIL_COLLAPSE.shrink)*prog);
  const th2 = th + TAIL_COLLAPSE.angle*prog;
  return {x:DIAG_C.x + r2*Math.cos(th2), y:DIAG_C.y + r2*Math.sin(th2)};
}

/* ================= 魔方状态机 ================= */
const NORMALS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const faceOfNormal = n => n[0]===1?'R':n[0]===-1?'L':n[1]===1?'U':n[1]===-1?'D':n[2]===1?'F':'B';
function makeCubies(){ const out=[];
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    if(!x&&!y&&!z) continue;
    const stickers={};
    for(const n of NORMALS){ const ax = n[0]?0:n[1]?1:2; const coord=[x,y,z][ax];
      if(coord===n[ax]) stickers[n.join(',')] = faceOfNormal(n); }
    out.push({p:[x,y,z], o:ident(), stickers});
  } return out; }
const MOVES = { U:{ax:1,ly:1,dr:-1}, D:{ax:1,ly:-1,dr:1}, R:{ax:0,ly:1,dr:-1}, L:{ax:0,ly:-1,dr:1}, F:{ax:2,ly:1,dr:-1}, B:{ax:2,ly:-1,dr:1},
  M:{ax:0,ly:0,dr:1}, E:{ax:1,ly:0,dr:1}, S:{ax:2,ly:0,dr:-1} };
const RING_MOVE = ['U','E','D','R','M','L','F','S','B'];
const CLUSTERS = [[870,477],[933,590],[805,590],[870,705],[737,477],[1000,480]];
const CLUSTER_R = 60;
function parseMove(tok){ const m=MOVES[tok[0]]; const q = tok.includes('2')?2:1; const dr = tok.includes("'")?-m.dr:m.dr;
  return {ax:m.ax, ly:m.ly, dr, q, tok}; }
function cloneState(st){ return st.map(c => ({p:c.p.slice(), o:c.o.slice(), stickers:c.stickers})); }
function applyMove(st,mv){ const R=rotAxis(mv.ax, mv.dr*mv.q*Math.PI/2);
  for(const c of st){ if(c.p[mv.ax]!==mv.ly) continue; c.p=round3(mvec(R,c.p)); c.o=mmul(R,c.o).map(Math.round); } return st; }
function cellRC(face,p){ const x=p[0],y=p[1],z=p[2];
  switch(face){ case 'U': return [z+1, x+1]; case 'D': return [1-z, x+1];
    case 'R': return [1-y, 1-z]; case 'L': return [1-y, z+1];
    case 'F': return [1-y, x+1]; default: return [1-y, 1-x]; } }
function facelets(st){ const out=new Array(54).fill(null);
  for(const c of st) for(const key in c.stickers){ const n=key.split(',').map(Number); const wn=round3(mvec(c.o,n));
    const f=faceOfNormal(wn); const [r,cc]=cellRC(f,c.p); out[FACES.indexOf(f)*9+r*3+cc]=c.stickers[key]; }
  return out; }
function stickerWorld(st,idx){ for(const c of st) for(const key in c.stickers){ const n=key.split(',').map(Number);
    const wn=round3(mvec(c.o,n)); const f=faceOfNormal(wn); const [r,cc]=cellRC(f,c.p);
    if(FACES.indexOf(f)*9+r*3+cc===idx) return {c, n, wn}; } return null; }
/* WO-B10：打乱序列由源视频 16 个静置态反解得出（15 步，含 M/E/S 三个中层转）。
 * 推导见 reports/WO-B10-orbitcube-sequence.md；SCRAMBLE 应用于复原态即源 t2.60 的打乱态 S0。 */
const SCRAMBLE = ["E'","L","F'","L'","F","E","S'","M","B","R'","B'","R","B","L'","S"].map(parseMove);
const SOLVE = SCRAMBLE.slice().reverse().map(function(m){ return {ax:m.ax, ly:m.ly, dr:-m.dr, q:m.q, tok:m.tok}; });
/* WO-B10：源视频 15 步复原的转动窗口（帧号区间 @30fps：[起, 止)，止帧已是下一静置态）。
 * 由帧级色点位移检测得到（worst>26 连续段），每段误差 ±1 帧；SOLVE[k] 把 S_k 转到 S_{k+1}。 */
const SOLVE_WIN = [[96,113],[119,132],[142,153],[163,172],[180,192],[197,205],[213,223],[228,236],
  [243,251],[259,267],[275,284],[292,303],[313,324],[333,347],[359,375]].map(function(p){ return [p[0]/30, p[1]/30]; });
function baseState(){ const st=makeCubies(); for(const m of SCRAMBLE) applyMove(st,m); return st; }
function isSolved(fl){ for(let f=0;f<6;f++){ const c=fl[f*9]; for(let i=1;i<9;i++) if(fl[f*9+i]!==c) return false; } return true; }
function pairHops(before,after){ const src=[], dst=[];
  for(let i=0;i<54;i++) if(before[i]!==after[i]){ src.push(i); dst.push(i); }
  const used=new Set(), hops=[];
  for(const d of dst){ const col=after[d]; let best=-1, bd=1e9;
    for(const s of src){ if(used.has(s)||before[s]!==col) continue;
      const dd=Math.hypot(SLOT_LIST[s][0]-SLOT_LIST[d][0], SLOT_LIST[s][1]-SLOT_LIST[d][1]);
      if(dd<bd){bd=dd;best=s;} }
    if(best<0) continue; used.add(best);
    hops.push({from:SLOT_LIST[best], to:SLOT_LIST[d], col: COLORS[col], white: col==='D'}); }
  return {hops, left:new Set(src), arrived:new Set(dst)}; }

/* ================= 视图投影 ================= */
function viewMat(yaw,pitch){ return mmul(rotAxis(0,pitch), rotAxis(1,yaw)); }
function projDir(M,v,roll){ const p=mvec(M,v); const c=Math.cos(roll), s=Math.sin(roll);
  return [p[0]*c - (-p[1])*s, p[0]*s + (-p[1])*c, p[2]]; }
function projPoint(M,v,roll,center,scale){ const d=projDir(M,v,roll);
  return [center.x + d[0]*scale, center.y + d[1]*scale, d[2]]; }
const BASE_YAW = -Math.PI/4, BASE_PITCH = Math.PI*0.10;

/* ================= 导演时间轴 ================= */
const T = { cube:0.45, rings:0.75, ringsDur:0.5, ringsStag:0.06, fly:1.15, flyDur:0.7, flyStag:0.010,
  solve:3.2, hold:12.85, spin0:13.2, spinDur:2.8, flyOut:16.85, flyOutDur:0.8, flyOutStag:0.010,
  erase:18.0, eraseDur:0.3, eraseStag:0.02, fade:18.55, fadeDur:0.5, black:19.1, end:19.7 };
function demoAt(t){
  const d = { phase:'demo', t, cubeScale:1, cubeAlpha:1, ringProg:new Array(9).fill(1), flyIn:null, flyOut:null,
    turn:null, spin:{yaw:0,pitch:0,roll:0}, black:false };
  d.cubeScale = t<T.cube ? 0.6+0.4*easeOB(clamp(t/T.cube,0,1)) : 1;
  d.cubeAlpha = clamp(t/0.3,0,1) * (1-clamp((t-T.fade)/T.fadeDur,0,1));
  for(let i=0;i<9;i++){ const din=clamp((t-(T.rings+i*T.ringsStag))/T.ringsDur,0,1);
    const dout=clamp((t-(T.erase+i*T.eraseStag))/T.eraseDur,0,1); d.ringProg[i]=din*(1-dout); }
  d.tailCollapse = easeIO(clamp((t-TAIL_COLLAPSE.start)/(TAIL_COLLAPSE.end-TAIL_COLLAPSE.start),0,1));
  if(t>=T.fly && t<T.fly+T.flyDur+54*T.flyStag) d.flyIn = i => easeIOQ(clamp((t-(T.fly+i*T.flyStag))/T.flyDur,0,1));
  if(t>=T.flyOut && t<T.flyOut+T.flyOutDur+54*T.flyOutStag) d.flyOut = i => easeIOQ(clamp((t-(T.flyOut+i*T.flyOutStag))/T.flyOutDur,0,1));
  d.showDots = t>=T.fly && t<T.flyOut+T.flyOutDur+54*T.flyOutStag;
  let done=0; while(done<SOLVE.length && t>=SOLVE_WIN[done][1]) done++;
  const st = baseState(); for(let i=0;i<done;i++) applyMove(st, SOLVE[i]);
  d.state = st; d.moveCount = done;
  const win = SOLVE_WIN[done];
  const local = win ? t - win[0] : -1, span = win ? win[1]-win[0] : 0;
  if(done<SOLVE.length && local>=0 && local<span){ const mv=SOLVE[done]; const prog=easeIO(local/span);
    const before=facelets(st); const after=facelets(applyMove(cloneState(st),mv));
    d.turn={mv, prog, before, after, ...pairHops(before,after)}; d.colors=before;
  } else d.colors = facelets(st);
  if(t>=T.spin0 && t<=T.spin0+T.spinDur){ const u=(t-T.spin0)/T.spinDur; const w=Math.sin(u*Math.PI*2);
    d.spin={yaw:0.45*w, pitch:0.10*Math.sin(u*Math.PI), roll:-0.35*w}; }
  d.solvedNow = isSolved(d.colors);
  if(t>=T.black) d.black=true;
  d.phase = t<T.cube?'INTRO_CUBE': t<T.fly?'DRAW_RINGS': t<T.solve?'FLY_IN': t<T.hold?'SOLVING':
    t<T.flyOut?'HOLD_SPIN': t<T.erase?'FLY_OUT': t<T.fade?'ERASE_RINGS': t<T.black?'FADE_OUT':'BLACK';
  return d;
}

/* ================= 渲染：魔方 ================= */
function faceAxes(n){ if(n[1]) return [[1,0,0],[0,0,1]]; if(n[0]) return [[0,1,0],[0,0,1]]; return [[1,0,0],[0,1,0]]; }
function drawCube(ctx, d, view){
  const M=viewMat(BASE_YAW+view.yaw, BASE_PITCH+view.pitch), roll=view.roll;
  const scale=d.cubeScale, center=CUBE_C, CELL=EDGE/3, h=CELL/2;
  const extra = d.turn ? rotAxis(d.turn.mv.ax, d.turn.mv.dr*d.turn.mv.q*Math.PI/2*d.turn.prog) : null;
  const faces=[];
  for(const c of d.state){ const inLayer = extra && c.p[d.turn.mv.ax]===d.turn.mv.ly;
    const R = inLayer ? extra : ident();
    const p = mvec(R, c.p.map(v=>v*CELL)); const O = mmul(R, c.o);
    for(const key in c.stickers){ const n=key.split(',').map(Number); const wn=mvec(O,n);
      const colKey=c.stickers[key]; const [t1,t2]=faceAxes(n);
      const cw = mvec(O, t1), cw2 = mvec(O, t2);
      const centerW = [p[0]+wn[0]*h, p[1]+wn[1]*h, p[2]+wn[2]*h];
      const pc = projPoint(M, centerW, roll, center, scale);
      if(projDir(M, wn, roll)[2] <= 0.02) continue;
      faces.push({z:pc[2], pc, e1:projDir(M,cw,roll), e2:projDir(M,cw2,roll), colKey, wn:round3(wn)});
    } }
  faces.sort((a,b)=>a.z-b.z);
  ctx.save(); ctx.globalAlpha = d.cubeAlpha;
  for(const f of faces){
    const sh = SHADE[faceOfNormal(f.wn)] || 0.8;
    ctx.save();
    ctx.transform(f.e1[0]*scale, f.e1[1]*scale, f.e2[0]*scale, f.e2[1]*scale, f.pc[0], f.pc[1]);
    ctx.fillStyle = shade(BODY, 0.9+0.1*sh); ctx.fillRect(-h-2.5,-h-2.5,CELL+5,CELL+5);
    ctx.strokeStyle = SEAM; ctx.lineWidth = 1.4; ctx.strokeRect(-h-2.5,-h-2.5,CELL+5,CELL+5);
    ctx.fillStyle = shade(COLORS[f.colKey], sh);
    ctx.beginPath(); rr(ctx,-h+GRout,-h+GRout,CELL-2*GRout,CELL-2*GRout,STICK_R); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function stickerScreen(d, idx, view){ const sw=stickerWorld(d.state, idx); if(!sw) return null;
  const M=viewMat(BASE_YAW+view.yaw, BASE_PITCH+view.pitch);
  const extra = d.turn ? rotAxis(d.turn.mv.ax, d.turn.mv.dr*d.turn.mv.q*Math.PI/2*d.turn.prog) : null;
  const inLayer = extra && sw.c.p[d.turn.mv.ax]===d.turn.mv.ly; const R=inLayer?extra:ident();
  const p=mvec(R, sw.c.p.map(v=>v*EDGE/3)); const wn=mvec(mmul(R,sw.c.o), sw.n);
  const cw=[p[0]+wn[0]*EDGE/6, p[1]+wn[1]*EDGE/6, p[2]+wn[2]*EDGE/6];
  return projPoint(M, cw, view.roll, CUBE_C, d.cubeScale); }

/* ================= 渲染：轨道图 ================= */
function drawDot(ctx,x,y,colKey,alpha,r){ ctx.save(); ctx.globalAlpha=alpha;
  ctx.beginPath(); ctx.arc(x,y,r||DOT_R,0,Math.PI*2);
  ctx.fillStyle=COLORS[colKey]; ctx.fill();
  ctx.lineWidth=DOT_LW; ctx.strokeStyle=INK; ctx.stroke(); ctx.restore(); }
function drawDiagram(ctx, d, view){
  ctx.save();
  ctx.strokeStyle=RING_COL; ctx.lineWidth=RING_LW;
  const collapse = d.tailCollapse||0;
  for(let i=0;i<9;i++){ const p=d.ringProg[i]; if(p<=0) continue;
    const fam = i<3?0 : i<6?1 : 2;
    const c = tailFamCenter(fam, collapse);
    ctx.beginPath(); ctx.arc(c.x,c.y,RINGS[i].r,-Math.PI/2,-Math.PI/2+p*Math.PI*2); ctx.stroke(); }
  if(d.ringDrag){ const c=dialGeom(d.ringDrag);
    ctx.save(); ctx.strokeStyle=INK; ctx.lineWidth=6; ctx.lineCap='round';
    ctx.beginPath(); ctx.arc(c.cx,c.cy,c.r,d.ringDrag.a0,d.ringDrag.a0+d.ringDrag.acc, d.ringDrag.acc<0); ctx.stroke();
    const ha=d.ringDrag.a0+d.ringDrag.acc;
    ctx.beginPath(); ctx.arc(c.cx+Math.cos(ha)*c.r, c.cy+Math.sin(ha)*c.r, 8, 0, Math.PI*2);
    ctx.fillStyle=INK; ctx.fill(); ctx.restore(); }
  if(d.labels){ ctx.save(); ctx.font='700 16px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.lineWidth=5; ctx.strokeStyle=BG; ctx.fillStyle='#6b665c';
    for(let f=0;f<6;f++){ const c=CLUSTERS[f]; let dx=c[0]-DIAG_C.x, dy=c[1]-DIAG_C.y; const dd=Math.hypot(dx,dy)||1;
      const lx=c[0]+dx/dd*72, ly=c[1]+dy/dd*72;
      ctx.strokeText(FACES[f], lx, ly); ctx.fillText(FACES[f], lx, ly); }
    ctx.restore(); }
  if(d.hover){ ctx.save(); ctx.textAlign='center';
    if(d.hover.kind==='face'){ const c=CLUSTERS[d.hover.i];
      ctx.strokeStyle=INK; ctx.globalAlpha=.5; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(c[0],c[1],CLUSTER_R,0,Math.PI*2); ctx.stroke();
      ctx.globalAlpha=1; ctx.fillStyle=INK; ctx.font='700 15px sans-serif';
      ctx.fillText(FACES[d.hover.i]+' 面 · 拧转', c[0], c[1]-CLUSTER_R-8); }
    else { const r=RINGS[d.hover.i];
      ctx.strokeStyle=INK; ctx.globalAlpha=.4; ctx.lineWidth=6;
      ctx.beginPath(); ctx.arc(r.cx,r.cy,r.r,0,Math.PI*2); ctx.stroke();
      ctx.globalAlpha=1; ctx.fillStyle=INK; ctx.font='700 14px sans-serif'; ctx.textAlign='left';
      ctx.fillText(RING_MOVE[d.hover.i]+' 环 · 拖转', Math.min(r.cx+r.r+10, DW-90), r.cy); }
    ctx.restore(); }
  const flying = d.flyIn || d.flyOut;
  if(!flying && !d.showDots){ ctx.restore(); return; }
  const hide = d.turn ? d.turn.left : null;
  for(let i=0;i<54;i++){
    if(hide && hide.has(i)) continue;
    if(d.turn && d.turn.arrived.has(i)) continue;
    const s=SLOT_LIST[i];
    if(flying){ const p = d.flyIn ? d.flyIn(i) : 1-d.flyOut(i);
      if(p<=0) continue;
      if(p>=1){ drawDot(ctx,s[0],s[1],d.colors[i],1); continue; }
      const sp = stickerScreen(d,i,view); if(!sp) continue;
      const dq = partInv('diag', sp[0], sp[1]);
      const a=[dq[0],dq[1]], b=s, c=[(a[0]+b[0])/2, (a[1]+b[1])/2 - 90];
      const q=bez(a,c,b,p);
      ctx.save(); ctx.beginPath(); ctx.arc(q[0],q[1],DOT_R*1.25,0,Math.PI*2);
      ctx.fillStyle=COLORS[d.colors[i]]; ctx.fill();
      ctx.globalAlpha=p; ctx.lineWidth=DOT_LW; ctx.strokeStyle=INK; ctx.stroke(); ctx.restore();
      continue; }
    drawDot(ctx,s[0],s[1],d.colors[i],1);
  }
  if(d.turn){ const pr=d.turn.prog;
    /* WO-S18：环带弧段拖尾。源右图在转层窗口内，各环带上出现随进度渐显渐隐的固定弧段色带
     * （内环近全环、外环部分弧段），与色点 hop 轨迹无关；量化见 evidence/impl/wo_s18_trail_metrics.json。
     * 参数拟自源帧：弧段角向区间 = 本层 hop 角向扫过区间的并集（外扩 6°），径向 ±12px，
     * 颜色取实测峰值 rgb(91,109,118)（暗灰，源 f106 mean_rgb），不透明绘制（源拖尾 sat 30~170）。
     * 注：hop 并集常覆盖全环（源 r218 实测仅 142.9°），故实现为全环近似，长度偏大。 */
    const arcs = trailArcs(d.turn.hops);
    if(arcs.length){
      ctx.save(); ctx.lineCap='round';
      const a = trailAlpha(pr);
      for(const arc of arcs){ const ring=arc.ring;
        ctx.globalAlpha = a;
        ctx.strokeStyle = TRAIL_ARC.col;
        ctx.lineWidth = TRAIL_ARC.half*2;
        ctx.beginPath(); ctx.arc(ring.cx, ring.cy, ring.r, arc.a0, arc.a1); ctx.stroke(); }
      ctx.restore();
    }
    for(const hp of d.turn.hops){
      const c=hopCtrl(hp.from,hp.to);
      ctx.save(); ctx.lineCap='round';
      const t0=Math.max(0,pr-0.4);
      for(let k=0;k<10;k++){ const a=lerp(t0,pr,k/10), b=lerp(t0,pr,(k+1)/10);
        const pa=bez(hp.from,c,hp.to,a), pb=bez(hp.from,c,hp.to,b);
        ctx.globalAlpha=0.55*(k/10); ctx.strokeStyle=hp.white?INK:hp.col; ctx.lineWidth=5;
        ctx.beginPath(); ctx.moveTo(pa[0],pa[1]); ctx.lineTo(pb[0],pb[1]); ctx.stroke(); }
      ctx.restore();
      const q=bez(hp.from,c,hp.to,pr);
      ctx.save(); ctx.beginPath(); ctx.arc(q[0],q[1],DOT_R,0,Math.PI*2);
      ctx.fillStyle=hp.col; ctx.fill(); ctx.lineWidth=DOT_LW; ctx.strokeStyle=INK; ctx.stroke(); ctx.restore();
    } }
  ctx.restore();
}

/* ================= 可玩模式 ================= */
const play = { state: baseState(), queue: [], anim: null, yaw:0, pitch:0, roll:0, moves:0, ringDrag:null, hover:null, lastSource:null };
function playAt(dt){
  if(!play.anim && play.queue.length){ const mv=play.queue.shift();
    const before=facelets(play.state); const after=facelets(applyMove(cloneState(play.state),mv));
    play.anim={mv, prog:0, before, after, ...pairHops(before,after)}; }
  if(play.anim){ play.anim.prog += dt/0.3;
    if(play.anim.prog>=1){ applyMove(play.state, play.anim.mv); play.moves++; play.anim=null; } }
  const st=play.state; const colors=play.anim?play.anim.before:facelets(st);
  return { phase:'PLAY', state:st, colors, turn:play.anim?{mv:play.anim.mv, prog:easeIO(clamp(play.anim.prog,0,1)), before:play.anim.before, after:play.anim.after, hops:play.anim.hops, left:play.anim.left, arrived:play.anim.arrived}:null,
    cubeScale:1, cubeAlpha:1, ringProg:new Array(9).fill(1), flyIn:null, flyOut:null, showDots:true,
    spin:{yaw:play.yaw,pitch:play.pitch,roll:play.roll}, moveCount:play.moves, solvedNow:isSolved(colors), black:false,
    ringDrag:play.ringDrag, hover:play.hover, labels:true };
}

/* ================= BGM（纯 WebAudio 合成，默认关） ================= */
const bgm = { on:false, ctx:null, timer:null, next:0, step:0 };
function bgmToggle(){ bgm.on=!bgm.on;
  if(bgm.on){ if(!bgm.ctx) bgm.ctx=new (window.AudioContext||window.webkitAudioContext)();
    bgm.ctx.resume(); bgm.next=bgm.ctx.currentTime+0.1; bgm.step=0;
    bgm.timer=setInterval(bgmTick,120); }
  else { clearInterval(bgm.timer); if(bgm.ctx) bgm.ctx.suspend(); } }
function bgmTick(){ const ctx=bgm.ctx; const CH=[0,5,9,7]; const SCALE=[0,3,5,7,10,12];
  while(bgm.next < ctx.currentTime+0.4){ const t=bgm.next, s=bgm.step;
    if(s%8===0){ const root=CH[(s/8)%4]; for(const iv of [0,7,12]){ const o=ctx.createOscillator(), g=ctx.createGain();
      o.type='triangle'; o.frequency.value=220*Math.pow(2,(root+iv)/12);
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(0.05,t+0.3); g.gain.linearRampToValueAtTime(0,t+1.9);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+2); } }
    const o=ctx.createOscillator(), g=ctx.createGain(); o.type='sine';
    o.frequency.value=440*Math.pow(2,SCALE[(s*3+((s/4)|0))%6]/12);
    g.gain.setValueAtTime(0.09,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.35);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+0.4);
    bgm.next+=0.25; bgm.step++; } }

/* ================= 主循环 / 输入 ================= */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d'), hint=document.getElementById('hint');
let mode='demo', t0=performance.now(), seekT=null, last=performance.now(), hintHidden=false, dpr=1, scl=1, ox=0, oy=0;
const qpT = new URLSearchParams(location.search).get('t');
if(qpT!==null && !isNaN(parseFloat(qpT))) seekT = parseFloat(qpT);
const qpPlay = new URLSearchParams(location.search).get('play');
const qpRd = new URLSearchParams(location.search).get('rd');
const qpTut = new URLSearchParams(location.search).get('tut');
function resize(){ dpr=window.devicePixelRatio||1; cv.width=innerWidth*dpr; cv.height=innerHeight*dpr;
  L = (innerWidth/innerHeight >= 1.02) ? LAYOUT.wide : LAYOUT.tall;
  scl=Math.min(innerWidth/L.w, innerHeight/L.h); ox=(innerWidth-L.w*scl)/2; oy=(innerHeight-L.h*scl)/2; }
const LAYOUT = {
  wide: { w:DW, h:DH, cube:{tx:CUBE_C.x, ty:CUBE_C.y, s:1}, diag:{tx:DIAG_C.x, ty:DIAG_C.y, s:1} },
  tall: { w:560, h:1160, cube:{tx:280, ty:300, s:1}, diag:{tx:280, ty:810, s:0.92} }
};
let L = LAYOUT.wide;
function partOf(name){ return name==='cube' ? L.cube : L.diag; }
function partOrigin(name){ return name==='cube' ? CUBE_C : DIAG_C; }
function partMap(name,x,y){ const t=partOf(name), o=partOrigin(name); return [(x-o.x)*t.s+t.tx, (y-o.y)*t.s+t.ty]; }
function partInv(name,X,Y){ const t=partOf(name), o=partOrigin(name); return [(X-t.tx)/t.s+o.x, (Y-t.ty)/t.s+o.y]; }
function withPart(c2,name,fn){ const t=partOf(name), o=partOrigin(name);
  c2.save(); c2.translate(t.tx,t.ty); c2.scale(t.s,t.s); c2.translate(-o.x,-o.y); fn(); c2.restore(); }
addEventListener('resize',resize); resize();
function frame(now){ const dt=Math.min(0.05,(now-last)/1000); last=now;
  let d;
  if(mode==='demo'){ const t = seekT!==null ? seekT : ((now-t0)/1000)%T.end; d=demoAt(t);
    if(qpT===null){ const PH={INTRO_CUBE:'入场',DRAW_RINGS:'描圆',FLY_IN:'飞入',SOLVING:'复原',HOLD_SPIN:'视角秀',FLY_OUT:'飞回',ERASE_RINGS:'擦除',FADE_OUT:'淡出',BLACK:'黑场'};
      hint.textContent = `演示 · ${PH[d.phase]||d.phase} · 剩 ${Math.max(0,T.end-t).toFixed(1)}s · 拖动魔方或右图即接管 · 空格可玩 · H 隐藏`;
      hint.classList.toggle('on', !hintHidden); } }
  else d=playAt(dt);
  ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = d.black?'#000':BG; ctx.fillRect(0,0,cv.width,cv.height);
  if(!d.black){ ctx.setTransform(dpr*scl,0,0,dpr*scl,dpr*ox,dpr*oy);
    withPart(ctx,'cube', function(){ drawCube(ctx,d,d.spin); });
    withPart(ctx,'diag', function(){ drawDiagram(ctx,d,d.spin); });
    if(tut.active){ tutTick(); drawTutorial(ctx); } }
  requestAnimationFrame(frame); }
requestAnimationFrame(frame);
function setHint(){ if(mode==='play') hint.textContent = '左：拖层/点击面 · 右：拧色团=转面、拖灰环=中层 · 空白拖拽视角 · 键盘 U D L R F B M E S +Shift · 空格演示 · T 教程 · A 音乐 · H 隐藏';
  hint.classList.toggle('on', !hintHidden && mode==='play' && !tut.active); }
setHint();
addEventListener('keydown', e => {
  if(e.key==='t'||e.key==='T'){ if(tut.active) tutClose(); else tutOpen(0); return; }
  if(e.key==='Escape'&&tut.active){ tutClose(); return; }
  if(e.code==='Space'){ e.preventDefault();
    if(mode==='demo') enterPlay(); else { mode='demo'; play.ringDrag=null; t0=performance.now(); setHint(); } return; }
  if(e.key==='a'||e.key==='A'){ bgmToggle(); return; }
  if(e.key==='h'||e.key==='H'){ hintHidden=!hintHidden; setHint(); return; }
  if(mode!=='play') return;
  const k=e.key.toUpperCase();
  if(MOVES[k] && play.queue.length<8){ play.queue.push(parseMove(k+(e.shiftKey?"'":''))); play.lastSource='key'; }
});
function enterPlay(withTut){ play.state=cloneState(demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end).state);
  play.anim=null; play.queue=[]; play.ringDrag=null; mode='play'; setHint();
  if(withTut!==false && !tut.seen && qpT===null){ tutOpen(0); } }
function designPt(e){ return [(e.clientX-ox)/scl, (e.clientY-oy)/scl]; }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
const axisOf = v => v[0]?0:v[1]?1:2;
const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
function pickRing(x,y){ let bi=-1, bd=14;
  for(let i=0;i<9;i++){ const r=RINGS[i]; const d=Math.abs(Math.hypot(x-r.cx,y-r.cy)-r.r); if(d<bd){bd=d;bi=i;} }
  return bi; }
function pickFace(x,y){ const M=viewMat(BASE_YAW+play.yaw, BASE_PITCH+play.pitch); let best=null, bz=-1;
  for(const n of NORMALS){ if(projDir(M,n,play.roll)[2]<=0.02) continue;
    const [t1,t2]=faceAxes(n); const e1=projDir(M,t1,play.roll), e2=projDir(M,t2,play.roll);
    const o=projPoint(M, n.map(v=>v*EDGE/2), play.roll, CUBE_C, 1);
    const dx=x-o[0], dy=y-o[1]; const det=e1[0]*e2[1]-e1[1]*e2[0]; if(!det) continue;
    const u=(dx*e2[1]-dy*e2[0])/det, v=(e1[0]*dy-e1[1]*dx)/det;
    if(Math.abs(u)>EDGE/2+3||Math.abs(v)>EDGE/2+3) continue;
    if(o[2]>bz){ bz=o[2]; best={n,t1,t2,e1,e2,u,v}; } }
  return best; }
function dragMove(hit, sx, sy){ const CELL=EDGE/3;
  const det=hit.e1[0]*hit.e2[1]-hit.e1[1]*hit.e2[0]; if(!det) return null;
  const du=(sx*hit.e2[1]-sy*hit.e2[0])/det, dv=(hit.e1[0]*sy-hit.e1[1]*sx)/det;
  const along = Math.abs(du)>=Math.abs(dv) ? hit.t2 : hit.t1;
  const ax=axisOf(along);
  const p=[0,0,0]; p[axisOf(hit.n)]=hit.n[axisOf(hit.n)];
  p[axisOf(hit.t1)]=clamp(Math.round(hit.u/CELL),-1,1);
  p[axisOf(hit.t2)]=clamp(Math.round(hit.v/CELL),-1,1);
  const ly=p[ax];
  const cw=[p[0]*CELL+hit.n[0]*CELL/2, p[1]*CELL+hit.n[1]*CELL/2, p[2]*CELL+hit.n[2]*CELL/2];
  const M=viewMat(BASE_YAW+play.yaw, BASE_PITCH+play.pitch);
  let best=null, bs=0;
  for(const dr of [1,-1]){ const av=[0,0,0]; av[ax]=dr; const sv=projDir(M, cross(av,cw), play.roll);
    const s=sv[0]*sx+sv[1]*sy; if(s>bs){bs=s;best=dr;} }
  return best===null?null:{ax, ly, dr:best, q:1}; }
let drag=null;
function dialGeom(g){ if(g.kind==='face'){ const c=CLUSTERS[g.i]; return {cx:c[0], cy:c[1], r:48}; }
  const r=RINGS[g.i]; return {cx:r.cx, cy:r.cy, r:r.r}; }
function pickCluster(x,y){ for(let f=0;f<6;f++) if(Math.hypot(x-CLUSTERS[f][0], y-CLUSTERS[f][1])<CLUSTER_R) return f; return -1; }
cv.addEventListener('pointerdown', e => { const p=designPt(e); const dp=partInv('diag',p[0],p[1]), cp=partInv('cube',p[0],p[1]);
  if(tut.active){ const id=tutHit(p[0],p[1]);
    if(id==='skip'||id==='next'||id==='prev'){ if(id==='skip') tutClose(); else if(id==='next') tutNext(); else tutGo(tut.step-1); return; } }
  if(mode==='demo') enterPlay();
  const fi=pickCluster(dp[0],dp[1]); const ri=fi<0?pickRing(dp[0],dp[1]):-1;
  if(fi>=0||ri>=0){ const g = fi>=0?{kind:'face',i:fi}:{kind:'ring',i:ri}; const c=dialGeom(g);
    const a0=Math.atan2(dp[1]-c.cy,dp[0]-c.cx);
    drag={kind:'dial', dial:g, a0, last:a0, acc:0};
    play.ringDrag={kind:g.kind, i:g.i, a0, acc:0}; }
  else { const hit=pickFace(cp[0],cp[1]);
    drag = hit ? {kind:'cube', hit, x:e.clientX, y:e.clientY, done:false}
               : {kind:'view', x:e.clientX, y:e.clientY}; }
  try{ cv.setPointerCapture(e.pointerId); }catch(_){ } });
cv.addEventListener('pointermove', e => { const p=designPt(e); const dp=partInv('diag',p[0],p[1]), cp=partInv('cube',p[0],p[1]);
  if(!drag){ if(mode==='play'){ const fi=pickCluster(dp[0],dp[1]); const ri=fi<0?pickRing(dp[0],dp[1]):-1;
      play.hover = fi>=0?{kind:'face',i:fi}: ri>=0?{kind:'ring',i:ri}: null;
      cv.style.cursor = (play.hover||pickFace(cp[0],cp[1])) ? 'grab':'default'; }
    return; }
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if(drag.kind==='view'){ play.yaw+=dx*0.005; play.pitch=clamp(play.pitch+dy*0.004,-0.5,0.9); }
  else if(drag.kind==='dial'){ const c=dialGeom(drag.dial);
    const a=Math.atan2(dp[1]-c.cy,dp[0]-c.cx); drag.acc+=wrapAng(a-drag.last); drag.last=a;
    play.ringDrag={kind:drag.dial.kind, i:drag.dial.i, a0:drag.a0, acc:drag.acc}; }
  else if(drag.kind==='cube'&&!drag.done&&Math.hypot(dx,dy)>6){
    const mv=dragMove(drag.hit, dx, dy); if(mv&&play.queue.length<8){ play.queue.push(mv); play.lastSource='cube'; } drag.done=true; }
  drag.x=e.clientX; drag.y=e.clientY; });
cv.addEventListener('pointerup', e => { if(!drag) return;
  if(drag.kind==='dial'){ if(Math.abs(drag.acc)>Math.PI/8 && play.queue.length<8){
      const tok = drag.dial.kind==='face'? FACES[drag.dial.i] : RING_MOVE[drag.dial.i];
      const mv=parseMove(tok); if(drag.acc<0) mv.dr=-mv.dr; play.queue.push(mv);
      play.lastSource = drag.dial.kind; }
    play.ringDrag=null; }
  else if(drag.kind==='cube'&&!drag.done&&play.queue.length<8){ play.queue.push(parseMove(faceOfNormal(drag.hit.n))); play.lastSource='cube'; }
  drag=null; });

/* ================= 教程（canvas 绘制，无 DOM/内联事件） ================= */
const TUT = [
 {title:'两个视图', holes:[{part:'cube',x:56,y:296,w:488,h:488},{part:'diag',x:616,y:286,w:568,h:508}],
  body:['左边是魔方本体，右边是它的「状态图」。','右图 54 个圆点 = 魔方的 54 个贴纸；','六个色团对应六个面：U上 D下 F前 B后 L左 R右。'], btn:'下一步'},
 {title:'先转左边', holes:[{part:'cube',x:56,y:296,w:488,h:488}], gesture:'drag',
  body:['按住左魔方的任意一层，横着或竖着拖一下再松手，','这一层就会转过去。','（做一次，自动进入下一步）']},
 {title:'右边跟着变', holes:[{part:'diag',x:616,y:286,w:568,h:508}],
  body:['刚才转层时，右图对应的色点沿弧线飞到了新位置。','每个色团的颜色 = 那个面此刻的真实颜色。','色团杂乱=魔方打乱；六团各自单色=已复原。'], btn:'下一步'},
 {title:'从右边拧', holes:[{part:'diag',x:792,y:399,w:156,h:156}], gesture:'twist',
  body:['现在反过来：按住右图任意一个色团，','绕它的中心拧一下再松手，魔方会跟着转这一面。','（做一次，自动进入下一步）']},
 {title:'灰环与视角', holes:[{part:'diag',x:616,y:286,w:568,h:508}], gesture:'ring',
  body:['9 个灰环 = 6 个面 + 3 个中层：顶族 U/E/D、左族 R/M/L、右族 F/S/B。','拖灰环 = 转对应层；空白处拖动 = 旋转视角；按 T 随时重播本教程。'], btn:'开始玩'}
];
const tut = { active:false, step:0, btns:[], baseMoves:0, seen:false };
function tutLoad(){ try{ tut.seen = localStorage.getItem('orbitcube.tut')==='1'; }catch(_){ tut.seen=false; } }
function tutStore(){ tut.seen=true; try{ localStorage.setItem('orbitcube.tut','1'); }catch(_){ } }
function tutOpen(step){ tut.active=true; tut.step=step||0; if(mode==='demo') enterPlay(false);
  play.lastSource=null; tut.baseMoves=play.moves; hint.classList.remove('on'); }
function tutClose(){ tut.active=false; tutStore(); setHint(); }
function tutGo(i){ tut.step=clamp(i,0,TUT.length-1); play.lastSource=null; tut.baseMoves=play.moves; }
function tutNext(){ if(tut.step+1>=TUT.length){ tutClose(); return; } tutGo(tut.step+1); }
function tutTick(){ const s=TUT[tut.step]; if(s.btn) return;
  if(play.lastSource && play.moves>tut.baseMoves) tutNext(); }
function tutBtn(c2,id,x,y,w,h,label,filled){
  tut.btns.push({id:id, x:x, y:y, w:w, h:h});
  c2.beginPath(); rr(c2,x,y,w,h,10);
  if(filled){ c2.fillStyle=INK; c2.fill(); c2.fillStyle=BG; }
  else { c2.fillStyle='#fffdf6'; c2.fill(); c2.strokeStyle=INK; c2.lineWidth=1.6; c2.stroke(); c2.fillStyle=INK; }
  c2.font='600 15px sans-serif'; c2.textAlign='center'; c2.textBaseline='middle';
  c2.fillText(label, x+w/2, y+h/2+1); c2.textBaseline='alphabetic'; }
function tutChip(c2,x,y,w,h,label){
  c2.beginPath(); rr(c2,x,y,w,h,10); c2.fillStyle='#efe9db'; c2.fill();
  c2.strokeStyle='#d8d2c4'; c2.lineWidth=1.6; c2.stroke(); c2.fillStyle='#4a463f';
  c2.font='600 15px sans-serif'; c2.textAlign='center'; c2.textBaseline='middle';
  c2.fillText(label, x+w/2, y+h/2+1); c2.textBaseline='alphabetic'; }
function tutArrow(c2,x,y,kind){ c2.save(); c2.strokeStyle=INK; c2.fillStyle=INK; c2.lineWidth=3; c2.globalAlpha=.85;
  if(kind==='drag'){ c2.beginPath(); c2.moveTo(x-120,y); c2.lineTo(x+120,y); c2.stroke();
    c2.beginPath(); c2.moveTo(x+120,y); c2.lineTo(x+102,y-9); c2.lineTo(x+102,y+9); c2.closePath(); c2.fill();
    c2.beginPath(); c2.moveTo(x-120,y); c2.lineTo(x-102,y-9); c2.lineTo(x-102,y+9); c2.closePath(); c2.fill(); }
  else if(kind==='twist'){ c2.beginPath(); c2.arc(x,y,84,-0.4,3.6); c2.stroke();
    const a=3.6; c2.beginPath(); c2.moveTo(x+Math.cos(a)*84,y+Math.sin(a)*84);
    c2.lineTo(x+Math.cos(a)*84-14,y+Math.sin(a)*84-6); c2.lineTo(x+Math.cos(a)*84+2,y+Math.sin(a)*84+12); c2.closePath(); c2.fill(); }
  else { const r=RINGS[0]; c2.beginPath(); c2.arc(r.cx,r.cy,r.r,-1.2,0.2); c2.stroke();
    const a=0.2; c2.beginPath(); c2.moveTo(r.cx+Math.cos(a)*r.r, r.cy+Math.sin(a)*r.r);
    c2.lineTo(r.cx+Math.cos(a)*r.r-16,r.cy+Math.sin(a)*r.r-4); c2.lineTo(r.cx+Math.cos(a)*r.r+1,r.cy+Math.sin(a)*r.r+13); c2.closePath(); c2.fill(); }
  c2.restore(); }
function drawTutorial(c2){ const s=TUT[tut.step]; tut.btns=[];
  c2.save(); c2.fillStyle='rgba(248,245,236,0.82)';
  c2.beginPath(); c2.rect(0,0,L.w,L.h);
  const hs=[];
  for(const h of s.holes){ const a=partMap(h.part,h.x,h.y), b=partMap(h.part,h.x+h.w,h.y+h.h);
    const x=a[0], y=a[1], w=b[0]-a[0], hh=b[1]-a[1]; hs.push({x:x,y:y,w:w,h:hh});
    c2.moveTo(x+18,y); c2.arcTo(x+w,y,x+w,y+hh,18); c2.arcTo(x+w,y+hh,x,y+hh,18);
    c2.arcTo(x,y+hh,x,y,18); c2.arcTo(x,y,x+w,y,18); c2.closePath(); }
  c2.fill('evenodd');
  c2.strokeStyle=INK; c2.globalAlpha=.3; c2.lineWidth=2;
  for(const h of hs){ c2.beginPath(); rr(c2,h.x,h.y,h.w,h.h,18); c2.stroke(); }
  c2.globalAlpha=1;
  if(s.gesture==='drag') withPart(c2,'cube', function(){ tutArrow(c2,300,560,'drag'); });
  if(s.gesture==='twist') withPart(c2,'diag', function(){ tutArrow(c2,CLUSTERS[0][0],CLUSTERS[0][1],'twist'); });
  if(s.gesture==='ring') withPart(c2,'diag', function(){ tutArrow(c2,0,0,'ring'); });
  const cw=Math.min(790, L.w-40), chh=232, cx0=(L.w-cw)/2, cy0=L.h-chh-64;
  c2.beginPath(); rr(c2,cx0,cy0,cw,chh,16); c2.fillStyle='#fffdf6'; c2.fill();
  c2.strokeStyle=INK; c2.lineWidth=2; c2.stroke();
  c2.fillStyle=INK; c2.font='700 22px sans-serif'; c2.textAlign='left'; c2.fillText(s.title, cx0+30, cy0+46);
  for(let i=0;i<TUT.length;i++){ c2.beginPath(); c2.arc(cx0+250+i*24, cy0+39, 6, 0, Math.PI*2);
    c2.fillStyle= i===tut.step?INK:'#d8d2c4'; c2.fill(); }
  c2.font='16px sans-serif'; c2.fillStyle='#4a463f';
  for(let k=0;k<s.body.length;k++) c2.fillText(s.body[k], cx0+30, cy0+86+k*28);
  const by=cy0+chh-56; let rx=cx0+cw-30;
  if(s.btn){ tutBtn(c2,'next',rx-124,by,124,42,s.btn,true); rx-=136; }
  if(tut.step>0){ tutBtn(c2,'prev',rx-104,by,104,42,'上一步',false); rx-=116; }
  if(!s.btn) tutChip(c2,rx-232,by,232,42,'← 请照上面的说明操作');
  tutBtn(c2,'skip',cx0+30,by,124,42,'跳过教程',false);
  c2.restore(); }
function tutHit(x,y){ for(const b of tut.btns)
  if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h) return b.id; return null; }

/* ================= 验收钩子 ================= */
function selfTest(){
  const pt=(x,y)=>({clientX:ox+x*scl, clientY:oy+y*scl, bubbles:true});
  const ptd=function(x,y){ const q=partMap('diag',x,y); return pt(q[0],q[1]); };
  const ptc=function(x,y){ const q=partMap('cube',x,y); return pt(q[0],q[1]); };
  const r = {};
  r.solvedAtHold = [12.8,13,16].every(t => isSolved(demoAt(t).colors));
  r.blackAtEnd = demoAt(19.2).black === true;
  r.turnAt34 = !!demoAt(3.4).turn;
  r.multisetSync = [3.4,5.0,8.0,12.4].every(t => { const d=demoAt(t);
    const a=d.colors.slice().sort().join(''), b=facelets(d.state).slice().sort().join(''); return a===b; });
  const sexy = ['R','U',"R'","U'"].map(parseMove);
  let st = makeCubies(); for(let i=0;i<6;i++) for(const m of sexy) applyMove(st,m);
  r.sexy6Identity = isSolved(facelets(st));
  const base = baseState(); const before = facelets(base).join('');
  play.state = cloneState(base); play.queue = [parseMove('U')]; play.anim = null;
  for(let k=0;k<12;k++) playAt(0.05);
  r.playMoveApplied = facelets(play.state).join('') !== before && play.moves === 1;
  play.state = makeCubies(); play.queue = [parseMove('U'),parseMove('U'),parseMove('U'),parseMove('U')]; play.anim=null; play.moves=0;
  for(let k=0;k<60;k++) playAt(0.05);
  r.playU4Identity = isSolved(facelets(play.state));
  r.slotCount = SLOT_LIST.length; r.ringCount = RINGS.length;
  mode='demo'; dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));
  r.inputSpace = mode==='play';
  const q0=play.queue.length; dispatchEvent(new KeyboardEvent('keydown',{key:'u',bubbles:true}));
  r.inputKey = play.queue.length===q0+1;
  const y0=play.yaw; cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:100,clientY:100,bubbles:true}));
  cv.dispatchEvent(new PointerEvent('pointermove',{clientX:160,clientY:120,bubbles:true}));
  cv.dispatchEvent(new PointerEvent('pointerup',{clientX:160,clientY:120,bubbles:true}));
  r.inputDrag = Math.abs(play.yaw-y0)>0.1;
  const q1=play.queue.length; const cp=ptc(CUBE_C.x,CUBE_C.y), cx=cp.clientX, cy=cp.clientY;
  cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:cx,clientY:cy,bubbles:true}));
  cv.dispatchEvent(new PointerEvent('pointerup',{clientX:cx,clientY:cy,bubbles:true}));
  r.inputClick = play.queue.length===q1+1;
  play.yaw=0; play.pitch=0; play.roll=0; play.state=makeCubies(); play.queue=[]; play.anim=null; play.moves=0;
  const r0=RINGS[0]; const a0=-Math.PI/2, a1=a0+1.0;
  cv.dispatchEvent(new PointerEvent('pointerdown', ptd(r0.cx+Math.cos(a0)*r0.r, r0.cy+Math.sin(a0)*r0.r)));
  cv.dispatchEvent(new PointerEvent('pointermove', ptd(r0.cx+Math.cos(a1)*r0.r, r0.cy+Math.sin(a1)*r0.r)));
  cv.dispatchEvent(new PointerEvent('pointerup', ptd(r0.cx+Math.cos(a1)*r0.r, r0.cy+Math.sin(a1)*r0.r)));
  r.ringDragQueued = play.queue.length===1 && play.queue[0].ax===1 && play.queue[0].ly===1;
  for(let k=0;k<12;k++) playAt(0.05);
  r.ringTurnApplied = play.moves===1 && !isSolved(facelets(play.state));
  r.bidirSync = playAt(0).colors.slice().sort().join('') === facelets(play.state).slice().sort().join('');
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.moves=0;
  const M0=viewMat(BASE_YAW, BASE_PITCH); const fc=projPoint(M0,[0,0,EDGE/2],0,CUBE_C,1);
  cv.dispatchEvent(new PointerEvent('pointerdown', ptc(fc[0],fc[1])));
  cv.dispatchEvent(new PointerEvent('pointermove', ptc(fc[0]+40,fc[1])));
  cv.dispatchEvent(new PointerEvent('pointerup', ptc(fc[0]+40,fc[1])));
  r.cubeDragQueued = play.queue.length===1;
  for(let k=0;k<12;k++) playAt(0.05);
  r.cubeDragApplied = play.moves===1 && !isSolved(facelets(play.state));
  r.bidirSync2 = playAt(0).colors.slice().sort().join('') === facelets(play.state).slice().sort().join('');
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.moves=0;
  const uc=CLUSTERS[0]; const b0=-Math.PI/2, b1=b0+1.0;
  cv.dispatchEvent(new PointerEvent('pointerdown', ptd(uc[0]+Math.cos(b0)*40, uc[1]+Math.sin(b0)*40)));
  cv.dispatchEvent(new PointerEvent('pointermove', ptd(uc[0]+Math.cos(b1)*40, uc[1]+Math.sin(b1)*40)));
  cv.dispatchEvent(new PointerEvent('pointerup', ptd(uc[0]+Math.cos(b1)*40, uc[1]+Math.sin(b1)*40)));
  r.faceTwistQueued = play.queue.length===1 && play.queue[0].ax===1 && play.queue[0].ly===1;
  for(let k=0;k<12;k++) playAt(0.05);
  r.faceTwistApplied = play.moves===1 && !isSolved(facelets(play.state));
  cv.dispatchEvent(new PointerEvent('pointermove', ptd(CLUSTERS[2][0], CLUSTERS[2][1])));
  r.hoverFace = !!play.hover && play.hover.kind==='face' && play.hover.i===2;
  tutOpen(0);
  r.layout = { iw:innerWidth, ih:innerHeight, mode:(innerWidth/innerHeight>=1.02)?'wide':'tall', w:L.w, h:L.h, scl:+scl.toFixed(3), ox:+ox.toFixed(1),
               diagCenterX:+partMap('diag',DIAG_C.x,DIAG_C.y)[0].toFixed(1), cardX0:+((L.w-Math.min(790,L.w-40))/2).toFixed(1) };
  tutClose();
  tutOpen(0);
  r.tutOpen = tut.active===true && mode==='play';
  r.tutStep0 = tut.step===0 && TUT[0].btn==='下一步';
  tutGo(1); play.lastSource='cube'; play.moves=tut.baseMoves+1; tutTick();
  r.tutActAdvance = tut.step===2;
  tutGo(4); drawTutorial(ctx);
  const sb = tut.btns.filter(function(b){ return b.id==='skip'; })[0];
  r.tutBtnHit = !!sb && tutHit(sb.x+4, sb.y+4)==='skip';
  tutClose(); r.tutClosed = tut.active===false;
  mode='demo';
  return r;
}
if(new URLSearchParams(location.search).get('test')==='1'){
  document.title = 'TEST ' + JSON.stringify(selfTest());
}
if(qpPlay!==null){ mode='play'; play.state=baseState(); play.anim=null; play.moves=0;
  play.queue = qpPlay? qpPlay.split(',').map(parseMove) : []; setHint(); }
if(qpRd!==null){ const parts=qpRd.split(':').map(Number); mode='play'; play.ringDrag={kind:'ring', i:parts[0], a0:-Math.PI/2, acc:parts[1]}; setHint(); }
tutLoad();
if(qpTut!==null){ tutOpen(0); tutGo(parseInt(qpTut,10)||0); }
window.__orbit = {
  seek(t){ seekT=t; mode='demo'; }, resume(){ seekT=null; t0=performance.now(); },
  setMode(m){ mode=m; setHint(); },
  get phase(){ return seekT!==null?demoAt(seekT).phase:(mode==='demo'?demoAt(((performance.now()-t0)/1000)%T.end).phase:'PLAY'); },
  facelets(){ return facelets(mode==='play'?play.state:demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end).state); },
  colors(){ return (mode==='play'?playAt(0):demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end)).colors; },
  solved(){ return isSolved(this.facelets()); },
  moveCount(){ return mode==='play'?play.moves:demoAt(seekT!==null?seekT:0).moveCount; },
  rings:RINGS, slots:SLOTS, timeline:T,
  tut:{ open:tutOpen, close:tutClose, go:tutGo, get active(){ return tut.active; }, get step(){ return tut.step; },
        get btns(){ return tut.btns.slice(); }, steps:TUT.length }
};
