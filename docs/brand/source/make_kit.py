import os, re, sys
sys.path.insert(0,'.')
from build import *
OUT="../kit"
for d in ("symbol","lockup","wordmark","icons"): os.makedirs(f"{OUT}/{d}",exist_ok=True)
def put(path,s): open(f"{OUT}/{path}","w").write(s)

# palettes: name -> (ink, accent)
PAL={"color":(INK,EMBER),"reversed":(PAPER,EMBER),"black":("#000000","#000000"),"white":("#FFFFFF","#FFFFFF"),"ember":(EMBER,EMBER)}
def geom(name,small=False):
    if small: return dict(w=40,r_in=16,ball=34)
    return dict(w=26,r_in=25,ball=26) if name in("reversed","white") else dict(w=28,r_in=24,ball=26)  # reversed marks are thinned slightly

# ---- symbols ----
for n,(ink,acc) in PAL.items():
    put(f"symbol/motionwright-symbol-{n}.svg", symbol_svg(ink,acc,title=f"Motionwright symbol ({n})",**geom(n)))
    put(f"symbol/motionwright-symbol-small-{n}.svg", symbol_svg(ink,acc,title=f"Motionwright symbol, small-size cut ({n})",**geom(n,True)))

# ---- wordmark ----
FS=128
for n,(ink,acc) in PAL.items():
    g,w,cap=wordmark("Motionwright",FS,ink,acc)
    asc=CAP*FS/UPM; desc=tt["OS/2"].sTypoDescender*FS/UPM
    pad=24; H=asc+(-desc)+2*pad+8
    put(f"wordmark/motionwright-wordmark-{n}.svg",
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f2(w+2*pad)} {f2(H)}" role="img"><title>Motionwright</title><g transform="translate({pad} {f2(pad+asc+4)})">{g}</g></svg>')

# ---- lockups ----
def tight_symbol(n,Hs):
    gm=geom(n); d,(R,base,b),(x0,y0,x1,y1)=symbol_parts(**gm)
    k=Hs/(y1-y0); ink,acc=PAL[n]
    inner=(f'<path fill="{ink}" d="{d}"/><circle cx="{f2(R)}" cy="{f2(base)}" r="{b}" fill="{acc}"/>')
    return inner,k,(x0,y0,x1,y1)
def lockup_h(n):
    ink,acc=PAL[n]; Hs=176; P=32; gap=60
    inner,k,(x0,y0,x1,y1)=tight_symbol(n,Hs); symW=(x1-x0)*k
    g,wmW,cap=wordmark("Motionwright",FS,ink,acc)
    W=P+symW+gap+wmW+P; H=Hs+2*P
    # centre the wordmark's cap-height band on the symbol's centre line
    baseline=P+Hs/2+cap/2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f2(W)} {f2(H)}" role="img"><title>Motionwright</title>'
            f'<g id="symbol" transform="translate({f2(P-x0*k)} {f2(P-y0*k)}) scale({f2(k)})">{inner}</g>'
            f'<g id="wordmark" transform="translate({f2(P+symW+gap)} {f2(baseline)})">{g}</g></svg>')
def lockup_s(n):
    ink,acc=PAL[n]; Hs=176; P=32; gap=48; fs=92
    inner,k,(x0,y0,x1,y1)=tight_symbol(n,Hs); symW=(x1-x0)*k
    g,wmW,cap=wordmark("Motionwright",fs,ink,acc)
    W=max(symW,wmW)+2*P; desc=-tt["OS/2"].sTypoDescender*fs/UPM
    H=P+Hs+gap+cap+desc+P
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f2(W)} {f2(H)}" role="img"><title>Motionwright</title>'
            f'<g id="symbol" transform="translate({f2((W-symW)/2-x0*k)} {f2(P-y0*k)}) scale({f2(k)})">{inner}</g>'
            f'<g id="wordmark" transform="translate({f2((W-wmW)/2)} {f2(P+Hs+gap+cap)})">{g}</g></svg>')
for n in PAL:
    put(f"lockup/motionwright-horizontal-{n}.svg", lockup_h(n))
    put(f"lockup/motionwright-stacked-{n}.svg", lockup_s(n))

# ---- app icon / favicon / avatar (ink tile, paper m, ember ball) ----
def tile(size, rx_frac, scale, small=False, name=""):
    gm=geom("reversed",small) if not small else geom("x",True)
    d,(R,base,b),(x0,y0,x1,y1)=symbol_parts(**gm)
    cx=(x0+x1)/2; cy=(y0+y1)/2-(y1-y0)*0.01
    k=size*scale/ (max(x1-x0,y1-y0)); tx=size/2-cx*k; ty=size/2-cy*k
    rx=size*rx_frac
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}" role="img"><title>Motionwright {name}</title>'
            f'<rect width="{size}" height="{size}" rx="{f2(rx)}" fill="{INK}"/>'
            f'<g transform="translate({f2(tx)} {f2(ty)}) scale({f2(k)})"><path fill="{PAPER}" d="{d}"/><circle cx="{f2(R)}" cy="{f2(base)}" r="{b}" fill="{EMBER}"/></g></svg>')
put("icons/app-icon.svg", tile(1024,0.224,0.58,False,"app icon"))
put("icons/app-icon-small.svg", tile(256,0.224,0.66,True,"app icon, small cut"))
put("icons/favicon.svg", tile(64,0.22,0.68,True,"favicon"))
put("icons/avatar-square.svg", tile(1024,0.0,0.50,False,"avatar"))
put("icons/maskable-icon.svg", tile(512,0.0,0.50,False,"maskable icon"))
put("icons/apple-touch-icon.svg", tile(180,0.0,0.58,False,"apple touch icon"))
print("ok", sorted(os.listdir(OUT+"/lockup"))[:3])
