/* projit_blob_filter.js · runs after blober generates: Plain.genome / fresh / ok / avatar / helper / facing
   Needs: blobengine.js (the global Blobs) */
/* ============ PLAIN BLOBS · a filter on what we ask blober for (the engine stays untouched) ============
   Any genome → the same body, with no mouth, arms, legs, antennas or blush, and the basic round eyes (style 0).
   Then the drawing is recolored: white blob on a black disc (profile picture), black blob with white eyes (helper). */
const Plain = (() => {
  const LIGHT = 0, DARK = 11;                      // palette slots: #7ec8f0 gives dark eyes, #3d4fb5 gives white eyes
  const BASE = {[LIGHT]: '#7ec8f0', [DARK]: '#3d4fb5'};
  function genome(line, tone = LIGHT){              // rewrite the genome line: what we ask for
    const kv = {}; for(const t of String(line).trim().split(/\s+/)){ const i = t.indexOf('='); if(i > 0) kv[t.slice(0, i)] = t.slice(i + 1); }
    const off = h => '00' + h.slice(2);             // first gene of a limb = has it → no
    kv.e = '0'; kv.m = '0';                          // basic round eyes, no mouth
    kv.f = kv.f.slice(0, 16) + '00' + kv.f.slice(18);   // f8 = blush → none
    kv.t = off(kv.t); kv.a = off(kv.a); kv.l = off(kv.l);
    kv.c = String(tone);
    return `s=${kv.s} f=${kv.f} e=${kv.e} m=${kv.m} t=${kv.t} a=${kv.a} l=${kv.l} c=${kv.c}`;
  }
  /* where it looks: split the body in half at its center; the side the eyes sit on is where it's facing */
  const faceCache = new Map();
  function facing(line){
    const g = genome(line);
    if(faceCache.has(g)) return faceCache.get(g);
    let side = 'center';
    try{
      const P = Blobs.parts(g), eye = P.A.eyes;
      const d = (P.creature.match(/<g id="body"><path d="([^"]+)"/) || [])[1] || '';
      const xs = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter((_, i) => i % 2 === 0);
      if(eye && xs.length){ const mid = (Math.min(...xs) + Math.max(...xs)) / 2, off = eye.x - mid;
        side = Math.abs(off) < .5 ? 'center' : off > 0 ? 'right' : 'left'; }
    }catch(e){}
    faceCache.set(g, side); return side;
  }
  /* mirror the drawing (the eyes don't move, the whole blob turns) */
  const turn = (svg, want, line) => { const f = facing(line); return f !== 'center' && f !== want ? svg.replace('<svg ', '<svg style="transform:scaleX(-1)" ') : svg; };
  const fresh = () => genome(Blobs.random(Date.now() + '|' + Math.random()));
  const ok = line => { try{ return Blobs.valid(genome(line)); }catch(e){ return false; } };
  /* profile picture: white blob on a black disc */
  function avatar(line){                            // always looking right
    return turn(Blobs.svg(genome(line, LIGHT))
      .replace(/(<rect [^>]*fill=")[^"]+"/, '$1#141414"')
      .replace(/<ellipse [^>]*fill="rgba\(0,0,0,.14\)"\/>/, '')
      .replaceAll(`"${BASE[LIGHT]}"`, '"#ffffff"'), 'right', line);
  }
  /* helper: black blob with white eyes, no background
     Its floor shadow stays in the drawing: it's what you see if blobaidanim.js isn't loaded (that file swaps it for a CSS one that stays on the floor when it hops) */
  function helper(line){                            // in the bottom-right corner: looking left, at the page
    return turn(Blobs.svg(genome(line, DARK))
      .replace(/<rect [^>]*\/>/, '')
      .replaceAll(`"${BASE[DARK]}"`, '"#141414"'), 'left', line);
  }
  return {genome, fresh, ok, avatar, helper, facing};
})();
