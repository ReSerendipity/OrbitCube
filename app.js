'use strict';
/* ================= 常量（几何/调色板源自视频实测，见 docs/01 与 evidence/slots_ordered.json） ================= */
const DW = 1202, DH = 1080;
/* 主题变量：默认奶油白=源视频实测底色（docs/01），深色主题只换背景/线条/文字，绝不动 COLORS 贴纸色。
 * 单一来源：初值一律从 THEMES.light 派生，避免与主题表各写一份字面量后漂移。 */
const THEMES = {
  light: { bg:'#f8f5ec', ink:'#2b2b28', ring:'#a7a195', body:'#f0f0ee', seam:'#c9c9c6',
           card:'#fffdf6', card2:'#efe9db', line:'#d8d2c4', text2:'#4a463f', muted:'#6b665c',
           panel:'rgba(255,253,246,0.96)', field:'#fffdf6', fieldText:'#2b2b28' },
  dark:  { bg:'#0f181c', ink:'#e9e6dc', ring:'#4b5d66', body:'#26343b', seam:'#3b4d55',
           card:'#1a252a', card2:'#243139', line:'#3a4a52', text2:'#cdd6d2', muted:'#9fb0b2',
           panel:'rgba(18,28,33,0.96)', field:'#1b262b', fieldText:'#e8e4d8' }
};
let BG = THEMES.light.bg, INK = THEMES.light.ink, RING_COL = THEMES.light.ring,
    BODY = THEMES.light.body, SEAM = THEMES.light.seam;
let CARD = THEMES.light.card, CARD2 = THEMES.light.card2, CARD_LINE = THEMES.light.line,
    TEXT2 = THEMES.light.text2, MUTED = THEMES.light.muted, PANEL = THEMES.light.panel;
/* 工具 HUD 运行时状态。shown=false 用于 ?t/?play/?test 证据帧，确保演示画面本体零 UI */
const ui = { open:false, tab:0, shown:true, theme:'light', zoom:1, explode:0,
             toast:'', toastUntil:0, btns:[], slider:null, sliderDrag:false, panel:null, field:null,
             scroll:0, scrollMax:0, scrollDrag:null, contentStart:0, contentH:0, contentTab:-1 };
function applyTheme(name){
  const t = THEMES[name==='dark'?'dark':'light'];
  ui.theme = name==='dark'?'dark':'light';
  BG=t.bg; INK=t.ink; RING_COL=t.ring; BODY=t.body; SEAM=t.seam;
  CARD=t.card; CARD2=t.card2; CARD_LINE=t.line; TEXT2=t.text2; MUTED=t.muted; PANEL=t.panel;
  document.body.style.background = BG;
  if(typeof hint!=='undefined') hint.style.color = MUTED;
  if(typeof tapHintEl!=='undefined' && tapHintEl){ tapHintEl.style.background=t.panel; tapHintEl.style.color=t.text2; tapHintEl.style.borderColor=t.line; }
  if(typeof fx!=='undefined'){ fx.style.background=t.field; fx.style.color=t.fieldText; fx.style.borderColor=t.ring; }
}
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
/* easeIO 的反函数：演示层返回的是缓动后进度，接管搬进 play.anim 前要还原成线性进度，
 * 否则渲染层会二次缓动，接管瞬间姿态会往回跳。 */
const unEaseIO = y => { y=clamp(y,0,1); return y<.5 ? Math.cbrt(y/4) : 1-Math.cbrt(2*(1-y))/2; };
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
 * span=弧段角宽（源 f106 r218 掩码实测 142.9°，取 143°），peak/a0/a1=alpha 曲线端点，opaque=不透明。 */
const TRAIL_ARC = { half:12, col:'rgb(91,109,118)', span:143*Math.PI/180, peak:1.0, a0:0.0, a1:1.0, opaque:true };
/* 拖尾弧段：源帧里是外环 r218 上一条固定角宽的暗灰带，位置跟着本层色点转动的角向重心走。
 * 旧实现取「hop 角向区间并集」→ 常覆盖全环（源实测仅 142.9°）；现改为以 hop 端点角均值锚定、
 * 固定 143° 角宽，既保留随层转动的方向感，也不再画成整圈。 */
function trailArcs(hops){
  if(!hops || !hops.length) return [];
  let sx=0, sy=0;
  for(const hp of hops){ sx += hp.from[0]-DIAG_C.x + hp.to[0]-DIAG_C.x;
    sy += hp.from[1]-DIAG_C.y + hp.to[1]-DIAG_C.y; }
  if(Math.abs(sx)<1e-6 && Math.abs(sy)<1e-6) return [];
  const mean = Math.atan2(sy, sx), half = TRAIL_ARC.span/2;
  return [{ring:RINGS[0], a0:mean-half, a1:mean+half}];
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
const CLUSTER_R = 45;
function parseMove(tok){ const m=MOVES[tok[0]]; const q = tok.includes('2')?2:1; const dr = tok.includes("'")?-m.dr:m.dr;
  return {ax:m.ax, ly:m.ly, dr, q, tok}; }
const TOKEN_RE = /^[UDLRFBMES](2|')?$/;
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
/* 最小代价指派（匈牙利算法，e-maxx 版，O(n³)，n=同色点数 ≤9）。
 * 输入 cost[i][j] 为源点 i 到目标点 j 的距离；返回 row→col 下标。 */
function minAssign(cost){
  const n=cost.length; if(!n) return [];
  const u=new Array(n+1).fill(0), v=new Array(n+1).fill(0), p=new Array(n+1).fill(0), way=new Array(n+1).fill(0);
  for(let i=1;i<=n;i++){ p[0]=i; let j0=0;
    const minv=new Array(n+1).fill(Infinity), used=new Array(n+1).fill(false);
    do{ used[j0]=true; const i0=p[j0]; let delta=Infinity, j1=0;
      for(let j=1;j<=n;j++) if(!used[j]){ const cur=cost[i0-1][j-1]-u[i0]-v[j];
        if(cur<minv[j]){ minv[j]=cur; way[j]=j0; }
        if(minv[j]<delta){ delta=minv[j]; j1=j; } }
      for(let j=0;j<=n;j++){ if(used[j]){ u[p[j]]+=delta; v[j]-=delta; } else minv[j]-=delta; }
      j0=j1;
    } while(p[j0]!==0);
    do{ const j1=way[j0]; p[j0]=p[j1]; j0=j1; } while(j0);
  }
  const ans=new Array(n).fill(-1);
  for(let j=1;j<=n;j++) if(p[j]>0) ans[p[j]-1]=j-1;
  return ans;
}
/* 同色全局最小代价配对：旧版按目标顺序贪心取最近源点，遇对称/等距会配错；
 * 现按 before/after 分色分组，每组跑匈牙利求总距离最小解，hops 数量恒等于实际移动贴纸数。 */
function pairHops(before,after){
  const srcBy={}, dstBy={};
  for(let i=0;i<54;i++) if(before[i]!==after[i]){
    (srcBy[before[i]]=srcBy[before[i]]||[]).push(i);
    (dstBy[after[i]]=dstBy[after[i]]||[]).push(i);
  }
  const hops=[], left=new Set(), arrived=new Set();
  for(const col in srcBy){ const S=srcBy[col], D=dstBy[col];
    if(!D || S.length!==D.length) continue;
    const cost=S.map(s => D.map(d => { const a=SLOT_LIST[s], b=SLOT_LIST[d];
      return Math.hypot(a[0]-b[0], a[1]-b[1]); }));
    const asg=minAssign(cost);
    for(let k=0;k<S.length;k++){ const d=D[asg[k]];
      left.add(S[k]); arrived.add(d);
      hops.push({from:SLOT_LIST[S[k]], to:SLOT_LIST[d], col:COLORS[col], white:col==='D'}); }
  }
  return {hops, left, arrived};
}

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
    const ph=pairHops(before,after); d.turn={mv:mv, prog:prog, before:before, after:after, hops:ph.hops, left:ph.left, arrived:ph.arrived}; d.colors=before;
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
  /* 爆炸展开时整体略缩：外圈 cubie 会沿径向再走 1.15 个格，不缩会在画布左缘被裁掉 */
  const scale=d.cubeScale*(1-0.14*(d.explode||0)), center=CUBE_C, CELL=EDGE/3, h=CELL/2;
  const extra = d.turn ? rotAxis(d.turn.mv.ax, d.turn.mv.dr*d.turn.mv.q*Math.PI/2*d.turn.prog) : null;
  const ex = d.explode||0;
  const faces=[];
  for(const c of d.state){ const inLayer = extra && c.p[d.turn.mv.ax]===d.turn.mv.ly;
    const R = inLayer ? extra : ident();
    let p = mvec(R, c.p.map(v=>v*CELL));
    if(ex>0.001){ const len=Math.hypot(p[0],p[1],p[2])||1; const off=ex*CELL*1.15;
      p=[p[0]+p[0]/len*off, p[1]+p[1]/len*off, p[2]+p[2]/len*off]; }
    const O = mmul(R, c.o);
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
      const cp = partMap('cube', sp[0], sp[1]);
      const dq = partInv('diag', cp[0], cp[1]);
      const a=[dq[0],dq[1]], b=s, c=[(a[0]+b[0])/2, (a[1]+b[1])/2 - 90];
      const q=bez(a,c,b,p);
      ctx.save(); ctx.beginPath(); ctx.arc(q[0],q[1],DOT_R*1.25,0,Math.PI*2);
      ctx.fillStyle=COLORS[d.colors[i]]; ctx.fill();
      ctx.globalAlpha=p; ctx.lineWidth=DOT_LW; ctx.strokeStyle=INK; ctx.stroke(); ctx.restore();
      continue; }
    drawDot(ctx,s[0],s[1],d.colors[i],1);
  }
  if(d.turn){ const pr=d.turn.prog;
    /* WO-S18：环带弧段拖尾。源右图在转层窗口内出现随进度渐显渐隐的固定弧段色带
     * （f106 掩码实测：外环 r218 一条 142.9° 暗灰带，径向 ±12px），与色点 hop 轨迹分开绘制。
     * 现取「hop 端点角均值 ± 71.5°」锚定弧段位置与角宽，量化见 evidence/impl/wo_s18_trail_metrics.json。 */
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
const play = { state: baseState(), queue: [], anim: null, yaw:0, pitch:0, roll:0, moves:0, ringDrag:null, hover:null, lastSource:null,
  history:[], scramble:[], scrambleText:'', solveText:'', batch:null, tStart:0, tElapsed:0, tRunning:false, roundActive:false,
  review:[], reviewIndex:0, reviewActive:false };

/* --- 本地成绩 / 每日挑战 / 音效（可玩模式的附属状态） --- */
const stats = { best:null, last:[], solves:0, daily:null };
const challenge = { active:false, failed:false, limit:40, key:'' };
const sfx = { on:false, ctx:null, noise:null, combo:0, lastTurn:0 };
let recordBlocked=false, userActivated=false;
function statsLoad(){
  try{ const o=JSON.parse(localStorage.getItem('orbitcube.stats')||'null'); if(!o||typeof o!=='object') return;
    if(o.best&&isFinite(o.best.t)&&isFinite(o.best.m)) stats.best={t:+o.best.t,m:Math.max(0,o.best.m|0)};
    if(Array.isArray(o.last)) stats.last=o.last.filter(function(r){ return r&&isFinite(r.t)&&isFinite(r.m); })
      .map(function(r){ return {t:+r.t,m:Math.max(0,r.m|0),ts:+r.ts||0,face:typeof r.face==='string'?r.face:''}; }).slice(-20);
    stats.solves=Math.max(0,o.solves|0);
    if(o.daily&&typeof o.daily.date==='string'&&isFinite(o.daily.t)) stats.daily={date:o.daily.date,t:+o.daily.t,m:Math.max(0,o.daily.m|0)};
  }catch(_){ }
}
function statsSave(){ if(recordBlocked) return;
  try{ localStorage.setItem('orbitcube.stats',JSON.stringify({best:stats.best,last:stats.last,solves:stats.solves,daily:stats.daily})); }catch(_){ }
}
function ao5Of(times){ if(!times||times.length<5) return null;
  const a=times.slice(-5).sort(function(x,y){ return x-y; }).slice(1,4);
  return (a[0]+a[1]+a[2])/3; }
function recordSolve(moves,time,isDaily){
  if(recordBlocked||!isFinite(time)||time<=0) return false;
  const rec={t:Math.round(time*100)/100,m:Math.max(0,moves|0),ts:Date.now(),face:facelets(play.state).join('')};
  stats.last.push(rec); while(stats.last.length>20) stats.last.shift();
  stats.solves++;
  let pb=false;
  if(!stats.best||rec.t<stats.best.t||(rec.t===stats.best.t&&rec.m<stats.best.m)){ stats.best={t:rec.t,m:rec.m}; pb=true; }
  if(isDaily&&challenge.key&&(!stats.daily||stats.daily.date!==challenge.key||rec.t<stats.daily.t))
    stats.daily={date:challenge.key,t:rec.t,m:rec.m};
  statsSave(); return pb; }
function dayKey(d){ d=d||new Date(); const p=function(n){ return (n<10?'0':'')+n; };
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
function seedNum(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function mulberry32(a){ return function(){ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function fmtSec(v){ return v.toFixed(2); }
/* --- 转层音效：纯 WebAudio 合成转轴声「硬撞击 + 颗粒摩擦 + 落位共振」，按轴/方向/双层/双击变音色 --- */
const SFX_AXIS_F = [392.00, 329.63, 261.63];   // ax 0:R/L 1:U/D 2:F/B 的基础音（G4 / E4 / C4）
const SFX_GAIN = 62.0;  /* 离散咔嗒串校准：34 时 peak -22.3dBFS（真实 -17.3），提到 62 对齐真实电平 */
function sfxCtx(){
  let ctx=sfx.ctx;
  try{ if(!ctx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return null; ctx=sfx.ctx=new AC(); }
    if(ctx.state==='suspended') ctx.resume();
  }catch(_){ return null; }
  return ctx;
}
function sfxNoiseBuf(ctx){
  if(!sfx.noise){ const len=Math.max(1,Math.ceil(ctx.sampleRate*0.4));
    const buf=ctx.createBuffer(1,len,ctx.sampleRate), data=buf.getChannelData(0);
    for(let i=0;i<len;i++) data[i]=Math.random()*2-1; sfx.noise=buf; }
  return sfx.noise;
}
function sfxBurst(dur, tau, ctx){
  /* 指数衰减噪声：Hertz 接触的 0.2–1ms 激励脉冲（采样级包络，避免 GainNode 斜坡的爆音） */
  const n=Math.max(1,Math.ceil(ctx.sampleRate*dur)), buf=ctx.createBuffer(1,n,ctx.sampleRate), d=buf.getChannelData(0);
  const k=ctx.sampleRate*tau;
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.exp(-i/k);
  return buf;
}
function sfxRes(t, freq, q, decay, peak, ctx, ex){
  /* 单模态谐振器：撞击后物体自由振铃，衰减快慢是材质的主要听感线索 */
  const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), g=ctx.createGain();
  src.buffer=ex; bp.type='bandpass'; bp.frequency.value=freq; bp.Q.value=q;
  g.gain.setValueAtTime(peak,t); g.gain.exponentialRampToValueAtTime(0.0001,t+decay);
  src.connect(bp); bp.connect(g); g.connect(ctx.destination);
  src.start(t); src.stop(t+decay+0.02);
}
function sfxImpact(t, strength, bright, ctx){
  /* 真实碰撞 = 宽带直接辐射 + 结构谐振。原高通瞬态把能量全留在高频、听着尖，
   * 改为 1.4k 带通瞬态：保留清晰度但不带高频拖尾。 */
  const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), g=ctx.createGain();
  src.buffer=sfxBurst(0.010,0.0018,ctx); bp.type='bandpass'; bp.Q.value=0.7; bp.frequency.value=1400;
  g.gain.setValueAtTime(0.014*SFX_GAIN*strength,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.011);
  src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t); src.stop(t+0.013);
  /* 三峰增益按真实录音重配：1.4k 主峰 / 4.6k 次峰 / 12.5k 仅微量咬合感；
   * Q 值同步降低，避免窄带共振把某个频点推尖。 */
  const ex=sfxBurst(0.0008,0.0004,ctx);
  sfxRes(t,1400,4,0.055,0.030*SFX_GAIN*strength,ctx,ex);
  sfxRes(t,4600*bright,6,0.030,0.030*SFX_GAIN*strength,ctx,ex);
  sfxRes(t,12500*bright,5,0.014,0.0025*SFX_GAIN*strength,ctx,ex);
}
function sfxSlide(t, dur, center, gain, ctx){
  /* 真实录音的包络纹理：250ms 内 11 个局部峰、超过峰值 30% 的时间仅占 4%
   * ——是「一串离散咔嗒」，不是连续摩擦铺底。旧版连续带通噪声 duty30=0.72，
   * 听感就是「刷油漆」。这里改为一串 10–18ms 的短脉冲，事件之间留静音。 */
  const n=8+((Math.random()*4)|0);
  for(let i=0;i<n;i++){
    const p=i/n;
    const ct=t+dur*(0.04+0.88*p)*(0.88+Math.random()*0.24);
    const blen=0.010+Math.random()*0.008;
    /* 每个咔嗒 = 短带通噪声脉冲（主体）+ 一次轻谐振（体感）；强度有起伏但不铺底 */
    const amp=gain*(0.7+Math.random()*0.9)*(0.6+0.4*Math.sin(Math.PI*p));
    const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), g=ctx.createGain();
    src.buffer=sfxNoiseBuf(ctx); bp.type='bandpass'; bp.Q.value=1.2;
    bp.frequency.value=center*(0.7+Math.random()*0.6);
    g.gain.setValueAtTime(0.0001,ct);
    g.gain.linearRampToValueAtTime(amp,ct+0.0012);
    g.gain.exponentialRampToValueAtTime(0.0001,ct+blen);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(ct); src.stop(ct+blen+0.01);
    if(i%2===0){
      const ex=sfxBurst(0.002,0.0006,ctx);
      sfxRes(ct,900+Math.random()*600,3,0.012,amp*0.55,ctx,ex);
    }
  }
}
function sfxSnap(t, strength, pitch, ctx){
  /* 到位后 3–8ms 的磁吸 / 卡角过位：带通噪声 + 下坠短谐振，频段下移避免尖刺 */
  const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), g=ctx.createGain();
  src.buffer=sfxBurst(0.004,0.0012,ctx); bp.type='bandpass'; bp.Q.value=0.9; bp.frequency.value=1800;
  g.gain.setValueAtTime(0.012*SFX_GAIN*strength,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.008);
  src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t); src.stop(t+0.01);
  const o=ctx.createOscillator(), g2=ctx.createGain();
  o.type='triangle'; o.frequency.setValueAtTime(1800*pitch,t);
  o.frequency.exponentialRampToValueAtTime(1200*pitch,t+0.006);
  g2.gain.setValueAtTime(0.006*SFX_GAIN*strength,t); g2.gain.exponentialRampToValueAtTime(0.0001,t+0.012);
  o.connect(g2); g2.connect(ctx.destination); o.start(t); o.stop(t+0.02);
}
function sfxTurn(mv){
  if(!sfx.on||!userActivated||QP.get('test')==='1'||!mv) return;
  const ctx=sfxCtx(); if(!ctx) return;
  const t=ctx.currentTime+0.002;
  const mid=mv.ly===0, dir=mv.dr>0?1:-1, two=mv.q===2;
  /* 每次转动整体抖动 ±8–12%：固定参数连播两下立刻听出「电子游戏」 */
  const dur=(two?0.34:0.30)*(0.92+Math.random()*0.16);
  const st=0.9+Math.random()*0.2;
  const bright=(mid?0.90:1)*(1+(SFX_AXIS_F[mv.ax]/330-1)*0.25)*(1+(Math.random()-0.5)*0.12);  /* 轴差异只作 ±6% 微调，不再整体推高 19% */
  const now=performance.now();
  sfx.combo=(sfx.lastTurn&&now-sfx.lastTurn<420)?Math.min(sfx.combo+1,6):0; sfx.lastTurn=now;
  const k=1+sfx.combo*0.02;
  sfxImpact(t,0.45*st*k,bright*k,ctx);                                                  // ① 起转冲击（弱）
  const center=(mid?1800:2400)*(dir>0?1:0.92)*(0.92+Math.random()*0.16);  /* 摩擦粗糙层中心从 3.4k 降到 2.4k */
  sfxSlide(t+0.008,dur*0.92,center,(0.007+(mid?0.001:0.002))*SFX_GAIN*k,ctx);           // ② 摩擦（持续主角 + 过位小峰串）
  const land=t+dur*0.85;
  sfxImpact(land,1.0*st*k,bright*k,ctx);                                                // ③ 到位冲击（最响）
  sfxSnap(land+0.003+Math.random()*0.005,0.6*st*k,1+(Math.random()-0.5)*0.12,ctx);      // ④ 磁吸卡扣
}
function sfxPlay(kind){
  if(!sfx.on||!userActivated||QP.get('test')==='1') return;
  const ctx=sfxCtx(); if(!ctx) return;
  try{ const t=ctx.currentTime;
    if(kind==='win'){ [523.25,659.25,783.99].forEach(function(f,i){
        const o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.value=f;
        g.gain.setValueAtTime(0,t+i*0.10); g.gain.linearRampToValueAtTime(0.11,t+i*0.10+0.02);
        g.gain.exponentialRampToValueAtTime(0.001,t+i*0.10+0.30); o.connect(g); g.connect(ctx.destination);
        o.start(t+i*0.10); o.stop(t+i*0.10+0.32); }); return; }
    if(kind==='fail'){ const o=ctx.createOscillator(),g=ctx.createGain(); o.type='sawtooth'; o.frequency.value=190;
      o.frequency.linearRampToValueAtTime(120,t+0.24); g.gain.setValueAtTime(0.09,t);
      g.gain.exponentialRampToValueAtTime(0.001,t+0.26); o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t+0.28); return; }
    const o=ctx.createOscillator(),g=ctx.createGain(); o.type='triangle'; o.frequency.value=540;
    o.frequency.linearRampToValueAtTime(380,t+0.055); g.gain.setValueAtTime(0.10,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+0.07); o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t+0.08);
  }catch(_){ } }
function buzz(p){ if(!userActivated||QP.get('test')==='1') return; if(navigator.vibrate){ try{ navigator.vibrate(p); }catch(_){ } } }
function setSfx(on){ sfx.on=!!on; try{ localStorage.setItem('orbitcube.sfx',sfx.on?'1':'0'); }catch(_){ }
  showToast(sfx.on?'音效/震动已开':'音效/震动已关'); if(sfx.on) sfxTurn(parseMove('R')); }   /* 开关键直接播一次转层音，作为可听反馈 */

function elapsedSec(){ return play.tRunning ? play.tElapsed+(performance.now()-play.tStart)/1000 : play.tElapsed; }
function startTimer(){ if(play.tRunning) return; play.tElapsed=0; play.tStart=performance.now(); play.tRunning=true; play.roundActive=true; }
function stopTimer(){ play.tElapsed=elapsedSec(); play.tRunning=false; }
function resetTimer(){ play.tElapsed=0; play.tStart=0; play.tRunning=false; }
/* 本局收口：停表 + 清「打乱 + 操作」记录，避免残留 scramble 污染下一轮还原/复位 */
function endRound(){ stopTimer(); play.roundActive=false; play.review=play.scramble.concat(play.history); play.reviewIndex=play.review.length;
  play.history=[]; play.scramble=[]; play.scrambleText=''; }
function playAt(dt){
  /* 低帧率不再慢放：把一帧的 dt 一次性喂完，允许同一帧内连续收口多个排队转层（上限 8 步防死循环）。
   * 旧实现每帧只推进一个 anim，dt 又被钳到 50ms，低端机上队列会越拖越长。 */
  let left=dt;
  for(let guard=0; guard<8 && left>1e-4; guard++){
    if(!play.anim && play.queue.length){ const mv=play.queue.shift();
      const before=facelets(play.state); const after=facelets(applyMove(cloneState(play.state),mv));
      const ph=pairHops(before,after); play.anim={mv:mv, prog:0, before:before, after:after, hops:ph.hops, left:ph.left, arrived:ph.arrived};
      if(!play.batch&&!mv.silent&&!mv.review) sfxTurn(mv); }   /* 起转即排程，落位音随 0.3s 动画包络同步 */
    if(!play.anim) break;
    const dur=play.batch?0.10:0.3, need=(1-play.anim.prog)*dur;
    if(left<need){ play.anim.prog += left/dur; break; }
    left -= need; play.anim.prog=1;
    const done=play.anim; applyMove(play.state, done.mv);
    if(done.mv.undo){
      if(done.mv.undoIndex!==undefined && play.history[done.mv.undoIndex]===done.mv.undoTok) play.history.splice(done.mv.undoIndex,1);
      else { const at=play.history.lastIndexOf(done.mv.undoTok); if(at>=0) play.history.splice(at,1); }
      play.moves=Math.max(0,play.moves-1);
    } else if(done.mv.review){
      play.reviewIndex=clamp(play.reviewIndex+(done.mv.reviewDir||1),0,play.review.length);
    } else if(!play.batch && !done.mv.silent) play.moves++;
    play.anim=null;
    if(!play.batch&&!done.mv.silent&&!done.mv.review) buzz(8);   /* 转层音效已在起转时排程，收口只留震动 */
    if(challenge.active&&!play.batch&&play.moves>challenge.limit){
      challenge.active=false; challenge.failed=true; stopTimer(); play.roundActive=false;
      showToast('挑战失败 · 超过 '+challenge.limit+' 步',3000); sfxPlay('fail'); break; }
    if(!play.batch && play.roundActive && isSolved(facelets(play.state))){ stopTimer();
      const n=play.moves, t=play.tElapsed, wasChallenge=challenge.active, pb=recordSolve(n,t,wasChallenge);
      if(wasChallenge){ challenge.active=false; challenge.failed=false; }
      endRound();
      showToast('已还原 · '+n+' 步 · '+t.toFixed(2)+'s'+(pb?' · 新纪录':'')+(wasChallenge?' · 挑战完成':''),wasChallenge?3200:2200);
      sfxPlay('win'); buzz([30,40,30]); break; }
  }
  if(play.batch && !play.reviewActive && !play.anim && !play.queue.length){ const b=play.batch; play.batch=null;
    if(b==='scramble') startTimer();
    else if(b==='solve'){ play.moves=0; endRound(); resetTimer(); showToast('已自动复原 · 可继续练习'); } }
  const st=play.state; const colors=play.anim?play.anim.before:facelets(st);
  return { phase:'PLAY', state:st, colors, turn:play.anim?{mv:play.anim.mv, prog:easeIO(clamp(play.anim.prog,0,1)), before:play.anim.before, after:play.anim.after, hops:play.anim.hops, left:play.anim.left, arrived:play.anim.arrived}:null,
    cubeScale:1, cubeAlpha:1, ringProg:new Array(9).fill(1), flyIn:null, flyOut:null, showDots:true,
    spin:{yaw:play.yaw,pitch:play.pitch,roll:play.roll}, moveCount:play.moves, solvedNow:isSolved(colors), black:false,
    ringDrag:play.ringDrag, hover:play.hover, labels:true, explode:ui.explode,
    timer:elapsedSec(), solved:isSolved(facelets(st)), historyLen:play.history.length,
    review:play.reviewActive?{index:play.reviewIndex,total:play.review.length}:null };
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
/* 后台标签页里 setInterval 会被浏览器节流到 1 次/秒甚至冻结，BGM 变成断续的爆音；
 * 干脆在隐藏时停表、回来时把调度游标推到当前时间再重新起拍。 */
document.addEventListener('visibilitychange', function(){
  if(!bgm.on){ return; }
  if(document.hidden){ clearInterval(bgm.timer); bgm.timer=null; }
  else if(!bgm.timer && bgm.ctx){ bgm.next=bgm.ctx.currentTime+0.1; bgm.timer=setInterval(bgmTick,120); }
});

/* ================= 主循环 / 输入 ================= */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d'), hint=document.getElementById('hint'), fx=document.getElementById('fx'),
      tapHintEl=document.getElementById('tap-hint');
/* HS = HUD 文字放大系数（09 · D5）。设计空间 560×1160 在 390 宽下 scl≈0.70，15 设计 px 只剩
 * 约 10.5 屏幕 px；这里按「13 设计 px ≈ 正文」反推系数，只作用于 HUD（状态条 / 面板按钮与标签），
 * 3D 世界、魔方几何与 5 步教程（卡片固定 520 设计 px 宽，放大正文会溢出卡片）都不缩放。 */
let HS=1;
const hudPx = n => Math.ceil(n*HS);
let mode='demo', t0=performance.now(), seekT=null, last=performance.now(), hintHidden=false, dpr=1, scl=1, ox=0, oy=0;
const QP = new URLSearchParams(location.search);
/* 真实用户手势后才允许震动/创建音频上下文：Chrome 对无手势的 vibrate 会记 intervention error，
 * 证据帧与 ?test=1 不应因此变脏；合成事件（isTrusted=false）不算激活。 */
addEventListener('pointerdown',function(e){ if(e.isTrusted) userActivated=true; },true);
addEventListener('keydown',function(e){ if(e.isTrusted) userActivated=true; },true);
const qpT = QP.get('t');
if(qpT!==null && !isNaN(parseFloat(qpT))) seekT = parseFloat(qpT);
const qpPlay = QP.get('play');
const qpRd = QP.get('rd');
const qpTut = QP.get('tut');
const qpExplode = QP.get('explode'), qpScramble = QP.get('scramble');
function resize(){ dpr=window.devicePixelRatio||1; cv.width=innerWidth*dpr; cv.height=innerHeight*dpr;
  L = (innerWidth/innerHeight >= 1.02) ? LAYOUT.wide : LAYOUT.tall;
  scl=Math.min(innerWidth/L.w, innerHeight/L.h); ox=(innerWidth-L.w*scl)/2; oy=(innerHeight-L.h*scl)/2;
  /* 13 设计 px 在当前 scl 下会只剩 9.05 屏幕 px；系数按「正文 13px → 约 13 屏幕 px」反推，
   * 并向上取整，保证 12/13/14/15 设计 px 的 HUD 文字在 390 下都 ≥12 屏幕 px。 */
  HS = L===LAYOUT.tall ? Math.min(1.9, Math.max(1, 1/scl)) : 1;
  if(L===LAYOUT.wide) applyWideLayout(); else applyCubeScale();
  if(tutReady) applyDiagLayout(); }
const LAYOUT = {
  wide: { w:DW, h:DH, cube:{tx:CUBE_C.x, ty:CUBE_C.y, s:1}, diag:{tx:DIAG_C.x, ty:DIAG_C.y, s:1} },
  tall: { w:560, h:1160, cube:{tx:280, ty:300, s:1}, diag:{tx:280, ty:810, s:0.92} }
};
let L = LAYOUT.wide;
/* 布局三态：默认 / 宽屏开工具（双视图缩到左侧，面板不再压右图）/ 竖屏教程聚焦右图（上移缩小，避开底部卡片）。
 * 三处只改 L.cube / L.diag 的位移与缩放，命中和绘制共用 partMap/partInv，不引入第二套坐标。 */
let tutReady=false;
const WIDE_BASE = { cube:{tx:CUBE_C.x, ty:CUBE_C.y, s:1}, diag:{tx:DIAG_C.x, ty:DIAG_C.y, s:1} };
const WIDE_TOOL = { cube:{tx:160, ty:470, s:0.62}, diag:{tx:444, ty:470, s:0.62} };
const DIAG_TALL_BASE = { tx:280, ty:810, s:0.92 };
const DIAG_TALL_TUT  = { tx:280, ty:680, s:0.78 };
function applyCubeScale(){
  /* 宽屏开面板时双视图是一组：缩放同步作用于两图，并封顶 108%（0.62×1.08≈0.67，
   * 再大会越过 600 设计 px 的左栏压到面板或裁出画布）。 */
  if(L===LAYOUT.wide && ui.open){ const k=0.62*Math.min(ui.zoom,1.08); L.cube.s=k; L.diag.s=k; }
  else L.cube.s=ui.zoom; }
function applyWideLayout(){ if(L!==LAYOUT.wide) return;
  const c=ui.open?WIDE_TOOL.cube:WIDE_BASE.cube, d=ui.open?WIDE_TOOL.diag:WIDE_BASE.diag;
  L.cube.tx=c.tx; L.cube.ty=c.ty; L.diag.tx=d.tx; L.diag.ty=d.ty; L.diag.s=d.s; applyCubeScale(); }
function applyDiagLayout(){ if(!tutReady||L!==LAYOUT.tall) return;
  const focus = tut.active && TUT[tut.step] && TUT[tut.step].holes.some(function(h){ return h.part==='diag'; });
  const t=focus?DIAG_TALL_TUT:DIAG_TALL_BASE; L.diag.tx=t.tx; L.diag.ty=t.ty; L.diag.s=t.s; }
/* 面板开合统一入口：宽屏要同步压缩/还原双视图，避免只在某一条路径上漏改 */
function setPanelOpen(v){ ui.open=!!v;
  if(ui.open && L===LAYOUT.wide && ui.zoom>1.08) ui.zoom=1.08; /* 面板开时把缩放收回可用上限，避免滑杆读数虚高 */
  if(L===LAYOUT.wide) applyWideLayout(); }
function partOf(name){ return name==='cube' ? L.cube : L.diag; }
function partOrigin(name){ return name==='cube' ? CUBE_C : DIAG_C; }
function partMap(name,x,y){ const t=partOf(name), o=partOrigin(name); return [(x-o.x)*t.s+t.tx, (y-o.y)*t.s+t.ty]; }
function partInv(name,X,Y){ const t=partOf(name), o=partOrigin(name); return [(X-t.tx)/t.s+o.x, (Y-t.ty)/t.s+o.y]; }
function withPart(c2,name,fn){ const t=partOf(name), o=partOrigin(name);
  c2.save(); c2.translate(t.tx,t.ty); c2.scale(t.s,t.s); c2.translate(-o.x,-o.y); fn(); c2.restore(); }
addEventListener('resize',resize); resize();
function frame(now){ const dt=Math.min(0.25,(now-last)/1000); last=now;
  let d;
  if(mode==='demo'){ const t = seekT!==null ? seekT : ((now-t0)/1000)%T.end; d=demoAt(t);
    if(qpT===null){ const PH={INTRO_CUBE:'入场',DRAW_RINGS:'描圆',FLY_IN:'飞入',SOLVING:'复原',HOLD_SPIN:'视角秀',FLY_OUT:'飞回',ERASE_RINGS:'擦除',FADE_OUT:'淡出',BLACK:'黑场'};
      const txt = `演示 · ${PH[d.phase]||d.phase} · 剩 ${Math.max(0,T.end-t).toFixed(1)}s · 拖动魔方或右图即接管 · 空格可玩 · H 隐藏`;
      if(hint.textContent!==txt) hint.textContent = txt;
      hint.classList.toggle('on', !hintHidden); } }
  else d=playAt(dt);
  if(mode==='play'&&ui.shown) hint.classList.toggle('on', !hintHidden && !tut.active && !ui.open);
  ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = d.black?'#000':BG; ctx.fillRect(0,0,cv.width,cv.height);
  if(!d.black){ ctx.setTransform(dpr*scl,0,0,dpr*scl,dpr*ox,dpr*oy);
    withPart(ctx,'cube', function(){ drawCube(ctx,d,d.spin); });
    withPart(ctx,'diag', function(){ drawDiagram(ctx,d,d.spin); });
    if(tut.active){ tutTick(); drawTutorial(ctx); }
    else if(mode==='play'&&ui.shown) drawHUD(ctx,d); }
  syncField();
  requestAnimationFrame(frame); }
requestAnimationFrame(frame);
function setHint(){ if(mode==='play'){ const s='左：拖层/点击面 · 右：拧色团=转面、拖灰环=中层 · 空白拖拽视角 · 键盘 U D L R F B M E S +Shift · P 工具 · Z 撤销 · 空格演示 · T 教程 · A 音乐 · V 音效 · ? 帮助 · H 隐藏';
    if(hint.textContent!==s) hint.textContent = s; }
  hint.classList.toggle('on', !hintHidden && mode==='play' && !tut.active && ui.shown); }
setHint();
addEventListener('keydown', e => {
  if(document.activeElement===fx){ if(e.key==='Enter'){ runFormula(); fx.blur(); } else if(e.key==='Escape'){ fx.blur(); } return; }
  if(helpEl){ if(e.key==='Escape') closeHelp(); return; }
  if(e.key==='t'||e.key==='T'){ if(tut.active) tutClose(); else tutOpen(0); return; }
  if(e.key==='Escape'&&tut.active){ tutClose(); return; }
  if(e.key==='?'||(e.key==='/'&&e.shiftKey)){ showHelp(); return; }
  if(e.code==='Space'){ e.preventDefault();
    if(mode==='demo') enterPlay(); else { mode='demo'; play.ringDrag=null; t0=performance.now(); setHint(); } return; }
  if(e.key==='a'||e.key==='A'){ bgmToggle(); return; }
  if(e.key==='v'||e.key==='V'){ setSfx(!sfx.on); return; }
  if(e.key==='h'||e.key==='H'){ hintHidden=!hintHidden; setHint(); return; }
  if(e.key==='p'||e.key==='P'){ if(mode==='play'){ setPanelOpen(!ui.open); showToast(ui.open?'工具面板已展开':'工具面板已收起'); } return; }
  if(e.key==='z'||e.key==='Z'){ if(mode==='play') undoMove(); return; }
  if(mode!=='play') return;
  const k=e.key.toUpperCase();
  if(MOVES[k]) queueMove(parseMove(k+(e.shiftKey?"'":'')),'key');
});
function enterPlay(withTut){
  const d=demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end);
  play.state=cloneState(d.state); play.anim=null;
  /* 演示正转到一半就接管时，把这一转的「进行中」姿态原样搬进 play，继续转完再收口；
   * 旧实现直接取上一已提交态，会把转了一半的层瞬间倒回起点（C-07）。silent 避免计进玩家步数。 */
  if(d.turn) play.anim={mv:Object.assign({},d.turn.mv,{silent:true}), prog:unEaseIO(d.turn.prog),
    before:d.turn.before, after:d.turn.after, hops:d.turn.hops, left:d.turn.left, arrived:d.turn.arrived};
  play.queue=[]; play.ringDrag=null; play.batch=null; play.moves=0;
  play.history=[]; play.scramble=[]; play.scrambleText=''; play.review=[]; play.reviewIndex=0; play.reviewActive=false; resetTimer();
  mode='play'; setHint(); tapHintHide(true);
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
let helpEl=null, helpKey=null;
/* 触屏双指捏合：单指仍走原来的拖层/拖视角，第二指落下时接管为缩放。 */
const pointers=new Map();
let pinch=null;
function dialGeom(g){ if(g.kind==='face'){ const c=CLUSTERS[g.i]; return {cx:c[0], cy:c[1], r:48}; }
  const r=RINGS[g.i]; return {cx:r.cx, cy:r.cy, r:r.r}; }
function pickCluster(x,y){ for(let f=0;f<6;f++) if(Math.hypot(x-CLUSTERS[f][0], y-CLUSTERS[f][1])<CLUSTER_R) return f; return -1; }
cv.addEventListener('pointerdown', e => { const p=designPt(e); const dp=partInv('diag',p[0],p[1]), cp=partInv('cube',p[0],p[1]);
  if(tut.active){ const id=tutHit(p[0],p[1]);
    if(id==='skip'||id==='next'||id==='prev'){ if(id==='skip') tutClose(); else if(id==='next') tutNext(); else tutGo(tut.step-1); return; } }
  /* HUD 命中优先：面板/状态条内的手势不穿透到魔方，避免竞品「在下半屏滑动误转层」的问题 */
  if(mode==='play'&&ui.shown&&uiHitLayer(p[0],p[1])) return;
  if(mode==='demo') enterPlay();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>=2){
    if(!pinch){ const pts=Array.from(pointers.values());
      pinch={d:Math.max(1,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)),z:ui.zoom}; }
    drag=null; play.ringDrag=null; ui.sliderDrag=false; ui.scrollDrag=false;
    try{ cv.setPointerCapture(e.pointerId); }catch(_){ }
    return; }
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
  if(pointers.has(e.pointerId)) pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size>=2){
    const pts=Array.from(pointers.values());
    const d=Math.max(1,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y));
    setZoom(pinch.z*(d/pinch.d)); return; }
  if(ui.sliderDrag){ setExplodeAt(p[0]); return; }
  if(ui.scrollDrag){ ui.scroll=clamp(ui.scrollDrag.base-(p[1]-ui.scrollDrag.y),0,ui.scrollMax||0); return; }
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
    const mv=dragMove(drag.hit, dx, dy); if(mv) queueMove(mv,'cube'); drag.done=true; }
  drag.x=e.clientX; drag.y=e.clientY; });
cv.addEventListener('pointerup', e => { if(ui.sliderDrag){ ui.sliderDrag=false; return; }
  pointers.delete(e.pointerId);
  if(pinch){ if(pointers.size<2){ pinch=null; drag=null; play.ringDrag=null; } return; }
  if(ui.scrollDrag){ ui.scrollDrag=false; return; } if(!drag) return;
  if(drag.kind==='dial'){ const n=Math.round(drag.acc/(Math.PI/2));
    if(n!==0){ const tok = drag.dial.kind==='face'? FACES[drag.dial.i] : RING_MOVE[drag.dial.i];
      for(let k=0;k<Math.abs(n);k++){ const mv=parseMove(tok); if(drag.acc<0) mv.dr=-mv.dr; queueMove(mv,drag.dial.kind); } }
    else showToast('不足 90°，未转层');
    play.ringDrag=null; }
  else if(drag.kind==='cube'&&!drag.done){ queueMove(parseMove(faceOfNormal(drag.hit.n)),'cube'); }
  drag=null; });
/* 触屏手势被系统抢占（来电、通知、多指缩放）时，浏览器只给 pointercancel；
 * 不清理会把 drag / ringDrag 留在半途，画面上一直挂着旋钮弧或灰环高亮。 */
function cancelPointer(){ drag=null; play.ringDrag=null; ui.sliderDrag=false; ui.scrollDrag=false; pointers.clear(); pinch=null; }
cv.addEventListener('pointercancel', cancelPointer);
cv.addEventListener('lostpointercapture', function(){ if(drag){ drag=null; play.ringDrag=null; } if(pinch){ pinch=null; pointers.clear(); } });
cv.addEventListener('wheel', function(e){ if(mode!=='play'||!ui.shown||tut.active) return; e.preventDefault();
  const wx=(e.clientX-ox)/scl, wy=(e.clientY-oy)/scl, p=ui.panel;
  if(ui.open&&ui.scrollMax>0&&p&&wx>=p.x&&wx<=p.x+p.w&&wy>=p.y&&wy<=p.y+p.h)
    ui.scroll=clamp(ui.scroll+(e.deltaY>0?40:-40),0,ui.scrollMax);
  else setZoom(ui.zoom+(e.deltaY<0?0.08:-0.08)); }, {passive:false});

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
tutReady=true;
function tutLoad(){ try{ tut.seen = localStorage.getItem('orbitcube.tut')==='1'; }catch(_){ tut.seen=false; } }
function tutStore(){ tut.seen=true; try{ localStorage.setItem('orbitcube.tut','1'); }catch(_){ } }
function tutOpen(step){ tut.active=true; tut.step=step||0; if(mode==='demo') enterPlay(false);
  play.lastSource=null; tut.baseMoves=play.moves; hint.classList.remove('on'); applyDiagLayout(); }
function tutClose(){ tut.active=false; tutStore(); setHint(); applyDiagLayout(); }
function tutGo(i){ tut.step=clamp(i,0,TUT.length-1); play.lastSource=null; tut.baseMoves=play.moves; applyDiagLayout(); }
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

/* ================= 工具 HUD（canvas 绘制 + 单个 DOM 输入框，容器仍只有两个文件） ================= */
const TURN_KEYS = ['U',"U'",'D',"D'",'L',"L'",'R',"R'",'F',"F'",'B',"B'"];
const MID_KEYS  = ['M',"M'",'E',"E'",'S',"S'"];
const LIB = [
  {name:'Sexy Move（右手法）', seq:"R U R' U'"},
  {name:'Sune（OLL 顶层翻色）', seq:"R U R' U R U2 R'"},
  {name:'T-Perm（PLL 顶层换位）', seq:"R U R' U' R' F R2 U' R' U' R U R' F'"},
  {name:'六次 Sexy 回原（自检用）', seq:"R U R' U' R U R' U' R U R' U' R U R' U' R U R' U' R U R' U'"},
  {name:'中层三连（本作特有）', seq:'M E S'}
];
const NOTATION = [
  'U 上 / D 下 / L 左 / R 右 / F 前 / B 后',
  'M E S = 三个中层（随 L / D / F 方向）',
  "' = 逆时针，2 = 转 180°，空格分隔多步",
  '右图：拧色团 = 转该面，拖灰环 = 转对应层'
];
function showToast(msg,ms){ ui.toast=msg; ui.toastUntil=performance.now()+(ms||2200); }
function dateStr(ts){ const d=new Date(ts||Date.now()), p=function(n){ return (n<10?'0':'')+n; };
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }
/* 成绩卡：六面 3×3 色块 + 时间/步数，全屏展示由用户截图；不下载、不写剪贴板。
 * 不依赖外部字体/图片，canvas 直接出图，符合单文件零依赖与小工具容器审计。 */
function shareCard(){
  const rec=stats.last.length?stats.last[stats.last.length-1]:null;
  if(!rec){ showToast('先完成一局再分享'); return; }
  const c=document.createElement('canvas'); c.width=1080; c.height=1350;
  const g=c.getContext('2d');
  g.fillStyle='#f7f2e6'; g.fillRect(0,0,1080,1350);
  g.strokeStyle='#e4ddcd'; g.lineWidth=2;
  for(const r of [300,220,150]){ g.beginPath(); g.arc(540,760,r,0,Math.PI*2); g.stroke(); }
  g.fillStyle='#2b2b28'; g.font='700 64px sans-serif'; g.fillText('OrbitCube',80,130);
  g.fillStyle='#8a8374'; g.font='600 28px sans-serif'; g.fillText('三阶魔方 × 九环轨道',82,176);
  g.fillStyle='#2b2b28'; g.font='700 150px sans-serif'; g.fillText(fmtSec(rec.t)+'s',78,390);
  g.fillStyle='#4a463f'; g.font='600 40px sans-serif'; g.fillText(rec.m+' 步 · '+dateStr(rec.ts),82,470);
  if(stats.best&&rec.t===stats.best.t&&rec.m===stats.best.m){
    g.fillStyle='#2e7d5b'; g.font='700 26px sans-serif'; g.fillText('PERSONAL BEST',82,218); }
  const fl=(rec.face&&rec.face.length===54)?rec.face.split(''):facelets(play.state), keys=['U','R','F','D','L','B'], cell=46, gap=14, fw=cell*3;
  const total=6*fw+5*gap; let fx=(1080-total)/2; const fy=650;
  for(let k=0;k<6;k++){
    const base=k*9;
    for(let rr=0;rr<3;rr++) for(let cc=0;cc<3;cc++){
      const x=fx+cc*cell, y=fy+rr*cell, key=fl[base+rr*3+cc];
      g.fillStyle=COLORS[key]||'#fff'; g.fillRect(x,y,cell,cell);
      g.strokeStyle='#2b2b28'; g.lineWidth=1.5; g.strokeRect(x,y,cell,cell);
      if(key==='D'){ g.strokeStyle='#d8d2c4'; g.strokeRect(x+3,y+3,cell-6,cell-6); } }
    g.fillStyle='#8a8374'; g.font='600 22px sans-serif'; g.textAlign='center';
    g.fillText(keys[k],fx+fw/2,fy+fw+30); g.textAlign='left';
    fx+=fw+gap; }
  g.fillStyle='#8a8374'; g.font='600 26px sans-serif';
  g.fillText('OrbitCube · 零依赖单页魔方复刻',80,1240);
  g.fillStyle='#b0a89a'; g.font='500 22px sans-serif';
  g.fillText('orbitcube · ReSerendipity',80,1280);
  const old=document.getElementById('shareCardOverlay'); if(old&&old.parentNode) old.parentNode.removeChild(old);
  const ov=document.createElement('div'); ov.id='shareCardOverlay';
  ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:30000;background:rgba(8,10,14,.86);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;';
  const s=Math.min(1,(innerWidth*0.88)/1080,(innerHeight*0.78)/1350);
  c.style.width=Math.round(1080*s)+'px'; c.style.height=Math.round(1350*s)+'px';
  c.style.borderRadius='14px'; c.style.boxShadow='0 24px 80px rgba(0,0,0,.55)';
  const tip=document.createElement('div'); tip.textContent='截图保存 · 点击任意处关闭';
  tip.style.cssText='margin-top:14px;color:#e8e2d4;font:600 14px/1.4 sans-serif;letter-spacing:.04em;';
  ov.appendChild(c); ov.appendChild(tip);
  const onKey=function(e){ if(e.key==='Escape') close(); };
  const close=function(){ ov.removeEventListener('pointerdown',close); document.removeEventListener('keydown',onKey); if(ov.parentNode) ov.parentNode.removeChild(ov); };
  ov.addEventListener('pointerdown',close); document.addEventListener('keydown',onKey);
  document.body.appendChild(ov); showToast('成绩卡已生成 · 截图保存',3000);
}
/* 帮助：DOM 说明层，不依赖外部资源；Esc / 关闭按钮 / 点遮罩退出。 */
function closeHelp(){
  if(!helpEl) return;
  if(helpEl.parentNode) helpEl.parentNode.removeChild(helpEl);
  if(helpKey) document.removeEventListener('keydown',helpKey);
  helpEl=null; helpKey=null;
}
function showHelp(){
  if(tut.active) tutClose();
  closeHelp();
  const ov=document.createElement('div'); ov.id='orbitcubeHelp';
  ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:31000;background:rgba(8,10,14,.84);overflow-y:auto;padding:18px;-webkit-overflow-scrolling:touch;';
  const card=document.createElement('div');
  card.style.cssText='position:relative;max-width:560px;margin:12px auto 28px;background:#f7f2e6;color:#2b2b28;border-radius:16px;padding:22px 20px;box-shadow:0 24px 80px rgba(0,0,0,.55);font:500 15px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;';
  card.innerHTML='<h2 style="margin:0 0 4px;font-size:24px;line-height:1.25;">OrbitCube 操作帮助</h2>'+
    '<p style="margin:0 0 14px;color:#8a8374;font-size:13px;">第一次玩，先看这五件事；其他可以边玩边试。</p>'+
    '<h3 style="margin:14px 0 4px;font-size:16px;">1. 左图与右图</h3>'+
    '<p style="margin:0;">左图是魔方本体，右图是 54 个贴纸的状态图。两边始终同步；点右图色团或拖灰环，左图会跟着转。</p>'+
    '<h3 style="margin:14px 0 4px;font-size:16px;">2. 转魔方</h3>'+
    '<p style="margin:0;">左图：按住某一层横向或纵向拖，或点一下某个面转 90°。右图：拧色团 = 转面，拖灰环 = 转中层。</p>'+
    '<h3 style="margin:14px 0 4px;font-size:16px;">3. 观察视角</h3>'+
    '<p style="margin:0;"><b>拖魔方本体是转层，不是转视角。</b>在空白处按住拖动：桌面用鼠标左键，手机用单指。左右可 360°，上下有俯仰限位。手机双指捏合缩放；桌面滚轮缩放，也可用「视图」页的缩放按钮。</p>'+
    '<h3 style="margin:14px 0 4px;font-size:16px;">4. 常用快捷键</h3>'+
    '<p style="margin:0;">P 工具面板 · T 五步教程 · Z 撤销 · V 音效/震动 · A 音乐 · H 隐藏提示 · ? 打开本帮助 · 空格 演示/接管</p>'+
    '<h3 style="margin:14px 0 4px;font-size:16px;">5. 计时、打乱与挑战</h3>'+
    '<p style="margin:0;">打乱动画结束后开始计时，复原即停。打乱步数可选 10/20/30/50（默认 20）；每日挑战固定 20 步、40 步内还原，禁撤销/自动还原/公式。成绩只存本机，不上传。</p>'+
    '<p style="margin:16px 0 0;color:#8a8374;font-size:13px;">提示：先按 T 看 5 步教程；随时按 ? 回到本页。</p>';
  const x=document.createElement('button'); x.type='button'; x.textContent='×'; x.setAttribute('aria-label','关闭帮助');
  x.style.cssText='position:absolute;top:8px;right:10px;width:32px;height:32px;border:0;border-radius:50%;background:#e9e2d3;color:#4a463f;font:600 22px/1 sans-serif;cursor:pointer;';
  x.addEventListener('click',closeHelp); card.appendChild(x);
  const btn=document.createElement('button'); btn.type='button'; btn.textContent='关闭帮助';
  btn.style.cssText='display:block;margin:18px auto 0;padding:10px 24px;border:0;border-radius:999px;background:#2b2b28;color:#f7f2e6;font:600 15px sans-serif;cursor:pointer;';
  btn.addEventListener('click',closeHelp);
  card.appendChild(btn); ov.appendChild(card);
  ov.addEventListener('pointerdown',function(e){ if(e.target===ov) closeHelp(); });
  helpKey=function(e){ if(e.key==='Escape') closeHelp(); };
  document.addEventListener('keydown',helpKey);
  document.body.appendChild(ov); helpEl=ov;
}
/* ===== 09 · D5 首屏「点按画面接管」一次性提示 =====
 * 演示优先不变：仅在 demo 态、3 秒后淡入一次；首次接管（点按/空格/T）后永久消失；
 * 5 秒内无操作自动淡出；pointer-events:none 保证不拦截画面手势；证据帧/?test=1 不显示。 */
let tapHintTimer=0, tapHintArmed=false;
function tapHintAllowed(){
  return !!tapHintEl && L===LAYOUT.tall && QP.get('test')!=='1' && QP.get('tools')!=='1' &&
         qpT===null && qpPlay===null && qpRd===null && qpTut===null;
}
function tapHintHide(remember){
  clearTimeout(tapHintTimer);
  if(!tapHintEl) return;
  tapHintEl.classList.remove('on'); tapHintEl.setAttribute('aria-hidden','true');
  if(remember && tapHintAllowed()){ try{ localStorage.setItem('orbitcube.taphint','1'); }catch(_){ } }
}
function tapHintArm(){
  if(tapHintArmed || !tapHintAllowed()) return;
  let seen=false; try{ seen = localStorage.getItem('orbitcube.taphint')==='1'; }catch(_){ seen=false; }
  if(seen || tut.seen) return;
  tapHintArmed=true;
  tapHintTimer=setTimeout(function(){
    if(mode!=='demo') return;
    tapHintEl.classList.add('on'); tapHintEl.setAttribute('aria-hidden','false');
    tapHintTimer=setTimeout(function(){ tapHintHide(false); },5000);
  },3000);
}
function guardExplode(){ if(ui.explode>0.01){ showToast('爆炸状态下请先合体'); return true; } return false; }
function moveToken(mv){ let key=null;
  for(const k in MOVES){ if(MOVES[k].ax===mv.ax&&MOVES[k].ly===mv.ly){ key=k; break; } }
  if(key===null) return null;
  if(mv.q===2) return key+'2';
  return mv.dr===-MOVES[key].dr ? key+"'" : key; }
function inverseToken(tok){ return tok.indexOf('2')>=0 ? tok : (tok.indexOf("'")>=0 ? tok.charAt(0) : tok+"'"); }
/* 相邻同层抵消：R R→R2、R R'→∅、R2 R→R'；对齐 cubing.js 的 alg cancel（same quantum） */
function simplifyTokens(toks){
  const out=[];
  for(let i=0;i<toks.length;i++){
    const tok=toks[i], base=tok.charAt(0);
    const amount=tok.indexOf('2')>=0?2:tok.indexOf("'")>=0?3:1;
    if(out.length && out[out.length-1].base===base){
      const sum=(out[out.length-1].amount+amount)%4;
      out.pop();
      if(sum) out.push({base:base, amount:sum});
    } else out.push({base:base, amount:amount});
  }
  return out.map(function(m){ return m.base + (m.amount===2?'2':m.amount===3?"'":''); });
}
function queueMove(mv,src){
  if(!mv) return false;
  if(guardExplode()) return false;
  if(play.batch) return false;
  if(play.queue.length>=64){ showToast('操作太快，稍候'); return false; }
  play.queue.push(mv); play.lastSource=src||'ui';
  play.solveText='';   /* 新的手动/公式操作使上一份还原公式失效，避免文案说谎 */
  const tok=moveToken(mv); if(tok) play.history.push(tok);
  if(!play.roundActive){ play.review=[]; play.reviewIndex=0; startTimer(); }
  return true; }
/* 打乱步数：默认与每日挑战固定 20；普通打乱可在 10/20/30/50 中选。 */
const SCRAMBLE_N = 20;
const SCRAMBLE_CHOICES = [10,20,30,50];
let scrambleN = SCRAMBLE_N;
function scrambleToastText(n){ return '已打乱 · '+n+' 步 · 可点「还原」自动复原'; }
function scrambleHintText(){ return '点击「打乱」生成 '+scrambleN+' 步随机公式'; }
function randomScramble(n, rnd){ rnd=rnd||Math.random; const faces=['U','D','L','R','F','B'], suf=['',"'",'2'], out=[];
  let lastAxis=-1;
  for(let i=0;i<n;i++){ let f,ax;
    do { f=faces[(rnd()*6)|0]; ax=(f==='U'||f==='D')?1:(f==='L'||f==='R')?0:2; } while(ax===lastAxis);
    lastAxis=ax; out.push(f+suf[(rnd()*3)|0]); }
  return out; }
function seededScramble(n, seed){ return randomScramble(n, mulberry32(seedNum(seed))); }
function doScramble(toks, isChallenge){ if(guardExplode()) return;
  const seq = toks && toks.length ? toks.slice() : randomScramble(scrambleN);
  challenge.active=false; challenge.failed=false; challenge.key='';
  play.state=makeCubies(); play.anim=null; play.queue=seq.map(parseMove);
  play.history=[]; play.scramble=seq.slice(); play.scrambleText=seq.join(' '); play.solveText='';
  play.review=[]; play.reviewIndex=0; play.reviewActive=false;
  play.moves=0; resetTimer(); play.roundActive=false; play.batch='scramble';
  if(isChallenge){ challenge.active=true; challenge.key=dayKey(); challenge.limit=40;
    showToast('每日挑战 · '+challenge.key+' · '+challenge.limit+' 步内还原 · 禁撤销/自动还原',3600); }
  else showToast(scrambleToastText(seq.length)); }
function startChallenge(){
  if(tut.active){ showToast('先关掉教程再挑战'); return; }
  if(play.batch||play.anim||play.queue.length){ showToast('先等当前操作完成'); return; }
  doScramble(seededScramble(SCRAMBLE_N,'orbitcube:'+dayKey()), true); }
function cancelChallenge(){ if(!challenge.active) return;
  challenge.active=false; challenge.failed=false; stopTimer(); play.roundActive=false;
  showToast('已放弃挑战 · 可继续自由练习'); }
function doReset(){ if(guardExplode()) return;
  challenge.active=false; challenge.failed=false; challenge.key='';
  const st=makeCubies(); for(let i=0;i<play.scramble.length;i++) applyMove(st,parseMove(play.scramble[i]));
  play.state=st; play.anim=null; play.queue=[]; play.batch=null; play.history=[]; play.solveText='';
  play.review=[]; play.reviewIndex=0; play.reviewActive=false;
  play.moves=0; resetTimer(); play.roundActive=false; showToast(play.scramble.length?'已回到本局打乱起点':'已回到复原态'); }
function toSolved(){ if(guardExplode()) return;
  challenge.active=false; challenge.failed=false; challenge.key='';
  play.state=makeCubies(); play.anim=null; play.queue=[]; play.batch=null;
  play.history=[]; play.scramble=[]; play.scrambleText=''; play.solveText=''; play.review=[]; play.reviewIndex=0; play.reviewActive=false;
  play.moves=0; resetTimer(); play.roundActive=false;
  showToast('已复原 · 可点「打乱」开始新一局'); }
function doSolve(){ if(guardExplode()) return;
  if(challenge.active){ showToast('挑战中不可自动还原'); return; }
  if(play.batch){ showToast('正在打乱/还原，稍候'); return; }
  /* 复原 = 回放「打乱 + 用户全部操作」的逆序；接在在飞动画/待执行队列之后，不丢弃用户意图 */
  const all=play.scramble.concat(play.history);
  if(!all.length){ toSolved(); showToast('已复原 · 本局无操作记录'); return; }
  const seq=[];
  for(let i=all.length-1;i>=0;i--) seq.push(inverseToken(all[i]));
  const simp=simplifyTokens(seq);
  play.solveText=simp.join(' ');
  play.queue=play.queue.concat(simp.map(parseMove)); play.batch='solve';
  showToast('正在自动复原 · '+simp.length+' 步'+(seq.length!==simp.length?'（已化简 '+seq.length+'→'+simp.length+'）':'')+' · 还原公式见「公式」页'); }
function undoMove(){ if(guardExplode()||play.batch) return;
  if(challenge.active){ showToast('挑战中不可撤销'); return; }
  if(!play.history.length){ showToast('没有可撤销的操作'); return; }
  const pending={};
  if(play.anim&&play.anim.mv.undo) pending[play.anim.mv.undoIndex]=true;
  for(const queued of play.queue) if(queued.undo) pending[queued.undoIndex]=true;
  let idx=play.history.length-1; while(idx>=0&&pending[idx]) idx--;
  if(idx<0){ showToast('没有更多可撤销的操作'); return; }
  /* 历史在逆步完成时移除，确保待执行队列与 doSolve 仍看到同一逻辑序列。 */
  const tok=play.history[idx], inv=inverseToken(tok);
  const mv=parseMove(inv); mv.undo=true; mv.undoIndex=idx; mv.undoTok=tok;
  play.queue.push(mv); play.solveText=''; play.lastSource='undo'; showToast('撤销 '+tok); }
function startReview(){ if(guardExplode()) return;
  if(challenge.active){ showToast('挑战中不可回放'); return; }
  if(play.batch||play.anim||play.queue.length){ showToast('请先等待当前操作完成'); return; }
  const toks=play.review.length?play.review.slice():play.scramble.concat(play.history);
  if(!toks.length){ showToast('还没有可回放的步骤'); return; }
  play.review=toks; play.reviewIndex=0; play.reviewActive=true; play.batch='replay';
  play.state=makeCubies(); play.anim=null; play.queue=[]; play.history=[]; play.scramble=[]; play.scrambleText=''; play.solveText='';
  play.moves=0; resetTimer(); play.roundActive=false; showToast('步骤回放 · 共 '+toks.length+' 步'); }
function reviewStep(dir){ if(!play.reviewActive){ showToast('请先点「回放」'); return; }
  if(play.anim||play.queue.length){ showToast('回放进行中，稍候'); return; }
  if(dir>0){
    if(play.reviewIndex>=play.review.length){ showToast('已到回放末尾'); return; }
    const mv=parseMove(play.review[play.reviewIndex]); mv.review=true; mv.reviewDir=1; play.queue.push(mv);
  } else {
    if(play.reviewIndex<=0){ showToast('已到回放起点'); return; }
    const mv=parseMove(inverseToken(play.review[play.reviewIndex-1])); mv.review=true; mv.reviewDir=-1; play.queue.push(mv);
  } }
function exitReview(){ if(!play.reviewActive) return;
  play.reviewActive=false; play.batch=null; play.queue=[]; play.anim=null; play.history=[]; play.scramble=[]; play.scrambleText=''; play.solveText='';
  play.moves=0; resetTimer(); play.roundActive=false; showToast('已退出回放'); }
function runFormula(){ const raw=fx.value.replace(/^\s+|\s+$/g,'');
  if(!raw){ showToast('请先输入公式'); return; }
  if(guardExplode()) return;
  if(challenge.active){ showToast('挑战中不可用公式'); return; }
  if(play.batch){ showToast('正在打乱/还原，稍候'); return; }
  const toks=raw.split(/[\s,]+/), norm=[];
  for(let i=0;i<toks.length;i++){
    const t=toks[i].replace(/\u2019/g,"'");
    if(!/^[UDLRFBMES](2|')?$/.test(t)){ showToast('无法识别记号：'+t); return; }
    norm.push(t); }
  const simp=simplifyTokens(norm);
  let ok=0;
  for(let i=0;i<simp.length;i++){ if(queueMove(parseMove(simp[i]),'formula')) ok++; }
  showToast(ok===simp.length ? ('执行 '+ok+' 步公式'+(norm.length!==simp.length?'（已化简 '+norm.length+'→'+simp.length+'）':'')) : ('已执行 '+ok+' 步，其余 '+(simp.length-ok)+' 步未入队')); }
function setZoom(v){ ui.zoom=clamp(v,0.6,(L===LAYOUT.wide&&ui.open)?1.08:1.7); applyCubeScale(); }
function resetView(){ play.yaw=0; play.pitch=0; play.roll=0; setZoom(1); showToast('视角已重置'); }
function setViewFront(){ play.yaw=-BASE_YAW; play.pitch=-BASE_PITCH; play.roll=0; showToast('已切到正面视角'); }
function setExplodeAt(x){ if(!ui.slider) return; const s=ui.slider; ui.explode=clamp((x-s.x)/s.w,0,1); }
function syncField(){
  const vis = mode==='play'&&ui.shown&&ui.open&&ui.tab===1&&!tut.active&&ui.field;
  if(!vis){ if(fx.style.display!=='none') fx.style.display='none'; return; }
  const f=ui.field, topD=f.y-(ui.scroll||0), p=ui.panel;
  if(p&&(topD<p.y+52||topD+f.h>p.y+p.h)){ fx.style.display='none'; return; }
  fx.style.display='block';
  fx.style.left=(ox+f.x*scl)+'px'; fx.style.top=(oy+topD*scl)+'px';
  fx.style.width=(f.w*scl)+'px'; fx.style.height=(f.h*scl)+'px';
  fx.style.fontSize=Math.max(16,hudPx(15)*scl)+'px'; }
function uiText(c2,s,x,y,size,col,align){ c2.font='600 '+hudPx(size)+'px sans-serif'; c2.fillStyle=col||TEXT2;
  c2.textAlign=align||'left'; c2.fillText(s,x,y); c2.textAlign='left'; }
function uiBtn(c2,id,label,x,y,w,h,opt){
  const o=opt||{}; const on=!!o.on;
  ui.btns.push({id:id, arg:o.arg!==undefined?o.arg:null, x:x,y:y,w:w,h:h});
  c2.beginPath(); rr(c2,x,y,w,h,9);
  c2.fillStyle=on?INK:(o.fill||CARD2); c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=on?INK:CARD_LINE; c2.stroke();
  c2.fillStyle=on?CARD:TEXT2; c2.font='600 '+hudPx(15)+'px sans-serif';
  c2.textAlign='center'; c2.textBaseline='middle'; c2.fillText(label,x+w/2,y+h/2+1);
  c2.textAlign='left'; c2.textBaseline='alphabetic'; }
function uiChip(c2,label,x,y,w,h,col){
  c2.beginPath(); rr(c2,x,y,w,h,16); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  c2.fillStyle=col; c2.font='700 '+hudPx(15)+'px sans-serif'; c2.textAlign='center'; c2.textBaseline='middle';
  c2.fillText(label,x+w/2,y+h/2+1); c2.textAlign='left'; c2.textBaseline='alphabetic'; }
function wrapText(c2,s,x,y,maxW,lh,maxLines,size){
  const step=lh*HS;
  c2.font='600 '+hudPx(size||13)+'px sans-serif'; c2.fillStyle=TEXT2; c2.textAlign='left';
  let line='',n=1;
  for(let i=0;i<s.length;i++){ const test=line+s.charAt(i);
    if(c2.measureText(test).width>maxW && line){ c2.fillText(line,x,y); y+=step; n++; line=s.charAt(i); if(n>maxLines) return; }
    else line=test; }
  if(line) c2.fillText(line,x,y); }
/* 公式按 token 换行、双空格分隔：避免 13px 下空格被压没、token 被拆断 */
function wrapWords(c2,s,x,y,maxW,lh,maxLines){
  const step=lh*HS;
  c2.font='600 '+hudPx(14)+'px sans-serif'; c2.fillStyle=TEXT2; c2.textAlign='left';
  const words=s.split(' '); let line='',n=1;
  for(let i=0;i<words.length;i++){ const test=line?line+'  '+words[i]:words[i];
    if(c2.measureText(test).width>maxW && line){ c2.fillText(line,x,y); y+=step; n++; line=words[i]; if(n>maxLines) return; }
    else line=test; }
  if(line) c2.fillText(line,x,y); }
function drawTabOps(c2,x,y,w){
  let yy=y+14;
  const bw=(w-24)/4, bh=42;
  const main=[['scramble','打乱'],['reset','复位'],['solve','还原'],['view','视角']];
  for(let i=0;i<4;i++) uiBtn(c2,main[i][0],main[i][1],x+i*(bw+8),yy,bw,bh,{});
  yy+=bh+6;
  /* 普通打乱步数选择；每日挑战固定 20，不跟随此选择。 */
  uiText(c2,challenge.active?'挑战步数':'打乱步数',x,yy+25,13,MUTED);
  const sw=(w-70-18)/4, sh=38;
  const shownN=challenge.active?SCRAMBLE_N:scrambleN;
  for(let i=0;i<SCRAMBLE_CHOICES.length;i++){
    const n=SCRAMBLE_CHOICES[i];
    uiBtn(c2,'sn',String(n),x+70+i*(sw+6),yy,sw,sh,{on:shownN===n,arg:n});
  }
  yy+=46;
  const bw2=(w-16)/3;
  const more=[['undo','撤销 Z'],['solved','复原'],['theme','主题']];
  for(let i=0;i<3;i++) uiBtn(c2,more[i][0],more[i][1],x+i*(bw2+8),yy,bw2,bh,{});
  yy+=bh+10;
  uiBtn(c2,'review','回放',x,yy,bw,bh,{});
  uiBtn(c2,'reviewPrev','上一步',x+bw+8,yy,bw,bh,{});
  uiBtn(c2,'reviewNext','下一步',x+2*(bw+8),yy,bw,bh,{});
  uiBtn(c2,'reviewExit','退出回放',x+3*(bw+8),yy,bw,bh,{});
  yy+=bh+10;
  const hw=(w-8)/2;
  uiBtn(c2,'challenge',challenge.active?'放弃挑战':'每日挑战',x,yy,hw,bh,{on:challenge.active});
  uiBtn(c2,'share','分享成绩卡',x+hw+8,yy,hw,bh,{});
  yy+=bh+12;
  const today=dayKey(), daily=(stats.daily&&stats.daily.date===today)?stats.daily:null, a5=ao5Of(stats.last.map(function(r){ return r.t; }));
  c2.beginPath(); rr(c2,x,yy,w,78,9); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  uiText(c2,'最佳 '+(stats.best?fmtSec(stats.best.t)+'s · '+stats.best.m+' 步':'—'),x+12,yy+24,14,TEXT2);
  uiText(c2,'完成 '+stats.solves+' 局'+(a5!==null?' · ao5 '+fmtSec(a5)+'s':''),x+12,yy+46,13,MUTED);
  uiText(c2,'今日挑战 '+(daily?fmtSec(daily.t)+'s · '+daily.m+' 步':'未完成')+(challenge.active?' · 进行中':(challenge.failed?' · 上次超步':'')),x+12,yy+66,12,MUTED);
  yy+=98;
  uiText(c2,'层转动（点击 = 转 90°，带撇 = 逆向）',x,yy,14,MUTED); yy+=12;
  const kw=(w-24)/4,kh=46;
  for(let i=0;i<12;i++){ const tok=TURN_KEYS[i];
    uiBtn(c2,'turn',tok+'  '+(tok.indexOf("'")>=0?'逆':'正'),x+(i%4)*(kw+8),yy+Math.floor(i/4)*(kh+8),kw,kh,{arg:tok}); }
  yy+=3*(kh+8)+20;
  uiText(c2,'中层（本作特有：M / E / S）',x,yy,14,MUTED); yy+=12;
  const mw=(w-16)/3;
  for(let i=0;i<6;i++) uiBtn(c2,'turn',MID_KEYS[i],x+(i%3)*(mw+8),yy+Math.floor(i/3)*(kh+8),mw,kh,{arg:MID_KEYS[i]});
  yy+=2*(kh+8)+18;
  uiText(c2,'打乱公式',x,yy,14,MUTED); yy+=8;
  c2.beginPath(); rr(c2,x,yy,w,Math.round(58*HS),8); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  wrapWords(c2,play.scrambleText||scrambleHintText(),x+12,yy+Math.round(24*HS),w-24,20,2);
  ui.contentH=Math.round(yy-y+58*HS+12); ui.contentTab=0; }
function drawTabFormula(c2,x,y,w){
  let yy=y+14, fh=44;
  ui.field={x:x,y:yy,w:w-170,h:fh};
  c2.beginPath(); rr(c2,x,yy,w-170,fh,8); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  uiBtn(c2,'run','执行',x+w-160,yy,76,fh,{on:true});
  uiBtn(c2,'clear','清空',x+w-78,yy,76,fh,{});
  yy+=fh+18;
  /* 这行说明在放大后超出 1px 会折出孤字「2」：按实际宽度在 12–13 设计 px 内自动降一档 */
  const fxLine="支持 U D L R F B M E S / 撇号 / 2，例如 R U R' U' F2"; let fsz=13;
  c2.font='600 '+hudPx(fsz)+'px sans-serif';
  while(fsz>12 && c2.measureText(fxLine).width>w-8){ fsz--; c2.font='600 '+hudPx(fsz)+'px sans-serif'; }
  wrapText(c2,fxLine,x,yy,w-8,18,2,fsz); yy+=44;
  uiText(c2,'打乱公式',x,yy,14,MUTED);
  uiBtn(c2,'reuse','重用',x+w-80,yy-18,76,28,{}); yy+=8;
  c2.beginPath(); rr(c2,x,yy,w,Math.round(62*HS),8); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  wrapWords(c2,play.scrambleText||'（暂无，点「打乱」生成）',x+12,yy+Math.round(24*HS),w-24,20,3); yy+=Math.round(78*HS);
  uiText(c2,'还原公式',x,yy,14,MUTED);
  uiBtn(c2,'reuseSolve','填入输入框',x+w-96,yy-18,92,28,{}); yy+=8;
  c2.beginPath(); rr(c2,x,yy,w,Math.round(62*HS),8); c2.fillStyle=CARD2; c2.fill();
  c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  wrapWords(c2,play.solveText||'（暂无，点「还原」后生成）',x+12,yy+Math.round(24*HS),w-24,20,3); yy+=Math.round(78*HS);
  uiText(c2,'常用公式库（点击即执行）',x,yy,14,MUTED); yy+=12;
  for(let i=0;i<LIB.length;i++){
    c2.beginPath(); rr(c2,x,yy,w,54,9); c2.fillStyle=CARD2; c2.fill();
    c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
    ui.btns.push({id:'lib',arg:i,x:x,y:yy,w:w,h:54});
    uiText(c2,LIB[i].name,x+12,yy+22,14,TEXT2);
    const sq=LIB[i].seq.split(' ').join('  ');
    /* 字号放大后按实际度量截断，避免长公式画到卡片外（只截显示，不改 LIB 数据） */
    c2.font='600 '+hudPx(12)+'px sans-serif';
    let shown=sq; if(c2.measureText(shown).width>w-24){
      while(shown.length>1 && c2.measureText(shown+'…').width>w-24) shown=shown.slice(0,-1);
      shown+='…'; }
    uiText(c2,shown,x+12,yy+42,12,MUTED); yy+=60; }
  yy+=12;
  uiText(c2,'记号说明',x,yy,14,MUTED); yy+=20;
  for(let i=0;i<NOTATION.length;i++){ uiText(c2,'· '+NOTATION[i],x+6,yy,13,TEXT2); yy+=20; }
  ui.contentH=Math.round(yy-y+10); ui.contentTab=1; }
function drawTabView(c2,x,y,w){
  let yy=y+14;
  uiText(c2,'外观',x,yy,14,MUTED); yy+=12;
  const tw=(w-16)/3;
  uiBtn(c2,'themeLight','浅色',x,yy,tw,40,{on:ui.theme==='light'});
  uiBtn(c2,'themeDark','深色',x+tw+8,yy,tw,40,{on:ui.theme==='dark'});
  uiBtn(c2,'bgm',bgm.on?'音乐 开':'音乐 关',x+2*(tw+8),yy,tw,40,{on:bgm.on});
  yy+=60;
  uiBtn(c2,'sfx',sfx.on?'音效/震动 开':'音效/震动 关',x,yy,w,38,{on:sfx.on});
  yy+=50;
  uiText(c2,'缩放（滚轮或按钮）',x,yy,14,MUTED); yy+=12;
  uiBtn(c2,'zoomOut','－',x,yy,60,40,{});
  uiText(c2,(ui.zoom*100).toFixed(0)+'%',x+80,yy+26,16,TEXT2);
  uiBtn(c2,'zoomIn','＋',x+160,yy,60,40,{});
  uiBtn(c2,'zoomReset','重置',x+232,yy,80,40,{});
  yy+=62;
  uiText(c2,'视角',x,yy,14,MUTED); yy+=12;
  const vw=(w-8)/2;
  uiBtn(c2,'view','默认等轴',x,yy,vw,40,{});
  uiBtn(c2,'viewFront','正面',x+vw+8,yy,vw,40,{});
  yy+=62;
  uiText(c2,'爆炸图拆解（26 块径向展开）',x,yy,14,MUTED); yy+=12;
  uiBtn(c2,'explode',ui.explode>0.01?'合体':'展开',x,yy,80,38,{});
  const sx=x+92,sw=w-92-56;
  c2.beginPath(); rr(c2,sx,yy+16,sw,6,3); c2.fillStyle=CARD_LINE; c2.fill();
  c2.beginPath(); rr(c2,sx,yy+16,sw*ui.explode,6,3); c2.fillStyle='#3f9d6d'; c2.fill();
  c2.beginPath(); c2.arc(sx+sw*ui.explode,yy+19,10,0,Math.PI*2); c2.fillStyle=INK; c2.fill();
  ui.slider={x:sx,y:yy-6,w:sw,h:44};
  uiText(c2,(ui.explode*100).toFixed(0)+'%',x+w-48,yy+26,14,TEXT2);
  yy+=50;
  wrapText(c2,'爆炸状态下暂停转层操作；合体后继续。右图色点仍实时反映魔方状态。',x,yy,w,18,2); yy+=56;
  uiBtn(c2,'tutorial','重播 '+TUT.length+' 步教程',x,yy,w,42,{});
  yy+=54;
  uiBtn(c2,'close','收起工具面板（P）',x,yy,w,40,{});
  yy+=48;
  uiBtn(c2,'credits','素材与许可',x,yy,w,32,{});
  ui.contentH=Math.round(yy-y+46); ui.contentTab=2; }
function drawHUD(c2,d){
  ui.btns=[]; ui.slider=null; ui.field=null;
  const W=L.w,H=L.h,barX=18,barY=14,barW=W-36,barH=52;
  c2.save();
  c2.beginPath(); rr(c2,barX,barY,barW,barH,12);
  c2.fillStyle=PANEL; c2.fill(); c2.lineWidth=1.5; c2.strokeStyle=CARD_LINE; c2.stroke();
  uiChip(c2,d.solved?'已还原':'未还原',barX+12,barY+10,96,32,d.solved?'#2e7d5b':'#c07a1e');
  uiText(c2,d.review?('回放 '+d.review.index+'/'+d.review.total):(challenge.active?('挑战 '+play.moves+'/'+challenge.limit):('步数 '+play.moves)),barX+120,barY+32,15,TEXT2);
  uiText(c2,'计时 '+d.timer.toFixed(2),barX+228,barY+32,15,TEXT2);
  if(W>1000) uiText(c2,'PB '+(stats.best?fmtSec(stats.best.t)+'s':'—'),barX+barW-200,barY+32,13,MUTED,'right');
  if(W>900&&play.scrambleText){ const a=play.scrambleText.split(' ');
    const s=a.slice(0,12).join('  ')+(a.length>12?'  …':'');
    uiText(c2,(challenge.active?'挑战公式 ':'打乱 ')+s,barX+350,barY+32,13,MUTED); }
  uiBtn(c2,'help','帮助',barX+barW-164,barY+9,52,34,{});
  uiBtn(c2,'toggle',ui.open?'收起':'工具',barX+barW-104,barY+9,92,34,{on:ui.open});
  c2.restore();
  if(!ui.open){ ui.panel=null; drawToast(c2); return; }
  /* 竖屏改为底部抽屉：上半屏仍能看到魔方本体；内容超长时面板内可滚动。
   * 面板高度按上一帧实测内容高回填（首次用兜底值），避免桌面端固定 980 时底部约 320px 空白；
   * 滚动上限同样用实测内容高，不再乘 HS 估算（旧的 600/700/540×HS 会多出约 275 设计 px 空白）。 */
  const tall=W<=900;
  const pw=tall?W-40:560,px=tall?20:W-pw-20;
  const py=tall?520:78;
  const fallbackH=[600,700,540][ui.tab]||600;
  const ch=(ui.contentTab===ui.tab&&ui.contentH>0)?ui.contentH:fallbackH;
  const ph=tall?H-py-44:Math.min(H-py-40,Math.max(320,ch+96));
  ui.panel={x:px,y:py,w:pw,h:ph};
  c2.beginPath(); rr(c2,px,py,pw,ph,16); c2.fillStyle=PANEL; c2.fill();
  c2.lineWidth=2; c2.strokeStyle=CARD_LINE; c2.stroke();
  const tabs=['操作','公式','视图'],tbw=(pw-36)/3;
  for(let i=0;i<3;i++) uiBtn(c2,'tab',tabs[i],px+18+i*tbw,py+14,tbw-8,38,{on:ui.tab===i,arg:i});
  const cx=px+20,cy=py+62,cw=pw-40;
  ui.scrollMax=Math.max(0,Math.round(ch)-(ph-84));
  if(ui.scroll>ui.scrollMax) ui.scroll=ui.scrollMax;
  ui.contentStart=ui.btns.length;
  c2.save(); c2.beginPath(); c2.rect(px+2,py+56,pw-4,ph-60); c2.clip(); c2.translate(0,-ui.scroll);
  if(ui.tab===0) drawTabOps(c2,cx,cy,cw,ph-84);
  else if(ui.tab===1) drawTabFormula(c2,cx,cy,cw,ph-84);
  else drawTabView(c2,cx,cy,cw,ph-84);
  c2.restore();
  if(ui.scrollMax>0){ const vh=ph-60,th=Math.max(30,vh*vh/Math.max(1,ch));
    const ty=py+56+(vh-th)*ui.scroll/ui.scrollMax;
    c2.beginPath(); rr(c2,px+pw-9,ty,4,th,2); c2.fillStyle=CARD_LINE; c2.fill(); }
  drawToast(c2); }
/* toast 必须画在工具面板之后：竖屏抽屉会遮住 H*0.46 处的旧位置（P2）。
 * 竖屏面板展开时把 toast 抬到面板上方（魔方与右图之间的安全区）。 */
function drawToast(c2){
if(!(ui.toast&&performance.now()<ui.toastUntil)) return;
const W=L.w,H=L.h,tall=W<=900;
let ty=H*0.46;
if(tall&&ui.panel) ty=Math.max(76,ui.panel.y-56);
/* 按实测文本宽度定盒宽与字号：中英混排时 len*15 会低估，白字溢出深色盒后
 * 在浅底上几乎不可见（「素材与许可」长 toast 实测溢出）；盒宽上限 W-40，
 * 超宽时逐级缩字号（16→11）直到装得下 */
let fs=hudPx(16),tw=0,minFs=hudPx(11);
for(;fs>=minFs;fs--){ c2.font='600 '+fs+'px sans-serif'; tw=44+c2.measureText(ui.toast).width; if(tw<=W-40) break; }
tw=Math.min(W-40,tw); const tx=(W-tw)/2;
c2.beginPath(); rr(c2,tx,ty,tw,46,12);
c2.fillStyle=ui.theme==='dark'?'rgba(230,235,230,0.94)':'rgba(43,43,40,0.92)'; c2.fill();
c2.fillStyle=ui.theme==='dark'?'#10181c':'#fffdf6';
c2.textAlign='center'; c2.textBaseline='middle'; c2.fillText(ui.toast,W/2,ty+24);
c2.textAlign='left'; c2.textBaseline='alphabetic'; }
function uiHitLayer(x,y){
  if(tut.active) return false;
  const inBar=x>=18&&x<=L.w-18&&y>=14&&y<=66,p=ui.panel;
  const inPanel=p&&x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h;
  if(!inBar&&!inPanel) return false;
  const cy=y+(ui.scroll||0);
  if(inPanel&&ui.tab===2&&ui.slider){ const s=ui.slider;
    if(x>=s.x-8&&x<=s.x+s.w+8&&cy>=s.y&&cy<=s.y+s.h){ ui.sliderDrag=true; setExplodeAt(x); return true; } }
  for(let i=ui.btns.length-1;i>=0;i--){ const b=ui.btns[i],by=i>=ui.contentStart?cy:y;
    if(x>=b.x&&x<=b.x+b.w&&by>=b.y&&by<=b.y+b.h){ handleUI(b.id,b.arg); return true; } }
  if(inPanel&&y>p.y+56&&ui.scrollMax>0){ ui.scrollDrag={y:y,base:ui.scroll}; return true; }
  return true; }
function handleUI(id,arg){
  switch(id){
    case 'toggle': setPanelOpen(!ui.open); break;
    case 'help': showHelp(); break;
    case 'tab': ui.tab=arg; ui.scroll=0; break;
    case 'close': setPanelOpen(false); break;
    case 'turn': queueMove(parseMove(arg),'panel'); break;
    case 'scramble': doScramble(); break;
    case 'sn':
      if(challenge.active){ showToast('每日挑战固定 20 步，结束再改'); break; }
      if(SCRAMBLE_CHOICES.indexOf(+arg)>=0){ scrambleN=+arg; showToast('打乱步数 · '+scrambleN+' 步'); }
      break;
    case 'challenge': if(challenge.active) cancelChallenge(); else startChallenge(); break;
    case 'share': shareCard(); break;
    case 'reset': doReset(); break;
    case 'solve': doSolve(); break;
    case 'view': resetView(); break;
    case 'viewFront': setViewFront(); break;
    case 'undo': undoMove(); break;
    case 'review': startReview(); break;
    case 'reviewPrev': reviewStep(-1); break;
    case 'reviewNext': reviewStep(1); break;
    case 'reviewExit': exitReview(); break;
    case 'solved': toSolved(); break;
    case 'theme': applyTheme(ui.theme==='dark'?'light':'dark'); showToast('已切换主题'); break;
    case 'themeLight': applyTheme('light'); break;
    case 'themeDark': applyTheme('dark'); break;
    case 'bgm': bgmToggle(); break;
    case 'sfx': setSfx(!sfx.on); break;
    case 'zoomIn': setZoom(ui.zoom+0.1); break;
    case 'zoomOut': setZoom(ui.zoom-0.1); break;
    case 'zoomReset': setZoom(1); break;
    case 'explode': ui.explode=ui.explode>0.01?0:1; showToast(ui.explode?'已展开 · 转层暂停':'已合体 · 可继续转层'); break;
    case 'tutorial': setPanelOpen(false); tutOpen(0); break;
    case 'run': runFormula(); break;
    case 'clear': fx.value=''; showToast('公式已清空'); break;
    case 'reuse': fx.value=play.scrambleText; break;
    case 'reuseSolve': fx.value=play.solveText;
      showToast(play.solveText?('已填入还原公式 · '+play.solveText.split(' ').length+' 步'):'还没有还原公式，先点「还原」'); break;
    case 'lib': fx.value=LIB[arg].seq; runFormula(); break;
    case 'credits': showToast('素材与许可：代码与原创素材 MIT（ReSerendipity）· 详见 docs/CREDITS.md',4000); break;
  } }

/* ================= 验收钩子 ================= */
function selfTest(){
  recordBlocked=true;   /* 自检里的“复原”不写本地成绩，避免 ?test=1 污染真实纪录 */
  /* 自检会走 tutClose→tutStore；先记下真实首启状态，结束时原样还原，避免 ?test=1 把「教程未看过」写成已看过 */
  let tutStored=null; try{ tutStored=localStorage.getItem('orbitcube.tut'); }catch(_){ tutStored=null; }
  const tutSeen0=tut.seen;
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
  r.slotCount = SLOT_LIST.length===54; r.ringCount = RINGS.length===9;
  mode='demo'; dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));
  r.inputSpace = mode==='play';
  const q0=play.queue.length; dispatchEvent(new KeyboardEvent('keydown',{key:'u',bubbles:true}));
  r.inputKey = play.queue.length===q0+1;
  const y0=play.yaw, viewPt=L===LAYOUT.tall?pt(40,90):pt(100,100);
  cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:viewPt.clientX,clientY:viewPt.clientY,bubbles:true}));
  cv.dispatchEvent(new PointerEvent('pointermove',{clientX:viewPt.clientX+60,clientY:viewPt.clientY+20,bubbles:true}));
  cv.dispatchEvent(new PointerEvent('pointerup',{clientX:viewPt.clientX+60,clientY:viewPt.clientY+20,bubbles:true}));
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
  /* ===== 工具 HUD 新增断言（本次功能补全） ===== */
  play.batch=null; play.queue=[]; play.anim=null; play.state=makeCubies(); play.moves=0;
  play.history=[]; play.scramble=[]; play.scrambleText=''; resetTimer();
  ui.explode=0; setPanelOpen(false); ui.tab=0; setZoom(1);
  r.hudTurnKeys = TURN_KEYS.length===12 && MID_KEYS.length===6;
  r.moveTokenRoundTrip = ['U',"U'",'D','D2','M',"S'",'F2'].every(function(t){ return moveToken(parseMove(t))===t; });
  r.inverseToken = inverseToken('U')==="U'" && inverseToken("R'")==='R' && inverseToken('F2')==='F2';
  doScramble();
  r.scrambleGenerated = play.scramble.length===SCRAMBLE_N && play.scrambleText.length>0 && play.batch==='scramble';
  /* 步数单一来源：文案里的数字必须由当前 scrambleN 派生；挑战仍固定 SCRAMBLE_N */
  r.scrambleCountDerived = scrambleToastText(7).indexOf('7 步')>=0 &&
    scrambleHintText().indexOf(String(scrambleN))>=0 && play.scramble.length===scrambleN &&
    SCRAMBLE_CHOICES.join('/')==='10/20/30/50' && randomScramble(10).length===10 && randomScramble(50).length===50;
  for(let k=0;k<400;k++) playAt(0.05);
  r.scrambleBatchDone = play.batch===null && play.moves===0 && !isSolved(facelets(play.state));
  r.timerAfterScramble = play.tRunning===true;
  queueMove(parseMove('R'),'test'); queueMove(parseMove('U'),'test');
  for(let k=0;k<40;k++) playAt(0.05);
  r.userMoveCounted = play.moves===2 && play.history.length===2;
  const movesAtSolve=play.moves;
  doSolve();
  const queuedAtSolve=play.queue.length;
  r.solveQueued = play.batch==='solve' && play.queue.length>0 && play.queue.length<=SCRAMBLE_N+2;
  for(let k=0;k<120;k++) playAt(0.05);
  r.solveRestores = isSolved(facelets(play.state)) && play.batch===null && play.history.length===0;
  r.reviewCapturedOnSolve = play.review.length>0 && play.reviewIndex===play.review.length;
  r.solveNotCounted = play.moves===0 && movesAtSolve===2;
  /* ===== 还原步骤公式：记号合法 / 步数与入队一致 / 可一键填入输入框复用 ===== */
  const solveToks=play.solveText.split(' ');
  r.solveFormulaText = play.solveText!=='' && solveToks.length>0 &&
    solveToks.every(function(t){ return /^[UDLRFBMES](2|')?$/.test(t); });
  r.solveFormulaMatchesQueue = solveToks.length===queuedAtSolve;
  fx.value=''; handleUI('reuseSolve');
  r.solveFormulaReuse = fx.value!=='' && fx.value===play.solveText;
  /* ===== 回归断言：还原三成因 / 计时收口 / 撤销计步 / 接口 / 教程隔离 ===== */
  r.solveClearsScramble = play.scramble.length===0 && play.scrambleText==='';
  queueMove(parseMove('R'),'test'); for(let k=0;k<20;k++) playAt(0.05);
  doSolve(); for(let k=0;k<300;k++) playAt(0.05);
  r.solveSecondRound = isSolved(facelets(play.state)) && play.scramble.length===0;
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.scrambleText=''; play.moves=0; resetTimer(); play.roundActive=false;
  queueMove(parseMove('R'),'test'); queueMove(parseMove('U'),'test'); for(let k=0;k<40;k++) playAt(0.05);
  doSolve(); r.solveNoScrambleQueued = play.batch==='solve' && play.queue.length>=2;
  for(let k=0;k<80;k++) playAt(0.05);
  r.solveNoScrambleRestores = isSolved(facelets(play.state));
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.moves=0; resetTimer(); play.roundActive=false;
  queueMove(parseMove('U'),'test'); playAt(0.05);
  doSolve(); r.solveDuringAnimAccepted = play.batch==='solve';
  for(let k=0;k<80;k++) playAt(0.05);
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.moves=0; resetTimer(); play.roundActive=false;
  queueMove(parseMove('R'),'test'); for(let k=0;k<20;k++) playAt(0.05);
  const mvBefore=play.moves; undoMove(); for(let k=0;k<20;k++) playAt(0.05);
  r.undoDecrements = play.moves===mvBefore-1;
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.scrambleText='';
  play.moves=0; resetTimer(); play.roundActive=false; play.review=[]; play.reviewIndex=0; play.reviewActive=false;
  queueMove(parseMove('U'),'test'); queueMove(parseMove('R'),'test'); undoMove(); undoMove();
  for(let k=0;k<80;k++) playAt(0.05);
  r.queuedUndoNetZero = isSolved(facelets(play.state)) && play.moves===0 && play.history.length===0;
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.scrambleText='';
  play.moves=0; resetTimer(); play.roundActive=false; play.review=[]; play.reviewIndex=0; play.reviewActive=false;
  queueMove(parseMove('U'),'test'); queueMove(parseMove('R'),'test'); for(let k=0;k<40;k++) playAt(0.05);
  startReview();
  r.reviewStarts = play.reviewActive && play.reviewIndex===0 && play.review.length===2 && isSolved(facelets(play.state));
  reviewStep(1); for(let k=0;k<12;k++) playAt(0.05);
  r.reviewNext = play.reviewIndex===1 && !isSolved(facelets(play.state));
  reviewStep(1); for(let k=0;k<12;k++) playAt(0.05);
  r.reviewEnd = play.reviewIndex===2;
  reviewStep(-1); for(let k=0;k<12;k++) playAt(0.05);
  r.reviewPrev = play.reviewIndex===1;
  exitReview(); r.reviewExit = !play.reviewActive && play.batch===null;
  /* ===== P1 回归：撤销后还原（组合路径，覆盖「打乱→复位→U,U→撤销→还原」） ===== */
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[];
  play.scramble=[]; play.scrambleText=''; play.moves=0; resetTimer(); play.roundActive=false;
  doScramble(); for(let k=0;k<400;k++) playAt(0.05);
  doReset();
  queueMove(parseMove('U'),'test'); queueMove(parseMove('U'),'test');
  for(let k=0;k<40;k++) playAt(0.05);
  undoMove(); for(let k=0;k<20;k++) playAt(0.05);
  const histAfterUndo=play.history.length, movesAfterUndo=play.moves;
  doSolve();
  for(let k=0;k<400;k++) playAt(0.05);
  r.undoThenSolveRestores = isSolved(facelets(play.state)) && play.batch===null &&
    play.history.length===0 && histAfterUndo===1 && movesAfterUndo===1;
  r.undoThenSolveRoundClosed = play.moves===0 && play.tRunning===false && play.roundActive===false;
  r.orbitSolvedIsQuery = typeof window.__orbit.solved()==='boolean';
  tutOpen(0); r.tutBlocksHud = uiHitLayer(300,300)===false; tutClose();
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.history=[]; play.scramble=[]; play.scrambleText=''; play.moves=0; resetTimer(); play.roundActive=false; ui.explode=0;
  fx.value="R U R' U' F2"; runFormula();
  r.formulaParsed = play.queue.length===5;
  r.simplifyTokens = simplifyTokens(['R','R']).join(' ')==='R2' && simplifyTokens(['R',"R'"]).length===0 &&
    simplifyTokens(['R2','R']).join(' ')==="R'" && simplifyTokens(['U','U','U','U']).length===0 &&
    simplifyTokens(['M',"M'",'E']).join(' ')==='E';
  const qbad=play.queue.length; fx.value='Q9'; runFormula();
  r.formulaRejectsBad = play.queue.length===qbad;
  fx.value=''; play.queue=[]; play.anim=null; play.batch=null; play.history=[];
  applyTheme('dark'); r.themeDark = ui.theme==='dark'&&BG!==THEMES.light.bg;
  applyTheme('light'); r.themeLight = ui.theme==='light'&&BG===THEMES.light.bg;
  setZoom(1.4); r.zoomApplied = Math.abs(L.cube.s-1.4)<1e-6; setZoom(1);
  ui.explode=1; const qg=play.queue.length; queueMove(parseMove('U'),'test');
  r.explodeGuard = play.queue.length===qg; ui.explode=0;
  setPanelOpen(true); ui.tab=0; drawHUD(ctx,playAt(0));
  r.hudButtons = ui.btns.length>=20 && !!ui.panel;
  const hb=ui.btns.filter(function(b){ return b.id==='scramble'; })[0];
  r.hudHit = !!hb && uiHitLayer(hb.x+4,hb.y+4)===true;
  /* ===== 成绩 / 每日挑战 纯函数断言 ===== */
  r.seedStable = seededScramble(20,'x').join(' ')===seededScramble(20,'x').join(' ');
  r.seedDiff = seededScramble(20,'x').join(' ')!==seededScramble(20,'y').join(' ');
  r.ao5Calc = ao5Of([10,11,12,13,14])===12;
  r.dayKeyShape = /^\d{4}-\d{2}-\d{2}$/.test(dayKey());
  /* 复位到干净现场，避免影响后续取证帧 */
  play.state=makeCubies(); play.queue=[]; play.anim=null; play.batch=null; play.moves=0;
  play.history=[]; play.scramble=[]; play.scrambleText=''; play.review=[]; play.reviewIndex=0; play.reviewActive=false; resetTimer();
  setPanelOpen(false); ui.panel=null; ui.tab=0; ui.explode=0; setZoom(1); applyTheme('light'); fx.value='';
  tut.seen=tutSeen0;
  try{ if(tutStored===null) localStorage.removeItem('orbitcube.tut'); else localStorage.setItem('orbitcube.tut',tutStored); }catch(_){ }
  mode='demo';
  recordBlocked=false;
  return r;
}
window.__orbit = {
  seek(t){ seekT=t; mode='demo'; }, resume(){ seekT=null; t0=performance.now(); },
  setMode(m){ mode=m; setHint(); },
  get phase(){ return seekT!==null?demoAt(seekT).phase:(mode==='demo'?demoAt(((performance.now()-t0)/1000)%T.end).phase:'PLAY'); },
  facelets(){ return facelets(mode==='play'?play.state:demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end).state); },
  colors(){ if(mode==='play') return play.anim?play.anim.before:facelets(play.state);
    return demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end).colors; },
  solved(){ return isSolved(this.facelets()); },
  moveCount(){ if(mode==='play') return play.moves;
    return demoAt(seekT!==null?seekT:((performance.now()-t0)/1000)%T.end).moveCount; },
  rings:RINGS, slots:SLOTS, timeline:T,
  tools(v){ ui.shown=true; mode='play'; setPanelOpen(v!==false); setHint(); },
  tab(i){ ui.tab=i; },
  scramble:doScramble, solve:doSolve, reset:doReset, toSolved:toSolved, undo:undoMove,
  setScrambleN(n){ if(SCRAMBLE_CHOICES.indexOf(+n)>=0) scrambleN=+n; },
  get scrambleN(){ return scrambleN; },
  review:startReview, reviewStep:reviewStep, reviewExit:exitReview,
  theme:applyTheme, explode(v){ ui.explode=clamp(v,0,1); }, zoom:setZoom,
  formula(s){ fx.value=s; runFormula(); },
  get hud(){ return {open:ui.open,tab:ui.tab,shown:ui.shown,theme:ui.theme,explode:ui.explode,
    zoom:ui.zoom,moves:play.moves,timer:elapsedSec(),history:play.history.slice(),
    scramble:play.scrambleText,solveFormula:play.solveText,btns:ui.btns.length,scrambleN:scrambleN,
    contentH:ui.contentH,contentTab:ui.contentTab,scroll:ui.scroll,scrollMax:ui.scrollMax,panel:ui.panel,
    review:play.reviewActive?{index:play.reviewIndex,total:play.review.length}:null,reviewLen:play.review.length}; },
  tut:{ open:tutOpen, close:tutClose, go:tutGo, get active(){ return tut.active; }, get step(){ return tut.step; },
        get btns(){ return tut.btns.slice(); }, steps:TUT.length }
};
statsLoad();
sfx.on=true;  /* 转层音效默认开；仅用户显式关闭（存 '0'）才静音，BGM 仍默认关 */
try{ if(localStorage.getItem('orbitcube.sfx')==='0') sfx.on=false; }catch(_){ }
if(new URLSearchParams(location.search).get('test')==='1'){
  document.title = 'TEST ' + JSON.stringify(selfTest());
}
applyTheme('light');
/* 证据/调试帧不渲染 HUD，保持「演示画面本体零 UI」；?ui=1 可强制显示 */
if(QP.get('ui')!=='1' && (qpT!==null||qpPlay!==null||qpRd!==null||qpTut!==null||qpExplode!==null||qpScramble==='1'||QP.get('test')==='1')) ui.shown=false;
if(qpPlay!==null){ mode='play'; play.state=baseState(); play.anim=null; play.moves=0;
  play.queue = qpPlay? qpPlay.split(',').filter(function(t){ return TOKEN_RE.test(t); }).map(parseMove) : [];
  play.batch=null; play.history=[]; resetTimer(); setHint(); }
if(qpRd!==null){ const parts=qpRd.split(':'), i=parseInt(parts[0],10), acc=parseFloat(parts[1]);
  if(i>=0&&i<9&&isFinite(acc)){ mode='play'; play.ringDrag={kind:'ring', i:i, a0:-Math.PI/2, acc:acc}; setHint(); } }
tutLoad();
if(qpTut!==null){ tutOpen(0); tutGo(parseInt(qpTut,10)||0); }
/* 验收参数：?tools=1&tab=<0|1|2> 打开工具面板；?theme=dark 深色；?ui=1 强制 HUD。
 * ?explode / ?scramble 是「可玩态证据」参数：单独使用时切到 play，不再依赖 ?tools=1 才生效。 */
if(QP.get('tools')==='1'){ mode='play'; ui.shown=true; setPanelOpen(true);
  ui.tab=parseInt(QP.get('tab')||'0',10)||0; setHint(); }
if(QP.get('theme')==='dark') applyTheme('dark');
if(qpExplode!==null){ ui.explode=clamp(parseFloat(qpExplode)||0,0,1);
  if(qpT===null&&qpPlay===null&&qpTut===null){ mode='play'; play.state=baseState(); play.queue=[]; play.anim=null; play.moves=0; resetTimer(); setHint(); } }
if(qpScramble==='1'){ if(qpT===null&&qpPlay===null&&qpTut===null){ mode='play'; resetTimer(); setHint(); }
  doScramble(); play.anim=null; play.queue=[]; play.batch=null;
  for(let i=0;i<play.scramble.length;i++) applyMove(play.state,parseMove(play.scramble[i])); }
/* 每日挑战证据/直接开局：固定日期种子 + 40 步上限 + 禁撤销/自动还原 */
if(QP.get('challenge')==='1'){ mode='play'; ui.shown=true; startChallenge(); }
/* 还原公式证据帧：真实走「打乱 → 两次转层 → 自动复原」，公式页落到已生成态（不注入假状态） */
if(QP.get('solve')==='1'){ mode='play'; ui.shown=true; setPanelOpen(true); ui.tab=1;
  doScramble(); for(let k=0;k<400;k++) playAt(0.05);
  queueMove(parseMove('R'),'test'); queueMove(parseMove('U'),'test');
  for(let k=0;k<40;k++) playAt(0.05);
  doSolve(); for(let k=0;k<400;k++) playAt(0.05);
  play.anim=null; play.batch=null; setHint(); }
/* 09 · D5：首屏 3 秒后淡入一次「点按画面接管」（证据帧 / 已接管过 / 已看过教程则不再打扰） */
tapHintArm();
