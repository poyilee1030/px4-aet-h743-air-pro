/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN,GRN='#59d98c',BLU='#5aa9ff';
const big=(p,y,s,col,sz=38,x=960)=>T(p,x,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
Object.assign(scenes,{
hook(g,c){
  const a=node(g,130,300,460,260,'電腦','/dev/ttyACM0',HOST,42),b=node(g,1330,300,460,260,'Air Pro','PX4 AET-H743-AIR-PRO',C.hw,42);const w=P(g,'M592,430 L1328,430',C.mut,8);
  const l1=E('circle',{cx:1420,cy:620,r:22},g),l2=E('circle',{cx:1500,cy:620,r:22},g);const d=E('circle',{cy:430,r:18,fill:C.cop},g);const s=T(g,360,640,40,'「你好？」',{...mid,style:'fill:'+C.cop});const r=T(g,1640,634,40,'……',{...mid,style:'fill:'+C.mut});const ok=big(g,250,'核對：全部通過',C.ok,38);const k=big(g,800,'一行寫了，卻沒有生效的設定',C.bad,42);
  return t=>{show(a.k,t,0);fade(ok,ez(t,c.a));show(b.k,t,c.b);fade(w,ez(t,c.b+.4));const on=t>c.b+.6;set(l1,{fill:on?GRN:C.p2,opacity:on?1:.3});set(l2,{fill:BLU,opacity:on?(Math.floor(t*10)%2?1:.2):.15});const q=[c.c+.3,c.d+.2,c.d+2.2].find((x,i,A)=>t>x&&t<(A[i+1]||x+1.8)&&t<x+1.6);set(d,{cx:q===undefined?0:592+736*cl((t-q)/1.4),opacity:q===undefined?0:1});fade(s,ez(t,c.c));fade(r,ez(t,c.c+1.8));fade(k,ez(t,c.e))}
},
point(g,c){
  const N=[...Array(60)].map((_,i)=>{const x=250+(i%12)*120,y=210+Math.floor(i/12)*100;return B(g,x,y,96,76,{rx:8,stroke:C.hair,'stroke-width':3})});const bad=43;const X=T(g,250+(bad%12)*120+48,210+Math.floor(bad/12)*100+54,46,'✗',{...mid,style:'fill:'+C.bad,'font-weight':700});const a=T(g,960,800,36,'',{...mid,'font-weight':600});const chk=i=>i%7!==1&&i!==bad;
  return t=>{N.forEach((r,i)=>{const on=chk(i)&&t>c.a+.4+i*.03;set(r,{stroke:on?C.ok:i===bad&&t>c.b?C.bad:C.hair,fill:on?C.ok:C.p2,'fill-opacity':on?.25:1,opacity:ez(t,0)})});fade(X,ez(t,c.c));a.textContent=t<c.b?'綠色：查過，都對':t<c.c?'沒查的，工具不會提醒你':'上了板子才看得到';a.setAttribute('style','fill:'+(t<c.b?C.ok:t<c.c?C.mut:C.bad))}
},
backup(g,c){
  const chip=node(g,130,330,420,220,'板子','原廠韌體',C.hw,42),b1=node(g,960,230,380,160,'第一份','2 MB',HOST,36),b2=node(g,960,500,380,160,'第二份','2 MB',HOST,36);const x=arrow(g,562,410,945,315,HOST),y=arrow(g,562,480,945,575,HOST);const eq=T(g,1150,460,48,'＝',{...mid,style:'fill:'+C.ok,'font-weight':700});const n=G(g);T(n,1580,420,34,'讀得穩 ✓',{...mid,style:'fill:'+C.ok,'font-weight':600});const n2=T(g,1580,500,34,'內容對？',{...mid,style:'fill:'+C.bad,'font-weight':600});const k=big(g,810,'清空之後，備份就是唯一的退路');
  return t=>{show(chip.k,t,0);fade(k,ez(t,c.a+1.5));show(b1.k,t,c.b);fade(x,ez(t,c.b));show(b2.k,t,c.b+.8);fade(y,ez(t,c.b+.8));fade(eq,ez(t,c.b+1.5));show(n,t,c.c);fade(n2,ez(t,c.c+1.6))}
},
xref(g,c){
  const code=G(g);T(code,300,215,32,'程式裡記的位址',{...mid,style:'fill:'+C.mut});const txt=G(g);T(txt,1450,215,32,'文字所在的地方',{...mid,style:'fill:'+C.mut});const W=['"ArduPlane"','"Airspeed"','"Barometer"','"Battery"','"Compass"'];const L=W.map((s,i)=>{B(code,140,250+i*92,320,70,{stroke:HOST});M(code,300,295+i*92,28,'位址 '+(i+1),{...mid})});const S=G(txt);W.forEach((s,i)=>{B(S,1200,250+i*92,500,70,{stroke:C.hw});M(S,1450,295+i*92,28,s,{...mid})});const A=W.map((_,i)=>P(g,`M462,${285+i*92} L1192,${285+i*92}`,C.ok,6));const pc=T(g,830,790,64,'',{...mid,'font-weight':700});const lab=T(g,830,850,32,'',{...mid,style:'fill:'+C.mut});const sm=T(g,1700,850,26,'示意，文字是舉例',{'text-anchor':'end',style:'fill:'+C.mut});
  return t=>{show(code,t,0);show(txt,t,.4);fade(sm,ez(t,.5));const sh=ez(t,c.c,1)*46;S.setAttribute('transform',`translate(0 ${sh})`);A.forEach((a,i)=>{draw(a,t,(i===0?c.a+2:c.b+i*.3),.6);set(a,{stroke:t>c.c+.6?C.bad:C.ok})});const off=t>c.c+.6;pc.textContent=t<c.b+1.5?'':off?'6%':'約 93%';pc.setAttribute('style','fill:'+(off?C.bad:C.ok));lab.textContent=t<c.b+1.5?'':off?'故意偏移 1 KB':'指得到文字的開頭'}
},
usbport(g,c){
  const pc=G(g);card(pc,560,220,520,520,HOST);T(pc,820,490,40,'主機',{...mid,'font-weight':700});const f=G(g);B(f,520,420,70,60,{stroke:C.bad});T(f,360,340,32,'前面板',{...mid});const b=G(g);B(b,1050,420,70,60,{stroke:C.ok});T(b,1290,340,32,'背面',{...mid});const bd=G(g);card(bd,0,0,240,140,C.hw);T(bd,120,84,34,'Air Pro',{...mid,'font-weight':600});const x=T(g,360,590,36,'完全連不上 ✗',{...mid,style:'fill:'+C.bad,'font-weight':600}),y=T(g,1290,590,36,'正常 ✓',{...mid,style:'fill:'+C.ok,'font-weight':600});
  return t=>{show(pc,t,0);show(f,t,.2);show(b,t,.4);const p=ez(t,c.c,1);const X=240+(1170-240)*p,Y=380+Math.sin(p*Math.PI)*330;bd.setAttribute('transform',`translate(${X} ${Y})`);fade(bd,ez(t,.6));fade(x,ez(t,c.b));fade(y,ez(t,c.c+1.2))}
},
half(g,c){
  const a=node(g,130,300,340,360,'電腦',null,HOST,42),d=G(g);card(d,1150,250,640,460,C.hw);T(d,1470,300,32,'Air Pro',{...mid,'font-weight':600});const nm=node(g,1190,340,260,120,'名稱、設定',null,C.hw,30),box=node(g,1190,530,260,120,'資料',null,C.hw,30),pr=node(g,1530,530,220,120,'程式','打開序列埠',PXC,32);const w1=P(g,'M472,400 L1186,400',C.ok,9),w2=P(g,'M472,590 L1186,590',C.bad,9);const t1=T(g,820,375,32,'控制通道：報名字',{...mid,style:'fill:'+C.ok}),t2=T(g,820,565,32,'資料通道：真正的內容',{...mid,style:'fill:'+C.bad});const q=T(g,1490,604,40,'？',{...mid,style:'fill:'+C.bad,'font-weight':700});const n=big(g,820,'認得到 ≠ 會說話',C.cop,42);
  return t=>{show(a.k,t,0);show(d,t,.3);show(nm.k,t,c.b);draw(w1,t,c.b,.7);fade(t1,ez(t,c.b));show(box.k,t,c.c);draw(w2,t,c.c,.7);fade(t2,ez(t,c.c));show(pr.k,t,c.d);fade(q,ez(t,c.d+.6));fade(n,ez(t,c.d+2))}
},
line(g,c){
  const S=[['Linux',HOST],['USB 線',C.hw],['USB 驅動',PXC],['設定速率',PXC],['MAVLink',PXC]].map(([s,col],i)=>{const n=node(g,120+i*345,330,290,150,s,null,col,36);if(i<4)arrow(g,415+i*345,405,455+i*345,405,C.mut);const q=T(g,265+i*345,560,46,'？',{...mid,style:'fill:'+C.bad,'font-weight':700});return{n,q}});const d=E('circle',{cy:295,r:16,fill:C.cop},g);const x=T(g,0,315,50,'✗',{...mid,style:'fill:'+C.bad,'font-weight':700});const k=big(g,700,'從電腦看：沒反應',C.bad,42),k2=big(g,790,'一站一站問',C.cop,42);const at=[2,0,3,1,4];
  return t=>{S.forEach((s,i)=>{show(s.n.k,t,.1+i*.25);fade(s.q,ez(t,c.b+.5+i*.3))});const u=t-c.b;const j=Math.floor(Math.max(0,u)/1.3)%5,f=(Math.max(0,u)/1.3)%1;const X0=120,X1=265+at[j]*345;const on=t>c.b&&t<c.c+1;set(d,{cx:X0+(X1-X0)*Math.min(1,f/.6),opacity:on&&f<.6?1:0});set(x,{x:X1,opacity:on&&f>=.6?1:0});fade(k,ez(t,c.b+.6));fade(k2,ez(t,c.c))}
},
exclude(g,c){
  const S=[['Linux',HOST],['USB 線',C.hw],['USB 驅動',PXC],['設定速率',PXC],['MAVLink',PXC]].map(([s,col],i)=>{const n=node(g,120+i*345,300,290,150,s,null,col,36);if(i<4)arrow(g,415+i*345,375,455+i*345,375,C.mut);const o=T(g,265+i*345,510,40,'✓',{...mid,style:'fill:'+C.ok,'font-weight':700});return{n,o,col}});const bl=node(g,120,620,980,130,'bootloader 會回答','用的就是這三站',C.boot,38);const br=P(g,'M120,560 L120,590 L1100,590 L1100,560',C.boot,6);const k=T(g,1500,700,38,'剩下這裡',{...mid,style:'fill:'+C.bad,'font-weight':600});const hb=B(g,1140,280,670,190,{fill:'none',stroke:C.bad,'stroke-width':6});
  return t=>{S.forEach((s,i)=>{show(s.n.k,t,.1+i*.1);if(i<3)fade(s.o,ez(t,c.b+.8+i*.7));else fade(s.o,0)});show(bl.k,t,c.a+.3);draw(br,t,c.b,.7);fade(k,ez(t,c.c));fade(hb,ez(t,c.c))}
},
count(g,c){
  const a=node(g,120,330,300,200,'電腦',null,HOST,40);const dv=G(g);card(dv,620,240,660,380,PXC);T(dv,950,295,32,'USB 驅動的收件格（示意）',{...mid});const sl=[...Array(5)].map((_,i)=>B(dv,655+i*120,360,100,150,{stroke:C.hair,'stroke-width':4}));const app=node(g,1480,330,310,200,'MAVLink','沒有人來拿',C.bad,38);const pk=[...Array(6)].map((_,i)=>{const e=G(g);B(e,-40,-55,80,110,{fill:C.cop,'fill-opacity':.6,stroke:C.cop});T(e,0,14,36,String(i+1),{...mid,'font-weight':700});return e});const n=T(g,950,720,54,'',{...mid,'font-weight':700});const f=T(g,520,650,36,'進不去 ✗',{...mid,style:'fill:'+C.bad,'font-weight':600});const x=arrow(g,1470,430,1295,430,C.bad);const k=big(g,820,'斷在驅動後面：打開序列埠那一步',C.bad,38);
  return t=>{show(a.k,t,0);show(dv,t,.3);const step=Math.max(.5,(c.c-c.b-.4)/5);pk.forEach((e,i)=>{const s=i<5?c.b+i*step:c.c+.3;const p=ez(t,s,.5);const X=i<5?430+(705+i*120-430)*p:430+90*p;e.setAttribute('transform',`translate(${X} 435)`);e.setAttribute('opacity',t<s?0:1)});const k5=Math.max(0,Math.min(5,Math.floor((t-c.b-.4)/step)+1));n.textContent=t<c.b+.4?'':'收了 '+k5+' 包';fade(f,ez(t,c.c+.8));sl.forEach(r=>set(r,{stroke:t>c.d?C.bad:C.hair}));show(app.k,t,c.d+.6);fade(x,ez(t,c.d+.6)*.4);fade(k,ez(t,c.e))}
},
cause(g,c){
  const L=G(g);card(L,120,200,640,380,C.ok);T(L,440,250,30,'我們寫的 defconfig',{...mid,style:'fill:'+C.mut});const t1=M(L,160,330,28,'CONFIG_SERIAL_TERMIOS=y',{'font-weight':700});const R=G(g);card(R,1160,200,640,380,PXC);T(R,1480,250,30,'NuttX 最後採用的',{...mid,style:'fill:'+C.mut});const out=M(R,1200,330,28,'CONFIG_SERIAL_TERMIOS=y');const none=T(R,1480,440,34,'（沒有這一行）',{...mid,style:'fill:'+C.bad});
  const gate=node(g,820,300,280,190,'至少一個','UART',C.cop,36);const cnt=T(g,960,560,34,'UART：0 個',{...mid,style:'fill:'+C.bad,'font-weight':600});const d=G(g);B(d,-240,-30,480,60,{fill:C.ok,'fill-opacity':.3,stroke:C.ok});M(d,0,9,26,'SERIAL_TERMIOS=y',{...mid});const msg=G(g);card(msg,520,660,880,120,C.ok);T(msg,960,733,36,'編譯成功，沒有警告',{...mid,style:'fill:'+C.ok,'font-weight':600});
  return t=>{show(L,t,0);show(R,t,.3);show(gate.k,t,c.b);fade(cnt,ez(t,c.c));const p=ez(t,c.d,.9),q=ez(t,c.d+1,.8);d.setAttribute('transform',`translate(${440+130*p} ${400+q*330})`);d.setAttribute('opacity',t<c.d?0:1-q);set(gate.r,{stroke:t>c.d+.8?C.bad:C.cop});set(out,{opacity:0});fade(none,ez(t,c.d+1.8));show(msg,t,c.e)}
},
chain(g,c){
  const N=[['SERIAL_TERMIOS','不見了',C.bad,'a'],['序列埠','不能設定速率',PXC,'a'],['MAVLink','試三次，退出',PXC,'b'],['文字主控台','退出',PXC,'b']];const pos=[[120,340],[560,340],[1000,230],[1000,470]];const n=N.map(([a,b,col],i)=>node(g,pos[i][0],pos[i][1],360,170,a,b,col,34));const pc=node(g,1440,340,360,170,'電腦','看得到，沒人回',HOST,36);const ar=[arrow(g,488,425,550,425,C.mut),arrow(g,928,400,990,330,C.mut),arrow(g,928,450,990,540,C.mut),arrow(g,1368,330,1430,400,C.mut),arrow(g,1368,540,1430,460,C.mut)];const st=[c.a,c.a+1.6,c.b,c.b+2.2];const k=big(g,780,'裝置在，裡面沒有人',C.bad,42);
  return t=>{n.forEach((o,i)=>{show(o.k,t,st[i]);const r=t>st[i]+.8&&i>1?C.bad:N[i][2];set(o.r,{stroke:r})});show(pc.k,t,c.c);[c.a+1.6,c.b,c.b+2.2,c.c,c.c].forEach((s,i)=>fade(ar[i],ez(t,s)));fade(k,ez(t,c.c+1))}
},
which(g,c){
  const D=[3,4,5,6,7,8,9].map((n,i)=>{const e=G(g);const bad=[3,5,6,7].includes(n);const r=card(e,130+i*238,330,215,220,C.hair);T(e,237+i*238,420,46,'Step '+n,{...mid,'font-weight':700});const s=T(e,237+i*238,495,30,n===4?'修好的最小版':bad?'0 個 UART':'5 個 UART',{...mid,style:'fill:'+C.mut});return{e,r,bad,n}});const k1=big(g,690,'3、5、6、7：不要燒',C.bad,42),k2=big(g,770,'8 之後：不受影響',C.ok,38);
  return t=>{D.forEach((d,i)=>{show(d.e,t,.1+i*.1);const on=d.n===3?t>c.a:d.bad?t>c.b+(d.n-5)*.4:d.n===4?t>c.a:t>c.c;set(d.r,{stroke:on?(d.bad?C.bad:C.ok):C.hair,'stroke-width':on?7:3})});fade(k1,ez(t,c.b+1.5));fade(k2,ez(t,c.c+.5))}
},
restore(g,c){
  const cols=48,W=34;const cells=[];const bad=new Set([37,150,151,152,153,310,311,312,700,1200]);const cv=G(g);const NN=1436;for(let i=0;i<NN;i++){if(!bad.has(i))continue}
  const rows=Math.ceil(NN/100);const base=B(g,160,240,1600,rows*24+12,{stroke:C.hair});const fill=E('rect',{x:166,y:246,width:1588,height:rows*24,fill:C.ok,'fill-opacity':.35},g);const grid=G(g);for(let i=1;i<100;i++)E('line',{x1:166+i*15.88,x2:166+i*15.88,y1:246,y2:246+rows*24,stroke:C.p2,'stroke-width':3},grid);for(let j=1;j<rows;j++)E('line',{x1:166,x2:1754,y1:246+j*24,y2:246+j*24,stroke:C.p2,'stroke-width':3},grid);const tail=E('rect',{x:166+36*15.88,y:246+(rows-1)*24,width:64*15.88,height:24,fill:C.p2},g);
  const X=[...bad].map(i=>E('rect',{x:166+(i%100)*15.88-2,y:246+Math.floor(i/100)*24-2,width:20,height:28,fill:C.bad},g));const cl1=E('rect',{x:166,y:246,width:1588,height:rows*24,fill:C.p2},g);
  const h=T(g,960,205,34,'還原後的 1436 個參數，一格一個（紅格位置是示意）',{...mid});const a=big(g,690,'',C.bad,40),b=big(g,750,'9 個：陀螺儀校正、溫度、氣壓　1 個：累計時間',C.mut,32),d=big(g,820,'其他 1426 個完全相同，飛行紀錄也在',C.ok,38);
  return t=>{[base,fill,grid,tail].forEach(e=>fade(e,1));fade(h,ez(t,c.a+.5));const p=cl((t-c.b-.5)/2.5);set(cl1,{x:166+1588*p,width:Math.max(0,1588*(1-p))});X.forEach((e,i)=>fade(e,ez(t,c.c+i*.08)));a.textContent='10 個不同';fade(a,ez(t,c.c+.5));fade(b,ez(t,c.d));fade(d,ez(t,c.e))}
},
limit(g,c){
  const L=G(g);card(L,130,210,800,560,C.ok);T(L,530,275,38,'實機通過',{...mid,style:'fill:'+C.ok,'font-weight':700});const A=['開機、燈','USB 連線','參數斷電還在','退回 ArduPlane'].map((s,i)=>T(L,250,370+i*95,36,'✓　'+s));const R=G(g);card(R,990,210,800,560,C.bad);T(R,1390,275,38,'還沒測',{...mid,style:'fill:'+C.bad,'font-weight':700});const D=['其他板子（只有一塊）','斷電第 3 到 5 次','QGroundControl','感測器、馬達、儲存晶片'].map((s,i)=>T(R,1080,370+i*95,36,s));
  return t=>{show(L,t,c.a);A.forEach((e,i)=>fade(e,ez(t,c.a+1.5+i*.9)));show(R,t,c.b);D.forEach((e,i)=>fade(e,ez(t,i<3?c.b+.3+i*1.3:c.c)))}
},
next(g,c){
  const S=[['3','最小韌體',C.ok],['4','上板',C.ok],['5','感測器',C.cop],['6','馬達',C.hair],['7','儲存',C.hair],['8','序列埠',C.hair],['9','打包',C.hair],['10','再上板',C.hw]].map(([n,s,col],i)=>{const e=G(g);const r=card(e,120+i*212,340,192,170,col);T(e,216+i*212,410,44,n,{...mid,'font-weight':700});T(e,216+i*212,468,29,s,{...mid});return{e,r}});const a=T(g,322,310,30,'真板子跑過 ✓',{...mid,style:'fill:'+C.ok});const br=P(g,'M546,540 L546,570 L1580,570 L1580,540',HOST,6),bt=T(g,1063,620,32,'在電腦裡把功能補齊',{...mid,style:'fill:'+HOST});const k=big(g,760,'Step 5：讓飛控知道哪邊是上面',C.fg,44);
  return t=>{S.forEach((s,i)=>show(s.e,t,.1+i*.1));fade(a,ez(t,c.a));draw(br,t,c.b,.8);fade(bt,ez(t,c.b+.4));set(S[2].r,{'stroke-width':t>c.c?8:3});fade(k,ez(t,c.c))}
}
});
