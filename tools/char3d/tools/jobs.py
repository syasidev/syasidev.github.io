# 직업 의상 (2027-01-01): 몸에서 옷을 재단한다. python3 jobs.py <모델 폴더> <나갈 폴더>  (build.py를 먼저 돌리고 이어서 더한다)
import contextlib
with contextlib.redirect_stdout(io.StringIO()) if 0 else contextlib.nullcontext(): from build import *
import build as BB
pi=np.pi; sst=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
T_,A_,E_,O_=(0,0,1,.5),(0,.5,.7,.25),(.7,.5,.3,.25),(0,.75,1,.25)
DIL=('teacher','attendant','navy','idol','pirate','ninja','priest','school','pleats','bandage','swim','skate','santa'); LONG=('mage','priest')  # 치마 뼈를 쓰는 긴 옷
def unit(N): return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def vnorm(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N
class Body:
    def __init__(s,sex):
        s.sex=sex; s.key='vic' if sex=='f' else 'hsm'; m=s.m=L[s.key]; me,jn=m.mesh('Body'); P,N,U,J,W,IX=[],[],[],[],[],[]; b=0
        up=lambda n:m.hb['hips'] if n is None else n if n in m.nh else up(m.par.get(n))
        hj=np.array([up(n) for n in jn])
        for p in me['primitives']:
            if 'SKIN' not in m.mat(p): continue
            a=p['attributes']; ix=m.acc(p['indices']).ravel().astype(int); u,inv=np.unique(ix,return_inverse=True); P.append(m.acc(a['POSITION'])[u]*m.flip); N.append(m.acc(a['NORMAL'])[u]*m.flip); U.append(m.acc(a['TEXCOORD_0'])[u]); J.append(hj[m.acc(a['JOINTS_0'])[u].astype(int)]); W.append(m.acc(a['WEIGHTS_0'])[u].astype(float)); IX.append(inv.ravel()+b); b+=len(u)
        s.P,s.N,s.U,s.J,s.W,s.IX=[np.concatenate(x).astype(float if k not in(3,5) else int) for k,x in enumerate((P,N,U,J,W,IX))]
        w=lambda n:m.wp(m.hb[n]); s.w=w; s.hy,s.ny,s.hd=w('hips')[1],w('neck')[1],w('head')[1]; s.sh=w('leftUpperArm'); s.el=w('leftLowerArm'); s.wr=w('leftHand'); s.leg=w('leftUpperLeg'); s.kn=w('leftLowerLeg'); s.an=w('leftFoot')
        arm=(s.U[:,0]<.245)|(s.U[:,0]>.755); s.tor=(~arm)&(s.U[:,1]<.5)&(s.P[:,1]>s.hy-.2); s.trunk=s.tor|((abs(s.P[:,0])<.2)&(s.P[:,1]<s.hy+.05)); s.H={}; s.cz=w('spine')[2]-.005
    def hull(s,y): # 높이 y에서 몸 둘레의 볼록 껍질 반지름 (72방향)
        k=round(y/.01)
        if k in s.H: return s.H[k]
        y=k*.01; q=s.P[s.trunk&(abs(s.P[:,1]-y)<.016)&(abs(s.P[:,0])<.2)][:,[0,2]]-[0,s.cz]; th=np.arange(72)/72*2*pi-pi; D=np.stack([np.sin(th),np.cos(th)],1)
        if len(q)<4: return s.hull(y+.01)
        h=(q@D.T).max(0); c=np.cos(th[:,None]-th[None]); r=np.where(c>.05,h[None]/np.maximum(c,.05),9).min(1); s.H[k]=r; return r
    def rad(s,y,th): # 배열
        y=np.asarray(y,float); a=np.floor(y/.01); f=y/.01-a; x=(np.asarray(th)+pi)/(2*pi)*72; i=np.floor(x).astype(int)%72; g=x-np.floor(x); R=lambda yy:np.array([(lambda h:h[i[q]]*(1-g[q])+h[(i[q]+1)%72]*g[q])(s.hull(v*.01)) for q,v in enumerate(yy)]); return R(a)*(1-f)+R(a+1)*f
    def near(s,P,mask=None,k=10):
        sel=np.where(s.trunk|True if mask is None else mask)[0]; Q=s.P[sel]; J=np.zeros((len(P),4),int); W=np.zeros((len(P),4))
        for i,p in enumerate(P):
            d=((Q-p)**2).sum(1); o=np.argpartition(d,k)[:k]; a=1/(d[o]+1e-4); w={}
            for q,f in zip(o,a):
                for j,x in zip(s.J[sel[q]],s.W[sel[q]]):
                    if x: w[int(j)]=w.get(int(j),0)+x*f
            w=sorted(w.items(),key=lambda e:-e[1])[:4]; w+=[(w[0][0],0)]*(4-len(w)); z=sum(e[1] for e in w); J[i]=[e[0] for e in w]; W[i]=[e[1]/z for e in w]
        return J,W
BD={x:Body(x) for x in 'fm'}
class G:
    """옷 한 벌(한 성별). soup: [무리, 구역, P,N,U,J,W,T]"""
    def __init__(s,name,sex,S=2048): s.name,s.b,s.S=name,BD[sex],S; s.sex=sex; s.soup=[]; s.cell=0; s.cells=[]; s.edge=[]; s.L=np.full((S,S),.95); s.Z=np.zeros((S,S,3)); s.A=np.ones((S,S)); s.pos=None
    def add(s,grp,reg,P,N,U,J,W,T): s.soup.append([grp,reg,np.asarray(P,float),unit(np.asarray(N,float)),np.asarray(U,float),J,W,np.asarray(T,int).reshape(-1,3)])
    def uv(s,rect,u,v): return np.stack([rect[0]+(.006+.988*np.clip(u,0,1))*rect[2],rect[1]+(.006+.988*np.clip(v,0,1))*rect[3]],1)
    # 윗도리: 몸통과 팔. to/ao 띄우는 거리, hull 볼록하게, box 허리를 펴는 정도
    def top(s,to,ao,hull=.8,box=.3,cuff=None,bot=None,neck=0,cut=None,it=5,droop=0,arms=True):
        b=s.b; C=(b.U[b.IX.reshape(-1,3)].mean(1)); F=b.IX.reshape(-1,3); pc=b.P[F].mean(1); arm=((C[:,0]<.24)|(C[:,0]>.76))&(C[:,1]<.492); tor=(C[:,0]>=.24)&(C[:,0]<=.76)&(C[:,1]<.5)&(pc[:,1]>b.hy-.16)&(abs(pc[:,0])<.25); F=F[arm|tor]; isA=arm[arm|tor]
        ids=np.unique(F); mp=np.zeros(len(b.P),int); P=b.P[ids]; _,v=np.unique(np.round(P,4),axis=0,return_inverse=True); v=v.ravel(); mp[ids]=v; T=mp[F]; n=v.max()+1; first=np.zeros(n,int); first[v]=ids; P0=b.P[first]; N0=np.zeros((n,3)); np.add.at(N0,v,b.N[ids]); N0=unit(N0); J,W=b.J[first],b.W[first]
        ax=abs(P0[:,0]); x=b.sh[0]; f=np.clip((ax-x)/(b.wr[0]-x),0,1); cy=b.sh[1]+(b.wr[1]-b.sh[1])*f; cz=b.sh[2]+(b.wr[2]-b.sh[2])*f; R=np.stack([0*ax,P0[:,1]-cy,P0[:,2]-cz],1); rl=np.linalg.norm(R,axis=1); g=sst(x+.01,x+.07,ax); rr=.032 if s.sex=='f' else .04
        Av=np.zeros(n,bool); Av[np.unique(T[isA])]=True; Q=P0+N0*to
        aof=ao if callable(ao) else (lambda q:ao+0*q)
        qa=P0+unit(R)*(aof(f)+np.maximum(rr*(1-.2*f)-rl,0)*.7)[:,None]; qa[:,1]-=(droop(f) if callable(droop) else droop)*np.where(R[:,1]<0,1,.35); Q=np.where((Av*g)[:,None]>0,Q*(1-(Av*g)[:,None])+qa*(Av*g)[:,None],Q)
        # 몸통을 볼록하게
        low=sst(b.sh[1]-.03,b.sh[1]-.10,P0[:,1])*(~Av); th=np.arctan2(Q[:,0],Q[:,2]-b.cz); i=np.where(low>0)[0]
        if len(i): 
            r=b.rad(P0[i,1],th[i]); ycs=b.sh[1]-.12; yh=b.hy-.04; rc=b.rad(np.full(len(i),ycs),th[i]); rh=b.rad(np.full(len(i),yh),th[i]); tt=np.clip((P0[i,1]-yh)/(ycs-yh),0,1); r=np.maximum(r,(rh*(1-tt)+rc*tt)*box+r*(1-box))+to; r0=np.hypot(Q[i,0],Q[i,2]-b.cz); k=low[i]*hull; r2=r0*(1-k)+np.maximum(r,r0*.9)*k; Q[i,0]=np.sin(th[i])*r2; Q[i,2]=b.cz+np.cos(th[i])*r2
        E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); dg=np.maximum(np.bincount(E[:,0],minlength=n),1)
        for _ in range(it):
            Q=Q*.5+.5*np.stack([np.bincount(E[:,0],Q[E[:,1],k],n)/dg for k in range(3)],1); e=((Q-P0)*N0).sum(1); Q+=N0*np.maximum(.005-e,0)[:,None]
        N=vnorm(Q,T); N=unit(N)
        if (N*N0).sum()<0: T=T[:,::-1]; N=-N
        for _ in range(5): N=unit(N*.5+.5*np.stack([np.bincount(E[:,0],N[E[:,1],k],n)/dg for k in range(3)],1))
        s.yt=b.ny+.05; s.yb=b.hy-.12; s.Q,s.Nq=Q,N
        for reg,sel in(('T',~isA),('A',isA)):
            if reg=='A' and not arms: continue
            t=T[sel]; 
            if reg=='T': th=np.arctan2(Q[:,0],Q[:,2]-b.cz); u=.5+th/(2*pi); vv=(s.yt-Q[:,1])/(s.yt-s.yb)
            else: ph=np.arctan2(Q[:,2]-b.sh[2],Q[:,1]-cy+(.02 if droop else 0)); u=(abs(Q[:,0])-x+.03)/(b.wr[0]-x+.05); vv=.5+ph/(2*pi)
            s.seam(reg,t,Q,N,u,vv,J,W)
        if cut is None: cut=[]
        d=list(cut)
        if cuff: d.append(lambda p:cuff-abs(p[:,0]))
        if bot is not None: d.append(lambda p:p[:,1]-bot)
        d.append(lambda p:b.ny+.004+neck-p[:,1]+np.minimum(0,-(p[:,2]-b.cz)*.35)+np.maximum(0,abs(p[:,0])-.055)*4)
        for f_ in d: s.cutall(f_)
    def seam(s,reg,t,Q,N,u,v,J,W,grp='top'): # 둘레가 이어지는 곳(0과 1)을 갈라 준다
        w=u if reg=='T' else v; c=w[t]; wide=(c.max(1)-c.min(1))>.5; key=t*2+((c<.5)&wide[:,None]); k,inv=np.unique(key,return_inverse=True); o=k//2; hi=(k%2)==1; uu,vv=u[o].copy(),v[o].copy()
        if reg=='T': uu[hi]=1
        else: vv[hi]=1
        s.add(grp,reg,Q[o],N[o],s.uv(T_ if reg=='T' else A_,uu,vv),J[o],W[o],inv.reshape(-1,3))
    def cutall(s,f,regs='TA',grp='top'):
        for q in s.soup:
            if q[0]==grp and q[1] in regs: q[2],q[3],q[4],q[5],q[6],ix=clip(*q[2:7],q[7].ravel(),f); q[7]=ix.reshape(-1,3)
    # 얹은 조각: 겉면에서 f>=0 인 곳만 오려 off만큼 띄운다
    def patch(s,fs,off=.004,regs='T',front=1,src='top',uvf=None,reg='p'):
        for q in [q for q in s.soup if q[0]==src and q[1] in regs]:
            a=[x.copy() for x in q[2:7]]; t=q[7]
            if front: t=t[(a[1][t].mean(1)[:,2]*front>-.15)]
            ok=True
            for f in fs:
                if not len(t) or not (f(a[0])[t]>0).any(): ok=False; break
                *a,ix=clip(*a,t.ravel(),f); t=ix.reshape(-1,3)
            if ok and len(t): N=unit(a[1]); s.add(src,reg,a[0]+N*(off(a[0])[:,None] if callable(off) else off),N,a[2] if uvf is None else uvf(a[0]),a[3],a[4],t)
    def poly(s,pts): # 앞에서 본 볼록 다각형 (x, y) → 반평면들
        p=np.array(pts,float); c=p.mean(0); o=[]
        for i in range(len(p)):
            a,b=p[i],p[(i+1)%len(p)]; n=np.array([-(b-a)[1],(b-a)[0]]); n=n/np.linalg.norm(n); n=n if n@(c-a)>0 else -n; o.append(lambda q,a=a,n=n:(q[:,0]-a[0])*n[0]+(q[:,1]-a[1])*n[1])
        return o
    # 아랫자락: 허리에서 늘어지는 통. gap 앞을 튼 각(라디안, 아래로 갈수록 gap2), arc 앞쪽만 남길 각
    def low(s,y0,y1,off,flare=0,gap=0,gap2=None,arc=None,nt=60,nr=10,box=.0,hang=1,z=0,grp='low',wave=0,hem=None):
        b=s.b; gap2=gap if gap2 is None else gap2; ys=np.linspace(y0,y1,nr+1) if not hem else np.r_[np.linspace(y0,y1+hem[0],nr-3),np.linspace(y1+hem[0],y1,5)[1:]]; P=[];U=[]; full=not gap and not arc; prev=None
        for k,y in enumerate(ys):
            t=k/nr if not hem else (y0-y)/(y0-y1); tv=t if not hem else (t/((y0-y1-hem[0])/(y0-y1))*(1-hem[1]) if y>y1+hem[0]-1e-6 else 1-hem[1]*(y-y1)/hem[0]) # hem: 밑단에 그림 자리를 더 준다
            if arc: th=np.linspace(-arc,arc,nt+1)
            else: g=gap+(gap2-gap)*t; th=np.linspace(g,2*pi-g,nt+1) if not full else np.linspace(-pi,pi,nt+1)
            tw=(th+pi)%(2*pi)-pi; r=b.rad(np.full(len(th),max(y,b.hy-.14)),tw)
            if prev is not None and hang: r=np.maximum(r,prev)
            prev=r; rr=r+off+flare*t**1.15*(1+wave*np.cos(th*9)); P.append(np.stack([np.sin(th)*rr,np.full(len(th),y),b.cz+z+np.cos(th)*rr],1)); uu=th/(2*pi) if not arc else .5+th/(2*pi)
            if full: uu=np.linspace(0,1,nt+1)
            U.append(np.stack([uu,np.full(len(th),tv)],1))
        s.grid(grp,'O',P,U,O_,b.tor)
    def grid(s,grp,reg,P,U,rect,mask=None,out=None,JW=None,flip=False):
        r,c=len(P),len(P[0]); P=np.concatenate(P); U=np.concatenate(U); i=np.arange((r-1)*c).reshape(r-1,c)[:,:-1].ravel(); T=np.concatenate([np.stack([i,i+c,i+1],1),np.stack([i+1,i+c,i+c+1],1)]); _,v=np.unique(np.round(P,5),axis=0,return_inverse=True); v=v.ravel(); Pw=np.zeros((v.max()+1,3)); Pw[v]=P; N=vnorm(Pw,v[T])[v]
        ce=P.mean(0) if out is None else np.asarray(out); sgn=(N*(P-ce)).sum()
        if (sgn<0)!=flip: T=T[:,::-1]; N=-N
        J,W=JW if JW else s.b.near(P,mask); s.add(grp,reg,P,N,s.uv(rect,U[:,0],U[:,1]),J,W,T)
    def newcell(s,L=.95,z=None): # 따로 만든 조각의 색 칸 (5×4)
        i=s.cell; s.cell+=1; assert i<20; x,y=i%5,i//5; r=(E_[0]+(x+.06)*E_[2]/5,E_[1]+(y+.06)*E_[3]/4,E_[2]/5*.88,E_[3]/4*.88); S=s.S; a=(slice(int((E_[1]+y*E_[3]/4)*S),int((E_[1]+(y+1)*E_[3]/4)*S)),slice(int((E_[0]+x*E_[2]/5)*S),int((E_[0]+(x+1)*E_[2]/5)*S))); s.cells.append((a,L,z)); return r
    # 깃: 목 둘레에 세웠다 접는다
    def collar(s,h=.03,fall=.045,out=.016,gap=.16,pt=.03,r=None,L=.95,z=None,up=False,dy=0,grp='top',back=1):
        b=s.b; c=b.w('neck'); rect=s.newcell(L,z); n=41; th=np.linspace(gap,2*pi-gap,n); tw=(th+pi)%(2*pi)-pi; fr=(1+np.cos(tw))/2; rx,rz=(r or ((.05,.05) if s.sex=='f' else (.062,.06))); yb=b.ny+.012-.042*fr+dy; cz=c[2]+.004; e=np.exp(-((abs(tw)-gap)/.45)**2)
        def row(k,y): return np.stack([np.sin(th)*(rx+k),y,cz+np.cos(th)*(rz+k)+.006*fr],1)
        R=[row(.006,yb-.012),row(.001,yb+h*.55),row(.004,yb+h)]
        if not up: R+=[row(.011,yb+h*.9),row(.011+out*.6,yb+h-fall*.55),row(.011+out,yb+h-fall-pt*e)]
        if not up: # 접힌 깃: 옷 겉면을 따라 조금씩 내려간다
            R=R[:3]; q=R[2]; tot=(fall+pt*e)*np.where(abs(tw)>1.9,back,1); out_=np.stack([np.sin(th),0*th,np.cos(th)],1); nr=9
            for k in range(nr):
                f=.9 if k==0 else .30+out*6; d=out_*f-np.array([0,1,0])*(.1 if k==0 else 1); d/=np.linalg.norm(d,axis=1,keepdims=True); p=q+d*(tot/nr)[:,None]; p=s.drape(p,.003+.0045*min(1,k/4)); v=p-q; q=q+v*(tot/nr/np.maximum(np.linalg.norm(v,axis=1),1e-6))[:,None]; R.append(q)
        else: R[0]=R[0]-[0,.012,0]
        U=[np.stack([np.linspace(0,1,n),np.full(n,k/(len(R)-1))],1) for k in range(len(R))]; s.edge.append((s.cell-1,up)); s.grid(grp,'E',R,U,rect,b.tor,out=(0,b.ny-.2,cz))
    def drape(s,P,off): # 옷 겉면보다 안쪽이면 바깥으로 민다
        P=P.copy(); m=abs(s.Q[:,0])<.2; Q,N=s.Q[m],s.Nq[m]
        for _ in range(4):
            d=((P[:,None]-Q[None])**2).sum(2); o=np.argsort(d,1)[:,:5]; w=1/(np.take_along_axis(d,o,1)+2e-5); w/=w.sum(1,keepdims=True); nn=unit((N[o]*w[...,None]).sum(1)); h=(((P[:,None]-Q[o])*N[o]).sum(2)*w).sum(1); P+=nn*np.maximum(off-h,0)[:,None]
        return P
    def band(s,y0,y1,off,L=.95,z=None,grp='top',tilt=0): # 허리띠
        b=s.b; rect=s.newcell(L,z); th=np.linspace(-pi,pi,61); ym=(y0+y1)/2; r=np.maximum(b.rad(np.full(61,ym),th),b.rad(np.full(61,ym-.02),th)); P=[];U=[]
        for k,(y,o) in enumerate(((y0,off-.004),(y0-.001,off),(y1+.001,off),(y1,off-.004))): P.append(np.stack([np.sin(th)*(r+o),np.full(61,y),b.cz+np.cos(th)*(r+o)],1)); U.append(np.stack([np.linspace(0,1,61),np.full(61,k/3)],1))
        s.grid(grp,'E',P,U,rect,b.tor); return r
    def front(s,x,y,off=0): # 겉면 앞쪽의 점
        P=np.concatenate([q[2] for q in s.soup if q[0]=='top' and q[1]=='T']); P=P[P[:,2]>s.b.cz-.01]; d=(P[:,0]-x)**2+(P[:,1]-y)**2; o=np.argsort(d)[:6]; w=1/(d[o]+1e-5); return np.array([x,y,(P[o,2]*w).sum()/w.sum()+off])
    def box(s,c,sz,L=.95,z=None,rot=0,grp='top',JW=None,bev=.25): # 둥근 네모 덩어리
        rect=s.newcell(L,z); n=17; a=np.linspace(0,2*pi,n); sx,sy,sz_=np.array(sz)/2; sq=lambda t:np.sign(t)*abs(t)**.35; P=[];U=[]
        for k,(f,d) in enumerate(((1,-1),(1,.4),(1-bev,1),(0,1))):
            x,y=sq(np.cos(a))*sx*f,sq(np.sin(a))*sy*f; P.append(np.stack([c[0]+x*np.cos(rot)-y*np.sin(rot),c[1]+x*np.sin(rot)+y*np.cos(rot),np.full(n,c[2]+d*sz_)],1)); U.append(np.stack([a/(2*pi),np.full(n,k/3)],1))
        s.grid(grp,'E',P,U,rect,s.b.tor,out=(c[0],c[1],c[2]-sz_),JW=JW)
    def tube(s,pts,r,L=.95,z=None,grp='top',n=8,mask=None):
        rect=s.newcell(L,z); p=np.array(pts,float); q=[]
        for i in range(len(p)-1): # 캣멀롬
            a,b_,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
            for t in np.arange(5)/5: q.append(.5*(2*b_+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3))
        q=np.array(q+[p[-1]]); tg=unit(np.gradient(q,axis=0)); nm=np.cross(tg,[0,0,1.]); nm=unit(np.where(np.linalg.norm(nm,axis=1,keepdims=True)<.1,np.cross(tg,[1.,0,0]),nm)); bn=np.cross(tg,nm); a=np.linspace(0,2*pi,n+1); P=[x+(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v)*r for x,u,v in zip(q,nm,bn)]; U=[np.stack([a/(2*pi),np.full(n+1,k/(len(P)-1))],1) for k in range(len(P))]
        # 법선은 중심선에서 바깥으로
        R=len(P); P=np.concatenate(P); U=np.concatenate(U); N=unit(P-np.repeat(q,n+1,0)); c=n+1; i=np.arange((R-1)*c).reshape(R-1,c)[:,:-1].ravel(); T=np.concatenate([np.stack([i,i+c,i+1],1),np.stack([i+1,i+c,i+c+1],1)]); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
        if (fn*N[T[:,0]]).sum()<0: T=T[:,::-1]
        J,W=s.b.near(P,mask); s.add(grp,'E',P,N,s.uv(rect,U[:,0],U[:,1]),J,W,T)
    # ---- 그림 ----
    def bake(s):
        S=s.S; s.pos=np.zeros((S,S,3)); s.reg=np.zeros((S,S),'U1')
        for grp,reg,P,N,U,J,W,T in s.soup:
            if reg not in 'TAOS': continue
            for f in T:
                tri=U[f]*S; lo=np.floor(tri.min(0)-2).astype(int).clip(0,S-1); hi=np.ceil(tri.max(0)+2).astype(int).clip(0,S-1); y,x=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; (ax,ay),(bx,by),(cx,cy)=tri; d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
                if abs(d)<1e-6: continue
                a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d; b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d; c=1-a-b; m=(a>-.15)&(b>-.15)&(c>-.15); q=(a[...,None]*P[f[0]]+b[...,None]*P[f[1]]+c[...,None]*P[f[2]]); sl=(slice(lo[1],hi[1]+1),slice(lo[0],hi[0]+1)); new=m&((s.reg[sl]=='')|((a>=0)&(b>=0)&(c>=0))); s.pos[sl][new]=q[new]; s.reg[sl][new]=reg
        
        s.X,s.Y,s.Zp=s.pos[...,0],s.pos[...,1],s.pos[...,2]; s.F=s.Zp>s.b.cz
        for a,Lc,z in s.cells:
            if a is not None: s.L[a]=Lc; s.Z[a]=0 if not isinstance(z,int) else np.eye(3)[z]
        for i,up in s.edge: # 깃 가장자리 박음선
            a=s.cells[i][0]; h,w=s.L[a].shape; v,u=np.mgrid[0:h,0:w]; u=(u/w-.06)/.88; v=(v/h-.06)/.88; m=(u<.012)|(u>.988) if up else ((v>.955)|(((u<.014)|(u>.986))&(v>.25))); s.L[a]=np.where(m,s.L[a]*.5,s.L[a])
    def paint(s,reg,mask,z=None,L=None,mul=None):
        m=np.isin(s.reg,list(reg))&mask
        if L is not None: s.L[m]=L
        if z is not None: s.Z[m]=0 if z<0 else np.eye(3)[z]
        if mul is not None: s.L[m]*=mul
    def line(s,reg,d,w=.0018,mul=.55,mask=True): s.paint(reg,(abs(d)<w)&mask,mul=mul)
    def seg(s,reg,a,b,w=.0018,mul=.55,front=True,mir=True):
        X=abs(s.X) if mir else s.X; a,b=np.array(a),np.array(b); d=b-a; t=np.clip(((X-a[0])*d[0]+(s.Y-a[1])*d[1])/(d@d),0,1); s.paint(reg,(np.hypot(X-a[0]-t*d[0],s.Y-a[1]-t*d[1])<w)&(s.F==front),mul=mul)
    def dot(s,reg,x,y,r,z=None,L=None,mir=False,front=True):
        X=abs(s.X) if mir else s.X; d=np.hypot(X-x,s.Y-y); s.paint(reg,(d<r*1.25)&(s.F==front),mul=.6); s.paint(reg,(d<r)&(s.F==front),z=z,L=.95 if L is None else L)
    def folds(s,k=1,seed=1): # 옷 주름: 한쪽은 또렷, 한쪽은 번지게
        rng=np.random.default_rng(seed); b=s.b; M=np.ones((s.S,s.S)); ax=abs(s.X)
        def cr(reg,p,q,w,dp):
            d=np.array(q)-np.array(p); n=np.array([-d[1],d[0]])/np.hypot(*d); px=(ax if reg=='A' else s.X)-p[0]; py=(s.Zp*0+(s.Y if reg!='A' else np.where(s.Zp>b.sh[2],1,-1)*(s.Y-b.sh[1])))-p[1]; t=(px*d[0]+py*d[1])/(d@d); e=px*n[0]+py*n[1]-.006*np.sin(np.clip(t,0,1)*pi); f=np.clip(1-np.maximum(abs(t-.5)-.5,0)*4,0,1)*np.sin(np.clip(t,0.02,.98)*pi)**.5; v=np.where(e>0,np.clip(1-e/w,0,1)**1.5,np.clip(1+e/(w*.25),0,1))*f*(t>0)*(t<1); m=s.reg==reg; M[m]=np.minimum(M[m],(1-dp*v)[m])
        ex=b.el[0]
        for i in range(5): x=ex+rng.uniform(-.06,.05); cr('A',(x,-.05),(x+rng.uniform(-.04,.04),.05),.018,.2*k)
        for i in range(3): x=b.sh[0]+.03+i*.03; cr('A',(x,-.05),(x+.05,.03),.016,.16*k)
        for sg in(-1,1):
            for i in range(3): cr('T',(sg*(b.sh[0]+.01),b.sh[1]-.07-.02*i),(sg*(.03+.012*i),b.sh[1]-.13-.045*i),.016,.16*k)
            for i in range(3): y=b.hy+.05+.035*i; cr('T',(sg*.13,y+.015),(sg*.03,y-.01+rng.uniform(-.01,.01)),.014,.15*k)
        m=s.reg=='O'
        if m.any():
            th=np.arctan2(s.X,s.Zp-b.cz); v=(s.Y-s.Y[m].min())/max(1e-6,np.ptp(s.Y[m])); q=.5+.5*np.sin(th*11+1.3*np.sin(th*2.3)); M[m]=(1-.17*k*np.clip(q*2-1,0,1)*(1-v)**.6)[m]
        s.L*=M
    def legs(s,q): # 아랫자락이 허벅지를 따라 움직이게 (앉으면 무릎 위에 얹힌다)
        b=s.b; jn={v:kk for kk,v in b.m.nh.items()}; n=len(q[2]); J=np.zeros((n,4),int); W=np.zeros((n,4)); J[:]=[jn['hips'],jn['leftUpperLeg'],jn['rightUpperLeg'],jn['hips']]; x,y=q[2][:,0],q[2][:,1]; t=sst(b.hy+.01,b.hy-.13,y); l=sst(-.075,.075,x); W[:,0]=1-t; W[:,1]=t*l; W[:,2]=t*(1-l); q[5],q[6]=J,W
    def strip(s,pts,w,L=.95,z=None,grp='top',ax=(1,0,0),thin=.004,off=None,JW=None,mask=None,out=None): # 띠·끈: 점들을 따라가는 좁은 판
        rect=s.newcell(L,z); p=np.array(pts,float); n=7; u=np.linspace(-1,1,n); w=np.broadcast_to(np.asarray(w,float),(len(p),)); ax=np.broadcast_to(np.asarray(ax,float),(len(p),3)); R=[]; U=[]
        for i in range(len(p)):
            q=p[i]+np.outer(u*w[i],ax[i]); q=q if off is None else s.drape(q,off); R.append(q); U.append(np.stack([(u+1)/2,np.full(n,i/(len(p)-1))],1))
        s.grid(grp,'E',R,U,rect,s.b.tor if mask is None else mask,out=(0,p[:,1].mean(),s.b.cz) if out is None else out,JW=JW); return s.cells[-1][0]
    def celluv(s,a): h,w=s.L[a].shape; v,u=np.mgrid[0:h,0:w]; return (u/w-.06)/.88,(v/h-.06)/.88
    def glove(s,x0,off=.003,grp='top',L=.95,z=None): # 장갑: 손 살갗을 그대로 띄운다
        b=s.b; F=b.IX.reshape(-1,3); m=(abs(b.P[F][:,:,0]).min(1)>x0-.03)&(b.P[F][:,:,1].min(1)>1); F=F[m]; ids,inv=np.unique(F,return_inverse=True); P,N,J,W=b.P[ids],b.N[ids],b.J[ids],b.W[ids]; r=s.newcell(L,z); a=(abs(P[:,0])-x0)/(abs(P[:,0]).max()-x0); q=[P+unit(N)*off,N,s.uv(r,np.clip(.5+(P[:,2]-b.sh[2])*4,0,1),a),J,W]; *q,ix=clip(*q,inv.ravel(),lambda p:abs(p[:,0])-x0); s.add(grp,'E',*q,ix)
    def save(s,suffix=''):
        for q in s.soup:
            if q[0] in('low','ap','tight','frill') and s.name not in LONG: s.legs(q)
        if s.reg is not None and s.name in DIL: # 그림 가장자리를 바깥으로 번지게 (이음새에 바탕색이 비치지 않게)
            f=s.reg!=''; f[int(E_[1]*s.S):int((E_[1]+E_[3])*s.S),int(E_[0]*s.S):]=True
            for _ in range(24 if s.name in ('school','pleats','bandage','swim','skate','santa') else 8):
                for d in((0,1),(0,-1),(1,1),(1,-1)): g=np.roll(f,d[1],d[0])&~f; s.L[g]=np.roll(s.L,d[1],d[0])[g]; s.Z[g]=np.roll(s.Z,d[1],d[0])[g]; f|=g
        n='j_%s_%s%s'%(s.name,s.sex,suffix); R=lambda a,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((q,q),Image.LANCZOS); g=np.dstack([s.L]*3); R(g if s.A.min()==1 else np.dstack([g,s.A]),1024).save('%s/%s.webp'%(OUT,n),quality=84,method=6); R(s.Z,512).save('%s/%s_z.webp'%(OUT,n),quality=88,method=6)
        for grp in sorted({q[0] for q in s.soup}):
            l=[q for q in s.soup if q[0]==grp]; o=0; T=[]
            for q in l: T.append(q[7]+o); o+=len(q[2])
            P,N,U,J,W=[np.concatenate([q[k] for q in l]) for k in range(2,7)]; ix=np.concatenate(T).ravel(); nm='j_%s_%s_%s'%(s.name,grp,s.sex); emit(s.b.m,nm,s.b.key,P,N,U,J,W,ix,skirt=(grp=='low' and s.name in LONG) or grp=='long')
def emit(m,nm,key,P,N,U,J,W,ix,skirt=False):
    Gq=[['cloth',0,len(ix)]]
    if skirt: packskirt(nm,key,P,N,U,J,W,ix,Gq); return
    J=np.where(W>0,J,J[:,:1]); hum=sorted({int(x) for x in np.unique(J[W>0])}); lut=np.zeros(max(hum)+1,int)
    for i,b in enumerate(hum): lut[b]=i
    write(nm,key,P,N,U,lut[J],W,ix,Gq,[m.nh[b] for b in hum],[])
