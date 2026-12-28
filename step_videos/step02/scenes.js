/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const chip=(p,x,y,w,h,name)=>{const k=G(p);card(k,x,y,w,h,C.hw);T(k,x+w/2,y+h/2+12,36,name,{...mid,'font-weight':700});return k};
const motor=(p,x,y)=>{const k=G(p);E('circle',{cx:x,cy:y,r:74,fill:C.p2,stroke:C.hw,'stroke-width':4},k);const r=G(k);E('rect',{x:x-92,y:y-9,width:184,height:18,rx:9,fill:C.hw},r);return{k,spin:a=>r.setAttribute('transform',`rotate(${a} ${x} ${y})`)}};
Object.assign(scenes,{
hook(g,c){
  const L=G(g);card(L,120,190,560,330,C.ok);T(L,160,250,30,'設定檔',{style:'fill:'+C.mut});const a=M(L,160,330,40,'氣壓計 → PB10'),b=M(L,160,330,40,'氣壓計 → PB1');const e=T(L,160,430,30,'編譯通過，沒有錯誤',{style:'fill:'+C.ok});const caret=E('rect',{x:392,y:298,width:42,height:44,rx:4,fill:'none',stroke:C.bad,'stroke-width':4},L);
  const ch=chip(g,820,250,320,420,'飛控晶片');const p10=G(g);B(p10,1140,320,90,44,{stroke:C.hw});M(p10,1185,351,24,'PB10',{...mid});const p1=G(g);B(p1,1140,520,90,44,{stroke:C.hw});M(p1,1185,551,24,'PB1',{...mid});
  const s=node(g,1460,270,320,140,'氣壓計','感測器',C.hw,34);const m=motor(g,1620,570);const w1=P(g,'M1232,342 L1455,342',C.hw,6),w2=P(g,'M1232,542 L1530,560',C.hw,6);const hot=P(g,'M1232,542 L1530,560',C.bad,10);const x=T(g,1345,325,44,'✗',{...mid,style:'fill:'+C.bad});
  const q=G(g);T(q,960,830,42,'燒進板子之前，就讓電腦抓出來',{...mid,style:'fill:'+C.cop,'font-weight':600});const ml=T(g,1620,700,28,'馬達',{...mid,style:'fill:'+C.mut});
  return t=>{show(L,t,0);const sw=t>c.a+2.6;fade(a,sw?0:1);fade(b,sw?1:0);fade(caret,sw?.5+.5*Math.cos((t-c.a)*6):0);fade(e,ez(t,c.b));show(ch,t,.3);show(p10,t,.5);show(p1,t,.5);show(s.k,t,.6);show(m.k,t,.7);fade(ml,ez(t,.7));fade(w1,ez(t,.6)*(t>c.c1?.2:1));fade(w2,ez(t,.7));fade(x,ez(t,c.c1));fade(hot,ez(t,c.c2));m.spin(t>c.c2+1?(t-c.c2-1)*620+20*Math.sin(t*31):0);show(q,t,c.d)}
},
target(g,c){
  const a=node(g,130,300,400,200,'原始碼','寫的是 PB10',C.ok,38),b=node(g,760,300,400,200,'編譯',' ',PXC,38),d=node(g,1390,300,400,200,'編好的韌體','晶片真正會做的',C.hw,38);const ar=arrow(g,540,400,745,400,C.mut),ar2=arrow(g,1170,400,1375,400,C.mut);
  const n1=G(g);card(n1,640,570,300,120,C.bad);T(n1,790,622,28,'被別處蓋掉',{...mid});T(n1,790,662,24,'巨集重新定義',{...mid,style:'fill:'+C.mut});const n2=G(g);card(n2,980,570,300,120,C.bad);T(n2,1130,622,28,'檔案沒有編到',{...mid});T(n2,1130,662,24,'設定沒列進去',{...mid,style:'fill:'+C.mut});
  const eye=B(g,1372,282,436,236,{fill:'none',stroke:C.cop,'stroke-width':7});const el=T(g,1590,575,32,'檢查這裡',{...mid,style:'fill:'+C.cop,'font-weight':700});const no=T(g,330,575,32,'不是這裡',{...mid,style:'fill:'+C.bad});
  const k=G(g);T(k,960,820,36,'先拿上一章編好的 Kakute H7 練習',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(a.k,t,.1);show(b.k,t,.3);show(d.k,t,.5);fade(ar,ez(t,.4));fade(ar2,ez(t,.6));fade(no,ez(t,c.a+1.5));fade(eye,ez(t,c.a+2.6));fade(el,ez(t,c.a+2.6));show(n1,t,c.s2);show(n2,t,c.s2+1.8);show(k,t,c.s4)}
},
af(g,c){
  const pin=G(g);card(pin,140,420,260,130,C.hw);M(pin,270,500,46,'PB10',{...mid,'font-weight':700});T(pin,270,600,26,'晶片外面的一支腳',{...mid,style:'fill:'+C.mut});
  const mux=G(g);P(mux,'M700,240 L860,320 L860,650 L700,730 Z',C.hw,4,{fill:C.p2});T(mux,780,500,34,'選擇器',{...mid,'font-weight':600});
  const F=[['1','TIM2 計時器','s1'],['4','I2C2　氣壓計','s4'],['5','SPI2','x'],['7','USART3','x']];
  const rows=F.map(([n,s,k],i)=>{const y=250+i*140,e=G(g),r=card(e,1180,y,600,104,C.hair);M(e,1220,y+64,34,'AF'+n,{'font-weight':700});T(e,1340,y+64,31,s);const w=P(g,`M862,${y*0+485} C1000,485 1020,${y+52} 1175,${y+52}`,C.cop,7);return{e,r,w,k}});
  const w0=P(g,'M402,485 L698,485',C.cop,7);const n=T(g,780,790,40,'',{...mid,style:'fill:'+C.cop,'font-weight':700});
  const e=G(g);T(e,960,880,36,'選錯了，程式照跑，只是接到別的東西',{...mid,style:'fill:'+C.bad,'font-weight':600});
  return t=>{show(pin,t,0);show(mux,t,c.b);rows.forEach((r,i)=>show(r.e,t,c.a+1+i*.2));const cur=t<c.s1?null:t<c.s4?'s1':'s4';rows.forEach(r=>{const on=r.k===cur&&cur;fade(r.w,on?ez(t,c[r.k]+.2):0);set(r.r,{stroke:on?C.cop:C.hair,'stroke-width':on?5:2.5})});fade(w0,ez(t,c.b+.4));n.textContent=cur==='s1'?'選 1':cur==='s4'?'選 4':'0 – 15';fade(n,ez(t,c.b+.6));show(e,t,c.e)}
},
cs(g,c){
  const m=chip(g,140,300,340,420,'飛控晶片');const A=node(g,1340,250,440,170,'IMU1','陀螺儀',C.hw,36),Bb=node(g,1340,600,440,170,'IMU2','陀螺儀',C.hw,36);
  const bus=[0,1,2].map(i=>P(g,`M482,${470+i*26} L1100,${470+i*26} M1100,${470+i*26} L1100,${330+i*20} L1336,${330+i*20} M1100,${470+i*26} L1100,${680+i*20} L1336,${680+i*20}`,C.mut,4));const bl=T(g,790,560,26,'共用的線（示意）',{...mid,style:'fill:'+C.mut});
  const c1=P(g,'M482,350 L900,350 L900,280 L1336,280',C.ok,7),c2=P(g,'M482,660 L900,660 L900,740 L1336,740',C.ok,7);const l1=T(g,690,330,30,'',{...mid,'font-weight':600}),l2=T(g,690,705,30,'',{...mid,'font-weight':600});
  const b1=T(g,1560,460,30,'「在叫我？」',{...mid,style:'fill:'+C.cop}),b2=T(g,1560,810,30,'「在叫我？」',{...mid,style:'fill:'+C.cop});
  return t=>{show(m,t,0);show(A.k,t,.3);show(Bb.k,t,.5);bus.forEach(b=>fade(b,ez(t,c.a+.6)));fade(bl,ez(t,c.a+1));const talk=t>c.c&&t<c.d,both=t>c.e;const lo1=talk||both,lo2=both;set(c1,{stroke:lo1?C.bad:C.ok});set(c2,{stroke:lo2?C.bad:C.ok});[c1,c2,l1,l2].forEach(e=>fade(e,ez(t,c.b+1)));l1.textContent='CS1　'+(lo1?'低':'高');l2.textContent='CS2　'+(lo2?'低':'高');fade(b1,lo1?1:0);fade(b2,lo2?1:0);set(A.r,{stroke:lo1?C.cop:C.hw});set(Bb.r,{stroke:lo2?C.cop:C.hw})}
},
adc(g,c){
  const a=G(g);card(a,140,220,700,220,C.hw);T(a,490,290,34,'Air Pro 的定義（還沒合併）',{...mid});M(a,490,380,64,'34',{...mid,style:'fill:'+C.bad,'font-weight':700});const b=G(g);card(b,1080,220,700,220,C.hw);T(b,1430,290,34,'同系列 Air 的定義（已合併）',{...mid});M(b,1430,380,64,'9',{...mid,style:'fill:'+C.ok,'font-weight':700});const ne=T(g,960,370,80,'≠',{...mid,style:'fill:'+C.bad,'font-weight':700});
  const d=G(g);card(d,460,560,1000,220,HOST);T(d,960,625,34,'STM32H743 的腳位表',{...mid,'font-weight':600});M(d,960,710,46,'PB0 = ADC12_INP9',{...mid});const hl=B(d,1147,668,38,56,{fill:'none',stroke:C.cop,'stroke-width':5});
  const x=P(g,'M430,400 L550,330',C.bad,10);const k=T(g,960,865,40,'採用 9',{...mid,style:'fill:'+C.ok,'font-weight':700});const tt=T(g,960,180,32,'電池 2 的電流，用哪個類比通道？',{...mid,style:'fill:'+C.mut});
  return t=>{fade(tt,ez(t,0));show(a,t,c.p1);show(b,t,c.p2);fade(ne,ez(t,c.p2+.6));show(d,t,c.p3);fade(hl,ez(t,c.p3+2.5));draw(x,t,c.p4,.4);show(k,t,c.p4)}
},
addr(g,c){
  const y=430,N=[['TIM2','0x40000000'],['TIM3','0x40000400'],['TIM4','0x40000800'],['TIM5','0x40000C00'],['TIM6','0x40001000']];const bs=N.map(([n,a],i)=>{const e=G(g),r=B(e,160+i*325,y,300,170,{stroke:C.hw,'stroke-width':4});T(e,310+i*325,y+75,42,n,{...mid,'font-weight':700});M(e,310+i*325,y+130,28,a,{...mid,style:'fill:'+C.mut});return{e,r}});
  const st=G(g);T(st,310,270,32,'起點 r3',{...mid,style:'fill:'+C.cop,'font-weight':600});arrow(st,310,290,310,415,C.cop);
  const mv=G(g);const ln=P(mv,'M310,660 L310,730 L960,730 L960,625',C.cop,7);T(mv,635,785,34,'+ 2048（0x800）',{...mid,style:'fill:'+C.cop,'font-weight':600});
  const k=T(g,960,880,40,'真正的位址 = 起點 + 位移',{...mid,'font-weight':700});
  return t=>{bs.forEach((b,i)=>show(b.e,t,c.a+.4+i*.25));show(st,t,c.b);mv.setAttribute('opacity',ez(t,c.c));draw(ln,t,c.c+.3,1.6);const f=ez(t,c.c+2);set(bs[2].r,{stroke:f>.5?C.ok:C.hw,'stroke-width':f>.5?8:4});set(bs[0].r,{stroke:t>c.b&&t<c.c+2?C.cop:C.hw});show(k,t,c.d)}
},
merge(g,c){
  const top=node(g,760,170,400,90,'if',null,PXC,40),L=node(g,300,350,480,130,'r0 = A 腳','第一條路',HOST,36),R=node(g,1140,350,480,130,'r0 = B 腳','第二條路',HOST,36),J=node(g,720,600,480,130,'設定腳位(r0)','r0 是哪一支？',C.hw,36);
  const as=[arrow(g,860,265,560,340,C.mut),arrow(g,1060,265,1360,340,C.mut),arrow(g,560,485,850,590,C.mut),arrow(g,1360,485,1070,590,C.mut)];
  const w=G(g);card(w,130,770,760,120,C.bad);T(w,510,843,32,'照順序往下讀：「B 腳」　✗',{...mid,style:'fill:'+C.bad,'font-weight':600});const r=G(g);card(r,1030,770,760,120,C.ok);T(r,1410,843,32,'兩邊不一樣：「不知道」　✓',{...mid,style:'fill:'+C.ok,'font-weight':600});
  const dot=E('circle',{r:16,fill:C.bad},g);
  return t=>{show(top.k,t,.1);show(L.k,t,c.b);show(R.k,t,c.b+1.8);fade(as[0],ez(t,c.b));fade(as[1],ez(t,c.b+1.8));show(J.k,t,c.q);fade(as[2],ez(t,c.q));fade(as[3],ez(t,c.q));const k=cl((t-c.w)/3);const pts=[[960,215],[540,415],[1380,415],[960,597]];const s=Math.min(2,Math.floor(k*3)),f=cl(k*3-s);const ff=f*f*(3-2*f);set(dot,{cx:pts[s][0]+(pts[s+1][0]-pts[s][0])*ff,cy:pts[s][1]+(pts[s+1][1]-pts[s][1])*ff,opacity:t>c.w&&t<c.r?1:0});show(w,t,c.w+3);show(r,t,c.r)}
},
pa0(g,c){
  const x0=200,cw=250;const seg=[['其他設定','…'],['上下拉','PUPD'],['組別','PORT'],['編號','PIN']];const h=G(g);seg.forEach(([a,b],i)=>{T(h,x0+i*390+175,250,30,a,{...mid,style:'fill:'+C.mut})});
  const row=(y,lab,vals,col)=>{const k=G(g);T(k,120,y-22,28,lab,{style:'fill:'+C.fg});const rs=vals.map((v,i)=>{const r=B(k,x0+i*390,y,350,100,{stroke:col[i],'stroke-width':4}),tx=M(k,x0+i*390+175,y+64,36,v,{...mid});return{r,tx}});return{k,rs}};
  const A=row(300,'',['輸入','下拉','A','8'],[C.hair,C.ok,C.hw,C.hw]);const Bb=row(560,'',['0','下拉','0','0'],[C.bad,C.ok,C.bad,C.bad]);
  const la=T(g,960,190,32,'PX4 想設定的腳（以 Kakute H7 的 PA8 為例）',{...mid}),lb=G(g);T(lb,960,470,32,'& GPIO_PUPD_MASK　只留下上下拉',{...mid,style:'fill:'+C.bad,'font-weight':600});arrow(lb,960,485,960,545,C.bad);
  const p=G(g);T(p,960,735,42,'A 組第 0 支 = PA0',{...mid,style:'fill:'+C.bad,'font-weight':700});const m=motor(g,560,830),ml=T(g,690,842,32,'Air Pro 的第 7 路馬達輸出'),mm=T(g,1130,842,30,'變成輸入，不會轉',{style:'fill:'+C.mut});
  return t=>{fade(la,ez(t,c.b));show(h,t,c.c);show(A.k,t,c.c);A.rs.forEach((o,i)=>set(o.r,{stroke:[C.hair,C.ok,C.hw,C.hw][i],'stroke-width':4,opacity:t>c.m&&i!==1?.35:1}));A.rs.forEach((o,i)=>set(o.tx,{opacity:t>c.m&&i!==1?.35:1}));show(lb,t,c.m);show(Bb.k,t,c.m+1);Bb.rs.forEach((o,i)=>{const v=i===1?ez(t,c.m+1):ez(t,c.z+.2);set(o.r,{opacity:v});set(o.tx,{opacity:v})});show(p,t,c.p);m.k.setAttribute('opacity',ez(t,c.x)*.9);m.k.setAttribute('transform','translate(0 0) ');fade(ml,ez(t,c.x));fade(mm,ez(t,c.y))}
},
guard(g,c){
  const a=node(g,140,250,360,150,'ArduPilot','寫的規格',C.hw,36),b=node(g,140,480,360,150,'PX4','編好的韌體',PXC,36);const t1=node(g,760,350,400,180,'核對工具','對得起來？',HOST,38);const ar=arrow(g,510,325,745,410,C.mut),ar2=arrow(g,510,555,745,470,C.mut);
  const no=G(g);T(no,320,705,28,'兩個互不相干的專案',{...mid,style:'fill:'+C.cop});
  const Q=['兩個馬達對調','CS 初始電位是 0','兩個功能搶一個計時器','陌生的函式碰馬達計時器'].map((s,i)=>{const e=G(g);card(e,1290,230+i*130,500,104,C.bad);T(e,1325,292+i*130,29,s);const r=T(e,1745,294+i*130,34,'抓到',{'text-anchor':'end',style:'fill:'+C.ok,'font-weight':600});return{e,r}});
  const h1=T(g,320,200,32,'① 答案不能自己出',{...mid,style:'fill:'+C.cop,'font-weight':600}),h2=T(g,1540,195,32,'② 每種錯都要抓得到',{...mid,style:'fill:'+C.cop,'font-weight':600});const w=G(g);T(w,960,830,36,'永遠說「全部符合」的工具，比沒有工具更危險',{...mid,style:'fill:'+C.bad,'font-weight':600});
  return t=>{show(t1.k,t,.1);show(w,t,c.a+1.5);fade(h1,ez(t,c.g1));show(a.k,t,c.g1b);show(b.k,t,c.g1b+1.4);fade(ar,ez(t,c.g1b+.4));fade(ar2,ez(t,c.g1b+1.8));show(no,t,c.g1b+2.4);fade(h2,ez(t,c.g2));Q.forEach((q,i)=>{show(q.e,t,c.g2b+i*.7);fade(q.r,ez(t,c.g2b+i*.7+.8))})}
},
limit(g,c){
  const a=node(g,140,330,420,200,'韌體','編好的 .elf',PXC,40),b=node(g,750,330,420,200,'規格表','docs/pins.csv',C.ok,40),d=node(g,1360,330,420,200,'真的板子','焊好的線路',C.hw,40);
  const l=P(g,'M570,430 L740,430',C.ok,9),r=P(g,'M1180,430 L1350,430',C.bad,9,{});const lt=T(g,655,400,40,'✓',{...mid,style:'fill:'+C.ok,'font-weight':700}),rt=T(g,1265,400,46,'？',{...mid,style:'fill:'+C.bad,'font-weight':700});
  const n1=T(g,655,620,34,'工具證明這一段',{...mid,style:'fill:'+C.ok}),n2=T(g,1265,620,34,'這一段沒有人證明',{...mid,style:'fill:'+C.bad}),n3=T(g,960,780,36,'沒有電路圖可以對。Step 4 上板之後才開始有答案',{...mid,style:'fill:'+C.cop,'font-weight':600});
  return t=>{show(a.k,t,.1);show(b.k,t,.3);show(d.k,t,.5);draw(l,t,c.b,.6);fade(lt,ez(t,c.b+.6));fade(n1,ez(t,c.b+.6));draw(r,t,c.c,.6);set(r,{'stroke-dasharray':t>c.c+.7?'.09 .07':'1 1'});fade(rt,ez(t,c.c+.6));fade(n2,ez(t,c.c+.6));show(n3,t,c.d)}
},
next(g,c){
  const a=node(g,140,300,460,260,'規格表 + 工具','一秒核對完',HOST,38),b=node(g,730,300,460,260,'第一份 Air Pro 韌體','只有燈、USB、參數',C.ok,38),d=node(g,1320,300,460,260,'只准動 5 支腳','多一支就算錯',C.cop,38);const x=arrow(g,612,430,715,430,C.mut),y=arrow(g,1202,430,1305,430,C.mut);const n=T(g,960,740,42,'Step 3：第一份 Air Pro 韌體',{...mid,'font-weight':700});
  return t=>{show(a.k,t,c.a);show(b.k,t,c.b);fade(x,ez(t,c.b));show(d.k,t,c.c);fade(y,ez(t,c.c));show(n,t,c.c+1.2)}
}
});
