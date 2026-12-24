'use strict';
// The light renderer, for the two games at the station. One pass, no shadow maps, no blur: small enough for a laptop without a
// graphics card. It draws few pixels and shows them large, so it looks like the rest of the game and the fans stay quiet.
const Glass = (() => {
  const LAMPS = 8, BONES = 10, MOST = 4.2e5;               // the most pixels it ever draws
  const VERT = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec3 k;
  uniform mat4 cam, model, bones[${BONES}]; out vec3 P, N, O; out vec2 T; flat out float layer; out float shine;
  void main() { mat4 m = model * bones[int(k.z + .5)]; vec4 w = m * vec4(p, 1.); P = w.xyz; N = mat3(m) * n; T = t; O = p; layer = k.x; shine = k.y; gl_Position = cam * w; }`;
  const FRAG = `#version 300 es
  precision highp float; precision highp sampler2DArray;
  in vec3 P, N, O; in vec2 T; flat in float layer; in float shine; out vec4 o;
  uniform sampler2DArray skins, bumps; uniform vec4 lamp[${LAMPS}], aim[${LAMPS}], wash; uniform vec3 hue[${LAMPS}]; uniform int lamps;
  uniform vec3 eye, above, below, moon, moonHue, fog; uniform float thick, flicker; uniform vec2 screen;
  vec3 unit(vec3 v) { return v / max(length(v), 1e-6); }          // on the seam of two triangles a slope can be nothing at all
  void main() {
    vec4 skin = texture(skins, vec3(T, layer)); if (skin.a < .5) discard;
    vec3 face = normalize(N), look = normalize(eye - P); if (dot(face, look) < 0.) face = -face;
    vec3 n = face, seen = P; float gloss = .25, d = distance(eye, P);
    if (layer < .5) { vec3 q = floor(O * 44.); skin.rgb *= .87 + .22 * fract(sin(dot(q, vec3(12.99, 78.23, 37.7))) * 43758.5); }       // plain paint gets a pixel grain of its own
    else if (d < 16.) {                                    // bumps, and light that falls on whole texture pixels
      vec2 px = T * 256., gx = dFdx(px), gy = dFdy(px); float det = gx.x * gy.y - gy.x * gx.y; vec3 dx = dFdx(P), dy = dFdy(P);
      if (abs(det) > 1e-9) { vec4 b = texture(bumps, vec3(T, layer)); vec3 m = b.xyz * 2. - 1., u = unit((dx * gy.y - dy * gx.y) * sign(det)), w = unit((dy * gx.x - dx * gy.x) * sign(det)); gloss = b.a; n = unit(face * m.z + u * m.x + w * m.y);
        if (max(length(gx), length(gy)) < .8 && abs(det) > 1e-7) { vec2 off = floor(px) + .5 - px; seen += dx * (gy.y * off.x - gy.x * off.y) / det + dy * (gx.x * off.y - gx.y * off.x) / det; } }
    }
    if (!(dot(seen, seen) < 1e9)) seen = P; if (!(dot(n, n) > .5)) n = face; vec3 sum = mix(below, above, n.y * .5 + .5) + moonHue * max(dot(n, moon), 0.);
    for (int i = 0; i < lamps; i++) {
      vec3 v = lamp[i].xyz - seen; float far = lamp[i].w, l = length(v); if (l > far) continue; v /= l;
      float k = 1. - pow(l / far, 4.), on = k * k / (.35 + l * l * .5); if (aim[i].w > 0.) on *= smoothstep(aim[i].w, mix(aim[i].w, 1., .45), dot(-v, aim[i].xyz)) * (1. + l * .5);
      float spec = pow(max(dot(n, normalize(v + look)), 0.), 24.) * gloss * gloss * 1.6; sum += hue[i] * on * (max(dot(n, v), 0.) * .85 + .15 + spec);
    }
    vec3 base = skin.rgb * skin.rgb, c = base * sum + base * shine * (shine > 1. ? flicker : 1.); c = mix(c, wash.rgb, wash.a);
    c = mix(c, fog, 1. - exp(-d * d * thick)); c = c * (1. + c * .12) / (1. + c); c = pow(c, vec3(1. / 2.2)); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.16);
    vec2 q = gl_FragCoord.xy / screen - .5; o = vec4(c * (1. - smoothstep(.2, .75, dot(q, q)) * .7), 1.);
  }`;
  const SKY = `#version 300 es
  precision highp float; in vec2 u; out vec4 o; uniform vec3 ahead, side, up, low, high, moon; uniform float time, dance;
  float h(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }
  void main() {
    vec3 d = normalize(ahead + side * u.x + up * u.y); float y = max(d.y, 0.); vec3 c = mix(low, high, pow(min(y * 1.5, 1.), .55));
    vec3 q = floor(d * 170.); float s = h(q); if (s > .9965) c += vec3(.75, .85, 1.) * smoothstep(.04, .3, y) * (.45 + .55 * sin(time * (1. + s * 900. - 897.) + s * 5e3));
    float a = atan(d.x, d.z); for (int i = 0; i < 3; i++) { float f = float(i), at = .3 + f * .13 + .05 * sin(a * (3. + f) + time * .13 + f * 2.) + .03 * sin(a * 9. - time * .2), t = (y - at) * 7.; float on = t > 0. ? exp(-t * 1.7) : exp(t * 16.); c += mix(vec3(.05, .55, .38), vec3(.38, .2, .62), clamp(t * .55, 0., 1.)) * on * dance * (.55 + .45 * sin(a * (17. + f * 6.) + time * .5 + f)); }
    float m = dot(d, moon); c += vec3(.35, .42, .6) * pow(max(m, 0.), 60.) * .5; if (m > .9988) c = vec3(.97, .96, .86) * (.9 + .1 * h(floor(d * 90.)));
    o = vec4(c, 1.);
  }`;
  const FULL = `#version 300 es
  out vec2 u; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; u = p; gl_Position = vec4(p, .99999, 1.); }`;
  // A soft light, a soft shadow or a beam: one square with no edges.
  const PUFF_V = `#version 300 es
  uniform mat4 cam; uniform vec3 at, ax, ay; out vec2 u; void main() { u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = cam * vec4(at + ax * u.x + ay * u.y, 1.); }`;
  const PUFF_F = `#version 300 es
  precision mediump float; in vec2 u; out vec4 o; uniform vec4 hue; uniform float kind;
  void main() { float a = kind < .5 ? pow(max(0., 1. - length(u)), 1.8) : kind < 1.5 ? max(0., 1. - abs(u.x)) * (1. - (u.y * .5 + .5)) : kind < 2.5 ? (1. - u.y * u.y) * (1. - pow(abs(u.x), 4.)) : 1.; o = hue * a; }`;
  const FLAKE = `#version 300 es
  uniform mat4 cam; uniform vec3 eye, side, up, vel, room; uniform float time, big; out vec2 u;
  float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  void main() { float i = float(gl_InstanceID); vec3 s = vec3(h(i + .1), h(i + .4), h(i + .7)), p = mod(s * room + vel * (.7 + s.y * .6) * time + vec3(sin(time + i), 0., cos(time * .8 + i)) * .2 - eye, room) - room * .5 + eye; u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float r = big * (.5 + s.x); gl_Position = cam * vec4(p + side * u.x * r + up * u.y * r, 1.); }`;
  const FLAKE_F = `#version 300 es
  precision mediump float; in vec2 u; out vec4 o; void main() { if (dot(u, u) > 1.) discard; o = vec4(.86, .92, 1., 1.) * .75; }`;

  let gl = null, lost = false, canvas3, prog = {}, tex = null, meshes = {}, loaded = null, coarse = 0, empty;
  const one = M4.one(), still = Array.from({ length: BONES }, M4.one), flatBones = new Float32Array(BONES * 16);
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link');
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name.replace('[0]', '')] = gl.getUniformLocation(p, name); } return { p, at };
  }
  function sheet(data, size, layers) {
    const t = gl.createTexture(), K = gl.TEXTURE_2D_ARRAY; gl.bindTexture(K, t); gl.texImage3D(K, 0, gl.RGBA8, size, size, layers, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(K);
    gl.texParameteri(K, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(K, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameterf(K, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
  }
  function add(name, { v, idx }, page) {                   // page: which sheet of this kit each material became
    const S = Manor.STRIDE, own = Float32Array.from(v); for (let i = 8; i < own.length; i += S) own[i] = page.get(own[i]);
    let r = 0; for (let i = 0; i < v.length; i += S) r = Math.max(r, Math.hypot(v[i], v[i + 1], v[i + 2]));
    const vao = gl.createVertexArray(), a = gl.createBuffer(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, own, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    for (const [i, n, at] of [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 3, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S * 4, at); } gl.bindVertexArray(null); meshes[name] = { vao, a, b, n: idx.length, r };
  }
  function empties() { for (const m of Object.values(meshes)) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.a); gl.deleteBuffer(m.b); } meshes = {}; if (tex) { gl.deleteTexture(tex.skins); gl.deleteTexture(tex.bumps); tex = null; } loaded = null; }
  // kit: { name: function that makes a model }. The last kit stays on the card until another is asked for. False when this browser cannot do it.
  function open(id, kit) {
    if (gl && !lost && !gl.isContextLost() && loaded === id) return true;
    try {
      if (!gl || lost || gl.isContextLost()) {
        canvas3 = document.createElement('canvas'); gl = canvas3.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: false }); lost = false; meshes = {}; tex = null; if (!gl) return false;
        canvas3.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
        prog = { main: program(VERT, FRAG), sky: program(FULL, SKY), puff: program(PUFF_V, PUFF_F), flake: program(FLAKE, FLAKE_F) }; empty = gl.createVertexArray();
      }
      empties(); const made = Object.entries(kit).map(([k, make]) => [k, make()]), used = new Set([0]);        // the models first: they hand out the flat colours
      for (const [, m] of made) for (let i = 8; i < m.v.length; i += Manor.STRIDE) used.add(m.v[i]);
      const ids = [...used].sort((a, b) => a - b), page = new Map(ids.map((v, i) => [v, i])), s = Skins.build(ids); tex = { skins: sheet(s.colour, s.size, s.layers), bumps: sheet(s.bumps, s.size, s.layers) };
      for (const [k, m] of made) add(k, m, page); loaded = id; return true;
    } catch (e) { console.warn('3D station:', e.message); gl = null; loaded = null; return false; }
  }
  function draw(p, t) {
    const m = meshes[t.mesh]; gl.uniformMatrix4fv(p.at.model, false, t.model || one); (t.bones || still).forEach((b, i) => flatBones.set(b, i * 16)); gl.uniformMatrix4fv(p.at.bones, false, flatBones); gl.uniform4fv(p.at.wash, t.wash || [0, 0, 0, 0]); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
  }
  /* scene: { eye, yaw, pitch, roll, fov, above, below, moon: { to, hue }, fog: { hue, thick }, sky: { low, high, dance }, lamps: [{ at, reach, hue, aim, wide }],
     things: [{ mesh, model, bones, wash }], puffs: [{ at, ax, ay, r, hue: [r, g, b, a], kind }], snow: { n, room, vel, big }, held: [thing in front of your eyes], time, flicker }
     A puff without ax faces you. hue a = 0 adds light, a > 0 covers. Returns a canvas; the caller draws it as large as the screen. */
  function render(s, dw, dh) {
    if (lost || !gl || gl.isContextLost()) return null;
    let n = 1; while (dw * dh / n / n > MOST) n++; n += coarse; const w = Math.max(2, Math.round(dw / n)), h = Math.max(2, Math.round(dh / n)); if (canvas3.width !== w || canvas3.height !== h) { canvas3.width = w; canvas3.height = h; }
    const c = Math.cos(s.pitch), sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), f = [sy * c, Math.sin(s.pitch), cy * c], r0 = s.roll || 0, flat = [-cy, 0, sy], lift = [-sy * Math.sin(s.pitch), c, -cy * Math.sin(s.pitch)], cr = Math.cos(r0), sr = Math.sin(r0);
    const side = flat.map((v, i) => v * cr + lift[i] * sr), up = lift.map((v, i) => v * cr - flat[i] * sr), [ex, ey, ez] = s.eye, dot = v => v[0] * ex + v[1] * ey + v[2] * ez, view = [side[0], up[0], -f[0], 0, side[1], up[1], -f[1], 0, side[2], up[2], -f[2], 0, -dot(side), -dot(up), dot(f), 1];
    const k = 1 / Math.tan(s.fov / 2), asp = w / h, near = .06, far = 160, cam = M4.mul([k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], view), time = s.time % 600;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); const hz = s.fog.hue; gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const p = prog.main, L = new Float32Array(LAMPS * 4), A = new Float32Array(LAMPS * 4), C = new Float32Array(LAMPS * 3), lamps = s.lamps.slice(0, LAMPS); lamps.forEach((l, i) => { L.set([...l.at, l.reach], i * 4); C.set(l.hue, i * 3); if (l.aim) A.set([...l.aim, l.wide], i * 4); });
    gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.skins); gl.uniform1i(p.at.skins, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex.bumps); gl.uniform1i(p.at.bumps, 1);
    gl.uniformMatrix4fv(p.at.cam, false, cam); gl.uniform4fv(p.at.lamp, L); gl.uniform4fv(p.at.aim, A); gl.uniform3fv(p.at.hue, C); gl.uniform1i(p.at.lamps, lamps.length); gl.uniform3fv(p.at.eye, s.eye); gl.uniform3fv(p.at.above, s.above); gl.uniform3fv(p.at.below, s.below);
    gl.uniform3fv(p.at.moon, s.moon.to); gl.uniform3fv(p.at.moonHue, s.moon.hue); gl.uniform3fv(p.at.fog, hz); gl.uniform1f(p.at.thick, s.fog.thick); gl.uniform1f(p.at.flicker, s.flicker ?? 1); gl.uniform2f(p.at.screen, w, h);
    for (const t of s.things) {                            // nothing behind your back is sent to the card
      if (t.model && !t.near) { const m = t.model, x = m[12] - ex, y = m[13] - ey, z = m[14] - ez, r = meshes[t.mesh].r * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6])) + .5, ahead = x * f[0] + y * f[1] + z * f[2]; if (ahead < -r || Math.abs(x * side[0] + y * side[1] + z * side[2]) > (Math.max(ahead, 0) + r) * asp / k + r * 1.6) continue; }
      draw(p, t);
    }
    const q = prog.sky; if (s.sky) { gl.depthFunc(gl.LEQUAL); gl.useProgram(q.p); gl.uniform3fv(q.at.ahead, f); gl.uniform3fv(q.at.side, side.map(v => v * asp / k)); gl.uniform3fv(q.at.up, up.map(v => v / k)); gl.uniform3fv(q.at.low, s.sky.low); gl.uniform3fv(q.at.high, s.sky.high); gl.uniform3fv(q.at.moon, s.moon.to); gl.uniform1f(q.at.time, time); gl.uniform1f(q.at.dance, s.sky.dance || 0); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); }
    gl.bindVertexArray(empty); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const u = prog.puff; gl.useProgram(u.p); gl.uniformMatrix4fv(u.at.cam, false, cam);
    for (const v of s.puffs) { gl.uniform3fv(u.at.at, v.at); gl.uniform3fv(u.at.ax, v.ax || side.map(q2 => q2 * v.r)); gl.uniform3fv(u.at.ay, v.ay || up.map(q2 => q2 * v.r)); gl.uniform4fv(u.at.hue, v.hue); gl.uniform1f(u.at.kind, v.kind || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (s.snow) { const e = prog.flake; gl.useProgram(e.p); gl.uniformMatrix4fv(e.at.cam, false, cam); gl.uniform3fv(e.at.eye, s.eye); gl.uniform3fv(e.at.side, side); gl.uniform3fv(e.at.up, up); gl.uniform3fv(e.at.vel, s.snow.vel); gl.uniform3fv(e.at.room, s.snow.room); gl.uniform1f(e.at.time, time); gl.uniform1f(e.at.big, s.snow.big || .016); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.snow.n); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (s.held?.length) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p.p); for (const t of s.held) draw(p, t); }
    gl.bindVertexArray(null); return canvas3;
  }
  // Frames that keep coming late: fewer pixels, for good.
  let late = 0; function pace(ms) { if (ms > 250 || document.hidden) return; late = Math.max(0, late + (ms > 45 ? 1 : -.5)); if (late > 40 && coarse < 3) { coarse++; late = 0; } }
  return { open, render, pace, get gl() { return gl; } };
})();
