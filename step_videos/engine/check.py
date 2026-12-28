"""從成品 MP4 檢查：格數、章節數、每一段的聲音開頭與字幕差多少、音量、解碼錯誤、全黑片段。有一項不對就以 1 結束。用法 check.py <章>"""
import json,re,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
import os
from common import chapter
DIR,NARR=chapter(sys.argv[1]); os.chdir(DIR); F=NARR.OUT; D=json.load(open('build/timeline.json')); S=D['scenes']
def run(*a): return subprocess.run(a,capture_output=True,text=True)
def probe(): return json.loads(run('ffprobe','-v','error','-show_entries','stream=codec_type,nb_frames,duration,width,height','-show_chapters','-of','json',F).stdout)
def snd(): return run('ffmpeg','-hide_banner','-i',F,'-vn','-af','silencedetect=n=-45dB:d=0.35,ebur128=peak=true','-f','null','-').stderr
def vid(): return run('ffmpeg','-hide_banner','-i',F,'-an','-vf','scale=320:-1,blackdetect=d=0.5:pix_th=0.01','-f','null','-').stderr
with ThreadPoolExecutor(3) as ex: p,e,v=[f.result() for f in (ex.submit(probe),ex.submit(snd),ex.submit(vid))]
n=sum(s['frames'] for s in S); vs=[x for x in p['streams'] if x['codec_type']=='video'][0]
print('格數',vs['nb_frames'],'應為',n,'｜章節',len(p['chapters']),'｜',[(x['codec_type'],x['duration']) for x in p['streams'][:2]])
ends=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',e)]; d=[]
for s in S: a=s['start']+s['subs'][0][0]; d.append((min(ends,key=lambda x:abs(x-a))-a,s['name']))
print('聲音開頭 − 字幕：',min(d),max(d)); print(re.findall(r'I:\s+\S+ LUFS',e)[-1],re.findall(r'Peak:\s+\S+ dBFS',e)[-1]); dec=len([l for l in v.splitlines() if re.search('error|corrupt',l,re.I) and not re.match(r'\s*title\s*:',l)]); blk=len(re.findall('black_start',v)); print('解碼錯誤',dec,'｜全黑片段',blk)
# 聲音比字幕晚 0.07–0.11 秒是正常的（語音開頭的一小段靜音），超過 0.3 秒就是對不上
bad=[t for t,b in (('格數不符',int(vs['nb_frames'])!=n),('章節數不符',len(p['chapters'])!=len(S)),('聲音和字幕差太多',max(abs(x) for x,_ in d)>.3),('有解碼錯誤',dec),('有全黑片段',blk)) if b]
if bad: sys.exit('成品有問題：'+'、'.join(bad))
