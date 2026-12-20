// Foil on the five card fronts. The source image remains the accessible print surface.
(function () {
  'use strict';
  const live = new WeakMap();
  const noop = () => {};
  const clamp = v => Math.min(1, Math.max(0, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const profiles = {
    gloss: [[91,49,10],[151,91,19],[208,150,47],[242,197,93],[255,229,149],[255,250,211],[255,255,248]],
    matte: [[136,88,43],[167,115,55],[190,139,73],[209,163,98],[225,184,121],[238,204,149],[248,226,184]],
    silver: [[58,60,65],[105,106,110],[157,159,165],[191,194,198],[219,221,224],[247,247,246],[255,255,255]],
    'black-silver': [[54,55,60],[91,96,103],[135,142,151],[183,189,197],[220,224,228],[246,248,250],[255,255,255]],
    topdog: [[78,44,8],[125,74,14],[164,109,26],[193,145,50],[222,181,87],[244,212,134],[255,242,192]]
  };

  function finishFoil(img, kind) {
    if (!img) return noop;
    live.get(img)?.();
    if (!Object.prototype.hasOwnProperty.call(profiles, kind) || !img.parentElement) return noop;
    const parent = img.parentElement;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const topdog = kind === 'topdog', matte = kind === 'matte';
    let canvas, paint, done = false, ticket = 0, last = 0;
    let angle = 0, goal = 0;
    const draw = time => {
      ticket = 0;
      if (done || !paint) return;
      const elapsed = last ? Math.min(64, time - last) : 16;
      last = time;
      angle += (goal - angle) * (1 - Math.exp(-elapsed / 123));
      if (Math.abs(goal - angle) < .002) angle = goal;
      paint(angle);
      if (angle !== goal) ticket = requestAnimationFrame(draw);
      else last = 0;
    };
    function tilt(amount) {
      goal = reduced?.matches ? 0 : amount;
      if (paint && !ticket && angle !== goal) ticket = requestAnimationFrame(draw);
    }
    function move(event) {
      if (reduced?.matches || event.pointerType === 'touch') return;
      const box = img.getBoundingClientRect();
      if (box.width) tilt(2 * clamp((event.clientX - box.left) / box.width) - 1);
    }
    function reset() { tilt(0); }
    function dispose() {
      if (done) return;
      done = true;
      img.removeEventListener('load', start);
      img.removeEventListener('error', dispose);
      parent.removeEventListener('pointermove', move);
      parent.removeEventListener('pointerleave', reset);
      parent.removeEventListener('pointercancel', reset);
      reduced?.removeEventListener?.('change', reset);
      if (ticket) cancelAnimationFrame(ticket);
      paint = null;
      if (canvas) {
        canvas.remove();
        canvas.width = canvas.height = 0;
      }
      if (live.get(img) === dispose) live.delete(img);
    }
    function start() {
      if (done || img.parentElement !== parent || !img.naturalWidth) return dispose();
      const W = img.naturalWidth, H = img.naturalHeight;
      // Restrict readback to the central printed area at the source's original resolution.
      const left = Math.floor(W * (topdog ? .315 : .29));
      const top = Math.floor(H * (topdog ? .37 : .29));
      const w = W - 2 * left, h = Math.ceil(H * (topdog ? .26 : .32));
      canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:absolute;display:block;pointer-events:none;user-select:none;max-width:none;'
        + 'left:' + 100*left/W + '%;top:' + 100*top/H + '%;width:' + 100*w/W + '%;height:' + 100*h/H + '%;';
      try {
        const ctx = canvas.getContext('2d');
        if (!ctx) return dispose();
        ctx.drawImage(img, left, top, w, h, 0, 0, w, h);
        const source = ctx.getImageData(0, 0, w, h).data;
        paint = setup(ctx, w, h, source, profiles[kind], topdog, matte);
        if (!paint) return dispose();
      } catch (_) {
        // Canvas readback can be denied for images on another origin; retain the original.
        return dispose();
      }
      parent.appendChild(canvas);
      parent.addEventListener('pointermove', move, {passive:true});
      parent.addEventListener('pointerleave', reset, {passive:true});
      parent.addEventListener('pointercancel', reset, {passive:true});
      reduced?.addEventListener?.('change', reset);
      angle = reduced?.matches ? 0 : -.67;
      paint(angle);
      tilt(0);
    }
    live.set(img, dispose);
    if (img.complete && img.naturalWidth) start();
    else {
      img.addEventListener('load', start, {once:true});
      img.addEventListener('error', dispose, {once:true});
    }
    return dispose;
  }

  function setup(ctx, w, h, source, palette, topdog, matte) {
    // Recover ink coverage, preserving both the white and dark paper outside the press.
    const coverage = new Float32Array(w*h);
    let n = 0, left = w, right = 0, top = h, bottom = 0;
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const i = y*w+x, j = 4*i;
      const l = (source[j] + source[j+1]) / 2;
      const a = topdog ? clamp((249-l)/218) : smooth((l-36)/60);
      if (a < .012) continue;
      coverage[i] = a;
      if (a>.5) {
        left=Math.min(left,x); right=Math.max(right,x);
        top=Math.min(top,y); bottom=Math.max(bottom,y);
      }
      n++;
    }
    if (!n || right<=left || bottom<=top || n>w*h*.83) return null;
    const pixels = new Uint32Array(n), pos = new Int16Array(n), detail = new Float32Array(n);
    const finePrint = new Uint8Array(n);
    const image = ctx.createImageData(w,h), output = image.data;
    let count = 0, seed = 9135;
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const i = y*w+x, j = 4*i;
      if (!coverage[i]) continue;
      const u = (x-left)/(right-left), v = (y-top)/(bottom-top);
      // Directional edge relief and deterministic grain keep the press edges and texture at zoom.
      const dx = .7*(coverage[i+1]-coverage[i-1]) + .3*(coverage[i+2]-coverage[i-2]);
      const dy = .7*(coverage[i+w]-coverage[i-w]) + .3*(coverage[i+w+w]-coverage[i-w-w]);
      const bevel = (.63*dx + .78*dy)*(matte ? .16 : .265);
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      const grain = (seed/4294967296 - .5) * (matte ? .082 : .048);
      const ink = (source[j]+source[j+1])*.5;
      const micro = topdog ? 0 : Math.max(-.054, Math.min(.054, (ink-191)*.00113));
      const slope = topdog ? .84*u+.16*v : .64*u+.36*v;
      pixels[count] = j;
      pos[count] = Math.round(1024*(slope+.006*Math.sin(7*v+2*u)));
      detail[count] = grain + micro + bevel;
      if (topdog && u < .51 && v > .79) finePrint[count] = 1;
      output[j+3] = Math.round(coverage[i]*255);
      count++;
    }
    // A pair of elongated studio reflections. Satin foil has broader, quieter highlights.
    const strip = new Float32Array(2049), colors = new Uint8ClampedArray(3075);
    for (let k=0; k<strip.length; k++) {
      const x = k/1024-.5;
      const peak = (center,span) => Math.exp(-(((x-center)/span)**2));
      strip[k] = matte
        ? .437 + .366*peak(.335,.19) - .157*peak(.624,.15) + .25*peak(.917,.158)
        : .425 + .218*peak(.196,.15) - .264*peak(.27,.041) + .43*peak(.361,.068)
            + .161*peak(.35,.016) - .293*peak(.529,.088) + .25*peak(.673,.082)
            + .31*peak(.717,.019) - .267*peak(.81,.063) + .397*peak(.964,.094);
    }
    for(let i=0; i<=1024; i++){
      const t=i/1024*(palette.length-1), k=Math.min(palette.length-2,Math.floor(t));
      for(let c=0;c<3;c++) colors[i*3+c]=palette[k][c]+(palette[k+1][c]-palette[k][c])*(t-k);
    }
    return function render(tilt) {
      const offset = Math.round(512 - (matte ? 169 : 225)*tilt);
      for(let i=0;i<count;i++){
        const value = strip[pos[i]+offset];
        const br = (finePrint[i] ? value*.61 : value) + detail[i];
        const p = pixels[i], q = 3*Math.round(clamp(br)*1024);
        output[p]=colors[q];
        output[p+1]=colors[q+1];
        output[p+2]=colors[q+2];
      }
      ctx.putImageData(image,0,0);
    };
  }
  window.finishFoil = finishFoil;
})();
