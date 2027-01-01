# 샘플 모델(.vrm)을 도구가 쓰는 조각으로 나눈다: python3 build.py <모델 폴더> <나갈 폴더>
import sys,os,io,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from PIL import Image,ImageFilter
SRC,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
L={k:M('%s/%s.vrm'%(SRC,v)) for k,v in dict(shibu='Sendagaya_Shibu',shino='Sendagaya_Shino',dark='Darkness_Shibu',vic='Victoria_Rubin',vita='Vita',hsf='HairSample_Female',saku='Sakurada_Fumiriya',hsm='HairSample_Male').items()}
MAN={'rig':{},'part':{}}
def rig(m):
    return {h:[m.nh.get(next_h(m,n)),*[round(float(x),4) for x in m.wp(n)]] for h,n in m.hb.items() if not h.endswith('Eye')}
def next_h(m,n):
    n=m.par.get(n)
    while n is not None and n not in m.nh: n=m.par.get(n)
    return n
for k,m in L.items(): MAN['rig'][k]=rig(m)
# 평면으로 깨끗하게 자르기: d(pos)>=0 쪽만 남긴다
def clip(P,N,U,J,W,IX,d):
    D=d(P); P,N,U,J,W=[list(x) for x in(P,N,U,J,W)]; new={}; out=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:
            a,b=k; t=D[a]/(D[a]-D[b]); w={}
            for v,f in((a,1-t),(b,t)):
                for j,q in zip(J[v],W[v]): w[int(j)]=w.get(int(j),0)+q*f
            w=sorted(w.items(),key=lambda e:-e[1])[:4]; w+= [(w[0][0],0)]*(4-len(w)); z=sum(e[1] for e in w)
            new[k]=len(P); P.append(P[a]*(1-t)+P[b]*t); N.append(N[a]*(1-t)+N[b]*t); U.append(U[a]*(1-t)+U[b]*t); J.append(np.array([e[0] for e in w])); W.append(np.array([e[1]/z for e in w]))
        return new[k]
    for f in IX.reshape(-1,3):
        q=[]
        for i in range(3):
            a,b=f[i],f[(i+1)%3]
            if D[a]>=0: q.append(a)
            if (D[a]>=0)!=(D[b]>=0): q.append(mid(a,b))
        for i in range(1,len(q)-1): out+= [q[0],q[i],q[i+1]]
    u,inv=np.unique(np.array(out),return_inverse=True); return [np.array(x)[u] for x in(P,N,U,J,W)]+[inv.ravel()]
CUT={'tee':lambda p:.405-abs(p[:,0]),'short':lambda p:p[:,1]-.62}
def pack(name,key,prims,morph=None,skirt=False):
    """prims: [(슬롯, 프리미티브, 메시 뼈 목록, 세모 거르개)]"""
    m=L[key]; P,N,U,J,W,IX,G=[],[],[],[],[],[],[]; base=0; mor={}; ix0=0
    for slot,p,jn,keep in prims:
        a=p['attributes']; pos=m.acc(a['POSITION'])*m.flip; ix=m.acc(p['indices']).ravel().astype(int)
        if keep is not None: ix=ix.reshape(-1,3)[keep(m,p,pos,ix)].ravel()
        if not len(ix): continue
        u,inv=np.unique(ix,return_inverse=True); P.append(pos[u]); N.append(m.acc(a['NORMAL'])[u]*m.flip); U.append(m.acc(a['TEXCOORD_0'])[u]); J.append(np.array(jn)[m.acc(a['JOINTS_0'])[u].astype(int)]); W.append(m.acc(a['WEIGHTS_0'])[u].astype(float))
        if morph:
            names=p['extras']['targetNames'] if 'extras' in p else m.mesh('Face')[0]['extras']['targetNames']
            for nm,t in zip(names,p['targets']):
                s=morph(nm)
                if s: mor.setdefault(s,[]).append((base,m.acc(t['POSITION'])[u]*m.flip))
        if G and G[-1][0]==slot: G[-1][2]+=len(ix)
        else: G.append([slot,ix0,len(ix)])
        ix0+=len(ix); IX.append(inv.ravel()+base); base+=len(u)
    P,N,U,J,W,IX=[np.concatenate(x) for x in(P,N,U,J,W,IX)]; W=W/np.maximum(W.sum(1,keepdims=True),1e-9); J=np.where(W>0,J,J[:,:1])
    if name in CUT: P,N,U,J,W,IX=clip(P,N,U,J,W,IX,CUT[name]); assert len(G)==1; G[0][2]=len(IX)
    if name=='pants': # 바짓단을 조금 넓힌다 (부츠 목이 뚫고 나오지 않게)
        kn=m.wp(m.hb['leftFoot']); t=np.clip((.42-P[:,1])/.2,0,1); t=t*t*(3-2*t); c=np.where(P[:,0]>0,kn[0],-kn[0]); P=P.copy(); P[:,0]=c+(P[:,0]-c)*(1+.38*t); P[:,2]=kn[2]+(P[:,2]-kn[2])*(1+.38*t)
    if name=='short': # 반바지는 밑으로 갈수록 통을 넓힌다 (허벅지가 뚫고 나오지 않게)
        lg=m.wp(m.hb['leftUpperLeg']); t=np.clip((.87-P[:,1])/.14,0,1); t=t*t*(3-2*t); c=np.where(P[:,0]>0,lg[0],-lg[0]); dx=P[:,0]-c; inn=dx*np.sign(P[:,0])<0
        P=P.copy(); sg=np.sign(P[:,0]); P[:,0]=c+dx*(1+t*np.where(inn,.3,.3)); P[:,0]=np.where(abs(P[:,0]*sg)<.004,P[:,0],np.where(P[:,0]*sg<.004,sg*.004,P[:,0])); P[:,2]=lg[2]+(P[:,2]-lg[2])*(1+t*.34)
    if skirt: return packskirt(name,key,P,N,U,J,W,IX,G)
    used=[int(x) for x in np.unique(J[W>0])]; allb=set()
    for b in used:
        while b is not None and b not in m.nh and b not in allb: allb.add(b); b=m.par.get(b)
    hum=sorted({b for b in used if b in m.nh}); ex=sorted(allb,key=lambda b:depth(m,b)); order=hum+ex; idx={b:i for i,b in enumerate(order)}
    bones=[m.nh[b] for b in hum]; extra=[]
    for b in ex:
        q=m.par[b]; extra.append([m.j['nodes'][b]['name'],idx[q] if q in idx else m.nh.get(q) , *[round(float(x),4) for x in m.wp(b)]])
    lut=np.zeros(max(order)+1,int)
    for b,i in idx.items(): lut[b]=i
    J=lut[J]; assert len(order)<256 and len(P)<65536,(name,len(order),len(P))
    write(name,key,P,N,U,J,W,IX,G,bones,extra,mor if morph else None)
def write(name,key,P,N,U,J,W,IX,G,bones,extra,mor=None):
    lo,hi=P.min(0),P.max(0); sc=float((hi-lo).max())/65534; mid=(lo+hi)/2; ulo,uhi=U.min(0),U.max(0); us=np.maximum(uhi-ulo,1e-6)
    w8=np.floor(W*255+.5).astype(int); w8[np.arange(len(w8)),w8.argmax(1)]+=255-w8.sum(1)
    b=b''; off={}
    def add(k,arr):
        nonlocal b; b+=b'\0'*(-len(b)%4); off[k]=len(b); b+=arr.tobytes()
    n4=np.zeros((len(P),4),np.int8); n4[:,:3]=np.round(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)*127)
    add('p',np.round((P-mid)/sc).astype(np.int16)); add('n',n4); add('u',np.round((U-ulo)/us*65535).astype(np.uint16)); add('j',J.astype(np.uint8)); add('w',w8.astype(np.uint8)); add('i',IX.astype(np.uint16))
    e={'rig':key,'n':len(P),'i':len(IX),'sc':sc,'mid':[round(float(x),6) for x in mid],'u':[*map(float,ulo.round(6)),*map(float,us.round(6))],'bones':bones,'extra':extra,'g':G}
    if mor is not None:
        e['m']={}
        for s,l in mor.items():
            D=np.zeros_like(P)
            for o,d in l: D[o:o+len(d)]+=d
            k=np.where(np.abs(D).max(1)>2e-5)[0]
            if not len(k): continue
            ms=float(np.abs(D[k]).max())/32767; add('mi'+s,k.astype(np.uint16)); add('md'+s,np.round(D[k]/ms).astype(np.int16)); e['m'][s]=[len(k),ms,off.pop('mi'+s),off.pop('md'+s)]
    e['o']=off; open('%s/%s.bin'%(OUT,name),'wb').write(b); MAN['part'][name]=e; print(name,len(P),len(IX)//3,len(b)//1024,'KB',[g[0] for g in G],len(bones),len(extra))
# 치마: 엉덩이 관절 둘레의 뼈 여섯 개로 새로 무게를 준다 (다리를 따라 들리게)
def packskirt(name,key,P,N,U,J0,W0,IX,G):
    m=L[key]; tor=['hips','spine','chest','upperChest']; A=np.zeros((len(P),4))
    for i in range(len(P)):
        for j,w in zip(J0[i],W0[i]): A[i,tor.index(m.nh[j]) if m.nh.get(j) in tor else 0]+=w
    for r in A: r[np.argsort(r)[:2]]=0
    A/=A.sum(1,keepdims=True); o=np.argsort(-A,axis=1)[:,:2]; lg=m.wp(m.hb['leftUpperLeg']); cen=[-145,-90,-35,35,90,145]; nm=['R_SkirtBack','R_SkirtSide','R_SkirtFront','L_SkirtFront','L_SkirtSide','L_SkirtBack']
    ex=[['Skirt_'+n,0,round(float(lg[0] if n[0]=='L' else -lg[0]),4),round(float(lg[1]),4),round(float(lg[2]),4)] for n in nm]
    t=np.clip((lg[1]+.05-P[:,1])/(.07 if name=='pleat' else .11),0,1); t=t*t*(3-2*t); a=np.degrees(np.arctan2(P[:,0],P[:,2]-lg[2])); J=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); 
    for k in(0,1): J[:,k]=o[:,k]; W[:,k]=(1-t)*A[np.arange(len(P)),o[:,k]]
    for i,q in enumerate(a):
        k=max([c for c in range(6) if cen[c]<=q],default=5); k2=(k+1)%6; c0=cen[k]; c1=cen[k2]; 
        if c1<=c0: c1+=360
        qq=q if q>=c0 else q+360; f=(qq-c0)/(c1-c0); f=f*f*(3-2*f); J[i,2],J[i,3]=4+k,4+k2; W[i,2],W[i,3]=t[i]*(1-f),t[i]*f
    write(name,key,P,N,U,J,W,IX,G,tor,ex)
def depth(m,b):
    d=0
    while b is not None: b=m.par.get(b); d+=1
    return d
# 얼굴
SL={'FaceMouth':'mouth','EyeWhite':'white','FaceEyeline':'line','FaceEyelash':'lash','FaceBrow':'brow','EyeIris':'iris','EyeHighlight':'shine','Face_00_SKIN':'skin'}
ORD=['skin','white','iris','shine','mouth','line','lash','brow']
def mname(n):
    if 'Fcl_' not in n: return None
    q=n.split('Fcl_')[1]
    return q if not q.startswith('ALL') and not q.startswith('HA') else None
for k,m in L.items():
    me,jn=m.mesh('Face'); ps=[]
    for p in me['primitives']:
        s=next((v for q,v in SL.items() if q in m.mat(p)),None)
        if s: 
            if 'extras' not in p and 'extras' not in me: pass
            ps.append((s,p,jn,None))
    ps.sort(key=lambda x:ORD.index(x[0])); pack('face_'+k,k,ps,mname)
# 머리
def strandinfo(m,p):
    a=p['attributes']; hd=m.wp(m.hb['head']); ix=m.acc(p['indices']).ravel(); P=m.acc(a['POSITION'])[np.unique(ix)]*m.flip-hd; return P
def side(P):
    c=P.mean(0); lo=P[P[:,1]<P[:,1].min()+.04].mean(0)
    return 'f' if lo[2]>.035 and c[2]>.02 else 'b'
for k,m in L.items():
    me,jn=m.mesh('Hair'); F,B=[],[]; X=globals().setdefault('X',{}); bm,bj=m.mesh('Body')
    for p in bm['primitives']:
        if 'HairBack' in m.mat(p): B.append(('cap',p,bj,None))
    for p in me['primitives']:
        s='h'+m.mat(p)[-1] if m.mat(p)[-2:].isdigit() and 'HAIR_' in m.mat(p) else 'h1'
        P=strandinfo(m,p)
        if (k in('shibu','shino') and s=='h2') or (k=='vita' and s=='h3') or (k=='hsf' and P[:,1].min()>.09 and abs(P[:,0].mean())>.07): X.setdefault(k,[]).append((s,p,jn,None)); continue
        if k=='dark' : continue
        (F if side(P)=='f' else B).append((s,p,jn,None))
    for nm,l in(('hf_',F),('hb_',B)):
        if l and k!='dark': l.sort(key=lambda x:x[0]); pack(nm+k,k,l)
for k,n in(('hsf','cat'),('vita','horn'),('shibu','pin'),('shino','band')):
    if k in X: pack('hx_'+n,k,X[k])
# 몸과 옷
def body(name,key,sel,keep=None,slot=None):
    m=L[key]; me,jn=m.mesh('Body'); pack(name,key,[(slot or s2(m.mat(p)),p,jn,keep) for p in me['primitives'] if sel in m.mat(p)],skirt=name in('pleat','skirt'))
def s2(n): return n.split('_')[3].lower()
def uvc(f): 
    def g(m,p,pos,ix): uv=m.acc(p['attributes']['TEXCOORD_0'])[ix.reshape(-1,3)].mean(1); return f(uv,pos[ix.reshape(-1,3)].mean(1))
    return g
body('body_f','vic','SKIN'); body('body_m','hsm','SKIN')
body('vest_f','shibu','Tops'); body('vest_m','saku','Tops'); body('bow','shibu','Accessory'); body('tie','saku','Accessory'); body('pleat','shibu','Bottoms')
body('blouse','vic','Tops',uvc(lambda u,p:u[:,1]<.515)); body('skirt','vic','Tops',uvc(lambda u,p:u[:,1]>=.515))
body('hoodie','hsm','Tops')
nohood=lambda u,p:~(((u[:,1]<.415)&(u[:,0]>.2)&(u[:,0]<.8)&((u[:,1]<.3)|((u[:,0]>.28)&(u[:,0]<.72)&(u[:,1]<.415)&(p[:,1]>1.40))))|(((u[:,0]>.345)&(u[:,0]<.365)|(u[:,0]>.635)&(u[:,0]<.655))&(u[:,1]>.42)&(u[:,1]<.63)&(p[:,2]>.07)&(abs(p[:,0])<.07)))
body('sweat','hsm','Tops',uvc(nohood)); body('tee','hsm','Tops',uvc(nohood)); body('pants','hsm','Bottoms'); body('short','hsm','Bottoms'); body('loafer_f','shibu','Shoes'); body('loafer_m','hsm','Shoes'); body('pumps','vic','Shoes')
json.dump(MAN,open(OUT+'/parts.json','w'),separators=(',',':'))
print(sum(os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT))//1024,'KB')
