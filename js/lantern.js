'use strict';
// Draws the 3D house on the graphics card. Up to four lights cast real shadows. Light is worked out once per texture pixel, so
// everything keeps the look of pixel art. With your eyes shut the same rooms are drawn from sound alone: rings run out from
// whatever makes a noise and light up the edges they pass.
const Lantern = (() => {
  const SLOTS = 4, RINGS = 12, BONES = 17, NEAR = .04;
  const VERT = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec3 k;
  uniform mat4 cam, model, bones[${BONES}]; out vec3 P, N; out vec2 T; flat out float layer; out float shine;
  void main() { mat4 m = model * bones[int(k.z + .5)]; vec4 w = m * vec4(p, 1.); P = w.xyz; N = mat3(m) * n; T = t; layer = k.x; shine = k.y; gl_Position = cam * w; }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp sampler2DArray; precision highp samplerCubeShadow;
  in vec3 P, N; in vec2 T; flat in float layer; in float shine; out vec4 o;
  uniform sampler2DArray skins, bumps; uniform samplerCubeShadow dark0, dark1, dark2, dark3;
  uniform vec4 lamp[${SLOTS}]; uniform vec3 hue[${SLOTS}]; uniform vec4 ring[${RINGS}]; uniform vec3 ringHue[${RINGS}];
  uniform vec3 eye, tree, air; uniform float heard, ghost, held, flicker, treeOn, odd; uniform vec3 faces; uniform vec3 ghostHue;
  float cube(samplerCubeShadow s, vec3 v, float far) { vec3 a = abs(v); float m = max(a.x, max(a.y, a.z)); float z = (far + ${NEAR}) / (far - ${NEAR}) - 2. * far * ${NEAR} / ((far - ${NEAR}) * m); return texture(s, vec4(v, z * .5 + .5 - .0006 / m)); }
  vec3 seen, look; float gloss;
  vec3 light(vec3 at, float far, vec3 c, float open, vec3 n) {
    vec3 v = at - seen; float d = length(v), k = clamp(1. - pow(d / far, 4.), 0., 1.); vec3 l = v / d;
    float lit = max(dot(n, l), 0.) * .86 + .14 * max(dot(normalize(N) * sign(dot(N, look)), l) * .5 + .5, 0.); vec3 h = normalize(l + look); float spec = pow(max(dot(n, h), 0.), 26.) * gloss * gloss * 1.7;
    return c * (k * k / (.35 + d * d * .55)) * (lit + spec) * open;
  }
  float bayer(ivec2 q) { int x = q.x & 3, y = q.y & 3; int v = (((x ^ y) & 1) << 3) | ((y & 1) << 2) | (((x ^ y) & 2)) | ((y & 2) >> 1); return (float(v) + .5) / 16.; }
  void main() {
    float page = layer; if (odd > 0. && any(equal(faces, vec3(layer)))) page += 1.; vec4 skin = texture(skins, vec3(T, page)); if (skin.a < .5) discard;
    vec3 face = normalize(N); look = normalize(eye - P); if (dot(face, look) < 0.) face = -face;
    if (ghost > 0.) { float rim = pow(1. - abs(dot(face, look)), 1.6); o = vec4(ghostHue * (rim * 1.5 + .07 + shine * .5) * ghost, 1.); return; }
    vec2 px = T * 256.; vec2 gx = dFdx(px), gy = dFdy(px); float det = gx.x * gy.y - gy.x * gx.y, wide = max(length(gx), length(gy)); vec3 dx = dFdx(P), dy = dFdy(P); seen = P;
    float near = 0.; if (abs(det) > 1e-7 && wide < .8 && held < .5) { vec2 off = floor(px) + .5 - px; vec2 s = vec2(gy.y * off.x - gy.x * off.y, -gx.y * off.x + gx.x * off.y) / det; near = 1.; seen += dx * s.x + dy * s.y; }   // to the middle of this texture pixel
    vec4 b = texture(bumps, vec3(T, page)); vec3 m = b.xyz * 2. - 1.; gloss = b.a; vec3 n = face;
    if (abs(det) > 1e-9) { vec3 u = normalize((dx * gy.y - dy * gx.y) * sign(det)), w = normalize((dy * gx.x - dx * gy.x) * sign(det)); n = normalize(face * m.z + u * m.x + w * m.y); }
    if (heard > .5) {                                      // eyes shut: only what sound touches
      float d0 = distance(eye, P), edge = pow(length(m.xy), .8) * 1.1 + dot(skin.rgb, vec3(.12)); vec3 c = vec3(.010, .014, .030) * (1. + edge * 5.) / (1. + d0 * .35);
      for (int i = 0; i < ${RINGS}; i++) { float age = ring[i].w; if (age < 0.) continue; float d = distance(P, ring[i].xyz), front = age * 6.5, on = exp(-pow((d - front) * 3.2, 2.)) * 1.25 + (d < front ? exp((d - front) * .75) * .4 : 0.); vec3 to = normalize(ring[i].xyz - P); c += ringHue[i] * on * exp(-age * 1.15) / (1. + d * .16) * (.07 + edge * 1.5) * (.45 + .55 * max(dot(n, to), 0.)); }
      o = vec4(c + ringHue[0] * 0., 1.); return;
    }
    vec3 sum = air * (.62 + .38 * n.y);
    sum += light(lamp[0].xyz, lamp[0].w, hue[0], held > .5 ? 1. : cube(dark0, seen + face * .025 - lamp[0].xyz, lamp[0].w), n);
    if (hue[1].r + hue[1].g > 0.) sum += light(lamp[1].xyz, lamp[1].w, hue[1], cube(dark1, seen + face * .03 - lamp[1].xyz, lamp[1].w), n);
    if (hue[2].r + hue[2].g > 0.) sum += light(lamp[2].xyz, lamp[2].w, hue[2], cube(dark2, seen + face * .03 - lamp[2].xyz, lamp[2].w), n);
    if (hue[3].r + hue[3].g > 0.) sum += light(lamp[3].xyz, lamp[3].w, hue[3], cube(dark3, seen + face * .03 - lamp[3].xyz, lamp[3].w), n);
    if (treeOn > 0. && P.x < 8.1 && P.z < 7.1) { vec3 q = seen - tree; float a = atan(q.z, q.x) * 3. + q.y * 5.; sum += light(tree + vec3(0., .2, 0.), 4.6, (vec3(.62) + .38 * vec3(sin(a), sin(a + 2.1), sin(a + 4.2))) * vec3(1.1, .75, .7) * treeOn, 1., n); }
    if (near > 0.) { float v = max(sum.r, max(sum.g, sum.b)), steps = 26., s = sqrt(v) * steps, q = (floor(s) + step(bayer(ivec2(floor(px))), fract(s))) / steps; sum *= mix(1., q * q / max(v, 1e-4), smoothstep(.8, .35, wide)); }          // light falls in small dithered steps
    vec3 base = skin.rgb * skin.rgb; float d = distance(eye, P);
    vec3 c = base * sum + skin.rgb * skin.rgb * shine * (shine > 1. ? flicker : 1.);
    o = vec4(mix(c, vec3(.004, .006, .014), 1. - exp(-d * d * .0045)), 1.);
  }`;
  const DEPTH_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=2) in vec2 t; layout(location=3) in vec3 k; uniform mat4 cam, model, bones[${BONES}]; out vec2 T; flat out vec2 L;
  void main() { gl_Position = cam * model * bones[int(k.z + .5)] * vec4(p, 1.); T = t; L = k.xy; }`;
  const DEPTH_F = `#version 300 es
  precision mediump float; precision mediump sampler2DArray; in vec2 T; flat in vec2 L; uniform sampler2DArray skins; void main() { if (L.y > 1.) discard; if (texture(skins, vec3(T, L.x)).a < .5) discard; }`;
  const FULL = `#version 300 es
  out vec2 u; void main() { u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(u * 2. - 1., 0., 1.); }`;
  const BLUR = `#version 300 es
  precision highp float; in vec2 u; out vec4 o; uniform sampler2D from; uniform vec2 dir; uniform float cut;
  void main() { vec3 c = vec3(0.); float w[5] = float[](.227, .194, .121, .054, .016); for (int i = -4; i <= 4; i++) { vec3 s = min(texture(from, u + dir * float(i)).rgb, vec3(12.)); c += max(s - cut, 0.) * w[abs(i)]; } o = vec4(c, 1.); }`;
  const LAST = `#version 300 es
  precision highp float; in vec2 u; out vec4 o; uniform sampler2D from, bloom, wide; uniform float lids, fear, time, grain, aspect, white; uniform vec2 size;
  float r(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time * 7.) * 43758.5453); }
  void main() {
    vec2 q = u - .5; float e = dot(q, q); vec2 off = q * e * (.004 + fear * .022);
    vec3 c = vec3(texture(from, u + off).r, texture(from, u).g, texture(from, u - off).b) + texture(bloom, u).rgb * .55 + texture(wide, u).rgb * .6;
    c = c * (1. + c * .11) / (1. + c); c = pow(c, vec3(1. / 2.2)); float g = dot(c, vec3(.3, .55, .15)); c = mix(c, vec3(g) * vec3(1.12, .9, .88), fear * .4); c = mix(vec3(g), c, 1.12);
    c *= 1. - smoothstep(.16, .62, e * (1. + fear * .8)) * .85; c += (r(floor(u * size)) - .5) * grain;
    float x = q.x * 2., gap = (1. - lids) * (1.28 - x * x * .42) - .02; float lid = smoothstep(gap, gap - .10 - lids * .1, abs(q.y) * 2.); if (lids > .001) c = mix(vec3(.020, .010, .014) * (1. + 1.5 * max(0., 1. - abs(abs(q.y) * 2. - gap) * 9.)), c, lid);
    o = vec4(mix(c, vec3(1., .93, .8), white), 1.);
  }`;
  let gl, canvas3, lost = false, prog = {}, tex = {}, target = null, meshes = {}, shadows = [], empty, scale = 1, half = false;
  const bonesAt = Array.from({ length: BONES }, M4.one), one = M4.one();

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link');
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
    return { p, at };
  }
  function mesh({ v, idx }) {
    const vao = gl.createVertexArray(), S = Manor.STRIDE * 4; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    for (const [i, n, at] of [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S, at); } gl.bindVertexArray(null);
    return { vao, n: idx.length };
  }
  function sheet(data, size, layers) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, size, size, layers, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) { gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    return t;
  }
  // The whole kit is made once, the first time somebody is brave enough. False when this browser cannot do it.
  function ready() {
    if (gl && !lost) return true;
    canvas3 = document.createElement('canvas'); gl = canvas3.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); target = null; shadows = []; lost = false;
    if (!gl) return false;
    canvas3.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    try {
      half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      meshes = Object.fromEntries(['house', 'beast', 'nut', 'bell', 'flames', 'hand'].map(k => [k, mesh(Manor[k]())]));           // before the sheets: models hand out the flat colours
      const s = Skins.build(); tex = { skins: sheet(s.colour, s.size, s.layers), bumps: sheet(s.bumps, s.size, s.layers) };
      prog = { main: program(VERT, FRAG), depth: program(DEPTH_V, DEPTH_F), blur: program(FULL, BLUR), last: program(FULL, LAST) };
      empty = gl.createVertexArray();
      for (let i = 0; i < SLOTS; i++) shadows.push(cubeMap(matchMedia('(pointer: coarse)').matches ? 256 : 512));
    } catch (e) { console.warn('3D house:', e.message); gl = null; return false; }
    return true;
  }
  const SIDES = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  function cubeMap(size) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
    const faces = SIDES.map((_, i) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; });
    return { t, faces, size, key: '' };
  }
  function facing([ex, ey, ez], [fx, fy, fz], [ux, uy, uz]) {      // the view from a point, looking along f
    let sx = fy * uz - fz * uy, sy = fz * ux - fx * uz, sz = fx * uy - fy * ux; const n = Math.hypot(sx, sy, sz); sx /= n; sy /= n; sz /= n;
    const vx = sy * fz - sz * fy, vy = sz * fx - sx * fz, vz = sx * fy - sy * fx;
    return [sx, vx, -fx, 0, sy, vy, -fy, 0, sz, vz, -fz, 0, -(sx * ex + sy * ey + sz * ez), -(vx * ex + vy * ey + vz * ez), fx * ex + fy * ey + fz * ez, 1];
  }
  const lens = (f, aspect, near, far) => [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
  function targets(w, h) {
    if (target?.w === w && target.h === h) return target;
    if (target) { for (const b of target.bin) gl.deleteTexture(b); gl.deleteRenderbuffer(target.rc); gl.deleteRenderbuffer(target.rd); for (const f of target.frames) gl.deleteFramebuffer(f); }
    const kind = half ? gl.RGBA16F : gl.RGBA8, bin = [], frames = [], samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const pic = (pw, ph) => { const t = gl.createTexture(); bin.push(t); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, pw, ph); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); frames.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: pw, h: ph }; };
    const rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(), raw = gl.createFramebuffer(); frames.push(raw);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, kind, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, raw); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    const q = n => [Math.max(1, Math.ceil(w / n)), Math.max(1, Math.ceil(h / n))];
    return target = { w, h, raw, rc, rd, bin, frames, whole: pic(w, h), a: pic(...q(4)), b: pic(...q(4)), c: pic(...q(12)), d: pic(...q(12)) };
  }
  const flatBones = new Float32Array(BONES * 16);
  function draw(p, name, model = one, bones = null) {
    const m = meshes[name]; gl.uniformMatrix4fv(p.at.model, false, model); (bones || bonesAt).forEach((b, i) => flatBones.set(b, i * 16)); gl.uniformMatrix4fv(p.at.bones, false, flatBones); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
  }
  function bind(unit, kind, t, at) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); if (at !== undefined) gl.uniform1i(at, unit); }

  // Shadows of one lamp. Lamps that stand still keep theirs until something near them moves.
  function shade(slot, l, things) {
    const s = shadows[slot], near = things.filter(t => Math.hypot(t.x - l.at[0], t.z - l.at[2]) < l.reach + .8), key = l.moves || near.length ? '' : l.at.join() + l.reach; if (key && s.key === key) return; s.key = key;
    const p = prog.depth, view = lens(1, 1, NEAR, l.reach); gl.useProgram(p.p); bind(0, gl.TEXTURE_2D_ARRAY, tex.skins, p.at.skins); gl.viewport(0, 0, s.size, s.size);
    SIDES.forEach((d, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, s.faces[i]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(p.at.cam, false, M4.mul(view, facing(l.at, d.slice(0, 3), d.slice(3)))); draw(p, 'house'); for (const t of near) draw(p, t.mesh, t.model, t.bones); });
  }
  /* scene: { eye, yaw, pitch, roll, fov, lamps: [{ at, reach, hue, moves }], things: [{ mesh, model, bones, x, z, ghost }], hand, rings: [{ at, age, hue }],
     heard, air, tree: { at, on }, lids, fear, white, time, grain, flicker }. Returns a canvas w by h. */
  function render(scene, w, h) {
    if (lost || gl.isContextLost()) { lost = true; return null; }
    w = Math.max(2, Math.round(w * scale)); h = Math.max(2, Math.round(h * scale)); if (canvas3.width !== w || canvas3.height !== h) { canvas3.width = w; canvas3.height = h; }
    const to = targets(w, h), heard = scene.heard, solid = scene.things.filter(t => !t.air); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    for (let i = 0; i < SLOTS; i++) if (scene.lamps[i] && !heard) shade(i, scene.lamps[i], solid);
    const c = Math.cos(scene.pitch), dir = [Math.sin(scene.yaw) * c, Math.sin(scene.pitch), Math.cos(scene.yaw) * c], side = [-Math.cos(scene.yaw), 0, Math.sin(scene.yaw)], r = scene.roll || 0, up = [side[0] * Math.sin(r), Math.cos(r), side[2] * Math.sin(r)];
    const f = 1 / Math.tan(scene.fov / 2), cam = M4.mul(lens(f, w / h, .05, 40), facing(scene.eye, dir, up)), p = prog.main;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.raw); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p.p); gl.uniformMatrix4fv(p.at.cam, false, cam);
    bind(0, gl.TEXTURE_2D_ARRAY, tex.skins, p.at.skins); bind(1, gl.TEXTURE_2D_ARRAY, tex.bumps, p.at.bumps); for (let i = 0; i < SLOTS; i++) bind(2 + i, gl.TEXTURE_CUBE_MAP, shadows[i].t, p.at['dark' + i]);
    const L = new Float32Array(SLOTS * 4), C = new Float32Array(SLOTS * 3), R = new Float32Array(RINGS * 4).fill(-1), RC = new Float32Array(RINGS * 3);
    scene.lamps.slice(0, SLOTS).forEach((l, i) => { L.set([...l.at, l.reach], i * 4); C.set(l.hue, i * 3); }); scene.rings.slice(-RINGS).forEach((q, i) => { R.set([...q.at, q.age], i * 4); RC.set(q.hue, i * 3); });
    gl.uniform4fv(p.at.lamp, L); gl.uniform3fv(p.at.hue, C); gl.uniform4fv(p.at.ring, R); gl.uniform3fv(p.at.ringHue, RC); gl.uniform3fv(p.at.eye, scene.eye); gl.uniform3fv(p.at.tree, scene.tree.at); gl.uniform3fv(p.at.air, scene.air);
    gl.uniform1f(p.at.odd, scene.odd || 0); gl.uniform3f(p.at.faces, Skins.id('face0'), Skins.id('face1'), Skins.id('face2')); gl.uniform1f(p.at.treeOn, scene.tree.on); gl.uniform1f(p.at.heard, heard ? 1 : 0); gl.uniform1f(p.at.ghost, 0); gl.uniform1f(p.at.held, 0); gl.uniform1f(p.at.flicker, scene.flicker);
    draw(p, 'house'); for (const t of scene.things) draw(p, t.mesh, t.model, t.bones);
    if (heard) {                                           // what makes a noise shows through the walls
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (const t of scene.things) if (t.ghost > .01) { gl.uniform1f(p.at.ghost, t.ghost); gl.uniform3fv(p.at.ghostHue, t.hue); draw(p, t.mesh, t.model, t.bones); } gl.disable(gl.BLEND); gl.uniform1f(p.at.ghost, 0);
    } else if (scene.hand) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(p.at.held, 1); draw(p, 'hand', scene.hand); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to.raw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.whole.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); const b = prog.blur; gl.useProgram(b.p);
    const pass = (from, into, dx, dy, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, into.f); gl.viewport(0, 0, into.w, into.h); bind(0, gl.TEXTURE_2D, from.t, b.at.from); gl.uniform2f(b.at.dir, dx, dy); gl.uniform1f(b.at.cut, cut); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(to.whole, to.b, 1.6 / to.a.w, 0, heard ? .12 : .75); pass(to.b, to.a, 0, 1 / to.a.h, 0); pass(to.a, to.d, 1 / to.c.w, 0, 0); pass(to.d, to.c, 0, 1 / to.c.h, 0); pass(to.c, to.d, 1.7 / to.c.w, 0, 0); pass(to.d, to.c, 0, 1.7 / to.c.h, 0);
    const q = prog.last; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(q.p); bind(0, gl.TEXTURE_2D, to.whole.t, q.at.from); bind(1, gl.TEXTURE_2D, to.a.t, q.at.bloom); bind(2, gl.TEXTURE_2D, to.c.t, q.at.wide);
    for (const [k, v] of Object.entries({ lids: scene.lids, fear: scene.fear, time: scene.time % 60, grain: scene.grain, aspect: w / h, white: scene.white || 0 })) if (q.at[k] !== undefined) gl.uniform1f(q.at[k], v); gl.uniform2f(q.at.size, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    return canvas3;
  }
  // A slow graphics card gets fewer pixels, a step at a time, until it keeps up.
  let slow = 0, before = 0;
  function pace() { const t = performance.now(), ms = t - before; before = t; if (ms > 200 || document.hidden) return; slow = Math.max(0, slow + (ms > 42 ? 1 : -.6)); if (slow > 40 && scale > .45) { scale *= .84; slow = 0; } }
  return { ready, render, pace, get lost() { return lost; }, get scale() { return scale; }, get gl() { return gl; } };
})();
