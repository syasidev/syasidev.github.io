# 직업 모자 둘째 묶음과 얼굴에 맞춘 소품(안경·마이크·복면), 지팡이
from hats import *
FACES='shibu vic shino vita dark hsf saku hsm'.split(); PD=os.environ.get('PARTS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../parts/')
class Acc(Hat):
    def __init__(s,n,key='vic',bone='head'): super().__init__(n); s.m=L[key]; s.key=key; s.bone=bone; s.h=s.m.wp(s.m.hb[bone])
    def tube(s,pts,r,v0,v1,n=8,flat=None,smooth=True):
        p=np.array(pts,float); q=[]
        if smooth:
            for i in range(len(p)-1):
                a,b_,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
                for t in np.arange(4)/4: q.append(.5*(2*b_+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3))
            q=np.array(q+[p[-1]])
        else: q=p
        cl=np.linalg.norm(q[0]-q[-1])<1e-6; tg=np.gradient(q,axis=0)
        if cl: tg[0]=tg[-1]=q[1]-q[-2]
        tg=unit(tg); nm=unit(np.cross(tg,[0,0,1.])+1e-9*np.array([1,0,0])); k=np.linalg.norm(np.cross(tg,[0,0,1.]),axis=1)<.15; nm[k]=unit(np.cross(tg[k],[1.,0,0])) if k.any() else nm[k]; bn=np.cross(tg,nm); a=np.linspace(0,2*pi,n+1); rr=np.broadcast_to(r,(len(q),)); N=np.concatenate([np.cos(a)[:,None]*u+np.sin(a)[:,None]*w for u,w in zip(nm,bn)]); P=np.repeat(q,n+1,0)+N*np.repeat(rr,n+1)[:,None]; U=np.stack([np.tile(a/(2*pi),len(q)),np.repeat(np.linspace(v0,v1,len(q)),n+1)],1); c=n+1; i=np.arange((len(q)-1)*c).reshape(-1,c)[:,:-1].ravel(); T=np.concatenate([np.stack([i,i+c,i+1],1),np.stack([i+1,i+c,i+c+1],1)]); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
        if (fn*N[T[:,0]]).sum()<0: T=T[:,::-1]
        s.p.append((P,N,U,T))
    def ball(s,c,r,v0,v1,sc=(1,1,1)):
        t=np.linspace(0,2*pi,17); s.rings([np.array(c)+np.stack([np.sin(t)*np.cos(f)*sc[0],np.full(17,np.sin(f))*sc[1],np.cos(t)*np.cos(f)*sc[2]],1)*r for f in np.linspace(-pi/2,pi/2,9)],v0,v1,out=c)
    def save(s,tex=True):
        P=np.concatenate([q[0] for q in s.p])+s.h; N=np.concatenate([q[1] for q in s.p]); U=np.concatenate([q[2] for q in s.p]); o=0;T=[]
        for q in s.p: T.append(q[3]+o); o+=len(q[0])
        n=len(P); J=np.zeros((n,4),int)+s.m.hb[s.bone]; W=np.zeros((n,4)); W[:,0]=1; emit(s.m,'j_'+s.n,s.key,P,N,U,J,W,np.concatenate(T).ravel())
        if tex: s.tex()
    def tex(s,n=None): R=lambda a,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((q,q),Image.LANCZOS); n=n or s.n; R(np.dstack([s.L]*3),512).save('%s/j_%s.webp'%(OUT,n),quality=84,method=6); R(s.Z,512).save('%s/j_%s_z.webp'%(OUT,n),quality=88,method=6)
def face(k):
    d=json.load(open(PD+'parts.json')); e=d['part']['face_'+k]; b=open(PD+'face_%s.bin'%k,'rb').read(); o=e['o']; n=e['n']; p=np.frombuffer(b,np.int16,n*3,o['p']).reshape(-1,3)*e['sc']+np.array(e['mid'])-np.array(d['rig'][e['rig']]['head'][1:]); ix=np.frombuffer(b,np.uint16,e['i'],o['i']); g={}
    for s,a,c in e['g']: g.setdefault(s,[]).append(ix[a:a+c])
    g={q:p[np.unique(np.concatenate(v))] for q,v in g.items()}; g['key']=e['rig']; return g
def hullr(S,y,th,cz=.01,h=.006,ear=True): # 얼굴 높이 y에서 방향 th마다의 겉 반지름
    q=S[abs(S[:,1]-y)<h]; 
    if ear: q=q.copy(); m=q[:,2]<.02; q[m,0]=np.clip(q[m,0],-.08,.08)
    q=q[:,[0,2]]-[0,cz]; D=np.stack([np.sin(th),np.cos(th)],1); a=np.linspace(-pi,pi,90); A=np.stack([np.sin(a),np.cos(a)],1); H=np.maximum((q@A.T).max(0),.03); c=np.cos(th[:,None]-a[None]); return np.where(c>.05,H[None]/np.maximum(c,.05),9).min(1)
def make():
    # 승무원 모자: 작고 둥근 필박스를 살짝 기울여
    h=Acc('hat_attendant'); r=.086; ti=lambda P:np.stack([P[:,0]*np.cos(.16)+(P[:,1]-.2)*np.sin(.16)-.012,.226-P[:,0]*np.sin(.16)+(P[:,1]-.2)*np.cos(.16)+(P[:,2]+.02)*.1,P[:,2]],1); R=lambda y,k:ti(ring(y,r*k,cz=-.006)); h.rings([R(.165,.97),R(.165,1),R(.19,1.0),R(.215,.985),R(.226,.95),R(.23,.86),R(.231,.5),ti(np.tile([[0,.231,-.006]],(N_,1)))],0,1); t,v=h.grid(); h.paint((v>.03)&(v<.16),z=0); h.paint((abs(v-.03)<.006)|(abs(v-.16)<.006),z=2,L=.95); X,Y=(t-.55)*r,(v-.27)*.16; a=abs(X); h.paint(((a<.022)&(abs(Y-.05*a)<.0042-.1*a*.5+.0015))|(np.hypot(X,Y)<.006),z=2,L=.97); h.L*=.95+.05*np.cos(t*2); h.save()
    # 해군 모자: 둥글납작한 흰 모자와 띠, 뒤쪽 리본
    h=Acc('hat_navy'); r=.122; R=lambda y,k,z=0:ring(y,r+k,cz=CZ+z); h.rings([R(.135,-.003),R(.135,.001),R(.172,.003),R(.176,.006),R(.19,.03,-.004),R(.204,.04,-.006),R(.214,.034,-.007),R(.222,.0,-.007),R(.226,-.05,-.007),np.tile([[0,.227,CZ-.007]],(N_,1))],0,.7)
    for sg in(-1,1): u=np.linspace(-1,1,N_); h.rings([np.stack([sg*(.016+.016*t)+u*(.012+.005*t),.15-.15*t+0*u,CZ-.134-.02*np.sin(t*2.5)-.012*t+.003*np.cos(u*2)],1) for t in np.linspace(0,1,8)],.72 if sg<0 else .86,.84 if sg<0 else .98,out=(0,.1,0))
    t,v=h.grid(); h.paint(v<.17,z=0); h.paint(abs(v-.17)<.005,mul=.6); h.paint(v>.71,z=0); h.paint(((v>.81)&(v<.825))|((v>.95)&(v<.965)),z=2,L=.95); X,Y=t*r,(.085-v)*.27; an=(abs(X)<.0018)&(abs(Y)<.0135)|(abs(np.hypot(X,Y-.0155)-.0035)<.0015)|((abs(Y-.008)<.0015)&(abs(X)<.0075))|((abs(np.hypot(X,Y+.002)-.0115)<.0018)&(Y<-.005)); h.paint(an&(v<.17),z=2,L=.97); h.L[(v>.2)&(v<.7)]*=(.96+.04*np.cos(t*14)*np.clip((.45-v)*6,0,1))[(v>.2)&(v<.7)]; h.save()
    # 해적 삼각 모자: 세 쪽을 접어 올린 챙
    h=Acc('hat_pirate'); r=.123; R=lambda y,k:ring(y,r*k); h.rings([R(.135,.98),R(.135,1)]+[R(.135+.115*np.sin(q),np.cos(q)**.75) for q in np.linspace(.15,pi/2,9)],0,.45)
    c3=np.cos((TH-pi)*3); w=.052+.028*(1-c3)/2*0+.05*((1+c3)/2)**1.5; fold=1-((1+c3)/2)**1.2 # c3=1: 뿔(뒤·양옆 앞), -1: 접힌 면
    d=np.stack([np.sin(TH),0*TH,np.cos(TH)],1); base=ring(.14,r); P=lambda t,e:base+d*(t*(w*(1-fold)+.022*fold+.018*np.sin(t*pi)*fold))[:,None]+np.array([0,1,0])*(t**1.2*(.105*fold+.012)-.012*np.sin(t*pi)*(1-fold))[:,None]+d*e*.5+np.array([0,1,0])*e*.5
    h.rings([P(t,0) for t in np.linspace(0,1,8)],.47,.72,out=(0,.3,CZ)); h.p[-1]=h.p[-1]; h.rings([P(t,-.006) for t in np.linspace(0,1,8)],.74,.99,out=(0,.35,CZ)); a,b_=h.p[-2],h.p[-1]
    h.p[-1]=(b_[0],-b_[1] if (b_[1]*a[1]).sum()>0 else b_[1],b_[2],b_[3][:,::-1] if (b_[1]*a[1]).sum()>0 else b_[3])
    t,v=h.grid(); h.L[:]=.95; 
    for lo,hi in((.47,.72),(.74,.99)): h.paint((v>hi-.022)&(v<=hi+.005),z=0); h.paint(abs(v-hi+.022)<.003,mul=.5)
    X,Y=t*(r+.02),np.where(v>.73,v-.875,v-.605)*.44; s_=1.0; sk=(np.hypot(X/1.12,Y-.006)<.019)|((abs(X)<.0115)&(Y<-.004)&(Y>-.02)); ho=(np.hypot(abs(X)-.008,Y-.004)<.0055)|((abs(X)<.0022)&(abs(Y+.006)<.003))|((abs(abs(X)-.004)<.0009)&(Y<-.013)); 
    bn=lambda sg:(abs(X*.5+sg*Y*.86+.0)<.0035)&(abs(X*.86-sg*Y*.5)<.034); Yb=Y+.012; cb=((abs(X*.42+Yb)<.0036)|(abs(-X*.42+Yb)<.0036))&(abs(X)<.036); kn=(np.hypot(abs(X)-.036,abs(Yb)-.0165)<.0058)
    em=(sk&~ho)|((cb|kn)&~(np.hypot(X/1.12,Y-.006)<.022)&~((abs(X)<.014)&(Y<-.002)&(Y>-.0225))); h.paint((v>.47)&em,z=1,L=.97); h.paint((v>.02)&(v<.09),z=0); h.save()
    # 성직자 모자: 앞뒤가 솟은 높은 모자
    h=Acc('hat_priest'); r=.121; pk=(np.abs(np.cos(TH)))**1.3; rows=[ring(.135,r*.97),ring(.135,r)]
    for q in np.linspace(.15,1,9): y=.135+(.05+.155*pk)*q; rows.append(np.stack([np.sin(TH)*r*(1+.10*np.sin(q*2.2))*(1-.25*q*q),y,CZ+np.cos(TH)*r*1.08*(1-.52*q*q)],1))
    top=rows[-1]; rows+=[top*[.96,1,.9]+[0,-.002,CZ*.1],top*[.75,0,.25]+[0,.185,CZ*.75],np.tile([[0,.175,CZ]],(N_,1))]; h.rings(rows,0,1,out=(0,.1,CZ))
    for sg in(-1,1): u=np.linspace(-1,1,N_); h.rings([np.stack([sg*(.026+.012*t)+u*.014,.15-.2*t+0*u,CZ-.136-.03*np.sin(t*2)+0*u],1) for t in np.linspace(0,1,7)],.05,.1,out=(0,.1,0))
    t,v=h.grid(); h.paint((v>.025)&(v<.115),z=0); h.paint((abs(v-.03)<.008)|(abs(v-.115)<.006),z=1,L=.95); tp=.70; X=t*r; h.paint((v>tp-.03)&(v<tp+.0),z=1,L=.95); h.paint(v>tp+.01,L=.8); X2=np.minimum(abs(X),abs(abs(t)-pi)*r); h.paint((X2<.0048)&(v>.115)&(v<tp),z=1,L=.95); Y=(v-.33)*.36; rr=np.hypot(X2,Y); an=np.arctan2(Y,X2); h.paint((rr<.036)&(v>.115),z=-1,L=.95); h.paint(((rr<.014)|((rr>.017)&(rr<.032)&(np.cos(an*8)>.25)))&(v>.115),z=1,L=.97); h.save()
    # 닌자 머리띠: 쇠판과 뒤쪽 매듭
    h=Acc('hat_ninja'); r=.119; B=lambda y,k:ring(y,r+k)+np.stack([0*TH,.012*np.cos(TH),0*TH],1); h.rings([B(.098,-.005),B(.098,.0),B(.115,.0015),B(.132,0),B(.132,-.006)],0,.3,out=(0,.115,CZ))
    th=np.linspace(-.5,.5,N_); Q=lambda y,k:np.stack([np.sin(th)*(r+k),y+.012*np.cos(th),CZ+np.cos(th)*(r*1.08+k)],1); h.rings([Q(.0985,0),Q(.0985,.006),Q(.1315,.006),Q(.1315,0)],.34,.56,out=(0,.115,0))
    h.ball((0,.103,CZ-.138),.016,.58,.64,(1.2,1,.8)); u=np.linspace(-1,1,N_)
    for sg,l in((-1,.15),(1,.19)): h.rings([np.stack([sg*(.008+.055*t)+u*(.008+.009*t),.1-l*t+0*u,CZ-.142-.045*np.sin(t*2.2)+.004*np.sin(u*3)],1) for t in np.linspace(0,1,8)],.68 if sg<0 else .84,.82 if sg<0 else .98,out=(0,.05,0))
    t,v=h.grid(); h.paint(v<.66,z=0); h.paint(v>.66,z=0); m=(v>.33)&(v<.57); h.paint(m,z=2,L=.86); h.L[m]=(.8+.16*np.exp(-((t-.9)/.5)**2))[m]; e=np.minimum(np.minimum(v-.37,.53-v)*.2,(pi-abs(t))*.02); h.paint(m&(e<.003)&(e>.0015),mul=.6); X,Y=t/pi*.062,(v-.45)*.2; h.paint(m&(np.hypot(abs(X)-.052,Y)<.0028),L=.45); a=np.arctan2(Y,X); rr=np.hypot(X,Y); sh=(rr<.012*(.35+.65*abs(np.cos(a*2))**2.2))&(rr>.0028); h.paint(m&sh,L=.35); h.save()
    # 얼굴마다 맞추는 소품
    for i,k in enumerate(FACES):
        F=face(k); S=F['skin']; key=F['key']; I=F['iris']; I=I[I[:,0]>0].mean(0); ys=I[1]-.004
        # 안경
        h=Acc('glass_'+k,key); a=np.linspace(0,2*pi,29); 
        def zf(x,y): q=S[(abs(S[:,1]-y)<.016)&(S[:,2]>0)]; d=abs(q[:,0]-abs(x)*1.0); return q[np.argsort(d)[:6],2].max()
        sq=lambda c,p:np.sign(c)*abs(c)**p; cx=I[0]-.001; top_=.0215; bot=.0235; half=.0285
        zc=max(zf(cx,ys),zf(cx-.02,ys),I[2])+.0125; zl=lambda x:zc+.002-max(0,abs(x)-.02)**1.6*1.9
        for sg in(-1,1):
            P=[]
            for q in a: x=cx+half*sq(np.cos(q),.72); y=ys+(top_ if np.sin(q)>0 else bot)*sq(np.sin(q),.72); P.append([sg*x,y,zl(x)])
            h.tube(P,.0017,.02,.3,smooth=False,n=7); e=[sg*(cx+half+.0005),ys+.009,zl(cx+half)]; w=hullr(S,ys+.01,np.array([pi/2]),cz=.0,h=.012)[0]; h.tube([e,[sg*(w+.004),ys+.012,zl(cx+half)-.014],[sg*(w+.005),ys+.014,.03],[sg*(w+.004),ys+.012,-.005]],.0016,.32,.6,n=6)
        br=cx-half; h.tube([[-br,ys+.006,zl(br)],[0,ys+.0105,zl(br)+.0025],[br,ys+.006,zl(br)]],.0016,.62,.7,n=6); h.save(tex=i==0) if i else (h.save(False),h.tex('glass'))
        # 마이크
        h=Acc('mic_'+k,key); w=hullr(S,.05,np.array([pi/2]),cz=.0,h=.012)[0]; sx=1; R=lambda y,th,e:(lambda q:[np.sin(th)*(q+e),y,.01+np.cos(th)*(q+e)])(hullr(S,y,np.array([th]))[0]); h.ball((w+.012,.052,-.002),.014,.02,.2,(.55,1.25,1)); ps=[[w+.014,.045,.01],R(.03,1.15,.012),R(.012,.85,.0115),R(.002,.58,.0125)]; h.tube(ps,.0017,.25,.6,n=6); h.ball(ps[-1],.0068,.65,.85); h.tube([[w+.012,.06,-.002],[w+.018,.1,-.006],[w+.022,.13,-.01]],.002,.9,.98,n=6)
        if i==0: t,v=h.grid(); h.paint(v<.22,z=0); h.paint((v<.22)&(v>.1)&(v<.12),z=2); h.paint((v>.62)&(v<.88),z=1,L=.9); h.paint((v>.22)&(v<.62)|(v>.88),z=2,L=.9); h.tex('mic')
        h.save(False)
        # 복면: 콧등에서 턱 아래까지
        h=Acc('mask_'+k,key); n=N_; th=np.linspace(-1.95,1.95,n); ch=S[S[:,2]>.05][:,1].min(); rows=[]; y0=.029
        for y in np.r_[np.linspace(y0,ch+.008,9)]: yy=y+(.007*np.cos(th*.8)+.012*(abs(th)/1.95)**2 if 1 else 0)*np.clip((y-ch)/(y0-ch),0,1); r_=hullr(S,y,th,h=.007); r_=r_+.0055+.003*np.exp(-(th/.5)**2); rows.append(np.stack([np.sin(th)*r_,yy,.01+np.cos(th)*r_],1))
        l=rows[-1]; 
        for f,dy in((.97,.012),(.86,.021),(.68,.027),(.5,.034)): rows.append((l-[0,0,.01])*[f,1,f]+[0,-dy,.01])
        rows=[rows[0]*[.985,1,.985]]+rows; h.rings(rows,0,1,out=(0,0,-.02))
        if i==0: t,v=h.grid(); h.L[:]=.95-.07*np.clip(np.sin(v*26+np.cos(t*1.2)*5)-.3,0,1)-.05*np.exp(-(t/.05)**2)*(v<.7); h.paint(abs(v-.07)<.006,mul=.72); h.tex('mask')
        h.save(False)
    # 지팡이: 오른손에 쥔 채로. T자세 손 기준, 위쪽 = +z
    h=Acc('staff','vic','rightHand'); c=np.array([-.078,-.024,.012]); h.tube([c+[0,0,z] for z in(-.95,-.5,-.1,.3,.52)],.0115,.02,.5,n=10,smooth=False); h.ball(c+[0,0,-.955],.017,.52,.55); h.ball(c+[0,0,.53],.02,.55,.6); a=np.linspace(0,2*pi,33); h.tube([c+[0,np.sin(q)*.062,.61+.062*np.cos(q)*-1] for q in a],.0095,.61,.72,smooth=False); h.ball(c+[0,0,.61],.031,.73,.83)
    for q in range(8): a0=q*pi/4; d=np.array([0,np.sin(a0),np.cos(a0)]); h.tube([c+[0,0,.61]+d*.066,c+[0,0,.61]+d*(.108 if q%2==0 else .09)],np.array([.0085,.001]),.85,.95,n=6,smooth=False)
    t,v=h.grid(); h.L[v<.5]=(.95-.05*np.cos(t*3+v*30))[v<.5]; h.paint((v>.51)&(v<.72)|(v>.84),z=0); h.paint((v>.725)&(v<.84),z=1); h.L[(v>.725)&(v<.84)]=(.85+.14*np.cos(t-1)*np.sin((v-.73)*31))[(v>.725)&(v<.84)]; h.paint((v>.36)&(v<.4),z=0,L=.95); h.save()
if __name__=='__main__': make()
