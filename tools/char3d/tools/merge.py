# jobs2.py가 만든 oj_*/ 폴더의 직업 의상 조각을 parts/에 합친다 (작업 폴더에서 실행)
import json,glob,shutil,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../parts/'); d=json.load(open(D+'parts.json')); n=0
for k in list(d['part']):
    if k.startswith('j_'): del d['part'][k]
for f in glob.glob('oj_*/parts.json'):
    q=json.load(open(f))
    for k,v in q['part'].items(): d['part'][k]=v
    for r in q['rig']: assert d['rig'][r]==q['rig'][r],r
    for a in glob.glob(os.path.dirname(f)+'/j_*.*'): shutil.copy(a,D); n+=os.path.getsize(a)
json.dump(d,open(D+'parts.json','w'),separators=(',',':')); print(len(d['part']),n//1024,'KB')
