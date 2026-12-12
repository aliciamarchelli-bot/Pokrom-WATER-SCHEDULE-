// Exercise animations: a small looping drawing of each movement.
//
// The movements are described in data/moves.json as a few key poses
// ("frames"). Each frame gives where the hips, shoulders, hands and feet
// are; this file works out the elbows and knees (two-bone inverse
// kinematics: the same maths animators use), blends smoothly from one frame
// to the next, and draws the figure as an SVG picture about 30 times a
// second. No video files: it's tiny, works offline and follows the colours.
//
// Drawing area: 200 wide × 150 high. x grows to the right, y grows DOWN.
// The floor is at y = 140; an ankle standing on the floor is at y = 137.
// In side view the figure faces right unless a frame says otherwise.

import { esc } from './ui.js';

const W = 200;
const H = 150;
const FLOOR = 140;

// Body part lengths, in drawing units (a standing figure is about 96 tall).
const LEN = { torso: 30, neck: 4, head: 7, upperArm: 17, forearm: 16, thigh: 23, shin: 23, foot: 9 };
const SHOULDER_HALF = 9; // half the shoulder width (front and top views)
const HIP_HALF = 5;

// Line widths for each body part.
const WIDTH = { torso: 10, upperArm: 6, forearm: 5.5, thigh: 7.5, shin: 6.5, foot: 5, neck: 4.5 };

let moves = null;

export async function loadMoves() {
  const res = await fetch('data/moves.json');
  if (!res.ok) throw new Error(`moves.json: HTTP ${res.status}`);
  moves = (await res.json()).moves || {};
}

export function hasMove(id) {
  return Boolean(moves && moves[id]);
}

// ---------- small geometry helpers ----------

const rad = (deg) => (deg * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const vec = (a) => [Math.cos(rad(a)), Math.sin(rad(a))];
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const len = (v) => Math.hypot(v[0], v[1]);
const dot = (v, w) => v[0] * w[0] + v[1] * w[1];
const angleOf = (p, q) => deg(Math.atan2(q[1] - p[1], q[0] - p[0]));
const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t); // slow-in, slow-out
const f1 = (n) => Math.round(n * 10) / 10;

/**
 * Two-bone limb: from `root`, bones of length l1 and l2, reaching for
 * `target`. Of the two possible elbow/knee positions, picks the one that
 * points most in the `prefer` direction. Returns { mid, end }.
 */
function solveLimb(root, target, l1, l2, prefer) {
  const toTarget = sub(target, root);
  const reach = l1 + l2;
  let d = len(toTarget);
  const base = angleOf(root, target);
  if (d >= reach - 0.01) {
    // Can't reach: straighten the limb towards the target.
    const end = add(root, vec(base), reach);
    return { mid: add(root, vec(base), l1), end };
  }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5);
  const a = deg(Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const m1 = add(root, vec(base + a), l1);
  const m2 = add(root, vec(base - a), l1);
  const centre = lerpPt(root, target, 0.5);
  const mid = dot(sub(m1, centre), prefer) >= dot(sub(m2, centre), prefer) ? m1 : m2;
  return { mid, end: target };
}

// ---------- frames: fill in missing fields, blend two frames ----------

const POINT_KEYS = ['hip', 'sh', 'headOff', 'eyeOff', 'handN', 'handF', 'footN', 'footF', 'elbowN', 'elbowF', 'kneeN', 'kneeF'];
const NUMBER_KEYS = ['nod', 'arch', 'footAngN', 'footAngF', 'e', 'look', 'hs'];

/** Each frame inherits anything it doesn't set from the frame before. */
function fullFrames(move) {
  const out = [];
  let prev = { nod: 0, arch: 0, e: 0, look: 0, headOff: [0, 0] };
  let n = 0;
  for (const f of move.frames) {
    const full = { ...prev, ...f };
    full.say = f.say; // captions are not inherited
    if (f.say) full.n = ++n;
    out.push(full);
    prev = full;
  }
  return out;
}

function blendSpec(a, b, t) {
  if (a == null || b == null) return t < 0.5 ? a : b;
  if (Array.isArray(a) && Array.isArray(b)) return lerpPt(a, b, t);
  const ka = Object.keys(a)[0];
  const kb = Object.keys(b)[0];
  if (ka === kb) return { [ka]: lerpPt(a[ka], b[kb], t) };
  return { mix: [a, b, t] }; // different kinds: resolved later, then blended
}

/**
 * Blend two points along a circle around `pivot` instead of a straight
 * line: for straight-arm or straight-leg swings (a lateral raise, a leg
 * curl), so the limb keeps its length all the way round.
 */
function arcPt(a, b, t, pivot) {
  const ra = len(sub(a, pivot));
  const rb = len(sub(b, pivot));
  const aa = angleOf(pivot, a);
  let diff = angleOf(pivot, b) - aa;
  diff = ((diff + 540) % 360) - 180; // the short way round
  return add(pivot, vec(aa + diff * t), lerp(ra, rb, t));
}

function blend(a, b, t, move) {
  const out = { say: t < 0.5 ? a.say : b.say };
  const arcs = move.arcs || {};
  for (const k of POINT_KEYS) {
    out[k] = arcs[k] && Array.isArray(a[k]) && Array.isArray(b[k])
      ? arcPt(a[k], b[k], t, arcs[k])
      : blendSpec(a[k], b[k], t);
  }
  for (const k of NUMBER_KEYS) {
    if (a[k] == null || b[k] == null) out[k] = t < 0.5 ? a[k] : b[k];
    else out[k] = lerp(a[k], b[k], t);
  }
  return out;
}

// ---------- pose: from a (blended) frame to body points ----------

function buildPose(move, f) {
  const view = move.view || 'side';
  const facing = move.facing || 1;
  const p = { view, facing };

  if (view === 'top') {
    p.sh = f.sh;
    p.dir = vec(f.look || 0);
    p.front = p.dir;
    p.perp = vec((f.look || 0) + 90);
    p.hip = p.sh; // no hips drawn from above; anchors use the shoulders
  } else {
    p.hip = f.hip;
    const torsoAngle = angleOf(f.hip, f.sh);
    p.dir = vec(torsoAngle);
    p.torsoLen = move.torso ?? LEN.torso; // shorter when seen end-on
    p.sh = add(f.hip, p.dir, p.torsoLen);
    p.front = vec(torsoAngle + 90 * facing);
    p.perp = vec(torsoAngle + 90);
  }

  // Where each limb starts.
  if (view === 'side') {
    p.rootHandN = p.rootHandF = p.sh;
    p.rootFootN = p.rootFootF = p.hip;
  } else {
    p.rootHandN = add(p.sh, p.perp, -SHOULDER_HALF);
    p.rootHandF = add(p.sh, p.perp, SHOULDER_HALF);
    if (view === 'front') {
      p.rootFootN = add(p.hip, p.perp, -HIP_HALF);
      p.rootFootF = add(p.hip, p.perp, HIP_HALF);
    }
  }

  const outward = (side) => (side === 'N' ? [-p.perp[0], -p.perp[1]] : p.perp);
  const resolve = (spec, root, side) => {
    if (spec == null) return null;
    if (Array.isArray(spec)) return spec;
    if (spec.mix) {
      const [a, b, t] = spec.mix;
      return lerpPt(resolve(a, root, side), resolve(b, root, side), t);
    }
    if (spec.s) return add(root, spec.s); // offset from the limb's shoulder / hip
    if (spec.h) return add(p.hip || p.sh, spec.h); // offset from the hips
    if (spec.t || spec.ht) { // along the torso and towards the front (or outwards in front view)
      const [a, b] = spec.t || spec.ht;
      const from = spec.t ? root : p.hip; // t: from the shoulder (or hip, for feet); ht: from the hips
      const across = view === 'side' ? p.front : outward(side);
      return add(add(from, p.dir, a), across, b);
    }
    return null;
  };

  const bends = move.bend || {};
  const preferVec = (name, side) => {
    if (typeof name === 'number') return vec(name); // a direction in degrees
    switch (name) {
      case 'front': return view === 'side' ? p.front : outward(side);
      case 'back': return view === 'side' ? [-p.front[0], -p.front[1]] : [0, 1];
      case 'up': return [0, -1];
      case 'down': return [0, 1];
      case 'left': return [-1, 0];
      case 'right': return [1, 0];
      case 'out': return outward(side);
      case 'in': { const o = outward(side); return [-o[0], -o[1]]; }
      default: return [0, 1];
    }
  };

  for (const side of ['N', 'F']) {
    // Arms
    const hand = resolve(f[`hand${side}`], p[`rootHand${side}`], side);
    if (hand) {
      const root = p[`rootHand${side}`];
      const elbow = resolve(f[`elbow${side}`], root, side);
      if (elbow) p[`arm${side}`] = { root, mid: elbow, end: hand };
      else {
        const pref = bends[`hand${side}`] || (view === 'side' ? 'back' : 'down');
        p[`arm${side}`] = { root, ...solveLimb(root, hand, LEN.upperArm, LEN.forearm, preferVec(pref, side)) };
      }
    }
    // Legs
    if (view !== 'top') {
      const foot = resolve(f[`foot${side}`], p[`rootFoot${side}`], side);
      if (foot) {
        const root = p[`rootFoot${side}`];
        const knee = resolve(f[`knee${side}`], root, side);
        let leg;
        if (knee) leg = { root, mid: knee, end: foot };
        else {
          const pref = bends[`foot${side}`] || (view === 'side' ? 'front' : 'out');
          leg = { root, ...solveLimb(root, foot, LEN.thigh, LEN.shin, preferVec(pref, side)) };
        }
        // Foot direction: flat on the floor, or as the frame says, or at a
        // right angle to the shin.
        let ang = f[`footAng${side}`];
        if (ang == null) {
          if (view === 'front') ang = null;
          else if (leg.end[1] >= FLOOR - 5) ang = facing > 0 ? 0 : 180;
          else ang = angleOf(leg.mid, leg.end) - 90 * facing;
        }
        leg.footAng = ang;
        p[`leg${side}`] = leg;
      }
    } else {
      const foot = resolve(f[`foot${side}`], p.sh, side);
      if (foot) p[`leg${side}`] = { topFoot: foot };
    }
  }

  // Head
  if (view === 'top') {
    p.head = add(p.sh, f.headOff || [0, 0]);
  } else {
    const nod = (f.nod || 0) * facing;
    const headDir = vec(angleOf([0, 0], p.dir) + nod);
    p.head = add(add(p.sh, headDir, LEN.neck + LEN.head), f.headOff || [0, 0]);
    p.eyeDir = vec(angleOf([0, 0], p.front) + nod);
    // eyeOff places the eye yourself (e.g. a face turning towards you, seen from above)
    p.eye = f.eyeOff ? add(p.head, f.eyeOff) : add(p.head, p.eyeDir, 3.6);
  }
  p.arch = f.arch || 0;
  p.e = f.e || 0;
  p.hs = f.hs || 0;
  return p;
}

/** Named points for weights, cables and the pink glow. */
function anchor(p, name) {
  const back = [-p.front[0], -p.front[1]];
  const onTorso = (k, off) => add(add(p.hip, p.dir, (p.torsoLen || LEN.torso) * k), p.front, off);
  const mid = (seg, k = 0.5) => (seg ? lerpPt(seg.root, seg.mid, k) : p.sh);
  const shinMid = (leg) => (leg ? lerpPt(leg.mid, leg.end, 0.5) : p.hip);
  switch (name) {
    case 'hip': return p.hip;
    case 'sh': return p.sh;
    case 'head': return p.head;
    case 'handN': return p.armN ? p.armN.end : p.sh;
    case 'handF': return p.armF ? p.armF.end : p.sh;
    case 'hands': return p.armN && p.armF ? lerpPt(p.armN.end, p.armF.end, 0.5) : anchor(p, 'handN');
    case 'elbowN': return p.armN ? p.armN.mid : p.sh;
    case 'footN': return p.legN ? (p.legN.end || p.legN.topFoot) : p.hip;
    case 'footF': return p.legF ? (p.legF.end || p.legF.topFoot) : p.hip;
    case 'kneeN': return p.legN ? p.legN.mid : p.hip;
    case 'kneeF': return p.legF ? p.legF.mid : p.hip;
    case 'glute': return add(p.hip, back, 4);
    case 'gluteSideN': return add(p.rootFootN, p.perp, -4);
    case 'gluteSideF': return add(p.rootFootF, p.perp, 4);
    case 'hipFront': return add(p.hip, p.front, 4);
    case 'lowback': return onTorso(0.25, -4);
    case 'back': return onTorso(0.55, -4);
    case 'upback': return onTorso(0.85, -4);
    case 'chest': return onTorso(0.8, 4);
    case 'core': return onTorso(0.35, 4);
    case 'coreMid': return onTorso(0.4, 0);
    case 'neck': return add(add(p.sh, p.dir, 3), back, 3);
    case 'shN': return p.rootHandN;
    case 'shF': return p.rootHandF;
    case 'quadN': return add(mid(p.legN), p.front, 3.5);
    case 'quadF': return add(mid(p.legF), p.front, 3.5);
    case 'hamN': return add(mid(p.legN), back, 3.5);
    case 'calfN': return add(shinMid(p.legN), back, 3);
    case 'calfF': return add(shinMid(p.legF), back, 3);
    case 'heelPadN': { // on the back of the near lower leg, just above the heel
      const leg = p.legN;
      if (!leg || !leg.mid) return p.hip;
      return add(lerpPt(leg.mid, leg.end, 0.8), vec(angleOf(leg.mid, leg.end) + 90 * p.facing), 5);
    }
    case 'bicepN': return add(mid(p.armN), p.front, 3);
    case 'tricepN': return add(mid(p.armN), back, 3);
    default: return p.sh;
  }
}

// ---------- drawing ----------

const line = (a, b, w, cls) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke-width="${w}" class="${cls}"/>`;
const circle = (c, r, cls) => `<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${r}" class="${cls}"/>`;

/** Fixed equipment, drawn once per movement. */
function propsSVG(move) {
  return (move.props || []).map((pr) => {
    const [kind, ...a] = pr;
    switch (kind) {
      case 'floor': return `<line x1="0" y1="${FLOOR}" x2="${W}" y2="${FLOOR}" class="mv-floor"/>`;
      case 'mat': return `<rect x="${a[0]}" y="${FLOOR - 2}" width="${a[1]}" height="3" rx="1.5" class="mv-mat"/>`;
      case 'rect': return `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="${a[4] ?? 2}" class="mv-prop"/>`;
      case 'line': return `<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}" stroke-width="${a[4] ?? 3}" class="mv-prop-line"/>`;
      case 'circle': return `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" class="mv-prop"/>`;
      case 'poly': return `<polyline points="${a[0]}" class="mv-prop-line" stroke-width="${a[1] ?? 3}" fill="none"/>`;
      case 'ellipse': return `<ellipse cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[3]}" class="mv-far-fill"/>`;
      case 'mattop': return `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="4" class="mv-mat"/>`;
      case 'label': return `<text x="${a[0]}" y="${a[1]}" class="mv-label">${esc(a[2])}</text>`;
      case 'arrow': { // a dashed curve from (x1,y1) bending towards (cx,cy) to (x2,y2), with a head
        const [x1, y1, cx, cy, x2, y2] = a;
        const ang = angleOf([cx, cy], [x2, y2]);
        const tip = [x2, y2];
        const head = [add(tip, vec(ang + 150), 5), add(tip, vec(ang - 150), 5)];
        return `<path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}" class="mv-arrow"/>`
          + `<polygon points="${[tip, ...head].map((q) => `${f1(q[0])},${f1(q[1])}`).join(' ')}" class="mv-arrowhead"/>`;
      }
      case 'panel': return `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="3" class="mv-panel"/>`;
      case 'wall': return `<rect x="${a[0]}" y="${a[1] ?? 0}" width="${a[2] ?? 6}" height="${FLOOR - (a[1] ?? 0)}" class="mv-wall"/>`;
      default: return '';
    }
  }).join('');
}

/** Weights, cables and pads that move with the body. */
function attachSVG(move, p) {
  return (move.attach || []).map((at) => {
    let pt = anchor(p, at.at);
    if (at.off) pt = Array.isArray(at.off) ? add(pt, at.off) : add(add(pt, p.dir, at.off.t[0]), p.front, at.off.t[1]);
    switch (at.type) {
      case 'dumbbell': return `${circle(pt, 5, 'mv-weight')}${circle(pt, 1.8, 'mv-weight-hub')}`;
      case 'plate': return `${circle(pt, at.r || 10, 'mv-weight')}${circle(pt, 2.5, 'mv-weight-hub')}`;
      case 'cable': return line(at.from, pt, 1.5, 'mv-cable') + (at.handle ? line(add(pt, [-3, 0]), add(pt, [3, 0]), 3, 'mv-handle') : '');
      case 'pad': return circle(pt, at.r || 4, 'mv-pad');
      case 'hand': return p.hs > 0.3 ? circle(pt, f1(p.hs), 'mv-head') : '';
      case 'bar': { // a bar or footplate centred on the point, at an angle
        const d = vec(at.ang || 0);
        const h = (at.len || 20) / 2;
        return line(add(pt, d, -h), add(pt, d, h), at.w || 4, at.weight ? 'mv-bar-weight' : 'mv-prop-line');
      }
      default: return '';
    }
  }).join('');
}

function limbSVG(limb, w1, w2, cls, outline = false) {
  if (!limb || !limb.root) return '';
  // A thin dark edge first, so a near arm or leg stays visible where it
  // crosses the body (they are the same colour).
  const edge = outline ? line(limb.root, limb.mid, w1 + 3, 'mv-outline') + line(limb.mid, limb.end, w2 + 3, 'mv-outline') : '';
  return edge + line(limb.root, limb.mid, w1, cls) + line(limb.mid, limb.end, w2, cls);
}

function footSVG(leg, view, cls) {
  if (!leg || leg.footAng == null || view !== 'side') return '';
  const toe = add(leg.end, vec(leg.footAng), LEN.foot);
  const heel = add(leg.end, vec(leg.footAng), -2);
  return line(heel, toe, WIDTH.foot, cls);
}

function bodySVG(move, p) {
  const view = p.view;
  if (view === 'top') {
    const look = angleOf([0, 0], p.dir);
    const feet = ['N', 'F'].map((s) => {
      const leg = p[`leg${s}`];
      if (!leg) return '';
      const [x, y] = leg.topFoot.map(f1);
      return `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.5" transform="rotate(${f1(look)} ${x} ${y})" class="mv-far-fill"/>`;
    }).join('');
    return feet
      + line(p.rootHandN, p.rootHandF, 11, 'mv-body')
      + limbSVG(p.armN, WIDTH.upperArm, WIDTH.forearm, 'mv-body', true)
      + limbSVG(p.armF, WIDTH.upperArm, WIDTH.forearm, 'mv-body', true)
      + circle(p.head, LEN.head, 'mv-head')
      + circle(add(p.head, p.dir, LEN.head + 1), 2, 'mv-head');
  }

  // Far-side limbs first (drawn darker, behind), then torso and head, then near side.
  const farCls = view === 'side' ? 'mv-far' : 'mv-body';
  let out = '';
  out += limbSVG(p.armF, WIDTH.upperArm, WIDTH.forearm, farCls);
  out += limbSVG(p.legF, WIDTH.thigh, WIDTH.shin, farCls) + footSVG(p.legF, view, farCls);

  if (view === 'front') {
    const shN = p.rootHandN; const shF = p.rootHandF;
    const hipN = p.rootFootN; const hipF = p.rootFootF;
    out += `<polygon points="${[shN, shF, hipF, hipN].map((q) => `${f1(q[0])},${f1(q[1])}`).join(' ')}" class="mv-torso-fill"/>`;
  } else {
    const back = [-p.front[0], -p.front[1]];
    const c = add(lerpPt(p.hip, p.sh, 0.5), back, p.arch);
    out += `<path d="M${f1(p.hip[0])},${f1(p.hip[1])} Q${f1(c[0])},${f1(c[1])} ${f1(p.sh[0])},${f1(p.sh[1])}" stroke-width="${WIDTH.torso}" class="mv-body" fill="none"/>`;
  }
  const neckLen = len(sub(p.sh, p.head));
  if (neckLen > LEN.head + 0.5) { // no neck when the head covers the shoulders (seen end-on)
    out += line(p.sh, add(p.head, sub(p.sh, p.head), LEN.head / neckLen), WIDTH.neck, 'mv-body');
  }
  out += circle(p.head, LEN.head, 'mv-head');
  if (view === 'side') out += circle(p.eye, 1.2, 'mv-eye');

  out += limbSVG(p.legN, WIDTH.thigh, WIDTH.shin, 'mv-body', true) + footSVG(p.legN, view, 'mv-body');
  out += limbSVG(p.armN, WIDTH.upperArm, WIDTH.forearm, 'mv-body', true);
  return out;
}

function glowSVG(move, p, uid) {
  const strength = 0.18 + 0.6 * p.e;
  return (move.glow || []).map((g) => {
    const [name, r] = Array.isArray(g) ? g : [g, 7];
    return `<circle cx="${f1(anchor(p, name)[0])}" cy="${f1(anchor(p, name)[1])}" r="${r}" class="mv-glow" filter="url(#mvblur-${uid})" opacity="${f1(strength * 100) / 100}"/>`;
  }).join('');
}

// ---------- timeline ----------

function timeline(frames) {
  // Each frame: move into it over `ms`, then hold for `hold`.
  const parts = frames.map((f) => ({ ms: f.ms ?? 1000, hold: f.hold ?? 300 }));
  const total = parts.reduce((s, x) => s + x.ms + x.hold, 0);
  return { parts, total };
}

/** The pose at time t (ms) in the loop, plus the caption to show. */
function frameAt(frames, tl, t, move) {
  let rest = t % tl.total;
  for (let i = 0; i < frames.length; i++) {
    const prev = frames[(i - 1 + frames.length) % frames.length];
    const { ms, hold } = tl.parts[i];
    if (rest < ms) return { f: blend(prev, frames[i], ease(rest / ms), move), step: i };
    rest -= ms;
    if (rest < hold) return { f: frames[i], step: i };
    rest -= hold;
  }
  return { f: frames[0], step: 0 };
}

// ---------- on the page ----------

let counter = 0;

/** The HTML for one exercise's animation (empty if it has none). */
export function moveHTML(id) {
  if (!hasMove(id)) return '';
  const move = moves[id];
  const uid = ++counter;
  const frames = fullFrames(move);
  const steps = frames.filter((f) => f.say).map((f) => f.say);
  // The steps are written out once and never change; only the drawing moves.
  // With several steps, a small number in the corner of the drawing says
  // which step it is showing.
  const stepsHTML = steps.length > 1
    ? `<ol class="move-steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`
    : `<p class="move-steps">${esc(steps[0] || '')}</p>`;
  return `
    <figure class="move" data-move="${esc(id)}" data-uid="${uid}">
      <div class="move-stage">
        <svg viewBox="${(move.box || [0, 0, W, H]).join(' ')}" role="img" aria-label="Animation of the movement. The steps are written below.">
          <defs><filter id="mvblur-${uid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
          <g class="mv-props">${propsSVG(move)}</g>
          <g class="mv-live"></g>
        </svg>
        ${steps.length > 1 ? '<span class="move-num" aria-hidden="true"></span>' : ''}
        <button type="button" class="move-toggle" data-action="move-toggle" aria-label="Pause animation">❚❚</button>
      </div>
      <figcaption>
        ${stepsHTML}
        ${move.glow && move.glow.length ? '<span class="move-key muted small">Pink glow: where you should feel it</span>' : ''}
      </figcaption>
    </figure>`;
}

const running = new Set();
let rafId = null;
let lastDraw = 0;

function drawOne(fig, now) {
  const move = moves[fig.dataset.move];
  if (!fig._frames) {
    fig._frames = fullFrames(move);
    fig._tl = timeline(fig._frames);
    fig._elapsed = fig._elapsed || 0; // a paused start still needs a time
    fig._t0 = now - fig._elapsed;
  }
  const t = fig._paused ? fig._elapsed : now - fig._t0;
  fig._elapsed = t;
  const { f, step } = frameAt(fig._frames, fig._tl, t, move);
  const p = buildPose(move, f);
  fig.querySelector('.mv-live').innerHTML = glowSVG(move, p, fig.dataset.uid) + attachSVG(move, p) + bodySVG(move, p) + (move.over ? attachSVG({ attach: move.over }, p) : '');
  if (fig._step !== step) {
    fig._step = step;
    const fr = fig._frames[step];
    const num = fig.querySelector('.move-num');
    if (fr.say && num) num.textContent = fr.n;
  }
}

function tick(now) {
  rafId = null;
  if (now - lastDraw >= 33) { // about 30 pictures a second is plenty
    lastDraw = now;
    for (const fig of running) {
      if (!fig.isConnected) { running.delete(fig); continue; }
      if (!fig._paused) drawOne(fig, now);
    }
  }
  if (running.size) rafId = requestAnimationFrame(tick);
}

function play(fig) {
  running.add(fig);
  if (!rafId) rafId = requestAnimationFrame(tick);
}

const observed = new Set();
const watcher = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) play(e.target);
      else running.delete(e.target);
    }
  })
  : null;

/**
 * Start every animation inside `root`. They only run while on screen, and
 * start paused if the phone is set to reduce motion.
 */
export function startMoves(root) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const old of observed) { // drawings from a screen you've left
    if (!old.isConnected) { if (watcher) watcher.unobserve(old); observed.delete(old); running.delete(old); }
  }
  for (const fig of root.querySelectorAll('figure.move')) {
    if (fig._started) continue;
    fig._started = true;
    if (!moves[fig.dataset.move]) continue;
    fig._paused = reduce;
    // Draw the first picture straight away, even if paused.
    drawOne(fig, performance.now());
    setToggle(fig);
    fig.addEventListener('click', (e) => {
      if (!e.target.closest('.move-stage')) return;
      fig._paused = !fig._paused;
      if (!fig._paused) fig._t0 = performance.now() - fig._elapsed;
      setToggle(fig);
    });
    if (watcher) { watcher.observe(fig); observed.add(fig); } else play(fig);
  }
}

function setToggle(fig) {
  const btn = fig.querySelector('.move-toggle');
  btn.textContent = fig._paused ? '▶' : '❚❚';
  btn.setAttribute('aria-label', fig._paused ? 'Play animation' : 'Pause animation');
}

// For checking the drawings: the times at which each key pose is reached.
export function _keyTimes(id) {
  const frames = fullFrames(moves[id]);
  const tl = timeline(frames);
  const times = [];
  let t = 0;
  tl.parts.forEach((x) => { t += x.ms; times.push(t + 1); t += x.hold; });
  return times;
}

// For checking the drawings: the picture at a given time, as SVG text.
export function _snapshot(id, t) {
  const move = moves[id];
  const frames = fullFrames(move);
  const { f } = frameAt(frames, timeline(frames), t, move);
  const p = buildPose(move, f);
  return { svg: propsSVG(move) + glowSVG(move, p, 0) + attachSVG(move, p) + bodySVG(move, p) + (move.over ? attachSVG({ attach: move.over }, p) : ''), total: timeline(frames).total };
}
