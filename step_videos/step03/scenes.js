/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN,BLU='#5aa9ff',GRN='#59d98c';
const big=(p,y,s,col,sz=38)=>T(p,960,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
/* flash：16 塊，回傳每塊的框 */
const flashbar=(p,x,y,w,h)=>[...Array(16)].map((_,i)=>B(p,x+i*w/16,y,w/16-5,h,{rx:5,stroke:C.hair,'stroke-width':2.5}));
Object.assign(scenes,{
hook(g,c){
  const names=['馬達 x10','陀螺儀 1','陀螺儀 2','氣壓計','儲存晶片','CAN','序列埠 x8','OSD','蜂鳴器','電池量測'];const L=names.map((s,i)=>{const e=G(g);card(e,120+(i%2)*330,200+Math.floor(i/2)*110,310,90,C.hw);T(e,275+(i%2)*330,256+Math.floor(i/2)*110,30,s,{...mid});const q=T(e,404+(i%2)*330,238+Math.floor(i/2)*110,34,'？',{...mid,style:'fill:'+C.bad,'font-weight':700});return{e,q}});
  const lt=T(g,440,800,34,'完整韌體：55 支腳',{...mid,style:'fill:'+C.mut});
  const bd=G(g);card(bd,1000,250,300,420,C.hw);T(bd,1150,440,36,'板子',{...mid,'font-weight':700});const dead=T(g,1150,500,30,'沒反應',{...mid,style:'fill:'+C.bad});
  const S=['USB D+','USB D-','紅燈','綠燈','藍燈'].map((s,i)=>{const e=G(g);card(e,1420,230+i*92,360,76,C.ok);T(e,1600,279+i*92,30,s,{...mid});return e});const rt=T(g,1600,800,34,'這一份：5 支腳',{...mid,style:'fill:'+C.ok,'font-weight':600});
  return t=>{show(bd,t,0);fade(dead,ez(t,c.a+2.4));L.forEach((o,i)=>{const v=ez(t,c.b+.6+i*.16);o.e.setAttribute('opacity',v*(t>c.c?.25:1));fade(o.q,ez(t,c.b2))});fade(lt,ez(t,c.d));S.forEach((e,i)=>show(e,t,c.c+.8+i*.2));fade(rt,ez(t,c.d+1))}
},
three(g,c){
  const Q=[['燒得進去嗎？','電腦 → 板子',HOST],['開得了機嗎？','看燈就知道',C.hw],['退得回去嗎？','備份燒回來',C.ok]].map(([a,b,k],i)=>{const n=node(g,130+i*570,330,520,230,a,b,k,44);const m=T(g,390+i*570,290,40,'①②③'[i],{...mid,style:'fill:'+C.cop});return{n,m}});const e=big(g,740,'沒有答案之前，不加功能');
  return t=>{Q.forEach((q,i)=>{show(q.n.k,t,c.q+i*1.5);fade(q.m,ez(t,c.a+i*.2))});fade(e,ez(t,c.r))}
},
warn(g,c){
  const a=node(g,130,320,460,220,'這一章的韌體','package.sh 3',C.bad,40),b=node(g,730,320,460,220,'USB 認得到','卻完全不能通訊',C.bad,40),d=node(g,1330,320,460,220,'下一章','找原因、修好',C.ok,40);const x=arrow(g,602,430,715,430,C.mut),y=arrow(g,1202,430,1315,430,C.mut);const no=big(g,230,'不要燒',C.bad,60);const k=G(g);card(k,420,680,1080,130,C.ok);T(k,960,730,28,'要燒的最小韌體',{...mid,style:'fill:'+C.mut});M(k,960,782,34,'scripts/package_minimal.sh',{...mid});
  return t=>{show(a.k,t,c.a+.4);fade(no,ez(t,c.b));show(b.k,t,c.c);fade(x,ez(t,c.c));show(d.k,t,c.d);fade(y,ez(t,c.d));show(k,t,c.e)}
},
rescue(g,c){
  const chip=G(g);card(chip,520,190,1000,560,C.hw);T(chip,1020,245,34,'STM32H743 晶片',{...mid,'font-weight':600});
  const rom=node(g,580,300,380,320,'原廠 DFU','唯讀，燒錄動不到',C.ok,40),fl=node(g,1080,300,380,320,'flash','bootloader ＋ 韌體',PXC,40);const cr=P(g,'M1100,320 L1440,600',C.bad,12),cr2=P(g,'M1440,320 L1100,600',C.bad,12);
  const btn=G(g);const bb=E('circle',{cx:260,cy:560,r:80,fill:C.p2,stroke:C.cop,'stroke-width':6},btn);T(btn,260,572,32,'BOOT',{...mid,'font-weight':700});const h=T(g,260,690,28,'按住，再上電',{...mid,style:'fill:'+C.cop});const ar=P(g,'M345,545 C420,520 460,470 570,460',C.cop,8);
  const u=G(g);card(u,1580,390,210,140,HOST);T(u,1685,472,30,'備份檔',{...mid,'font-weight':600});const ua=arrow(g,1575,460,1472,460,HOST);const n=big(g,850,'前提：手上有備份');
  return t=>{show(chip,t,0);show(fl.k,t,.3);show(rom.k,t,c.b);draw(cr,t,c.c,.4);draw(cr2,t,c.c+.4,.4);show(btn,t,c.d);set(bb,{fill:t>c.d+.6?C.cop:C.p2,'fill-opacity':t>c.d+.6?.35:1});fade(h,ez(t,c.d));draw(ar,t,c.d+.8,.7);set(rom.r,{'stroke-width':t>c.d+1.3?8:3});show(u,t,c.e);fade(ua,ez(t,c.e+.4));fade(n,ez(t,c.e));[cr,cr2].forEach(e=>fade(e,.75*(1-ez(t,c.e+1))))}
},
gate(g,c){
  const N=['編譯','核對腳位','合併'].map((s,i)=>node(g,330+i*400,340,250,150,s,['兩個程式','4 支、5 支','檢查進入點'][i],HOST,38));const line=P(g,'M205,310 L1685,310',C.mut,4);const src=node(g,120,340,170,150,'設定',null,C.ok,34),out=node(g,1560,340,250,150,'可燒的檔','.hex',C.ok,36);
  const ball=E('circle',{r:18,fill:C.cop},g);const stop=G(g);P(stop,'M855,520 L855,640',C.bad,8);T(stop,855,700,34,'沒過：停在這裡，沒有檔案',{...mid,style:'fill:'+C.bad,'font-weight':600});const k=big(g,820,'有檔案 = 全部檢查過',C.ok);const pts=[205,455,855,1255,1685];
  const go=(t,s,n)=>{const p=cl((t-s)/(n*.9))*n,i=Math.min(n-1,Math.floor(p)),f=p-i;return pts[i]+(pts[i+1]-pts[i])*f*f*(3-2*f)};
  return t=>{fade(line,ez(t,.2)*.6);show(src.k,t,.1);N.forEach((n,i)=>show(n.k,t,.3+i*.2));const fail=t>c.c&&t<c.d;const x=t<c.b?205:t<c.c?go(t,c.b,3):t<c.d?go(t,c.c,2):go(t,c.d,4);set(ball,{cx:x,cy:310,fill:fail&&t>c.c+1.8?C.bad:C.cop});set(N[1].r,{stroke:fail&&t>c.c+1.8?C.bad:HOST});show(stop,t,c.c+1.8);if(!fail)stop.setAttribute('opacity',0);show(out.k,t,c.d+2.6);fade(k,ez(t,c.d+2.8))}
},
tree(g,c){
  const D=[['g1','要編進哪些功能','default.px4board、bootloader.px4board','沒列的就不存在',PXC],['g2','給 NuttX 的','defconfig x2、board.h、board_dma_map.h','周邊、時脈、腳位',HOST],['g3','給連結器的','script.ld、bootloader_script.ld','程式放在 flash 哪一段',C.hw],['g4','編進韌體的程式','src/：init.c、led.c、usb.c、hw_config.h…','燈、USB、開機流程',C.ok]];
  const h=T(g,120,190,34,'boards/aeroeggtech/h743-air-pro/　17 個檔案',{'font-weight':600});const R=D.map(([k,a,b,d,col],i)=>{const e=G(g);const y=230+i*158;card(e,120,y,1680,138,col);T(e,160,y+82,36,a,{'font-weight':600,style:'fill:'+col});M(e,560,y+62,25,b);T(e,560,y+108,28,d,{style:'fill:'+C.mut});return{e,k}});
  return t=>{fade(h,ez(t,c.a));R.forEach(r=>show(r.e,t,c[r.k]))}
},
kakute(g,c){
  const a=node(g,140,240,460,220,'Kakute H7','現成的設定',PXC,42),b=node(g,1320,240,460,220,'Air Pro','我們的設定',C.ok,42);const ar=arrow(g,612,350,1305,350,C.mut);const l=T(g,960,320,34,'時脈、連結設定',{...mid}),l2=T(g,960,400,30,'同一顆晶片，8 MHz 晶振',{...mid,style:'fill:'+C.mut});
  const P1=G(g);T(P1,140,580,32,'board.h 已經寫好的腳位');const S=[...Array(55)].map((_,i)=>B(P1,140+(i%28)*59,610+Math.floor(i/28)*70,46,50,{rx:6,stroke:C.hair,'stroke-width':2.5}));const n=big(g,840,'',C.ok);
  return t=>{show(a.k,t,.1);show(b.k,t,.4);fade(ar,ez(t,c.a));fade(l,ez(t,c.a));fade(l2,ez(t,c.b));show(P1,t,c.c);const off=ez(t,c.d);S.forEach((s,i)=>{const on=i<5;set(s,{stroke:on&&t>c.e?C.ok:C.mut,'stroke-width':on&&t>c.e?5:2.5,opacity:on?1:1-.7*off})});n.textContent=t>c.e?'核對工具：韌體只動到 5 支':t>c.d?'周邊沒開，就不會編進去':'';fade(n,1)}
},
dep(g,c){
  const cm=node(g,710,230,500,150,'commander','主控模組',PXC,40),nv=node(g,250,560,500,150,'navigator','電子圍欄的參數',PXC,40),se=node(g,1170,560,500,150,'sensors','感測器的參數',PXC,40);const a=arrow(g,860,390,520,545,C.cop),b=arrow(g,1060,390,1400,545,C.cop);const e=G(g);card(e,360,420,1200,86,C.bad);M(e,960,474,29,"'GF_ACTION' is not a member of 'px4::params'",{...mid});const k=big(g,820,'要用它的參數，就得帶著它一起編');
  return t=>{show(cm.k,t,.1);show(e,t,c.b);if(t>c.c)e.setAttribute('opacity',1-ez(t,c.c));fade(a,ez(t,c.c+.6));fade(b,ez(t,c.c+1));nv.k.setAttribute('opacity',t<c.d?.25*ez(t,c.c+.6):.25+.75*ez(t,c.d));se.k.setAttribute('opacity',t<c.d?.25*ez(t,c.c+1):.25+.75*ez(t,c.d+.5));fade(k,ez(t,c.e))}
},
vbus(g,c){
  const mk=(x,n,has)=>{const k=G(g);T(k,x+390,210,34,n,{...mid,'font-weight':600});card(k,x,350,230,170,HOST);T(k,x+115,446,34,'USB 孔',{...mid});card(k,x+500,350,280,170,C.hw);T(k,x+640,446,34,'晶片',{...mid});P(k,`M${x+232},470 L${x+496},470`,C.mut,5);T(k,x+365,510,26,'資料線',{...mid,style:'fill:'+C.mut});const w=P(k,`M${x+232},390 L${x+496},390`,has?C.ok:C.bad,7,has?{}:{'stroke-dasharray':'.06 .05'});T(k,x+365,370,26,has?'5V 偵測線':'沒有這條線',{...mid,style:'fill:'+(has?C.ok:C.bad)});return k};
  const A=mk(120,'多數飛控',true),Bb=mk(1020,'Air Pro（依手上的資料）',false);const bar=B(g,360,700,1200,60,{stroke:C.hair}),f=B(g,360,700,1,60,{fill:C.cop,stroke:'none'});const tx=T(g,960,660,32,'bootloader：等 0 秒',{...mid});const k=big(g,850,'只接電池，也慢 5 秒');
  return t=>{show(A,t,c.b);show(Bb,t,c.c);const p=cl((t-c.d-.4)/4);[bar,tx].forEach(e=>fade(e,ez(t,c.d)));fade(f,ez(t,c.d));set(f,{width:Math.max(1,1200*p)});tx.textContent='bootloader：等 '+(5*p).toFixed(0)+' 秒';fade(k,ez(t,c.e))}
},
flash(g,c){
  const X=120,W=1680,b=flashbar(g,X,400,W,150);b.forEach((r,i)=>T(g,X+i*105+50,590,26,String(i),{...mid,style:'fill:'+C.mut}));const fw=B(g,X+105,400,Math.round(105*14*.384),150,{rx:5,fill:C.ok,'fill-opacity':.45,stroke:'none'});const bl=T(g,X+50,370,28,'bootloader',{...mid,style:'fill:'+PXC,'font-weight':600}),fl=T(g,X+105*8,370,30,'韌體：第 1 到 14 塊，用掉 38.4%',{...mid,style:'fill:'+C.ok,'font-weight':600}),pl=T(g,X+105*15+40,370,28,'參數',{...mid,style:'fill:'+C.cop,'font-weight':600});
  const ad=[['0x08000000',X,'start'],['0x08020000',X+105,'start'],['0x081E0000',X+W,'end']].map(([s,x,a],i)=>M(g,x+(i===1?80:0),650,24,s,{'text-anchor':a,style:'fill:'+C.mut}));const br=P(g,`M${X+107},700 L${X+107},730 L${X+105*15-6},730 L${X+105*15-6},700`,C.bad,6),bt=T(g,X+105*8,785,34,'更新時只擦這一段',{...mid,style:'fill:'+C.bad,'font-weight':600});const tt=T(g,960,250,40,'2 MB = 16 塊 × 128 KB',{...mid,'font-weight':700});const pr=B(g,X+105*15-6,390,112,170,{fill:'none',stroke:C.cop,'stroke-width':7});
  return t=>{fade(tt,ez(t,c.a));b.forEach((r,i)=>{const col=i===0&&t>c.b?PXC:i===15&&t>c.d?C.cop:i>0&&i<15&&t>c.c?C.ok:C.hair;set(r,{stroke:col,'stroke-width':col===C.hair?2.5:4,fill:i===0&&t>c.b?PXC:i===15&&t>c.d?C.cop:C.p2,'fill-opacity':(i===0&&t>c.b)||(i===15&&t>c.d)?.45:1})});fade(bl,ez(t,c.b));fade(fl,ez(t,c.c));fade(fw,ez(t,c.c)*(t>c.e?.55+.45*Math.cos((t-c.e)*4):1));fade(pl,ez(t,c.d));ad.forEach((e,i)=>fade(e,ez(t,[c.b,c.c,c.d][i])));draw(br,t,c.e,.8);fade(bt,ez(t,c.e+.5));fade(pr,ez(t,c.e+2.4))}
},
hexanim(g,c){
  const L=G(g);card(L,120,200,640,560,HOST);T(L,440,255,32,'.hex（示意）',{...mid,'font-weight':600});const rows=[['08000000','bootloader…'],['08000010','bootloader…'],['08020000','韌體…'],['08020010','韌體…']];const R=rows.map(([a,s],i)=>{const e=G(L);M(e,170,340+i*100,34,a,{style:'fill:'+C.cop});T(e,430,340+i*100,30,s);const h=B(e,150,298+i*100,580,64,{fill:'none',stroke:C.cop,'stroke-width':5});return{e,h}});
  const F=[['第 0 塊','bootloader',PXC],['第 1 塊起','韌體',C.ok],['空的','不會寫到',C.hair],['第 15 塊','參數區',C.hair]].map(([a,b,col],i)=>{const e=G(g),y=210+i*145;const r=B(e,1180,y,600,125,{stroke:C.hair,'stroke-width':3}),f=B(e,1180,y,600,i===0?38:48,{fill:col,'fill-opacity':.5,stroke:'none'});T(e,1210,y+100,28,a,{style:'fill:'+C.mut});const l=T(e,1480,y+100,30,b,{...mid});return{e,r,f,l,y}});const d1=B(g,0,0,360,44,{fill:PXC,stroke:'none'}),d2=B(g,0,0,360,44,{fill:C.ok,stroke:'none'});const mv=(d,t,s,y0,y1)=>{const p=ez(t,s,1.6);set(d,{x:400+(1180-400)*p,y:y0+(y1-y0)*p,opacity:t>s&&t<s+1.7?.8:0})};const n=big(g,850,'檔案裡沒有的位址，就不會動到');
  return t=>{show(L,t,c.a);F.forEach((o,i)=>show(o.e,t,c.a+.6+i*.15));R.forEach((r,i)=>fade(r.h,i<2?(t>c.b&&t<c.c?1:0):(t>c.c&&t<c.d?1:0)));mv(d1,t,c.b+.8,310,210);mv(d2,t,c.c+.8,510,355);fade(F[0].f,ez(t,c.b+2.3));fade(F[0].l,ez(t,c.b+2.3));fade(F[1].f,ez(t,c.c+2.3));fade(F[1].l,ez(t,c.c+2.3));fade(F[2].f,0);fade(F[3].f,0);fade(F[2].l,ez(t,c.d));fade(F[3].l,ez(t,c.e));fade(n,ez(t,c.d+1))}
},
sane(g,c){
  const f=G(g);card(f,140,220,520,520,HOST);T(f,400,275,32,'程式檔的最前面',{...mid,'font-weight':600});const r1=B(f,180,310,440,110,{stroke:C.cop,'stroke-width':4}),r2=B(f,180,440,440,110,{stroke:C.cop,'stroke-width':4});T(f,400,378,34,'① 堆疊的位置',{...mid,'font-weight':600});T(f,400,508,34,'② 開始執行的位置',{...mid,'font-weight':600});T(f,400,650,30,'後面才是程式本體…',{...mid,style:'fill:'+C.mut});
  const ram=node(g,1240,250,520,150,'RAM','堆疊要在這裡面',C.hw,38),me=node(g,1240,530,520,190,'這支程式的範圍','例如 0x08020000 之後',C.ok,36);const a=P(g,'M625,365 L1225,325',C.cop,7),b=P(g,'M625,495 L1225,620',C.cop,7);const o1=T(g,930,310,40,'✓',{...mid,style:'fill:'+C.ok,'font-weight':700}),o2=T(g,930,530,40,'✓',{...mid,style:'fill:'+C.ok,'font-weight':700});const k=big(g,840,'檔案給反、位址不對，這裡就會露餡');
  return t=>{f.setAttribute('opacity',ez(t,c.a+.5));[r1,r2].forEach(r=>set(r,{'stroke-width':t>c.b?7:3}));show(ram.k,t,c.s);draw(a,t,c.s+.4,.7);fade(o1,ez(t,c.s+1.2));show(me.k,t,c.e);draw(b,t,c.e+.4,.7);fade(o2,ez(t,c.e+1.2));fade(k,ez(t,c.f))}
},
steps(g,c){
  const S=[['s1','① 備份','讀兩遍，要一模一樣。讀不出來就停',HOST],['s2','② 核對指紋 → 清空 → 燒錄','先確認檔案沒壞，才清空',HOST],['s3','③ 看燈、連線、測參數','QGroundControl',C.hw],['s4','④ 還原，再刷回 PX4','證明退得回去',C.ok]].map(([k,a,b,col],i)=>{const e=G(g),y=190+i*165;const r=card(e,200,y,1520,140,col);T(e,250,y+62,38,a,{'font-weight':700});T(e,250,y+112,30,b,{style:'fill:'+C.mut});if(i<3)arrow(e,140,y+100,140,y+225,C.mut);return{e,r,k,col}});const w=T(g,1690,440,30,'反過來：清空了才發現檔案壞掉',{'text-anchor':'end',style:'fill:'+C.bad}),v=T(g,1690,770,30,'還沒有依賴它的時候，先證明',{'text-anchor':'end',style:'fill:'+C.cop});
  return t=>{S.forEach(s=>show(s.e,t,c[s.k]));fade(w,ez(t,c.s2b));fade(v,ez(t,c.s4b))}
},
vid(g,c){
  const b=node(g,130,280,420,190,'Air Pro','我是 1209:0001',C.hw,40),q=node(g,1370,280,420,190,'QGroundControl','這是誰？',HOST,38);const ar=arrow(g,562,375,1355,375,C.mut);const lab=T(g,960,345,32,'插上時報出 VID:PID',{...mid,style:'fill:'+C.mut});const n=G(g);card(n,130,560,790,150,C.bad);T(n,525,625,34,'抄別家的號碼',{...mid,'font-weight':600,style:'fill:'+C.bad});T(n,525,675,28,'會認錯板子，可能燒錯韌體',{...mid});const o=G(g);card(o,1000,560,790,150,C.ok);T(o,1395,625,34,'pid.codes 的測試號碼',{...mid,'font-weight':600,style:'fill:'+C.ok});M(o,1395,675,30,'0x1209:0x0001',{...mid});const k=big(g,800,'代價：手動選序列埠',C.cop,34),k2=big(g,860,'編好的韌體不放進公開的 repo',C.mut,32);
  return t=>{show(b.k,t,.1);show(q.k,t,.3);fade(ar,ez(t,c.a));fade(lab,ez(t,c.a+.4));show(n,t,c.b+2);show(o,t,c.c);fade(k,ez(t,c.d));fade(k2,ez(t,c.e+1.5))}
},
empty(g,c){
  const chip=G(g);const cr=card(chip,200,260,560,320,C.hw);T(chip,480,230,32,'板子上的晶片',{...mid,style:'fill:'+C.mut});const c1=T(chip,480,435,44,'原廠韌體',{...mid,style:'fill:'+C.ok,'font-weight':700}),c2=T(chip,480,435,44,'空的',{...mid,style:'fill:'+C.bad,'font-weight':700});const f=G(g);const fr=card(f,1160,260,560,320,HOST);T(f,1440,230,32,'電腦上的備份檔',{...mid,style:'fill:'+C.mut});const f1=T(f,1440,435,44,'原廠韌體',{...mid,style:'fill:'+C.ok,'font-weight':700}),f2=T(f,1440,435,44,'空的',{...mid,style:'fill:'+C.bad,'font-weight':700});const ar=arrow(g,780,420,1140,420,C.cop);const al=T(g,960,390,32,'備份',{...mid,style:'fill:'+C.cop});const st=T(g,480,640,32,'',{...mid,style:'fill:'+C.bad});const same=big(g,720,'第一遍：空的　＝　第二遍：空的　「一模一樣」',C.bad,36);const k=big(g,840,'備份只做一次，做完設成唯讀',C.ok,40);
  return t=>{show(chip,t,.1);show(f,t,.4);const era=t>c.c+.4;fade(c1,era?0:1);fade(c2,era?1:0);const cp=(t>c.b&&t<c.b+2.5)||(t>c.d+1.5&&t<c.e+2);fade(ar,cp?1:.15);fade(al,cp?1:.15);const bad=t>c.e+.3;fade(f1,bad?0:ez(t,c.b+1));fade(f2,bad?1:0);set(fr,{stroke:bad?C.bad:HOST});set(cr,{stroke:era?C.bad:C.hw});st.textContent=era?'清空，燒錄失敗':'';fade(same,ez(t,c.f));fade(k,ez(t,c.g))}
},
next(g,c){
  const A=[['編譯過','✓',C.ok],['腳位核對過','✓',C.ok],['時脈','推論',C.bad],['燈的極性','推論',C.bad],['USB','推論',C.bad]].map(([a,b,col],i)=>{const e=G(g);card(e,130+i*336,280,312,200,col);T(e,286+i*336,370,36,a,{...mid,'font-weight':600});T(e,286+i*336,432,32,b,{...mid,style:'fill:'+col});return e});const k=big(g,640,'Step 4：第一次上板',C.fg,46),k2=big(g,720,'USB 認得到，卻不說話',C.bad,38);
  return t=>{A.forEach((e,i)=>show(e,t,i<2?c.a+.6+i*.8:c.b+(i-2)*.7));fade(k,ez(t,c.c));fade(k2,ez(t,c.c+2))}
}
});
