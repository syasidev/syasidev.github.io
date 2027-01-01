# 샘플 모델(.vrm)을 도구가 쓰는 조각으로 나눈다: python3 build.py <모델 폴더> <나갈 폴더>
import sys,os,io,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from PIL import Image,ImageFilter
SRC,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
L={k:M('%s/%s.vrm'%(SRC,v)) for k,v in dict(shibu='Sendagaya_Shibu',shino='Sendagaya_Shino',dark='Darkness_Shibu',vic='Victoria_Rubin',vita='Vita',hsf='HairSample_Female',saku='Sakurada_Fumiriya',hsm='HairSample_Male',vivi='Vivi').items()}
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
CUT={'tee':lambda p:.405-abs(p[:,0]),'short':lambda p:p[:,1]-.62,'hoodie_s':lambda p:.405-abs(p[:,0]),'crop':lambda p:p[:,1]-.405,'blouse_s':lambda p:.25-abs(p[:,0]),'blouse_n':lambda p:.118-abs(p[:,0])+.12*(p[:,1]-1.38)}
# 조각 옮기기: 머리뼈 기준으로 pos → f(pos), 딸린 뼈도 새로 만들어 같이 옮긴다
class XF:
    def __init__(s,R,t,k,m,tag,key,to=None): s.R,s.t,s.k,s.tag,s.to=np.array(R,float),np.array(t,float),k,tag,to; s.h=m.wp(m.hb['head']) if to is None else to[0]; s.o=m.wp(m.hb['head']); s.mir=np.linalg.det(s.R)<0; s.c={}
    def f(s,p): return (p-s.h)@s.R.T*s.k+s.t+s.o
    def g(s,n): return n@s.R.T
    def jn(s,m,jn):
        def c(b):
            if b in m.nh or b is None: return m.hb['head']
            if b not in s.c:
                up=c(m.par.get(b)); i=len(m.j['nodes']); w=s.f(m.wp(b)); nm=m.j['nodes'][b]['name'].split('-'); nm[min(1,len(nm)-1)]+=s.tag; m.j['nodes'].append({'name':'-'.join(nm)}); m.par[i]=up; m.ov[i]=w; s.c[b]=i
            return s.c[b]
        return [c(b) for b in jn]
# 몸을 부풀려 만든 붙는 옷: 법선으로 밀고 고르게 편 다음, 몸 안으로 들어간 점은 다시 뺀다
def inflate(d,it=6,mn=.005):
    def f(m,P,N,U,J,W,IX):
        _,v=np.unique(np.round(P,4),axis=0,return_inverse=True); v=v.ravel(); n=v.max()+1; c=np.bincount(v,minlength=n)
        av=lambda A:np.stack([np.bincount(v,A[:,k],n)/c for k in range(3)],1)
        P0,N0=av(P),av(N); N0/=np.maximum(np.linalg.norm(N0,axis=1,keepdims=True),1e-9); T=v[IX.reshape(-1,3)]; E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); Q=P0+N0*d; M=N0.copy(); dg=np.maximum(np.bincount(E[:,0],minlength=n),1)
        lap=lambda A:np.stack([np.bincount(E[:,0],A[E[:,1],k],n)/dg for k in range(3)],1)
        for _ in range(it):
            Q=Q*.5+lap(Q)*.5; M=M*.5+lap(M)*.5; e=((Q-P0)*N0).sum(1); Q+=N0*np.maximum(mn-e,0)[:,None]
        M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9); return Q[v],M[v],U,J,W,IX
    return f
# 치마를 길게: 허리 아래를 늘리고 밑은 덜 퍼지게
def longer(y0,k,fl,ex=1.2):
    def f(m,P,N,U,J,W,IX):
        P=P.copy(); d=np.maximum(y0-P[:,1],0); D=d.max(); hz=m.wp(m.hb['hips'])[2]
        if ex<1: # 밑단을 반듯하게: 방향마다 가장 낮은 곳을 맞춘다
            a=np.arctan2(P[:,0],P[:,2]-hz); e=np.array([d[np.abs((a-q+np.pi)%(2*np.pi)-np.pi)<.3].max() for q in a]); t=np.clip(d/e,0,1); d=d*(1+(D/e-1)*t**2)
        z0=m.wp(m.hb['hips'])[2]; q=1-fl*(d/D)**ex; P[:,1]-=d*(k-1); P[:,0]*=q; P[:,2]=z0+(P[:,2]-z0)*q; return P,N,U,J,W,IX
    return f
POST={}
def pack(name,key,prims,morph=None,skirt=False):
    """prims: [(슬롯, 프리미티브, 메시 뼈 목록, 세모 거르개)]"""
    m=L[key]; P,N,U,J,W,IX,G=[],[],[],[],[],[],[]; base=0; mor={}; ix0=0
    for slot,p,jn,keep,*xf in prims:
        a=p['attributes']; pos=m.acc(a['POSITION'])*m.flip; nor=m.acc(a['NORMAL'])*m.flip; xf=xf[0] if xf else None
        if xf: pos,nor=xf.f(pos),xf.g(nor); jn=xf.jn(m,jn)
        ix=m.acc(p['indices']).ravel().astype(int)
        if keep is not None: ix=ix.reshape(-1,3)[keep(m,p,pos,ix)].ravel()
        if not len(ix): continue
        if xf and xf.mir: ix=ix.reshape(-1,3)[:,::-1].ravel()
        u,inv=np.unique(ix,return_inverse=True); P.append(pos[u]); N.append(nor[u]); U.append(m.acc(a['TEXCOORD_0'])[u]); J.append(np.array(jn)[m.acc(a['JOINTS_0'])[u].astype(int)]); W.append(m.acc(a['WEIGHTS_0'])[u].astype(float))
        if morph:
            names=p['extras']['targetNames'] if 'extras' in p else m.mesh('Face')[0]['extras']['targetNames']
            for nm,t in zip(names,p['targets']):
                s=morph(nm)
                if s: mor.setdefault(s,[]).append((base,m.acc(t['POSITION'])[u]*m.flip))
        if G and G[-1][0]==slot: G[-1][2]+=len(ix)
        else: G.append([slot,ix0,len(ix)])
        ix0+=len(ix); IX.append(inv.ravel()+base); base+=len(u)
    P,N,U,J,W,IX=[np.concatenate(x) for x in(P,N,U,J,W,IX)]; W=W/np.maximum(W.sum(1,keepdims=True),1e-9); J=np.where(W>0,J,J[:,:1])
    if name in POST: P,N,U,J,W,IX=POST[name](m,P,N,U,J,W,IX); G[0][2]=len(IX) if len(G)==1 else G[0][2]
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
    if k=='vivi': continue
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
    if k=='vivi': continue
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

# ---- 2027-01-01 더한 것 ----
V=L['vivi']; me,jn=V.mesh('Hair'); bm,bj=V.mesh('Body')
def chain(m,p): a=p['attributes']; u=np.unique(m.acc(p['indices'])); q=m.acc(a['JOINTS_0'])[u]; w=m.acc(a['WEIGHTS_0'])[u]; j=m.mesh('Hair')[1]; return {int(j[k]) for k in np.unique(q[w>.01])}-set(m.nh)
def hs(m): r,j=m.mesh('Hair'); return [(m.mat(p)[-2:],p,j,chain(m,p)) for p in r['primitives']]
BUN={34,35,37,38,40,41,43,44}; SIDE={25,26,28,29,46,47,49,50}; BK={52,54,56,58,60}; h=hs(V)
bang=[('h2',p,j,None) for t,p,j,c in h if t=='02' and not c&BUN]; side_=[('h1',p,j,None) for t,p,j,c in h if t=='01' and c&SIDE]
pack('hf_vivi','vivi',side_+bang); pack('hf_bang','vivi',bang)
pack('hb_vivi','vivi',[('cap',p,bj,None) for p in bm['primitives'] if 'HairBack' in V.mat(p)]+[('h1',p,j,None) for t,p,j,c in h if t=='01' and c&BK])
pack('hx_bun','vivi',[('h2',p,j,None) for t,p,j,c in h if c&BUN]+[('h3',p,j,None) for t,p,j,c in h if t=='03'])
HF=L['hsf']; h=hs(HF); scalp=[('h1',p,j,None) for t,p,j,c in h if t=='01' and not c]; TL=[(p,j) for t,p,j,c in h if c&{23,24}]; TR=[(p,j) for t,p,j,c in h if c&{34,35}]
back=[[0,0,1],[0,1,0],[-1,0,0]]; I3=np.eye(3)
def tail(m,ps,R,t,k,tag,slot='h1'): x=XF(R,t,k,m,tag,'hsf'); return [(slot,p,j,None,x) for p,j in ps]
pack('hb_pony','hsf',scalp+tail(HF,TL,back,(.03,-.005,-.02),1.12,'p'))
pack('hb_low','hsf',scalp+tail(HF,TL,back,(.03,-.15,-.0),1.05,'q'))
pack('hb_twin','hsf',scalp+tail(HF,TL,I3,(-.025,-.14,-.015),1.0,'l')+tail(HF,TR,I3,(.025,-.14,-.015),1.0,'r'))
pack('hf_open','hsf',[('h1',p,j,None) for t,p,j,c in h if c&{30,32}])
SN=L['shino']; B=[]; r0,j0=SN.mesh('Hair'); bm,bj=SN.mesh('Body')
for p in r0['primitives']:
    if not(SN.mat(p).endswith('02')) and side(strandinfo(SN,p))=='b': B.append(('h1',p,j0,None))
# 반묶음: 긴 머리 + 작은 묶음 (다른 모델의 가닥은 이 모델에 프리미티브째 옮겨 심는다)
def graft(m,src,ps,R,t,k,tag,slot,key):
    hd=src.wp(src.hb['head']); out=[]
    for p,j in ps:
        a=p['attributes']; c={}
        def put(arr): m.ex.append(arr); return -len(m.ex)
        mp=[]
        for b in j:
            if b in src.nh: mp.append(m.hb['head']); continue
            def mk(b):
                if b is None or b in src.nh: return m.hb['head']
                kk=(tag,b)
                if kk not in m.gr: up=mk(src.par.get(b)); i=len(m.j['nodes']); nm=src.j['nodes'][b]['name'].split('-'); nm[min(1,len(nm)-1)]+=tag; m.j['nodes'].append({'name':'-'.join(nm)}); m.par[i]=up; m.ov[i]=(src.wp(b)-hd)@np.array(R,float).T*k+np.array(t)+m.wp(m.hb['head']); m.gr[kk]=i
                return m.gr[kk]
            mp.append(mk(b))
        P=((src.acc(a['POSITION'])*src.flip-hd)@np.array(R,float).T*k+np.array(t)+m.wp(m.hb['head']))*m.flip; N=(src.acc(a['NORMAL'])*src.flip)@np.array(R,float).T*m.flip
        out.append((slot,{'attributes':{'POSITION':put(P),'NORMAL':put(N),'TEXCOORD_0':put(src.acc(a['TEXCOORD_0'])),'JOINTS_0':put(src.acc(a['JOINTS_0'])),'WEIGHTS_0':put(src.acc(a['WEIGHTS_0']))},'indices':put(src.acc(p['indices'])[::-1] if np.linalg.det(R)<0 else src.acc(p['indices'])),'material':0},mp,None))
    return out
pack('hb_half','shino',[('cap',p,bj,None) for p in bm['primitives'] if 'HairBack' in SN.mat(p)]+B+graft(SN,HF,TL,back,(.022,.04,-.045),.8,'h','h2','shino'))
VC=L['vic']; h=hs(VC); rest=[('h1' if t=='01' else 'h3',p,j,None) for t,p,j,c in h if t!='02' and side(strandinfo(VC,p))=='b' and not(c&{33,34,35})]; st=[(p,j) for t,p,j,c in h if c&{33,34,35}]; bm,bj=VC.mesh('Body')
mi=np.diag([-1.,1,1]); pack('hb_vtwin','vic',sorted([('cap',p,bj,None) for p in bm['primitives'] if 'HairBack' in VC.mat(p)]+rest+[('h1',p,j,None) for p,j in st]+tail(VC,st,mi,(0,0,0),1,'m'),key=lambda x:x[0]))
SB=L['shibu']; r1,j1=SB.mesh('Body'); q=[p for p in r1['primitives'] if 'Accessory' in SB.mat(p)]; ps=np.concatenate([SB.acc(p['attributes']['POSITION'])[np.unique(SB.acc(p['indices']))]*SB.flip for p in q]); ce=(ps.min(0)+ps.max(0))/2
pack('hx_bow','shibu',[('h2',p,j1,None,XF(np.diag([-1.,1,-1]),(0,.185,-.125),1.9,SB,'b','shibu',(ce,))) for p in q])
# 옷
def hem(y0,y1,k): # 바짓단 넓히기: y0 위는 그대로, y1부터 k배
    def f(m,P,N,U,J,W,IX):
        a,b=m.wp(m.hb['leftLowerLeg']),m.wp(m.hb['leftFoot']); t=np.clip((y0-P[:,1])/(y0-y1),0,1); t=t*t*(3-2*t); f=np.clip((a[1]-P[:,1])/(a[1]-b[1]),0,1); P=P.copy(); sg=np.sign(P[:,0]); cx=sg*(a[0]+(b[0]-a[0])*f); cz=a[2]+(b[2]-a[2])*f; P[:,0]=cx+(P[:,0]-cx)*(1+k*t); P[:,0]=np.where(P[:,0]*sg<.003,sg*.003,P[:,0]); P[:,2]=cz+(P[:,2]-cz)*(1+k*t); return P,N,U,J,W,IX
    return f
POST['crop']=hem(.72,.42,.2)
body('hoodie_s','hsm','Tops'); body('crop','hsm','Bottoms'); body('blouse_s','vic','Tops',uvc(lambda u,p:u[:,1]<.515)); body('blouse_n','vic','Tops',uvc(lambda u,p:u[:,1]<.515))
POST['pleatl']=longer(.86,2.1,.12); POST['skirtl']=longer(1.0,1.62,.46,.55)
def body2(name,key,sel,keep=None): m=L[key]; me,jn=m.mesh('Body'); pack(name,key,[(s2(m.mat(p)),p,jn,keep) for p in me['primitives'] if sel in m.mat(p)],skirt=True)
body2('pleatl','shibu','Bottoms'); body2('skirtl','vic','Tops',uvc(lambda u,p:u[:,1]>=.515))
for sx,k in(('f','vic'),('m','hsm')):
    m=L[k]; hy=m.wp(m.hb['hips'])[1]; ny=m.wp(m.hb['neck'])[1]; hdy=m.wp(m.hb['head'])[1]; wr=m.wp(m.hb['leftHand'])[0]; sh=m.wp(m.hb['leftUpperArm'])[0]; ll=m.wp(m.hb['leftUpperLeg'])[1]; an=m.wp(m.hb['leftFoot'])[1]
    U0=uvc(lambda u,p:(p[:,1]>hy-.06)&(u[:,1]<.495)); 
    for nm,cf in(('poly',lambda p:np.minimum(np.minimum(wr-.012-abs(p[:,0]),p[:,1]-hy+.03),hdy-.032-p[:,1])),('tank',lambda p:np.minimum(np.minimum(sh-.004-abs(p[:,0])+.9*np.maximum(ny-.085-p[:,1],0),p[:,1]-hy+.03),ny-.045+np.clip(abs(p[:,0])-.045,0,.05)*1.6-p[:,1]-np.where(p[:,2]>m.wp(m.hb['neck'])[2],.02,0)))):
        POST[nm+'_'+sx]=inflate(.009,8,.006); CUT[nm+'_'+sx]=cf; body(nm+'_'+sx,k,'SKIN',U0,'tops')
    POST['slim_'+sx]=inflate(.008,5,.006); CUT['slim_'+sx]=lambda p:np.minimum(hy+.045-p[:,1],p[:,1]-an-.02); body('slim_'+sx,k,'SKIN',uvc(lambda u,p:(p[:,1]<hy+.09)&(p[:,1]>an-.03)&(abs(p[:,0])<.3)),'bottoms')
# 끈 부츠: 종아리를 부풀린 목 + 신발. 그림은 c_boots 한 장 (왼쪽 위·오른쪽 위 = 목, 왼쪽 아래 = 신발)
m=VC; r2,j2=m.mesh('Body'); an=m.wp(m.hb['leftFoot'])[1]
def bootpost(m,P,N,U,J,W,IX):
    sh_=U[:,0]>=10; U=U.copy(); u,v=U[:,0]-np.where(sh_,10,0),U[:,1]
    q=inflate(.008,3,.006)(m,P[~sh_],N[~sh_],U[~sh_],J[~sh_],W[~sh_],IX[:0]) if 0 else None
    P=P+N*np.where(sh_,0,.0085)[:,None]; U=np.stack([np.where(sh_,u*.5,np.where(u<.5,u/.24*.5,.5+(u-.76)/.24*.5)),np.where(sh_,.5+v*.5,(v-.79)/.21*.5)],1); return P,N,U,J,W,IX
POST['boots']=bootpost; pr=[]
for p in r2['primitives']:
    if 'SKIN' in m.mat(p): pr.append(('shoes',p,j2,uvc(lambda u,p:(u[:,1]>.79)&((u[:,0]<.24)|(u[:,0]>.76))&(p[:,1]<.55)&(p[:,1]>.02)&(abs(p[:,0])<.25))))
    if 'Shoes' in m.mat(p):
        a=dict(p['attributes']); m.ex.append(m.acc(a['TEXCOORD_0'])+np.array([10,0])); a['TEXCOORD_0']=-len(m.ex); pr.append(('shoes',{**p,'attributes':a},j2,None))
pack('boots','vic',pr)
json.dump(MAN,open(OUT+'/parts.json','w'),separators=(',',':'))
print(sum(os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT))//1024,'KB')
