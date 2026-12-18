import math,sys,json
# --- color math: CIE LCh(ab) <-> sRGB, D65
def lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def gam(c): return 12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055
Xn,Yn,Zn=0.95047,1.0,1.08883
def hex2lch(h):
    r,g,b=[lin(int(h[i:i+2],16)/255) for i in (0,2,4)]
    X=.4124*r+.3576*g+.1805*b; Y=.2126*r+.7152*g+.0722*b; Z=.0193*r+.1192*g+.9505*b
    f=lambda t: t**(1/3) if t>216/24389 else (24389/27*t+16)/116
    fx,fy,fz=f(X/Xn),f(Y/Yn),f(Z/Zn); L=116*fy-16; a=500*(fx-fy); b2=200*(fy-fz)
    return L, math.hypot(a,b2), math.degrees(math.atan2(b2,a))%360
def lch2rgb(L,C,H):
    a=C*math.cos(math.radians(H)); b=C*math.sin(math.radians(H))
    fy=(L+16)/116; fx=fy+a/500; fz=fy-b/200
    inv=lambda t: t**3 if t**3>216/24389 else (116*t-16)/(24389/27)
    X,Y,Z=Xn*inv(fx),Yn*inv(fy),Zn*inv(fz)
    r=3.2406*X-1.5372*Y-.4986*Z; g=-.9689*X+1.8758*Y+.0415*Z; bb=.0557*X-.2040*Y+1.0570*Z
    return r,g,bb
def lch(L,C,H):
    lo,hi=0,C  # keep tone exact, reduce chroma until in sRGB gamut
    if all(-1e-4<=v<=1+1e-4 for v in lch2rgb(L,C,H)): lo=C
    else:
        for _ in range(30):
            m=(lo+hi)/2
            if all(-1e-4<=v<=1+1e-4 for v in lch2rgb(L,m,H)): lo=m
            else: hi=m
    return ''.join(f"{round(min(1,max(0,gam(min(1,max(0,v)))))*255):02X}" for v in lch2rgb(L,lo,H))
def Y(h): r,g,b=[lin(int(h[i:i+2],16)/255) for i in (0,2,4)]; return .2126*r+.7152*g+.0722*b
def cr(a,b): ya,yb=sorted([Y(a),Y(b)]); return (yb+.05)/(ya+.05)
# --- seeds: hue + chroma pulled from today's themes
d=json.load(open(sys.argv[1]))['themes']
seed=lambda t,k: hex2lch(d[t][k][1][2:])
S={'Berlin':(seed('BerlinNight','bg.surface.container')[2],4,4),
   'Lisbon':(seed('Lisbon','bg.action.primary')[2],60,14),
   'Malta':(seed('Malta','bg.action.primary')[2],45,12),
   'Tokyo':(seed('Tokyo','bg.action.primary')[2],60,10)}
# --- ONE role->tone table per mode (this is the whole "design decision")
#     (tone, chroma multiplier: 's' surface chroma, 'a' accent chroma)
LIGHT={'main':(95,'s'),'container':(100,'s0'),'nested':(90,'s'),
       'fg.primary':(12,'f'),'fg.secondary':(36,'f'),'fg.tertiary':(48,'f'),'fg.disabled':(68,'f'),
       'action.primary':(40,'a'),'on.action':(100,'0'),'stroke':(78,'s')}
DARK ={'main':(4,'s'),'container':(10,'s'),'nested':(17,'s'),
       'fg.primary':(95,'f0'),'fg.secondary':(72,'f'),'fg.tertiary':(58,'f'),'fg.disabled':(38,'f'),
       'action.primary':(88,'a'),'on.action':(8,'s'),'stroke':(30,'s')}
STATUS={'error':(27,70,46,100),'success':(140,60,46,100),'warning':(75,80,80,10)}  # hue, chroma, fill tone, on-fill tone
def build(name,mode):
    h,ca,cs=S[name]; tab=LIGHT if mode=='light' else DARK; out={}
    for role,(t,c) in tab.items():
        C={'s':cs,'s0':cs*0.3,'f':min(ca*0.5,30) if ca>10 else 4,'f0':cs*0.5,'a':ca,'0':0}[c]
        out[role]=lch(t,C,h)
    for s,(sh,sc,ft,ot) in STATUS.items():
        out['status.'+s]=lch(ft,sc,sh); out['on.'+s]=lch(ot,0 if ot>90 else 20,sh)
    return out
themes=[('Berlin','dark','Berlin Night'),('Berlin','light','Berlin Day'),('Lisbon','light','Lisbon'),('Malta','light','Malta'),('Tokyo','light','Tokyo'),('Lisbon','dark','Lisbon · dark (free)'),('Tokyo','dark','Tokyo · dark (free)')]
gen={lab:build(n,m) for n,m,lab in themes}
json.dump(gen,open(sys.argv[2],'w'),indent=1)
# report worst case per rule
rules=[('text  ≥4.5','fg.primary',['main','container','nested']),('text  ≥4.5','fg.secondary',['main','container','nested']),
       ('icon  ≥3.0','fg.tertiary',['main','container','nested']),('text  ≥4.5','on.action',['action.primary']),
       ('text  ≥4.5','on.error',['status.error']),('text  ≥4.5','on.success',['status.success']),('text  ≥4.5','on.warning',['status.warning'])]
print(f"{'rule':12}{'fg':14}{'worst bg':16}"+''.join(f"{l[:12]:>13}" for _,_,l in themes))
for r,fg,bgs in rules:
    vals=[min(cr(gen[l][fg],gen[l][b]) for b in bgs) for _,_,l in themes]
    print(f"{r:12}{fg:14}{'/'.join(x[:4] for x in bgs):16}"+''.join(f"{v:13.2f}" for v in vals))
print("nested vs main:",' '.join(f"{cr(gen[l]['nested'],gen[l]['main']):.2f}" for _,_,l in themes))
