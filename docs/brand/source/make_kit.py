import os, re, sys
sys.path.insert(0,'.')
from build import *
OUT="../kit"
for d in ("symbol","lockup","wordmark","icons"): os.makedirs(f"{OUT}/{d}",exist_ok=True)
def put(path,s): open(f"{OUT}/{path}","w").write(s)

# palettes: name -> (ink, accent)
PAL={"color":(INK,EMBER),"reversed":(PAPER,EMBER),"black":("#000000","#000000"),"white":("#FFFFFF","#FFFFFF"),"ember":(EMBER,EMBER)}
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
tile=tile_svg
put("icons/app-icon.svg", tile(1024,0.224,0.58,False,"app icon"))
put("icons/app-icon-small.svg", tile(256,0.224,0.66,True,"app icon, small cut"))
put("icons/favicon.svg", tile(64,0.22,0.68,True,"favicon"))
put("icons/avatar-square.svg", tile(1024,0.0,0.50,False,"avatar"))
put("icons/maskable-icon.svg", tile(512,0.0,0.50,False,"maskable icon"))
put("icons/apple-touch-icon.svg", tile(180,0.0,0.58,False,"apple touch icon"))
print("ok", sorted(os.listdir(OUT+"/lockup"))[:3])
