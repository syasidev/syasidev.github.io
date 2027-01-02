# 특수 의상 셋째 묶음 (2027-01-02): 교복·붕대·수영복·피겨스케이팅·산타의 본
from jobs3 import *
import acc,jobs
jobs.A_=(.03,.5,.655,.25) # 소매 그림을 가장자리에서 떼어 반대쪽 색이 비치지 않게
from acc import Acc,PD,ring,CZ,TH,N_
Hd=lambda x,y=0,z=0:np.sin(x*127.1+y*311.7+z*74.7)*43758.5453%1
def fur(g,amp=.0035): # 방금 더한 조각을 북슬북슬하게
    q=g.soup[-1]; r=np.round(q[2]*80); q[2]=q[2]+q[3]*((Hd(r[:,0],r[:,1],r[:,2])-.35)*amp*2)[:,None]
def furcell(g,i):
    a=g.cells[i][0]; u,v=g.celluv(a); n=sum(np.sin(u*f*6.28+p)*np.sin(v*h*6.28+p*2) for f,h,p in((3,17,0),(5,29,1.3),(7,41,2.1))); g.L[a]=.96-.075*np.clip(n-.25,0,1)
def school(x):
    g=G('school',x); b=g.b; k=M(x); yb=b.hy+.13; cut=vcut(b,.07*k,.0,yb,.1)
    g.top(.022,.0155,hull=.95,box=.4 if x=='f' else .55,cuff=b.wr[0]-.032,cut=[cut],it=6); g.low(b.hy+.022,b.hy-.095,.027,flare=.024,gap=.1*k,gap2=.3,nr=6)
    g.patch(mir(g.poly([(.04*k,b.ny-.02),(.096*k,b.ny-.065),(.1*k,b.ny-.1),(.012,yb+.005),(-.01,yb+.02)])),.006); g.collar(h=.03,fall=.052,out=.019,gap=.62,pt=.02,r=(.06*k,.058)); cl=g.cells[-1][0]
    g.patch(mir(g.poly([(.06*k,b.hy+.055),(.118*k,b.hy+.05),(.118*k,b.hy+.032),(.06*k,b.hy+.037)])),.005)
    for y in(yb-.01,yb-.07): e=g.front(.018,y,.006); g.box((.018,y,e[2]+.002),(.017,.017,.008),z=2)
    g.bake(); g.folds(.85,16); Xa=abs(g.X)
    L=[((.096*k,b.ny-.065),(.1*k,b.ny-.1)),((.1*k,b.ny-.1),(.012,yb+.005))]
    for a,c in L: g.seg('T',a,c,.0052,1); A,C=np.array(a),np.array(c); d=C-A; t=np.clip(((Xa-A[0])*d[0]+(g.Y-A[1])*d[1])/(d@d),0,1); g.paint('T',(np.hypot(Xa-A[0]-t*d[0],g.Y-A[1]-t*d[1])<.0058)&g.F,z=0,L=.95)
    u,v=g.celluv(cl); g.Z[cl]=np.where((v>.9)[...,None],np.eye(3)[0],0)
    g.seg('T',(.06*k,b.hy+.037),(.118*k,b.hy+.032)); q=abs(Xa-(b.wr[0]-.06)); g.paint('A',q<.0045,z=0,L=.95); g.line('A',q-.0045,.001)
    X,Y=(g.X-.078*k),(g.Y-(b.ny-.172)); S=lambda s:(abs(X)<.0165*s)&(Y<.019*s)&(Y>-.021*s+abs(X)**1.6*(9.5/s**.6)) # 가슴의 학교 문장
    g.paint('T',S(1.18)&g.F,z=2,L=.95); g.paint('T',S(.95)&g.F,z=0,L=.95); a=np.arctan2(Y,X); rr=np.hypot(X,Y); g.paint('T',(rr<.0115*(.5+.5*np.cos((a-pi/2)*5)**1)+.0015)&(rr<.0115)&g.F,z=2,L=.97)
    for i in range(3): g.paint('A',(np.hypot(Xa-(b.wr[0]-.04),(g.Zp-b.sh[2]+.02-.0*i))<.005)&(g.Y<b.sh[1]),z=2,L=.95)
    g.seg('T',(.075*k,b.ny-.15),(.07*k,b.hy+.06),.001,.75); g.line('O',g.Y-(b.hy-.085),.0011,.7); g.save()
    # 주름치마: 골이 진 체크
    g=G('pleats',x); b=g.b; n=193; th=np.linspace(-pi,pi,n); N=24; y0,y1=b.hy+.03,b.hy-.285; P=[];U=[]; prev=None; nr=13
    for i in range(nr+1):
        t=i/nr; y=y0+(y1-y0)*t; r=b.rad(np.full(n,max(y,b.hy-.14)),th); r=r if prev is None else np.maximum(r,prev); prev=r; s=(th/(2*pi)*N)%1; sw=np.where(s<.75,s/.75,(1-s)/.25); rr=r+.0065+.088*t**1.7+(.001+.013*t)*sw; P.append(np.stack([np.sin(th)*rr,np.full(n,y),b.cz+np.cos(th)*rr],1)); U.append(np.stack([np.linspace(0,1,n),np.full(n,t)],1))
    for p in P: p[-1]=p[0]
    g.grid('tight','O',P,U,O_,b.tor); g.bake(); m=g.reg=='O'; g.L[m]=.95; v,u=np.mgrid[0:g.S,0:g.S]/g.S; t=(v-.75)*4; s=(u*N)%1
    bar=lambda q,c,w:abs((q-c+.5)%1-.5)<w
    for c,w in((.32,.05),(.5,.014)): g.paint('O',bar(s,c,w),z=0,L=.95)
    for c,w in((.2,.05),(.38,.012)): g.paint('O',bar(t*3.4,c,w),z=0,L=.95)
    for c,w in((.32,.05),): g.paint('O',bar(s,c,w)&bar(t*3.4,.2,.05),L=1)
    g.L[m]*=(1-.3*np.clip((s-.74)/.05,0,1)*np.clip(t*3,0,1)-.1*np.clip(.1-s,0,.1)*10)[m]; g.paint('O',t<.14,z=-1,L=.9); g.line('O',(t-.14)*.3,.0015); g.save()
def wrap(a,ph,w,seed,tilt=.35): # 감은 띠: a 길이 방향(m), ph 둘레 각 → 밝기, 틈
    k=a/w+tilt*np.sin(ph+seed)+.22*np.sin(ph*2+a*23+seed*2); i=np.floor(k); f=k-i; h=Hd(i,seed); L=.97-.07*h-.1*(1-np.clip(f/.5,0,1))**2; L=np.where(f<.075,.58,L); L=L*(1-.05*(np.sin(k*40)>.55)*(f>.15)); gap=(f<.16+.10*np.sin(ph*1+i*2.4))&(h>.62)&(f>.0); return L,gap
def shell(g,f,off,uvf,grp='leg'): # 살갗에서 f인 면만 띄운 껍질
    b=g.b; F=b.IX.reshape(-1,3); F=F[f(b.P[F],b.U[F])]; ids,inv=np.unique(F,return_inverse=True); T=inv.reshape(-1,3); _,v=np.unique(np.round(b.P[ids],4),axis=0,return_inverse=True); v=v.ravel(); n=v.max()+1; N=np.zeros((n,3)); np.add.at(N,v,b.N[ids]); N=unit(N)[v]; P=b.P[ids]; g.add(grp,'T',P+N*(off(P) if callable(off) else off),N,uvf(b.U[ids]),b.J[ids],b.W[ids],T)
def bandage(x):
    g=G('bandage',x); b=g.b; k=M(x); g.top(.0125,lambda f:.0085+.003*np.sin(f*31)**2,hull=.9,box=.25,cuff=b.wr[0]+.004,it=6,neck=.02); g.glove(b.wr[0]-.012,.0045); gl=g.cells[-1][0]
    g.low(b.hy+.05,b.hy-.165,.021,flare=.03,nr=9,nt=72); q=g.soup[-1]; a=np.arctan2(q[2][:,0],q[2][:,2]-b.cz); t=np.clip((b.hy+.05-q[2][:,1])/.215,0,1); q[2][:,1]+=t*(.028*np.sin(a*7)+.02*np.sin(a*16+1)) # 들쭉날쭉한 자락
    g.band(b.hy+.02,b.hy+.066,.028,z=1); e=g.front(.05*k,b.hy+.043); rr=b.rad(np.array([b.hy+.043]),np.array([.45]))[0]+.03; c=[np.sin(.45)*rr,b.hy+.043,b.cz+np.cos(.45)*rr]; g.box(c,(.034,.04,.022),z=1,L=.88,JW=JW1(b,c))
    for d,ln in((-.02,.17),(.03,.21)): p=[[c[0]+d*t,c[1]-.01-ln*t,c[2]+.008+.03*t] for t in np.linspace(0,1,8)]; g.strip(p,np.linspace(.01,.019,8),z=1,grp='low')
    for dy,rr in((0,1),(.016,.96)): # 목에 두른 띠
        cn=b.w('neck'); a=np.linspace(0,2*pi,13); r0=.053 if x=='f' else .066; g.tube([[np.sin(q)*r0*rr,b.ny+.018-.03*(1+np.cos(q))/2+dy,cn[2]+.004+np.cos(q)*r0*rr*1.02] for q in a],.0115,mask=b.tor,n=9)
    g.bake(); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    for reg,a,ph,w,s in(('T',g.Y,th,.043,1.0),('A',Xa,np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1]),.033,2.0)):
        L,gap=wrap(a,ph,w,s); m=g.reg==reg; g.L[m]=L[m]; g.Z[m&gap]=np.eye(3)[0]; g.L[m&gap]=.9
    for sg,o in((1,0),(-1,.01)): # 가슴을 가로지르는 띠
        d=(g.X*sg*.62+(g.Y-(b.ny-.17-o))*.78); m=(g.reg=='T')&(abs(d)<.021); g.L[m]=.97-.06*(np.sin(d*900)>.6)[m]; g.Z[m]=0; g.line('T',abs(d)-.021,.0022,.55)
    m=g.reg=='O'; t=(b.hy+.05-g.Y)/.215; g.L[m]=.95; g.folds(.9,17); g.Z[m]=np.eye(3)[1]; g.paint('O',(abs((t*5+.25*np.sin(th*2))%1-.5)<.03),mul=.72)
    for i,(a,_,z) in enumerate(g.cells):
        u,v=g.celluv(a)
        if a is gl: L,gp=wrap(v*.17,u*9,.02,3.0,.2); g.L[a]=L
        elif z!=1: g.L[a]=np.where((v*9+.3*np.sin(u*6.28))%1<.09,.62,.95)
    g.save()
    g=G('bandleg',x); uv=lambda U:np.stack([np.where(U[:,0]<.5,U[:,0]/.25*.5,.5+(U[:,0]-.75)/.25*.5),(U[:,1]-.48)/.52],1).clip(0,1)
    shell(g,lambda P,U:(P[:,:,1].max(1)<b.hy+.03)&(abs(P[:,:,0]).max(1)<.25)&(U[:,:,1].min(1)>.5),.0055,uv); g.bake(); g.cells=[]
    lx=np.interp(g.Y,[b.an[1],b.kn[1],b.leg[1]],[b.an[0],b.kn[0],b.leg[0]]); lz=np.interp(g.Y,[b.an[1],b.kn[1],b.leg[1]],[b.an[2],b.kn[2],b.leg[2]]); Xa=abs(g.X); ft=g.Y<b.an[1]-.03; ph=np.arctan2(Xa-lx,g.Zp-lz); L,gap=wrap(g.Y,ph,.038,4.0); L2,g2=wrap(g.Zp+.5*g.Y,(Xa-b.an[0])*20,.026,5.0,.25); L=np.where(ft,L2,L); gap=gap&~ft; m=g.reg!=''; g.L[m]=L[m]; g.Z[m&gap]=np.eye(3)[0]; g.L[m&gap]=.9
    f=m.copy()
    for _ in range(24):
        for d in((0,1),(0,-1),(1,1),(1,-1)): h=np.roll(f,d[1],d[0])&~f; g.L[h]=np.roll(g.L,d[1],d[0])[h]; g.Z[h]=np.roll(g.Z,d[1],d[0])[h]; f|=h
    g.save()
def swim(x): # 래시가드: 반소매, 어깨 색을 달리하고 옆선
    g=G('swim',x); b=g.b; k=M(x); cf=b.el[0]-.035; g.top(.0105,lambda f:.009+.006*sst(.25,.5,f),hull=.9,box=.3,cuff=cf,bot=b.hy+.085,it=7); g.low(b.hy+.11,b.hy-.075,.0115 if x=='f' else .0135,flare=.017 if x=='f' else .028,nr=8); g.collar(h=.03,up=True,gap=.02,r=(.051*k,.05),z=0)
    g.bake(); g.folds(.55,18); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    d=Xa-(.045*k+(b.ny-.02-g.Y)*.62); m=(g.Y>b.ny-.2); ra=(d>0)&m; g.paint('T',ra,z=0); g.paint('A',True,z=0); g.line('T',d,.0016,mask=m); q=d+.011; g.paint('T',(abs(q)<.0045)&m,z=1,L=.95)
    yy=b.ny-.2; dx=.045*k+.18*.62; sd=abs(abs(th)-pi/2)<(.33 if 1 else 0); g.paint('T',sd&(g.Y<yy+.012),z=0); g.line('T',(abs(abs(th)-pi/2)-.33)*.13,.0013,mask=g.Y<yy+.012)
    g.paint('A',Xa>cf-.014,z=1,L=.95); g.line('A',Xa-(cf-.014),.0013); g.paint('O',abs(abs(th)-pi/2)<.33,z=0); g.line('O',(abs(abs(th)-pi/2)-.33)*.13,.0013); g.line('O',g.Y-(b.hy-.063),.0013)
    # 가슴 물결 무늬
    X,Y=g.X,g.Y-(b.ny-.185)
    for j in range(3): w=abs(Y+.014*j-.005*np.sin(X*190+j*.0)); g.paint('T',(w<.0026)&(Xa<.04*k)&g.F,z=1,L=.95)
    g.save()
def slide(x): # 슬리퍼: 발바닥 모양대로 깔창을 깔고 발등에 띠
    h=Acc('swim_shoe_'+x,'vic' if x=='f' else 'hsm','leftFoot'); b=BD[x]; h.h=np.zeros(3); V=b.P[(b.P[:,1]<.14)&(b.P[:,0]>0)]; zs=np.linspace(V[:,2].min()-.004,V[:,2].max()+.004,24); R=[];o=.006; lo=[];hi=[];bt=[]
    for z in zs: q=V[(abs(V[:,2]-z)<.014)&(V[:,1]<.075)]; q=q if len(q) else V[np.argsort(abs(V[:,2]-z))[:4]]; lo.append(q[:,0].min()-o); hi.append(q[:,0].max()+o); bt.append(q[:,1].min())
    sm=lambda a:np.convolve(np.pad(a,2,'edge'),np.ones(5)/5,'valid'); lo,hi,bt=map(sm,(np.array(lo),np.array(hi),np.array(bt))); c=(lo+hi)/2; w=(hi-lo)/2; e=np.sqrt(np.clip(1-np.linspace(-1,1,24)**8,0,1)); w=w*np.maximum(e,.02)
    ol=np.concatenate([np.stack([c-w,bt,zs],1),np.stack([c+w,bt,zs],1)[::-1]]); ol=np.concatenate([ol,ol[:1]]); ce=np.array([c.mean(),0,zs.mean()]); sc=lambda s,y:np.stack([ce[0]+(ol[:,0]-ce[0])*s,y,ce[2]+(ol[:,2]-ce[2])*s],1); top=ol[:,1]+.0035
    def put(mx):
        s=mx; f=lambda r:[q*[s,1,1] for q in r]
        h.rings(f([sc(.0,0*top+.001),sc(.9,0*top),sc(.985,0*top+.003),sc(1,top*.5),sc(.99,top-.001),sc(.95,top+.002),sc(.5,np.maximum(top,0)),sc(0,0*top+bt[8:16].mean())]),0,.5,out=ce*[s,1,1]+[0,bt.mean()*.5,0]); ys=[]
        rows=[]; 
        for z in np.linspace(.045,.09 if x=='f' else .108,7):
            q=V[abs(V[:,2]-z)<.012]; i=np.interp(z,zs,c); wd=np.interp(z,zs,w); tp=np.interp(z,zs,bt); a=np.linspace(0,pi,25); r=[]
            for t in a: d=np.array([np.cos(t),np.sin(t)]); r.append(max(.02,((q[:,0]-i)*d[0]+(q[:,1]-tp)*d[1]).max()))
            r=np.array(r); P=np.stack([i+np.cos(a)*r,tp+np.sin(a)*r,0*a+z],1)
            # 받침 함수 → 겉선: 이웃 접선의 교점 대신 볼록 껍질 반지름
            A=np.linspace(0,pi,90); D=np.stack([np.cos(A),np.sin(A)],1); H=np.array([((q[:,0]-i)*u+(q[:,1]-tp)*v_).max() for u,v_ in D]); C=np.cos(a[:,None]-A[None]); r=np.where(C>.05,np.maximum(H[None],.004)/np.maximum(C,.05),9).min(1); r=np.minimum(np.maximum(r,.01),.11); r=r+.0055; P=np.stack([i+np.cos(a)*r,tp+np.sin(a)*r-.004*(np.sin(a)<.05),0*a+z],1); rows.append(P)
        rows=[rows[0]*[1,1,1]+[0,-.005,0]]+rows+[rows[-1]+[0,-.005,0]]; h.rings(f(rows),.55,.95,out=(ce*[s,1,1]))
    put(1); n=len(h.p); put(-1); P=[q[0] for q in h.p]; nl=sum(len(q) for q in P[:n]); t,v=h.grid(); h.paint((v>.53),z=0); h.paint(v<.3,mul=.86); h.paint(abs(v-.36)<.01,mul=.75); h.paint((abs(v-.75)<.05),z=1,L=.95); h.paint(abs(abs(v-.75)-.05)<.006,mul=.6)
    P=np.concatenate(P); N=np.concatenate([q[1] for q in h.p]); U=np.concatenate([q[2] for q in h.p]); o=0;T=[]
    for q in h.p: T.append(q[3]+o); o+=len(q[0])
    J=np.zeros((len(P),4),int); J[:nl]=b.m.hb['leftFoot']; J[nl:]=b.m.hb['rightFoot']; W=np.zeros((len(P),4)); W[:,0]=1; emit(b.m,'j_'+h.n,h.key,P,N,U,J,W,np.concatenate(T).ravel()); h.tex('swim_shoe') if x=='f' else None
def skate(x): # 반짝이는 상의와 짧은 치마
    g=G('skate',x); b=g.b; k=M(x); g.top(.0095,lambda f:.0085+.011*sst(.78,1,f),hull=.8,box=.1 if x=='f' else .4,cuff=b.wr[0]-.004,bot=b.hy+.016,it=7)
    def petal(y1,off,fl,am,n0,grp,ph): # 꽃잎처럼 갈라진 얇은 치마
        g.low(b.hy+.04,y1,off,flare=fl,nr=10,wave=.10,nt=162,grp=grp); q=g.soup[-1]; a=np.arctan2(q[2][:,0],q[2][:,2]-b.cz); t=np.clip((b.hy+.04-q[2][:,1])/(b.hy+.04-y1),0,1); q[2][:,1]+=t**1.5*am*(1-abs(np.sin(a*n0/2+ph))**.7*1.0); return q
    petal(b.hy-.235,.010,.09,.045,9,'frill',.8); fr=g.soup[-1]; r=g.newcell(.97,None); u=(fr[4]-[O_[0],O_[1]])/[O_[2],O_[3]]; fr[4]=g.uv(r,u[:,0],u[:,1]); fr[1]='E'; fc=g.cells[-1][0]
    petal(b.hy-.185,.018,.08,.045,9,'low',pi/2)
    g.band(b.hy+.012,b.hy+.05,.0155,z=2); g.collar(h=.034,up=True,gap=.02,r=(.05*k,.049),z=1)
    g.bake(); g.folds(.4,19); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    def blend(reg,t): m=g.reg==reg; g.Z[m]=0; g.Z[m,0]=np.clip(t,0,1)[m]
    blend('T',sst(b.hy+.12,b.ny-.07,g.Y)); blend('A',1-sst(b.sh[0]+.05,b.wr[0]-.03,Xa)*1.0); blend('O',sst(b.hy-.07,b.hy-.18,g.Y)*.9)
    u,v=g.celluv(fc); g.Z[fc]=0; g.Z[fc][...,0]=np.clip(v*1.3,0,1)*.999; g.L[fc]=.97*(1-.1*(np.cos(u*2*pi*9+1)>.4)*v)
    m=g.reg=='O'; g.L[m]*=(1-.1*(np.cos(th*9+.9)>.5)*np.clip((b.hy-g.Y)*6,0,1))[m]
    # 가슴의 물결 선과 보석
    yc=lambda q:b.ny-.115-.1*np.clip(1-Xa/(.13*k),0,1)**1.4-q
    for q,w in((0,.0042),(.016,.002)): e=abs(g.Y-yc(q)); g.paint('T',(e<w)&g.F&(Xa<.14*k),z=1,L=.97)
    rng=np.random.default_rng(8); ph=np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1]); I={q:np.nonzero(g.reg==q) for q in 'TAO'}; V={q:[a[I[q]] for a in(g.X,Xa,g.Y,g.F,ph,th)] for q in 'TAO'}
    def gem(q,d2,r):
        for e,z,L in((d2<(r*1.35)**2,None,.8),(d2<r*r,1,1)):
            i=(I[q][0][e],I[q][1][e])
            if z is None: g.L[i]*=L
            else: g.Z[i]=np.eye(3)[z]; g.L[i]=L
    wr=lambda d:(d+pi)%(2*pi)-pi; X_,Xa_,Y_,F_,_,_=V['T']
    for i in range(90): x0=rng.uniform(-.14,.14)*k; y0=b.ny-.1-abs(rng.normal(0,.1)); gem('T',np.where(F_==(rng.random()<.7),(X_-x0)**2+(Y_-y0)**2,9),rng.uniform(.0016,.0036))
    for i in range(11): gem('T',X_**2+(Y_-(b.ny-.06-.015*i))**2+np.where(F_,0,9),.0038-.0001*i)
    for i in range(120): x1=b.sh[0]+abs(rng.normal(0,.16)); gem('A',(V['A'][1]-x1)**2+(wr(V['A'][4]-rng.uniform(-pi,pi))*.042)**2,rng.uniform(.0016,.0034))
    for i in range(110): y0=b.hy-abs(rng.normal(0,.07)); gem('O',(wr(V['O'][5]-rng.uniform(-pi,pi))*.17)**2+(V['O'][2]-y0)**2,rng.uniform(.0018,.0036))
    g.save()
def blade(): # 스케이트 날: 부츠(vic 뼈대) 바닥에 붙인다
    h=Acc('blade','vic','leftFoot'); h.h=np.zeros(3); H=.034; xs=.047
    def bar(s,pr,w,v0,v1): # 옆모습 (z,y) 고리를 두께 w로
        p=np.array(pr+[pr[0]],float); R=lambda o,f:np.stack([np.full(len(p),s*xs+o),p[:,1],p[:,0]],1)*[1,1,1]; c=p[:-1].mean(0); m=np.stack([np.full(len(p),0.),np.full(len(p),c[1]),np.full(len(p),c[0])],1); h.rings([m+[s*xs-w,0,0],R(-w,1),R(w,1),m+[s*xs+w,0,0]],v0,v1,out=(s*xs,c[1],c[0]))
    for s in(1,-1):
        bar(s,[(-.098,-H+.004),(-.06,-H),(0,-H-.0005),(.06,-H+.001),(.098,-H+.006),(.112,-H+.018),(.104,-H+.02),(.088,-H+.0145),(0,-H+.012),(-.09,-H+.012)],.0021,.02,.3)
        for a,c in((-.062,-.02),(.03,.078)): bar(s,[(a+.006,-H+.011),(c-.006,-H+.011),(c,.002),(a,.002)],.0052,.34,.5)
        bar(s,[(-.073,.0),(.1,.0),(.1,.006),(-.073,.006)],.026,.54,.7)
    n=len(h.p)//2; P=np.concatenate([q[0] for q in h.p]); N=np.concatenate([q[1] for q in h.p]); U=np.concatenate([q[2] for q in h.p]); nl=sum(len(q[0]) for q in h.p[:n]); o=0;T=[]
    for q in h.p: T.append(q[3]+o); o+=len(q[0])
    J=np.zeros((len(P),4),int); J[:nl]=h.m.hb['leftFoot']; J[nl:]=h.m.hb['rightFoot']; W=np.zeros((len(P),4)); W[:,0]=1; emit(h.m,'j_blade','vic',P,N,U,J,W,np.concatenate(T).ravel()); t,v=h.grid(); h.paint(v>.52,z=0); h.L[v<.52]=(.86+.12*np.cos(t*2))[v<.52]; h.tex('blade')
def santa(x):
    g=G('santa',x); b=g.b; k=M(x); g.top(.029,lambda f:.02+.004*f,hull=1,box=.65,cuff=b.wr[0]-.03,it=7); y1=b.hy-.265; g.low(b.hy+.022,y1,.033,flare=.085 if x=='f' else .045,nr=11); low=g.soup[-1]
    fc=[]
    def ft(pts,r,grp,n=9,mask=None): g.tube(pts,r,grp=grp,n=n,mask=b.tor if mask is None else mask); fur(g); fc.append(len(g.cells)-1)
    Q=low[2][low[2][:,1]<y1+1e-4]; th=np.linspace(-pi,pi,25); a=np.arctan2(Q[:,0],Q[:,2]-b.cz); o=np.argsort(a); rq=np.interp(th,a[o],np.hypot(Q[o,0],Q[o,2]-b.cz)); ft([[np.sin(t)*r,y1+.006,b.cz+np.cos(t)*r] for t,r in zip(th,rq)],.0215,'low',10)
    ys=np.linspace(b.ny-.04,b.hy+.035,9); ft([g.front(0,y,.002) for y in ys],.0165,'top')
    F=low[2][(abs(low[2][:,0])<.02)&(low[2][:,2]>b.cz)]; ft([[0,y,F[np.argsort(abs(F[:,1]-y))[:3],2].mean()+.002] for y in np.linspace(b.hy+.02,y1+.02,7)],.0165,'low')
    c=b.w('neck'); r0=.072 if x=='f' else .078; a=np.linspace(0,2*pi,17); ft([[np.sin(q)*r0*1.12,b.ny+.016-.046*(1+np.cos(q))/2,c[2]+.004+np.cos(q)*r0*1.1] for q in a],.0235,'top',10)
    x0=b.wr[0]-.045
    for sg in(-1,1): cy=b.sh[1]+(b.wr[1]-b.sh[1])*(x0-b.sh[0])/(b.wr[0]-b.sh[0]); cz=b.sh[2]+(b.wr[2]-b.sh[2])*.85; rr=.043 if x=='f' else .052; ft([[sg*x0,cy+np.cos(q)*rr,cz+np.sin(q)*rr] for q in np.linspace(0,2*pi,13)],.0185,'top',9,abs(b.P[:,0])>b.sh[0]+.05)
    g.glove(b.wr[0]-.03,.004,z=0); g.band(b.hy+.014,b.hy+.066,.0485,z=1); buckle(g,b.hy+.04,.054,(.07,.064,.012)); buckle(g,b.hy+.04,.059,(.045,.038,.008),z=1)
    g.bake(); g.folds(1,20)
    for i in fc: furcell(g,i); g.Z[g.cells[i][0]]=np.eye(3)[0]
    g.save()
def props():
    # 산타 모자: 털 테두리, 옆으로 접힌 고깔, 방울
    h=Acc('hat_santa'); r=.12; h.tube([[np.sin(t)*r*1.03,.143+.008*np.cos(t),CZ+np.cos(t)*r*1.1] for t in np.linspace(0,2*pi,25)],.0225,.0,.2,n=10); q=h.p[-1]; R=np.round(q[0]*80); h.p[-1]=(q[0]+q[1]*((Hd(R[:,0],R[:,1],R[:,2])-.4)*.007)[:,None],*q[1:])
    K=np.array([[0,.14,CZ],[.002,.185,CZ-.006],[.014,.235,CZ-.02],[.045,.27,CZ-.04],[.095,.268,CZ-.06],[.135,.225,CZ-.072],[.15,.165,CZ-.078],[.153,.12,CZ-.08]]); t=np.linspace(0,7,22); C=np.stack([np.interp(t,range(8),K[:,i]) for i in range(3)],1); 
    for _ in range(3): C[1:-1]=C[1:-1]*.5+(C[2:]+C[:-2])*.25
    rd=np.interp(t,range(8),[.121,.118,.098,.073,.052,.036,.024,.014])*(1+.03*np.sin(t*5)); tg=unit(np.gradient(C,axis=0)); rows=[]
    for c,d,rr in zip(C,tg,rd): X=unit((np.array([1.,0,0])-d*d[0])[None])[0]; Z=np.cross(X,d); rows.append(c+np.sin(TH)[:,None]*X*rr+np.cos(TH)[:,None]*Z*rr*1.07)
    h.rings(rows,.25,.75,out=(.03,.1,CZ)); h.ball(C[-1]+[0,-.018,0],.031,.8,.98); q=h.p[-1]; R=np.round(q[0]*90); h.p[-1]=(q[0]+q[1]*((Hd(R[:,0],R[:,1],R[:,2])-.4)*.008)[:,None],*q[1:])
    t,v=h.grid(); m=(v<.22)|(v>.78); h.paint(m,z=0); n=np.sin(t*9+v*40)*np.sin(t*17-v*90); h.L[m]=(.96-.07*np.clip(n-.1,0,1))[m]; c=(v>.24)&(v<.76); h.L[c]*=(.95+.05*np.cos(t*4+v*12)-.12*np.clip(np.sin(v*62+t)-.75,0,1)*4*.6)[c]; h.save()
    # 사탕 지팡이 (지팡이와 같은 자리에 쥔다: 위쪽 = +z)
    h=Acc('cane','vic','rightHand'); c=np.array([-.078,-.024,.012]); a=np.linspace(0,pi*1.08,13); p=[c+[0,0,z] for z in np.linspace(-.62,.26,23)]+[c+[0,.075-.075*np.cos(q),.26+.075*np.sin(q)] for q in a[1:]]; h.tube(p,.0155,.02,.96,n=12,smooth=False); h.ball(p[0],.0155,.0,.02); h.ball(p[-1],.0155,.97,1); t,v=h.grid(); s=(v*13+t/(2*pi))%1; h.paint(s<.5,z=0); h.paint((abs(s-.5)<.02)|(s<.02)|(s>.98),mul=.8); h.paint((s>.72)&(s<.78),z=1); h.save()
    # 물안경: 이마에 올려 쓴다
    h=Acc('hat_swim'); r=.1195; B=lambda y,k:ring(y,r+k)+np.stack([0*TH,.012*np.cos(TH),0*TH],1); h.rings([B(.103,-.005),B(.103,.0),B(.114,.0015),B(.125,0),B(.125,-.006)],0,.25,out=(0,.115,CZ))
    for s in(-1,1):
        u=np.linspace(0,2*pi,N_); f=lambda e,d:(lambda th:np.stack([np.sin(th)*(r+d),.1265+np.sin(u)*.0235*e-.004*np.cos(u)*s*e*s,CZ+np.cos(th)*(r*1.08+d)],1))(s*(.315)+np.sign(np.cos(u))*abs(np.cos(u))**.8*.235*e); o=(s*.03,.125,0)
        h.rings([f(1.04,-.004),f(1.04,.008),f(1,.0125),f(.82,.0125)],.3 if s<0 else .5,.38 if s<0 else .58,out=o); h.rings([f(.84,.0115),f(.6,.0145),f(.3,.016),f(.0,.0165)],.4 if s<0 else .6,.48 if s<0 else .68,out=o)
    th=np.linspace(-.1,.1,N_); h.rings([np.stack([np.sin(th)*(r+e),np.full(N_,y),CZ+np.cos(th)*(r*1.08+e)],1) for y,e in((.123,0),(.123,.008),(.131,.008),(.131,0))],.72,.8,out=(0,.127,0))
    t,v=h.grid(); h.paint((v>.29)&(v<.385)|(v>.49)&(v<.585)|(v>.7),z=0); m=(v>.39)&(v<.485)|(v>.59)&(v<.69); h.paint(m,z=1); h.L[m]=(.8+.2*np.clip(np.sin(t+.8)*1.5,0,1))[m]; h.save()
    # 머리 붕대
    h=Acc('hat_bandage'); r=.1185; 
    for i,(y,tl,sd) in enumerate(((.104,.014,.0),(.121,.006,.012),(.114,-.002,-.018),(.136,.012,.006))): B=lambda dy,k:ring(y+dy,r+k+.0014*i-max(0,y-.125)*.35)+np.stack([0*TH,tl*np.cos(TH)+sd*np.sin(TH),0*TH],1); v0=.02+.15*i; h.rings([B(-.0125,-.005),B(-.0125,.0),B(0,.0015),B(.0125,0),B(.0125,-.006)],v0,v0+.13,out=(0,y,CZ))
    h.ball((.04,.108,CZ-.126),.014,.63,.67,(1.2,1,.8)); u=np.linspace(-1,1,N_)
    for sg,l in((-1,.16),(1,.21)): h.rings([np.stack([.04+sg*(.006+.035*t)+u*(.009+.005*t),.105-l*t+0*u,CZ-.13-.03*np.sin(t*2.2)+.004*np.sin(u*3)],1) for t in np.linspace(0,1,8)],.7 if sg<0 else .85,.83 if sg<0 else .98,out=(0,.05,0))
    t,v=h.grid(); h.L[:]=.95-.05*(np.sin(t*60)>.8); 
    for i in range(4): w=(v-.02-.15*i)/.13; h.paint((w>0)&(w<1)&((w<.14)|(w>.84)),mul=.72)
    h.save()
    for x in 'fm': slide(x)
    A=np.asarray(Image.open(PD+'c_boots.webp').convert('RGBA')).astype(float); A[...,:3]=255*(.66+.34*(A[...,:3]/255)**.8); Image.fromarray(A.astype(np.uint8)).save(OUT+'/j_skateboot.webp',quality=84,method=6,exact=True)
    blade()
    # 수영 반바지의 옆 줄: 반바지 조각의 자리마다 칠한다
    d=json.load(open(PD+'parts.json')); e=d['part']['short']; bb=open(PD+'short.bin','rb').read(); n=e['n']; P=np.frombuffer(bb,np.int16,n*3,e['o']['p']).reshape(-1,3)*e['sc']+np.array(e['mid']); uo=e['o']['u']; print(e['u'],e['o']); U=np.frombuffer(bb,np.uint16,n*2,uo).reshape(-1,2)/65535.; 
    if isinstance(e['u'],list) and len(e['u'])==4: U=U*[e['u'][2],e['u'][3]]+[e['u'][0],e['u'][1]]
    T=np.frombuffer(bb,np.uint16,e['i'],e['o']['i']).astype(int).reshape(-1,3); g=G('tmp','f',1024); g.soup.append(['x','T',P,P,U,None,None,T]); g.cells=[]; g.bake(); q=g.reg!=''; X=abs(g.X); w=abs(np.arctan2(g.Zp-.005,X-.08)); z=np.zeros((1024,1024,3)); side=q&(X>.1)&(abs(g.Zp-.005)<.022); z[side]=[1,0,0]; z[q&(X>.1)&(abs(abs(g.Zp-.005)-.03)<.0035)]=[0,1,0]; ym=P[:,1].min(); z[q&(g.Y<ym+.016)]=[1,0,0]; Image.fromarray((z*255).astype(np.uint8)).save(OUT+'/j_swimshort_z.webp',quality=90,method=6)
J8=dict(school=school,bandage=bandage,swim=swim,skate=skate,santa=santa)
if __name__=='__main__':
    import time
    for n in sys.argv[3].split(','):
        if n=='props': props(); continue
        for x in(sys.argv[4] if len(sys.argv)>4 else 'fm'): t=time.time(); J8[n](x); print(n,x,round(time.time()-t,1),'s')
    finish()
