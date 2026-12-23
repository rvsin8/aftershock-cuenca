#!/usr/bin/env python3
"""Bake the material maps for the descent into Parque Calderon.

Usage: descent.py <scans folder> <original roof atlas.png> <art/descent>

The roof atlas is the canvas that swatches() in roof-surface.js draws when it
is called without maps, saved as a 2048 px PNG.

The scans are ambientCG materials (CC0 1.0), 2K JPG sets, one folder each:
Wood092, Concrete034, Metal063, Rock058, Ground037 and Grass004. The leaf
atlas uses no source image. Normals are OpenGL style in red and green.
Blue holds roughness, or for the leaves the depth inside the spray."""
import os,sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
src,atlas,out=sys.argv[1:4]
os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(41107)
def load(name,kind,size=None):
    im=Image.open(f'{src}/{name}/{name}_2K-JPG_{kind}.jpg')
    im=im.convert('L' if kind in('Roughness','Displacement','AmbientOcclusion') else 'RGB')
    if size:im=im.resize(size,Image.LANCZOS)
    return np.asarray(im,np.float32)/255
def fit(a,w,h):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a,0,1)*255)).resize((w,h),Image.LANCZOS),np.float32)/255
def lum(a):return a@np.array([.3,.59,.11],np.float32)
def noise(h,w,sigma,wrap=False):
    n=nd.gaussian_filter(rng.standard_normal((h,w)),sigma,mode='wrap' if wrap else 'reflect')
    return ((n-n.mean())/n.std()).astype(np.float32)
def normals(height,scale,wrap=False):
    mode='wrap' if wrap else 'nearest'
    dx=nd.sobel(height,1,mode=mode)/8*scale
    dy=nd.sobel(height,0,mode=mode)/8*scale
    k=1/np.sqrt(1+dx*dx+dy*dy)
    return np.dstack([-dx*k,dy*k])
def pack(n,b):return np.dstack([n*.5+.5,np.clip(b,0,1)])
def save(a,name,q,data=False):
    im=Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5))
    p=f'{out}/{name}'
    # Full chroma resolution, since red and green are separate slopes.
    if data:im.save(p,quality=q,subsampling=0,optimize=True)
    else:im.save(p,quality=q,method=6)
    print(name,im.size,os.path.getsize(p))

# --- Roof course -----------------------------------------------------------
W,H=2048,1024
base=np.asarray(Image.open(atlas).convert('RGB'),np.float32)[:H]/255
col=base.copy();nor=np.zeros((H,W,2),np.float32);rough=np.full((H,W),.7,np.float32)
wood=load('Wood092','Color');wr=load('Wood092','Roughness');wd=load('Wood092','Displacement')
yy,xx=np.mgrid[0:128,0:1024].astype(np.float32)
tones=[[.55,.44,.345],[.63,.51,.39],[.575,.47,.375],[.59,.465,.35],[.49,.40,.325],[.64,.535,.43]]
for i in range(6):
    x0=[30,390,760,1090,1440,1700][i]
    def strip(a):return fit(np.rot90(a[:,x0:x0+340]) if i%2 else np.rot90(a[:,x0:x0+340],-1),1024,128)
    c,r,d=strip(wood),strip(wr),strip(wd)
    l=lum(c);l=l/l.mean()
    # Outdoor timber: keep scanned grain, reduce the varnish hue.
    fine=l-nd.gaussian_filter(l,(3,22))
    tone=np.array(tones[i],np.float32)
    grain=np.clip(1+(l-1)*1.15+fine*1.7,.35,1.45)
    weather=noise(128,1024,(9,60))*.045+noise(128,1024,(2,26))*.028
    b=(tone*(grain+weather)[...,None])
    grey=lum(b)[...,None]
    b=b*(.80)+grey*np.array([1.02,1,.95])*.20
    edge=np.minimum(yy,127-yy);ends=np.minimum(xx,1023-xx)
    wobble=noise(128,1024,(3,18))*.8
    bevel=np.clip((edge+wobble-1.5)/7,0,1);endb=np.clip((ends-1)/9,0,1)
    form=np.minimum(bevel,endb)**.6
    # Checks open from the board ends, and follow the grain.
    split=np.zeros((128,1024),np.float32)
    for s in range(7):
        y=rng.uniform(16,112);n=rng.uniform(40,190);side=rng.integers(2)
        t=np.clip((xx if side else 1023-xx)/n,0,1)
        line=y+np.interp(xx[0],np.linspace(0,1023,24),rng.standard_normal(24))*2.2
        split=np.maximum(split,np.clip(1-np.abs(yy-line)/(.4+2.1*(1-t)),0,1)*(t<1))
    height=form*3.2+fine*4.4+(d-d.mean())*2-split*2.5
    b*=(.38+.62*form)[...,None]*(1-.62*split)[...,None]
    ro=.60+.23*(r-r.mean())/.08*.25+.09*(1-form)-fine*.25
    for x in(18,1006):
        for y in(22,105):
            q=np.hypot(xx-x,yy-y)
            stain=np.clip(1-q/19,0,1)**2
            b*=(1-.42*stain)[...,None]
            head=np.clip(6.2-q,0,1)[...,None]
            slot=(np.minimum(np.abs(xx-x),np.abs(yy-y))<1)&(q<3.9)
            b=b*(1-head)+np.array([.39,.38,.36])*(1-.6*slot[...,None])*head
            height+=np.where(q<8.5,-1.7*np.clip((8.5-q)/2,0,1),0)+np.sqrt(np.clip(1-(q/6.2)**2,0,1))*1.4
            ro=ro*(1-head[...,0])+.34*head[...,0]
    s=slice(i*128,i*128+128)
    col[s,:1024]=b;nor[s,:1024]=normals(height,1);rough[s,:1024]=ro

conc=load('Concrete034','Color');cd=load('Concrete034','Displacement');cr=load('Concrete034','Roughness')
cl=fit(conc,1024,1024)[:768];cl=lum(cl);cl/=cl.mean()
cdd=fit(cd,1024,1024)[:768];cdd=(cdd-cdd.mean())/cdd.std()
rk=fit(load('Rock058','Color'),1024,1024)[:768];rl=lum(rk);rl/=rl.mean()
Y,X=np.mgrid[0:768,0:1024].astype(np.float32)
chip=noise(768,1024,2.2)*1.15+noise(768,1024,7)*1.6
tile=np.zeros((768,1024,3),np.float32);th=np.zeros((768,1024),np.float32);tr=np.full((768,1024),.92,np.float32)
mortar=np.array([.36,.315,.27])*(cl*(1+.10*noise(768,1024,1)))[...,None]
clay=np.array([[.64,.385,.275],[.60,.34,.24],[.68,.43,.31],[.52,.325,.255],[.56,.30,.215],[.60,.36,.25]],np.float32)
order=0;pit=noise(768,1024,1.3);cloud=noise(768,1024,26)
for j in range(8):
    for i in range(-1,6):
        x=(i+(j%2)*.5)*204.8;y=j*96
        a=slice(max(0,int(x)),max(0,min(1024,int(x+206))));b=slice(y,y+96)
        if a.stop<=a.start:continue
        lx=X[b,a]-x;ly=Y[b,a]-y
        # Rounded rectangular profile with broken arrises.
        qx=np.abs(lx-102.4)-92;qy=np.abs(ly-47)-37.5
        dist=8-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0))+chip[b,a]
        m=np.clip(dist/2.2,0,1);form=np.clip(dist/8,0,1)**.55
        shade=rng.uniform(.87,1.1);sl=rng.uniform(-1,1,2)*.55
        c=clay[rng.integers(6)]*shade
        det=np.clip(1+(cl[b,a]-1)*1.5+(rl[b,a]-1)*.13+cloud[b,a]*.035-.13*np.clip(pit[b,a]-1.25,0,1),.5,1.4)
        c=c*det[...,None]*(.72+.28*form)[...,None]
        tile[b,a]+=(c*m[...,None]).astype(np.float32)*(tile[b,a].sum(-1,keepdims=True)==0)
        t=form*4.3+(lx/205*sl[0]+ly/96*sl[1])*2.6+cdd[b,a]*.3-np.clip(pit[b,a]-1.1,0,1)*1.3
        th[b,a]=np.maximum(th[b,a],t*m);tr[b,a]=np.minimum(tr[b,a],1-m*(.33+.05*sl[0]-.07*(cl[b,a]-1)))
cover=np.clip(tile.sum(-1)/.35,0,1)[...,None]
tile=tile+mortar*(1-cover)
th+=cdd*.12*(1-cover[...,0])
col[:768,1024:]=tile;nor[:768,1024:]=normals(th,1);rough[:768,1024:]=tr

metal=fit(load('Metal063','Color'),512,512);ml=lum(metal);ml/=ml.mean()
mr=fit(load('Metal063','Roughness'),512,512)
Y2,X2=np.mgrid[0:256,0:512].astype(np.float32)
def shade(a):return nd.gaussian_filter(a,(3,40,0),mode='nearest')
def put(x,c,h,r,s=1):
    b=slice(768,1024);a=slice(x,x+512)
    col[b,a]=c;nor[b,a]=normals(h,s);rough[b,a]=r
m=ml[:256];mh=nd.gaussian_filter(m,.6)
rust=np.clip(noise(256,512,5)*.5+noise(256,512,1.5)*.38-.98,0,1)[...,None]
steel=shade(base[768:1024,:512])*np.clip(1+(m-1)*.8,.6,1.3)[...,None]
steel=steel*(1-rust)+np.array([.47,.30,.19])*rust
put(0,steel,mh*1.5-rust[...,0]*.7,np.clip(.42+.28*(mr[:256]-mr.mean())+.42*rust[...,0],.25,.95))
# Raised safety tread, under worn enamel.
dots=np.clip(1-np.hypot((X2+5)%10-5,(Y2+5.5)%11-5.5)/3.7,0,1)**.5
wear=np.clip(noise(256,512,6)*.55+noise(256,512,1.2)*.35-1.05,0,1)[...,None]
g=shade(base[768:1024,512:1024])*np.clip(1+(ml[256:]-1)*.65,.7,1.2)[...,None]*(.83+.17*dots)[...,None]
g=g*(1-wear)+np.array([.45,.41,.36])*wear
put(512,g,dots*1.7-wear[...,0]*.5,.52+.2*wear[...,0]-.12*dots)
c2=fit(conc,512,512);k=lum(c2[:256]);k/=k.mean();rs=lum(fit(load('Rock058','Color'),512,512)[:256]);rs/=rs.mean()
stain=noise(256,512,18)*.035+noise(256,512,3)*.025
p=np.clip(noise(256,512,1.2)-1.5,0,1)
stone=np.array([.79,.765,.70])*np.clip(1+(k-1)*2+(rs-1)*.16+stain-p*.2,.45,1.25)[...,None]
put(1024,stone,k*4+rs*.7-p*1.7,.78+.1*p)
weave=.5+.25*np.sin(X2*2*np.pi/5)+.25*np.sin(Y2*2*np.pi/6)
folds=noise(256,512,(14,34))
cv=nd.gaussian_filter(base[768:1024,1536:],(6,9,0),mode='nearest')*(.86+.18*weave+folds*.035)[...,None]
seam=(np.abs(Y2-10)<2)|(np.abs(Y2-245)<2);cv[seam&((X2%9)<6)]=[.88,.85,.76]
put(1536,cv,weave*.8+folds*1.3,.93)
save(col,'roof.webp',88);save(pack(nor,rough),'roof-n.jpg',86,True)

# --- Rock ------------------------------------------------------------------
c=load('Rock058','Color',(1024,1024));n=load('Rock058','NormalGL',(1024,1024));r=load('Rock058','Roughness',(1024,1024));ao=load('Rock058','AmbientOcclusion',(1024,1024))
g=lum(c)[...,None]
# The scan is a blue slate. Neutralize it towards Cuenca's river andesite.
rock=(c*.35+g*.65)*np.array([1.13,1.05,.95])*1.62*(.45+.55*ao[...,None])
save(rock,'rock.webp',80);save(np.dstack([n[...,:2],r]),'rock-n.jpg',76,True)

# --- Garden ----------------------------------------------------------------
s=(1024,1024)
a=load('Grass004','Color',s);an=load('Grass004','NormalGL',s);ar=load('Grass004','Roughness',s);ah=load('Grass004','Displacement',s);aa=load('Grass004','AmbientOcclusion',s)
b=load('Ground037','Color',s);bn=load('Ground037','NormalGL',s);br=load('Ground037','Roughness',s);bh=load('Ground037','Displacement',s);ba=load('Ground037','AmbientOcclusion',s)
mask=noise(1024,1024,62,True)*.8+noise(1024,1024,21,True)*.45
mix=np.clip((mask-.62+((bh-bh.mean())-(ah-ah.mean()))*2.4)/.5,0,1)[...,None]
gl=lum(a)[...,None]
ga=(a*.82+gl*.18)*(.55+.45*aa[...,None])
gb=(b*.7+lum(b)[...,None]*.3)*.78*(.55+.45*ba[...,None])
gc=ga*(1-mix)+gb*mix
save(gc,'garden.webp',76)
save(np.dstack([an[...,:2]*(1-mix)+bn[...,:2]*mix,ar*(1-mix[...,0])+br*mix[...,0]]),'garden-n.jpg',72,True)

# --- Leaves ----------------------------------------------------------------
# Every leaf is a folded blade with its own slope. They are laid from the
# inside of the spray outwards, so shade and overlap come from real order.
def blade(size,ratio,angle,fold,tip,serr=0):
    k=int(size*1.12)+3;S=3
    y,x=np.mgrid[-k:k:(2*k*S)*1j,-k:k:(2*k*S)*1j].astype(np.float32)
    u=x*np.cos(angle)+y*np.sin(angle);v=-x*np.sin(angle)+y*np.cos(angle)
    t=(u/size+1)/2;bend=v-.13*size*np.sin(np.pi*np.clip(t,0,1))*tip
    w=ratio*size*np.sin(np.pi*np.clip(t,0,1)**.78)**.85
    if serr:w*=1+serr*np.abs(np.sin(t*42))
    inside=((np.abs(bend)<w)&(t>0)&(t<1)).astype(np.float32)
    side=np.sign(bend);q=np.abs(bend)/np.maximum(w,.5)
    vein=np.clip(1-np.abs(bend)/(.035*size+.35),0,1)
    ribs=np.clip(np.sin((t*13-q*1.6)*2*np.pi),0,1)**3*.10*(size>12)
    nv=side*fold*(1-.3*q);nu=(t-.5)*.75
    nx=nu*np.cos(angle)-nv*np.sin(angle);ny=nu*np.sin(angle)+nv*np.cos(angle)
    lig=1+.11*side-ribs*.6+.17*vein-.10*q**3-.08*(1-t)
    def down(a):return a.reshape(2*k,S,2*k,S).mean((1,3))
    m=down(inside);z=np.maximum(m,1e-4)
    return k,m,down(lig*inside)/z,down(nx*inside)/z,down(ny*inside)/z
N=1024
leafC=np.zeros((2*N,2*N,3),np.float32);leafA=np.zeros((2*N,2*N),np.float32);leafN=np.zeros((2*N,2*N,3),np.float32)
leafN[...,2]=.7
for cell in range(4):
    pine,bush,sparse=cell==3,cell==2,cell==1
    C=np.zeros((N,N,3),np.float32);A=np.zeros((N,N),np.float32);G=np.zeros((N,N,3),np.float32);G[...,2]=.6
    twig=Image.new('L',(N*2,N*2));pen=ImageDraw.Draw(twig);ends=[]
    def grow(x,y,a,d,w,o):
        px,py=x,y
        for s in range(5):
            a+=rng.normal()*.10;nx,ny=px+np.sin(a)*d/5,py-np.cos(a)*d/5
            pen.line((px*2,py*2,nx*2,ny*2),255,max(2,int(w*2*(1-s*.08))));px,py=nx,ny
        ends.append((px,py))
        if o:
            for j in(-1,0,1):grow(px,py,a+j*rng.uniform(.38,.85),d*rng.uniform(.52,.72),w*.58,o-1)
    if not bush and not pine:
        for j in range(-2,3):grow(512,995,j*.42,[270,315,350,315,270][j+2],13,2)
    elif pine:
        for j in range(17):
            y=930-j*47;grow(512,y,-1.05 if j%2 else 1.05,(y*.42+40)*rng.uniform(.7,1),5,0)
        pen.line((1024,1990,1024,200),255,20)
    t=np.asarray(twig.resize((N,N),Image.LANCZOS),np.float32)/255
    C+=t[...,None]*np.array([.36,.33,.26]);A=np.maximum(A,t)
    clumps=[]
    n=[112,86,120,210][cell]
    for i in range(n):
        a=rng.uniform(0,2*np.pi);rad=np.sqrt(rng.uniform())
        w=rad*(352+52*np.sin(a*6)+30*np.sin(11*a))*(.86 if sparse else 1)
        x,y=512+np.cos(a)*w,500+np.sin(a)*w*1.03
        if not bush and not pine and i%(2 if sparse else 4)==0:x,y=ends[rng.integers(len(ends))]
        x=np.clip(x,96,N-96);y=np.clip(y,84,N-90)
        if pine:
            y=rng.uniform(150,925);span=(y*.40+30);x=512+rng.uniform(-1,1)*span
        front=rng.uniform()
        clumps.append((front+.25*(1-y/N),x,y,(rng.uniform(52,100) if not sparse else rng.uniform(38,78))*(.62 if pine else 1)))
    clumps.sort()
    bank=[]
    for i in range(110):
        if pine:p=(rng.uniform(13,22),rng.uniform(.10,.15),0,.3,rng.uniform(-1,1))
        elif bush:p=(rng.uniform(11,18),rng.uniform(.27,.37),0,rng.uniform(.25,.7),rng.uniform(-1,1))
        else:p=(rng.uniform(8,14),rng.uniform(.26,.38),0,rng.uniform(.25,.7),rng.uniform(-1,1))
        ang=i/110*2*np.pi
        bank.append((ang,blade(p[0],p[1],ang,p[3],p[4])))
    total=len(clumps)
    for q,(z,cx,cy,R) in enumerate(clumps):
        depth=(q+1)/total
        count=int((56 if pine else 104 if not sparse else 62)*(R/75)**1.4)
        for l in range(count):
            a=rng.uniform(0,2*np.pi);rad=np.sqrt(rng.uniform())
            if pine:x,y=cx+np.cos(a)*rad*R*1.25,cy+np.sin(a)*rad*R*.55
            else:x,y=cx+np.cos(a)*rad*R,cy+np.sin(a)*rad*R*.86
            grow_dir=np.arctan2(np.sin(a)-(.5 if not pine else .15),np.cos(a)+1e-3)+rng.normal()*.55
            if pine:grow_dir=(-.45 if x>512 else np.pi+.45)+rng.normal()*.42
            ang,(k,m,lig,bx,by)=bank[int((grow_dir%(2*np.pi))/(2*np.pi)*110)%110]
            ix,iy=int(x),int(y)
            if ix-k<8 or iy-k<8 or ix+k>N-8 or iy+k>N-8:continue
            s=(slice(iy-k,iy+k),slice(ix-k,ix+k))
            up=(1-np.sin(a)*rad)*.5;inner=l/count
            v=(.46+.38*depth)*(.62+.38*inner)*(.80+.30*up)*rng.uniform(.86,1.12)
            hue=rng.normal()*.045
            tint=np.array([.80+hue,.86,.55-hue])*(1.02 if rng.uniform()>.035 else 1.12)
            c=np.clip(tint*v*lig[...,None],0,1)
            sx=np.cos(a)*rad*.55+bx*.62;sy=np.sin(a)*rad*.55+by*.62
            C[s]=C[s]*(1-m[...,None])+c*m[...,None]
            A[s]=np.maximum(A[s],m)
            G[s]=G[s]*(1-m[...,None])+np.dstack([sx,-sy,np.full_like(sx,min(1,v*1.15))])*m[...,None]
    # Match the mean value of the hand-drawn sheet, for the same exposure.
    C*=.52/max(.01,(lum(C)*A).sum()/A.sum());C=np.where(C>.7,.7+.3*np.tanh((C-.7)/.3),C)
    s=(slice(cell//2*N,cell//2*N+N),slice(cell%2*N,cell%2*N+N))
    leafC[s]=C;leafA[s]=A;leafN[s]=G
keep=leafA>.05
idx=nd.distance_transform_edt(~keep,return_distances=False,return_indices=True)
leafC=np.where(keep[...,None],leafC,leafC[tuple(idx)])
save(np.dstack([leafC,leafA]),'leaves.webp',74)
half=lambda a:a.reshape(N,2,N,2,-1).mean((1,3))
g=half(leafN);save(np.dstack([np.clip(g[...,:2],-.95,.95)*.5+.5,g[...,2]]),'leaves-n.jpg',74,True)
