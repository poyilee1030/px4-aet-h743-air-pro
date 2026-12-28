/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const big=(p,y,s,col,sz=38,x=960)=>T(p,x,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
/* 小小的 3D：一片有正反面的箭頭。世界座標 x 前、y 左、z 上；轉動照 roll → pitch → yaw 的順序（繞固定軸） */
const mm=(a,b)=>a.map((r,i)=>b[0].map((_,j)=>r.reduce((s,v,k)=>s+v*b[k][j],0)));
const rad=d=>d*Math.PI/180;
const RX=d=>{const c=Math.cos(rad(d)),s=Math.sin(rad(d));return[[1,0,0],[0,c,-s],[0,s,c]]},RY=d=>{const c=Math.cos(rad(d)),s=Math.sin(rad(d));return[[c,0,s],[0,1,0],[-s,0,c]]},RZ=d=>{const c=Math.cos(rad(d)),s=Math.sin(rad(d));return[[c,-s,0],[s,c,0],[0,0,1]]};
const I3=RZ(0);
function plate(p,cx,cy,s,axes=true){const k=G(p),pg=E('polygon',{stroke:C.fg,'stroke-width':3,'stroke-linejoin':'round'},k);const pr=v=>[cx+s*(v[0]*.92-v[1]*.42),cy-s*(v[0]*.16+v[1]*.42+v[2]*.85)];const zl=E('line',{'stroke-width':7,'stroke-linecap':'round'},k),zt=axes?T(k,0,0,28,'上',{...mid,'font-weight':700}):null;const S=[[1.15,0,0],[-.8,.62,0],[-.42,0,0],[-.8,-.62,0]];
  const ap=(R,v)=>R.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);return{k,at(R){const q=S.map(v=>pr(ap(R,v)));const n=ap(R,[0,0,1]);const view=n[0]*.1+n[1]*-.35+n[2]*.8;/* 面向觀眾的程度 */const up=view>0;set(pg,{points:q.map(a=>a.map(x=>x.toFixed(1)).join(',')).join(' '),fill:up?C.cop:PXC,'fill-opacity':.8});const o=pr([0,0,0]),z=pr(n.map(x=>x*.72));set(zl,{x1:o[0],y1:o[1],x2:z[0],y2:z[1],stroke:up?C.cop:PXC});if(zt){const e=pr(n.map(x=>x*.95));set(zt,{x:e[0],y:e[1]+10})}}}}
Object.assign(scenes,{
hook(g,c){
  E('line',{x1:200,x2:1720,y1:760,y2:760,stroke:C.hair,'stroke-width':6},g);const q=G(g);B(q,-240,-12,480,24,{rx:12,fill:C.hw,stroke:'none'});B(q,-60,-34,120,68,{stroke:C.hw,'stroke-width':4});T(q,0,12,26,'飛控',{...mid,'font-weight':600});[-220,220].forEach(x=>{E('line',{x1:x,x2:x,y1:-12,y2:-46,stroke:C.hw,'stroke-width':8},q);E('ellipse',{cx:x,cy:-50,rx:92,ry:8,fill:C.fg,'fill-opacity':.35},q)});
  const fL=P(q,'M-220,-70 L-220,-190',C.bad,14),fLh=E('path',{d:'M-242,-180 L-220,-215 L-198,-180 Z',fill:C.bad},q),lb=T(g,480,250,36,'飛控以為：往左歪',{...mid,style:'fill:'+C.bad,'font-weight':600}),la=T(g,1440,250,36,'實際上：往右歪',{...mid,style:'fill:'+C.ok,'font-weight':600});const k=big(g,860,'讀到了，方向卻是錯的',C.bad,44);
  return t=>{let a=9*ez(t,c.a+.4,1.2);if(t>c.c)a=9+150*Math.pow(cl((t-c.c)/(c.d-c.c+1.6)),2.2);const fall=ez(t,c.d+.6,.9);q.setAttribute('transform',`translate(960 ${470+(640-470)*fall}) rotate(${a+Math.sin(t*7)*.6*(1-fall)})`);fade(la,ez(t,c.a+1));fade(lb,ez(t,c.b+1.5));const f=t>c.c&&t<c.d+.4?1:0;fade(fL,f);fade(fLh,f);fade(k,ez(t,c.e))}
},
warn(g,c){
  const a=node(g,260,330,560,240,'這一章的韌體','只拿來核對',C.bad,42),b=node(g,1100,330,560,240,'要燒？','等第 8 章之後，或用最小版',C.ok,42);const n=big(g,250,'不要燒',C.bad,60,540);const m=big(g,700,'原因在 Step 4：沒有開 UART，USB 不能通訊',C.mut,34);
  return t=>{show(a.k,t,.2);fade(n,ez(t,c.a+1.5));fade(m,ez(t,c.b));show(b.k,t,c.b+1.6)}
},
rpy(g,c){
  const X=[330,960,1590],N=['roll','pitch','yaw'],D=['繞前後軸：左右翻','繞左右軸：抬頭低頭','繞上下軸：轉方向'];const P3=X.map((x,i)=>{const o=plate(g,x,480,210);const a=T(g,x,240,44,N[i],{...mid,'font-weight':700}),b=T(g,x,780,32,D[i],{...mid,style:'fill:'+C.mut});return{o,a,b}});const lg=T(g,960,860,28,'橘 = 正面　紫 = 背面（示意）',{...mid,style:'fill:'+C.mut});const st=['r','p','y'];
  return t=>{fade(lg,ez(t,c.a));P3.forEach((p,i)=>{const s=c[st[i]];show(p.o.k,t,.2+i*.2);const on=t>s;fade(p.a,on?1:.4);fade(p.b,ez(t,s));const u=ez(t,s+.4,2);const R=i===0?RX(180*u):i===1?RY(-35*Math.sin(cl((t-s-.4)/3)*Math.PI*2)):RZ(90*u);p.o.at(R)})}
},
same(g,c){
  const a=node(g,140,280,660,260,'ArduPilot','兩顆 IMU 都寫',C.hw,40),b=node(g,1120,280,660,260,'PX4','也有這個名字',PXC,40);const m1=M(g,470,630,54,'YAW_90',{...mid,'font-weight':700}),m2=M(g,1450,630,54,'YAW_90',{...mid,'font-weight':700}),n2=T(g,1450,700,38,'編號 2',{...mid,style:'fill:'+C.mut});const eq=T(g,960,640,70,'＝？',{...mid,style:'fill:'+C.cop,'font-weight':700});const x=P(g,'M1290,690 L1610,690',C.bad,8);const k=T(g,1450,800,48,'正確答案：10',{...mid,style:'fill:'+C.ok,'font-weight':700});
  return t=>{show(a.k,t,.2);fade(m1,ez(t,c.a+2));show(b.k,t,c.b);fade(m2,ez(t,c.b+.6));fade(n2,ez(t,c.b+1.5));fade(eq,ez(t,c.c));draw(x,t,c.d,.5);show(k,t,c.d+.3)}
},
flip(g,c){
  const o=plate(g,560,500,300);const v=G(g);card(v,1080,260,640,440,PXC);const R=[['x','x'],['y','−y'],['z','−z']].map(([a,b],i)=>{M(v,1200,370+i*120,46,a,{...mid,'font-weight':700});arrow(v,1260,355+i*120,1430,355+i*120,C.mut);const x=M(v,1540,370+i*120,46,b,{...mid,'font-weight':700,style:'fill:'+(i?C.bad:C.fg)});return x});T(v,1400,225,32,'PX4 驅動送出去的',{...mid,style:'fill:'+C.mut});const l=T(g,560,220,36,'晶片送出來的方向',{...mid});const k=big(g,860,'變號 y、z = 繞前後軸翻 180 度',C.bad,40);const s=T(g,1400,750,26,'ICM45686.cpp 第 604–607 行、BMI270.cpp 也一樣',{...mid,style:'fill:'+C.mut});
  return t=>{show(o.k,t,.1);o.at(RX(180*ez(t,c.c,1.8)));l.textContent=t>c.c+1.4?'驅動處理之後：背面朝上':'晶片送出來的方向：正面朝上';fade(l,1);show(v,t,c.b);R.forEach((e,i)=>fade(e,ez(t,c.b+.5+i*.5)));fade(k,ez(t,c.c+1));fade(s,ez(t,c.d))}
},
paths(g,c){
  const top=plate(g,440,340,150),bot=plate(g,440,690,150),end1=plate(g,1500,340,150),e2=plate(g,1500,690,150);const l1=T(g,120,190,34,'ArduPilot',{style:'fill:'+C.hw,'font-weight':600}),l2=T(g,120,550,34,'PX4',{style:'fill:'+PXC,'font-weight':600});const a1=arrow(g,680,340,1230,340,C.mut),a2=arrow(g,680,690,1230,690,C.mut);const t1=T(g,955,315,34,'YAW_90',{...mid}),t2=T(g,955,665,34,'',{...mid,'font-weight':600});const f=T(g,440,885,30,'驅動先翻了一次',{...mid,style:'fill:'+C.bad});const res=T(g,1500,885,34,'',{...mid,'font-weight':600});const eq=T(g,1500,530,46,'＝',{...mid,style:'fill:'+C.ok,'font-weight':700});
  return t=>{[l1,top.k].forEach(e=>fade(e,ez(t,.1)));top.at(I3);fade(a1,ez(t,c.a+1.5));fade(t1,ez(t,c.a+1.5));fade(end1.k,ez(t,c.a+2));end1.at(RZ(90*ez(t,c.a+2.4,1.2)));[l2,bot.k].forEach(e=>fade(e,ez(t,c.b)));const F=RX(180*ez(t,c.b+.8,1.2));bot.at(F);fade(f,ez(t,c.b+1));const right=t>c.d;fade(a2,ez(t,c.c));fade(t2,ez(t,c.c));t2.textContent=right?'ROLL_180_YAW_90':'YAW_90';t2.setAttribute('style','fill:'+(right?C.ok:C.bad));fade(e2.k,ez(t,c.c+.4));const FF=RX(180);const R=right?mm(RZ(90*ez(t,c.d+2.2,1.2)),mm(RX(180*ez(t,c.d+.6,1.4)),FF)):mm(RZ(90*ez(t,c.c+1.2,1.2)),FF);e2.at(R);res.textContent=right?(t>c.e?'和上面一樣':''):(t>c.c+2.4?'背面朝上：錯':'');res.setAttribute('style','fill:'+(right?C.ok:C.bad));fade(eq,ez(t,c.e))}
},
exam(g,c){
  const me=node(g,140,300,400,200,'自己推導','',HOST,38),ts=node(g,140,580,400,200,'自己寫測試','',HOST,38);const cy=P(g,'M340,505 L340,575',C.bad,8);const w=T(g,340,850,32,'一起錯',{...mid,style:'fill:'+C.bad,'font-weight':600});const A=node(g,760,230,440,200,'ArduPilot','題目：這塊板子的方向',C.hw,38),Bx=node(g,760,620,440,200,'PX4 官方','答案：實際用的編號',PXC,38);const tl=node(g,1400,400,380,230,'rotation.py','換算出來一樣嗎？',C.ok,36);const a=arrow(g,1212,330,1385,460,C.mut),b=arrow(g,1212,720,1385,580,C.mut);const bd=T(g,980,530,34,'同一塊板子，兩邊都支援',{...mid,style:'fill:'+C.cop});const k=big(g,200,'題目和答案，都不是我們給的',C.ok,38,1270);
  return t=>{show(me.k,t,c.b);show(ts.k,t,c.b+1);draw(cy,t,c.b+1.5,.4);fade(w,ez(t,c.b+2.2));const dim=t>c.c?.3:1;if(t>c.c){me.k.setAttribute('opacity',dim);ts.k.setAttribute('opacity',dim);fade(w,dim);fade(cy,dim)}fade(bd,ez(t,c.c+1));show(tl.k,t,c.c+2);show(A.k,t,c.d);fade(a,ez(t,c.d+.5));show(Bx.k,t,c.e);fade(b,ez(t,c.e+.5));fade(k,ez(t,c.f))}
},
romfs(g,c){
  const f=G(g);card(f,140,230,560,560,PXC);T(f,420,285,32,'韌體（.elf）',{...mid,'font-weight':600});const box=[['開機腳本（壓縮過）',C.cop],['指令清單',HOST],['參數名稱',C.ok]].map(([s,col],i)=>{const e=G(g);B(e,190,330+i*145,460,110,{stroke:col,'stroke-width':4});T(e,420,395+i*145,32,s,{...mid});return e});const out=[['少啟動、多啟動','參數不對'],['驅動根本沒編進去',''],['名稱拼錯','']].map(([a,b],i)=>{const e=G(g);card(e,1080,325+i*145,680,120,C.hair);T(e,1420,(b?375:395)+i*145,32,a,{...mid});if(b)T(e,1420,418+i*145,28,b,{...mid,style:'fill:'+C.mut});return e});const ar=[0,1,2].map(i=>arrow(g,662,385+i*145,1065,385+i*145,C.mut));const l=T(g,865,360,28,'解開',{...mid,style:'fill:'+C.cop});const h=T(g,1420,285,32,'用來抓什麼',{...mid,style:'fill:'+C.mut});const k=big(g,860,'看韌體裡的那一份，不是硬碟上的',C.cop,36);
  return t=>{show(f,t,.1);show(box[0],t,c.a+1.5);fade(ar[0],ez(t,c.b));fade(l,ez(t,c.b));fade(h,ez(t,c.b+.6));show(out[0],t,c.b+.8);fade(k,ez(t,c.c));[1,2].forEach(i=>{show(box[i],t,c.d+(i-1)*1.6);fade(ar[i],ez(t,c.d+.4+(i-1)*1.6));show(out[i],t,c.d+.6+(i-1)*1.6)})}
},
cbrk(g,c){
  const I=[['5V 電源','量不到',C.bad],['電池：低電壓警告','要留著',C.ok],['電池：自動返航、降落','要留著',C.ok]].map(([a,b,col],i)=>{const e=G(g),y=250+i*160;const r=card(e,760,y,1020,130,col);T(e,810,y+78,36,a,{'font-weight':600});const s=T(e,1730,y+78,34,b,{'text-anchor':'end',style:'fill:'+col});const x=P(g,`M780,${y+65} L1760,${y+65}`,C.bad,8);return{e,r,s,x}});const sw=G(g);const sc=card(sw,130,290,460,170,C.bad);T(sw,360,360,34,'開關',{...mid,'font-weight':600});M(sw,360,410,28,'CBRK_SUPPLY_CHK',{...mid});const us=G(g);card(us,130,560,460,170,C.ok);T(us,360,630,34,'固定回答「USB 插著」',{...mid,'font-weight':600});T(us,360,680,28,'只略過 5V 這一項',{...mid,style:'fill:'+C.mut});const l1=P(g,'M592,375 L700,375 L700,635 L750,635 M700,475 L750,475 M700,375 L700,315 L750,315',C.bad,6),l2=P(g,'M592,645 L650,645 L650,315 L750,315',C.ok,7);const k=big(g,830,'',C.bad,40);
  return t=>{I.forEach((o,i)=>show(o.e,t,i?c.c-.2:c.a+1));if(t<c.c)[1,2].forEach(i=>I[i].e.setAttribute('opacity',ez(t,c.a+1)*.45));show(sw,t,c.b);const fix=t>c.e;draw(l1,t,c.c,.8);if(fix)fade(l1,0);else fade(l1,ez(t,c.c));I.forEach((o,i)=>{const s=i?c.d+(i-1)*.8:c.b+1.5;draw(o.x,t,s,.5);if(fix&&i)fade(o.x,0);else fade(o.x,t>s?1:0)});if(fix)sw.setAttribute('opacity',.25);show(us,t,c.e);draw(l2,t,c.e+.6,.8);fade(l2,fix?1:0);k.textContent=fix?'電池檢查照常':'連電池保護一起關掉';k.setAttribute('style','fill:'+(fix?C.ok:C.bad));fade(k,ez(t,c.d+.6))}
},
bat2(g,c){
  const a=node(g,140,260,500,180,'BAT2_SOURCE','預設：停用',C.bad,38),b=node(g,1280,260,500,180,'地面站','第二組電池',HOST,38);const ar=arrow(g,652,350,1265,350,C.mut);const s=T(g,960,320,32,'讀到了，但不回報',{...mid,style:'fill:'+C.bad});
  const G1=G(g);const y0=790,h=250;B(G1,820,y0-h,120,h,{stroke:C.hair,'stroke-width':4});const lv=E('rect',{x:826,width:108,fill:C.cop,'fill-opacity':.6},G1);const thr=P(G1,`M780,${y0-90} L980,${y0-90}`,C.cop,5);T(G1,760,y0-80,32,'5.6 V',{'text-anchor':'end',style:'fill:'+C.cop,'font-weight':600});const st=T(G1,1010,y0-120,38,'',{'font-weight':600});const sm=T(G1,1010,y0-60,28,'',{style:'fill:'+C.mut});
  return t=>{show(a.k,t,c.a);show(b.k,t,c.a+.4);fade(ar,ez(t,c.b)*.6);fade(s,ez(t,c.b));show(G1,t,c.c);const up=t>c.d+3.4;const v=t<c.d?.12*250:up?30+170*ez(t,c.d+3.4,.8):30+4*Math.sin(t*3);set(lv,{y:y0-v,height:v});const hi=t>c.d&&v>90;st.textContent=t<c.d?'有沒有接？':hi?'有接':'當作沒接';st.setAttribute('style','fill:'+(t<c.d?C.fg:hi?C.ok:C.bad));sm.textContent=t<c.d?'板子不會說':hi?'真的電池':'只插 USB 時的殘餘電壓'}
},
limit(g,c){
  const a=node(g,140,320,420,210,'ArduPilot 的定義','YAW_90（還沒合併）',C.hw,36),b=node(g,750,320,420,210,'我們的韌體','-R 10',C.ok,38),d=node(g,1360,320,420,210,'真的板子','晶片焊的方向',C.hw,38);const l=P(g,'M572,425 L740,425',C.ok,9),r=P(g,'M350,540 L350,640 L1570,640 L1570,540',C.bad,8);const lt=T(g,656,395,40,'✓',{...mid,style:'fill:'+C.ok,'font-weight':700}),rt=T(g,960,695,36,'定義寫的，和實物一樣嗎？',{...mid,style:'fill:'+C.bad,'font-weight':600});const p=plate(g,400,810,70,false);const k=T(g,1010,830,38,'Step 10：拿在手上轉一次',{...mid,style:'fill:'+C.cop,'font-weight':600});const nn=T(g,960,230,34,'編譯過 ✓　核對過 ✓　實機：還沒測',{...mid,style:'fill:'+C.mut});
  return t=>{fade(nn,ez(t,c.a));show(a.k,t,.2);show(b.k,t,.4);show(d.k,t,.6);draw(l,t,c.b+1,.6);fade(lt,ez(t,c.b+1.5));draw(r,t,c.c,1);fade(rt,ez(t,c.c+.8));fade(p.k,ez(t,c.d));p.at(mm(RZ(t*40),RX(Math.sin(t*1.3)*40)));fade(k,ez(t,c.d))}
},
next(g,c){
  const S=[['陀螺儀 1','-R 10'],['陀螺儀 2','-R 10'],['氣壓計','0x76'],['電池 1、2','4 個通道']].map(([a,b],i)=>node(g,140+i*420,230,380,160,a,b,C.ok,34));const M10=[...Array(10)].map((_,i)=>{const e=G(g),x=195+i*170,y=600;E('circle',{cx:x,cy:y,r:62,fill:C.p2,stroke:C.hw,'stroke-width':4},e);T(e,x,y+12,34,String(i+1),{...mid,'font-weight':700});return e});const k=big(g,760,'Step 6：十路輸出和蜂鳴器',C.fg,44),k2=big(g,830,'開機的時候，不准自己動',C.bad,38);
  return t=>{S.forEach((s,i)=>show(s.k,t,c.a+i*.3));M10.forEach((e,i)=>show(e,t,c.b+i*.1));fade(k,ez(t,c.b+1));fade(k2,ez(t,c.c+1))}
}
});
