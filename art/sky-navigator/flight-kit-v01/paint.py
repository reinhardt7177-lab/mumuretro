"""Paint the sewn glider and grade only the cloth in the preserved navigator atlas."""
from pathlib import Path
import io,json,struct
import numpy as np
from PIL import Image, ImageDraw

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
CHAR=ROOT/'assets/characters/sky-navigator'


def glider():
    w,h=1024,512
    rng=np.random.default_rng(814)
    y,x=np.mgrid[:h,:w]
    tex=np.array([222,207,171])+(
        2*np.sin(x*1.4)+1.8*np.sin(y*2)+rng.normal(0,2,(h,w))
        +2*np.sin(x/w*36+y/h))[...,None]
    img=Image.fromarray(np.uint8(tex))
    ink=ImageDraw.Draw(img,'RGBA')
    def poly(points,fill):ink.polygon([(u*w,v*h) for u,v in points],fill)
    def line(points,fill,width):ink.line([(u*w,v*h) for u,v in points],fill,width=width,joint='curve')
    for sign in [-1,1]:
        def wing(points):return [(.5+sign*u*.5,v) for u,v in points]
        # Swept quills of a seed in flight. The underside is equally legible.
        poly(wing([(0,.05),(1,.05),(1,.37),(.75,.28),(.52,.21),(.21,.23)]),(48,105,109,244))
        poly(wing([(.12,.24),(.46,.26),(.90,.43),(.78,.46),(.45,.38)]),(60,116,118,245))
        poly(wing([(.30,.46),(.63,.51),(.86,.60),(.63,.61),(.45,.55)]),(86,133,127,245))
        poly(wing([(.56,.75),(.77,.70),(1,.56),(1,1),(.85,1)]),(43,95,104,248))
        line(wing([(.03,.04),(.37,.085),(.72,.11),(1,.17)]),(203,154,84,255),7)
        for j in range(1,8):
            u=j/8
            for k in range(27):
                line(wing([(u,k/27),(u,(k+.43)/27)]),(100,79,57,125),2)
    poly([(.5,.19),(.537,.47),(.5,.78),(.463,.47)],(167,111,55,255))
    poly([(.5,.32),(.517,.47),(.5,.63),(.483,.47)],(238,212,156,255))
    img.save(HERE/'windseed-canopy.jpg',quality=94,subsampling=0,optimize=True)


def navigator():
    # Leave geometry, bind matrices, named bones and animation bufferViews byte-identical.
    payload=(CHAR/'navigator-v01.glb').read_bytes()
    jlen=int.from_bytes(payload[12:16],'little')
    doc=json.loads(payload[20:20+jlen]);binary=payload[28+jlen:]
    image=doc['images'][0];view=doc['bufferViews'][image['bufferView']]
    offset,length=view['byteOffset'],view['byteLength']
    rgb=np.asarray(Image.open(io.BytesIO(binary[offset:offset+length])).convert('RGB'),dtype=np.float32)
    r,g,b=rgb.transpose(2,0,1);l=.25*r+.55*g+.2*b
    # A cool midtone for the approved navy coat; warm hair, skin and brass retain their hue.
    cool=np.clip((b-r+2)/9,0,1)*np.clip((b-g+5)/10,0,1)
    cloth=cool*np.clip((105-l)/45,0,1)*np.clip((l-6)/17,0,1)
    rgb+=cloth[...,None]*[13,23,32]
    buff=io.BytesIO()
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(buff,'JPEG',quality=96,subsampling=0,optimize=True)
    texture=buff.getvalue()
    # Corresponding source finish can be edited independently of the rig.
    (HERE/'navigator-indigo.jpg').write_bytes(texture)
    original_end=(offset+length+3)&~3
    replacement=texture+b'\0'*((-len(texture))%4)
    diff=offset+len(replacement)-original_end
    for item in doc['bufferViews']:
        if item.get('byteOffset',0)>=original_end:item['byteOffset']+=diff
    binary=binary[:offset]+replacement+binary[original_end:]
    view['byteLength']=len(texture);image['mimeType']='image/jpeg';image['name']='Navigator indigo wool and leather'
    doc['buffers'][0]['byteLength']+=diff
    doc['materials'][0]['pbrMetallicRoughness']['roughnessFactor']=.79
    j=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
    j+=b' '*((-len(j))%4)
    out=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(binary),len(j),0x4E4F534A)+j+struct.pack('<II',len(binary),0x004E4942)+binary
    (CHAR/'navigator-v02.glb').write_bytes(out)


if __name__=='__main__':
    glider()
    navigator()
