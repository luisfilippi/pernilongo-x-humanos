"""Gera as texturas repetíveis (cor + relevo) em ../tex/. Uso: python3 texturas.py"""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt
S = 512; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex'); os.makedirs(D, exist_ok=True); R = np.random.default_rng(7)
def ruido(esc, oit=4, s=S):
    o = np.zeros((s, s)); a = 1.
    for i in range(oit): n = gaussian_filter(R.standard_normal((s, s)), esc/2**i, mode='wrap'); o += a*n/n.std(); a *= .55
    o -= o.min(); return o/o.max()
hx = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)])
def salva(n, cor, alt, f=3., q=86):
    Image.fromarray((np.clip(cor, 0, 1)*255).astype('u1')).save(f'{D}/{n}.jpg', quality=q)
    dx = (np.roll(alt, -1, 1)-np.roll(alt, 1, 1))*f; dy = (np.roll(alt, -1, 0)-np.roll(alt, 1, 0))*f; N = np.stack([-dx, dy, np.ones_like(dx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); Image.fromarray(((N*.5+.5)*255).astype('u1')).save(f'{D}/{n}_n.jpg', quality=88)
Y, X = np.mgrid[0:S, 0:S]/S
def veio(u, v, sem):  # madeira: u ao longo, v atravessado (0..1)
    n = np.sin(v*38+np.sin(u*5+sem*9)*1.4+sem*31)*.5+.5; return n*.6+(np.sin(v*160+u*9+sem*50)*.5+.5)*.4
def taco():
    k = 4; q = S//k; cor = np.zeros((S, S, 3)); alt = np.zeros((S, S)); base = [hx(c) for c in ('#c98445', '#b87238', '#d6955a', '#a9642f', '#c07a40')]
    for a in range(k):
        for b in range(k):
            for t in range(4):
                h = q//4; y0, x0 = b*q, a*q; sem = R.random(); yy, xx = np.mgrid[0:h, 0:q]; g = veio(xx/q, yy/h, sem); m = np.minimum(np.minimum(yy, h-1-yy), np.minimum(xx, q-1-xx)); bev = np.clip(m/3, 0, 1); c = base[R.integers(5)][None, None]*(.82+.26*g[..., None])*(.55+.45*bev[..., None]); al = bev*.6+g*.05
                if (a+b) % 2: cor[y0+t*h:y0+(t+1)*h, x0:x0+q] = c; alt[y0+t*h:y0+(t+1)*h, x0:x0+q] = al
                else: cor[y0:y0+q, x0+t*h:x0+(t+1)*h] = c.transpose(1, 0, 2); alt[y0:y0+q, x0+t*h:x0+(t+1)*h] = al.T
    salva('taco', cor, alt, 1.6)
def madeira():
    cor = np.zeros((S, S, 3)); alt = np.zeros((S, S)); w = S//4
    for i in range(4): sem = R.random(); yy, xx = np.mgrid[0:S, 0:w]; g = veio(np.sin(yy/S*2*np.pi)*.4, xx/w*.6+np.sin(yy/S*2*np.pi)*.03, sem); b = np.clip(np.minimum(xx, w-1-xx)/3, 0, 1); cor[:, i*w:(i+1)*w] = (.84+.2*g+.1*(R.random()-.5))[..., None]*(.6+.4*b[..., None]); alt[:, i*w:(i+1)*w] = b*.7+g*.12
    salva('madeira', cor, alt, 1.6)
def ladrilho():
    M = 1024; im = Image.new('RGB', (M, M)); d = ImageDraw.Draw(im); q = M//2
    for a in range(2):
        for b in range(2):
            x, y = a*q, b*q; cl, ve, am, az = '#f6ecd4', '#2f8f8a', '#f0b23a', '#245f78'; d.rectangle([x, y, x+q, y+q], fill=cl); c = (x+q//2, y+q//2)
            for cx, cy in ((x, y), (x+q, y), (x, y+q), (x+q, y+q)): d.ellipse([cx-150, cy-150, cx+150, cy+150], fill=ve); d.ellipse([cx-112, cy-112, cx+112, cy+112], fill=cl); d.ellipse([cx-74, cy-74, cx+74, cy+74], fill=am); d.ellipse([cx-34, cy-34, cx+34, cy+34], fill='#d8573a')
            for i in range(8): t = i*np.pi/4; p = [(c[0]+np.cos(t+o)*r, c[1]+np.sin(t+o)*r) for o, r in ((0, 26), (-.3, 88), (0, 168 if i % 2 == 0 else 128), (.3, 88))]; d.polygon(p, fill=az if i % 2 == 0 else ve)
            d.ellipse([c[0]-34, c[1]-34, c[0]+34, c[1]+34], fill=am)
    im2 = im.copy(); mask = Image.new('L', (M, M), 0); dm = ImageDraw.Draw(mask); 
    out = Image.new('RGB', (M, M), '#cdbf9f'); dm.rectangle([0, 0, M, M], fill=255); [dm.rectangle([a*q-3, 0, a*q+3, M], fill=0) or dm.rectangle([0, a*q-3, M, a*q+3], fill=0) for a in range(3)]; out.paste(im2, (0, 0), mask)
    c = np.asarray(out.resize((S, S), Image.LANCZOS))/255.; m = np.asarray(mask.resize((S, S), Image.LANCZOS))/255.; n = ruido(18); salva('ladrilho', c*(.86+.2*n[..., None]), gaussian_filter(m, 1.2, mode='wrap')*.5+n*.03, 2.2)
def voron(n, s=S):
    p = R.random((n, 2)); g = np.stack([X, Y], -1); d1 = np.full((S, S), 9.); d2 = d1.copy(); idx = np.zeros((S, S), int)
    for i, q in enumerate(p): v = np.abs(g-q); v = np.minimum(v, 1-v); d = np.hypot(v[..., 0], v[..., 1]); k = d < d1; d2 = np.where(k, d1, np.minimum(d2, d)); idx = np.where(k, i, idx); d1 = np.where(k, d, d1)
    return idx, d2-d1
def caquinho():
    i, b = voron(110); pal = np.array([hx(c) for c in ['#c8432c']*6+['#b5382a']*4+['#d95a3a']*3+['#f0b43c']*2+['#2b2730']*2]); cs = pal[R.integers(len(pal), size=110)]*(.88+.2*R.random((110, 1))); m = np.clip((b-.007)*160, 0, 1); n = ruido(3)
    salva('caquinho', cs[i]*(.86+.2*n[..., None])*m[..., None]+hx('#e6d6b6')*(1-m[..., None])*(.8+.25*n[..., None]), gaussian_filter(m, 1, mode='wrap')*.7+n*.06, 2)
def grama():
    n, n2 = ruido(26), ruido(2.2, 3); c = hx('#4f9a34')*(1-n[..., None])+hx('#86bf45')*n[..., None]; c = c*(.7+.5*n2[..., None]); im = Image.fromarray((np.clip(c, 0, 1)*255).astype('u1')); d = ImageDraw.Draw(im)
    for _ in range(5200): x, y = R.random(2)*S; a = -np.pi/2+R.normal()*.7; l = 7+R.random()*9; k = R.random(); col = tuple(int(v*255) for v in np.clip((hx('#3f8a30')*(1-k)+hx('#a8d655')*k)*(.8+.3*R.random()), 0, 1)); [d.line([x+o, y+p, x+o+np.cos(a)*l, y+p+np.sin(a)*l], fill=col, width=1) for o in (0, -S, S) for p in (0, -S, S) if -20 < x+o < S+20 and -20 < y+p < S+20]
    c = np.asarray(im)/255.; salva('grama', c, gaussian_filter(c[..., 1], .7, mode='wrap'), 2.4)
def terra():
    n, n2 = ruido(20), ruido(1.6, 3); c = hx('#a9713f')*(1-n[..., None])+hx('#cf9a5c')*n[..., None]; i, b = voron(170); r = R.random(170); peb = (r[i] > .72)*np.clip((b-.006)*130, 0, 1); c = c*(.8+.35*n2[..., None]); c = c*(1-peb[..., None])+(hx('#c4a582')*(.75+.4*r[i])[..., None])*peb[..., None]; salva('terra', c, n*.5+n2*.18+gaussian_filter(peb, 2, mode='wrap')*.6, 3)
def asfalto():
    n, n2 = ruido(30), ruido(1.1, 2); c = hx('#4b4a58')*(.82+.25*n[..., None])*(.72+.5*n2[..., None]); salva('asfalto', c, n2*.5+n*.2, 2.4)
def calcada():
    k = 40; i = (X*k).astype(int); jx = (Y*k).astype(int); r = R.random((k, k)); fx, fy = X*k % 1, Y*k % 1; m = np.clip(np.minimum(np.minimum(fx, 1-fx), np.minimum(fy, 1-fy))*9-.3, 0, 1); cx, cy = (i+.5)/k, (jx+.5)/k
    onda = np.sin((cy*2+np.sin(cx*2*np.pi)*.19)*2*np.pi) > 0; c = np.where(onda[..., None], hx('#38333f'), hx('#f4ecda'))*(.82+.28*r[jx, i][..., None]); salva('calcada', c*(.5+.5*m[..., None]), gaussian_filter(m, .8, mode='wrap')*.6+r[jx, i]*.15, 2.2)
def telha():
    k = 6; fx = X*k % 1; ln = (Y*k).astype(int); fy = Y*k % 1; col = (X*k).astype(int); r = R.random((k, k)); h = np.sqrt(np.clip(1-(fx*2-1)**2, 0, 1)); al = h*.8+(1-fy)*.35; n = ruido(6); base = hx('#d2623a')*(1-r[ln, col][..., None]*.35)+hx('#a8422c')*(r[ln, col][..., None]*.35); c = base*(.42+.62*h[..., None])*(.72+.3*np.clip(fy*6, 0, 1)[..., None])*(.8+.3*n[..., None]); salva('telha', c, gaussian_filter(al, 1.2, mode='wrap'), 7)
def reboco():
    n, n2, n3 = ruido(40), ruido(5), ruido(1.4, 2); c = np.ones((S, S, 3))*(.86+.1*n+.06*n2+.04*n3)[..., None]; salva('reboco', c, n2*.5+n3*.16, 2.6)
def azulejo():
    k = 4; fx, fy = X*k % 1, Y*k % 1; m = np.clip(np.minimum(np.minimum(fx, 1-fx), np.minimum(fy, 1-fy))*30-.4, 0, 1); r = R.random((k, k))[(Y*k).astype(int), (X*k).astype(int)]; salva('azulejo', (np.ones((S, S, 3))*(.9+.1*r)[..., None])*(.72+.28*m[..., None]), gaussian_filter(m, 1.6, mode='wrap')*.8, 3)
def folhas(nome, cores, forma, n, s=256):
    M = s*2; im = Image.new('RGBA', (M, M), (0, 0, 0, 0)); 
    for i in range(n):
        a = R.random()*2*np.pi; r = np.sqrt(R.random())*M*.36; x, y = M/2+np.cos(a)*r, M/2+np.sin(a)*r; t = Image.new('RGBA', (M, M), (0, 0, 0, 0)); d = ImageDraw.Draw(t); k = R.random(); c = (hx(cores[0])*(1-k)+hx(cores[1])*k)*(.8+.3*i/n); L = M*.13*(.8+.4*R.random()); u = R.random()*2*np.pi; f = lambda p: [(x+px*np.cos(u)-py*np.sin(u), y+px*np.sin(u)+py*np.cos(u)) for px, py in p]; rgb = lambda c: tuple(int(v*255) for v in np.clip(c, 0, 1))+(255,)
        if forma == 'folha': w = L*.46; d.polygon(f([(L*(q/12*2-1), w*np.sin(np.pi*q/12)**.8) for q in range(13)]+[(L*(1-q/12*2), -w*np.sin(np.pi*q/12)**.8) for q in range(13)]), fill=rgb(c)); d.line(f([(-L, 0), (L*.9, 0)]), fill=rgb(c*1.25), width=3)
        else: [d.ellipse([x+np.cos(u+o*1.2566)*L*.42-L*.36, y+np.sin(u+o*1.2566)*L*.42-L*.36, x+np.cos(u+o*1.2566)*L*.42+L*.36, y+np.sin(u+o*1.2566)*L*.42+L*.36], fill=rgb(c*(.92+.05*o))) for o in range(5)]; d.ellipse([x-L*.17, y-L*.17, x+L*.17, y+L*.17], fill=rgb(hx('#fff0a0')))
        im = Image.alpha_composite(im, t)
    a = np.asarray(im.resize((s, s), Image.LANCZOS)).astype(float); al = a[..., 3]; m = al > 40; ix = distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][ix[0], ix[1]]; Image.fromarray(a.astype('u1')).save(f'{D}/{nome}.png', optimize=True)
for f in (taco, madeira, ladrilho, caquinho, grama, terra, asfalto, calcada, telha, reboco, azulejo): f()
folhas('folha', ('#5aa83a', '#a5d84a'), 'folha', 46); folhas('flor', ('#ffffff', '#ffe9f2'), 'flor', 40)
print(sum(os.path.getsize(f'{D}/{f}') for f in os.listdir(D))//1024, 'KB', sorted(os.listdir(D)))
