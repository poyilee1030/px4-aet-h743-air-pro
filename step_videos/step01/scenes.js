/* 色彩 = 執行者，和教學書相同：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const hx=(seed,n)=>{let s='';for(let i=0;i<n;i++)s+='0123456789abcdef'[hash(seed*97+i)%16];return s};
const doc=(p,x,y,w,h,col,name)=>{const k=G(p);P(k,`M${x},${y} h${w-34} l34,34 v${h-34} h${-w} Z`,col,4,{fill:C.p2});P(k,`M${x+w-34},${y} v34 h34`,col,4);T(k,x+w/2,y+h+44,28,name,{...mid,style:'fill:'+C.mut});return k};
Object.assign(scenes,{
hook(g,c){
  const s=G(g);doc(s,150,330,200,260,PXC,'原始碼');for(let i=0;i<5;i++)B(s,180,400+i*34,130-(i%3)*30,14,{rx:4,fill:PXC,stroke:'none',opacity:.6});
  const a1=arrow(g,380,400,620,290,HOST),a2=arrow(g,380,520,620,650,HOST);T(a1,480,300,28,'第一次編譯',{...mid});T(a2,480,650,28,'第二次編譯',{...mid});
  const mk=(y,seed)=>{const k=G(g);doc(k,650,y,180,200,C.hw,'firmware.bin');return k};const b1=mk(180,1),b2=mk(560,2);
  const z=G(g);T(z,900,250,32,'大小　1,764,684 bytes');T(z,900,630,32,'大小　1,764,684 bytes');T(z,1330,250,34,'✓',{style:'fill:'+C.ok});T(z,1330,630,34,'✓',{style:'fill:'+C.ok});
  const f1=M(g,900,320,38,'',{}),f2=M(g,900,700,38,'',{});const ne=G(g);T(ne,1500,520,170,'≠',{...mid,style:'fill:'+C.bad,'font-weight':700});
  const lb=T(g,900,370,24,'指紋（示意）',{style:'fill:'+C.mut}),lb2=T(g,900,750,24,'指紋（示意）',{style:'fill:'+C.mut});
  const q=G(g);T(q,960,860,42,'哪一個才能燒進飛控？',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(s,t,0);show(a1,t,.3);show(a2,t,.9);show(b1,t,.8);show(b2,t,1.4);show(z,t,c.b);
    const n=Math.floor(cl((t-c.c)*18,0,24));f1.textContent=hx(3,n);f2.textContent=hx(8,n);fade(lb,ez(t,c.c));fade(lb2,ez(t,c.c));show(ne,t,c.c+1.2);show(q,t,c.d+1.2)}
},
layers(g,c){
  const b=G(g);card(b,1240,220,520,560,C.hw);T(b,1500,290,34,'新的飛控板',{...mid,'font-weight':700});const lamp=E('circle',{cx:1500,cy:470,r:60,fill:'#26393a',stroke:C.hair,'stroke-width':4},b);T(b,1500,620,34,'沒反應',{...mid,style:'fill:'+C.bad});T(b,1500,680,60,'？',{...mid,style:'fill:'+C.bad});
  const L=[['編譯環境','編譯器、套件、PX4 有沒有抓完整',HOST,'l1'],['PX4 這個版本','官方的程式本身',PXC,'l2'],['我們寫的設定','哪支腳接什麼',C.ok,'l3']].map(([a,s,col,k],i)=>{return{e:node(g,140,220+i*200,820,160,a,s,col,38).k,cue:k}});
  const ck=G(g);T(ck,1000,318,64,'✓',{style:'fill:'+C.ok,'font-weight':700});T(ck,1060,312,28,'大半排除',{style:'fill:'+C.ok});
  const rf=G(g);T(rf,550,860,36,'先拿別人已經能用的板子，原封不動編一次',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(b,t,c.a);set(lamp,{opacity:t>c.b?.35:1});L.forEach(o=>show(o.e,t,c[o.cue]));show(rf,t,c.ref);show(ck,t,c.ok)}
},
refs(g,c){
  const mk=(x,name,sub,rows)=>{const k=G(g);card(k,x,170,780,620,PXC);T(k,x+390,245,44,name,{...mid,'font-weight':700});T(k,x+390,292,27,sub,{...mid,style:'fill:'+C.mut});return{k,rs:rows.map(([s,cue],i)=>{const e=G(g);E('circle',{cx:x+70,cy:365+i*98,r:11,fill:C.ok},e);T(e,x+100,376+i*98,33,s);return{e,cue}})}};
  const A=mk(140,'Holybro Kakute H7','PX4 官方支援',[['同樣是 STM32H743','k'],['儲存卡走 SPI','k2'],['參數存在晶片內部的 flash','k2']]),Bb=mk(1000,'MicoAir743 v2','PX4 官方支援',[['同樣是 STM32H743','m'],['同樣是 8 MHz 晶振','m'],['同樣有陀螺儀 BMI270','m2']]);
  const n=G(g);T(n,960,870,36,'這一章不寫 Air Pro 的設定，也不碰實體板子',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(A.k,t,c.a+.4);show(Bb.k,t,c.a+.9);[A,Bb].forEach(o=>o.rs.forEach((r,i)=>show(r.e,t,c[r.cue]+(i===2?.5:i*.35))));show(n,t,c.n)}
},
subanim(g,c){
  const L=G(g);card(L,120,180,620,440,HOST);T(L,430,240,34,'主專案記的',{...mid,'font-weight':700});M(L,430,300,28,'heatshrink',{...mid});const cm=G(g);card(cm,170,340,520,90,C.ok);M(cm,430,397,32,'commit 052e6de7…',{...mid});
  const R=G(g);card(R,1080,180,720,440,PXC);T(R,1440,240,34,'資料夾裡的檔案',{...mid,'font-weight':700});const em=T(g,1440,440,60,'空的',{...mid,style:'fill:'+C.bad,'font-weight':700});
  const names=['heatshrink_decoder.c','heatshrink_encoder.c','heatshrink_common.h','heatshrink_config.h'];const fs=names.map((n,i)=>{const e=G(g);B(e,0,0,560,66,{});M(e,24,43,26,n);return e});
  const ar=arrow(g,770,400,1050,400,HOST);const cut=G(g);P(cut,'M880,330 L950,470 M950,330 L880,470',C.bad,12);T(cut,915,300,30,'網路斷了',{...mid,style:'fill:'+C.bad});
  const q1=G(g);card(q1,120,680,800,170,C.ok);T(q1,160,742,32,'問：commit 對嗎？',{'font-weight':600});const a1=T(q1,160,804,34,'對 ✓　→「沒問題」',{style:'fill:'+C.ok});
  const q2=G(g);card(q2,1000,680,800,170,C.cop);T(q2,1040,742,32,'再問：檔案在嗎？',{'font-weight':600});const a2=T(q2,1040,804,34,'不在 ✗　→ 重新下載',{style:'fill:'+C.bad});
  return t=>{show(L,t,c.a);show(R,t,c.a+.3);show(cm,t,c.s1);const mv=t>=c.s2-.1&&t<c.cut+.2;fade(ar,ez(t,c.s2)*(1-ez(t,c.cut+.6)));
    fs.forEach((e,i)=>{const t0=c.s2+.2+i*.75,k=ez(t,t0,.7);const x=780+(1160-780)*k,y=275+i*80;const dead=t>c.cut;const op=(t<t0?0:1)*(1-ez(t,c.cut,.5));set(e,{transform:`translate(${x} ${y})`,opacity:op})});
    show(cut,t,c.cut);cut.setAttribute('opacity',ez(t,c.cut)*(1-ez(t,c.q1,.4)*.6));fade(em,ez(t,c.cut+.5));show(q1,t,c.q1);fade(a1,ez(t,c.q2));show(q2,t,c.q3);fade(a2,ez(t,c.q3+1))}
},
wrap(g,c){
  const core=G(g);card(core,760,190,400,120,PXC);T(core,960,262,38,'同一份程式',{...mid,'font-weight':700});
  const mk=(x,name,col,parts)=>{const k=G(g);card(k,x,430,480,400,col);T(k,x+240,495,46,name,{...mid,'font-weight':700,class:'m'});parts.forEach(([s,cc],i)=>{B(k,x+40,530+i*88,400,72,{fill:cc,'fill-opacity':.18,stroke:cc});T(k,x+240,576+i*88,28,s,{...mid})});return k};
  const e=mk(140,'.elf',HOST,[['程式',PXC],['符號表',HOST],['除錯資訊',HOST]]),b=mk(720,'.bin',C.hw,[['程式',PXC]]),p=mk(1300,'.px4',C.ok,[['程式（壓縮過）',PXC],['板子代號',C.ok],['編譯時間',C.cop]]);
  const as=[arrow(g,860,320,440,415,C.mut),arrow(g,960,320,960,415,C.mut),arrow(g,1060,320,1480,415,C.mut)];
  const us=[[380,'下一章：讀出腳位','e'],[960,'真正寫進晶片的','b'],[1540,'給地面站更新','p']].map(([x,s,k])=>({e:T(g,x,885,30,s,{...mid,style:'fill:'+C.mut}),k}));
  const hl=B(g,1328,694,424,96,{fill:'none',stroke:C.cop,'stroke-width':6});
  return t=>{show(core,t,c.a);[[e,'e'],[b,'b'],[p,'p']].forEach(([k,q],i)=>{show(k,t,c[q]);fade(as[i],ez(t,c[q]))});us.forEach(u=>fade(u.e,ez(t,c[u.k]+.8)));fade(hl,t<c.t?0:.6+.4*Math.cos((t-c.t)*5))}
},
pgroup(g,c){
  const grp=B(g,190,350,1060,480,{fill:'none',stroke:C.cop,'stroke-width':5,'stroke-dasharray':'16 12'});const gl=T(g,220,398,30,'同一個 process group',{style:'fill:'+C.cop,'font-weight':600});
  const N=[['build.sh',720,190,HOST],['make',720,400,PXC],['cmake',330,560,PXC],['ninja',720,560,PXC]];for(let i=0;i<6;i++)N.push(['gcc',290+i*170,730,PXC]);
  const lk=[[0,1],[1,2],[1,3],...[4,5,6,7,8,9].map(i=>[3,i])].map(([a,b])=>({e:P(g,`M${N[a][1]},${N[a][2]+44} L${N[b][1]},${N[b][2]-32}`,C.hair,4),b}));
  const ns=N.map(([n,x,y,col],i)=>{const w=i>3?130:230,k=G(g),r=B(k,x-w/2,y-34,w,78,{stroke:col,'stroke-width':4});const tx=T(k,x,y+16,i>3?28:32,n,{...mid,'font-weight':600});return{k,r,tx,x,y}});
  const s1=G(g);T(s1,1330,300,34,'只叫 make 停',{'font-weight':600});T(s1,1330,350,28,'底下的 gcc 可能還在跑',{style:'fill:'+C.bad});
  const s3=G(g);T(s3,1330,420,30,'→ 和下一次編譯搶資料夾',{style:'fill:'+C.bad});
  const s2=G(g);T(s2,1330,560,34,'對整組送訊號',{'font-weight':600});T(s2,1330,610,28,'全部收到，全部結束',{style:'fill:'+C.ok});
  const m=G(g);card(m,1310,680,480,150,C.bad);T(m,1550,745,32,'拿掉這段收尾，實測',{...mid});T(m,1550,798,38,'留下 9 個程序',{...mid,style:'fill:'+C.bad,'font-weight':700});
  return t=>{ns.forEach((n,i)=>{const t0=i===0?c.a:i===1?c.a+1:i<4?c.b+(i-2)*.5:c.b+1.2+(i-4)*.12;let v=ez(t,t0,.35);const deadA=i===1?ez(t,c.k1+1.2,.4):0,back=ez(t,c.g1-.2,.4),deadB=i>0?ez(t,c.g2+.3+i*.06,.4):0;v*=1-.82*Math.max(deadA*(1-back),deadB);n.k.setAttribute('opacity',v);const orphan=i>1&&t>c.k2&&t<c.g1-.2;set(n.r,{stroke:orphan?C.bad:(i===0?HOST:PXC)})});
    lk.forEach((l,j)=>l.e.setAttribute('opacity',(l.b===1?ez(t,c.a+1):l.b<4?ez(t,c.b+(l.b-2)*.5):ez(t,c.b+1.2+(l.b-4)*.12))*(1-.8*ez(t,c.g2+.5,.4))));
    show(s1,t,c.k1);show(s3,t,c.k3);fade(grp,ez(t,c.g1));fade(gl,ez(t,c.g1));show(s2,t,c.g2);show(m,t,c.m)}
},
stale(g,c){
  const A=G(g);card(A,120,190,620,300,HOST);T(A,430,250,34,'build/',{...mid,'font-weight':700,class:'m'});const bo=[0,1,2].map(i=>{const e=G(g);B(e,170+i*185,300,160,120,{stroke:HOST});M(e,250+i*185,370,28,'.o',{...mid});return e});const x=G(g);P(x,'M150,210 L710,470 M710,210 L150,470',C.bad,10);
  const R=G(g);card(R,120,550,620,320,PXC);T(R,430,610,34,'NuttX 自己的原始碼資料夾',{...mid,'font-weight':700});const no=[0,1,2].map(i=>{const e=G(g);const r=B(e,170+i*185,670,160,130,{stroke:PXC});M(e,250+i*185,730,28,'.o',{...mid});const s=T(e,250+i*185,775,24,'舊設定',{...mid,style:'fill:'+C.cop});return{e,r,s}});
  const ln=node(g,900,420,340,150,'連結','把 .o 接成一個檔',PXC,36);const ar1=arrow(g,755,340,885,450,C.mut),ar2=arrow(g,755,710,885,545,C.bad);
  const fw=G(g);card(fw,1400,380,400,230,C.bad);T(fw,1600,450,34,'韌體',{...mid,'font-weight':700});T(fw,1600,505,28,'新設定 + 舊的 .o',{...mid,style:'fill:'+C.bad});T(fw,1600,560,28,'沒有任何錯誤訊息',{...mid,style:'fill:'+C.mut});const ar3=arrow(g,1255,495,1385,495,C.bad);
  const nt=G(g);T(nt,1350,780,32,'PX4 只在「換了目標」時才清掉它們',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(A,t,c.a);bo.forEach((e,i)=>fade(e,ez(t,c.a+.3)*(1-ez(t,c.b+1.5,.4)*(1-ez(t,c.s1+.8,.5)))));fade(x,ez(t,c.b+1.4,.3)*(1-ez(t,c.s1+.4,.4)));show(R,t,c.n1);no.forEach((o,i)=>show(o.e,t,c.n2+.3+i*.3));show(nt,t,c.n3);show(ln.k,t,c.s1+1);fade(ar1,ez(t,c.s1+1.2));fade(ar2,ez(t,c.s2));no.forEach(o=>set(o.r,{stroke:t>c.s2?C.bad:PXC}));show(fw,t,c.s2+.5);fade(ar3,ez(t,c.s2+.5))}
},
leak(g,c){
  const rows=[['兩個 .bin 的內容（示意）','a']];T(g,120,190,28,'把兩個 .bin 攤開來比（示意）',{style:'fill:'+C.mut});
  const S=[['Dec 26 2026 04:47:51','Dec 26 2026 04:52:03','Apr 24 2026 23:17:04','編譯時間','d'],['/home/a/px4/src/x.cpp','/home/bb/px4/src/x.cpp','/px4/src/x.cpp','資料夾路徑','p']];
  const mk=(y,lab,which)=>{const k=G(g);card(k,120,y,1680,230,C.hw);T(k,160,y+52,30,lab,{'font-weight':600});for(let i=0;i<2;i++)M(k,160,y+110+i*0,26,hx(40+i,0));return k};
  const A=mk(230,'第一次',0),Bb=mk(560,'第二次',1);
  const fill=[0,1].map(i=>{const e=G(g);M(e,160,340+i*330,27,hx(11,18)+' ',{style:'fill:'+C.mut});M(e,160,410+i*330,27,hx(12,18)+' ',{style:'fill:'+C.mut});M(e,1330,340+i*330,27,hx(13,22),{style:'fill:'+C.mut});M(e,1330,410+i*330,27,hx(14,22),{style:'fill:'+C.mut});return e});
  const cells=S.map((s,j)=>[0,1].map(i=>{const y=340+j*70+i*330;const e=G(g);const r=E('rect',{x:510,y:y-36,width:790,height:50,rx:6,fill:C.bad,'fill-opacity':.22},e);const tx=M(e,530,y,29,s[i]);return{e,r,tx,s,i}}));
  const lb=S.map((s,j)=>T(g,1000,880,34,'',{...mid}));const eq=G(g);T(eq,960,880,42,'逐 byte 相同',{...mid,style:'fill:'+C.ok,'font-weight':700});const nt=[T(g,960,880,34,'① 編譯的日期、時間',{...mid,style:'fill:'+C.bad}),T(g,960,880,34,'② 這台電腦的資料夾路徑',{...mid,style:'fill:'+C.bad})];
  return t=>{show(A,t,c.a);show(Bb,t,c.a+.3);fill.forEach(e=>fade(e,ez(t,c.b)));cells.forEach((p,j)=>p.forEach(o=>{const k0=['d','p'][j];const v=ez(t,c.b+.2);o.e.setAttribute('opacity',v);const fx=t>c.fix+1;o.tx.textContent=fx?o.s[2]:o.s[o.i];set(o.r,{fill:fx?C.ok:C.bad,'fill-opacity':fx?.2:(t>c[k0]?.32:.06)})}));fade(nt[0],ez(t,c.d)*(1-ez(t,c.p-.3,.3)));fade(nt[1],ez(t,c.p)*(1-ez(t,c.fix-.3,.3)));show(eq,t,c.fix+1.6)}
},
next(g,c){
  const a=G(g);card(a,140,260,480,360,HOST);T(a,380,330,36,'Step 1',{...mid,style:'fill:'+C.cop,'font-weight':700});T(a,380,400,34,'工具可信了',{...mid});T(a,380,520,72,'✓',{...mid,style:'fill:'+C.ok});
  const b=G(g);card(b,740,260,440,360,C.ok);T(b,960,330,36,'規格表',{...mid,'font-weight':700});['PA4　IMU1 的 CS','PE3　綠燈','PC6　輸出 1','…'].forEach((s,i)=>M(b,790,400+i*50,28,s));
  const d=G(g);card(d,1300,260,480,360,PXC);T(d,1540,330,36,'編好的韌體',{...mid,'font-weight':700});M(d,1540,400,30,'.elf',{...mid});T(d,1540,520,30,'一支一支核對',{...mid,style:'fill:'+C.cop});
  const ar=arrow(g,640,440,725,440,C.mut),ar2=arrow(g,1195,440,1285,440,C.mut);const n=G(g);T(n,960,760,44,'Step 2：讓電腦替你核對每一支腳',{...mid,'font-weight':700});
  return t=>{show(a,t,c.a);show(b,t,c.b);fade(ar,ez(t,c.b));show(d,t,c.c);fade(ar2,ez(t,c.c));show(n,t,c.c+1.5)}
}
});
