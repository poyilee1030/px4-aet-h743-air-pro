/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const big=(p,y,s,col,sz=38,x=960)=>T(p,x,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
Object.assign(scenes,{
hook(g,c){
  const r=node(g,130,300,420,210,'遙控接收機','燈亮了',C.hw,40),f=node(g,1370,300,420,210,'飛控','沒有遙控訊號',C.hw,40);const l=E('circle',{cx:500,cy:335,r:14,fill:'#59d98c'},g);const w=P(g,'M555,405 L1365,405',C.mut,8);const Q=['線插錯？','協定不對？','沒有人在聽？'].map((s,i)=>T(g,700+i*260,360,34,s,{...mid,style:'fill:'+C.bad}));
  const S=['數傳','GPS','遙控','調參','圖傳','CAN'].map((s,i)=>node(g,130+i*280,620,260,120,s,null,C.hw,36));const k=big(g,840,'從外殼，一路對到程式',C.cop,42);
  return t=>{show(r.k,t,0);show(f.k,t,.3);fade(w,ez(t,.5));fade(l,t>c.a+1?1:0);set(f.r,{stroke:t>c.a+3?C.bad:C.hw});Q.forEach((e,i)=>fade(e,ez(t,c.b+i*1.3)));S.forEach((s,i)=>show(s.k,t,c.c+1.6+i*.5));fade(k,ez(t,c.d))}
},
names(g,c){
  const N=[['外殼','「遙控」',C.hw],['晶片','USART3',C.hw],['NuttX','/dev/ttyS2',PXC],['PX4','RC',PXC]].map(([a,b,col],i)=>{const e=G(g),x=130+i*425;const r=card(e,x,330,385,240,col);T(e,x+192,395,32,a,{...mid,style:'fill:'+C.mut});(i?M:T)(e,x+192,485,42,b,{...mid,'font-weight':700});return{e,r}});const L=[0,1,2].map(i=>P(g,`M${517+i*425},450 L${553+i*425},450`,C.ok,10));const d=E('circle',{cy:620,r:16,fill:C.cop},g);const k=big(g,720,'同一個地方，四個名字',C.cop,42),k2=big(g,800,'任何一段接錯：沒反應',C.bad,38);
  return t=>{N.forEach((n,i)=>{show(n.e,t,c['n'+(i+1)]);if(i)fade(L[i-1],ez(t,c['n'+(i+1)]+.5))});fade(k,ez(t,c.a+.6));fade(k2,ez(t,c.e+2));const p=t>c.e?((t-c.e)*.35)%1:0;set(d,{cx:322+p*1275,opacity:t>c.e?1:0})}
},
order(g,c){
  const N=[['數傳','USART1'],['GPS','USART2'],['遙控','USART3'],['調參','UART4'],['圖傳','UART5']];const X=i=>130+i*336;const S=N.map(([a,b],i)=>{const e=G(g);const r=card(e,0,280,312,170,C.hw);T(e,156,350,38,a,{...mid,'font-weight':600});M(e,156,405,28,b,{...mid,style:'fill:'+C.mut});return{e,r}});const lab=N.map((_,i)=>M(g,0,540,38,'ttyS'+i,{...mid,'font-weight':700,style:'fill:'+PXC}));const st=T(g,960,230,32,'NuttX：開了哪些，就照順序從 0 編號',{...mid,style:'fill:'+C.mut});const w=G(g);card(w,1050,640,740,120,C.bad);M(w,1420,712,32,'TEL3 = ttyS4　→ 沒有這個埠',{...mid,style:'fill:'+C.bad});const k=big(g,840,'序列埠少開一個，後面的設定全部要重看',C.cop,36);
  return t=>{fade(st,ez(t,c.b));const off=ez(t,c.c+.4),mv=ez(t,c.d,1);S.forEach((s,i)=>{const x=X(i)-(i===4?336*mv:0);s.e.setAttribute('transform',`translate(${x} ${i===3?220*0:0})`);s.e.setAttribute('opacity',ez(t,.1+i*.1)*(i===3?1-off:1))});lab.forEach((e,i)=>{const x=X(i)+156-(i===4?336*mv:0);set(e,{x});e.textContent='ttyS'+(i===4&&mv>.5?3:i);fade(e,ez(t,c.b+.6+i*.5)*(i===3?1-off:1));if(i===4)e.setAttribute('style','fill:'+(mv>.5?C.bad:PXC))});show(w,t,c.e);fade(k,ez(t,c.e+2))}
},
canwhy(g,c){
  const R=[['SPI','自己設定'],['I2C','自己設定'],['序列埠','自己設定'],['CAN','不碰腳位']].map(([a,b],i)=>{const e=G(g),y=210+i*150;const bad=i===3;const r=card(e,260,y,1400,125,bad?C.bad:C.ok);T(e,320,y+77,40,a,{'font-weight':600});T(e,900,y+77,34,bad?'打開功能 → ？':'打開功能 → 腳設好了',{...mid});const s=T(e,1600,y+77,36,b,{'text-anchor':'end','font-weight':600,style:'fill:'+(bad?C.bad:C.ok)});return{e,r,s,bad}});const k=big(g,870,'要板子自己設',C.cop,40);const q=T(g,1580,737,36,'應該也一樣吧',{'text-anchor':'end',style:'fill:'+C.mut});
  return t=>{R.forEach((o,i)=>{if(o.bad){show(o.e,t,c.c);fade(o.s,ez(t,c.d+1));set(o.r,{stroke:t>c.d+1?C.bad:C.hair})}else show(o.e,t,c.b+i*.8)});fade(q,t<c.d+.8?ez(t,c.c+.5):0);fade(k,ez(t,c.d+2.5))}
},
other2(g,c){
  const A=G(g);T(A,130,215,36,'① 遙控',{style:'fill:'+C.cop,'font-weight':600});const L=node(A,130,250,520,150,'通用的 rc_input','',C.bad,36),R=node(A,1270,250,520,150,'專門的 crsf_rc','',C.ok,36);const row=(x,s,ok,k)=>{const e=T(A,x,450+k*52,32,(ok?'✓ ':'✗ ')+s,{...mid,style:'fill:'+(ok?C.ok:C.bad)});return e};const l1=row(390,'搖桿',true,0),l2=row(390,'訊號強度、連線品質',false,1),r1=row(1530,'搖桿',true,0),r2=row(1530,'訊號強度、連線品質',true,1);const ar=arrow(A,670,325,1250,325,C.ok);
  const Bq=G(g);T(Bq,130,605,36,'② 字幕晶片',{style:'fill:'+C.cop,'font-weight':600});const b1=node(Bq,130,640,520,150,'參數設成 0','以為就是關掉',C.mut,36),b2=node(Bq,700,640,520,150,'驅動照樣啟動','只認得 1 和 2',C.bad,36),b3=node(Bq,1270,640,520,150,'開機腳本先擋','是 0 就不啟動',C.ok,36);
  return t=>{show(A,t,c.a+1);show(L.k,t,c.b);fade(l1,ez(t,c.b+2));fade(l2,ez(t,c.b2));show(R.k,t,c.b3);fade(ar,ez(t,c.b3));fade(r1,ez(t,c.b3+.6));fade(r2,ez(t,c.b3+1));show(Bq,t,c.c);show(b1.k,t,c.c+.4);show(b2.k,t,c.c2);show(b3.k,t,c.c2+1.8)}
},
size(g,c){
  const X=200,W=1520;const bar=B(g,X,330,W,130,{stroke:C.hair,'stroke-width':4});const f1=B(g,X,330,W*.48,130,{fill:HOST,'fill-opacity':.45,stroke:'none'}),f2=E('rect',{x:X+W*.48,y:330,height:130,fill:PXC,'fill-opacity':.5},g);const t1=T(g,X+W*.24,408,40,'第 7 章：48%',{...mid,'font-weight':600}),t2=T(g,X+W*.66,408,36,'飛行控制 + CAN',{...mid,'font-weight':600});const l=P(g,`M${X+W*.844},300 L${X+W*.844},490`,C.cop,6),lt=T(g,X+W*.844,280,38,'84.4%',{...mid,style:'fill:'+C.cop,'font-weight':700});const N=['固定翼','垂直起降','車','船'].map((s,i)=>{const e=G(g);card(e,360+i*310,560,280,100,C.hair);T(e,500+i*310,622,34,s,{...mid,style:'fill:'+C.mut});const x=P(e,`M${380+i*310},640 L${620+i*310},580`,C.bad,6);return e});const k=big(g,790,'有開序列埠：第 4 章的 USB 問題，這一版沒有',C.ok,38);
  return t=>{fade(bar,ez(t,0));set(f1,{width:W*.48*ez(t,c.a+.4,1)});fade(t1,ez(t,c.a+1));const p=ez(t,c.a+2.4,1.4);set(f2,{width:Math.max(0,W*.364*p)});fade(l,ez(t,c.a+3.4));fade(lt,ez(t,c.a+3.4));fade(t2,ez(t,c.b));N.forEach((e,i)=>show(e,t,c.c+i*.6));fade(k,ez(t,c.d))}
},
mag(g,c){
  const f=node(g,130,320,420,220,'Air Pro','板上沒有羅盤',C.hw,42),gp=G(g);card(gp,1320,280,470,300,C.hw);T(gp,1555,340,36,'外接模組',{...mid,'font-weight':600});const a=node(gp,1350,380,190,150,'GPS',null,C.ok,34),b=node(gp,1570,380,190,150,'羅盤',null,C.ok,34);const w=P(g,'M555,430 L1315,430',C.ok,8);const x=T(g,935,400,34,'自動找到',{...mid,style:'fill:'+C.ok});const lock=G(g);card(lock,560,640,800,130,C.bad);const lt=T(lock,960,720,42,'',{...mid,'font-weight':700});const k=T(g,960,850,34,'',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(f.k,t,0);const gone=t>c.c;gp.setAttribute('opacity',ez(t,c.b)*(gone?.2:1));fade(w,gone?0:ez(t,c.b+2));fade(x,gone?0:ez(t,c.b+2.6));show(lock,t,c.b+3);const bad=gone;lt.textContent=bad?'沒有羅盤：不准解鎖':'可以解鎖';lt.setAttribute('style','fill:'+(bad?C.bad:C.ok));k.textContent=t>c.e?'定點模式靠它認方向，掉了還起飛很危險':t>c.d?'SYS_HAS_MAG = 0 可以關掉，但預設留著 1':'';fade(k,1)}
},
cross(g,c){
  const mk=(x,n)=>{const k=G(g);card(k,x,300,420,320,C.hw);T(k,x+210,360,38,n,{...mid,'font-weight':600});return k};const A=mk(130,'接收機'),Bb=mk(1370,'飛控');const pin=(x,y,s)=>{const e=G(g);B(e,x,y,120,64,{stroke:C.cop,'stroke-width':4});M(e,x+60,y+43,32,s,{...mid,'font-weight':700});return e};const P4=[pin(430,410,'TX'),pin(430,520,'RX'),pin(1370,410,'TX'),pin(1370,520,'RX')];const s1=P(g,'M552,442 L1368,442',C.bad,8),s2=P(g,'M552,552 L1368,552',C.bad,8),x1=P(g,'M552,442 L1368,552',C.ok,8),x2=P(g,'M552,552 L1368,442',C.ok,8);const d=[0,1].map(()=>E('circle',{r:14,fill:C.cop},g));const k=T(g,960,760,42,'',{...mid,'font-weight':600});
  return t=>{show(A,t,0);show(Bb,t,.2);P4.forEach((e,i)=>show(e,t,.4+i*.1));const good=t>c.c+.4;fade(s1,good?0:ez(t,c.b));fade(s2,good?0:ez(t,c.b+.3));fade(x1,good?ez(t,c.c+.4):0);fade(x2,good?ez(t,c.c+.8):0);const p=((t-c.b)*.5)%1;set(d[0],good?{cx:552+816*p,cy:442+110*p,opacity:1}:{cx:552+380*Math.min(1,p*1.4),cy:442,opacity:t>c.b+.5?1:0});set(d[1],good?{cx:1368-816*p,cy:442+110*p,opacity:1}:{cx:1368-380*Math.min(1,p*1.4),cy:442,opacity:t>c.b+.5?1:0});k.textContent=good?'TX 接 RX，RX 接 TX':t>c.b?'兩邊都在說，沒有人在聽':'';k.setAttribute('style','fill:'+(good?C.ok:C.bad))}
},
limit(g,c){
  const a=node(g,130,290,400,190,'ArduPilot 的定義','還沒合併',C.hw,34),b=node(g,130,540,400,190,'外殼照片','標示',C.hw,34),s=node(g,760,415,400,190,'規格表','54 支腳',C.ok,40),r=node(g,1390,415,400,190,'真正的線路','？',C.bad,40);const x=arrow(g,540,385,745,490,C.mut),y=arrow(g,540,635,745,530,C.mut),z=P(g,'M1165,510 L1385,510',C.bad,8);set(z,{'stroke-dasharray':'.07 .06'});const o=T(g,960,230,32,'編譯過 ✓　核對過 ✓　實機：還沒測',{...mid,style:'fill:'+C.mut});const k=big(g,820,'Step 13：接上真的設備',C.cop,42);
  return t=>{fade(o,ez(t,c.a));show(s.k,t,.3);show(a.k,t,c.b);fade(x,ez(t,c.b+.5));show(b.k,t,c.b+1.8);fade(y,ez(t,c.b+2.2));show(r.k,t,c.c);fade(z,ez(t,c.c+.4));fade(k,ez(t,c.c+2))}
},
next(g,c){
  const S=[...Array(54)].map((_,i)=>B(g,150+(i%18)*91,220+Math.floor(i/18)*80,74,60,{rx:8,stroke:C.ok,fill:C.ok,'fill-opacity':.25,'stroke-width':3}));const t1=T(g,960,500,38,'54 支腳，全部接上',{...mid,style:'fill:'+C.ok,'font-weight':600});const k=big(g,620,'它會飛嗎？',C.cop,54);const q=G(g);B(q,-130,-9,260,18,{rx:9,fill:C.hw,stroke:'none'});B(q,-34,-22,68,44,{stroke:C.hw});[-120,120].forEach(x=>E('ellipse',{cx:x,cy:-20,rx:56,ry:6,fill:C.fg,'fill-opacity':.4},q));const n=T(g,960,870,40,'Step 9：先在電腦裡飛一次',{...mid,'font-weight':700});
  return t=>{S.forEach((r,i)=>fade(r,ez(t,c.a+i*.03)));fade(t1,ez(t,c.a+1.4));fade(k,ez(t,c.b));fade(q,ez(t,c.c));q.setAttribute('transform',`translate(960 ${800-90*ez(t,c.c+.4,1.6)+4*Math.sin(t*3)})`);fade(n,ez(t,c.c+.6))}
}
});
