# 직업 모자: 머리뼈 기준 좌표(미터)로 고리를 쌓아 만든다. 그림은 모자마다 512 한 장
from jobs import *
N_=49; TH=np.linspace(-pi,pi,N_)
class Hat:
    def __init__(s,name): s.n=name; s.p=[]; s.S=1024; s.L=np.full((1024,1024),.95); s.Z=np.zeros((1024,1024,3)); s.m=L['vic']; s.h=s.m.wp(s.m.hb['head'])
    def rings(s,rows,v0,v1,out=None): # rows: 고리마다 (N,3) 점
        P=np.concatenate(rows); k=len(rows); d=np.r_[0,np.cumsum([max(1e-4,np.linalg.norm(rows[i+1]-rows[i],axis=1).mean()) for i in range(k-1)])]; d/=d[-1]; U=np.stack([np.tile(np.linspace(0,1,len(rows[0])),k),np.repeat(v0+(v1-v0)*d,len(rows[0]))],1); c=len(rows[0]); i=np.arange((k-1)*c).reshape(k-1,c)[:,:-1].ravel(); T=np.concatenate([np.stack([i,i+c,i+1],1),np.stack([i+1,i+c,i+c+1],1)]); _,v=np.unique(np.round(P,5),axis=0,return_inverse=True); v=v.ravel(); Pw=np.zeros((v.max()+1,3)); Pw[v]=P; N=vnorm(Pw,v[T])[v]
        ce=np.array([0,P[:,1].mean()-.05,-.01]) if out is None else np.array(out); 
        if (N*(P-ce)).sum()<0: T=T[:,::-1]; N=-N
        s.p.append((P,unit(N),U,T))
    def save(s):
        P=np.concatenate([q[0] for q in s.p])+s.h; N=np.concatenate([q[1] for q in s.p]); U=np.concatenate([q[2] for q in s.p]); o=0;T=[]
        for q in s.p: T.append(q[3]+o); o+=len(q[0])
        n=len(P); J=np.zeros((n,4),int)+s.m.hb['head']; W=np.zeros((n,4)); W[:,0]=1; emit(s.m,'j_hat_'+s.n,'vic',P,N,U,J,W,np.concatenate(T).ravel())
        R=lambda a,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((q,q),Image.LANCZOS); R(np.dstack([s.L]*3),512).save('%s/j_hat_%s.webp'%(OUT,s.n),quality=84,method=6); R(s.Z,512).save('%s/j_hat_%s_z.webp'%(OUT,s.n),quality=88,method=6)
    def grid(s): v,u=np.mgrid[0:s.S,0:s.S]/s.S; return (u-.5)*2*pi,v
    def paint(s,m,z=None,L=None,mul=None):
        if L is not None: s.L[m]=L
        if z is not None: s.Z[m]=0 if z<0 else np.eye(3)[z]
        if mul is not None: s.L[m]*=mul
CZ=-.014
def ring(y,rx,rz=None,cz=CZ,th=TH): rz=rx*1.08 if rz is None else rz; return np.stack([np.sin(th)*rx,np.zeros(len(th))+y,cz+np.cos(th)*rz],1)
def brim(h,rx,y,outf,dropf,v0,v1,rz=None,arc=None,th_=.006): # 챙: 윗면과 아랫면
    th=TH if arc is None else np.linspace(-arc,arc,N_); w=outf(th); a=ring(y,rx,rz,th=th); d=np.stack([np.sin(th),0*th,np.cos(th)],1); R=lambda t,e:a+d*(w*t)[:,None]-np.array([0,1,0])*(dropf(th)*t**1.5)[:,None]+[0,e,0]; h.rings([R(0,0),R(.35,0),R(.7,0),R(1,0),R(1.01,-th_*.6),R(.7,-th_),R(0,-th_)],v0,v1,out=(0,y-.3,0))
def make():
    # 간호사 모자
    h=Hat('nurse'); th=np.linspace(-1.75,1.75,N_); r=.119; f=np.cos(th*.62)
    fr=lambda y,k:np.stack([np.sin(th)*(r+k),y,CZ-.004+np.cos(th)*(r*1.02+k)],1); y0=.168+.035*(1-np.cos(th)); h.rings([fr(y0,-.004),fr(y0,.002),fr(y0+.055*f,.009),fr(y0+.058*f,.006),fr(y0+.05*f,-.004)],0,.7); a=fr(y0+.05*f,0); mid=a*[.5,.55,.5]+[0,.109,CZ*.5-.012]; h.rings([a,mid,np.tile([[0,.233,-.05]],(N_,1))],.72,1,out=(0,.1,0))
    t,v=h.grid(); X=t/pi*1.75*r; Y=(.35-v)*.085; c=((abs(X)<.0058)&(abs(Y)<.019))|((abs(Y)<.0058)&(abs(X)<.019)); h.paint(c&(v<.7),z=1); h.paint((v>.57)&(v<.62)&(v<.7),z=0); h.L[v>.7]=.88; h.save()
    # 경찰 모자
    h=Hat('police'); r=.123; lift=lambda a:.022*np.clip(np.cos(TH),0,1)*a; R=lambda y,k,a=0:ring(0,r+k)+np.stack([0*TH,y+lift(a),0*TH],1)
    h.rings([R(.128,-.004),R(.128,.0),R(.166,.002),R(.169,.006),R(.19,.026,.5),R(.207,.034,1),R(.216,.026,1),R(.222,-.02,1),np.tile([[0,.236,CZ]],(N_,1))],0,.72); brim(h,r,.132,lambda q:.052*np.clip(np.cos(q*.5*pi/1.25),0,1)**.6,lambda q:.03*np.clip(np.cos(q*.8),0,1),.75,1,arc=1.25)
    t,v=h.grid(); b0=(v<.2); h.paint(b0,L=.42); h.paint((abs(v-.2)<.008)|(v<.025),L=.3); d=np.hypot(t*r,(v-.27)*.2); a=np.arctan2((v-.27)*.2,t*r); h.paint(d<.022*(1+.22*np.cos(a*8)),z=2,L=.95); h.paint(abs(d-.012)<.0015,mul=.6); h.paint(d<.006,mul=1.05); h.paint((v>.16)&(v<.19)&(abs(t)<1.25),z=2,L=.9); h.paint(v>.74,L=.22,z=-1); h.paint((v>.75)&(v<.86)&(abs(t+.9)<.25),L=.4); h.L[(v>.2)&(v<.72)]*=(.9+.1*np.cos(t*9)*np.clip((v-.3)*4,0,1))[(v>.2)&(v<.72)]; h.save()
    # 소방 헬멧
    h=Hat('fire'); r=.13; R=lambda y,k:ring(y,(r)*k,(r*1.1)*k); rows=[R(.118,1)]+[R(.118+.145*np.sin(q),np.cos(q)) for q in np.linspace(.12,pi/2,11)]; h.rings(rows,0,.62); brim(h,r,.124,lambda q:.034+.05*np.clip(-np.cos(q),0,1)**1.5+.012*np.clip(np.cos(q),0,1),lambda q:.016+.03*np.clip(-np.cos(q),0,1)**1.5,.64,.82,rz=r*1.1)
    q=np.linspace(.15,pi-.25,N_); ax=lambda k,w:np.stack([np.full(N_,w),.118+(.145+k)*np.sin(q),CZ+(r*1.1+k)*np.cos(q)],1); h.rings([ax(-.004,-.013),ax(.014,-.008),ax(.014,.008),ax(-.004,.013)],.84,.9,out=(0,.1,CZ))
    a=np.linspace(0,2*pi,N_); sh=lambda f,z:np.stack([.034*np.sign(np.cos(a))*abs(np.cos(a))**.7*f,.178+.04*np.sin(a)*f,CZ+r*1.1+z-.03*(np.sin(a)*f+.3).clip(0)],1); h.rings([sh(1,-.012),sh(1,.014),sh(.8,.018),sh(0,.02)],.91,1,out=(0,.17,.05))
    t,v=h.grid(); h.L[v<.62]=(.84+.14*np.exp(-((t-.6)/.35)**2))[v<.62]; h.paint((v>.015)&(v<.07),z=0,L=.97); h.paint((abs(v-.07)<.004),mul=.5); h.paint((v>.64)&(v<.83),mul=.93); h.paint(v>.905,z=2,L=.97); h.paint((v>.945)&(v<.955),L=.5); h.save()
    # 카페 빵모자
    h=Hat('cafe'); r=.119; puff=.02*np.cos(TH*8); R=lambda y,k,z=0,p=0:ring(y,r+k,cz=CZ+z)+np.stack([np.sin(TH)*puff*p*.25,0*TH,np.cos(TH)*puff*p*.25],1)
    h.rings([R(.135,-.003),R(.135,.001),R(.158,.003),R(.168,.018,-.004,.6),R(.188,.034,-.008,1),R(.212,.028,-.012,1),R(.232,-.008,-.014,1),R(.24,-.06,-.014,.3),np.tile([[0,.241,CZ-.014]],(N_,1))],0,.72); brim(h,r,.14,lambda q:.045*np.clip(np.cos(q*.5*pi/1.1),0,1)**.7,lambda q:.02*np.clip(np.cos(q),0,1),.75,1,arc=1.1); h.rings([np.stack([np.sin(TH)*k,np.full(N_,y),CZ-.014+np.cos(TH)*k],1) for k,y in((.012,.238),(.011,.247),(.0001,.25))],.73,.745)
    t,v=h.grid(); h.paint(v<.17,mul=.88); h.paint(abs(v-.17)<.005,mul=.55); h.paint((v>.2)&(v<.72)&(abs((t/(2*pi)*8+.5)%1-.5)<.012),mul=.7); h.paint((v>.73)&(v<.745),z=0); h.paint(v>.75,z=0); h.save()
    # 기사 투구: 얼굴이 트인 투구와 깃털
    h=Hat('knight'); r=.128; th=np.linspace(.92,2*pi-.92,N_); tw=(th+pi)%(2*pi)-pi; R=lambda y,k:ring(y,r*k,r*1.1*k); h.rings([R(.128,.985),R(.128,1.0)]+[R(.128+.14*np.sin(q),np.cos(q)) for q in np.linspace(.1,pi/2,11)],0,.55)
    sd=lambda y,k:np.stack([np.sin(th)*r*k,np.zeros(N_)+y,CZ+np.cos(th)*r*1.1*k],1); lo=.0+.03*np.exp(-((abs(tw)-.92)/.3)**2)-.01; h.rings([sd(.132,1.0),sd(.085,1.01),sd(.04+lo*.5,1.0),sd(lo,1.035),sd(lo-.004,1.03)],.57,.78,out=(0,.07,CZ))
    q=np.linspace(.55,pi+.35,N_); ax=lambda k,w:np.stack([w*np.sin(np.linspace(0,pi,N_))**.5,.128+(.14+k)*np.sin(np.minimum(q,pi))-.14*np.maximum(q-pi,0)*1.2,CZ-.0+(r*1.1+k)*np.cos(np.minimum(q,pi))-.1*np.maximum(q-pi,0)],1); pl=.05*np.sin(np.linspace(0,pi,N_))**.6*(1+.12*np.cos(q*24)); h.rings([ax(-.004,-.012),ax(pl*.5,-.022),ax(pl,-.008),ax(pl,.008),ax(pl*.5,.022),ax(-.004,.012)],.8,1,out=(0,.13,CZ))
    t,v=h.grid(); m=v<.79; h.L[m]=(.8+.17*np.exp(-((abs(t)-.6)/.25)**2)-.1*np.exp(-((abs(t)-1.3)/.3)**2))[m]; h.paint(v<.1,z=2,L=.95); h.paint(abs(v-.1)<.005,mul=.5); h.paint((v<.55)&(abs(t)<.16)&(v>.1),z=2,L=.95); h.paint((v<.55)&(v>.1)&(abs(abs(t)-.17)<.02),mul=.6); h.paint((v>.72)&(v<.785),z=2,L=.95); h.paint((v>.57)&(v<.79)&(abs(abs(t)-pi)<.18),z=2,L=.95); h.paint(v>.795,z=0,L=.95); h.L[v>.795]*=(.86+.14*np.cos(t*16))[v>.795]; h.save()
    # 마법사 모자
    h=Hat('mage'); r=.122; rows=[ring(.145,r*.97),ring(.145,r)]
    for q in np.linspace(.04,1,17): rad=r*(1-q)**.82*(1+.05*np.sin(q*22)*(q<.95))+.002; bend=.13*max(0,q-.35)**1.6*1.9; rows.append(ring(.145+.34*q-.1*max(0,q-.6)**1.5,rad,cz=CZ-bend)+[.05*max(0,q-.45)**1.5*2,0,0])
    h.rings(rows,0,.7,out=(0,.2,CZ-.01)); brim(h,r,.15,lambda q:.105+.012*np.cos(q*3),lambda q:.018+.016*np.cos(q*2+.4),.72,.96); t,v=h.grid(); h.paint((v<.7)&(v>.0),mul=1); h.L[v<.7]*=(.9+.08*np.cos(t*5+v*9)-.1*np.clip(np.sin(v*60)-.6,0,1))[v<.7]; h.paint(v<.1,z=0,L=.95); h.paint(abs(v-.1)<.008,z=2,L=.95); d=np.maximum(abs(t*r),abs((v-.055)*.55)); h.paint((d<.022)&(d>.013),z=2,L=.97)
    for a,b,s in((.8,.3,.018),(-.9,.42,.014),(2.2,.25,.018),(-2.3,.33,.016),(0,.52,.012),(-.3,.24,.012)): x=(t-a)*r*(1-b); y=(v-b)*.5; h.paint((abs(x)**.6+abs(y)**.6)<s**.6,z=2,L=.97)
    h.paint((v>.855)&(v<.875)|((v>.825)&(v<.85)),z=2,L=.95); h.save()
def extra():
    # 소방 바지의 반사 띠: 바지 그림의 자리마다 높이를 구해 띠를 칠한다
    m=L['hsm']; me,jn=m.mesh('Body'); g=G('tmp','m',1024); 
    for p in me['primitives']:
        if 'Bottoms' not in m.mat(p): continue
        a=p['attributes']; P=m.acc(a['POSITION'])*m.flip; U=m.acc(a['TEXCOORD_0']).astype(float); T=m.acc(p['indices']).ravel().astype(int).reshape(-1,3); g.soup.append(['x','T',P,P,U,None,None,T])
    g.cells=[]; g.bake(); z=np.zeros((1024,1024,3)); d=abs(g.Y-.33); q=g.reg!=''; z[q&(d<.03)]=[1,0,0]; z[q&(d<.016)]=[0,1,0]; Image.fromarray((z*255).astype(np.uint8)).save(OUT+'/j_firepants_z.webp',quality=90,method=6)
    b=Image.open('outx2/c_boots.webp').convert('RGBA'); A=np.asarray(b).astype(float)/255; v=np.mgrid[0:1024,0:1024][0]/1024; l=np.where(v<.5,.9-.14*(v/.5),.86); l=np.where((v>.5)&(v>.93),.5,l); Image.fromarray((np.dstack([l,l,l,A[...,3]])*255).astype(np.uint8)).save(OUT+'/j_rubber.webp',quality=84,method=6,exact=True)
    for x in 'fm': # 통 좁은 치마
        g=G('pencil',x); b=g.b; g.low(b.hy+.05,b.kn[1]+.03,.0145,flare=-.008,nr=18,grp='tight'); g.bake(); g.paint('O',True,L=.95); th=np.arctan2(g.X,g.Zp-b.cz); g.line('O',abs(abs(th)-pi)-.0,.012,.6,mask=g.Y<b.kn[1]+.13); g.line('O',g.Y-(b.hy+.018),.0016); g.line('O',g.Y-(b.kn[1]+.045),.0013,.7); g.L*=1-.1*np.exp(-((abs(th)-.5)/.12)**2)*np.clip((b.hy-.05-g.Y)*6,0,1); g.save()
