# 직업 의상 8벌의 본: python3 jobs2.py <모델 폴더> <나갈 폴더>
from jobs import *
def vcut(b,top,bot,yb,low=0): # 앞트임: 목에서 top, yb(단추)에서 bot
    return lambda p:np.where(p[:,2]<b.cz+.0,1,abs(p[:,0])-np.where(p[:,1]>yb,bot+(top-bot)*np.clip((p[:,1]-yb)/(b.ny-.03-yb),0,1)**.9,bot+low*(yb-p[:,1])))
def under(f,g): return lambda p:np.minimum(f(p),g(p))
M=lambda s:1 if s=='f' else 1.16   # 남자는 가로 치수를 조금 크게
def doctor(x):
    g=G('doctor',x); b=g.b; k=M(x); yb=b.hy+.17; cut=vcut(b,.062*k,.022,yb,.05)
    g.top(.03,.017,hull=1,box=.75,cuff=b.wr[0]-.03,cut=[cut],it=6)
    g.low(b.hy+.022,b.kn[1]+.05,.034,flare=.035,gap=.2,gap2=.34,nr=14)
    lap=g.poly([(.03*k,b.ny-.01),(.105*k,b.ny-.055),(.10*k,b.ny-.10),(.02,yb+.01),(-.01,yb+.03)]); L2=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
    g.patch(L2(lap),.006); g.collar(h=.03,fall=.05,out=.02,gap=.55,pt=.02,r=(.062*k,.06))
    g.patch(L2(g.poly([(.052*k,b.hy+.062),(.125*k,b.hy+.057),(.125*k,b.hy+.037),(.052*k,b.hy+.042)])),.005)
    # 청진기
    f=lambda sg,y:g.front(sg*(.066*k if y>b.ny-.08 else .07*k),y,.02); c=b.w('neck'); r=.078*k
    pts=[f(-1,b.ny-.24),f(-1,b.ny-.17),f(-1,b.ny-.1),[-.068*k,b.ny-.03,c[2]+.055],[-r*.95,b.ny+.025,c[2]-.01],[-r*.55,b.ny+.045,c[2]-.07],[0,b.ny+.045,c[2]-.088],[r*.55,b.ny+.045,c[2]-.07],[r*.95,b.ny+.025,c[2]-.01],[.068*k,b.ny-.03,c[2]+.055],f(1,b.ny-.1),f(1,b.ny-.17)]
    g.tube(pts,.0062,L=.24); e=f(-1,b.ny-.255); g.box(e+[0,0,.004],(.034,.034,.014),z=2,L=.95)
    g.bake(); g.folds(.9,2)
    ew=abs(g.X); g.seg('T',(.03*k,b.ny-.03),(.105*k,b.ny-.055)); g.seg('T',(.105*k,b.ny-.055),(.10*k,b.ny-.10)); g.seg('T',(.10*k,b.ny-.10),(.02,yb+.01)); g.seg('T',(.083*k,b.ny-.075),(.10*k,b.ny-.10),.0016)
    for i in range(3): g.dot('T',.033+.004*i,yb-.02-.07*i,.0068,L=.8)
    for a,c_ in(((.052*k,b.hy+.042),(.056*k,b.hy-.07)),((.125*k,b.hy+.037),(.121*k,b.hy-.07)),((.056*k,b.hy-.07),(.121*k,b.hy-.07)),((.052*k,b.hy+.062),(.125*k,b.hy+.057)),((.052*k,b.hy+.042),(.125*k,b.hy+.037))): g.seg('TO',a,c_)
    px=(g.X>.05*k)&(g.X<.108*k)&(g.Y>b.ny-.235)&(g.Y<b.ny-.17)&g.F; g.seg('T',(.05*k,b.ny-.17),(.108*k,b.ny-.168),.002,mir=False); 
    for a,c_ in(((.05*k,b.ny-.17),(.053*k,b.ny-.235)),((.053*k,b.ny-.235),(.105*k,b.ny-.235)),((.105*k,b.ny-.235),(.108*k,b.ny-.17))): g.seg('T',a,c_,.0014,mir=False)
    g.paint('T',(abs(g.X-.095*k)<.0035)&(g.Y>b.ny-.172)&(g.Y<b.ny-.152)&g.F,z=0,L=.9)
    u=(abs(g.X)-b.sh[0]); g.line('A',abs(g.X)-(b.wr[0]-.05)); th=np.arctan2(g.X,g.Zp-b.cz); g.line('O',abs(abs(th)-pi)-.012,.006); g.line('O',g.Y-(b.kn[1]+.065),.0015)
    g.save()
def nurse(x):
    g=G('nurse',x); b=g.b; k=M(x)
    g.top(.016,.018,hull=.85,box=.45,cuff=b.sh[0]+.115,it=6); g.low(b.hy+.022,b.hy-.33,.02,flare=.045,nr=10)
    g.collar(h=.022,fall=.045,out=.018,gap=.16,pt=.02)
    L2=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
    e=g.front(.066*k,b.ny-.15,.004); g.box(e,(.03,.03,.006),z=1,L=.95) if 0 else None
    g.bake(); g.folds(.9,3)
    g.line('A',abs(g.X)-(b.sh[0]+.095),.0016); g.paint('A',abs(g.X)>b.sh[0]+.095,z=0)
    g.line('TO',g.X-.012,.0015,mask=g.F)
    for i in range(6): g.dot('TO',0,b.ny-.085-.068*i,.0066,z=0)
    for a,c_ in(((.048*k,b.hy+.01),(.122*k,b.hy+.006)),((.048*k,b.hy+.01),(.053*k,b.hy-.085)),((.053*k,b.hy-.085),(.118*k,b.hy-.085)),((.122*k,b.hy+.006),(.118*k,b.hy-.085))): g.seg('TO',a,c_)
    g.paint('TO',(abs(g.X)>.048*k)&(abs(g.X)<.122*k)&(g.Y<b.hy+.01)&(g.Y>b.hy-.006)&g.F,z=0)
    # 가슴의 십자 표시
    X,Y=g.X-.064*k,g.Y-(b.ny-.15); g.paint('T',g.F&(np.hypot(X,Y)<.021),z=2); g.paint('T',g.F&(((abs(X)<.0045)&(abs(Y)<.0135))|((abs(Y)<.0045)&(abs(X)<.0135))),z=1)
    g.paint('O',g.Y<b.hy-.31,z=0); g.line('O',g.Y-(b.hy-.31),.0014)
    g.save()
def shirtbase(g,long=True,to=.011,roll=None,seed=4):
    b=g.b; g.top(to,lambda f:.011+.004*np.sin(f*9)**2+.009*sst(.7,.95,f),hull=.85,box=.4,cuff=roll or b.wr[0]-.03,bot=b.hy+.016,it=6); g.collar(h=.03,fall=.052,out=.015,gap=.13,pt=.026)
def police(x):
    g=G('police',x); b=g.b; k=M(x); shirtbase(g)
    L2=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
    for dy in(0,): g.patch(L2(g.poly([(.036*k,b.ny-.135),(.092*k,b.ny-.132),(.092*k,b.ny-.158),(.064*k,b.ny-.17),(.036*k,b.ny-.158)])),.0045)
    ep=[lambda p:.014-abs(p[:,2]-b.sh[2]-.002),lambda p:abs(p[:,0])-.07*k,lambda p:b.sh[0]+.035-abs(p[:,0]),lambda p:p[:,1]-b.sh[1]-.016]; rc=g.newcell(.5); eu=lambda p:g.uv(rc,(abs(p[:,0])-.07*k)/(b.sh[0]+.035-.07*k),(p[:,2]-b.sh[2]-.002)/.028+.5); g.patch(ep,.005,regs='TA',front=0,uvf=eu,reg='E'); epc=g.cell-1
    r=g.band(b.hy+.012,b.hy+.05,.032,L=.3); y=b.hy+.031; z0=b.cz+r[30]+.032
    near=b.near; W1=lambda c:(lambda a:(np.repeat(a[0],68,0),np.repeat(a[1],68,0)))(near(np.array([c]),b.tor))
    g.box((0,y,z0),(.046,.036,.012),z=2,JW=W1([0,y,b.cz+r[30]])); 
    for th,w in((.95,.036),(-.95,.03),(-1.45,.04)):
        rr=b.rad(np.array([y]),np.array([th]))[0]+.045; c=[np.sin(th)*rr,y-.012,b.cz+np.cos(th)*rr]; rect=g.newcell(.33); a=np.linspace(0,2*pi,13); sq=lambda t:np.sign(t)*abs(t)**.35; R=[];U=[]
        for q,(f,d) in enumerate(((1,-.016),(1,.008),(.8,.014),(0,.014))):
            o=sq(np.cos(a))*w/2*f; yy=sq(np.sin(a))*.028*f; R.append(np.stack([c[0]+o*np.cos(th)+np.sin(th)*d,c[1]+yy,c[2]-o*np.sin(th)+np.cos(th)*d],1)); U.append(np.stack([a/(2*pi),np.full(13,q/3)],1))
        g.grid('top','E',R,U,rect,b.tor,out=(0,y,b.cz))
    # 배지: 별 모양 방패
    e=g.front(-.064*k,b.ny-.112,.004); rect=g.newcell(.97,2); n=11; a=np.arange(n)/(n-1)*2*pi+pi/2; rr=np.where(np.arange(n)%2==0,.021,.0125); R=[np.stack([e[0]+np.cos(a)*rr*f,e[1]+np.sin(a)*rr*f,np.full(n,e[2]+d)],1) for f,d in((1,0),(1,.003),(0,.008))]; g.grid('top','E',R,[np.stack([a/7,np.full(n,q/2)],1) for q in range(3)],rect,b.tor,out=(e[0],e[1],e[2]-.02))
    g.bake(); g.folds(1,4)
    g.line('T',abs(g.X)-.014,.0013,mask=g.F)
    for i in range(6): g.dot('T',0,b.ny-.07-.055*i,.0052,L=.75)
    for a_,c_ in(((.038*k,b.ny-.15),(.04*k,b.ny-.225)),((.09*k,b.ny-.15),(.088*k,b.ny-.225)),((.04*k,b.ny-.225),(.088*k,b.ny-.225)),((.036*k,b.ny-.158),(.064*k,b.ny-.17)),((.064*k,b.ny-.17),(.092*k,b.ny-.158))): g.seg('T',a_,c_,.0014)
    g.dot('T',.064*k,b.ny-.162,.0045,z=2,mir=True)
    # 어깨 표장과 팔 마크
    a=g.cells[epc][0]; h,w=g.L[a].shape; v,u=np.mgrid[0:h,0:w]; u=(u/w-.06)/.88; v=(v/h-.06)/.88; m=(abs(u-.45)<.05)|(abs(u-.68)<.05); g.L[a]=np.where(m,.95,.42); g.Z[a+(2,)]=m; m=(abs(v-.5)>.43)|(u<.04)|(u>.96); g.L[a]=np.where(m,.25,g.L[a])
    ph=np.hypot(abs(g.X)-(b.sh[0]+.085),(g.Y-b.sh[1]-.004)*1.0); m=(ph<.026)&(g.Zp>b.sh[2]+.003); g.paint('A',(ph<.03)&(g.Zp>b.sh[2]+.003),z=2,L=.9); g.paint('A',m,L=.45,z=-1); g.paint('A',(ph<.012)&(g.Zp>b.sh[2]+.003),z=2,L=.95)
    g.line('A',abs(g.X)-(b.wr[0]-.055),.0016); g.save()
def fire(x):
    g=G('fire',x); b=g.b; k=M(x)
    g.top(.036,lambda f:.03-.004*f,hull=1,box=1,cuff=b.wr[0]-.022,it=8); g.low(b.hy+.022,b.hy-.2,.042,flare=.012,nr=7)
    g.collar(h=.05,fall=.05,out=.02,gap=.12,pt=.01,r=(.068*k,.066),L=.8)
    L2=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
    g.patch([lambda p:.027-abs(p[:,0]-.008),lambda p:b.ny-.05-p[:,1]],.007); g.patch(L2(g.poly([(.06*k,b.hy+.085),(.14*k,b.hy+.08),(.14*k,b.hy+.045),(.06*k,b.hy+.05)])),.007)
    g.bake(); g.folds(1.25,5); g.L*=.97
    bands=[('T',g.Y-(b.ny-.19)),('O',g.Y-(b.hy-.155)),('A',abs(g.X)-(b.el[0]-.06)),('A',abs(g.X)-(b.wr[0]-.065))]
    for r_,d in bands: g.paint(r_,abs(d)<.029,z=0,L=.97); g.paint(r_,abs(d)<.0155,z=1,L=.97); g.line(r_,abs(d)-.029,.0014); g.line(r_,abs(d)-.0155,.001,.75)
    for s_ in(-1,1): m=(abs(abs(g.X)-.085*k)<.024)&(g.Y<b.ny-.19-.029); 
    g.seg('TO',(.035,b.ny-.05),(.035,b.hy-.2),.0014,mir=False); g.seg('TO',(-.019,b.ny-.05),(-.019,b.hy-.2),.0014,mir=False)
    for i in range(4):
        y=b.ny-.1-.1*i+(.03 if i==0 else 0); g.paint('TO',(abs(g.X-.008)<.02)&(abs(g.Y-y)<.0075)&g.F,L=.3,z=-1); g.paint('TO',(abs(g.X-.008)<.008)&(abs(g.Y-y)<.0095)&g.F,z=1,L=.9)
    for a_,c_ in(((.06*k,b.hy+.05),(.062*k,b.hy-.075)),((.14*k,b.hy+.045),(.138*k,b.hy-.075)),((.062*k,b.hy-.075),(.138*k,b.hy-.075)),((.06*k,b.hy+.05),(.14*k,b.hy+.045))): g.seg('TO',a_,c_)
    g.save()
def office(x):
    g=G('office',x); b=g.b; k=M(x); yb=b.hy+.115; cut=vcut(b,.072*k,.0,yb,.22)
    g.top(.024,.0155,hull=.95,box=.3 if x=='f' else .55,cuff=b.wr[0]-.032,cut=[cut],it=6); g.low(b.hy+.022,b.hy-.15,.029,flare=.018,gap=.15*k,gap2=.42,nr=6)
    L2=lambda q:[lambda p,f=f:f(np.stack([abs(p[:,0]),p[:,1],p[:,2]],1)) for f in q]
    g.patch(L2(g.poly([(.04*k,b.ny-.02),(.1*k,b.ny-.07),(.102*k,b.ny-.11),(.012,yb+.005),(-.01,yb+.02)])),.006); g.collar(h=.03,fall=.052,out=.019,gap=.62,pt=.02,r=(.06*k,.058))
    g.patch(L2(g.poly([(.06*k,b.hy+.055),(.118*k,b.hy+.05),(.118*k,b.hy+.032),(.06*k,b.hy+.037)])),.005)
    e=g.front(.0 ,yb-.012,.006); g.box((.012,yb-.012,e[2]+.003),(.017,.017,.008),L=.55)
    g.bake(); g.folds(.85,6)
    g.seg('T',(.1*k,b.ny-.07),(.102*k,b.ny-.11)); g.seg('T',(.102*k,b.ny-.11),(.012,yb+.005)); g.seg('T',(.082*k,b.ny-.083),(.102*k,b.ny-.098),.0022)
    g.seg('T',(.06*k,b.hy+.037),(.118*k,b.hy+.032)); g.seg('T',(.062*k,b.ny-.19),(.106*k,b.ny-.182),.0026,.5,mir=False)
    P=(g.X>.066*k)&(g.X<.1*k)&(g.Y>b.ny-.187)&(g.Y<b.ny-.168)&g.F; g.paint('T',P,z=1,L=.97)
    for i in range(3): g.paint('A',(np.hypot(abs(g.X)-(b.wr[0]-.035-.016*i),g.Zp-b.sh[2]+.02)<.005)&(g.Y<b.sh[1]),L=.55)
    g.seg('T',(.075*k,b.ny-.15),(.07*k,b.hy+.06),.001,.75); g.save()
def cafe(x):
    g=G('cafe',x); b=g.b; k=M(x); shirtbase(g,roll=b.el[0]+.075)
    r=g.band(b.hy+.012,b.hy+.052,.03,z=0)
    g.low(b.hy+.045,b.kn[1]+.02,.03,flare=.05,arc=1.75,nr=14,grp='ap')
    g.bake(); g.folds(1,7)
    g.line('T',abs(g.X)-.014,.0013,mask=g.F)
    for i in range(6): g.dot('T',0,b.ny-.07-.055*i,.0052,L=.72)
    g.paint('A',abs(g.X)>b.el[0]+.03,mul=.97); g.line('A',abs(g.X)-(b.el[0]+.03),.002,.5); g.line('A',abs(g.X)-(b.el[0]+.052),.0012,.7)
    g.paint('O',g.Y<9,z=0); yb=b.kn[1]+.02; g.line('O',g.Y-(yb+.014),.0013,.7); th=np.arctan2(g.X,g.Zp-b.cz); g.line('O',abs(th)-1.68,.006,.7)
    for a_,c_ in(((.0,b.hy-.09),(.15,b.hy-.09)),((.15,b.hy-.09),(.15,b.hy-.24)),((.0,b.hy-.24),(.15,b.hy-.24)),((0,b.hy-.09),(0,b.hy-.24))): g.seg('O',a_,c_,.002)
    # 커피잔 표시
    X,Y=g.X-.075,g.Y-(b.hy-.168); cup=(abs(X)<.022-.25*np.maximum(-Y,0))&(Y<.012)&(Y>-.02); hd=(abs(np.hypot(X-.025,Y+.002)-.009)<.0028); st=(abs(X-.004*np.sin(Y*260)-.008*np.sign(X))<.0022)&(Y>.019)&(Y<.036); g.paint('O',(cup|hd|st)&g.F,z=1,L=.97)
    g.save()
def knight(x):
    g=G('knight',x); b=g.b; k=M(x)
    g.top(.02,lambda f:.016+.005*sst(.52,.58,f)*(1-sst(.9,1,f)),hull=.9,box=.15,cuff=b.wr[0]-.006,it=6,neck=.01); g.collar(h=.035,up=True,gap=.02,L=.9,r=(.06*k,.058),dy=-.012)
    g.low(b.hy+.05,b.hy-.17,.026,flare=.045,nr=9); g.band(b.hy+.035,b.hy+.075,.03,L=.5,z=0)
    y=b.hy+.055; rr=b.rad(np.array([y]),np.array([0.]))[0]+.032; a=b.near(np.array([[0,y,b.cz+rr]]),b.tor); g.box((0,y,b.cz+rr),(.05,.046,.014),z=2,JW=(np.repeat(a[0],68,0),np.repeat(a[1],68,0)))
    # 어깨 갑옷: 세 겹
    ua=[j for j in b.m.nh if b.m.nh[j]=='leftUpperArm'][0]; ur=[j for j in b.m.nh if b.m.nh[j]=='rightUpperArm'][0]; us=[j for j in b.m.nh if b.m.nh[j]=='leftShoulder'][0]; ur2=[j for j in b.m.nh if b.m.nh[j]=='rightShoulder'][0]
    for sg,j,j2 in((1,ua,us),(-1,ur,ur2)):
        for q in(2,1,0):
            rect=g.newcell(.97 if q!=1 else .9,None); n=17; th=np.linspace(-2.1,2.1,n); R=[];U=[]; x0=b.sh[0]-.03+.034*q; r0=(.078-.006*q)*(1 if x=='f' else 1.12)
            for w,(t,f) in enumerate(((0,.55),(.25,.86),(.6,1),(.9,1.03),(1,1.04),(1,.98))): R.append(np.stack([np.full(n,sg*(x0+.068*t)),b.sh[1]-.006+np.cos(th)*r0*f,b.sh[2]+np.sin(th)*r0*f*1.05],1)); U.append(np.stack([np.linspace(0,1,n),np.full(n,w/5)],1))
            J=np.zeros((n*6,4),int)+j; J[:,1]=j2; W=np.zeros((n*6,4)); W[:,0]=.62+.12*q; W[:,1]=1-W[:,0]; g.grid('top','E',R,U,rect,out=(sg*(x0+.03),b.sh[1]-.02,b.sh[2]),JW=(J,W)); g.cells[-1]=(g.cells[-1][0],g.cells[-1][1],'trim')
    # 망토
    rect=g.newcell(.95,0); n,nr=25,16; u=np.linspace(-1,1,n); R=[];U=[]; yt=b.ny-.005; yb=b.an[1]+.13
    for q in range(nr+1):
        t=q/nr; w=(.085+.05*sst(0,.12,t)+.13*t)*k; z=b.cz-.125*(1 if x=='f' else 1.1)-.04*sst(0,.15,t)-.10*t; fold=.013*t*np.cos(u*pi*4.5); R.append(np.stack([u*w,np.full(n,yt-(yt-yb)*t)+.02*(1-t)*(1-u*u),z+.045*u*u*(1-.3*t)+fold],1)); U.append(np.stack([(u+1)/2,np.full(n,t)],1))
    P=np.concatenate(R); jn={v:kk for kk,v in b.m.nh.items()}; t=np.repeat(np.arange(nr+1)/nr,n); J=np.zeros((len(P),4),int); W=np.zeros((len(P),4)); J[:]=[jn['upperChest'],jn['chest'],jn['spine'],jn['hips']]; y=P[:,1]; ys=[b.w('upperChest')[1],b.w('chest')[1],b.w('spine')[1],b.hy]; W[:,0]=sst(ys[1],ys[0],y); W[:,1]=sst(ys[2],ys[1],y)*(1-W[:,0]); W[:,3]=1-sst(ys[3],ys[2],y); W[:,2]=1-W[:,0]-W[:,1]-W[:,3]
    g.grid('cape','E',R,U,rect,out=(0,1,b.cz),JW=(J,W)); g.cape=g.cells[-1][0]
    g.bake()
    Xa=abs(g.X); g.L[:]=.9; 
    # 금속 번쩍임: 세로로 밝고 어두운 띠
    th=np.arctan2(g.X,g.Zp-b.cz); m=np.isin(g.reg,['T','O']); sh=.80+.16*np.exp(-((abs(th)-.55)/.22)**2)+.07*np.exp(-((abs(th)-2.3)/.3)**2)-.12*np.exp(-((abs(th)-1.25)/.3)**2); g.L[m]=sh[m]
    ph=np.arctan2(g.Zp-b.sh[2],g.Y-b.sh[1]); m=g.reg=='A'; g.L[m]=(.78+.2*np.exp(-((ph-.6)/.35)**2)-.12*np.exp(-((ph-2)/.5)**2))[m]
    g.paint('A',(Xa>b.sh[0]+.05)&(Xa<b.el[0]+.03),z=0,mul=.55)            # 팔 안쪽은 천
    g.paint('A',abs(Xa-b.el[0]-.01)<.034,z=-1,L=.88); g.line('A',abs(Xa-b.el[0]-.01)-.034,.002)
    for e in(b.el[0]+.055,b.wr[0]-.02): g.paint('A',abs(Xa-e)<.006,z=2,L=.95); g.line('A',abs(Xa-e)-.006,.0012)
    yy=b.ny-.1-1.1*(Xa-.05)**2*0; e=g.Y-(b.hy+.2+.25*np.abs(g.X)); 
    for d,w in((g.Y-(b.hy+.135+.3*Xa),.0055),(g.Y-(b.ny-.062+.18*Xa),.006)): g.paint('T',(abs(d)<w)&g.F,z=2,L=.95); g.line('T',abs(d)-w,.0012,mask=g.F)
    g.line('T',g.X,.0016,.6,mask=g.F&(g.Y<b.ny-.06)&(g.Y>b.hy+.135))
    X,Y=g.X,g.Y-(b.hy+.285); star=(abs(X)**.62+abs(Y*.8)**.62)<.04**.62; g.paint('T',star&g.F,z=2,L=.97)
    for i in range(3): y0=b.hy-.03-.05*i; g.line('O',g.Y-y0,.0022,.5); g.paint('O',(g.Y<y0-.002)&(g.Y>y0-.008),mul=1.12)
    g.paint('O',g.Y<b.hy-.158,z=2,L=.95); g.line('O',g.Y-(b.hy-.158),.0015)
    for a,Lc,z in g.cells:
        if z=='trim': h=a[0].stop-a[0].start; v=(np.arange(h)/h)[:,None]; w=np.arange(a[1].stop-a[1].start)/(a[1].stop-a[1].start); g.Z[a]=0; g.L[a]=.8+.18*np.exp(-((w[None]-.42)/.1)**2)-.1*np.exp(-((w[None]-.7)/.15)**2); r=np.broadcast_to((v>.66)&(v<.9),g.L[a].shape); g.Z[a+(2,)]=np.where(r,1.,0); g.L[a]=np.where(r,.95,g.L[a]); g.L[a]*=np.where(abs(v-.66)<.02,.6,1)
    a=g.cape; h,w=g.L[a].shape; u=(np.arange(w)/w)[None]*2.27-1.135; v=(np.arange(h)/h)[:,None]; g.L[a]=.95-.2*np.clip(np.cos(u*pi*4.5+.9),0,1)*np.clip(v*1.3,0,1)-.06*(v<.08); r=(v>.875)|(abs(u)>.93); g.Z[a+(0,)]=~r&True; g.Z[a+(2,)]=r; 
    g.save()
def mage(x):
    g=G('mage',x); b=g.b; k=M(x); bell=lambda f:.016+.04*sst(.35,1,f)
    g.top(.024,bell,hull=1,box=.45,cuff=b.wr[0]-.005,it=6,droop=lambda f:.055*sst(.4,1,f)); g.low(b.hy+.05,b.an[1]+.05,.028,flare=.15,nr=18,wave=.1)
    g.band(b.hy+.05,b.hy+.085,.035,L=.95,z=2); y=b.hy+.067; rr=b.rad(np.array([y]),np.array([0.]))[0]+.036; a=b.near(np.array([[0,y,b.cz+rr]]),b.tor); g.box((0,y,b.cz+rr),(.042,.042,.018),z=1,JW=(np.repeat(a[0],68,0),np.repeat(a[1],68,0)))
    edge=lambda p:p[:,1]-(b.ny-.155)-.0*abs(p[:,0])-.06*np.cos(np.arctan2(p[:,0],p[:,2]-b.cz))*0; cap=[edge,lambda p:b.sh[0]+.075-abs(p[:,0])]; g.patch(cap,lambda p:.008+.16*np.clip(b.ny-.03-p[:,1],0,.2)*.55+.03*sst(b.sh[0]+.02,b.sh[0]+.08,abs(p[:,0])),regs='TA',front=0)
    g.collar(h=.055,up=True,gap=.3,L=.95,z=0,r=(.066*k,.064)); e=g.front(0,b.ny-.06,.022); g.box(e,(.032,.032,.014),z=1)
    g.bake(); g.folds(1.1,8)
    c0=(g.Y>b.ny-.155)&(abs(g.X)<b.sh[0]+.075); g.paint('TA',c0&True,z=0); d=np.minimum(g.Y-(b.ny-.155),b.sh[0]+.075-abs(g.X)); g.paint('TA',(d>0)&(d<.011),z=2,L=.95); g.line('TA',d-.011,.0012); g.line('TA',d,.003,.5)
    yh=b.an[1]+.05; g.paint('O',g.Y<yh+.055,z=0); g.paint('O',abs(g.Y-yh-.055)<.006,z=2,L=.95); g.paint('O',g.Y<yh+.009,z=2,L=.95)
    w=.032+.05*np.clip((b.hy+.05-g.Y)/.9,0,1); g.paint('TO',g.F&(abs(g.X)<w)&((g.reg=='T')&(g.Y<b.ny-.155)|(g.reg=='O')),z=0); g.paint('TO',g.F&(abs(abs(g.X)-w)<.0045)&((g.reg=='T')&(g.Y<b.ny-.155)|(g.reg=='O')),z=2,L=.95)
    g.paint('A',abs(g.X)>b.wr[0]-.045,z=0); g.paint('A',abs(abs(g.X)-b.wr[0]+.045)<.005,z=2,L=.95)
    th=np.arctan2(g.X,g.Zp-b.cz); # 밑단의 별
    for i in range(16): t0=-pi+(i+.5)*2*pi/16; dx=((th-t0+pi)%(2*pi)-pi)*.3; dy=g.Y-yh-.031; g.paint('O',(abs(dx)**.6+abs(dy)**.6)<(.017**.6),z=2,L=.97)
    g.save()
def inner(x): # 가운·재킷 안에 보이는 셔츠 앞판
    g=G('inner',x); b=g.b; k=M(x); g.top(.0105,.011,hull=.75,box=.25,bot=b.hy-.035,it=6,arms=False,cut=[lambda p:p[:,2]-b.cz-.01,lambda p:.1*k-abs(p[:,0])]); g.collar(h=.026,fall=.045,out=.013,gap=.13,pt=.024,dy=-.003,back=.35)
    g.bake(); g.folds(.8,4); g.line('T',abs(g.X)-.014,.0013,mask=g.F)
    for i in range(6): g.dot('T',0,b.ny-.07-.055*i,.0052,L=.75)
    g.save()
J8=dict(inner=inner,doctor=doctor,nurse=nurse,police=police,fire=fire,office=office,cafe=cafe,knight=knight,mage=mage)
def finish():
    json.dump(MAN,open(OUT+'/parts.json','w'),separators=(',',':'))
if __name__=='__main__':
    import time
    for n in (sys.argv[3].split(',') if len(sys.argv)>3 else [*J8,'hat']):
        if n=='hat': import hats; hats.make(); hats.extra(); continue
        for x in 'fm': t=time.time(); J8[n](x); print(n,x,round(time.time()-t,1),'s')
    finish()
