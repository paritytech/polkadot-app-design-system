import json,sys,math
# CIELAB L* ("tone") <-> relative luminance Y. WCAG contrast depends only on Y, so only on L*.
def Y_from_L(L): 
    f=(L+16)/116; return f**3 if f**3>216/24389 else L/(24389/27)
def L_from_Y(Y): return 116*(Y**(1/3))-16 if Y>216/24389 else Y*24389/27
def cr_t(a,b):
    ya,yb=Y_from_L(a),Y_from_L(b); ya,yb=max(ya,yb),min(ya,yb); return (ya+.05)/(yb+.05)
# 1) worst-case contrast for a given tone difference
for d in (30,40,45,50,55,60):
    print(f"tone diff {d}: min contrast {min(cr_t(t,t+d) for t in [x/10 for x in range(0,int((100-d)*10)+1)]):.2f}")
# 2) HSL lightness is not perceptual: same HSL L=50%, contrast vs white
def lin(c): return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def Yhex(h): r,g,b=[lin(int(h[i:i+2],16)/255) for i in (0,2,4)]; return .2126*r+.7152*g+.0722*b
for name,h in [('yellow hsl(60,100%,50%)','FFFF00'),('blue hsl(240,100%,50%)','0000FF'),('green hsl(120,100%,50%)','00FF00')]:
    y=Yhex(h); print(f"{name}: white-on contrast {(1.05)/(y+.05):.2f}, tone {L_from_Y(y):.0f}")
# 3) tones of current tokens
d=json.load(open(sys.argv[1])); T=['BerlinNight','BerlinDay','Lisbon','Malta','Tokyo']
keys=['bg.surface.main','bg.surface.container','bg.surface.nested','fg.primary','fg.secondary','fg.tertiary','fg.disabled','bg.action.primary','fg.primaryInverted','stroke.primary','bg.status.warning']
print(f"\n{'token tone (L*)':26}"+''.join(f"{t[:11]:>12}" for t in T))
for k in keys:
    print(f"{k:26}"+''.join(f"{L_from_Y(Yhex(d['themes'][t][k][1][2:])):12.0f}" for t in T))
