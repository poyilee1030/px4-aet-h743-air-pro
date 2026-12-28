/* 色彩 = 執行者：藍 = 你的電腦與腳本、紫 = PX4、綠 = 這個 repo 的板級設定、橘 = 實體硬體 */
const HOST=C.user,PXC=KERN;
const big=(p,y,s,col,sz=38,x=960)=>T(p,x,y,sz,s,{...mid,style:'fill:'+(col||C.cop),'font-weight':600});
const motor=(p,x,y,r=74)=>{const k=G(p);E('circle',{cx:x,cy:y,r,fill:C.p2,stroke:C.hw,'stroke-width':4},k);const b=G(k);E('rect',{x:x-r-18,y:y-8,width:2*r+36,height:16,rx:8,fill:C.hw},b);return{k,spin:a=>b.setAttribute('transform',`rotate(${a.toFixed(2)} ${x} ${y})`)}};
/* 波形：把 f(u)（0 低、1 高）畫成折線 */
const wave=(p,x,y,w,h,col,sw=6)=>{const e=P(p,'M0,0',col,sw);e.removeAttribute('pathLength');return{e,draw(f,upto=1,n=240){let d='';const m=Math.max(1,Math.floor(n*upto));for(let i=0;i<=m;i++){const u=i/n;d+=(i?'L':'M')+(x+w*u).toFixed(1)+','+(y-h*f(u)).toFixed(1)}e.setAttribute('d',d)}}};
const noise=(u,t)=>cl(.35+.25*Math.sin(u*37+t*5)+.2*Math.sin(u*91-t*7.3)+.18*Math.sin(u*173+t*11));
Object.assign(scenes,{
hook(g,c){
  const f=node(g,130,330,330,220,'飛控','開機中…',C.hw,40),e=node(g,860,330,330,220,'電調','照訊號供電',C.hw,40),m=motor(g,1600,440,100);const w=wave(g,470,470,380,70,C.bad),w2=P(g,'M1195,440 L1480,440',C.mut,8);const a=T(g,660,340,32,'沒有人管的訊號線',{...mid,style:'fill:'+C.bad}),b=T(g,1025,610,34,'「這是油門？」',{...mid,style:'fill:'+C.cop}),q=T(g,1600,610,34,'抖了一下',{...mid});const L=node(g,430,700,480,130,'怎麼輸出','哪一路、哪支腳',PXC,36),R=node(g,1010,700,480,130,'怎麼安靜','不該動的時候不動',C.ok,36);
  return t=>{show(f.k,t,0);show(e.k,t,.2);show(m.k,t,.4);fade(w2,ez(t,.4));w.draw(u=>noise(u,t));fade(w.e,ez(t,.6));const j=t>c.a+2.4&&t<c.d;m.spin(j?26*Math.sin(t*9)*Math.abs(Math.sin(t*2.1)):0);fade(q,j?1:0);fade(a,ez(t,c.b+1));fade(b,t<c.d?ez(t,c.c):0);show(L.k,t,c.d+1);show(R.k,t,c.e)}
},
warn(g,c){
  const S=[['編譯','✓',C.ok,'b'],['腳位、計時器核對','✓',C.ok,'b'],['燒進板子','不要',C.bad,'a'],['馬達真的轉','Step 11',C.cop,'c']].map(([a,b,col,k],i)=>{const e=node(g,130+i*425,340,395,220,a,b,col,36);return{e,k,i}});const k=big(g,720,'Step 11：先拆掉螺旋槳',C.bad,42);
  return t=>{S.forEach(s=>show(s.e.k,t,c[s.k]+(s.i%2)*.5));fade(k,ez(t,c.c+1.5))}
},
signals(g,c){
  const t1=T(g,130,215,38,'PWM：看脈衝多長',{'font-weight':600}),t2=T(g,130,540,38,'DShot：傳一串 0 和 1',{'font-weight':600});const a=wave(g,130,410,1000,110,C.hw),b=wave(g,130,740,1000,110,PXC);const m=motor(g,1560,350,90),m2=motor(g,1560,680,90);const p1=T(g,1560,490,30,'',{...mid}),p2=T(g,1560,820,30,'',{...mid});const bits=[1,0,1,1,0,1,0,0,1,1,0,1,0,1,1,0];const B2=bits.map((v,i)=>M(g,130+(i+.5)*62.5,800,30,String(v),{...mid,style:'fill:'+(v?C.cop:C.mut)}));const n=T(g,630,870,28,'示意',{...mid,style:'fill:'+C.mut});
  let A=0;return t=>{fade(t1,ez(t,0));const th=t<c.a+2.5?.25:.25+.45*ez(t,c.a+2.5,1.5);a.draw(u=>(u*4)%1<th?1:0);fade(a.e,ez(t,.2));fade(m.k,ez(t,.3));m.spin(t<c.a+2.5?t*160:(c.a+2.5)*160+(t-c.a-2.5)*560);p1.textContent='油門 '+Math.round((th-.25)/.45*70+20)+'%';const s=ez(t,c.b);[t2,b.e,m2.k,p2,n].forEach(e=>fade(e,s));b.draw(u=>{const i=Math.min(15,Math.floor(u*16)),f=u*16-i;return f<(bits[i]?.75:.38)?1:0},Math.max(.01,cl((t-c.b-.3)/2.4)));B2.forEach((e,i)=>fade(e,ez(t,c.b+.5+i*.15)));m2.spin(t>c.b+2.8?(t-c.b-2.8)*560:0);p2.textContent='直接收到數字'}
},
quad(g,c){
  const pos=[[1240,330],[1640,330],[1240,660],[1640,660]];E('line',{x1:1240,y1:330,x2:1640,y2:660,stroke:C.hair,'stroke-width':14},g);E('line',{x1:1640,y1:330,x2:1240,y2:660,stroke:C.hair,'stroke-width':14},g);const ms=pos.map(([x,y],i)=>{const m=motor(g,x,y,78);T(g,x,y+130,32,'M'+(i+1),{...mid,'font-weight':600});return m});
  const g1=node(g,140,280,760,170,'第一組：M1 M2 M3','',C.ok,38),g2=node(g,140,560,760,170,'第二組：M4','',C.ok,38);const p1=T(g,520,428,36,'DShot',{...mid,style:'fill:'+PXC,'font-weight':600}),p2=T(g,520,708,36,'',{...mid,'font-weight':600});const k=big(g,850,'',C.bad,38,520);
  return t=>{show(g1.k,t,c.a+.6);show(g2.k,t,c.a+1.4);fade(p1,ez(t,c.b));fade(p2,ez(t,c.b+1.5));const fix=t>c.e+.6;p2.textContent=fix?'DShot':'PWM';p2.setAttribute('style','fill:'+(fix?PXC:C.bad));set(g2.r,{stroke:t>c.b+1.5&&!fix?C.bad:C.ok});ms.forEach((m,i)=>m.spin(i<3?t*520:fix?t*520:t*(t>c.d?300:520)));k.textContent=t>c.e?'兩組設成同一種':t>c.d?'四顆馬達，反應不同':t>c.c?'兩組各自獨立，所以設得進去':'';k.setAttribute('style','fill:'+(t>c.e?C.ok:C.bad))}
},
servo(g,c){
  const tm=node(g,130,380,330,180,'TIM8','第一組',C.ok,40),t4=node(g,130,650,330,150,'TIM4','第二組',C.ok,36);const a=node(g,820,260,430,150,'M1：馬達','想要 DShot',C.hw,36),b=G(g);card(b,820,500,430,150,C.hw);T(b,1035,565,36,'舵機',{...mid,'font-weight':600});T(b,1035,612,28,'想要 PWM',{...mid,style:'fill:'+C.mut});const w1=P(g,'M465,450 L640,450 L640,335 L815,335',C.mut,6),w2=P(g,'M465,490 L640,490 L640,575 L815,575',C.mut,6),w3=P(g,'M465,725 L815,725',C.ok,8);const x=T(g,640,420,60,'✗',{...mid,style:'fill:'+C.bad,'font-weight':700});const n1=T(g,1300,585,34,'M2',{style:'fill:'+C.mut}),n2=T(g,1300,735,34,'換到 M5',{style:'fill:'+C.ok,'font-weight':600});const k=big(g,860,'一個計時器，一種協定',C.cop,38);
  return t=>{show(tm.k,t,.1);show(a.k,t,.3);fade(w1,ez(t,.5));const p=ez(t,c.c+.4,.9);b.setAttribute('opacity',ez(t,c.a+1.5));b.setAttribute('transform',`translate(0 ${150*p})`);fade(w2,ez(t,c.a+1.7)*(1-p));fade(n1,ez(t,c.a+1.7)*(1-p));fade(x,ez(t,c.b)*(1-p));fade(k,ez(t,c.b+.8));show(t4.k,t,c.c);fade(w3,p);fade(n2,p)}
},
whypd(g,c){
  const m=node(g,1380,370,400,180,'外殼上的 M4','',C.hw,38),pin=node(g,820,370,340,180,'PD12','晶片的腳',C.hw,42);const w=P(g,'M1165,460 L1375,460',C.hw,10);const T8=node(g,160,240,340,140,'TIM8','M1–M3 用的',C.hair,38),T4=node(g,160,540,340,140,'TIM4','',C.ok,38);const l=P(g,'M505,610 L660,610 L660,460 L815,460',C.ok,9),n=P(g,'M505,310 L660,310 L660,430 L815,430',C.bad,6);const x=T(g,610,390,54,'✗',{...mid,style:'fill:'+C.bad,'font-weight':700});const wt=T(g,1270,430,28,'焊死的',{...mid,style:'fill:'+C.cop});const k=big(g,810,'程式改不了線路，只能照著寫');
  return t=>{show(m.k,t,.2);show(T8.k,t,.4);fade(n,ez(t,c.a+1)*(t>c.c?.5:1));set(n,{'stroke-dasharray':'.05 .04'});show(pin.k,t,c.b);fade(w,ez(t,c.b+.5));fade(wt,ez(t,c.b+.8));show(T4.k,t,c.c);draw(l,t,c.c+.5,.7);fade(x,ez(t,c.c));fade(k,ez(t,c.d))}
},
float(g,c){
  const chip=node(g,130,300,320,240,'晶片','',C.hw,40),es=node(g,1240,300,300,240,'電調','',C.hw,40),m=motor(g,1690,420,72);const w=wave(g,460,490,770,130,C.bad,7);const hi=T(g,845,310,28,'高',{...mid,style:'fill:'+C.mut}),lo=T(g,845,540,28,'低',{...mid,style:'fill:'+C.mut});const s=T(g,845,640,38,'',{...mid,'font-weight':600});const s2=T(g,1390,600,34,'',{...mid,'font-weight':600});const k=big(g,790,'拉低 = 明確地說「不要轉」',C.ok,44);
  return t=>{show(chip.k,t,0);show(es.k,t,.2);show(m.k,t,.4);[hi,lo].forEach(e=>fade(e,ez(t,.5)));const q=ez(t,c.d+.5,.8);w.draw(u=>noise(u,t)*(1-q));set(w.e,{stroke:q>.5?C.ok:C.bad});fade(w.e,ez(t,.5));s.textContent=q>.5?'10 支腳，全部低電位':t>c.b?'像天線一樣飄':'沒有高，也沒有低';s.setAttribute('style','fill:'+(q>.5?C.ok:C.bad));s2.textContent=t<c.c?'':q>.5?'不動':'「油門？」';s2.setAttribute('style','fill:'+(q>.5?C.ok:C.cop));m.spin(t>c.c&&q<.5?35*Math.sin(t*8)*Math.sin(t*3):0);fade(k,ez(t,c.e))}
},
timeline(g,c){
  const S=[['通電：bootloader','約 5 秒','沒有人管',C.bad,130,470,'a'],['韌體開始','','拉低',C.ok,610,210,'c'],['驅動啟動，未解鎖','','「不要轉」',PXC,830,440,'d'],['重開機','等 100 毫秒','拉低',C.ok,1280,300,'e'],['真的重開','','',C.hair,1590,200,'e']].map(([a,b,d,col,x,w,k],i)=>{const e=G(g);B(e,x,420,w,150,{stroke:col,'stroke-width':4});T(e,x+w/2,390,28,a,{...mid,style:'fill:'+C.mut});if(d)T(e,x+w/2,506,34,d,{...mid,'font-weight':600,style:'fill:'+col});if(b)T(e,x+w/2,620,28,b,{...mid,style:'fill:'+C.mut});return{e,k,i}});const ax=arrow(g,120,700,1800,700,C.mut);const tm=T(g,1780,750,28,'時間（長度不照比例）',{'text-anchor':'end',style:'fill:'+C.mut});const w=wave(g,130,540,470,30,C.bad,4);const gp=big(g,820,'已知的空檔',C.bad,40,365);const hb=B(g,118,350,494,290,{fill:'none',stroke:C.bad,'stroke-width':6});
  return t=>{fade(ax,ez(t,0));fade(tm,ez(t,.2));S.forEach(s=>show(s.e,t,c[s.k]+(s.i===4?2.6:0)));fade(w.e,0);fade(hb,ez(t,c.b));fade(gp,ez(t,c.b))}
},
gap(g,c){
  const a=node(g,130,330,400,190,'飛控','還沒拉低',C.hw,38),e=G(g);card(e,1130,270,650,310,C.hw);T(e,1455,330,36,'電調',{...mid,'font-weight':600});const w=P(g,'M535,425 L1250,425',C.mut,7);const R=G(g);P(R,'M1250,425 L1330,425 M1290,425 L1290,470',C.ok,6);P(R,'M1290,470 l-16,8 l32,14 l-32,14 l32,14 l-16,8 l0,24',C.ok,6);P(R,'M1258,552 L1322,552 M1270,562 L1310,562',C.ok,5);T(R,1500,515,30,'電阻：拉低',{...mid,style:'fill:'+C.ok});const q=T(g,830,390,32,'通常是低',{...mid,style:'fill:'+C.ok}),q2=T(g,830,480,32,'你的這一組？',{...mid,style:'fill:'+C.bad,'font-weight':600});const k=G(g);card(k,460,690,1000,130,C.bad);T(k,960,770,44,'第一次通電：拆掉螺旋槳',{...mid,style:'fill:'+C.bad,'font-weight':700});const o=T(g,330,570,28,'PX4 官方的板子也有這段空檔',{...mid,style:'fill:'+C.mut});
  return t=>{show(a.k,t,.1);show(e,t,.3);fade(w,ez(t,.5));fade(o,ez(t,c.a+1.4));show(R,t,c.b);fade(q,ez(t,c.b+1));fade(q2,ez(t,c.c+1));show(k,t,c.d)}
},
crash(g,c){
  const L=[['下指令重開機','會先拉低',C.ok,'a'],['程式當機','會先拉低',C.ok,'b'],['斷電','不會',C.bad,'c'],['按重置鈕','不會',C.bad,'c'],['當機處理自己壞掉','不會',C.bad,'c']].map(([a,b,col,k],i)=>{const e=G(g),y=200+i*130;card(e,260,y,1400,110,col);T(e,320,y+68,36,a,{'font-weight':600});T(e,1600,y+68,36,b,{'text-anchor':'end',style:'fill:'+col,'font-weight':600});return{e,k,i}});
  return t=>L.forEach(o=>show(o.e,t,c[o.k]+(o.k==='b'?1.6:o.k==='c'?.3+(o.i-2)*1:.1)))
},
canclash(g,c){
  const can=node(g,130,300,380,180,'CAN','PX4 預設',PXC,42),out=node(g,130,590,380,180,'輸出 7–10','已經在用',C.ok,42),t5=node(g,1000,430,340,190,'TIM5','',C.hw,46),t6=node(g,1440,250,340,170,'TIM6','空著',C.hw,42);const a=P(g,'M515,390 L760,390 L760,500 L990,500',PXC,8),b=P(g,'M515,680 L760,680 L760,560 L990,560',C.ok,8),n=P(g,'M515,350 L960,350 L960,320 L1430,320',C.ok,8);const x=T(g,1170,700,40,'兩個人搶一個',{...mid,style:'fill:'+C.bad,'font-weight':600}),s=T(g,1170,755,30,'編譯不會說話',{...mid,style:'fill:'+C.mut}),k=T(g,1610,480,34,'Step 8 改用它',{...mid,style:'fill:'+C.ok,'font-weight':600});
  return t=>{show(can.k,t,0);show(t5.k,t,.3);show(t6.k,t,.5);draw(a,t,c.a+.5,.7);const f=ez(t,c.d+.8);fade(a,1-f);show(out.k,t,c.b);draw(b,t,c.b+.6,.7);const cf=t>c.b+1.3&&f<.5;set(t5.r,{stroke:cf?C.bad:C.hw,'stroke-width':cf?8:3});fade(x,ez(t,c.b+1.3)*(1-f));fade(s,ez(t,c.c)*(1-f));draw(n,t,c.d+.8,.9);fade(k,f)}
},
other(g,c){
  const A=node(g,140,300,760,300,'CUAV 7-Nano','官方的板子',PXC,44),Bb=node(g,1020,300,760,300,'Kakute H7','官方的板子',PXC,44);const a1=T(g,520,530,40,'讀出：14 路',{...mid,style:'fill:'+C.ok,'font-weight':600}),b1=T(g,1400,530,40,'讀出：0 路',{...mid,style:'fill:'+C.cop,'font-weight':600});const a2=T(g,520,680,34,'原始碼：14 路，第一個呼叫 ✓',{...mid}),b2=T(g,1400,680,34,'原始碼：設成輸入，不是拉低 ✓',{...mid});const k=big(g,820,'兩塊都讀對，才拿來看自己的',C.ok,40);
  return t=>{show(A.k,t,.3);show(Bb.k,t,.6);fade(a1,ez(t,c.b+1));fade(a2,ez(t,c.b+3.4));fade(b1,ez(t,c.c+1));fade(b2,ez(t,c.d));fade(k,ez(t,c.d+2.2))}
},
limit(g,c){
  const L=G(g);card(L,130,210,800,520,C.ok);T(L,530,275,38,'從韌體讀出來核對過',{...mid,style:'fill:'+C.ok,'font-weight':700});const A=['十路的順序','計時器沒有衝突','開機、重開機先拉低'].map((s,i)=>T(L,250,390+i*105,38,'✓　'+s));const R=G(g);card(R,990,210,800,520,C.bad);T(R,1390,275,38,'還不知道',{...mid,style:'fill:'+C.bad,'font-weight':700});const D=['訊號的波形','電調認不認得','雙向 DShot 收不收得到轉速'].map((s,i)=>T(R,1080,390+i*105,38,s));
  return t=>{show(L,t,c.a);A.forEach((e,i)=>fade(e,ez(t,c.a+.4+i*.9)));show(R,t,c.b);D.forEach((e,i)=>fade(e,ez(t,i<2?c.b+1+i*1.2:c.c)))}
},
next(g,c){
  const M10=[...Array(10)].map((_,i)=>{const m=motor(g,195+i*170,330,56);return m});const s=T(g,960,460,34,'安靜',{...mid,style:'fill:'+C.ok,'font-weight':600});const sd=node(g,660,540,600,180,'板上的儲存晶片','飛行紀錄',C.hw,44);const k=big(g,810,'Step 7：風險最高的一步',C.bad,44);
  return t=>{M10.forEach((m,i)=>{show(m.k,t,i*.08);m.spin(0)});fade(s,ez(t,c.a+1));show(sd.k,t,c.b);fade(k,ez(t,c.c))}
}
});
