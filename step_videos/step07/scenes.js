/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const big=(p,y,s,col,sz=38,x=960)=>T(p,x,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
Object.assign(scenes,{
hook(g,c){
  const A=G(g);card(A,130,240,700,420,C.hw);T(A,480,295,34,'一般的飛控',{...mid,'font-weight':600});B(A,560,400,230,170,{stroke:C.mut});T(A,675,610,28,'卡槽',{...mid,style:'fill:'+C.mut});const cd=G(g);P(cd,'M0,0 L130,0 L160,30 L160,130 L0,130 Z',HOST,4,{fill:C.p2});T(cd,80,80,30,'SD 卡',{...mid});
  const Bb=G(g);card(Bb,1090,240,700,420,C.hw);T(Bb,1440,295,34,'Air Pro',{...mid,'font-weight':600});const ch=node(g,1290,380,300,170,'儲存晶片','焊死的，128 MB',C.cop,34);[0,1,2,3].forEach(i=>{B(Bb,1268,395+i*38,20,20,{stroke:C.mut});B(Bb,1592,395+i*38,20,20,{stroke:C.mut})});
  const q=big(g,740,'最可能失敗的地方',C.bad,42),k=big(g,820,'它不動，飛控也要能開機',C.ok,42);
  return t=>{show(A,t,0);const p=ez(t,c.a+2,1);cd.setAttribute('transform',`translate(${180+(595-180)*p} ${420})`);fade(cd,ez(t,.4));show(Bb,t,c.b);show(ch.k,t,c.b+1.6);fade(q,ez(t,c.d));set(ch.r,{stroke:t>c.d?C.bad:C.cop});fade(k,ez(t,c.e+2.5))}
},
warn(g,c){
  const a=node(g,260,330,560,230,'這一章的韌體','只拿來核對',C.bad,42),b=node(g,1100,330,560,230,'Step 12','真的讀寫看看',C.cop,42);const n=big(g,250,'不要燒',C.bad,60,540);const ar=arrow(g,835,445,1085,445,C.mut);
  return t=>{show(a.k,t,.1);fade(n,ez(t,c.a+.8));show(b.k,t,c.b);fade(ar,ez(t,c.b))}
},
slow(g,c){
  const row=(y,lab,bad)=>{const k=G(g);T(k,130,y-30,32,lab,{'font-weight':600});const seg=[['初始化',170,C.ok],['儲存',bad?620:150,bad?C.bad:C.ok],['感測器',200,PXC],['其他模組',230,PXC],['開機完成',190,C.ok]];let x=130;const S=seg.map(([s,w,col],i)=>{const r=B(k,x,y,w-8,110,{stroke:col,'stroke-width':4}),t=T(k,x+(w-8)/2,y+66,28,s,{...mid});const o={x,w,r,t};x+=w;return o});return{k,S,end:x}};
  const A=row(270,'正常',false),Z=row(520,'晶片沒有回應',true);const w=T(g,130+170+306,665,30,'等它回應……放棄',{...mid,style:'fill:'+C.bad});const h1=E('line',{y1:255,y2:395,stroke:C.cop,'stroke-width':6},g),h2=E('line',{y1:505,y2:645,stroke:C.cop,'stroke-width':6},g);const k=big(g,800,'只准拖慢，不准擋路',C.ok,46);const sm=T(g,1790,720,26,'示意，長度不照比例',{'text-anchor':'end',style:'fill:'+C.mut});
  const dur=(o,s,t)=>{const p=cl((t-s)/9);return 130+(o.end-130-8)*p};
  return t=>{show(A.k,t,0);show(Z.k,t,.4);fade(sm,ez(t,.6));const s=c.b-.5;const v=(t-s)*115;const xa=Math.min(A.end-8,130+Math.max(0,v)),xb=Math.min(Z.end-8,130+Math.max(0,v));set(h1,{x1:xa,x2:xa,opacity:t>s?1:0});set(h2,{x1:xb,x2:xb,opacity:t>s?1:0});fade(w,ez(t,c.c));fade(k,ez(t,c.d))}
},
fat(g,c){
  const need=G(g);T(need,440,240,34,'FAT32 規定至少',{...mid});T(need,440,330,72,'65,524 格',{...mid,style:'fill:'+C.ok,'font-weight':700});const got=G(g);T(got,1480,240,34,'NuttX 切出來',{...mid});T(got,1480,330,72,'約 8,000 格',{...mid,style:'fill:'+C.bad,'font-weight':700});
  const box=B(g,560,400,800,280,{stroke:C.hw,'stroke-width':5});const bl=T(g,960,720,32,'儲存晶片 128 MB',{...mid,style:'fill:'+C.hw});const fine=G(g);for(let i=1;i<40;i++)E('line',{x1:560+i*20,x2:560+i*20,y1:402,y2:678,stroke:C.mut,'stroke-width':1.5},fine);for(let j=1;j<14;j++)E('line',{x1:562,x2:1358,y1:400+j*20,y2:400+j*20,stroke:C.mut,'stroke-width':1.5},fine);const co=G(g);for(let i=1;i<10;i++)E('line',{x1:560+i*80,x2:560+i*80,y1:402,y2:678,stroke:C.bad,'stroke-width':4},co);for(let j=1;j<4;j++)E('line',{x1:562,x2:1358,y1:400+j*70,y2:400+j*70,stroke:C.bad,'stroke-width':4},co);
  const l=T(g,960,780,32,'',{...mid});const k=big(g,850,'格子不夠，放棄（讀程式推算，沒有實測）',C.bad,38);
  return t=>{fade(box,ez(t,.1));fade(bl,ez(t,.3));const d=ez(t,c.d+2);fade(fine,ez(t,c.b)*(1-d));fade(co,d);show(need,t,c.c);show(got,t,c.e);l.textContent=t>c.d+2?'一格 16 KB（示意）':t>c.b?'切成叢集（示意）':'';fade(k,ez(t,c.f))}
},
fat16(g,c){
  const m=G(g);card(m,260,300,1400,190,HOST);T(m,310,355,28,'QGroundControl → 主控台',{style:'fill:'+C.mut});const cmd='mkfatfs -F 16 /dev/mmcsd0';const tx=M(m,310,440,50,'',{'font-weight':700});const hl=B(g,543,392,164,66,{fill:'none',stroke:C.cop,'stroke-width':5});const w=G(g);card(w,260,580,1400,140,C.bad);T(w,960,664,40,'裡面的檔案會全部消失，做完要重開機',{...mid,style:'fill:'+C.bad,'font-weight':600});
  return t=>{show(m,t,c.a+.6);tx.textContent=cmd.slice(0,Math.floor(cl((t-c.b-.2)/2)*cmd.length));fade(hl,ez(t,c.b+2.6));show(w,t,c.c)}
},
noauto(g,c){
  const top=node(g,720,190,480,120,'掛不上','',C.bad,40),A=node(g,200,440,620,180,'晶片真的是空的','格式化就好',C.mut,38),Bb=node(g,1100,440,620,180,'時脈太快，讀錯了','紀錄其實好好的',C.cop,38);const a=arrow(g,860,315,560,430,C.mut),b=arrow(g,1060,315,1360,430,C.mut);const fs=[0,1,2,3].map(i=>{const e=G(g);card(e,1130+i*145,660,125,90,C.ok);T(e,1192+i*145,716,26,'紀錄 '+(i+1),{...mid});return e});const x=P(g,'M1110,640 L1710,770',C.bad,12);const k=big(g,850,'',C.ok,38);
  return t=>{show(top.k,t,.1);show(A.k,t,c.b);fade(a,ez(t,c.b));show(Bb.k,t,c.c);fade(b,ez(t,c.c));const er=t>c.d+.8&&t<c.e;fs.forEach((e,i)=>e.setAttribute('opacity',ez(t,c.c+1.5+i*.15)*(er?.25:1)));draw(x,t,c.d+.6,.5);if(t>c.e)fade(x,0);k.textContent=t>c.e?'先試慢一點的 → 都不行，再格式化':t>c.d?'自動格式化：好的紀錄被清掉':'';k.setAttribute('style','fill:'+(t>c.e?C.ok:C.bad))}
},
three(g,c){
  const V=[['上限 10 MHz','先試這個'],['上限 5 MHz','不行再換'],['上限 2.5 MHz','最慢，最穩']].map(([a,b],i)=>{const n=node(g,150+i*570,300,500,200,a,b,C.ok,42);n.ar=i<2?arrow(g,655+i*570,400,710+i*570,400,C.mut):null;return n});const ax=G(g);P(ax,'M180,620 L1740,620',C.mut,6);T(ax,180,680,36,'快：存得快，容易讀錯',{style:'fill:'+C.bad});T(ax,1740,680,36,'慢：存得慢，比較穩',{'text-anchor':'end',style:'fill:'+C.ok});const d=E('circle',{cy:620,r:20,fill:C.cop},g);
  return t=>{show(ax,t,c.a);V.forEach((n,i)=>{show(n.k,t,c.b+1+i*.6);if(n.ar)fade(n.ar,ez(t,c.b+1.6+i*.6));const on=t>c.c+i*1.1&&t<c.c+(i+1)*1.1+(i===2?9:0);set(n.r,{'stroke-width':on?8:3,stroke:on?C.cop:C.ok})});const p=t<c.c?ez(t,c.a+1,2)*(1-ez(t,c.a+3.2,.4)):ez(t,c.c,3);set(d,{cx:180+1560*p,opacity:ez(t,c.a)})}
},
div(g,c){
  const N=[96,48,24,12,6,3,1.5];const X=i=>200+i*250;const S=N.map((n,i)=>{const e=G(g);const r=card(e,X(i)-90,420,180,130,C.hair);T(e,X(i),503,50,String(n),{...mid,'font-weight':700});if(i<6){arrow(e,X(i)+94,485,X(i)+156,485,C.mut);T(e,X(i)+125,455,26,'÷2',{...mid,style:'fill:'+C.mut})}return{e,r}});const h=T(g,960,230,36,'SPI 時脈（MHz）',{...mid,style:'fill:'+C.mut});const lim=G(g);P(lim,'M0,310 L0,640',C.bad,8);const lt=T(lim,0,290,36,'',{...mid,style:'fill:'+C.bad,'font-weight':600});const zone=T(g,1330,680,34,'可以用的',{...mid,style:'fill:'+C.ok}),zb=T(g,570,680,34,'超過上限，不能用',{...mid,style:'fill:'+C.bad});const k=big(g,810,'',C.ok,46);
  return t=>{fade(h,ez(t,0));S.forEach((s,i)=>show(s.e,t,i===0?c.a:c.b+(i-1)*.55));const w=t>c.e;const lx=w?X(3)+ (250*.0+110):X(3)+125;const p=ez(t,c.e,.8);show(lim,t,c.c);lim.setAttribute('transform',`translate(${X(3)+125-(p*250)} 0)`);lt.textContent=t>c.e+.4?'上限 12':'上限 10';const pick=t>c.e+.8?3:t>c.d?4:-1;S.forEach((s,i)=>{const over=t>c.c&&(t>c.e+.5?i<3:i<4);set(s.r,{stroke:i===pick?C.ok:over?C.bad:C.hair,'stroke-width':i===pick?9:3});if(over)s.e.setAttribute('opacity',.45)});fade(zone,ez(t,c.c+.5));fade(zb,ez(t,c.c+.5));k.textContent=pick===3?'設 12 → 實際 12，快一倍':pick===4?'設 10 → 實際 6':''}
},
how(g,c){
  const A=node(g,130,260,520,210,'機器碼','「超過就改用上限」',PXC,40),Bb=node(g,130,560,520,210,'SPI 的資料表','來源時脈 96 MHz',PXC,40),R=node(g,840,390,430,240,'驅動的規則','÷2、÷4、÷8…',C.hw,38),O=node(g,1430,390,370,240,'實際 6 MHz','上限 10 MHz',C.ok,42);const a=arrow(g,662,365,828,470,C.mut),b=arrow(g,662,665,828,560,C.mut),d=arrow(g,1282,510,1418,510,C.mut);
  return t=>{show(A.k,t,c.b);fade(a,ez(t,c.b+.8));show(Bb.k,t,c.c);fade(b,ez(t,c.c+.6));show(R.k,t,c.d);show(O.k,t,c.d+1.4);fade(d,ez(t,c.d+1.2))}
},
cond(g,c){
  const h=['step','until','name','expect','when'];const X=[180,310,460,850,1010];const H=h.map((s,i)=>T(g,X[i],240,32,s,{style:'fill:'+(i===1||i===4?C.cop:C.mut),'font-weight':600}));const row=(y,L)=>{const r=G(g);card(r,140,y,1640,96,C.ok);const e=L.map((s,i)=>M(r,X[i],y+60,29,s||'—',{style:'fill:'+(i===1||i===4?C.cop:C.fg)}));return{r,e}};const A=row(270,['3','6','SYS_DM_BACKEND','1','']),Z=row(380,['7','','SYS_DM_BACKEND','1','[ $STORAGE_AVAILABLE = no ]']);const o=node(g,250,580,620,150,'之前','看到 if 就說不符',C.bad,40),n=node(g,1050,580,620,150,'現在','條件一字不差，才算符合',C.ok,40);const q=big(g,830,'不一定會執行的東西，不能算數',C.mut,34);const sm=T(g,1780,520,26,'docs/startup.csv（節錄欄位）',{'text-anchor':'end',style:'fill:'+C.mut});
  return t=>{show(A.r,t,.1);show(Z.r,t,.3);fade(sm,ez(t,.4));H.forEach((e,i)=>fade(e,ez(t,i===1?c.c+3:i===4?c.c+1:.1)));[A,Z].forEach(k=>{fade(k.e[4],ez(t,c.c+1));fade(k.e[1],ez(t,c.c+3))});show(o.k,t,c.a);fade(q,ez(t,c.b));show(n.k,t,c.d)}
},
mav(g,c){
  const a=node(g,130,330,400,200,'飛控','紀錄',C.hw,42),st=node(g,760,190,400,150,'儲存晶片','不能用',C.bad,36),pc=node(g,1390,420,400,200,'電腦','收下紀錄',HOST,42);const x=P(g,'M535,390 L650,390 L650,265 L755,265',C.bad,6),w=P(g,'M535,480 L1385,520',C.ok,9);const l=T(g,960,555,34,'USB',{...mid,style:'fill:'+C.ok,'font-weight':600});const d=[0,1,2].map(()=>E('circle',{r:13,fill:C.cop},g));const k=T(g,960,720,36,'SDLOG_BACKEND = 2',{...mid,'font-weight':600}),k2=T(g,960,800,34,'數傳通常不夠快，只適合桌上測試',{...mid,style:'fill:'+C.cop});
  return t=>{show(a.k,t,0);show(st.k,t,.2);fade(x,ez(t,.4)*.7);show(pc.k,t,c.a+.5);draw(w,t,c.b,.8);fade(l,ez(t,c.b));d.forEach((e,i)=>{const p=((t*.45+i/3)%1);set(e,{cx:535+850*p,cy:480+40*p,opacity:t>c.b+.8?1:0})});fade(k,ez(t,c.b+.5));fade(k2,ez(t,c.c))}
},
bash(g,c){
  /* 檔案是一長串字元；bash 只記得位置。前面多兩個字元，同一個位置就變成別的字（step07/exp 實際重現過） */
  const S='log "start"⏎build_main⏎report⏎',W=52,X0=128,Y=360;const strip=G(g);[...S].forEach((ch,i)=>{const L=i<12?0:i<23?1:2;B(strip,X0+i*W,Y,W-4,72,{rx:6,stroke:[C.mut,HOST,C.ok][L],'stroke-width':2.5});M(strip,X0+i*W+(W-4)/2,Y+48,30,ch,{...mid,style:'fill:'+(ch==='⏎'?C.mut:C.fg)})});const ins=G(g);['#',' '].forEach((ch,i)=>{B(ins,X0+i*W,Y,W-4,72,{rx:6,fill:C.cop,'fill-opacity':.25,stroke:C.cop,'stroke-width':4});M(ins,X0+i*W+(W-4)/2,Y+48,30,ch,{...mid,'font-weight':700})});
  T(g,X0,Y-130,32,'腳本檔（⏎ 是換行）',{style:'fill:'+C.mut});const ptr=G(g);P(ptr,`M0,${Y-14} L0,${Y+92}`,C.bad,8);T(ptr,0,Y-34,30,'bash 讀到這裡',{...mid,style:'fill:'+C.bad,'font-weight':600});const hb=B(g,X0+23*W-5,Y-5,W+6,82,{fill:'none',stroke:C.bad,'stroke-width':7});
  const T1=G(g);card(T1,X0,560,1664,170,C.hair);T(T1,X0+30,605,28,'終端機',{style:'fill:'+C.mut});const o1=M(T1,X0+30,655,32,'start'),o2=M(T1,X0+30,705,32,'n: command not found',{style:'fill:'+C.bad,'font-weight':700});const k=big(g,840,'',C.cop,42);
  return t=>{show(strip,t,.1);const m=ez(t,c.c+1,.8);strip.setAttribute('transform',`translate(${2*W*m} 0)`);ins.setAttribute('opacity',m);const pos=t<c.a+1.5?0:t<c.b?12:23;ptr.setAttribute('transform',`translate(${X0+pos*W-3} 0)`);ptr.setAttribute('opacity',ez(t,c.a+.5));fade(hb,ez(t,c.d+1));show(T1,t,.3);fade(o1,ez(t,c.a+1.6));fade(o2,ez(t,c.e));k.textContent=t>c.f?'等它跑完，再改':t>c.d?'位置沒變，內容變了':t>c.c+1?'後面全部往後移兩格':t>c.b?'它只記得「第幾個字元」':''}
},
limit(g,c){
  const mem=node(g,130,340,380,210,'記憶體','紀錄資料',C.hw,40),cpu=node(g,770,340,380,210,'CPU','自己搬',C.bad,42),sd=node(g,1410,340,380,210,'儲存晶片','SPI3',C.hw,40);arrow(g,522,445,758,445,C.mut);arrow(g,1162,445,1398,445,C.mut);const d=[0,1,2,3].map(()=>B(g,-14,-14,28,28,{rx:5,fill:C.cop,stroke:'none'}));const l=T(g,960,620,34,'一個 byte 一個 byte 搬，飛控的計算要等',{...mid,style:'fill:'+C.bad});const n=T(g,960,250,34,'沒有 DMA 幫忙',{...mid,style:'fill:'+C.cop,'font-weight':600});const k=big(g,780,'會不會拖慢飛控？Step 12 才量得到',C.cop,40);const s=T(g,960,190,30,'編譯過 ✓　核對過 ✓　實機：還沒測',{...mid,style:'fill:'+C.mut});
  return t=>{fade(s,ez(t,c.a));[mem,cpu,sd].forEach((o,i)=>show(o.k,t,.1+i*.2));fade(n,ez(t,c.b+1));d.forEach((e,i)=>{const p=(t*.35+i/4)%1;const on=t>c.c;const x=p<.5?510+p*2*260:1150+(p-.5)*2*260;e.setAttribute('transform',`translate(${x} 445)`);e.setAttribute('opacity',on?1:0)});fade(l,ez(t,c.c+1));fade(k,ez(t,c.d))}
},
next(g,c){
  const S=['遙控','GPS','數傳','CAN','圖傳'].map((s,i)=>node(g,130+i*336,300,312,180,s,null,C.hw,40));const k=big(g,640,'Step 8：對外的插座',C.fg,46),k2=big(g,730,'外殼上印的名字，也會騙人',C.bad,40);const ok=T(g,960,230,32,'儲存 ✓　退路 ✓',{...mid,style:'fill:'+C.ok});
  return t=>{fade(ok,ez(t,c.a));S.forEach((s,i)=>show(s.k,t,c.b+1+i*.45));fade(k,ez(t,c.b));fade(k2,ez(t,c.c))}
}
});
