const D10='docs/step10.html@3d87c25';
const SPEC={
words:{t:'table',title:'先認識四個詞',y:220,rh:160,cols:[[160],[600]],rows:[
 {cue:'w1',cells:['IMU','量加速度和旋轉速度。IMU1 是 ICM-45686，IMU2 是 BMI270']},
 {cue:'w2',cells:['x、y、z','x 朝機頭、y 朝右、z 朝下（PX4 的規定）']},
 {cue:'w3',cells:['側傾、俯仰、航向','左右倒、機頭上下、機頭朝哪裡。合起來叫姿態']},
 {cue:'w4',cells:['氣壓高度','越高空氣越稀薄，量氣壓可以換算高度']}]},
boot:{t:'listing',title:'飛控自己的開機紀錄（節錄：只留和周邊有關的行）',src:D10,fs:25,lh:62,w:1190,lines:['ERROR [init] param import failed','ERROR [init] No airframe file found for SYS_AUTOSTART value',"INFO  [dataman] data manager file '/fs/microsd/dataman' size is 68528 bytes",'icm45686 #0 on SPI bus 1 rotation 10','bmi270 #0 on SPI bus 4 rotation 10','spa06 #0 on I2C bus 2 address 0x76','qmc5883l #0 on I2C bus 1 address 0xD','Starting Main GPS on /dev/ttyS1','atxxxx #0 on SPI bus 2','INFO  [uavcan] Node ID 1, bitrate 1000000'],marks:[{cue:'l1',r:[[1,2]],n:'剛清空：正常',d:'還沒存參數、沒選機架'},{cue:'l2',r:[[3,3]],n:'儲存晶片可以用'},{cue:'l3',r:[[4,6]],n:'兩顆 IMU、氣壓計'},{cue:'l4',r:[[7,7]],n:'羅盤？',d:'板子上沒有這顆'}]},
surprise:{t:'table',title:'三個「原本以為」',y:260,ty:168,rh:180,cols:[[160,'原本以為'],[960,'實際上']],rows:[
 {cue:'r1',cells:['沒有羅盤','GPS 模組裡就有一顆'],colors:[undefined,C.ok]},
 {cue:'r2',cells:['PX4 可能會格式化儲存晶片','沒有，舊檔都還在'],colors:[undefined,C.ok]},
 {cue:'r3',cells:['飛行紀錄有 4 個','4 個編號，只有 1 個有內容']}]},
replay:{t:'listing',title:'python3 scripts/bench_sensors.py --replay tests/data/step10-orientation.csv（節錄）',src:D10,fs:25,lh:58,w:1140,lines:['1/9 平放在桌上','  合格：(-0.11, -0.02, -9.80) / (0.08, -0.17, -9.58)，側傾 0、俯仰 -0 度','2/9 機頭朝下約 45 度，停住','  合格：(-5.93, 0.01, -7.70) / (-5.81, -0.15, -7.77)，側傾 -0、俯仰 -40 度','4/9 右邊朝下約 45 度，停住','  合格：(0.32, -5.65, -7.99) / (0.56, -5.84, -7.93)，側傾 39、俯仰 2 度','6/9 平放著，從上面看順時針轉 90 度以上','  合格：陀螺儀 102 / 101 度，航向 105 度'],marks:[{cue:'a',n:'提示動作，再判斷'},{cue:'b',n:'錄影在 repo 裡',d:'不需要板子'},{cue:'l1',r:[[4,'-5.93'],[4,'-5.81']],n:'x 都是負的',d:'IMU1 / IMU2'},{cue:'l2',r:[[6,'-5.65'],[6,'-5.84']],n:'y 都是負的'},{cue:'l3',r:[[8,'102 / 101 度，航向 105 度']],n:'轉的方向也對'}]},
alarm:{t:'listing',title:'第一版程式在板子上的輸出（節錄：第 5、7、8 步）',src:D10,fs:25,lh:64,w:1180,lines:['21:22:28 5/9 放回平放','  不合格：(-0.07, -0.38, -9.77) / (0.13, -0.55, -9.78)，側傾 0、俯仰 -1 度','  - IMU2 的 y 是 -0.55，應該在 -0.5 到 0.5','21:22:52 7/9 平放，不要動','  不合格：(1.14, 0.32, -9.70) / (1.29, 0.18, -9.70)，側傾 3、俯仰 4 度','  - IMU1 的 x 是 1.14，應該在 -0.5 到 0.5','  - IMU2 的 x 是 1.29，應該在 -0.5 到 0.5','21:22:53 8/9 保持水平，舉高 1 公尺，停住 10 秒','  合格：高度 +0.50 公尺'],marks:[{cue:'l1',r:[[3,3]],n:'差一點點'},{cue:'l2',r:[[6,7]],n:'差很多'},{cue:'l3',r:[[9,'+0.50 公尺']],n:'剛好 0.50'},{cue:'b',n:'這個最可疑'}]},
split:{t:'listing',kind:'code',title:'scripts/bench_sensors.py　ready()（節錄）',src:'scripts/bench_sensors.py@6a31c67',fs:23,lh:58,w:1180,lines:['def ready(step, window, ref=0.0):',"    if step == 'turn':",'        end = [s for s in window if s.t > window[-1].t - 0.8]',"        return (max(abs(turned(window, f)) for f in ('g1', 'g2')) > TURN and",'                max(abs(s.g1[2]) for s in end) < 0.1)',"    side = math.hypot(mean(window, 'a1', 0), mean(window, 'a1', 1))","    if step in ('lift', 'down'):",'        return settled(window) and abs(height(window) - ref) > MOVED',"    return side < 1.5 if step == 'flat' else side > TILT"],marks:[{cue:'a',r:[[1,'ready']],n:'只問：做完了沒'},{cue:'l1',r:[[4,5]],n:'轉夠了，而且停了'},{cue:'l2',r:[[8,'settled(window)']],n:'高度停住了'},{cue:'b',r:[[9,'side > TILT']],n:'有傾斜就算',d:'不問往哪邊'},{cue:'d',n:'對不對：judge()'}]},
soak:{t:'listing',title:'放著 10 分鐘（節錄：頭、中、尾，只留前兩欄）',src:D10,fs:30,lh:120,w:1080,lines:["+    1s err=['0', '1'] x=[-0.09704, 0.12809]","+  304s err=['0', '1'] x=[-0.08544, 0.1227]","+  601s err=['0', '1'] x=[-0.06778, 0.06344]"],marks:[{cue:'l1',r:[[1,"err=['0', '1']"]],n:'開機就有 1',d:'兩個數字：IMU1、IMU2'},{cue:'l2',r:[[3,"err=['0', '1']"]],n:'沒有增加'},{cue:'b',n:'氣壓計',d:'18,660 次\n0 次錯誤'}]},
replug:{t:'listing',title:'電腦看到的後兩次斷電重插',src:D10,fs:27,lh:72,w:1060,lines:['22:56:35.8 USB disconnect, device number 48','22:56:46.4 Product: PX4 BL AET-H743-AIR-PRO','22:56:50.9 USB disconnect, device number 49','22:56:52.2 Product: PX4 AET-H743-AIR-PRO','22:58:01.2 USB disconnect, device number 50','22:58:16.3 Product: PX4 BL AET-H743-AIR-PRO','22:58:20.9 USB disconnect, device number 51','22:58:22.2 Product: PX4 AET-H743-AIR-PRO'],marks:[{cue:'l1',r:[[2,2],[6,6]],n:'先是 bootloader',d:'名字裡有 BL'},{cue:'l2',r:[[4,4],[8,8]],n:'約 6 秒後是 PX4'},{cue:'c',n:'等 10 秒再按 Connect'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['只看一顆 IMU 就說方向對','每個動作，兩顆都要看']},
 {cue:'e2',cells:['看到不合格，就放寬標準','先看原始紀錄，說得出原因再改']},
 {cue:'e3',cells:['姿態儀往反方向倒，以為錯了','往右傾，地平線右邊高才對']},
 {cue:'e4',cells:['兩個程式同時開序列埠','跑腳本前先關 QGroundControl']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'板子放在桌上不動，\n加速度計為什麼不是 0？',a:[['a1','它量的是撐住它的力','桌面一直往上撐，所以永遠有 9.8 m/s²']]},
q2:{t:'quiz',n:2,of:3,q:'ready() 為什麼不\n順便檢查方向？',a:[['a1','方向錯的時候，它會一直等','看起來像你沒做動作'],['a2','錯的也算做完，交給 judge() 說哪裡錯','']]},
q3:{t:'quiz',n:3,of:3,q:'把 IMU2 的方向改錯，\n姿態儀看得出來嗎？',a:[['a1','不一定，要分開看兩顆','PX4 平常只用其中一顆的結果']]}
};
