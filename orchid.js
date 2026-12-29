(() => {
    const pre = document.querySelector('.art-wrap pre'), wrap = pre.parentNode,
        el = id => Object.assign(document.createElement('div'), { id }), fit = el('fit'), tilt = el('tilt'), sway = el('sway'), aura = el('aura');

    wrap.append(fit); fit.append(tilt); tilt.append(sway, aura); sway.append(pre);
    // hide the square border: background-coloured characters on the four outer edges
    const lines = [[]];
    for (const n of pre.childNodes) { if (n.nodeType === 3 && n.textContent.includes('\n')) lines.push([]); else if (n.nodeType === 1) lines.at(-1).push(n) }
    while (!lines.at(-1).length) lines.pop();
    lines.forEach((l, i) => l.forEach((n, j) => {
        if (i > 0 && i < lines.length - 1 && j > 0 && j < l.length - 1) return;
        const [r, gr, b] = n.style.color.match(/\d+/g).map(Number);
        if (Math.hypot(r - 254, gr - 245, b - 230) < 30) n.style.visibility = 'hidden';
    }));
    // a copy that shows only the pink and purple characters, used as the neon glow
    const glow = pre.cloneNode(true); glow.className = 'glow'; glow.setAttribute('aria-hidden', 'true');
    for (const n of glow.children) {
        const [r, gr, b] = n.style.color.match(/\d+/g).map(Number);
        if (!(r - gr > 30 && b - gr > 12)) n.style.visibility = 'hidden'
    }
    sway.append(glow);
    const scaler = el('scaler'); fit.prepend(scaler); scaler.append(tilt);
    let scale = 1;
    function size() {
        const w = pre.offsetWidth, h = pre.offsetHeight;
        scale = Math.min(wrap.clientWidth / w, wrap.clientHeight / h) * .97; // .97 leaves room for the sway
        fit.style.width = w * scale + 'px'; fit.style.height = h * scale + 'px';
        scaler.style.transform = `scale(${scale})`;
    }
    new ResizeObserver(size).observe(wrap);
    size();
    // bloom: the stem and leaves grow upward, then each flower opens from its own centre
    let raf, art;
    const flowers = [[.53, .28, .2], [.31, .48, .16], [.67, .55, .13], [.53, .67, .11], [.71, .77, .1], [.84, .9, .09]];
    const order = [5, 4, 3, 2, 1, 0]; // lowest flower opens first
    const clamp = v => Math.max(0, Math.min(1, v));
    function bloom() {
        cancelAnimationFrame(raf); art?.remove(); wrap.classList.remove('bloomed');
        const W = pre.offsetWidth, H = pre.offsetHeight, k = (devicePixelRatio || 1) * scale;
        art = document.createElement('canvas'); art.width = W * k; art.height = H * k; art.style.width = W + 'px'; art.style.height = H + 'px';
        const g = art.getContext('2d'), st = getComputedStyle(pre);
        const dots = [];
        for (const n of pre.children) {
            if (!n.textContent.trim() || n.style.visibility === 'hidden') continue;
            const x = n.offsetLeft - pre.offsetLeft, y = n.offsetTop - pre.offsetTop;
            let f = -1, best = 1;
            flowers.forEach(([fx, fy, r], i) => { const q = Math.hypot(x - fx * W, y - fy * H) / (r * W); if (q < best) { best = q; f = i } });
            const d = { ch: n.textContent, c: n.style.color, x, y, f };
            if (f < 0) d.at = (1 - y / H) * 1.6;
            else { d.cx = flowers[f][0] * W; d.cy = flowers[f][1] * H; d.at = 1.4 + order.indexOf(f) * .35 + best * .5 }
            dots.push(d);
        }
        sway.append(art); pre.style.visibility = 'hidden';
        let t0;
        raf = requestAnimationFrame(function step(now) {
            t0 ??= now; const t = (now - t0) / 1000;
            g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.font = `${st.fontSize} ${st.fontFamily}`; g.textBaseline = 'top';
            for (const d of dots) {
                const q = clamp((t - d.at) / (d.f < 0 ? .6 : 1.3)); if (!q) continue;
                const e = 1 - (1 - q) ** 3; let x = d.x, y = d.y;
                if (d.f >= 0) { // unfurl: spread out from the centre with a slight twist
                    const a = (1 - e) * -1.4, m = .08 + .92 * e, dx = d.x - d.cx, dy = d.y - d.cy;
                    x = d.cx + (dx * Math.cos(a) - dy * Math.sin(a)) * m; y = d.cy + (dx * Math.sin(a) + dy * Math.cos(a)) * m
                }
                g.globalAlpha = e; g.fillStyle = d.c; g.fillText(d.ch, x, y);
            }
            if (t < 5.3) raf = requestAnimationFrame(step);
            else { pre.style.visibility = ''; art.remove(); wrap.classList.add('bloomed') }
        });
    }
    document.querySelector('.replay').onclick = bloom; bloom();
    // pointer: gentle tilt, glow and ripples
    let last = 0;
    tilt.addEventListener('pointermove', e => {
        const r = fit.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        aura.style.left = x * 100 + '%'; aura.style.top = y * 100 + '%'; aura.style.opacity = 1;
        tilt.style.transform = `rotateY(${(x - .5) * 9}deg) rotateX(${(.5 - y) * 7}deg)`;
        if (e.timeStamp - last > 260) { last = e.timeStamp; const d = el(''); d.className = 'ripple'; d.style.cssText = aura.style.cssText; d.style.opacity = 1; tilt.append(d); d.onanimationend = () => d.remove() }
    });
    tilt.addEventListener('pointerleave', () => { tilt.style.transform = ''; aura.style.opacity = 0 });
    // fireflies and pollen
    const c = document.getElementById('sky'), g = c.getContext('2d');
    const make = () => ({ x: Math.random(), y: Math.random(), c: Math.random() < .6 ? '#ff9be0' : '#ffd978', ch: ['*', '.', '✦', '.'][Math.random() * 4 | 0], s: 9 + Math.random() * 9, v: .012 + Math.random() * .025, p: Math.random() * 7 });
    const bits = Array.from({ length: 65 }, make);
    requestAnimationFrame(function fly(now) {
        const t = now / 1000, w = c.clientWidth, h = c.clientHeight;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
        g.clearRect(0, 0, w, h);
        for (const b of bits) {
            const y = (((b.y - t * b.v) % 1) + 1) % 1;
            g.globalAlpha = .3 + .5 * Math.abs(Math.sin(t * 1.3 + b.p)); g.fillStyle = g.shadowColor = b.c; g.shadowBlur = 8; g.font = b.s + 'px monospace';
            g.fillText(b.ch, b.x * w + Math.sin(t * .6 + b.p) * 18, y * h)
        }
        requestAnimationFrame(fly)
    });
})();
