import struct,json,glob,io,os
from PIL import Image,ImageDraw
os.makedirs('t',exist_ok=True)
S=['Sendagaya_Shibu','Sendagaya_Shino','Darkness_Shibu','Victoria_Rubin','Vita','HairSample_Female','Sakurada_Fumiriya','HairSample_Male','Vivi']
rows=[]
for s in S:
    b=open('m/%s.vrm'%s,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); o=20+n+8
    for i,im in enumerate(j['images']):
        v=j['bufferViews'][im['bufferView']]; d=b[o+v['byteOffset']:o+v['byteOffset']+v['byteLength']]
        nm=im.get('name',str(i)).split('/')[-1]
        if nm.startswith('Shader') or 'nml' in nm: continue
        I=Image.open(io.BytesIO(d)); os.makedirs('t/'+s,exist_ok=True); I.save('t/%s/%s.png'%(s,nm),compress_level=1); rows.append((s,nm,I.size))
    print(s,[(r[1],r[2]) for r in rows if r[0]==s])
def sheet(items,out,w=380,cols=4):
    R=(len(items)+cols-1)//cols; C=Image.new('RGB',(w*cols,(w+14)*R),'#d0a0d0'); D=ImageDraw.Draw(C)
    for k,(s,nm) in enumerate(items):
        p='t/%s/%s.png'%(s,nm)
        if not os.path.exists(p): continue
        I=Image.open(p).convert('RGBA'); I.thumbnail((w,w)); x,y=(k%cols)*w,(k//cols)*(w+14); C.paste(I,(x,y+14),I); D.text((x+2,y+1),s+' '+nm,fill='black')
    C.save(out)
N=lambda k:[(r[0],r[1]) for r in rows if any(q in r[1] for q in k)]
sheet(N(['Tops','Onepiece']),'s1.png'); sheet(N(['Body']),'s2.png'); sheet(N(['Bottoms','Accessory','Shoes']),'s3.png',260,6); sheet(N(['Hair','Matcap']),'s4.png',200,8); sheet(N(['Eye','Mouth','Brow','Face_']),'s5.png',170,9)
