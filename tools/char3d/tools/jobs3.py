# 직업 의상 둘째 묶음 (2027-01-01): 선생님·승무원·해군·아이돌·해적·닌자·성직자의 본
from jobs2 import *
mir=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
JW1=lambda b,c,n=68:(lambda a:(np.repeat(a[0],n,0),np.repeat(a[1],n,0)))(b.near(np.array([c]),b.tor))
def buckle(g,y,off,sz,L=.95,z=2): b=g.b; rr=b.rad(np.array([y]),np.array([0.]))[0]+off; g.box((0,y,b.cz+rr),sz,z=z,L=L,JW=JW1(b,[0,y,b.cz+rr]))
def wing(g,x0,y0,s=1): # 날개 배지
    X,Y=(g.X-x0)/s,(g.Y-y0)/s; a=abs(X); w=(a<.034)&(Y<.008-.06*(a-.01).clip(0))&(Y>-.006+.18*a*(a>.008)*.5-.001); w|=np.hypot(X,Y)<.009; g.paint('T',w&g.F,z=2,L=.95); g.paint('T',(np.hypot(X,Y)<.0045)&g.F,z=-1,L=.6)
def teacher(x):
    g=G('teacher',x); b=g.b; k=M(x); yb=b.hy+.15; cut=vcut(b,.066*k,.001,yb,.03)
    g.top(.022,lambda f:.0165+.008*sst(.6,.88,f)*(1-sst(.9,1,f)),hull=.95,box=.55,cuff=b.wr[0]-.028,cut=[cut],it=7); g.low(b.hy+.022,b.hy-.115,.027,flare=.004,gap=.03,gap2=.1,nr=6)
    g.patch(mir(g.poly([(.05*k,b.hy+.075),(.125*k,b.hy+.07),(.125*k,b.hy+.05),(.05*k,b.hy+.055)])),.004)
    g.bake(); g.folds(.9,9)
    rib=lambda m,c:g.paint('TAO',m,mul=(.88+.12*(np.sin(c)>0))[np.isin(g.reg,list('TAO'))&m])
    Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz); d=Xa-np.where(g.Y>yb,.001+.065*k*np.clip((g.Y-yb)/(b.ny-.03-yb),0,1)**.9,.001); ed=g.F&(d<.02)&np.isin(g.reg,['T','O']); g.paint('TO',ed,z=0); g.line('TO',d-.02,.0014,mask=g.F)
    rib(g.Y<b.hy-.07,th*130); g.line('O',g.Y-(b.hy-.07),.0014); rib((g.reg=='A')&(Xa>b.wr[0]-.085),np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1])*34); g.line('A',Xa-(b.wr[0]-.085),.0014)
    for i in range(4): g.dot('TO',.008,yb-.02-.06*i,.0066,L=.95,z=1)
    for a_,c_ in(((.05*k,b.hy+.055),(.053*k,b.hy-.03)),((.125*k,b.hy+.05),(.122*k,b.hy-.03)),((.053*k,b.hy-.03),(.122*k,b.hy-.03)),((.05*k,b.hy+.055),(.125*k,b.hy+.05))): g.seg('TO',a_,c_,.0014)
    # 아가일 무늬 두 줄과 팔꿈치 덧댐
    for yy in(b.ny-.17,): 
        for xx in(.055,.1): dd=abs(Xa-xx*k)/.019+abs(g.Y-yy-.0)/.03; m=(dd<1)&(d>.022); g.paint('T',m&g.F,z=0)
    e=np.hypot((Xa-b.el[0])/.045,(np.arctan2(g.Zp-b.sh[2]+.02,g.Y-b.sh[1]+.002)+2.0)/.9); g.paint('A',e<1,z=0,mul=.95); g.line('A',(e-.9)*.03,.0012)
    g.paint('T',(g.X>.082*k)&(g.X<.088*k)&(g.Y>b.hy+.07)&(g.Y<b.hy+.105)&g.F,z=2,L=.97); g.save()
def scarf(g,z,knot=(-.0,0),k=1,tails=True):
    b=g.b; g.collar(h=.03,fall=.05,out=.016,gap=.1,pt=.0,z=z,r=(.052*k,.05) if g.sex=='f' else (.063,.061)); i=len(g.cells)-1
    e=g.front(knot[0],b.ny-.062,.014); g.box(e,(.03,.032,.02),z=z,L=.9); out=[g.cells[i][0]]
    if tails:
        for sg,a_,ln in((-1,.5,.1),(1,.22,.13)): pts=[g.front(e[0]+sg*a_*ln*t*.8,e[1]-.006-ln*t,0)+[0,0,0] for t in np.linspace(0,1,7)]; out.append(g.strip(pts,np.linspace(.008,.03,7),z=z,off=.006,ax=(1,0,0)))
    return out
def attendant(x):
    g=G('attendant',x); b=g.b; k=M(x)
    g.top(.0165,.0145,hull=.9,box=.2 if x=='f' else .5,cuff=b.wr[0]-.032,it=6); g.low(b.hy+.022,b.hy-.12,.0225,flare=.022,gap=.02,gap2=.16,nr=6)
    sc=scarf(g,0,(-.022,0),k); g.patch(mir(g.poly([(.055*k,b.hy+.05),(.115*k,b.hy+.045),(.115*k,b.hy+.028),(.055*k,b.hy+.033)])),.0045)
    g.bake(); g.folds(.85,10); Xa=abs(g.X)
    for a in sc: u,v=g.celluv(a); m=(abs((u*3+v*5)%1-.5)<.1) if a is not sc[0] else (abs((u*26+v*1.5)%1-.5)<.12); g.Z[a]=np.eye(3)[0]; g.Z[a]=np.where(m[...,None],np.eye(3)[1],g.Z[a]); q=(v>.95)|(u<.03)|(u>.97); g.L[a]=np.where(q,.7,g.L[a])
    g.line('TO',g.X-.03*(g.Y<b.ny-.07),.0015,mask=g.F&(g.reg=='T'))
    for sg in(-.03,.03):
        for i in range(4): y=b.ny-.15-.06*i; g.paint('T',(np.hypot(g.X-sg*1.0,g.Y-y)<.0085)&g.F,mul=.6); g.dot('T',sg,y,.0066,z=2)
    g.seg('T',(.055*k,b.hy+.033),(.115*k,b.hy+.028)); g.seg('T',(.08*k,b.ny-.14),(.07*k,b.hy+.05),.0011,.72)
    for q in(0,1): e=abs(Xa-(b.wr[0]-.058-.02*q)); g.paint('A',e<.0045,z=2,L=.93); g.line('A',e-.0045,.001)
    wing(g,.07*k,b.ny-.13,.9); g.paint('O',(g.Y<b.hy-.108),z=0); g.line('O',g.Y-(b.hy-.108),.0012); g.save()
def navy(x):
    g=G('navy',x); b=g.b; k=M(x); hem=b.hy-.05
    g.top(.018,lambda f:.019+.006*sst(.6,.86,f),hull=1,box=.7,cuff=b.wr[0]-.03,it=7); g.low(b.hy+.045,hem,.0215,flare=.006,nr=5)
    c=b.cz-.004; xo=.118*k; y0=b.ny-(.06 if x=='f' else .1); yv=b.ny-.175; sl=(xo-.03)/(y0-yv)
    back=[lambda p:c-p[:,2],lambda p:xo-abs(p[:,0]),lambda p:p[:,1]-(b.ny-.16)]; fr=[lambda p:p[:,2]-c]+mir([lambda p:(xo-p[:,0])+(p[:,1]-y0)*sl,lambda p:xo-p[:,0],lambda p:p[:,1]-yv])
    r=g.newcell(.95,0); gc=g.cells[-1][0] # 깃 그림은 가장자리에서 잰 거리(0~5cm)만으로 칠한다: 줄이 반듯하다
    su=lambda p:g.uv(r,np.clip(np.where(p[:,2]>c,np.minimum(xo-abs(p[:,0]),((xo-abs(p[:,0]))+(p[:,1]-y0)*sl)*.75),np.minimum(xo-abs(p[:,0]),p[:,1]-(b.ny-.16)))/.05,0,.7),np.clip((p[:,1]-yv)/.25,0,1))
    vx=lambda y:.055*k*np.clip((y-yv)/.13,0,1)
    g.patch(back,.009,regs='TA',front=0,uvf=su,reg='E')
    for sg in(-1,1): g.patch(fr+[lambda p:sg*p[:,0]-vx(p[:,1])],.008,regs='TA',front=0,uvf=su,reg='E')
    e=g.front(0,yv+.012,.012); g.box(e,(.03,.034,.02),z=1,L=.88)
    for sg,ln in((-1,.10),(1,.115)): g.strip([g.front(sg*.3*ln*t,e[1]-.006-ln*t) for t in np.linspace(0,1,7)],np.interp(np.linspace(0,1,7),[0,.7,1],[.008,.026,.003]),z=1,off=.006)
    g.bake(); g.folds(1,11); Xa=abs(g.X); bk=(~(g.Zp>c)); 
    u,v=g.celluv(gc); g.Z[gc]=np.where(((abs(u*.05-.011)<.0026)|(abs(u*.05-.02)<.0026))[...,None],0,np.eye(3)[0])
    inn=(~bk)&(g.reg=='T')&(g.Y>yv)&(Xa<.055*k*np.clip((g.Y-yv)/.13,0,1)); g.paint('T',inn,z=-1,L=.95); g.line('T',Xa-.055*k*np.clip((g.Y-yv)/.13,0,1),.0016,mask=(~bk)&(g.Y>yv)); 
    for q in range(1,4): g.paint('T',inn&(abs(g.Y-(b.ny-.055-.024*q))<.0042),z=0)
    g.paint('A',Xa>b.wr[0]-.075,z=0); 
    for w0 in(.065,.055): g.paint('A',abs(Xa-(b.wr[0]-w0))<.0028,z=-1,L=.97)
    g.line('O',g.Y-(hem+.016),.0014); ax_,ay=(g.X-.075*k)/1.15,(g.Y-(b.ny-.225))/1.15 # 닻 자수
    an=(abs(ax_)<.002)&(abs(ay)<.015)|(abs(np.hypot(ax_,ay-.018)-.004)<.0017)|((abs(ay-.009)<.0018)&(abs(ax_)<.008))|((abs(np.hypot(ax_,ay+.003)-.0125)<.002)&(ay<-.006)); g.paint('T',an&g.F,z=0); g.save()
def idol(x):
    g=G('idol',x); b=g.b; k=M(x); f=x=='f'; puff=(lambda q:.02+.035*np.sin(np.clip(q/.46,0,1)*pi)**.8) if f else (lambda q:.0165+.004*sst(.6,.8,q))
    g.top(.0145,puff,hull=.85,box=.15 if f else .5,cuff=b.sh[0]+.12 if f else b.wr[0]-.05,it=4 if f else 6,bot=b.hy+.016)
    if 1:
        g.low(b.hy+.03,b.hy-.235,.012,flare=.095,nr=12,wave=.16,nt=108,grp='frill'); g.low(b.hy+.05,b.hy-.185,.022,flare=.082,nr=12,wave=.16,nt=108)
        g.soup[-2][7]=g.soup[-2][7]; fr=g.soup[-2]; r=g.newcell(.93,0); u=(fr[4]-[O_[0],O_[1]])/[O_[2],O_[3]]; fr[4]=g.uv(r,u[:,0],u[:,1]); fr[1]='E'; g.fr=g.cells[-1][0]
    g.band(b.hy+.025,b.hy+.066,.02,L=.95,z=1); g.collar(h=.03,fall=.045,out=.017,gap=.2,pt=.02,z=0)
    for sg in(-1,1): # 어깨 장식
        n=13; a=np.linspace(0,2*pi,n); R=[];U=[]
        for q,(rr,h) in enumerate(((.05,-.004),(.05,.004),(.044,.01),(0,.014))): R.append(np.stack([sg*(b.sh[0]+.005)+np.cos(a)*rr*.9,np.full(n,b.sh[1]+(.052 if f else .044)+h)-np.cos(a)*sg*rr*.35,b.sh[2]+np.sin(a)*rr*.9],1)); U.append(np.stack([a/7,np.full(n,q/3)],1))
        g.grid('top','E',R,U,g.newcell(.95,1),out=(sg*b.sh[0],b.sh[1],b.sh[2]))
    x0=b.el[0]+.1 if f else b.wr[0]-.055; g.glove(x0,.0035,z=0); gl=g.cells[-1][0]
    n=33; a=np.linspace(0,2*pi,n)
    for sg in(-1,1): # 장갑 주름
        cy=b.sh[1]+(b.wr[1]-b.sh[1])*(x0-b.sh[0])/(b.wr[0]-b.sh[0]); R=[];U=[]
        for q,(dx,rr) in enumerate(((.02,.03),(0,.036),(-.022,.05))): w=rr*(1.0 if f else 1.2)*(1+.07*np.cos(a*8)*q/2); R.append(np.stack([np.full(n,sg*(x0+dx)),cy+np.cos(a)*w,b.sh[2]+(b.wr[2]-b.sh[2])*.8+np.sin(a)*w],1)); U.append(np.stack([a/7,np.full(n,q/2)],1))
        g.grid('top','E',R,U,g.newcell(.95,1),mask=abs(b.P[:,0])>b.sh[0]+.05,out=(sg*x0,cy,b.sh[2]))
    buckle(g,b.hy+.045,.025,(.046,.046,.016))
    g.bake(); g.folds(.8,12); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    g.paint('T',g.F&(Xa<.032*k),z=0); e=abs(Xa-.032*k); g.paint('T',g.F&(e<.0042),z=1,L=.95); g.line('T',e-.0042,.001,mask=g.F)
    for i in range(4): y=b.ny-.135-.05*i; g.paint('T',g.F&(abs(g.Y-y-.25*Xa)<.0032)&(Xa<.03*k),z=1,L=.95)
    for i in range(3): g.dot('T',.05*k,b.ny-.16-.055*i,.006,z=1,mir=True)
    if 1:
        u,v=g.celluv(g.fr); g.L[g.fr]=.95*(1-.14*(np.cos(u*2*pi*9+1)>.35)*v); g.L[g.fr]=np.where(v>.965,.75,g.L[g.fr]); yh=b.hy-.185; g.paint('O',g.Y<yh+.03,z=0); q=abs(g.Y-yh-.03); g.paint('O',q<.004,z=1,L=.95); g.line('O',q-.004,.001); m=g.reg=='O'; g.L[m]*=(1-.16*(np.cos(th*9+.9)>.45)*np.clip((b.hy-g.Y)*6,0,1))[m]; 
        if f: g.paint('A',Xa>b.sh[0]+.1,z=0); q=abs(Xa-b.sh[0]-.1); g.paint('A',q<.0035,z=1,L=.95)
    if not f:
        for w0 in(.07,.085): g.paint('A',abs(Xa-(b.wr[0]-w0-.03))<.004,z=1,L=.95)
    rng=np.random.default_rng(5) # 반짝이 별
    for i in range(26): t0=rng.uniform(-pi,pi); y0=rng.uniform(b.hy-.13,b.hy+.0) if f else rng.uniform(b.hy-.04,b.hy+.02); dx=((th-t0+pi)%(2*pi)-pi)*.16; dy=g.Y-y0; s_=rng.uniform(.008,.014); g.paint('O' if f else 'T',(abs(dx)**.6+abs(dy)**.6)<s_**.6,z=0,L=.97)
    for i in range(10): x1=b.sh[0]+rng.uniform(.01,.085 if f else .35); p0=rng.uniform(-2,2); ph=np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1]); g.paint('A',(abs(Xa-x1)**.6+abs((ph-p0)*.05)**.6)<.009**.6,z=0,L=.97)
    g.save()
def pirate(x):
    g=G('pirate',x); b=g.b; k=M(x); yb=b.hy+.12; cut=vcut(b,.075*k,.05*k,yb,.06)
    g.top(.033,lambda f:.019+.004*f,hull=1,box=.6,cuff=b.wr[0]-.03,cut=[cut],it=6); g.low(b.hy+.022,b.kn[1]+.03,.037,flare=.07,gap=.42*k,gap2=.62,nr=16)
    g.patch(mir(g.poly([(.045*k,b.ny-.01),(.125*k,b.ny-.05),(.12*k,b.ny-.12),(.06*k,yb+.0),(.04*k,yb+.02)])),.007); g.collar(h=.04,fall=.06,out=.024,gap=.62,pt=.02,r=(.064*k,.062),z=0)
    cf=lambda p:abs(p[:,0])-(b.wr[0]-.125); g.patch([cf],lambda p:.008+.014*sst(b.wr[0]-.06,b.wr[0]-.125,abs(p[:,0])),regs='A',front=0)
    g.patch(mir(g.poly([(.07*k,b.hy+.07),(.145*k,b.hy+.065),(.145*k,b.hy+.035),(.07*k,b.hy+.04)])),.006)
    r=g.band(b.hy+.02,b.hy+.066,.0265,L=.95,z=1); buckle(g,b.hy+.043,.031,(.066,.06,.012)); buckle(g,b.hy+.043,.036,(.042,.036,.008),L=.95,z=1)
    for j,(y,w,ln) in enumerate(((b.ny-.05,.022,.05),(b.ny-.078,.03,.055),(b.ny-.108,.036,.06))): # 가슴 주름 장식
        n=25; u=np.linspace(-1,1,n); e=g.front(0,y-.02); z0=b.cz+b.rad(np.array([y-.03]),np.array([0.]))[0]; z0=max(z0,e[2]-.03); R=[];U=[]
        for q in range(4): t=q/3; R.append(np.stack([u*w*(.55+.45*t),np.full(n,y-ln*t)-.006*np.cos(u*pi*3)*t,z0+.012+.006*(2-j)+.014*t*(1-.5*u*u)+.006*np.cos(u*pi*4)*t],1)); U.append(np.stack([(u+1)/2,np.full(n,t)],1))
        g.grid('jabot','E',R,U,g.newcell(.95,'w'),b.tor,out=(0,y,b.cz))
    g.bake(); g.folds(1,13); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz); w=np.isin(g.reg,['T','O'])&g.F
    edge=np.where(g.Y>yb,.05*k+.025*k*np.clip((g.Y-yb)/(b.ny-.03-yb),0,1)**.9,.05*k+.06*(yb-g.Y)); d=Xa-edge; g.paint('T',g.F&(d>.006)&(d<.011)&(g.Y<yb),z=0,L=.95)
    t=np.clip((b.hy+.022-g.Y)/(b.hy+.022-b.kn[1]-.03),0,1); gp=(abs(th)-(.42*k+(.62-.42*k)*t))*.17; g.paint('O',(gp>.006)&(gp<.012),z=0,L=.95); yh=b.kn[1]+.03; g.paint('O',(g.Y>yh+.012)&(g.Y<yh+.02),z=0,L=.95)
    for a_,c_ in(((.125*k,b.ny-.05),(.12*k,b.ny-.12)),((.12*k,b.ny-.12),(.06*k,yb))): g.seg('T',a_,c_,.0045,1); aa,cc=np.array(a_),np.array(c_); dd=cc-aa; tt=np.clip(((Xa-aa[0])*dd[0]+(g.Y-aa[1])*dd[1])/(dd@dd),0,1); g.paint('T',(np.hypot(Xa-aa[0]-tt*dd[0]+.006,g.Y-aa[1]-tt*dd[1])<.0035)&g.F,z=0,L=.95)
    for i in range(4): g.dot('TO',(.082+.003*i)*k,yb-.0-.055*i,.0085,z=2,mir=True)
    m=(g.reg=='A')&(Xa>b.wr[0]-.125); g.L[m]*=.97; q=Xa-(b.wr[0]-.125); g.paint('A',(q>.006)&(q<.013),z=0,L=.95); g.line('A',q,.002)
    for i in range(3): ph=np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1]+.003); g.paint('A',(np.hypot(Xa-(b.wr[0]-.085),(ph-.1-.75*(i-.0))*.045)<.0075),z=2,L=.95)
    for a_,c_ in(((.07*k,b.hy+.04),(.073*k,b.hy-.07)),((.145*k,b.hy+.035),(.142*k,b.hy-.07)),((.073*k,b.hy-.07),(.142*k,b.hy-.07)),((.07*k,b.hy+.04),(.145*k,b.hy+.035))): g.seg('TO',a_,c_)
    for a,Lc,z in g.cells:
        if z=='w': u,v=g.celluv(a); g.Z[a]=0; g.L[a]=.97-.16*(np.cos(u*pi*8)<-.2)*v-.1*(v>.94)
    g.save()
def ninja(x):
    g=G('ninja',x); b=g.b; k=M(x)
    g.top(.014,lambda f:.0135+.008*np.sin(np.clip((f-.1)/.45,0,1)*pi),hull=.85,box=.25,cuff=b.wr[0]-.02,it=6); g.low(b.hy+.03,b.hy-.17,.021,flare=.03,gap=.1,gap2=.3,nr=8)
    for sg in(-1,1): # 여민 깃
        f=lambda p,sg=sg:(p[:,0]*sg-.012)-(p[:,1]-(b.ny-.205))*.335*k/1; g.patch([lambda p,f=f:f(p)+.0,lambda p,f=f:.021-f(p),lambda p:p[:,1]-(b.hy+.05) if 0 else p[:,1]-(b.ny-.235)],.0045 if sg<0 else .0085)
    r=g.band(b.hy+.018,b.hy+.088,.0225,L=.95,z=0); e=b.rad(np.array([b.hy+.05]),np.array([pi-.0]))[0]+.03; c=[0,b.hy+.052,b.cz-e]; g.box(c,(.05,.045,.03),z=0,L=.85,JW=JW1(b,c))
    for sg,ln in((-1,.2),(1,.25)): p=[[sg*(.012+.05*t),b.hy+.045-ln*t,b.cz-e-.012-.05*t] for t in np.linspace(0,1,8)]; a=b.near(np.array([c]),b.tor); g.strip(p,np.linspace(.014,.026,8),z=0,JW=(np.repeat(a[0],56,0),np.repeat(a[1],56,0)))
    # 목도리
    cn=b.w('neck'); a=np.linspace(0,2*pi,13)[:-1]; r0=.064 if x=='f' else .077; fr=(1+np.cos(a))/2
    for dy,rr,r1 in((0,1,.021),(.024,.93,.018)): g.tube([[np.sin(q)*r0*rr,b.ny+.018-.038*h+dy,cn[2]+.004+np.cos(q)*r0*rr*1.02] for q,h in zip(np.r_[a,a[0]],np.r_[fr,fr[0]])],r1,z=1,mask=b.tor,n=10)
    jn={v:kk for kk,v in b.m.nh.items()}
    for sg,ln in((-1,.36),(1,.3)):
        p=np.array([[sg*(.02+.05*t),b.ny-.0-ln*t,b.cz-.105*k-.035*sst(0,.3,t)-.05*t+.012*np.sin(t*7+sg)] for t in np.linspace(0,1,12)]); J=np.zeros((84,4),int); W=np.zeros((84,4)); J[:]=[jn['upperChest'],jn['chest'],jn['spine'],jn['hips']]; W[:,0]=1; g.strip(p,np.linspace(.022,.036,12),z=1,JW=(J,W))
    g.glove(b.wr[0]-.045,.003,L=.9)
    pl=[lambda p:abs(p[:,0])-(b.el[0]+.05),lambda p:b.wr[0]-.035-abs(p[:,0]),lambda p:p[:,1]-(b.sh[1]+(b.wr[1]-b.sh[1])*.8)+.012]; g.patch(pl,.007,regs='A',front=0)
    g.bake(); g.folds(1.1,14); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    for sg in(-1,1):
        f=(g.X*sg-.012)-(g.Y-(b.ny-.205))*.335*k; m=(f>-.0006)&(f<.0216)&g.F&(g.Y>b.ny-.235); g.paint('T',m,z=0); g.line('T',f-.0216,.002,mask=g.F&(g.Y>b.ny-.235)); g.line('T',f-.011,.0008,.8,mask=m)
    v_=g.F&(g.Y>b.ny-.17)&(Xa-.012<(g.Y-(b.ny-.205))*.335*k); mesh=(abs(((g.X+g.Y)*90)%1-.5)>.38)|(abs(((g.X-g.Y)*90)%1-.5)>.38); g.paint('T',v_,L=.5); g.paint('T',v_&mesh,L=.95,z=-1)
    cy=b.sh[1]+(b.wr[1]-b.sh[1])*.8; m=(g.reg=='A')&(Xa>b.el[0]+.05)&(Xa<b.wr[0]-.035)&(g.Y>cy-.012); q=np.minimum(Xa-b.el[0]-.05,b.wr[0]-.035-Xa); g.paint('A',m,z=2,L=.72); g.paint('A',m&(q<.006),z=2,L=.95); g.paint('A',m&(abs((Xa-b.el[0]-.05)%.045-.0225)<.0014),mul=.6)
    for e_ in(b.el[0]+.075,b.wr[0]-.06): g.paint('A',(abs(Xa-e_)<.006)&~m,z=0)
    g.line('O',g.Y-(b.hy-.155),.0014); g.save()
def priest(x):
    g=G('priest',x); b=g.b; k=M(x); g.top(.021,lambda f:.016+.03*sst(.4,1,f),hull=1,box=.45,cuff=b.wr[0]-.008,it=6,droop=lambda f:.042*sst(.45,1,f)); g.low(b.hy+.05,b.an[1]+.045,.025,flare=.115,nr=20,wave=.07,hem=(.085,.34))
    x1,x2=.04*k,.094*k; ye=b.kn[1]+.05; st=[lambda p:p[:,2]-b.cz]+mir([lambda p:p[:,0]-x1,lambda p:x2-p[:,0]])
    edge=b.ny-.125; g.patch([lambda p:p[:,1]-edge-.0,lambda p:b.sh[0]+.06-abs(p[:,0])],lambda p:.008+.085*np.clip(b.ny-.03-p[:,1],0,.2)+.03*sst(b.sh[0]+.02,b.sh[0]+.07,abs(p[:,0])),regs='TA',front=0)
    n=len(g.soup); 
    for sg in(-1,1): # 영대: 어깨에서 무릎 위까지 늘어진 띠
        ys=np.r_[np.linspace(b.ny-.015,b.hy+.1,12)]; P=[g.front(sg*(x1+x2)/2*np.interp(y,[b.ny-.1,b.ny-.015],[1,.92]),y) for y in ys]; P=[p+[0,0,.017*sst(edge-.02,edge+.01,p[1])] for p in P]
        rl=[]; 
        for y in np.linspace(b.hy+.07,ye,16): Q=[q for q in g.soup if q[0]=='low' and q[1]=='O'][0][2]; x0=sg*(x1+x2)/2; Q=Q[Q[:,2]>b.cz]; e=(Q[:,0]-x0)**2+(Q[:,1]-y)**2*.6; rl.append([x0,y,Q[np.argsort(e)[:5],2].max()+.0075])
        r=g.newcell(.95,0); a=g.cells[-1][0]; w=(x2-x1)/2; u=np.linspace(-1,1,5)
        R=[];U=[]; tot=len(P)+len(rl)
        for i,p in enumerate(P): q=np.array(p)+np.outer(u*w,[1,0,0]); R.append(g.drape(q,.0095)); U.append(np.stack([(u+1)/2,np.full(5,i/(tot-1))],1))
        g.grid('top','E',R+[np.array(rl[0])+np.outer(u*w,[1,0,0]),np.array(rl[1])+np.outer(u*w,[1,0,0])],U+[np.stack([(u+1)/2,np.full(5,(len(P)+i)/(tot-1))],1) for i in(0,1)],r,b.tor,out=(0,b.hy+.2,b.cz)) 
        R=[np.array(p)+np.outer(u*w,[1,0,0]) for p in rl]; g.grid('low','E',R,[np.stack([(u+1)/2,np.full(5,(len(P)+i)/(tot-1))],1) for i in range(len(rl))],r,b.tor,out=(0,b.hy-.2,b.cz-.3)); g.st=getattr(g,'st',[])+[a]
    g.band(b.hy+.04,b.hy+.075,.029,L=.95,z=1); g.collar(h=.045,up=True,gap=.1,L=.95,r=(.06*k,.058),dy=-.006); e=g.front(0,b.ny-.075,.014); g.box(e,(.034,.034,.014),z=2)
    g.bake(); g.folds(1.05,15); Xa=abs(g.X); th=np.arctan2(g.X,g.Zp-b.cz)
    d=np.minimum(g.Y-edge,b.sh[0]+.06-Xa); g.paint('TA',(d>.004)&(d<.014),z=1,L=.95); g.line('TA',d-.014,.0012); g.line('TA',d-.004,.0012); g.line('TA',d,.003,.5)
    yh=b.an[1]+.045; g.paint('O',(g.Y>yh+.02)&(g.Y<yh+.065),z=0); 
    for w0 in(.02,.065): g.paint('O',abs(g.Y-yh-w0)<.005,z=1,L=.95)
    for i in range(20): t0=-pi+(i+.5)*2*pi/20; dx=((th-t0+pi)%(2*pi)-pi)*.26; dy=g.Y-yh-.0425; g.paint('O',(abs(dx)**.7+abs(dy)**.7)<(.014**.7),z=1,L=.97)
    g.paint('A',Xa>b.wr[0]-.05,z=0); q=abs(Xa-b.wr[0]+.05); g.paint('A',q<.005,z=1,L=.95)
    for a in g.st:
        u,v=g.celluv(a); m=(u<.1)|(u>.9)|(v>.975)|(abs(v-.9)<.008)|(abs(v-.3)<.006)&False; X,Y=(u-.5)*.054,(v-.94)*.9; rr=np.hypot(X,Y); an=np.arctan2(Y,X); sun=(rr<.009)|((rr<.018)&(np.cos(an*8)>.45)&(rr>.011)); m|=sun&(v>.9)
        for v0 in(.35,.5,.65,.8): X,Y=(u-.5)*.054,(v-v0)*.9; m|=(abs(X)**.7+abs(Y)**.7)<.013**.7
        g.L[a]=.95; g.Z[a]=np.eye(3)[0]; g.Z[a]=np.where(m[...,None],np.eye(3)[1],g.Z[a])
    g.save()
J7=dict(teacher=teacher,attendant=attendant,navy=navy,idol=idol,pirate=pirate,ninja=ninja,priest=priest)
if __name__=='__main__':
    import time
    for n in sys.argv[3].split(','):
        if n=='acc': import acc; acc.make(); continue
        for x in 'fm': t=time.time(); J7[n](x); print(n,x,round(time.time()-t,1),'s')
    finish()
