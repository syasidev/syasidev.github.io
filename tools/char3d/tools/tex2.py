# 그림 조각: python3 tex2.py <뽑은 그림 폴더> <모델 폴더> <나갈 폴더>
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from PIL import Image,ImageFilter,ImageDraw
T,MD,O=sys.argv[1:4]; os.makedirs(O,exist_ok=True)
D=dict(shibu='Sendagaya_Shibu',shino='Sendagaya_Shino',dark='Darkness_Shibu',vic='Victoria_Rubin',vita='Vita',hsf='HairSample_Female',saku='Sakurada_Fumiriya',hsm='HairSample_Male',vivi='Vivi')
def op(k,pat):
    d=T+'/'+D[k]; f=[x for x in sorted(os.listdir(d)) if pat in x and not x.endswith('_out.png') and '_spe' not in x][0]; return np.asarray(Image.open(d+'/'+f).convert('RGBA')).astype(float)/255
def sv(a,n,size,q=86):
    a=np.clip(a,0,1); a=np.dstack([a]*3) if a.ndim==2 else a; im=Image.fromarray((a*255+.5).astype(np.uint8))
    if size: im=im.resize(size,Image.LANCZOS)
    if im.mode=='RGBA' and np.asarray(im)[...,3].min()==255: im=im.convert('RGB')
    im.save(f'{O}/{n}.webp',quality=q,method=6,exact=True); print(n,im.size,im.mode,os.path.getsize(f'{O}/{n}.webp')//1024,'KB')
lum=lambda a:a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def norm(l,mask,hi=.95,p=88,lo=None,pl=4):
    v=l[mask]; b=np.percentile(v,p); 
    if lo is None: return np.clip(l/b*hi,0,1)
    a=np.percentile(v,pl); return np.clip(lo+(l-a)/(b-a)*(hi-lo),0,1)
def ga(g,al): return np.dstack([g,g,g,al])
# 옷: 회색 음영 (A = 투명), 구역 그림 _z (R = 둘째 색, G = 셋째 색)
v=op('shibu','Tops'); l=lum(v); S=v[...,:3].max(2)-v[...,:3].min(2); H=np.mgrid[0:2048,0:2048][0]/2048.
XX=np.mgrid[0:2048,0:2048][1]/2048.; blue=(v[...,2]-v[...,0]>.2)&(l>.2)&(l<.75)&(XX>.31)&(XX<.69); dark=(l<.36)&(H>.36)&~blue
def sm(m,r=3): return np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
zb,zk=sm(blue),sm(dark); zs=np.clip(1-zb-zk,0,1)
g=norm(l,dark&(l>.05),.95,90,.45,5)*zk+norm(l,blue,.95,80,.5,5)*zb+norm(l,zs>.9,.98,70)*zs
sv(ga(g,v[...,3]),'c_vest',(1024,1024)); sv(np.dstack([zs,zb,0*zs]),'c_vest_z',(512,512),90)
v=op('hsf','Tops'); l=lum(v); sv(norm(l,l>.6,.97,80),'c_onep',(1024,1024))
for k in('vic','dark'): sv(op(k,'Onepiece'),'c_onep_'+k,(1024,1024))
v=op('hsm','Tops'); l=lum(v); sv(ga(norm(l,l>.6,.97,80),v[...,3]),'c_hoodie',(1024,1024))
v=op('hsm','Bottoms'); l=lum(v); sv(ga(norm(l,l>.06,.97,88,.58,6),v[...,3]),'c_pants',(1024,1024))
v=op('shibu','Bottoms'); l=lum(v); sv(ga(norm(l,(l>.06)&(v[...,3]>.9),.97,72,.62,6),v[...,3]),'c_pleat',(1024,512))
v=op('hsm','Shoes'); l=lum(v); sv(ga(norm(l,l>.1,.95,95,.3,3),v[...,3]),'c_loafer',(512,512))
v=op('hsf','Shoes'); l=lum(v); sv(ga(norm(l,l>.6,.97,80),v[...,3]),'c_pumps',(512,512)); sv(op('vic','Shoes'),'c_pumps_vic',(512,512)); sv(op('dark','Shoes'),'c_pumps_dark',(512,512))
for k,n in(('shibu','bow'),('saku','tie')):
    v=op(k,'Accessory'); l=lum(v); sv(ga(norm(l,l>.2,.97,85,.45,4),v[...,3]),'c_'+n,(256,256))
# 머리카락
def hair(k,pat,n,al=False):
    v=op(k,pat); l=lum(v); q=norm(l,v[...,3]>.9,.96,75) if al else norm(l,l>0,.97,75); q=.42+.58*q if n in('h_shibu1','h_hsm1','h_hsf1') else q; sv(ga(q,v[...,3]) if al else q,n,(512,512) if al else (256,512))
hair('shibu','HairBack','h_cap',True)
for k,ps in dict(shibu=['_01','_02'],shino=['_02'],dark=['_02'],vic=['_01','_02'],vita=['_01','_03'],hsf=['_01','_02'],hsm=['F00_000_Hair_00.png']).items():
    for p in ps: hair(k,p if 'png' in p else 'Hair_00'+p,'h_%s%s'%(k,p[-1] if p[0]=='_' else '1'))
sv(lum(np.asarray(Image.open(T+'/Sendagaya_Shibu/F00_000_Hair_00_spe.png').convert('RGBA')).astype(float)/255),'h_spe',(256,512))
# 얼굴
def rel(v,mask):
    m=np.array([np.percentile(v[...,c][mask],60) for c in range(3)]); print('  skin base',m.round(3)); return m
for k,n in(('shibu','f'),('vic','v'),('saku','m')):
    v=op(k,'_Face_00'); w=v[300:420,300:720]; m=rel(w,np.ones(w.shape[:2],bool)); sv(v[...,:3]/m*.9,'skin_face_'+n,(1024,1024))
for k in('shibu','vic','vita','dark','saku'): 
    v=op(k,'EyeIris'); l=lum(v); a=v[...,3]; l=norm(l,a>.9,1,98)
    if k=='vita': l[:,:512]=l[:,512:]; a=a.copy(); a[:,:512]=a[:,512:]; a[330:]=0
    sv(ga(l,a),'e_iris_'+k,(512,256),92)
sv(op('vic','EyeWhite'),'e_white',(512,256)); sv(op('vic','EyeHighlight'),'e_shine_vic',(512,256)); sv(op('shibu','EyeHighlight'),'e_shine_shibu',(512,256)); sv(op('vic','Mouth'),'e_mouth',(512,512))
for k in('shibu','vic','vita','saku','hsm'):
    for p,n in(('Eyeline','line'),('Eyelash','lash'),('FaceBrow','brow')):
        try: v=op(k,p)
        except IndexError: print('no',k,p); continue
        if v[...,3].max()<.05: print('empty',k,p); continue
        g=lum(v); sv(ga(np.clip(norm(g,v[...,3]>.5,.95,90),0,1),v[...,3]),f'e_{n}_{k}',(1024,256) if n!='brow' else (512,128),90)
# 몸 살갗: 몸통은 처음부터 속옷 대신 민무늬 나시·반바지로 칠한다
m=M(MD+'/HairSample_Female.vrm'); me,jn=m.mesh('Body'); N=1024; Y=np.zeros((N,N)); K=np.full((N,N),-3.); hipy=m.wp(m.hb['hips'])[1]; ny=m.wp(m.hb['neck'])[1]
def ras(tri,val,arr):
    lo=np.floor(tri.min(0)).astype(int).clip(0,N-1); hi=np.ceil(tri.max(0)).astype(int).clip(0,N-1); y,x=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; (ax,ay),(bx,by),(cx,cy)=tri; d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(d)<1e-9: return
    a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d; b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d; c=1-a-b; q=(a>-.02)&(b>-.02)&(c>-.02); s=arr[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; s[q]=(a*val[0]+b*val[1]+c*val[2])[q]
nm=[m.nh.get(j,'') for j in jn]; sec=[m.j['nodes'][j]['name'] for j in jn]
for p in me['primitives']:
    if 'SKIN' not in m.mat(p): continue
    a=p['attributes']; pos=m.acc(a['POSITION'])*m.flip; uv=m.acc(a['TEXCOORD_0'])*N; J=m.acc(a['JOINTS_0']).astype(int); W=m.acc(a['WEIGHTS_0']).astype(float)
    tor=np.array([1. if (nm[i] in('hips','spine','chest','upperChest','leftShoulder','rightShoulder') or 'Bust' in sec[i]) else 0. for i in range(len(nm))]); leg=np.array([1. if 'UpperLeg' in nm[i] else 0. for i in range(len(nm))])
    t=(tor[J]*W).sum(1); g=(leg[J]*W).sum(1); y=pos[:,1]; lx=np.abs(pos[:,0])
    # 나시: 가슴 위(쇄골 아래)까지, 반바지: 허벅지 위쪽까지
    top=ny-.085; cov=np.where(t>.5,np.clip((top-y)/.01,-3,3),0)+np.where(t<=.5,np.where(g>.5,np.clip((y-(hipy-.17))/.01,-3,3),-3),0)
    for f in m.acc(p['indices']).ravel().astype(int).reshape(-1,3): ras(uv[f],cov[f],K)
    print(len(pos),(cov>0).sum())
k=np.clip(K+.5,0,1); k=np.asarray(Image.fromarray((k*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1))).astype(float)/255
v=np.asarray(Image.fromarray((op('hsf','Body')[...,:3]*255).astype(np.uint8)).resize((N,N),Image.LANCZOS)).astype(float)/255
b=rel(v[620:720,40:190],np.ones((100,150),bool)); r=v/b*.9; plain=np.full((N,N,3),.9); r=r*(1-k[...,None])+plain*k[...,None]
sv(r,'skin_body',None); s0=op('shibu','Body'); ft=(lum(s0)<.35)&(s0[...,3]>.5); yy,xx=np.mgrid[0:2048,0:2048]/2048.; ft&=(xx>.235)&(xx<.765); ft=np.asarray(Image.fromarray((ft*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).resize((N,N),Image.LANCZOS)).astype(float)/255
sv(np.dstack([k,ft,0*k]),'skin_body_z',(512,512),92)

# 머리뼈 자리 (머리카락 사이로 살이 비치지 않게 머리색을 칠할 곳)
for n,k in(('f','shibu'),('m','saku')):
    m=M(MD+'/'+D[k]+'.vrm'); me,jn=m.mesh('Face'); N=1024; K=np.full((N,N),-3.); h=m.wp(m.hb['head'])
    for p in me['primitives']:
        if 'SKIN' not in m.mat(p): continue
        a=p['attributes']; q=m.acc(a['POSITION'])*m.flip-h; uv=m.acc(a['TEXCOORD_0'])*N; x,y,z=abs(q[:,0]),q[:,1],q[:,2]
        line=.155-.02*(x/.06)**2-np.clip((.045-z)/.05,0,1)*.075; c=np.clip((y-line)/.012,-3,3); c=np.where((z<-.02),np.clip((y-.035)/.012,-3,3),c); ear=(x>.073)&(y<.1)&(z>-.045); c=np.where(ear,-3,c)
        for f in m.acc(p['indices']).ravel().astype(int).reshape(-1,3): ras(uv[f],c[f],K)
    sv(np.asarray(Image.fromarray((np.clip(K+.5,0,1)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)/255,'skin_scalp_'+n,(512,512),88)

# 더한 옷·머리 (2027-01-01)
def extra():
    sv(op('vivi','Onepiece'),'c_onep_vivi',(1024,1024))
    for p in('_01','_02','_03'): hair('vivi','Hair_00'+p,'h_vivi'+p[-1])
    v=op('shibu','Accessory'); l=lum(v); sv(ga(norm(l,l>.2,.97,85,.45,4),v[...,3]),'h_bow',(256,256))
    b=op('vivi','Body')[int(.79*2048):]; s=op('vivi','Shoes'); R=lambda a,w,h:np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((w,h),Image.LANCZOS)).astype(float)/255
    A=np.zeros((1024,1024,4)); n=int(.24*2048)
    for x,c in((0,b[:,:n]),(512,b[:,-n:])): A[:512,x:x+512]=R(c,512,512)
    sk=(lum(A)>.62)&(A[...,0]-A[...,2]<.32); sk=np.asarray(Image.fromarray((sk*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)))>128
    A[...,3]=np.where(sk,0,A[...,3]); cut=np.argmax((A[:512,:,3]>.5),axis=0)
    A[512:,:512]=R(s,512,512); A[512:,512:]=0
    l=lum(A); z=(A[...,0]>.72)&(A[...,0]-A[...,2]>.2)&(A[...,3]>.5); z=np.asarray(Image.fromarray((z*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(float)/255
    g=norm(l,(z<.1)&(A[...,3]>.5),.9,90,.4,4)*(1-z)+norm(l,z>.9,.97,70,.6,5)*z; sv(ga(g,A[...,3]),'c_boots',(1024,1024)); sv(np.dstack([z,0*z,0*z]),'c_boots_z',(512,512),90)
    # 골지 (목폴라·민소매·레깅스): 세로 골 + 느린 얼룩
    N=1024; y,x=np.mgrid[0:N,0:N]/N; r=np.random.default_rng(3).random((10,10)); f=np.asarray(Image.fromarray((r*255).astype(np.uint8)).resize((N,N),Image.BICUBIC)).astype(float)/255; sv(.9+.035*np.sin(x*2*np.pi*170)+.05*(f-.5),'c_knit',(1024,1024),80)
extra()
