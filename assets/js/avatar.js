// Animated 3D avatar for the homepage hero, standing in for the photo.
//
// Plain ES module, no build step: three.js comes from assets/vendor through
// the import map in index.html. The character is built from primitives
// (no model file): head, bowl-cut hair, face, crew-neck tee with a chest
// pocket, and arms. It waves on load and when the cursor reaches it, turns
// its head toward the cursor, blinks, and breathes.
//
// The photo in the same box is the fallback: index.html only hides it
// (html.avatar-3d) when WebGL exists, and this module takes the class away
// again if anything here fails. prefers-reduced-motion gets one still frame.
import * as THREE from 'three';

const root = document.documentElement;
const box = document.querySelector('.hero-photo');
const canvas = box && box.querySelector('.hero-avatar');
const fallBack = () => root.classList.remove('avatar-3d', 'avatar-ready');

if (!box || !canvas) {
  fallBack();
} else {
  try {
    start();
  } catch (err) {
    console.warn('3D avatar unavailable, showing the photo instead.', err);
    fallBack();
  }
}

function start() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

  // ---------- materials ----------
  const std = (color, roughness = 0.7, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const skin = std('#d29468', 0.55);
  const hair = std('#17110f', 0.42);
  const shirt = std('#7b5f4c', 0.92);
  const shirtDark = std('#664d3d', 0.92);
  const eyeMat = std('#140d0b', 0.22);
  const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const labelMat = std('#141414', 0.5);
  const blushMat = new THREE.MeshBasicMaterial({ color: '#ff6a4a', transparent: true, opacity: 0.22, depthWrite: false });

  const mesh = (geo, mat) => new THREE.Mesh(geo, mat);
  const sphere = (r, mat, w = 48, h = 32) => mesh(new THREE.SphereGeometry(r, w, h), mat);
  const capsule = (r, len, mat) => mesh(new THREE.CapsuleGeometry(r, len, 8, 24), mat);

  // ---------- rig ----------
  const avatar = new THREE.Group();
  scene.add(avatar);

  // torso: a lathe profile (neck to waist), flattened front to back
  const torsoProfile = [
    [0.001, -1.3], [0.38, -1.33], [0.72, -1.47], [1.1, -1.63], [1.3, -1.85],
    [1.37, -2.15], [1.36, -2.7], [1.31, -3.4], [1.29, -4.6], [0.001, -4.6],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(torsoProfile, 72), shirt);
  torso.scale.set(1, 1, 0.62);
  const chest = new THREE.Group();
  chest.add(torso);
  avatar.add(chest);

  // ribbed crew-neck collar
  const collar = mesh(new THREE.TorusGeometry(0.4, 0.075, 16, 64), shirtDark);
  collar.position.set(0, -1.4, 0.04);
  collar.rotation.x = Math.PI / 2 + 0.32;
  collar.scale.set(1, 0.78, 1);
  chest.add(collar);

  // chest pocket on the viewer's right, with its flap and the little black label
  const pocket = new THREE.Group();
  pocket.position.set(0.56, -2.62, 0.79);
  pocket.rotation.y = 0.32;
  const pocketBody = capsule(0.04, 0.5, shirtDark);
  pocketBody.scale.set(7.2, 1.15, 0.7);
  pocketBody.position.y = -0.18;
  const flap = capsule(0.05, 0.5, shirtDark);
  flap.rotation.z = Math.PI / 2;
  flap.scale.set(1.6, 1.25, 0.9);
  flap.position.set(0, 0.16, 0.02);
  const label = mesh(new THREE.BoxGeometry(0.3, 0.07, 0.02), labelMat);
  label.position.set(0, 0.15, 0.08);
  pocket.add(pocketBody, flap, label);
  chest.add(pocket);

  // neck
  const neck = mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.6, 32), skin);
  neck.position.y = -1.22;
  chest.add(neck);

  // head pivots at the base of the skull so turning reads as a neck turn
  const headPivot = new THREE.Group();
  headPivot.position.y = -1.05;
  chest.add(headPivot);
  const head = new THREE.Group();
  head.position.y = 0.9;
  headPivot.add(head);

  const skull = sphere(1, skin, 64, 48);
  skull.scale.set(1, 1.06, 0.96);
  head.add(skull);

  for (const side of [-1, 1]) {
    const ear = sphere(0.2, skin, 24, 16);
    ear.scale.set(0.6, 1, 0.7);
    ear.position.set(side * 0.98, -0.06, -0.04);
    head.add(ear);
  }

  // hair: one smooth bowl, a lathe profile (rounded lip at the rim, full
  // over the crown) tilted so the fringe sits high at the front and the
  // back drops to the nape. A canvas bump map draws the strands.
  const strands = document.createElement('canvas');
  strands.width = 1024; strands.height = 128;
  const sg = strands.getContext('2d');
  sg.fillStyle = '#808080';
  sg.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 1024, v = 60 + Math.random() * 140;
    sg.fillStyle = `rgb(${v},${v},${v})`;
    sg.fillRect(x, 0, 1 + Math.random() * 2.5, 128);
  }
  const strandTex = new THREE.CanvasTexture(strands);
  strandTex.wrapS = THREE.RepeatWrapping;
  const hairBowl = hair.clone();
  hairBowl.bumpMap = strandTex;
  hairBowl.bumpScale = 1.2;
  hairBowl.side = THREE.DoubleSide;
  const bowlProfile = [
    [0.93, 0.02], [0.98, -0.09], [1.06, -0.13], [1.13, -0.07], [1.17, 0.12],
    [1.17, 0.4], [1.1, 0.7], [0.96, 0.95], [0.72, 1.14], [0.4, 1.25], [0.001, 1.29],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bowl = mesh(new THREE.LatheGeometry(bowlProfile, 96), hairBowl);
  bowl.rotation.x = -0.42;
  bowl.scale.set(1, 1, 0.97);
  head.add(bowl);
  // a few wide locks at the front so the fringe isn't a perfect line; they
  // sway a little on a spring when the head turns (see the physics below)
  const locks = [];
  for (const [x, y, rz, s] of [[-0.5, 0.3, 0.25, 1], [-0.1, 0.38, 0.05, 1.15], [0.32, 0.35, -0.12, 1.05], [0.72, 0.22, -0.35, 0.9]]) {
    const lock = sphere(0.2, hairBowl, 24, 16);
    lock.scale.set(1.5 * s, 0.95, 0.5);
    lock.position.set(x, y, Math.sqrt(Math.max(0, 1 - x * x * 0.8)) * 1.0);
    lock.rotation.set(-0.35, x * 0.7, rz);
    head.add(lock);
    locks.push({ mesh: lock, rz, weight: 0.8 + Math.abs(x) * 0.5 });
  }

  // face
  const face = new THREE.Group();
  head.add(face);
  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.34, -0.02, 0.87);
    const ball = sphere(0.15, eyeMat, 24, 18);
    ball.scale.set(0.88, 1.18, 0.5);
    const glint = sphere(0.048, shine, 12, 8);
    glint.position.set(0.04, 0.065, 0.065);
    const glint2 = sphere(0.022, shine, 8, 6);
    glint2.position.set(-0.045, -0.055, 0.065);
    eye.add(ball, glint, glint2);
    face.add(eye);
    eyes.push({ group: eye, base: eye.position.clone() });

    const brow = capsule(0.032, 0.2, hair);
    brow.rotation.z = Math.PI / 2 + side * 0.12;
    brow.position.set(side * 0.35, 0.24, 0.92);
    face.add(brow);
    brows.push(brow);

    const blush = mesh(new THREE.CircleGeometry(0.15, 24), blushMat);
    blush.position.set(side * 0.56, -0.24, 0.79);
    blush.rotation.y = side * 0.6;
    face.add(blush);
  }

  const nose = sphere(0.09, skin, 20, 14);
  nose.scale.set(1.2, 0.85, 0.85);
  nose.position.set(0, -0.2, 0.95);
  face.add(nose);

  // A wide open smile, painted onto one curved surface from a 2D canvas.
  // The lips' outline is a clip path, so the teeth and tongue are cut to it
  // and can never show outside the mouth, and with a single layer there's
  // nothing for the depth buffer to fight over (three stacked shapes did,
  // which broke the teeth into streaks). The jaw opens by scaling the whole
  // surface, outline and contents together.
  const MOUTH = { w: 0.76, h: 0.32, top: 0.09 }; // face units the canvas covers
  const mouthCanvas = document.createElement('canvas');
  mouthCanvas.width = 512; mouthCanvas.height = Math.round(512 * MOUTH.h / MOUTH.w);
  {
    const c = mouthCanvas.getContext('2d');
    const sx = mouthCanvas.width / MOUTH.w, sy = mouthCanvas.height / MOUTH.h;
    const X = (x) => (x + MOUTH.w / 2) * sx, Y = (y) => (MOUTH.top - y) * sy;
    const lips = new Path2D();
    lips.moveTo(X(-0.36), Y(0.07));
    lips.quadraticCurveTo(X(0), Y(0), X(0.36), Y(0.07));
    lips.bezierCurveTo(X(0.32), Y(-0.27), X(-0.32), Y(-0.27), X(-0.36), Y(0.07));
    lips.closePath();
    c.save();
    c.clip(lips);
    c.fillStyle = '#3e100e';
    c.fillRect(0, 0, mouthCanvas.width, mouthCanvas.height);
    // top teeth: a band under the upper lip, with faint gaps between teeth
    const teeth = new Path2D();
    teeth.moveTo(X(-0.4), Y(0.1));
    teeth.lineTo(X(0.4), Y(0.1));
    teeth.lineTo(X(0.4), Y(0.02));
    teeth.quadraticCurveTo(X(0), Y(-0.12), X(-0.4), Y(0.02));
    teeth.closePath();
    c.fillStyle = '#fbf4ec';
    c.fill(teeth);
    c.strokeStyle = 'rgba(120, 90, 80, 0.35)';
    c.lineWidth = 2;
    for (const x of [-0.17, -0.06, 0.06, 0.17]) {
      c.beginPath(); c.moveTo(X(x), Y(0.06)); c.lineTo(X(x), Y(-0.03 + Math.abs(x) * 0.25)); c.stroke();
    }
    // tongue resting on the lower lip
    c.fillStyle = '#c85a50';
    c.beginPath();
    c.ellipse(X(0), Y(-0.2), 0.2 * sx, 0.1 * sy, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // a soft lip line around the opening
    c.strokeStyle = 'rgba(90, 30, 24, 0.85)';
    c.lineWidth = 5;
    c.stroke(lips);
  }
  const mouthTex = new THREE.CanvasTexture(mouthCanvas);
  mouthTex.colorSpace = THREE.SRGBColorSpace;
  mouthTex.anisotropy = 4;
  const mouthGeo = new THREE.PlaneGeometry(MOUTH.w, MOUTH.h, 24, 8);
  mouthGeo.translate(0, MOUTH.top - MOUTH.h / 2, 0);
  {
    // bend it around the face so its edges stay on the skin when the head turns
    const pos = mouthGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.62 * pos.getX(i) * pos.getX(i));
    mouthGeo.computeVertexNormals();
  }
  const mouthMat = std('#ffffff', 0.5, {
    map: mouthTex, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
  });
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.44, 0.884);
  mouth.rotation.x = 0.4;
  mouth.add(mesh(mouthGeo, mouthMat));
  face.add(mouth);

  // ---------- arms ----------
  // Every limb segment is a capsule whose two rounded ends are centred
  // exactly on its joints, so each joint is a true ball joint: the pieces
  // stay joined at any angle instead of opening gaps or sliding through
  // each other. The sleeve hangs off a sphere centred on the shoulder pivot
  // for the same reason. The hand hinges at the wrist, not its own middle.
  //   shoulder (yaw: swing forward) -> upper (raise) -> elbow -> wrist
  //   -> twist (forearm roll, palm in or out) -> palm + knuckles
  const UPPER_LEN = 1.3, FORE_LEN = 1.02;
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 1.17, -1.95, 0);
    const upper = new THREE.Group();
    shoulder.add(upper);
    const sleeveBall = sphere(0.39, shirt, 32, 24);
    const sleeve = mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.78, 32), shirt);
    sleeve.position.y = -0.39;
    const hem = mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 40), shirtDark);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.78;
    const upperArm = capsule(0.24, UPPER_LEN, skin);
    upperArm.position.y = -UPPER_LEN / 2;
    upper.add(sleeveBall, sleeve, hem, upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -UPPER_LEN;
    upper.add(elbow);
    const fore = capsule(0.22, FORE_LEN, skin);
    fore.position.y = -FORE_LEN / 2;
    const wrist = new THREE.Group();
    wrist.position.y = -FORE_LEN;
    elbow.add(fore, wrist);

    const twist = new THREE.Group();
    wrist.add(twist);
    const palm = sphere(0.25, skin, 24, 18);
    palm.scale.set(0.95, 1.1, 0.55);
    palm.position.y = -0.24;
    twist.add(palm);
    const knuckles = [];
    [0.17, 0.21, 0.2, 0.15].forEach((len, i) => {
      const knuckle = new THREE.Group();
      knuckle.position.set((i - 1.5) * 0.12 * side, -0.44, 0);
      knuckle.rotation.z = (i - 1.5) * 0.09 * side;
      const finger = capsule(0.062, len, skin);
      finger.position.y = -len / 2 - 0.02;
      knuckle.add(finger);
      twist.add(knuckle);
      knuckles.push(knuckle);
    });
    // thumb on the inner side: for the raised left hand, palm to the
    // viewer, that's the side toward the head
    const thumbBase = new THREE.Group();
    thumbBase.position.set(side * 0.2, -0.14, 0.04);
    thumbBase.rotation.z = side * 0.75;
    const thumb = capsule(0.07, 0.17, skin);
    thumb.position.y = -0.14;
    thumbBase.add(thumb);
    twist.add(thumbBase);

    chest.add(shoulder);
    return { side, shoulder, upper, elbow, wrist, twist, knuckles, shoulderY: shoulder.position.y };
  }
  const armR = makeArm(-1); // character's right, viewer's left: hangs, swings passively
  const armL = makeArm(1); // character's left, viewer's right: the waving one

  // ---------- light: warm key from the left, red rim from the right ----------
  scene.add(new THREE.HemisphereLight('#ffb48a', '#2a0806', 1.2));
  const front = new THREE.DirectionalLight('#fff0e4', 0.9);
  front.position.set(0, 1.5, 8);
  scene.add(front);
  const key = new THREE.DirectionalLight('#ffe3cc', 2.8);
  key.position.set(-4, 3, 6);
  const fill = new THREE.DirectionalLight('#ffd0b0', 0.55);
  fill.position.set(1, -2, 6);
  const rimR = new THREE.DirectionalLight('#ff3c14', 3.2);
  rimR.position.set(5, 2.5, -3);
  const rimL = new THREE.DirectionalLight('#ff9a52', 1.6);
  rimL.position.set(-5, 1.5, -2.5);
  scene.add(key, fill, rimR, rimL);

  // ---------- framing ----------
  // The canvas sits over the photo's box, 6% taller at the top and 28%
  // wider each side (see .hero-avatar), so the camera frames world y from
  // BOX_TOP to BOX_BOTTOM onto the box itself.
  const BOX_TOP = 1.75, BOX_BOTTOM = -4.25, EXTRA_TOP = 0.06;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    const boxSpan = BOX_TOP - BOX_BOTTOM;
    const span = boxSpan * (1 + EXTRA_TOP);
    const top = BOX_TOP + boxSpan * EXTRA_TOP;
    const centerY = top - span / 2;
    camera.aspect = w / h;
    camera.fov = 24;
    const dist = span / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, centerY, dist);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
  }

  // ---------- physics ----------
  // Every moving joint is a damped spring: the behaviour code below only
  // sets where each joint *wants* to be (its target), and the spring decides
  // how it gets there, with acceleration, overshoot and settling, instead of
  // the joint being placed directly. On top of that:
  //   - gravity pulls on the upper arm and forearm (a pendulum torque,
  //     -g*sin(angle)), so a lowered arm falls and swings to rest rather
  //     than gliding down at a set speed;
  //   - the hand is driven only by the forearm's acceleration (inertia), so
  //     it trails and flops back as the forearm swings, which is what makes
  //     a wave look like a wave;
  //   - raising the arm shrugs the shoulder and leans the body the other way
  //     a touch (counterbalance), and the hanging right arm swings slightly
  //     from that lean;
  //   - eyes reach a new target fast and the head follows slower, and the
  //     fringe locks lag the head's turns.
  // Integrated at a fixed 240 Hz (semi-implicit Euler), so it behaves the
  // same at any frame rate.
  class Spring {
    // frequency in Hz, damping ratio (1 = no overshoot, lower = springier)
    constructor(hz, zeta, x = 0) {
      const w = 2 * Math.PI * hz;
      this.k = w * w;
      this.c = 2 * zeta * w;
      this.x = this.target = x;
      this.v = 0;
      this.a = 0;
    }
    step(dt, force = 0) {
      this.a = this.k * (this.target - this.x) - this.c * this.v + force;
      this.v += this.a * dt;
      this.x += this.v * dt;
    }
    snap(x = this.target) { this.x = this.target = x; this.v = 0; this.a = 0; }
  }
  const GRAVITY_UPPER = 26, GRAVITY_FORE = 14;
  const REST_RAISE = 0.27, REST_ELBOW = 0.06, REST_TWIST = 1.25, REST_CURL = -0.45;
  const WAVE_RAISE = 2.3, WAVE_FORWARD = 0.45, WAVE_ELBOW = 0.8, WAVE_TUCK = 0.55, WAVE_HZ = 2.1, WAVE_SWING = 0.26;
  const WAVE_HOLD = 2.6, WAVE_COOLDOWN = 3.5;

  const armState = (side) => ({
    raise: new Spring(1.5, 0.62, side * REST_RAISE),
    forward: new Spring(1.3, 0.85, 0),
    elbow: new Spring(3.0, 0.45, side * REST_ELBOW),
    wrist: new Spring(2.6, 0.3, 0),
    twist: new Spring(1.5, 0.85, -side * REST_TWIST),
    curl: new Spring(2.2, 0.8, REST_CURL),
    shrug: new Spring(2.0, 0.8, 0),
  });
  const L = armState(1), R = armState(-1);
  const lean = new Spring(0.9, 0.7, 0);
  const sway = new Spring(0.5, 0.9, 0);
  const headYaw = new Spring(1.1, 0.85), headPitch = new Spring(1.1, 0.85), headRoll = new Spring(1.0, 0.8);
  const eyeX = new Spring(6, 1), eyeY = new Spring(6, 1);
  const hairSway = new Spring(3.2, 0.25);
  const jaw = new Spring(3.0, 0.6, 1), browLift = new Spring(3.0, 0.7);

  // gaze: what the character wants to look at (yaw, pitch in radians)
  const gaze = { yaw: 0, pitch: 0, pointerAt: -10, nextGlance: 1.5 };
  let simTime = 0;
  let waveAt = -100;
  const blink = { next: 2.2, start: -1, double: false };

  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function setTargets(t) {
    // wave: the elbow folds first (a real arm tucks the forearm as it
    // lifts, it doesn't sweep out straight), the shoulder raises the arm,
    // the forearm swings about the elbow while it's held, then the shoulder
    // lowers with the elbow still bent and the elbow straightens last.
    // Targets always ease, never jump, so no joint starts with a jolt; the
    // springs and gravity supply the weight. Pose limits were checked by
    // simulating this exact motion: the hand clears the hair by >= 0.13
    // units and stays inside the canvas.
    const s = t - waveAt;
    const up = s <= 0 ? 0 : smooth(s / 0.55) * (1 - smooth((s - WAVE_HOLD) / 0.55));
    const bend = s <= 0 ? 0 : smooth(s / 0.25) * (1 - smooth((s - WAVE_HOLD - 0.3) / 0.5));
    const tuck = (s <= 0 ? 0 : smooth(s / 0.15) * (1 - smooth((s - 0.2) / 0.45))) +
      (s > WAVE_HOLD ? smooth((s - WAVE_HOLD) / 0.2) * (1 - smooth((s - WAVE_HOLD - 0.35) / 0.5)) : 0);
    const ramp = smooth((s - 0.4) / 0.4) * (1 - smooth((s - WAVE_HOLD + 0.4) / 0.4));
    const swing = s > 0.4 && s < WAVE_HOLD ? ramp * WAVE_SWING * Math.sin(2 * Math.PI * WAVE_HZ * (s - 0.4)) : 0;
    const waving = up > 0.5;
    L.raise.target = REST_RAISE + (WAVE_RAISE - REST_RAISE) * up - swing * 0.18; // the upper arm gives a little against the swing
    L.forward.target = -WAVE_FORWARD * up;
    L.elbow.target = REST_ELBOW + (WAVE_ELBOW - REST_ELBOW) * bend + swing + WAVE_TUCK * tuck;
    L.twist.target = -REST_TWIST * (1 - up); // palm turns out to face the viewer
    L.curl.target = REST_CURL + (-0.06 - REST_CURL) * up; // fingers open
    L.shrug.target = 0.06 * up;
    jaw.target = 1 + 0.14 * up;
    browLift.target = 0.05 * up;
    const lift = clamp((L.raise.x - REST_RAISE) / (WAVE_RAISE - REST_RAISE), 0, 1);
    lean.target = 0.032 * lift;
    sway.target = Math.sin(t * 0.6) * 0.012;

    // gaze: the pointer if it moved recently, otherwise discrete glances
    // (people look in jumps, not slow sweeps), and straight at the viewer
    // while waving
    if (waving) {
      gaze.yaw = 0; gaze.pitch = 0.02;
    } else if (t - gaze.pointerAt > 3 && t > gaze.nextGlance) {
      const center = Math.random() < 0.45;
      const yaw = center ? 0 : (Math.random() * 2 - 1) * 0.5;
      const pitch = center ? 0 : -0.12 + Math.random() * 0.34;
      if (Math.abs(yaw - gaze.yaw) > 0.35 && Math.random() < 0.6) blink.next = t; // blink with big glances
      gaze.yaw = yaw; gaze.pitch = pitch;
      gaze.nextGlance = t + 1.2 + Math.random() * 2.2;
    }
    headYaw.target = gaze.yaw * 0.72;
    headPitch.target = gaze.pitch * 0.7;
    headRoll.target = -gaze.yaw * 0.06 - lift * 0.07; // tilt toward the raised hand
    // the eyes cover whatever the head hasn't turned yet
    eyeX.target = clamp((gaze.yaw - headYaw.x) * 0.11, -0.06, 0.06);
    eyeY.target = clamp(-(gaze.pitch - headPitch.x) * 0.1, -0.04, 0.04);
  }

  function stepArm(A, dt, bodyAccel) {
    // gravity on the upper arm, as a pendulum hanging from the shoulder,
    // offset so the arm still settles exactly on its target
    A.raise.step(dt, -GRAVITY_UPPER * (Math.sin(A.raise.x) - Math.sin(A.raise.target)) - bodyAccel * 0.8);
    // gravity on the forearm uses its absolute angle (upper + elbow)
    const foreAbs = A.raise.x + A.elbow.x;
    A.elbow.step(dt, -GRAVITY_FORE * (Math.sin(foreAbs) - Math.sin(A.raise.x + A.elbow.target)));
    // the hand has no target of its own: it's pushed only by the forearm's
    // angular acceleration (inertia) and pulled back by the wrist
    A.wrist.step(dt, -(A.elbow.a + A.raise.a) * 0.5);
    A.wrist.x = clamp(A.wrist.x, -0.7, 0.7);
    A.forward.step(dt);
    A.twist.step(dt);
    A.curl.step(dt);
    A.shrug.step(dt);
  }

  function stepPhysics(dt, t) {
    setTargets(t);
    lean.step(dt);
    sway.step(dt);
    stepArm(L, dt, 0);
    stepArm(R, dt, lean.a + sway.a);
    headYaw.step(dt);
    headPitch.step(dt);
    headRoll.step(dt);
    eyeX.step(dt);
    eyeY.step(dt);
    hairSway.step(dt, -headYaw.a * 0.6 - headRoll.a * 0.4);
    hairSway.x = clamp(hairSway.x, -0.09, 0.09);
    jaw.step(dt);
    browLift.step(dt);
  }

  function applyArm(arm, A) {
    arm.shoulder.position.y = arm.shoulderY + A.shrug.x;
    arm.shoulder.rotation.y = A.forward.x * arm.side;
    arm.upper.rotation.z = A.raise.x;
    arm.elbow.rotation.z = A.elbow.x;
    arm.wrist.rotation.z = A.wrist.x;
    arm.twist.rotation.y = A.twist.x;
    for (const k of arm.knuckles) k.rotation.x = A.curl.x;
  }

  function applyPose(t) {
    // breathing: the chest swells and the shoulders ride up with it
    const breath = Math.sin(t * 1.5);
    chest.scale.set(1 + breath * 0.006, 1 + breath * 0.01, 1 + breath * 0.008);
    chest.position.y = breath * 0.015;
    avatar.rotation.z = lean.x + sway.x;
    avatar.rotation.y = Math.sin(t * 0.43) * 0.03;
    applyArm(armL, L);
    applyArm(armR, R);
    headPivot.rotation.set(headPitch.x, headYaw.x, headRoll.x);
    for (const e of eyes) {
      e.group.position.x = e.base.x + eyeX.x;
      e.group.position.y = e.base.y + eyeY.x;
    }
    for (const l of locks) l.mesh.rotation.z = l.rz + hairSway.x * l.weight;
    mouth.scale.y = jaw.x;
    for (const b of brows) b.position.y = 0.24 + browLift.x;

    // blink: quick close, short hold, slower open; sometimes a double blink
    if (t >= blink.next) {
      blink.start = t;
      blink.double = Math.random() < 0.15;
      blink.next = t + 2.4 + Math.random() * 3.4;
    }
    const b = t - blink.start;
    const one = (u) => (u < 0 ? 0 : u < 0.07 ? u / 0.07 : u < 0.11 ? 1 : u < 0.23 ? 1 - (u - 0.11) / 0.12 : 0);
    const shut = Math.max(one(b), blink.double ? one(b - 0.3) : 0);
    for (const e of eyes) e.group.scale.y = 1 - shut * 0.93;
  }

  const STEP = 1 / 240;
  let carry = 0;
  function advance(dt) {
    carry += Math.min(dt, 0.05); // a long pause (tab switch) doesn't fling the arm
    while (carry >= STEP) {
      stepPhysics(STEP, simTime);
      simTime += STEP;
      carry -= STEP;
    }
    applyPose(simTime);
  }

  function wave() {
    if (reduceMotion) return;
    if (simTime - waveAt > WAVE_HOLD + WAVE_COOLDOWN) waveAt = simTime;
  }

  // ---------- pointer ----------
  const heroCard = document.querySelector('.hero-card');
  const inBox = (e) => {
    const r = box.getBoundingClientRect();
    return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
  };
  window.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    const hx = r.left + r.width * 0.5, hy = r.top + r.height * 0.28;
    gaze.yaw = clamp((e.clientX - hx) / (window.innerWidth * 0.45), -1, 1) * 0.55;
    gaze.pitch = clamp((e.clientY - hy) / (window.innerHeight * 0.5), -1, 1) * 0.3;
    gaze.pointerAt = simTime;
    if (e.pointerType === 'mouse' && inBox(e)) wave();
  }, { passive: true });
  if (heroCard) heroCard.addEventListener('click', (e) => { if (inBox(e)) wave(); });

  // ---------- loop: only while the hero is on screen and the tab is visible ----------
  let onScreen = true;
  let raf = 0;
  let last = 0;
  function frame(now) {
    raf = 0;
    advance(last ? (now - last) / 1000 : 0);
    last = now;
    renderer.render(scene, camera);
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function kick() {
    if (!raf && !reduceMotion && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  }

  resize();
  if (reduceMotion) {
    // one still frame: arms at rest, a slight friendly head tilt
    gaze.yaw = -0.12; gaze.pitch = 0.04;
    blink.next = Infinity;
    gaze.nextGlance = Infinity;
    gaze.pointerAt = Infinity;
    setTargets(0);
    for (const sp of [headYaw, headPitch, headRoll, eyeX, eyeY]) sp.snap();
  } else {
    waveAt = 0.6;
  }
  applyPose(0);
  renderer.render(scene, camera);
  kick();
  root.classList.add('avatar-3d', 'avatar-ready');

  new ResizeObserver(() => {
    resize();
    if (reduceMotion) renderer.render(scene, camera);
  }).observe(canvas);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      kick();
    }).observe(box);
  }
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallBack(); });
}
