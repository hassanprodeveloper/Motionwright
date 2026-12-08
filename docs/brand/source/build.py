import math, json
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import ControlBoundsPen

INK="#14110F"; EMBER="#F2542D"; PAPER="#FAF7F2"; WHITE="#FFFFFF"
f2=lambda v: ("%.2f"%v).rstrip("0").rstrip(".")

# ---------- symbol: filled outline of an "m" built from arcs, plus a ball foot ----------
def symbol_parts(w=28, r_in=24, ball=26, ox=0, oy=0, base=218):
    h=w/2; rc=r_in+h; ro=r_in+w
    # stems spaced 2*rc apart so the two humps share the middle stem
    M=128+ox; L=M-2*rc; R=M+2*rc; base+=oy; top_y=base-90
    c1=(L+M)/2; iy=top_y-math.sqrt(ro**2-(M-c1)**2)
    d=(f"M{f2(L-h)} {f2(base)} V{f2(top_y)} A{f2(ro)} {f2(ro)} 0 0 1 {f2(M)} {f2(iy)} A{f2(ro)} {f2(ro)} 0 0 1 {f2(R+h)} {f2(top_y)} V{f2(base)} "
       f"A{f2(h)} {f2(h)} 0 0 1 {f2(R-h)} {f2(base)} V{f2(top_y)} A{f2(r_in)} {f2(r_in)} 0 0 0 {f2(M+h)} {f2(top_y)} V{f2(base)} "
       f"A{f2(h)} {f2(h)} 0 0 1 {f2(M-h)} {f2(base)} V{f2(top_y)} A{f2(r_in)} {f2(r_in)} 0 0 0 {f2(L+h)} {f2(top_y)} V{f2(base)} "
       f"A{f2(h)} {f2(h)} 0 0 1 {f2(L-h)} {f2(base)} Z")
    bbox=(L-h, top_y-ro, max(R+h,R+ball), base+ball)   # x0,y0,x1,y1
    return d,(R,base,ball),bbox
def symbol_svg(ink=INK, accent=EMBER, w=28, r_in=24, ball=26, title="Motionwright symbol", canvas=256, small=False):
    d,(R,base,b),(x0,y0,x1,y1)=symbol_parts(w,r_in,ball)
    # centre optically: equal side margins, slightly higher than geometric centre
    tx=canvas/2-(x0+x1)/2; ty=canvas/2-(y0+y1)/2-canvas*0.012
    d,(R,base,b),_=symbol_parts(w,r_in,ball,ox=tx,oy=ty)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {canvas} {canvas}" width="{canvas}" height="{canvas}" role="img" aria-labelledby="t">'
            f'<title id="t">{title}</title><path id="m" fill="{ink}" d="{d}"/><circle id="node" cx="{f2(R)}" cy="{f2(base)}" r="{b}" fill="{accent}"/></svg>')
def symbol_inner(ink=INK, accent=EMBER, w=28, r_in=24, ball=26, canvas=256, small=False):
    s=symbol_svg(ink,accent,w,r_in,ball,"x",canvas); import re
    return re.sub(r"^<svg[^>]*>(<title[^>]*>.*?</title>)?","",s,flags=re.S).replace("</svg>","")

# ---------- wordmark: Manrope (OFL), outlined, kerned, with round ember nodes for the i-dots ----------
FONT="fonts/Manrope-700.ttf"
tt=TTFont(FONT); gs=tt.getGlyphSet(); order=tt.getGlyphOrder(); UPM=tt["head"].unitsPerEm; CAP=tt["OS/2"].sCapHeight
hbf=hb.Font(hb.Face(hb.Blob.from_file_path(FONT)))
def shape(text):
    buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hbf,buf,{"kern":True,"liga":False})
    return [(order[i.codepoint],p.x_advance,p.x_offset) for i,p in zip(buf.glyph_infos,buf.glyph_positions)]
def contours(rec):
    cs=[];cur=[]
    for op,args in rec.value:
        if op=="moveTo" and cur: cs.append(cur);cur=[]
        cur.append((op,args))
    if cur: cs.append(cur)
    return cs
def wordmark(text, fs, ink=INK, accent=EMBER, track=0.0):
    s=fs/UPM; x=0.0; paths=[]; dots=[]
    for name,adv,off in shape(text):
        rec=DecomposingRecordingPen(gs); gs[name].draw(rec)
        cs=contours(rec)
        keep=cs
        if name=="i" and len(cs)==2:
            bounds=[]
            for c in cs:
                bp=ControlBoundsPen(gs); 
                for op,a in c: getattr(bp,op)(*a)
                bounds.append(bp.bounds)
            di=0 if bounds[0][1]>bounds[1][1] else 1   # higher yMin = the dot
            bx0,by0,bx1,by1=bounds[di]; keep=[cs[1-di]]
            cx=(bx0+bx1)/2; cy=(by0+by1)/2; r=(bx1-bx0)/2*1.12
            dots.append(((x+off+cx)*s, -cy*s, r*s))
        sp=SVGPathPen(gs, ntos=f2); tp=TransformPen(sp,(s,0,0,-s,(x+off)*s,0))
        for c in keep:
            for op,a in c: getattr(tp,op)(*a)
        paths.append(sp.getCommands())
        x+=adv+track*UPM
    width=(x-track*UPM)*s
    g=f'<path fill="{ink}" d="{"".join(paths)}"/>'+"".join(f'<circle cx="{f2(cx)}" cy="{f2(cy)}" r="{f2(r)}" fill="{accent}"/>' for cx,cy,r in dots)
    return g,width,CAP*s
