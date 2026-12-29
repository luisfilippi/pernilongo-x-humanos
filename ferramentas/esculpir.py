"""Esculpe os personagens com campos de distância (SDF), cria os pesos dos ossos e grava modelos.json.
Uso: python3 esculpir.py   (precisa de numpy, scikit-image e fast-simplification)"""
import numpy as np, json, base64, sys, os
from skimage.measure import marching_cubes
import fast_simplification as fs
A = np.array
def hexc(h):
    h = h.lstrip('#'); h = ''.join(c*2 for c in h) if len(h) == 3 else h; return A([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    return A([[1,0,0],[0,cx,-sx],[0,sx,cx]]) @ A([[cy,0,sy],[0,1,0],[-sy,0,cy]]) @ A([[cz,-sz,0],[sz,cz,0],[0,0,1]])
class Modelo:
    def __init__(s, nome): s.nome = nome; s.sep = {}; s.ossos = []; s.prims = {}; s.tubos = []; s.vox = {}; s.alvo = {}; s.tau = .035
    def osso(s, n, pai, p): s.ossos.append((n, pai, A(p, float))); return n
    def ix(s, n): return [o[0] for o in s.ossos].index(n)
    def parte(s, n, vox, alvo): s.prims[n] = []; s.vox[n] = vox; s.alvo[n] = alvo; s.at = n
    def add(s, f, b, cor, osso, k=.03, r=.75, m=0, corte=False, c2=.010):
        at = s.sep.get(id(cor)) or s.sep.get(cor if isinstance(cor, str) else None) or s.at
        if r <= .13: at = 'olhos'+(cor if isinstance(cor, str) else 'f')
        if at not in s.prims: s.prims[at] = []; s.vox[at] = None if at.startswith('olhos') else s.vox[s.at]; s.alvo[at] = (260 if cor in ('#fff', '#ffffff') and r < .06 else 760) if at.startswith('olhos') else s.alvo[s.at]
        s.prims[at].append(dict(f=f, b=b, cor=cor if callable(cor) else hexc(cor), osso=s.ix(osso), k=k, r=r, m=m, corte=corte, tc=c2))
    def ell(s, c, rad, cor, osso, R=None, **kw):
        c, rad = A(c, float), A(rad if hasattr(rad, '__len__') else [rad]*3, float); R = np.eye(3) if R is None else R
        def f(p):
            q = (p-c) @ R; k0 = np.linalg.norm(q/rad, axis=-1); k1 = np.linalg.norm(q/rad**2, axis=-1); return np.where(k1 < 1e-9, -rad.min(), k0*(k0-1)/np.maximum(k1, 1e-9))
        s.add(f, (c-rad.max(), c+rad.max()), cor, osso, **kw)
    def cap(s, a, b, ra, rb, cor, osso, **kw):
        a, b = A(a, float), A(b, float); d = b-a; L = max(d @ d, 1e-9)
        def f(p): t = np.clip(((p-a) @ d)/L, 0, 1); return np.linalg.norm(p-a-t[..., None]*d, axis=-1)-(ra+(rb-ra)*t)
        m = max(ra, rb); s.add(f, (np.minimum(a, b)-m, np.maximum(a, b)+m), cor, osso, **kw)
    def cx(s, c, h, r0, cor, osso, R=None, **kw):
        c, h = A(c, float), A(h, float); R = np.eye(3) if R is None else R
        def f(p): q = np.abs((p-c) @ R)-h+r0; return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r0
        m = np.linalg.norm(h); s.add(f, (c-m, c+m), cor, osso, **kw)
    def par(s, fn, *a, **kw):  # espelha em x: nomes com * viram E/D
        for sx, l in ((-1, 'E'), (1, 'D')): fn(sx, l)
    def tubo(s, pts, rs, cores, ossos, n=7, r=.6, m=0): s.tubos.append((A(pts, float), rs, cores, ossos, n, r, m))
    def campo(s, prims, p):
        d = np.full(p.shape[:-1], 1e3)
        for q in prims:
            e = q['f'](p); k = q['k']
            if q['corte']: h = np.clip(.5-.5*(d+e)/k, 0, 1); d = d*(1-h)-e*h+k*h*(1-h)
            else: h = np.clip(.5+.5*(e-d)/k, 0, 1); d = e*(1-h)+d*h-k*h*(1-h)
        return d
    def gera(s):
        P, N, C, M, BI, BW, F = [], [], [], [], [], [], []; base = 0; nb = len(s.ossos)
        for nome, prims in s.prims.items():
            if not prims: continue
            v = s.vox[nome] or max(.0022, min(.012, np.median([np.max(q['b'][1]-q['b'][0]) for q in prims])/11)); lo = np.min([q['b'][0] for q in prims if not q['corte']], 0)-v*4; hi = np.max([q['b'][1] for q in prims if not q['corte']], 0)+v*4; dim = np.ceil((hi-lo)/v).astype(int)+1
            g = np.stack(np.meshgrid(*[lo[i]+np.arange(dim[i])*v for i in range(3)], indexing='ij'), -1); d = s.campo(prims, g)
            ve, fa, _, _ = marching_cubes(d, 0, spacing=(v,)*3); ve = ve+lo; fa = fa[:, ::-1]
            if len(fa) > s.alvo[nome]: ve, fa = fs.simplify(ve.astype(np.float32), fa.astype(np.int32), 1-s.alvo[nome]/len(fa), agg=4)
            ve = ve.astype(float); e = v*.5
            for _ in range(2):
                n = np.stack([s.campo(prims, ve+dx)-s.campo(prims, ve-dx) for dx in np.eye(3)*e], -1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); ve = ve-n*np.clip(s.campo(prims, ve), -v, v)[:, None]
            # orientação das faces
            fn = np.cross(ve[fa[:, 1]]-ve[fa[:, 0]], ve[fa[:, 2]]-ve[fa[:, 0]]); 
            if (np.einsum('ij,ij->i', fn, n[fa[:, 0]]) < 0).mean() > .5: fa = fa[:, ::-1]
            D = np.stack([np.abs(q['f'](ve)) if q['corte'] else q['f'](ve) for q in prims], 1); tc = A([q['tc'] for q in prims]); w = np.exp(-(D-D.min(1, keepdims=True))/tc); w /= w.sum(1, keepdims=True)
            col = np.zeros((len(ve), 3)); 
            for i, q in enumerate(prims): col += w[:, i:i+1]*(q['cor'](ve) if callable(q['cor']) else q['cor'])
            rg = w @ A([q['r'] for q in prims]); mk = w @ A([q['m'] for q in prims], float)
            B = np.full((len(ve), nb), 9.); 
            for i, q in enumerate(prims):
                if not q['corte']: B[:, q['osso']] = np.minimum(B[:, q['osso']], D[:, i])
            bw = np.exp(-(B-B.min(1, keepdims=True))/s.tau); ii = np.argsort(-bw, 1)[:, :4]; ww = np.take_along_axis(bw, ii, 1)
            if ii.shape[1] < 4: ii = np.pad(ii, ((0, 0), (0, 4-ii.shape[1]))); ww = np.pad(ww, ((0, 0), (0, 4-ww.shape[1])))
            ww /= ww.sum(1, keepdims=True)
            P.append(ve); N.append(n); C.append(col); M.append(np.stack([rg, mk], 1)); BI.append(ii); BW.append(ww); F.append(fa+base); base += len(ve)
        for pts, rs, cores, ossos, ns, r, m in s.tubos:
            k = len(pts); vs = []; nn = []; cc = []; bi = []; bw = []; up = A([.13, .97, .21])
            for i in range(k):
                t = pts[min(i+1, k-1)]-pts[max(i-1, 0)]; t /= np.linalg.norm(t)+1e-9; a = np.cross(t, up); a /= np.linalg.norm(a)+1e-9; b = np.cross(t, a)
                for j in range(ns): u = 2*np.pi*j/ns; q = a*np.cos(u)+b*np.sin(u); vs.append(pts[i]+q*rs[i]); nn.append(q); cc.append(hexc(cores[i] if isinstance(cores, (list, tuple)) else cores)); o = ossos[i] if isinstance(ossos, (list, tuple)) else ossos; bi.append([s.ix(o), 0, 0, 0]); bw.append([1, 0, 0, 0])
            f = []
            for i in range(k-1):
                for j in range(ns): a, b, c, d = i*ns+j, i*ns+(j+1) % ns, (i+1)*ns+j, (i+1)*ns+(j+1) % ns; f += [[a, c, b], [b, c, d]]
            f += [[0, j, j+1] for j in range(1, ns-1)]+[[(k-1)*ns, (k-1)*ns+j+1, (k-1)*ns+j] for j in range(1, ns-1)]
            f = A(f); vs = A(vs); fnn = np.cross(vs[f[:, 1]]-vs[f[:, 0]], vs[f[:, 2]]-vs[f[:, 0]]); f = f if np.einsum('ij,ij->i', fnn, A(nn)[f[:, 0]]).mean() > 0 else f[:, ::-1]
            P.append(vs); N.append(A(nn)); C.append(A(cc)); M.append(np.tile([r, m], (len(vs), 1))); BI.append(A(bi)); BW.append(A(bw, float)); F.append(f+base); base += len(vs)
        P, N, C, M, BI, BW, F = [np.concatenate(x) for x in (P, N, C, M, BI, BW, F)]; esc = float(np.abs(P).max())
        b64 = lambda a, t: base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode(); w = np.round(BW*255); w[:, 0] += 255-w.sum(1)
        print(s.nome, 'vértices', len(P), 'triângulos', len(F), 'ossos', nb, flush=True)
        return dict(n=s.nome, e=esc, v=len(P), t=len(F), ossos=[[n, s.ix(p) if p else -1, *[round(float(x), 4) for x in c]] for n, p, c in s.ossos], p=b64(np.round(P/esc*32767), '<i2'), no=b64(np.round(N*127), 'i1'), c=b64(np.clip(np.c_[C, M[:, :1]]*255, 0, 255), 'u1'), m=b64(np.clip(M[:, 1]*255, 0, 255), 'u1'), bi=b64(BI, 'u1'), bw=b64(np.clip(w, 0, 255), 'u1'), f=b64(F, '<u2'))

# ------------------------------------------------------------------ gente (chibi: cabeça = metade do corpo)
def humano(nome, pele='#e8b48a', camisa='#d8452f', calca='#33415e', cabelo='#2b1a14', sapato='#2f6fd0', barriga=0., alt=1., estilo='curto', bigode=False, saia=False, regata=False, bone=None, avental=None, oculos=False, estampa=None, colete=False, velho=False, detalhe='#ffffff', olho='#5a3218', cilios=False):
    m = Modelo(nome); m.osso('quadril', None, (0, .36, 0)); m.osso('tr', 'quadril', (0, .4, 0)); m.osso('cab', 'tr', (0, .74, 0))
    for s, l in ((-1, 'E'), (1, 'D')):
        m.osso('b'+l, 'tr', (s*.165, .665, 0)); m.osso('b'+l+'2', 'b'+l, (s*.245, .555, 0)); m.osso('m'+l, 'b'+l+'2', (s*.31, .45, 0)); m.osso('p'+l, 'quadril', (s*.085, .34, 0)); m.osso('p'+l+'2', 'p'+l, (s*.09, .2, 0)); m.osso('pe'+l, 'p'+l+'2', (s*.092, .075, 0))
    m.tau = .035; esc = hexc(pele)*A([.93, .74, .7])
    def cam(p):
        c = np.tile(hexc(camisa), (len(p), 1)); x, y, z = p.T
        if estampa == 'flor': q = p*24; h = np.sin(q[:, 0]*1.2+np.sin(q[:, 1])*1.2)*np.sin(q[:, 1]*1.15+np.cos(q[:, 0]*.9)+q[:, 2]*.6); c[h > .55] = hexc('#fff0c8'); c[h > .84] = hexc('#ff5f80')
        if estampa == 'listra': c[np.sin(y*88+.8) > .1] = hexc(detalhe)
        if estampa == 'time': c[np.abs(x) < .03] = hexc(detalhe); c[y > .68] = hexc(detalhe)
        if colete: c[(np.abs(y-.5) < .018) | (np.abs(np.abs(x)-.075) < .016)] = hexc('#f4fbff')
        if avental: c[(z < -.02) & (np.abs(x) < .115) & (y < .6)] = hexc(avental)
        return c
    m.parte('camisa', .0085, 9000 if estampa or colete or avental else 2600); m.parte('calca', .0095, 1700); m.parte('sapato', .0085, 1100); m.parte('pele', .0085, 2300)
    P = lambda n: setattr(m, 'at', n); P('camisa')
    m.ell((0, .565, 0), (.158, .15, .125), cam, 'tr', k=.05, r=.8); m.ell((0, .47, -barriga*.4), (.165+barriga*.4, .13+barriga*.3, .135+barriga), cam, 'tr', k=.06, r=.8)
    if colete: m.cx((0, .56, 0), (.16, .13, .13), .06, cam, 'tr', k=.03, r=.8)
    P('calca'); pc = camisa if saia else calca
    if saia: P('camisa'); m.cap((0, .47, 0), (0, .3, 0), .155, .21, cam, 'quadril', k=.05, r=.8); m.ell((0, .235, 0), (.235, .06, .215), cam, 'quadril', k=.06, r=.8); P('calca')
    m.ell((0, .385, -barriga*.2), (.155+barriga*.3, .085, .125+barriga*.6), pc, 'quadril', k=.04, r=.85)
    for s, l in ((-1, 'E'), (1, 'D')):
        o, e, h = A([s*.15, .665, 0]), A([s*.245, .555, 0]), A([s*.31, .45, 0]); d = (h-e)/np.linalg.norm(h-e)
        if not regata: P('camisa'); m.cap(o, o+(e-o)*.85, .068, .076, cam, 'b'+l, k=.03, r=.8)
        P('pele'); m.cap(o, e, .055, .05, pele, 'b'+l, k=.02, r=.55); m.cap(e, h, .05, .046, pele, 'b'+l+'2', k=.03, r=.55); m.ell(h+d*.035, (.056, .064, .058), pele, 'm'+l, k=.025, r=.55); m.cap(h+d*.02+A([0, 0, -.035]), h+d*.05+A([-s*.012, .0, -.075]), .023, .02, pele, 'm'+l, k=.02, r=.55)
        for i in range(3): m.cap(h+d*.06+A([0, 0, -.028+i*.028]), h+d*.095+A([-s*.012, 0, -.03+i*.03]), .0215, .0195, pele, 'm'+l, k=.012, r=.55)
        a, j, t = A([s*.085, .34, 0]), A([s*.09, .2, 0]), A([s*.092, .075, 0]); P('calca')
        if not saia: m.cap(a, j-A([0, .015 if regata else -.0, 0]), .083, .08, calca, 'p'+l, k=.03, r=.85)
        if not saia and not regata: m.cap(j, t+A([0, .035, 0]), .078, .07, calca, 'p'+l+'2', k=.03, r=.85)
        P('pele'); m.cap(a, j, .06, .056, pele, 'p'+l, k=.02, r=.55); m.cap(j, t, .055, .05, pele, 'p'+l+'2', k=.02, r=.55)
        P('sapato'); m.ell(t+A([s*.004, -.018, -.045]), (.069, .05, .105), sapato, 'pe'+l, k=.02, r=.5); m.ell(t+A([0, -.005, .015]), (.06, .055, .06), sapato, 'pe'+l, k=.03, r=.5); m.cx(t+A([s*.004, -.058, -.038]), (.072, .016, .112), .016, '#fbf7ee', 'pe'+l, k=.004, r=.6, c2=.003)
    # cabeção
    m.parte('cabeca', .0125, 2600); y = 1.08; H = lambda x, yy, z: (x, y+yy, z); kp = dict(r=.5)
    m.ell(H(0, .01, 0), (.335, .3, .305), pele, 'cab', k=.05, **kp); m.ell(H(0, -.105, -.035), (.285, .19, .25), pele, 'cab', k=.12, **kp); m.cap((0, .7, 0), (0, .84, 0), .07, .08, pele, 'cab', k=.05, **kp); m.ell(H(0, -.095, -.3), (.026 if not velho else .04, .021 if not velho else .033, .03 if not velho else .045), pele, 'cab', k=.02, **kp)
    for s in (-1, 1): m.ell(H(s*.335, -.06, .01), (.03, .062, .05), pele, 'cab', k=.02, **kp); m.ell(H(s*.21, -.13, -.2), (.055, .033, .045), pele, 'cab', k=.03, **kp)
    m.parte('fino', .0062, 2600)
    # rosto: olhos grandes, brilho, bochecha e boca seguem a superfície da cabeça
    def z0(x, yy):
        p = np.tile(A([x, y+yy, 0.]), (200, 1)); p[:, 2] = np.linspace(-.42, -.1, 200); v = m.campo(m.prims['cabeca'], p); return p[np.argmax(v < 0), 2]
    for s in (-1, 1):
        ex, ey = s*.128, -.028; z = z0(ex, ey); R = rot(0, s*-.42, 0); q = lambda dx, dy, dz: A(H(ex, ey, z))+R @ A([dx, dy, dz])
        m.ell(q(0, 0, .012), (.068, .088, .03), '#fffaf2', 'cab', R=R, k=.001, r=.12); m.ell(q(-s*.006, -.006, .0015), (.0525, .072, .025), olho, 'cab', R=R, k=.001, r=.08); m.ell(q(-s*.006, .004, -.004), (.034, .05, .0225), '#140a0c', 'cab', R=R, k=.001, r=.05); m.ell(q(s*.012-.004, .036, -.0165), (.0165, .02, .0125), '#ffffff', 'cab', R=R, k=.001, r=.05); m.ell(q(-s*.018, -.034, -.0125), (.009, .0105, .0095), '#ffffff', 'cab', R=R, k=.001, r=.05)
        m.at = 'fino'; [m.cap(q(-.068+k*.0272, .056+.03*np.sin(np.pi*(k+.35)/5.6), .0), q(-.068+(k+1)*.0272, .056+.03*np.sin(np.pi*(k+1.35)/5.6), .0), .0095, .0095, '#20100f', 'cab', k=.006, r=.5) for k in range(5)]
        if cilios: [m.cap(q(s*(.055+k*.012), .066-k*.014, -.002), q(s*(.084+k*.012), .088-k*.02, -.002), .0085, .004, '#20100f', 'cab', k=.004, r=.5) for k in range(3)]
        cb = '#f1ede6' if velho else cabelo; zb = z0(s*.13, .125); m.cap(H(s*.07, .118, z0(s*.07, .118)-.004), H(s*.19, .112, z0(s*.19, .112)-.004), .017, .012, cb, 'cab', k=.004, r=.9)
        zc = z0(s*.205, -.13); m.ell(H(s*.215, -.125, z0(s*.215, -.125)+.0095), (.05, .03, .014), '#%02x%02x%02x' % tuple(int(v*255) for v in hexc(pele)*.5+hexc('#ff7a78')*.5), 'cab', R=rot(0, s*-.75, 0), k=.001, r=.6)
    bz = z0(0, -.17); [m.cap(H(-.05+k*.02, -.158-.022*np.sin(np.pi*k/5), z0(-.05+k*.02, -.165)-.0), H(-.05+(k+1)*.02, -.158-.022*np.sin(np.pi*(k+1)/5), z0(-.05+(k+1)*.02, -.165)-.0), .0085, .0085, '#7a2630', 'cab', k=.003, r=.4) for k in range(5)]
    m.parte('cabelo', .0125, 2800); kw = dict(r=.55); hb = cabelo; casca = lambda e, yy=.045, z=.03: m.ell(H(0, yy, z), (.338+e, .3+e, .318+e), hb, 'cab', k=.03, **kw)
    if estilo in ('curto', 'topete', 'bone', 'tigela', 'chanel', 'coque'):
        casca(.014 if estilo != 'bone' else -.012, .06 if estilo != 'bone' else .02, .055)
        for k in range(9 if estilo != 'bone' else 0): a = -1.15+k*.2875; x = np.sin(a)*.3; m.cap(H(np.sin(a)*.17, .272-.05*abs(a), -.13), H(x, .168+.02*(k % 2)-.03*abs(a), -np.cos(a)*.3-.0), .062, .036, hb, 'cab', k=.04, **kw)
        for s in (-1, 1): m.cap(H(s*.318, .08, -.06), H(s*.328, -.05 if estilo != 'chanel' else -.17, -.05), .045, .025 if estilo != 'chanel' else .05, hb, 'cab', k=.03, **kw)
        m.ell(H(0, -.05, .2), (.27, .15, .15), hb, 'cab', k=.06, **kw)
    if estilo == 'topete': [m.cap(H(-.12+k*.06, .28, -.12), H(-.16+k*.085, .4-.02*abs(k-2), -.24), .075, .028, hb, 'cab', k=.03, **kw) for k in range(5)]
    if estilo == 'chanel': m.ell(H(0, -.1, .13), (.35, .17, .22), hb, 'cab', k=.07, **kw)
    if estilo == 'coque': m.ell(H(0, .4, .09), (.13, .115, .125), hb, 'cab', k=.03, **kw); m.tubo([(np.cos(a)*.1, y+.325, .08+np.sin(a)*.1) for a in np.linspace(0, 2*np.pi, 15)], [.026]*15, '#ff5f80', 'cab', 7, .5)
    if estilo == 'black':
        casca(.02, .1, .07)
        for k in range(70):
            a = k*2.399; yy = 1-k/44; 
            if yy < -.5: break
            rr = np.sqrt(max(0, 1-yy*yy)); q = A([np.cos(a)*rr*.39, .14+yy*.33, .07+np.sin(a)*rr*.38])
            if q[2] < -.1 and q[1] < .235: continue
            m.ell(H(*q), .088, hb, 'cab', k=.02, **kw)
        for s in (-1, 1): m.ell(H(s*.09, .27, -.27), .075, '#ffd21f' if False else hb, 'cab', k=.03, **kw)
    if estilo == 'careca':
        for s in (-1, 1): m.ell(H(s*.3, -.03, .1), (.07, .11, .15), hb, 'cab', k=.03, **kw)
        m.ell(H(0, -.06, .26), (.24, .1, .08), hb, 'cab', k=.05, **kw)
    if bigode: m.at = 'fino'; [m.cap(H(s*.012, -.128, z0(s*.01, -.128)-.012), H(s*.098, -.142, z0(s*.098, -.142)-.004), .025, .011, '#f1ede6' if velho else hb, 'cab', k=.012, r=.9) for s in (-1, 1)]
    if bone:
        m.parte('bone', .0125, 1500); m.ell(H(0, .1, .03), (.366, .31, .352), bone, 'cab', k=.01, r=.75); m.ell(H(0, -.17, 0), (.6, .3, .6), bone, 'cab', k=.02, corte=True); m.ell(H(0, .165, -.4), (.215, .022, .16), bone, 'cab', R=rot(.2, 0, 0), k=.03, r=.75); m.ell(H(0, .412, .03), .024, '#fff', 'cab', k=.01, r=.7)
    if oculos:
        for s in (-1, 1): z = z0(s*.128, -.03); m.tubo([A(H(s*.128, -.03, z-.032))+rot(0, s*-.42, 0) @ A([np.cos(a)*.095, np.sin(a)*.1, 0]) for a in np.linspace(0, 2*np.pi, 25)], [.011]*25, '#e23b4e', 'cab', 6, .25); m.tubo([H(s*.21, -.02, z0(s*.21, -.02)-.03), H(s*.34, -.03, -.02)], [.009, .009], '#e23b4e', 'cab', 5, .25)
        m.tubo([H(-.035, -.02, z0(0, -.02)-.035), H(.035, -.02, z0(0, -.02)-.035)], [.009]*2, '#e23b4e', 'cab', 5, .25)
    if alt != 1:
        for g in m.prims.values():
            for q in g: f = q['f']; q['f'] = (lambda p, f=f: f(p/alt)*alt); q['b'] = (q['b'][0]*alt, q['b'][1]*alt); q['cor'] = (lambda p, c=q['cor']: c(p/alt)) if callable(q['cor']) else q['cor']
        m.ossos = [(n, p, c*alt) for n, p, c in m.ossos]; m.tubos = [(t[0]*alt, *t[1:]) for t in m.tubos]
    return m

def incha(m, ossos, piv, k):
    """aumenta uma parte do corpo em volta de um ponto (cabeça de chibi)"""
    piv = A(piv, float); ids = [m.ix(o) for o in ossos]
    for g in m.prims.values():
        for q in g:
            if q['osso'] not in ids: continue
            f, c = q['f'], q['cor']; q['f'] = (lambda p, f=f: f((p-piv)/k+piv)*k); q['b'] = tuple((x-piv)*k+piv for x in q['b']); q['k'] *= k**.5
            if callable(c): q['cor'] = (lambda p, c=c: c((p-piv)/k+piv))
    m.ossos = [(n, p, (c-piv)*k+piv if n in ossos and np.linalg.norm(c-piv) > 1e-6 else c) for n, p, c in m.ossos]
    m.tubos = [((t[0]-piv)*k+piv, [r*k for r in t[1]], *t[2:]) if (t[3] if isinstance(t[3], str) else t[3][0]) in ossos else t for t in m.tubos]; return m

# ------------------------------------------------------------------ mosquito e larva
def mosquito(nome, dengue):
    m = Modelo(nome); m.tau = .06
    pr, cl, esc = ('#231d2b', '#ffffff', '#120e18') if dengue else ('#a8693c', '#ffdca0', '#5a3222')
    m.osso('c', None, (0, 0, 0)); m.osso('cab', 'c', (0, .02, -.2)); m.osso('trom', 'cab', (0, -.12, -.62)); m.osso('bar', 'c', (0, -.04, .2)); m.osso('bar2', 'bar', (0, -.08, .5)); hips = []
    for s, l in ((-1, 'E'), (1, 'D')):
        for i in range(3): z = -.08+i*.11; m.osso(f'p{l}{i}', 'c', (s*.14, -.17, z)); ang = [-.7, .15, .85][i]; d = A([s*np.cos(ang), 0, np.sin(ang)]); k = A([s*.14, -.17, z])+d*.32+A([0, .13, 0]); m.osso(f'p{l}{i}b', f'p{l}{i}', k); hips.append((s, l, i, z, d, k))
    def tor(p):
        c = np.tile(hexc(pr), (len(p), 1)); x, z = np.abs(p[:, 0]), p[:, 2]
        if dengue: c[(p[:, 1] > .08) & (np.abs(x-.05) < .02)] = hexc(cl); c[(p[:, 1] > -.02) & (np.abs(x-.19+.5*(z+.02)**2) < .024)] = hexc(cl)
        else: c[p[:, 1] < -.05] = hexc('#e0a868')
        return c
    def abd(p):
        t = p[:, 2]; c = np.tile(hexc('#2f2738' if dengue else '#c98248'), (len(p), 1)); c[((t-.21) % .15) < .062] = hexc(cl); return c
    m.parte('corpo', .021, 5200); m.ell((0, .03, .0), (.22, .22, .24), tor, 'c', k=.05, r=.4); m.ell((0, -.06, .26), (.19, .18, .17), abd, 'bar', k=.08, r=.35, m=1.); m.ell((0, -.09, .45), (.165, .155, .17), abd, 'bar', k=.08, r=.35, m=1.); m.ell((0, -.11, .63), (.12, .11, .14), abd, 'bar2', k=.08, r=.35, m=1.)
    m.parte('cabeca', .021, 3000); m.ell((0, .06, -.44), (.33, .3, .29), pr, 'cab', k=.05, r=.42); m.ell((0, -.06, -.54), (.2, .15, .17), '#ffdca0' if not dengue else '#4a3f58', 'cab', k=.06, r=.45); m.ell((0, -.1, -.66), (.06, .055, .06), pr, 'cab', k=.05, r=.42)
    for s in (-1, 1):
        R = rot(0, s*-.5, 0); q = lambda x, y, z: A([s*.185, .08, -.635])+R @ A([x, y, z]); ir = '#e23b4e' if dengue else '#3f8f4a'
        m.ell(q(0, 0, .03), (.15, .172, .085), '#fffaf2', 'cab', R=R, k=.002, r=.1); m.ell(q(-s*.02, -.012, -.012), (.108, .13, .06), ir, 'cab', R=R, k=.001, r=.07); m.ell(q(-s*.02, .0, -.026), (.07, .09, .055), '#120a10', 'cab', R=R, k=.001, r=.05); m.ell(q(s*.018, .06, -.058), (.032, .038, .03), '#ffffff', 'cab', R=R, k=.001, r=.05); m.ell(q(-s*.045, -.05, -.058), (.016, .018, .02), '#ffffff', 'cab', R=R, k=.001, r=.05)
        m.ell((s*.225, -.085, -.615), (.045, .026, .02), '#ff8f86' if not dengue else '#b0508a', 'cab', R=rot(0, s*-.9, 0), k=.001, r=.6)
        if dengue: m.cap((s*.05, .235, -.69), (s*.27, .3, -.6), .034, .026, esc, 'cab', k=.01, r=.6)
        pts = [(s*.1, .31, -.5), (s*.16, .45, -.58), (s*.25, .52, -.7), (s*.35, .5, -.78)]; m.tubo(pts, [.024, .02, .016, .012], esc, 'cab', 7); a = A(pts[3]); t = np.linspace(0, 1, 5); m.tubo([a+A([0, -.03, 0])+A([s*.01, .055*k, 0]) for k in t*1.1], [.006, .03, .04, .03, .006], cl if dengue else esc, 'cab', 8)
    m.tubo([(0, -.1, -.66), (0, -.17, -.8), (0, -.25, -.94), (0, -.31, -1.03)], [.05, .036, .026, .008], [pr, esc, cl if dengue else esc, esc], 'trom', 9)
    for s, l, i, z, d, k in hips:
        h = A([s*.12, -.15, z]); f = k+d*.15+A([0, -.36, 0]); cs = lambda n: [cl if (dengue and j % 3 == 2) else esc for j in range(n)]; a = [h+(k-h)*t for t in np.linspace(0, 1, 6)]; m.tubo(a, [.042, .038, .034, .031, .03, .03], cs(6), f'p{l}{i}', 7, .5); m.tubo([k+(f-k)*t for t in np.linspace(0, 1, 9)], [.031, .029, .028, .027, .026, .026, .028, .034, .02], cs(9), f'p{l}{i}b', 7, .5)
    return m
def larva():
    m = Modelo('larva'); m.tau = .02; n = 9; z = 0; m.parte('c', .011, 4200)
    for i in range(n): m.osso(f's{i}', f's{i-1}' if i else None, (0, 0, i*.085))
    m.ell((0, 0, -.03), (.092, .078, .082), '#b98548', 's0', k=.02, r=.3); [m.ell((s*.066, .025, -.06), (.026, .03, .028), '#1b0f10', 's0', k=.004, r=.06, c2=.003) for s in (-1, 1)]; [m.ell((s*.075, .037, -.078), .007, '#ffffff', 's0', k=.002, r=.05, c2=.001) for s in (-1, 1)]
    m.ell((0, 0, .09), (.108, .09, .075), '#d9ac6a', 's1', k=.02, r=.28)
    for i in range(2, n): r = .062-.004*i; m.ell((0, 0, i*.085), (r, r*.92, .05), '#e3bd80' if i % 2 else '#c4935a', f's{i}', k=.014, r=.28, m=.5)
    for i in range(1, n):
        for s in (-1, 1): z = i*.085; m.tubo([(s*(.09-.006*i), 0, z), (s*(.17-.008*i), .02, z+.03)], [.004, .001], '#5b3a20', f's{i}', 3); m.tubo([(s*(.08-.006*i), .01, z+.01), (s*(.15-.008*i), .05, z+.0)], [.003, .001], '#5b3a20', f's{i}', 3)
    for s in (-1, 1):
        for k in range(5): m.tubo([(s*.03, -.03, -.1), (s*(.035+k*.014), -.05, -.17)], [.004, .001], '#5b3a20', 's0', 3)
    m.tubo([(0, .02, .68), (0, .12, .75)], [.022, .013], '#6b4425', 's8', 7); [m.tubo([(0, 0, .72), (np.cos(a)*.05, np.sin(a)*.03-.02, .83)], [.008, .002], '#8a6238', 's8', 4) for a in np.linspace(0, 5.2, 5)]
    return m
def peixe():
    m = Modelo('peixe'); m.tau = .05; m.osso('c', None, (0, 0, 0)); m.osso('r1', 'c', (0, 0, .12)); m.osso('r2', 'r1', (0, 0, .26)); m.parte('c', .013, 3000)
    esc = lambda p: np.where((np.sin(p[:, 2]*70)*np.sin(p[:, 1]*70) > .2)[:, None], hexc('#ff9a3a'), hexc('#f0701e'))*(.75+.5*np.clip(.5-p[:, 1]*3, 0, 1))[:, None]
    m.ell((0, 0, 0), (.085, .135, .2), esc, 'c', k=.03, r=.22); m.ell((0, -.01, .17), (.05, .075, .13), esc, 'r1', k=.04, r=.22); m.ell((0, 0, .27), (.022, .045, .07), esc, 'r2', k=.03, r=.22); m.ell((0, -.045, -.19), (.03, .012, .03), '#7a2a18', 'c', k=.02, r=.3, c2=.004)
    for s in (-1, 1): m.ell((s*.068, .035, -.12), (.03, .036, .036), '#fdf6e8', 'c', k=.004, r=.08, c2=.002); m.ell((s*.09, .035, -.128), (.014, .021, .021), '#120a10', 'c', k=.002, r=.05, c2=.001); m.ell((s*.11, -.02, .02), (.05, .01, .045), '#ffc04a', 'c', R=rot(0, 0, s*-.5), k=.015, r=.3)
    m.ell((0, .15, .03), (.009, .075, .11), '#ff5a2a', 'c', k=.02, r=.3); [m.ell((0, s*.075, .37), (.009, .05, .11), '#ff5a2a', 'r2', R=rot(-s*.6, 0, 0), k=.02, r=.3) for s in (-1, 1)]
    return m

# ------------------------------------------------------------------ inimigos
def sapo():
    m = Modelo('sapo'); m.tau = .03
    m.osso('c', None, (0, .12, 0)); m.osso('max', 'c', (0, .115, .02)); m.osso('papo', 'c', (0, .07, -.13))
    for s, l in ((-1, 'E'), (1, 'D')): m.osso('b'+l, 'c', (s*.12, .1, -.07)); m.osso('b'+l+'2', 'b'+l, (s*.17, .05, -.1)); m.osso('p'+l, 'c', (s*.11, .09, .13)); m.osso('p'+l+'2', 'p'+l, (s*.23, .12, .0)); m.osso('p'+l+'3', 'p'+l+'2', (s*.2, .035, .15))
    def cor(p):
        v = np.sin(p[:, 0]*41+2)*np.sin(p[:, 2]*37)+.6*np.sin(p[:, 0]*83)*np.sin(p[:, 2]*71+1); c = np.where((v > .45)[:, None], hexc('#4b5a22'), hexc('#8ba03a')); b = np.clip((.105-p[:, 1])*22, 0, 1)[:, None]; return c*(1-b)+hexc('#e6dca0')*b
    m.parte('c', .0085, 6500); kw = dict(r=.32)
    m.ell((0, .115, .04), (.145, .085, .17), cor, 'c', k=.05, **kw); m.ell((0, .15, .09), (.1, .06, .1), cor, 'c', k=.05, **kw); m.ell((0, .15, -.11), (.13, .05, .11), cor, 'c', k=.03, **kw); m.ell((0, .1, -.11), (.125, .035, .105), '#e6dca0', 'max', k=.012, **kw); m.ell((0, .075, -.08), (.095, .045, .08), '#efe6b4', 'papo', k=.03, **kw)
    m.cap((-.11, .121, -.13), (0, .121, -.216), .0045, .0045, '#3a2a18', 'c', k=.004, c2=.003); m.cap((.11, .121, -.13), (0, .121, -.216), .0045, .0045, '#3a2a18', 'c', k=.004, c2=.003)
    for i in range(34): a, z = (i*2.399) % 6.28, -.05+(i*.0073 % .24); x = np.cos(a)*.1; m.ell((x, .115+.085*np.sqrt(max(0, 1-(x/.145)**2-((z-.04)/.18)**2))+.004, z), .0085+.003*(i % 3), cor, 'c', k=.008, **kw)
    for s, l in ((-1, 'E'), (1, 'D')):
        m.ell((s*.075, .195, -.115), (.042, .04, .042), cor, 'c', k=.015, **kw); m.ell((s*.083, .2, -.124), (.036, .034, .036), '#f0b020', 'c', k=.002, r=.06, c2=.002); m.ell((s*.099, .2, -.146), (.021, .0105, .014), '#0b0709', 'c', k=.001, r=.04, c2=.001); m.ell((s*.103, .211, -.147), .0052, '#fff', 'c', k=.001, r=.05, c2=.001); m.ell((s*.02, .165, -.21), .006, '#3a3018', 'c', k=.004, c2=.003)
        m.cap((s*.115, .1, -.06), (s*.175, .05, -.09), .034, .024, cor, 'b'+l, k=.02, **kw); m.cap((s*.175, .05, -.09), (s*.16, .014, -.15), .022, .014, cor, 'b'+l+'2', k=.014, **kw); [m.cap((s*.16, .012, -.15), (s*(.13+i*.026), .008, -.2+abs(i-1)*.006), .009, .0075, cor, 'b'+l+'2', k=.008, **kw) for i in range(4)]
        m.cap((s*.1, .09, .14), (s*.235, .115, -.0), .055, .038, cor, 'p'+l, k=.03, **kw); m.cap((s*.235, .11, .0), (s*.2, .035, .16), .036, .02, cor, 'p'+l+'2', k=.02, **kw); m.cap((s*.2, .025, .16), (s*.245, .014, .02), .018, .015, cor, 'p'+l+'3', k=.014, **kw); [m.cap((s*.245, .012, .03), (s*(.2+i*.032), .008, -.06+abs(i-1.5)*.015), .011, .009, cor, 'p'+l+'3', k=.012, **kw) for i in range(4)]
    return incha(m, ['c', 'max', 'papo'], (0, .05, .1), 1.22)
def aranha():
    m = Modelo('aranha'); m.tau = .03; m.osso('c', None, (0, .1, 0)); m.osso('ab', 'c', (0, .11, .07)); m.osso('q', 'c', (0, .09, -.09))
    pel = lambda b: (lambda p: hexc(b)*(.8+.3*np.sin(p[:, 0]*190+p[:, 1]*130)*np.sin(p[:, 2]*170))[:, None])
    def ab(p): c = pel('#4a2f22')(p); k = (np.abs(p[:, 0]) < .02+.018*np.sin(p[:, 2]*70)) & (p[:, 1] > .12); c[k] = hexc('#c98a3a'); return c
    m.parte('c', .007, 4200); m.ell((0, .125, -.03), (.115, .095, .1), pel('#5a3a28'), 'c', k=.02); m.ell((0, .125, .15), (.085, .075, .115), ab, 'ab', k=.02); m.ell((0, .11, .06), (.03, .028, .03), '#3a241a', 'c', k=.02)
    for s in (-1, 1):
        m.cap((s*.03, .085, -.1), (s*.032, .055, -.14), .026, .021, '#7a2f22', 'q', k=.01, r=.4); m.cap((s*.032, .045, -.145), (s*.022, .015, -.14), .011, .004, '#140c0c', 'q', k=.004, r=.15, c2=.002)
        for x, y, z, r in ((.037, .135, -.112, .036), (.088, .15, -.082, .02), (.03, .192, -.088, .017), (.066, .195, -.062, .013)): m.ell((s*x, y, z), r, '#0c0a14', 'c', k=.002, r=.04, c2=.0012); m.ell((s*x+.004, y+.006, z-r*.8), r*.24, '#fff', 'c', k=.001, r=.05, c2=.0008)
    for s, l in ((-1, 'E'), (1, 'D')):
        for i in range(4):
            a = [-1.0, -.35, .3, .95][i]; d = A([s*np.cos(a), 0, np.sin(a)]); h = A([s*.06, .1, -.03+i*.034]); k = h+d*.13+A([0, .075, 0]); f = h+d*.26+A([0, -.092, 0]); m.osso(f'p{l}{i}', 'c', h); m.osso(f'p{l}{i}b', f'p{l}{i}', k)
            pts = [h, h+(k-h)*.5+A([0, .02, 0]), k]; m.tubo(pts, [.026, .025, .021], ['#4a2f22', '#6b4530', '#2a1a14'], f'p{l}{i}', 7, .7); m.tubo([k, k+(f-k)*.3, k+(f-k)*.65, f], [.021, .018, .015, .009], ['#2a1a14', '#7a5236', '#4a2f22', '#2a1a14'], f'p{l}{i}b', 7, .7)
            for t in range(7): b = k+(f-k)*(t+.5)/7; m.tubo([b, b+A([np.cos(t*2), .5, np.sin(t*2)])*.017], [.0014, .0004], '#8a6242', f'p{l}{i}b', 3)
    return m
def lagartixa():
    m = Modelo('lagartixa'); m.tau = .03; zs = [-.2, -.09, .03, .13, .22, .31, .4, .5]; nm = ['cab', 'c', 'c1', 'r0', 'r1', 'r2', 'r3', 'r4']
    m.osso('c', None, (0, .03, -.08)); m.osso('cab', 'c', (0, .035, -.12)); m.osso('c1', 'c', (0, .03, .03)); [m.osso(nm[i], nm[i-1], (0, .025, zs[i])) for i in range(3, 8)]
    def cor(p): v = np.sin(p[:, 2]*48+np.sin(p[:, 0]*50)*1.2); c = np.where((v > .55)[:, None], hexc('#a07c56'), hexc('#e8cfa4')); b = np.clip((.022-p[:, 1])*60, 0, 1)[:, None]; return c*(1-b)+hexc('#f7ead0')*b
    m.parte('c', .0065, 5200); kw = dict(r=.4); m.ell((0, .04, -.19), (.045, .03, .06), cor, 'cab', k=.02, **kw); m.ell((0, .034, -.23), (.03, .02, .035), cor, 'cab', k=.02, **kw); m.cap((0, .035, -.13), (0, .032, -.08), .03, .036, cor, 'c', k=.02, **kw); m.ell((0, .034, -.02), (.05, .034, .09), cor, 'c', k=.03, **kw); m.ell((0, .034, .06), (.045, .03, .08), cor, 'c1', k=.03, **kw)
    for i in range(3, 8): m.cap((0, .028, zs[i-1] if i > 3 else .1), (0, .02, zs[i]+.03), .032-.0055*(i-3), .027-.0055*(i-3), cor, nm[i], k=.012, **kw)
    m.cap((-.028, .028, -.235), (.028, .028, -.235), .003, .003, '#7a4a30', 'cab', k=.003, c2=.002)
    for s, l in ((-1, 'E'), (1, 'D')):
        m.ell((s*.037, .056, -.195), (.019, .02, .022), '#e8b030', 'cab', k=.004, r=.06, c2=.002); m.ell((s*.051, .058, -.199), (.008, .015, .0065), '#0b0709', 'cab', k=.001, r=.05, c2=.001)
        for j, (z, o) in enumerate(((-.075, 'c'), (.075, 'c1'))):
            d = -1 if j == 0 else 1; h = (s*.04, .03, z); k = (s*.105, .035, z+d*.02); f = (s*.145, .008, z+d*.055-.01); n = f'p{l}{j}'; m.osso(n, o, h); m.cap(h, k, .017, .0125, cor, n, k=.012, **kw); m.cap(k, f, .0125, .009, cor, n, k=.008, **kw)
            for q in range(5): a = -1.3+q*.65; t = A(f)+A([s*np.cos(a)*.04, -.002, np.sin(a)*.04+d*.006]); m.cap(f, t, .005, .005, cor, n, k=.005, **kw); m.ell(t, (.0105, .005, .0105), '#f7ead0', n, k=.005, **kw)
    return incha(m, ['cab'], (0, .03, -.13), 1.75)
def libelula():
    m = Modelo('libelula'); m.tau = .03; m.osso('c', None, (0, 0, 0)); m.osso('cab', 'c', (0, 0, -.12)); m.osso('r1', 'c', (0, .01, .12)); m.osso('r2', 'r1', (0, .01, .34)); m.parte('c', .009, 4800)
    az = lambda p: np.where((((p[:, 2]-.12) % .085) < .014)[:, None], hexc('#10202c'), hexc('#1f9fc4')*(.8+.35*np.sin(p[:, 0]*60+1))[:, None]); tx = lambda p: np.where((np.abs(np.sin(p[:, 2]*26+np.abs(p[:, 0])*20)) > .82)[:, None], hexc('#10202c'), hexc('#3fae6a'))
    m.ell((0, .01, 0), (.07, .085, .125), tx, 'c', k=.03, r=.25); m.ell((0, .0, -.15), (.055, .05, .04), '#2a6b4a', 'cab', k=.02, r=.3); [m.ell((s*.047, .022, -.158), (.05, .056, .05), lambda p: hexc('#7a2fb0')*(.7+.6*np.clip(p[:, 1]*9+.3, 0, 1))[:, None]+hexc('#0a3a3a')*.4, 'cab', k=.004, r=.05, c2=.002) for s in (-1, 1)]; m.ell((0, -.035, -.175), (.03, .02, .02), '#d8c04a', 'cab', k=.01, r=.3); [m.ell((s*.06, .055, -.19), .009, '#fff', 'cab', k=.001, r=.04, c2=.001) for s in (-1, 1)]
    for i in range(9): z = .13+i*.058; m.ell((0, .01, z), (.024-.0008*i+(.006 if i > 6 else 0), .024-.0008*i, .036), az, 'r1' if i < 4 else 'r2', k=.008, r=.22)
    for s in (-1, 1):
        for i in range(3): z = -.06+i*.035; m.tubo([(s*.035, -.06, z), (s*.09, -.09, z-.05), (s*.06, -.16, z-.1)], [.008, .006, .003], '#10202c', 'c', 5)
    return incha(m, ['cab'], (0, 0, -.12), 1.35)
def morcego():
    m = Modelo('morcego'); m.tau = .04; m.osso('c', None, (0, 0, 0)); m.osso('cab', 'c', (0, .03, -.12)); m.parte('c', .008, 5200); pel = lambda b: (lambda p: hexc(b)*(.8+.35*np.sin(p[:, 0]*150+p[:, 2]*90)*np.sin(p[:, 1]*140))[:, None])
    for s, l in ((-1, 'E'), (1, 'D')): m.osso('a'+l, 'c', (s*.06, .03, -.05)); m.osso('a'+l+'2', 'a'+l, (s*.27, .09, -.1))
    m.ell((0, 0, .02), (.075, .072, .13), pel('#6b4636'), 'c', k=.03, r=.95); m.ell((0, -.02, -.02), (.06, .06, .09), pel('#b98a62'), 'c', k=.03, r=.95); m.ell((0, .04, -.16), (.062, .056, .06), pel('#6b4636'), 'cab', k=.03, r=.95); m.ell((0, .022, -.215), (.03, .024, .025), '#4a2f28', 'cab', k=.015, r=.5); m.ell((0, .03, -.236), (.012, .009, .008), '#1a0f10', 'cab', k=.004, r=.2, c2=.002)
    for s in (-1, 1): m.ell((s*.043, .115, -.14), (.03, .058, .014), '#5a3a30', 'cab', R=rot(0, s*.4, s*-.25), k=.012, r=.7); m.ell((s*.045, .113, -.153), (.018, .042, .008), '#d08a80', 'cab', R=rot(0, s*.4, s*-.25), k=.004, r=.6, c2=.003); m.ell((s*.03, .055, -.207), (.014, .015, .011), '#150a0c', 'cab', k=.002, r=.04, c2=.0015); m.ell((s*.034, .061, -.217), .0035, '#fff', 'cab', k=.001, r=.05, c2=.0008); m.cap((s*.012, .008, -.226), (s*.012, -.006, -.226), .0035, .0012, '#fff', 'cab', k=.001, r=.2, c2=.001)
    for s, l in ((-1, 'E'), (1, 'D')):
        a, b, pt = A([s*.06, .03, -.05]), A([s*.27, .09, -.1]), [A([s*.62, .03, -.02]), A([s*.5, .0, .16]), A([s*.33, 0, .2])]; m.tubo([a, (a+b)/2, b], [.016, .012, .01], '#4a2f28', 'a'+l, 6); [m.tubo([b, (b+q)/2+A([0, .015, 0]), q], [.008, .006, .003], '#4a2f28', 'a'+l+'2', 5) for q in pt]
    return incha(m, ['cab'], (0, .03, -.1), 1.75)
def bicho4(nome, cor, cor2, dog):
    m = Modelo(nome); m.tau = .03; e = 1.; h = .34 if dog else .24; c0 = .2 if dog else .16
    m.osso('c', None, (0, h, 0)); m.osso('cab', 'c', (0, h+.09, -c0-.02)); m.osso('r1', 'c', (0, h+.04, c0+.05)); m.osso('r2', 'r1', (0, h+.14, c0+.15)); f = lambda p: np.where((p[:, 1] < h-.05)[:, None], hexc(cor2), hexc(cor))
    if not dog: f = lambda p: np.where((np.sin(p[:, 2]*58+np.abs(p[:, 0])*14) > .35)[:, None] & (p[:, 1] > h-.03)[:, None], hexc(cor2), hexc(cor))
    m.parte('c', .0105, 5200); w = .085 if dog else .07; m.ell((0, h, -.08), (w, w*1.25, .15), f, 'c', k=.05, r=.85); m.ell((0, h+.01, .1), (w*.86, w*1.05, .14), f, 'c', k=.05, r=.85); m.cap((0, h+.03, -c0), (0, h+.12, -c0-.07), .058 if dog else .045, .05 if dog else .042, f, 'cab', k=.04, r=.85)
    y, z = h+.17, -c0-.1; m.ell((0, y, z), (.072, .067, .075), cor, 'cab', k=.03, r=.85, c2=.006); mz = .028 if dog else .02; m.cap((0, y-.02, z-.05), (0, y-.03, z-.05-mz), .038, .028, cor2 if dog else '#f5ead8', 'cab', k=.025, r=.85, c2=.006); m.ell((0, y-.016, z-.072-mz), (.017 if dog else .009, .013 if dog else .007, .01), '#1a0f10', 'cab', k=.004, r=.15, c2=.002)
    for s, l in ((-1, 'E'), (1, 'D')):
        m.ell((s*.034, y+.014, z-.054), (.0225, .026, .02), '#2a1608' if dog else '#9fc23a', 'cab', k=.002, r=.05, c2=.0015); m.ell((s*.036, y+.014, z-.0665), (.0155 if dog else .009, .019, .0105), '#080506', 'cab', k=.001, r=.04, c2=.001); m.ell((s*.042, y+.023, z-.0735), .0062, '#fff', 'cab', k=.001, r=.05, c2=.0008)
        if dog: m.cap((s*.055, y+.055, z+.01), (s*.105, y-.01, z-.0), .026, .02, cor2, 'cab', k=.015, r=.85)
        else: m.cap((s*.04, y+.045, z+.005), (s*.052, y+.1, z+.005), .024, .005, cor, 'cab', k=.01, r=.85); [m.tubo([(s*.025, y-.03, z-.08), (s*.1, y-.025+j*.014-.014, z-.085)], [.0012, .0005], '#ffffff', 'cab', 3) for j in range(3)]
        for j, zz in enumerate((-.13, .15)): n = f'p{l}{j}'; m.osso(n, 'c', (s*w*.62, h-.05, zz)); m.osso(n+'b', n, (s*w*.66, h*.45, zz+(.015 if j == 0 else .035))); m.cap((s*w*.6, h-.02, zz), (s*w*.66, h*.45, zz+(.015 if j == 0 else .035)), .045 if j == 0 else .055, .024, f, n, k=.03, r=.85); m.cap((s*w*.66, h*.45, zz+(.015 if j == 0 else .035)), (s*w*.66, .025, zz), .024, .018, f, n+'b', k=.015, r=.85); m.ell((s*w*.66, .018, zz-.015), (.026, .018, .036), '#f5ead8' if not dog else cor2, n+'b', k=.012, r=.85)
    m.cap((0, h+.045, c0+.04), (0, h+.14, c0+.14), .024, .02, cor, 'r1', k=.02, r=.85); m.cap((0, h+.14, c0+.14), (0, h+.26 if dog else h+.32, c0+(.13 if dog else .2)), .02, .013, cor if dog else cor2, 'r2', k=.015, r=.85)
    return incha(m, ['cab'], (0, h+.1, -c0-.03), 1.75)
def passaro():
    m = Modelo('passaro'); m.tau = .02; m.osso('c', None, (0, .09, 0)); m.osso('cab', 'c', (0, .13, -.05)); m.osso('aE', 'c', (-.045, .1, -.02)); m.osso('aD', 'c', (.045, .1, -.02)); m.parte('c', .0065, 2200)
    m.ell((0, .09, .01), (.05, .052, .075), lambda p: np.where((p[:, 1] < .09)[:, None], hexc('#ffd21f'), hexc('#6b4a26')), 'c', k=.02); m.ell((0, .145, -.05), (.037, .036, .038), lambda p: np.where((np.abs(p[:, 1]-.158) < .007)[:, None], hexc('#fff6e0'), np.where((p[:, 1] < .128)[:, None], hexc('#fff6e0'), hexc('#1c1412'))), 'cab', k=.015, c2=.003); m.cap((0, .143, -.08), (0, .14, -.115), .009, .003, '#1c1412', 'cab', k=.005, r=.3); m.cap((0, .085, .07), (0, .075, .15), .02, .014, '#6b4a26', 'c', k=.015)
    for s, l in ((-1, 'E'), (1, 'D')): m.ell((s*.05, .1, .02), (.012, .035, .065), '#7a5630', 'a'+l, k=.008); m.ell((s*.026, .15, -.075), .0065, '#080506', 'cab', k=.001, r=.04, c2=.001); m.tubo([(s*.018, .045, .01), (s*.018, .0, .0)], [.004, .003], '#2a2020', 'c', 4)
    return m
GENTE = dict(
    neide=dict(pele='#eeb98f', camisa='#2f9fd0', saia=True, estampa='flor', cabelo='#a0643c', estilo='coque', sapato='#ff5f80', barriga=.02, cilios=True),
    jorge=dict(pele='#d99a6c', camisa='#fbf8f0', calca='#8a6a48', regata=True, cabelo='#f1ede6', estilo='careca', bigode=True, velho=True, sapato='#2f6fd0', barriga=.045),
    lu=dict(pele='#8a5534', camisa='#ffc12e', calca='#3f62b0', cabelo='#2a1712', estilo='black', sapato='#ff7a4a', estampa='listra', detalhe='#ff7a3a', cilios=True, olho='#3a1c10'),
    cadu=dict(pele='#f2c39c', camisa='#1f9a52', calca='#fbf8f0', cabelo='#5a3420', estilo='bone', bone='#e8402f', sapato='#e8402f', estampa='time', detalhe='#ffd93a', olho='#2f7a4a'),
    ze=dict(pele='#e2a677', camisa='#e8492f', calca='#34436a', cabelo='#2a1916', estilo='curto', bigode=True, barriga=.07, avental='#fffaf0', sapato='#4a3228'),
    cida=dict(pele='#b87a4e', camisa='#9a5ae0', calca='#34305a', cabelo='#3a1f18', estilo='chanel', oculos=True, sapato='#ffc12e', cilios=True),
    juninho=dict(pele='#9a6240', camisa='#38b0ee', calca='#ff7a2e', regata=True, cabelo='#241512', estilo='topete', sapato='#ffd93a', alt=.86, olho='#3a1c10'),
    agente=dict(pele='#d99a6c', camisa='#e2ee3a', calca='#5f7a4e', cabelo='#3a2018', estilo='bone', bone='#e2ee3a', colete=True, sapato='#2f2833', alt=1.08))
if __name__ == '__main__':
    so = sys.argv[1:]; todos = {**{n: (lambda n=n, k=k: humano(n, **k)) for n, k in GENTE.items()}, 'mosquito': lambda: mosquito('mosquito', 0), 'dengue': lambda: mosquito('dengue', 1), 'larva': larva, 'peixe': peixe, 'sapo': sapo, 'aranha': aranha, 'lagartixa': lagartixa, 'libelula': libelula, 'morcego': morcego, 'caramelo': lambda: bicho4('caramelo', '#d08a3c', '#e8b46a', 1), 'gato': lambda: bicho4('gato', '#d8792e', '#a8501c', 0), 'passaro': passaro}
    arq = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos.json'); r = {d['n']: d for d in json.load(open(arq))} if so and os.path.exists(arq) else {}
    for n, f in todos.items():
        if not so or n in so: r[n] = f().gera()
    json.dump(list(r.values()), open(arq, 'w'), separators=(',', ':')); print(os.path.getsize(arq)//1024, 'KB')
    with open(os.path.join(os.path.dirname(arq), 'ossos.json'), 'w', encoding='utf-8') as destino:
        json.dump([{'n': d['n'], 'ossos': d['ossos']} for d in r.values()], destino, separators=(',', ':'))
