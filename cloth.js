/* Cloth: a small 3D mass-spring cloth engine and a WebGL renderer for it.
   Coordinates: x right, y down, z toward the viewer (hero) or up off the table (scraps). */
window.Cloth = (function () {
  'use strict';

  /* Build a cloth from an alpha map. alpha: Uint8Array (aw*ah), w/h: display size, cell: grid spacing.
     uv: [u0,v0,u1,v1] texture rect. Returns cloth object with particles at rest in local coords (0..w, 0..h). */
  function build(alpha, aw, ah, w, h, cell, uv, k) {
    k = k || {};
    var nx = Math.max(2, Math.round(w / cell) + 1), ny = Math.max(2, Math.round(h / cell) + 1);
    var cw = w / (nx - 1), chh = h / (ny - 1);
    var cov = new Float32Array((nx - 1) * (ny - 1));
    for (var j = 0; j < ny - 1; j++) for (var i = 0; i < nx - 1; i++) {
      var x0 = Math.floor(i / (nx - 1) * aw), x1 = Math.max(x0 + 1, Math.floor((i + 1) / (nx - 1) * aw)),
        y0 = Math.floor(j / (ny - 1) * ah), y1 = Math.max(y0 + 1, Math.floor((j + 1) / (ny - 1) * ah)), s = 0, c = 0;
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) { s += alpha[y * aw + x] > 110 ? 1 : 0; c++; }
      cov[j * (nx - 1) + i] = s / c;
    }
    var thr = k.cov || .18;
    function cellOn(i, j) { return i >= 0 && j >= 0 && i < nx - 1 && j < ny - 1 && cov[j * (nx - 1) + i] > thr; }
    var map = new Int32Array(nx * ny).fill(-1), n = 0, gi = [], gj = [];
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++)
      if (cellOn(i, j) || cellOn(i - 1, j) || cellOn(i, j - 1) || cellOn(i - 1, j - 1)) { map[j * nx + i] = n++; gi.push(i); gj.push(j); }
    if (!n) return null;
    var c = { n: n, nx: nx, ny: ny, map: map, gi: gi, gj: gj, w: w, h: h,
      X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n),
      PX: new Float32Array(n), PY: new Float32Array(n), PZ: new Float32Array(n), IM: new Float32Array(n).fill(1),
      RX: new Float32Array(n), RY: new Float32Array(n),
      NX: new Float32Array(n), NY: new Float32Array(n), NZ: new Float32Array(n).fill(1),
      L: new Int32Array(n), R: new Int32Array(n), U: new Int32Array(n), D: new Int32Array(n),
      pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), alpha: 1 };
    var ca = [], cb = [], cl = [], ck = [];
    function P(i, j) { return (i < 0 || j < 0 || i >= nx || j >= ny) ? -1 : map[j * nx + i]; }
    function con(a, b, kk) { if (a < 0 || b < 0) return; ca.push(a); cb.push(b); ck.push(kk);
      var dx = (gi[a] - gi[b]) * cw, dy = (gj[a] - gj[b]) * chh; cl.push(Math.sqrt(dx * dx + dy * dy)); }
    var ks = k.shear || 1, kb = k.bend || .35;
    for (var p = 0; p < n; p++) {
      i = gi[p]; j = gj[p];
      c.RX[p] = i * cw; c.RY[p] = j * chh;
      c.uv[p * 2] = uv[0] + (uv[2] - uv[0]) * i / (nx - 1); c.uv[p * 2 + 1] = uv[1] + (uv[3] - uv[1]) * j / (ny - 1);
      c.L[p] = P(i - 1, j) < 0 ? p : P(i - 1, j); c.R[p] = P(i + 1, j) < 0 ? p : P(i + 1, j);
      c.U[p] = P(i, j - 1) < 0 ? p : P(i, j - 1); c.D[p] = P(i, j + 1) < 0 ? p : P(i, j + 1);
      if (cellOn(i, j) || cellOn(i, j - 1)) con(p, P(i + 1, j), 1);
      if (cellOn(i, j) || cellOn(i - 1, j)) con(p, P(i, j + 1), 1);
      if (cellOn(i, j)) { con(p, P(i + 1, j + 1), ks); con(P(i + 1, j), P(i, j + 1), ks); }
      if (P(i + 1, j) >= 0 && P(i + 2, j) >= 0) con(p, P(i + 2, j), kb);
      if (P(i, j + 1) >= 0 && P(i, j + 2) >= 0) con(p, P(i, j + 2), kb);
      if (k.bend2) {
        if (P(i + 1, j) >= 0 && P(i + 2, j) >= 0 && P(i + 3, j) >= 0) con(p, P(i + 3, j), k.bend2);
        if (P(i, j + 1) >= 0 && P(i, j + 2) >= 0 && P(i, j + 3) >= 0) con(p, P(i, j + 3), k.bend2);
        if (cellOn(i, j) && cellOn(i + 1, j + 1) && P(i + 2, j + 2) >= 0) con(p, P(i + 2, j + 2), k.bend2 * .8);
      }
    }
    c.ca = new Int32Array(ca); c.cb = new Int32Array(cb); c.cl = new Float32Array(cl); c.ck = new Float32Array(ck);
    c.edge = new Float32Array(n);
    for (p = 0; p < n; p++) { var miss = (c.L[p] === p) + (c.R[p] === p) + (c.U[p] === p) + (c.D[p] === p); c.edge[p] = miss ? .8 : 0; }
    var tris = [];
    for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) if (cellOn(i, j)) {
      var a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
      if (a >= 0 && b >= 0 && d >= 0 && e >= 0) tris.push(a, b, d, b, e, d);
    }
    if (k.shell) {
      var Ls = k.shell, rn = n * (Ls + 1), uv2 = new Float32Array(rn * 2), ed2 = new Float32Array(rn), t2 = [];
      for (var kk2 = Ls; kk2 >= 0; kk2--) for (var t = 0; t < tris.length; t++) t2.push(tris[t] + kk2 * n);
      for (kk2 = 0; kk2 <= Ls; kk2++) for (p = 0; p < n; p++) { var o2 = kk2 * n + p; uv2[o2 * 2] = c.uv[p * 2]; uv2[o2 * 2 + 1] = c.uv[p * 2 + 1]; ed2[o2] = kk2 ? 1.12 + .1 * kk2 / Ls : c.edge[p]; }
      c.shell = Ls; c.shT = k.shT || 4; c.shS = k.shS || [0, 0]; c.uv = uv2; c.edge = ed2; tris = t2;
      c.pos = new Float32Array(rn * 3); c.nrm = new Float32Array(rn * 3); n = rn;
    }
    c.tris = n > 65000 ? new Uint32Array(tris) : new Uint16Array(tris);
    return c;
  }

  /* place: map rest coords through a transform function f(rx, ry) -> [x,y,z] */

  /* A pair of trousers: front + back layers sewn at the side seams and inseams, legs split below the crotch,
     open at waist and hems. Returns a cloth like build() with c.layer (1 front, -1 back) and c.ft (thickness rest). */
  function garment(alpha, aw, ah, w, h, cell, o) {
    o = o || {};
    var nx = Math.max(2, Math.round(w / cell) + 1), ny = Math.max(2, Math.round(h / cell) + 1), cw = w / (nx - 1), chh = h / (ny - 1);
    function A(x, y) { return alpha[Math.min(ah - 1, y) * aw + Math.min(aw - 1, x)] > 110; }
    var cov = new Float32Array((nx - 1) * (ny - 1));
    for (var j = 0; j < ny - 1; j++) for (var i = 0; i < nx - 1; i++) {
      var x0 = Math.floor(i / (nx - 1) * aw), x1 = Math.max(x0 + 1, Math.floor((i + 1) / (nx - 1) * aw)),
        y0 = Math.floor(j / (ny - 1) * ah), y1 = Math.max(y0 + 1, Math.floor((j + 1) / (ny - 1) * ah)), s = 0, cc = 0;
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) { s += A(x, y) ? 1 : 0; cc++; }
      cov[j * (nx - 1) + i] = s / cc;
    }
    // crotch: first row with a gap in the middle third; split column = average gap centre below it
    var cy0 = -1, sx = 0, sn = 0;
    for (y = Math.floor(ah * .2); y < ah; y++) {
      var run = 0, best = 0, bx = 0;
      for (x = Math.floor(aw * .35); x < Math.ceil(aw * .65); x++) { if (!A(x, y)) { run++; if (run > best) { best = run; bx = x - run / 2; } } else run = 0; }
      if (best >= 2) { if (cy0 < 0) cy0 = y; if (y < cy0 + ah * .25) { sx += bx; sn++; } }
    }
    var col = sn ? Math.round(sx / sn / aw * (nx - 1)) : Math.round((nx - 1) / 2), row = cy0 < 0 ? ny : Math.ceil(cy0 / ah * (ny - 1));
    function cellOn(i, j) { return i >= 0 && j >= 0 && i < nx - 1 && j < ny - 1 && cov[j * (nx - 1) + i] > (o.cov || .22); }
    function act(i, j) { return cellOn(i, j) || cellOn(i - 1, j) || cellOn(i, j - 1) || cellOn(i - 1, j - 1); }
    var M = new Int32Array(nx * ny).fill(-1), Dp = new Int32Array(ny).fill(-1), gi = [], gj = [], sd = [], nf = 0;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) if (act(i, j)) {
      M[j * nx + i] = nf++; gi.push(i); gj.push(j); sd.push(i === col && j >= row ? 1 : 0);
      if (i === col && j >= row) { Dp[j] = nf++; gi.push(i); gj.push(j); sd.push(-1); }
    }
    // side of a point: -1 left of the cut, 1 right, 0 shared
    function fid(i, j, side) {
      if (i < 0 || j < 0 || i >= nx || j >= ny) return -1;
      if (i === col && j >= row && side < 0) return Dp[j];
      return M[j * nx + i];
    }
    function sideFor(i) { return i < col ? -1 : 1; }
    function nb(p, di, dj) {
      var i = gi[p], j = gj[p], s = sd[p], ti = i + di, tj = j + dj;
      if (s === 0) s = i < col ? -1 : (i > col ? 1 : 0);
      if (tj >= row || j >= row) {
        if (s < 0 && ti > col) return -1;
        if (s > 0 && ti < col) return -1;
      }
      return fid(ti, tj, ti === col ? (s || 1) : sideFor(ti));
    }
    // horizontal distance to an edge (or the cut) -> thickness
    var hl = new Float32Array(nf), seam = new Uint8Array(nf);
    for (var p = 0; p < nf; p++) {
      var l = 0, r = 0, q = p; while ((q = nb(q, -1, 0)) >= 0 && l < 60) l++;
      q = p; while ((q = nb(q, 1, 0)) >= 0 && r < 60) r++;
      hl[p] = Math.min(l, r) * cw; seam[p] = (l === 0 || r === 0 || (o.closeTop && gj[p] < row && nb(p, 0, -1) < 0)) ? 1 : 0;
    }
    var bid = new Int32Array(nf), n = nf;
    for (p = 0; p < nf; p++) bid[p] = (seam[p] || o.single) ? p : n++;
    var c = { n: n, nx: nx, ny: ny, w: w, h: h, gi: new Int32Array(n), gj: new Int32Array(n), col: col, row: row,
      X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), PX: new Float32Array(n), PY: new Float32Array(n), PZ: new Float32Array(n),
      IM: new Float32Array(n).fill(1), RX: new Float32Array(n), RY: new Float32Array(n), RZ: new Float32Array(n),
      NX: new Float32Array(n), NY: new Float32Array(n), NZ: new Float32Array(n).fill(1),
      L: new Int32Array(n), R: new Int32Array(n), U: new Int32Array(n), D: new Int32Array(n), layer: new Int8Array(n),
      pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), alpha: 1, twoLayer: true };
    var T = o.thick || .5, Tm = o.tmax || 40;
    for (p = 0; p < nf; p++) {
      var th = Math.min(hl[p] * T, Tm), b = bid[p];
      [[p, 1, th], [b, -1, -th]].forEach(function (e) {
        var k = e[0]; c.gi[k] = gi[p]; c.gj[k] = gj[p]; c.RX[k] = gi[p] * cw; c.RY[k] = gj[p] * chh;
        c.uv[k * 2] = gi[p] / (nx - 1); c.uv[k * 2 + 1] = gj[p] / (ny - 1);
        if (k !== p || e[1] === 1) { c.RZ[k] = seam[p] ? 0 : e[2]; c.layer[k] = seam[p] ? 0 : e[1]; }
      });
    }
    var ca = [], cb = [], cl = [], ck = [], seen = new Set();
    function con(a, b2, kk, rest) {
      if (a < 0 || b2 < 0 || a === b2) return; var key = a < b2 ? a + ',' + b2 : b2 + ',' + a; if (seen.has(key)) return; seen.add(key);
      ca.push(a); cb.push(b2); ck.push(kk);
      if (rest != null) cl.push(rest); else { var dx = c.RX[a] - c.RX[b2], dy = c.RY[a] - c.RY[b2]; cl.push(Math.sqrt(dx * dx + dy * dy)); }
    }
    var trisF = [], trisB = [], kb = o.bend == null ? 1 : o.bend, kb2 = o.bend2 == null ? .9 : o.bend2;
    for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) if (cellOn(i, j)) {
      var s = sideFor(i), a = fid(i, j, s), b0 = fid(i + 1, j, s), d0 = fid(i, j + 1, s), e0 = fid(i + 1, j + 1, s);
      if (j >= row - 1 && ((i < col && i + 1 > col) || (i + 1 === col && s > 0))) continue;
      if (a < 0 || b0 < 0 || d0 < 0 || e0 < 0) continue;
      trisF.push(a, b0, d0, b0, e0, d0);
      if (!o.single) trisB.push(bid[a], bid[d0], bid[b0], bid[b0], bid[d0], bid[e0]);
      [[a, b0], [a, d0], [b0, e0], [d0, e0]].forEach(function (pr) { con(pr[0], pr[1], 1); con(bid[pr[0]], bid[pr[1]], 1); });
      con(a, e0, 1); con(b0, d0, 1); con(bid[a], bid[e0], 1); con(bid[b0], bid[d0], 1);
    }
    var pf = [], pb = [], pg = [];
    for (p = 0; p < nf; p++) {
      [[2, 0, kb], [0, 2, kb], [3, 0, kb2], [0, 3, kb2], [4, 0, kb2 * .8], [0, 4, kb2 * .8]].forEach(function (st) {
        var q = p, steps = Math.max(st[0], st[1]); for (var t = 0; t < steps && q >= 0; t++) q = nb(q, st[0] ? 1 : 0, st[1] ? 1 : 0);
        if (q >= 0) { con(p, q, st[2]); con(bid[p], bid[q], st[2]); }
      });
      // long-range and diagonal bend: what makes one sheet resist folding like heavy twill
      if (o.far) o.far.forEach(function (st) {
        var q = p; for (var t = 0; t < st[2] && q >= 0; t++) q = nb(q, st[0], st[1]);
        if (q >= 0) { con(p, q, st[3]); con(bid[p], bid[q], st[3]); }
      });
      if (bid[p] !== p) { con(p, bid[p], o.kthick || .3, Math.abs(c.RZ[p] - c.RZ[bid[p]])); pf.push(p); pb.push(bid[p]); pg.push(Math.abs(c.RZ[p] - c.RZ[bid[p]])); }
      // neighbours for normals
      var nl = nb(p, -1, 0), nr = nb(p, 1, 0), nu = nb(p, 0, -1), nd = nb(p, 0, 1);
      c.L[p] = nl < 0 ? p : nl; c.R[p] = nr < 0 ? p : nr; c.U[p] = nu < 0 ? p : nu; c.D[p] = nd < 0 ? p : nd;
      if (bid[p] !== p) { var B = bid[p]; c.L[B] = bid[c.L[p]]; c.R[B] = bid[c.R[p]]; c.U[B] = bid[c.U[p]]; c.D[B] = bid[c.D[p]]; }
    }
    c.ca = new Int32Array(ca); c.cb = new Int32Array(cb); c.cl = new Float32Array(cl); c.ck = new Float32Array(ck); c.single = !!o.single;
    c.pf = o.single ? null : new Int32Array(pf); c.pb = new Int32Array(pb); c.pg = new Float32Array(pg);
    c.edge = new Float32Array(n);
    for (p = 0; p < nf; p++) { var e = seam[p] ? 1 : Math.max(0, 1 - hl[p] / (cw * 2.2)); c.edge[p] = e; if (bid[p] !== p) c.edge[bid[p]] = e; }
    var all = trisB.concat(trisF); c.nB = trisB.length;
    c.tris = n > 65000 ? new Uint32Array(all) : new Uint16Array(all);
    if (o.solid) {
      // one simulated sheet, drawn with volume: a front and a back surface pushed apart along the
      // sheet's own normal by the leg's depth (zero at the side seams and waistband, open at the hems).
      // Both come from the same points, so they can never separate or pass through each other.
      var rn = nf * 2, dep = new Float32Array(nf), uv2 = new Float32Array(rn * 2), ed2 = new Float32Array(rn), tb = [];
      for (p = 0; p < nf; p++) {
        // close the tube at the VISIBLE edge of the denim (the photo's outline), not at the mesh edge just outside it
        var axp = Math.round(gi[p] / (nx - 1) * (aw - 1)), ayp = Math.round(gj[p] / (ny - 1) * (ah - 1)), dl = 0, dr = 0, du = 0;
        function OP(x, y) { return x >= 0 && y >= 0 && x < aw && y < ah && alpha[y * aw + x] > 165; }
        while (dl < 80 && OP(axp - dl, ayp)) dl++; while (dr < 80 && OP(axp + dr, ayp)) dr++;
        var dA = Math.max(0, Math.min(dl, dr) / aw * w - cw * .8) * T, dT = 1e9;
        if (gj[p] < row) { while (du < 80 && OP(axp, ayp - du)) du++; dT = Math.max(0, du / ah * h - chh * .8) * .9; }
        dep[p] = seam[p] ? 0 : Math.min(hl[p] * T, Tm, dA, dT) * (o.solidK || .8);
        uv2[p * 2] = uv2[(p + nf) * 2] = c.uv[p * 2]; uv2[p * 2 + 1] = uv2[(p + nf) * 2 + 1] = c.uv[p * 2 + 1];
        ed2[p] = ed2[p + nf] = c.edge[p];
      }
      for (var t = 0; t < trisF.length; t += 3) tb.push(trisF[t] + nf, trisF[t + 2] + nf, trisF[t + 1] + nf);
      var all2 = tb.concat(trisF);
      c.solid = true; c.dep = dep; c.rn = rn; c.uv = uv2; c.edge = ed2; c.nB = tb.length;
      c.pos = new Float32Array(rn * 3); c.nrm = new Float32Array(rn * 3);
      c.tris = rn > 65000 ? new Uint32Array(all2) : new Uint16Array(all2);
    }
    return c;
  }

  function place(c, f) {
    for (var p = 0; p < c.n; p++) { var q = f(c.RX[p], c.RY[p], p); c.X[p] = c.PX[p] = q[0]; c.Y[p] = c.PY[p] = q[1]; c.Z[p] = c.PZ[p] = q[2]; }
  }

  function normals(c) {
    var X = c.X, Y = c.Y, Z = c.Z;
    for (var p = 0; p < c.n; p++) {
      var l = c.L[p], r = c.R[p], u = c.U[p], d = c.D[p];
      var ax = X[r] - X[l], ay = Y[r] - Y[l], az = Z[r] - Z[l], bx = X[d] - X[u], by = Y[d] - Y[u], bz = Z[d] - Z[u];
      var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      c.NX[p] = nx / m; c.NY[p] = ny / m; c.NZ[p] = nz / m;
    }
  }


  var HT = 16384, HEAD = new Int32Array(HT), NEXT = null;
  function selfCollide(c) {
    var n = c.n, X = c.X, Y = c.Y, Z = c.Z, IM = c.IM, RX = c.RX, RY = c.RY, RZ = c.RZ, LY = c.layer, r2 = c.selfR * 2, cs2 = r2 * r2, inv = 1 / r2, ex2 = c.selfEx * c.selfEx;
    if (!NEXT || NEXT.length < n) NEXT = new Int32Array(n * 2);
    var CX = c._cx || (c._cx = new Int32Array(n)), CY = c._cy || (c._cy = new Int32Array(n)), CZ = c._cz || (c._cz = new Int32Array(n));
    HEAD.fill(-1);
    for (var p = 0; p < n; p++) {
      var ix = Math.floor(X[p] * inv), iy = Math.floor(Y[p] * inv), iz = Math.floor(Z[p] * inv);
      CX[p] = ix; CY[p] = iy; CZ[p] = iz;
      var h = ((ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791)) & (HT - 1);
      NEXT[p] = HEAD[h]; HEAD[h] = p;
    }
    for (p = 0; p < n; p++) {
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var hx = CX[p] + dx, hy = CY[p] + dy, hz = CZ[p] + dz, hh = ((hx * 73856093) ^ (hy * 19349663) ^ (hz * 83492791)) & (HT - 1);
        for (var q = HEAD[hh]; q >= 0; q = NEXT[q]) {
          if (q <= p) continue;
          var ax = X[q] - X[p], ay = Y[q] - Y[p], az = Z[q] - Z[p], d2 = ax * ax + ay * ay + az * az;
          if (d2 >= cs2) continue;
          var rx = RX[q] - RX[p], ry = RY[q] - RY[p], r2d = rx * rx + ry * ry;
          if (LY && LY[p] * LY[q] < 0) {                       // front vs back: always collide, except where they are meant to touch (seams)
            var rz = RZ[q] - RZ[p]; if (r2d + rz * rz < cs2 * 2.6) continue;
          } else if (r2d < ex2) continue;
          var wp = IM[p], wq = IM[q], ws = wp + wq; if (!ws) continue;
          var d = Math.sqrt(d2) || 1e-3, s = Math.min(r2 - d, c.selfR * .6) * .5 / d / ws;
          if (d2 < 1e-6) { ax = 0; ay = 0; az = 1; d = 1; s = r2 / ws; }
          X[p] -= ax * s * wp; Y[p] -= ay * s * wp; Z[p] -= az * s * wp;
          X[q] += ax * s * wq; Y[q] += ay * s * wq; Z[q] += az * s * wq;
          // a little friction so touching fabric doesn't slide like ice
          c.PX[p] += (X[p] - c.PX[p]) * .15; c.PY[p] += (Y[p] - c.PY[p]) * .15;
          c.PX[q] += (X[q] - c.PX[q]) * .15; c.PY[q] += (Y[q] - c.PY[q]) * .15;
        }
      }
    }
  }

  /* o: {gx,gy,gz, damp, iters, aero, floor (number|null), fric, bounds [x0,y0,x1,y1], force(c,p) } */
  function step(c, o) {
    var X = c.X, Y = c.Y, Z = c.Z, PX = c.PX, PY = c.PY, PZ = c.PZ, IM = c.IM, n = c.n, damp = o.damp, aero = o.aero || 0;
    for (var p = 0; p < n; p++) {
      if (!IM[p]) continue;
      var dh = o.dampH || damp, vx = (X[p] - PX[p]) * dh, vy = (Y[p] - PY[p]) * damp, vz = (Z[p] - PZ[p]) * dh;   // sideways motion dies faster than the fall: dead weight, no pendulum
      if (aero) { var vn = vx * c.NX[p] + vy * c.NY[p] + vz * c.NZ[p]; vx -= aero * vn * c.NX[p]; vy -= aero * vn * c.NY[p]; vz -= aero * vn * c.NZ[p]; }
      PX[p] = X[p]; PY[p] = Y[p]; PZ[p] = Z[p];
      if (c.maxV) { var sp2 = vx * vx + vy * vy + vz * vz, mv2 = c.maxV * c.maxV; if (sp2 > mv2) { var kk = c.maxV / Math.sqrt(sp2); vx *= kk; vy *= kk; vz *= kk; } }
      X[p] += vx + o.gx; Y[p] += vy + o.gy; Z[p] += vz + o.gz;
    }
    if (o.force) o.force(c);
    var ca = c.ca, cb = c.cb, cl = c.cl, ck = c.ck, m = ca.length, it = o.iters || 4;
    for (var k = 0; k < it; k++) {
      for (var q = 0; q < m; q++) {
        var a = ca[q], b = cb[q], wa = IM[a], wb = IM[b], ws = wa + wb;
        if (!ws) continue;
        var dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4,
          s = (d - cl[q]) / d * ck[q] / ws;
        X[a] += dx * s * wa; Y[a] += dy * s * wa; Z[a] += dz * s * wa;
        X[b] -= dx * s * wb; Y[b] -= dy * s * wb; Z[b] -= dz * s * wb;
      }
      if (c.selfR && k === (it >> 1)) selfCollide(c);
      if (o.floor != null) {
        var fl = c.floor != null ? c.floor : o.floor, fr = o.fric == null ? .5 : o.fric;
        for (p = 0; p < n; p++) if (Z[p] < fl) {
          Z[p] = fl; PZ[p] = fl;
          PX[p] = X[p] - (X[p] - PX[p]) * fr; PY[p] = Y[p] - (Y[p] - PY[p]) * fr;
        }
      }
      if (o.floorY != null) {
        var fy = o.floorY, ff = o.fricY == null ? .55 : o.fricY;
        for (p = 0; p < n; p++) if (Y[p] > fy) { Y[p] = fy; PY[p] = fy; PX[p] = X[p] - (X[p] - PX[p]) * ff; PZ[p] = Z[p] - (Z[p] - PZ[p]) * ff; }
      }
      if (o.zMax != null) for (p = 0; p < n; p++) if (Z[p] > o.zMax) { Z[p] = o.zMax; if (PZ[p] > Z[p]) PZ[p] = Z[p]; }
      if (o.bounds) {
        var B = o.bounds;
        for (p = 0; p < n; p++) {
          if (X[p] < B[0]) { X[p] = B[0]; PX[p] = X[p]; } else if (X[p] > B[2]) { X[p] = B[2]; PX[p] = X[p]; }
          if (Y[p] < B[1]) { Y[p] = B[1]; PY[p] = Y[p]; } else if (Y[p] > B[3]) { Y[p] = B[3]; PY[p] = Y[p]; }
        }
      }
    }
    if (c.selfR) { selfCollide(c); if (c.selfR2x) selfCollide(c); }
    if (c.pf) {
      var PF = c.pf, PB = c.pb, PG = c.pg, gmin = c.gapMin || .6;
      for (var r = 0; r < PF.length; r++) {
        // keep the back point straight behind its front point, at the right depth and on the right side.
        // The fix moves the point and its last position together, so it adds no speed (no energy).
        var f = PF[r], b2 = PB[r], nx = c.NX[f] + c.NX[b2], ny = c.NY[f] + c.NY[b2], nz = c.NZ[f] + c.NZ[b2], nm = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (nm < 1e-3) continue; nx /= nm; ny /= nm; nz /= nm;
        var depth = PG[r] * gmin, mx = (X[f] + X[b2]) / 2, my = (Y[f] + Y[b2]) / 2, mz = (Z[f] + Z[b2]) / 2;
        var tfx = mx + nx * depth / 2, tfy = my + ny * depth / 2, tfz = mz + nz * depth / 2, tbx = mx - nx * depth / 2, tby = my - ny * depth / 2, tbz = mz - nz * depth / 2;
        var k2 = c.alignK || .08;
        if (IM[f]) { var dx = (tfx - X[f]) * k2, dy = (tfy - Y[f]) * k2, dz = (tfz - Z[f]) * k2, dl = Math.sqrt(dx * dx + dy * dy + dz * dz); if (dl > .4) { dx *= .4 / dl; dy *= .4 / dl; dz *= .4 / dl; }
          X[f] += dx; Y[f] += dy; Z[f] += dz; }
        if (IM[b2]) { var ex2 = (tbx - X[b2]) * k2, ey2 = (tby - Y[b2]) * k2, ez2 = (tbz - Z[b2]) * k2, el = Math.sqrt(ex2 * ex2 + ey2 * ey2 + ez2 * ez2); if (el > .4) { ex2 *= .4 / el; ey2 *= .4 / el; ez2 *= .4 / el; }
          X[b2] += ex2; Y[b2] += ey2; Z[b2] += ez2; }
      }
    }
    if (c.tA) {
      var tA = c.tA, tL = c.tL;
      for (p = 0; p < n; p++) { var t = tA[p]; if (t < 0 || !IM[p]) continue;
        var ex = X[p] - X[t], ey = Y[p] - Y[t], ez = Z[p] - Z[t], ed = Math.sqrt(ex * ex + ey * ey + ez * ez), mx = tL[p] * (c.tSlack || 1.015);
        if (ed > mx) { var f = mx / ed; X[p] = X[t] + ex * f; Y[p] = Y[t] + ey * f; Z[p] = Z[t] + ez * f; } }
    }
    normals(c);
  }

  /* each particle may not drift further from the top of its column than its rest distance */
  function tether(c) {
    var top = {}; for (var p = 0; p < c.n; p++) { var i = c.gi[p]; if (top[i] == null || c.gj[p] < c.gj[top[i]]) top[i] = p; }
    c.tA = new Int32Array(c.n); c.tL = new Float32Array(c.n);
    for (p = 0; p < c.n; p++) { var t = top[c.gi[p]]; c.tA[p] = t === p ? -1 : t; c.tL[p] = Math.abs(c.RY[p] - c.RY[t]); }
  }

  /* ───── renderer ───── */
  function Renderer(canvas) {
    var gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
    if (!gl) throw new Error('no webgl');
    var ext = gl.getExtension('OES_element_index_uint');
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER,
      'attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;attribute float aE;varying float vE;uniform vec3 uO;uniform vec2 uR;uniform vec3 uC;uniform vec4 uS;uniform vec2 uSC;' +
      'varying vec2 vU;varying vec3 vN;varying float vZ;' +
      'void main(){vec3 p=aP+uO;if(uS.x>0.5){p.xy+=uSC+(p.z-uS.w)*uS.yz;p.z=uS.w;}' +
      'float s=uC.z/(uC.z-p.z);vec2 q=uC.xy+(p.xy-uC.xy)*s;vec2 c=q/uR*2.0-1.0;' +
      'gl_Position=vec4(c.x,-c.y,clamp(-p.z/1500.0,-1.0,1.0),1.0);vU=aU;vN=aN;vZ=aP.z;vE=aE;}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER,
      'precision mediump float;uniform sampler2D uT;uniform vec4 uM;uniform vec3 uL;uniform float uIn;uniform float uEd;uniform float uDbg;varying vec2 vU;varying vec3 vN;varying float vZ;varying float vE;' +
      'void main(){vec4 c=texture2D(uT,vU);float a=smoothstep(0.32,0.62,c.a);if(a<0.02)discard;' +
      'if(uM.x>0.0){gl_FragColor=vec4(0.0,0.0,0.0,a*uM.x*uM.y);return;}' +
      'if(uEd>0.5){vec3 ec=c.rgb*0.34;gl_FragColor=vec4(ec*a*uM.y,a*uM.y);return;}' +
      'vec3 n=normalize(vN);if(n.z<0.0)n=-n;float d=max(dot(n,uL),0.0);' +
      'if(uDbg>0.5&&uIn>0.5){gl_FragColor=gl_FrontFacing?vec4(0.0,1.0,0.0,1.0)*a:vec4(1.0,0.0,1.0,1.0)*a;return;}' +
      'if(uDbg>1.5&&!gl_FrontFacing){gl_FragColor=vec4(1.0,0.0,1.0,1.0)*a;return;}' +
      'if(uIn>0.5&&!gl_FrontFacing){vec3 ic=c.rgb*(0.3+0.3*d);gl_FragColor=vec4(ic*a*uM.y,a*uM.y);return;}' +
      'float sh=uM.z+uM.w*d;' +
      'float sp=pow(max(dot(reflect(-uL,n),vec3(0.0,0.0,1.0)),0.0),18.0)*0.07;' +
      'vec3 col=(c.rgb*sh+sp)*(1.0-0.42*vE*vE)+vec3(0.05)*vE*(1.0-vE)*4.0*d;gl_FragColor=vec4(col*a*uM.y,a*uM.y);}'));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    var U = {}, A = {};
    ['uR', 'uC', 'uS', 'uSC', 'uT', 'uM', 'uL', 'uIn', 'uO', 'uEd', 'uDbg'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    ['aP', 'aN', 'aU'].forEach(function (k) { A[k] = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(A[k]); }); A.aE = gl.getAttribLocation(pr, 'aE');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var self = { gl: gl, W: 1, H: 1, dpr: 1 };
    self.resize = function () {
      self.dpr = Math.min(2, window.devicePixelRatio || 1); self.W = canvas.clientWidth; self.H = canvas.clientHeight;
      canvas.width = Math.round(self.W * self.dpr); canvas.height = Math.round(self.H * self.dpr); gl.viewport(0, 0, canvas.width, canvas.height);
    };
    self.texture = function (img) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    self.attach = function (c, tex) {
      c.tex = tex; c.bp = gl.createBuffer(); c.bn = gl.createBuffer(); c.bu = gl.createBuffer(); c.bi = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bu); gl.bufferData(gl.ARRAY_BUFFER, c.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.tris, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bp); gl.bufferData(gl.ARRAY_BUFFER, c.pos.byteLength, gl.DYNAMIC_DRAW);
      if (c.edge) { c.be = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, c.be); gl.bufferData(gl.ARRAY_BUFFER, c.edge, gl.STATIC_DRAW); }
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bn); gl.bufferData(gl.ARRAY_BUFFER, c.nrm.byteLength, gl.DYNAMIC_DRAW);
    };
    self.release = function (c) { [c.bp, c.bn, c.bu, c.bi].forEach(function (b) { if (b) gl.deleteBuffer(b); }); };
    self.clear = function () { gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
    /* o: {cam:[cx,cy,f], light:[x,y,z], amb, dif, shadow:null|{a, floor, k:[kx,ky], c:[cx,cy]}} */
    self.upload = function (c) {
      var P = c.pos, N = c.nrm;
      for (var p = 0, q = 0; p < c.n; p++, q += 3) { P[q] = c.X[p]; P[q + 1] = c.Y[p]; P[q + 2] = c.Z[p]; N[q] = c.NX[p]; N[q + 1] = c.NY[p]; N[q + 2] = c.NZ[p]; }
      if (c.shell) for (var ks = 0, ns = c.n, Ls = c.shell, Ts = c.shT, sx = c.shS[0], sy = c.shS[1]; ks <= Ls; ks++) {
        var f = ks / Ls, up = Ts * (1 - f);
        for (var ps = 0; ps < ns; ps++) { var o3 = (ks * ns + ps) * 3, ax = c.NX[ps], ay = c.NY[ps], az = c.NZ[ps], sg = az < 0 ? -1 : 1;
          P[o3] = c.X[ps] + ax * sg * up + sx * f; P[o3 + 1] = c.Y[ps] + ay * sg * up + sy * f; P[o3 + 2] = c.Z[ps] + az * sg * up;
          N[o3] = ax; N[o3 + 1] = ay; N[o3 + 2] = az; }
      }
      if (c.solid) for (var p2 = 0, n2 = c.n, D = c.dep; p2 < n2; p2++) {
        var i3 = p2 * 3, j3 = (p2 + n2) * 3, d = D[p2], nx = c.NX[p2], ny = c.NY[p2], nz = c.NZ[p2];
        P[j3] = P[i3] - nx * d; P[j3 + 1] = P[i3 + 1] - ny * d; P[j3 + 2] = P[i3 + 2] - nz * d;
        P[i3] += nx * d; P[i3 + 1] += ny * d; P[i3 + 2] += nz * d;
        N[j3] = nx; N[j3 + 1] = ny; N[j3 + 2] = nz;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, N);
    };
    self.draw = function (c, o, shadow) {
      gl.uniform2f(U.uR, self.W, self.H); gl.uniform3f(U.uC, o.cam[0], o.cam[1], o.cam[2]);
      var L = o.light, m = Math.sqrt(L[0] * L[0] + L[1] * L[1] + L[2] * L[2]); gl.uniform3f(U.uL, L[0] / m, L[1] / m, L[2] / m);
      gl.uniform1f(U.uIn, c.twoLayer && !shadow && !c.flat && (!c.single || c.solid) ? 1 : 0); gl.uniform1f(U.uDbg, self.dbg && c.twoLayer && !c.flat && !shadow && (!c.single || c.solid) ? 1 : 0);
      var off = o.off || [0, 0, 0], vw = o.view || [0, 0]; gl.uniform3f(U.uO, off[0] + vw[0], off[1] + vw[1], off[2]); gl.uniform1f(U.uEd, o.edgePass ? 1 : 0);
      if (c.twoLayer && !shadow) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); } else gl.disable(gl.DEPTH_TEST); gl.frontFace(o.ccw === false ? gl.CW : gl.CCW);
      if (shadow) { gl.uniform4f(U.uS, 1, shadow.k[0], shadow.k[1], shadow.floor); gl.uniform2f(U.uSC, shadow.c[0], shadow.c[1]); gl.uniform4f(U.uM, shadow.a, c.alpha, 0, 0); }
      else { gl.uniform4f(U.uS, 0, 0, 0, 0); gl.uniform2f(U.uSC, 0, 0); gl.uniform4f(U.uM, 0, c.alpha, o.amb, o.dif); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.uniform1i(U.uT, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bp); gl.vertexAttribPointer(A.aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bn); gl.vertexAttribPointer(A.aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.bu); gl.vertexAttribPointer(A.aU, 2, gl.FLOAT, false, 0, 0);
      if (c.be && A.aE >= 0) { gl.enableVertexAttribArray(A.aE); gl.bindBuffer(gl.ARRAY_BUFFER, c.be); gl.vertexAttribPointer(A.aE, 1, gl.FLOAT, false, 0, 0); } else if (A.aE >= 0) { gl.disableVertexAttribArray(A.aE); gl.vertexAttrib1f(A.aE, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.bi);
      var IT = c.tris instanceof Uint32Array && ext ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, BY = IT === gl.UNSIGNED_INT ? 4 : 2;
      if (c.solid && !shadow && !o.edgePass) {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.FRONT); gl.uniform1f(U.uIn, 1); gl.uniform1f(U.uDbg, self.dbg ? 1 : 0);
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 6);
        gl.drawElements(gl.TRIANGLES, c.tris.length, IT, 0);            // what you see looking into a leg
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.cullFace(gl.BACK); gl.uniform1f(U.uIn, 0); gl.uniform1f(U.uDbg, 0);
        gl.drawElements(gl.TRIANGLES, c.tris.length, IT, 0);            // the outside of the denim, front and back
        gl.disable(gl.CULL_FACE);
      } else if (c.twoLayer && !shadow && c.nB) {
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(3, 8);
        gl.drawElements(gl.TRIANGLES, c.nB, IT, 0);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1f(U.uIn, 0);                         // the front layer is always shown as the outside of the denim
        gl.uniform1f(U.uDbg, self.dbg ? 2 : 0);
        gl.drawElements(gl.TRIANGLES, c.tris.length - c.nB, IT, c.nB * BY);
      } else if (c.shell && shadow) { var per = c.tris.length / (c.shell + 1); gl.drawElements(gl.TRIANGLES, per, IT, (c.tris.length - per) * BY); }   // one shadow, not one per thickness layer
      else gl.drawElements(gl.TRIANGLES, c.tris.length, IT, 0);
    };
    return self;
  }

  /* alpha map of an image region, sampled at aw wide */
  function alphaOf(img, rect, aw) {
    var r = rect || [0, 0, img.naturalWidth, img.naturalHeight], ah = Math.max(2, Math.round(aw * r[3] / r[2]));
    var cv = document.createElement('canvas'); cv.width = aw; cv.height = ah;
    var x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, aw, ah);
    var d = x.getImageData(0, 0, aw, ah).data, a = new Uint8Array(aw * ah);
    for (var i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    return { a: a, w: aw, h: ah };
  }

  function quad(x0, y0, w, h, z) {
    var q = { n: 4, X: new Float32Array([x0, x0 + w, x0, x0 + w]), Y: new Float32Array([y0, y0, y0 + h, y0 + h]), Z: new Float32Array([z, z, z, z]),
      NX: new Float32Array(4), NY: new Float32Array(4), NZ: new Float32Array([1, 1, 1, 1]), uv: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
      tris: new Uint16Array([0, 1, 2, 1, 3, 2]), pos: new Float32Array(12), nrm: new Float32Array(12), alpha: 1, twoLayer: true, flat: true, nB: 0 };
    return q;
  }
  return { quad: quad, build: build, garment: garment, place: place, step: step, tether: tether, normals: normals, Renderer: Renderer, alphaOf: alphaOf };
})();
