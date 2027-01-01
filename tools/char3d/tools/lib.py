import struct,json,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class M:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; s.j=json.loads(b[20:20+n]); s.b=b[20+n+8:]; s.v=s.j['extensions']['VRM']
        s.par={}
        for i,x in enumerate(s.j['nodes']):
            for c in x.get('children',[]): s.par[c]=i
        s.hb={x['bone']:x['node'] for x in s.v['humanoid']['humanBones']}; s.nh={v:k for k,v in s.hb.items()}
        s.flip=np.array([-1,1,-1],float); s.ov={}; s.ex=[]; s.gr={}
    def wp(s,i):
        if i in s.ov: return s.ov[i]
        p=np.zeros(3)
        while i is not None: p=p+np.array(s.j['nodes'][i].get('translation',[0,0,0])); i=s.par.get(i)
        return p*s.flip
    def acc(s,i):
        if i<0: return s.ex[-i-1]
        a=s.j['accessors'][i]; n=NC[a['type']]; t=CT[a['componentType']]
        if 'bufferView' not in a: o=np.zeros((a['count'],n),t)
        else:
            v=s.j['bufferViews'][a['bufferView']]; o0=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride')
            if st and st!=n*np.dtype(t).itemsize: o=np.stack([np.frombuffer(s.b,t,n,o0+k*st) for k in range(a['count'])])
            else: o=np.frombuffer(s.b,t,a['count']*n,o0).reshape(-1,n)
        if 'sparse' in a:
            o=o.copy(); q=a['sparse']; vi=s.j['bufferViews'][q['indices']['bufferView']]; vv=s.j['bufferViews'][q['values']['bufferView']]
            ix=np.frombuffer(s.b,CT[q['indices']['componentType']],q['count'],vi.get('byteOffset',0)+q['indices'].get('byteOffset',0)); o[ix]=np.frombuffer(s.b,t,q['count']*n,vv.get('byteOffset',0)+q['values'].get('byteOffset',0)).reshape(-1,n)
        return o
    def mesh(s,nm):
        for i,m in enumerate(s.j['meshes']):
            if m['name'].startswith(nm):
                nd=[x for x in s.j['nodes'] if x.get('mesh')==i][0]; return m,s.j['skins'][nd['skin']]['joints']
    def mat(s,p): return s.j['materials'][p['material']]['name']
def comps(idx,pos):
    _,inv=np.unique(np.round(pos,5),axis=0,return_inverse=True); inv=inv.ravel(); f=list(range(inv.max()+1))
    def F(a):
        while f[a]!=a: f[a]=f[f[a]]; a=f[a]
        return a
    for a,b,c in inv[idx.reshape(-1,3)]:
        a,b,c=F(a),F(b),F(c); f[b]=a; f[F(c)]=a
    return np.array([F(a) for a in inv])
