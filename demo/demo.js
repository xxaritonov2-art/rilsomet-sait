(() => {
  // ../../../reels-system/scene-library/shared/obolochki/osnova.ts
  var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  var seg = (t, a, b) => b <= a ? t >= b ? 1 : 0 : clamp((t - a) / (b - a), 0, 1);
  var lerp = (a, b, k) => a + (b - a) * k;
  var eio = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  var eo = (k) => 1 - Math.pow(1 - k, 3);
  var eoBack = (k, s = 1.4) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
  var DVIZH = 0.35;
  var FPS_ROLIKA = 60;
  var POSADKA = 0.35;
  var posadka = (u) => (1 - POSADKA) * eio(clamp(u, 0, 1)) + POSADKA * clamp(u, 0, 1);
  var KADR_T = 1 / FPS_ROLIKA;
  var vletK = (t, konec, d = DVIZH) => posadka(seg(t, konec - Math.max(d, 2 * KADR_T), konec - KADR_T));
  var otezdK = (t, nachalo, d = DVIZH) => 1 - posadka(seg(t, nachalo, nachalo + Math.max(d, 2 * KADR_T)));
  var posAt = (s, fx, fy, gx, gy) => ({ s, tx: gx - s * fx, ty: gy - s * fy });
  var mixP = (a, b, k) => {
    const s = a.s * Math.pow(b.s / a.s, k), u = Math.abs(b.s - a.s) < 1e-6 ? k : (s - a.s) / (b.s - a.s);
    const p = { s, tx: lerp(a.tx, b.tx, u), ty: lerp(a.ty, b.ty, u) };
    if (a.nx || a.ny || a.nz || b.nx || b.ny || b.nz) {
      p.nx = lerp(a.nx || 0, b.nx || 0, k);
      p.ny = lerp(a.ny || 0, b.ny || 0, k);
      p.nz = lerp(a.nz || 0, b.nz || 0, k);
    }
    return p;
  };
  var KAM_PODEZD = 0.15;
  var KAM_PUT = 1.1;
  var KAM_NAEZD = 0.045;
  var KAM_NAEZD_S = 2.5;
  var KAM_SLED = 0.22;
  var KAM_SLED_MAX = 120;
  var SLED_OKNO = 0.34;
  var SLED_N = 40;
  var DERZH_POLE = 0.08;
  var DERZH_OKNO = 0.2;
  var DERZH_N = 20;
  var SER = { x: 540, y: 960 };
  var naezd = (p, z, c = SER) => ({ ...p, s: p.s * z, tx: c.x - z * (c.x - p.tx), ty: c.y - z * (c.y - p.ty) });
  var kamOsnova = (o, t, c = SER, nz = KAM_NAEZD) => {
    var _a;
    let p = o[0].p, s0 = 0;
    for (let i = 1; i < o.length; i++) {
      const pos = (_a = o[i - 1].posle) != null ? _a : 0.08, konec = Math.max(o[i].at - KAM_PODEZD, o[i - 1].at + pos + 0.12), nachalo = Math.max(o[i - 1].at + pos, konec - KAM_PUT);
      const tut = (tt) => naezd(p, 1 + nz * clamp(tt - s0, 0, KAM_NAEZD_S), c);
      if (t <= nachalo) return tut(t);
      if (t < konec) return mixP(tut(nachalo), o[i].p, eio(seg(t, nachalo, konec)));
      p = o[i].p;
      s0 = konec;
    }
    return naezd(p, 1 + nz * clamp(t - s0, 0, KAM_NAEZD_S), c);
  };
  var ves = (k) => Math.min(k, 1 - k) + 0.02;
  var kamSled = (o, t, cel, c, nz = KAM_NAEZD) => {
    const b = kamOsnova(o, t, c, nz);
    if (!cel) return b;
    let dx = 0, dy = 0, W2 = 0;
    for (let i = 0; i <= SLED_N; i++) {
      const k = i / SLED_N, w = ves(k), tt = Math.max(0, t - k * SLED_OKNO), q3 = kamOsnova(o, tt, c, nz), g = cel(tt);
      dx += w * (q3.tx + q3.s * g.x - c.x);
      dy += w * (q3.ty + q3.s * g.y - c.y);
      W2 += w;
    }
    const m = (v) => KAM_SLED_MAX * Math.tanh(KAM_SLED * v / W2 / KAM_SLED_MAX);
    return { ...b, tx: b.tx - m(dx), ty: b.ty - m(dy) };
  };
  var nuzhno = (p, r, pole) => {
    const mx = pole * 1080, my = pole * 1920 * 0.5625, W2 = 1080 - 2 * mx, H = 1920 - 2 * my;
    const z = Math.min(1, W2 / Math.max(1, p.s * r.w), H / Math.max(1, p.s * r.h)), q3 = naezd(p, z), x0 = q3.tx + q3.s * r.x, y0 = q3.ty + q3.s * r.y, x1 = x0 + q3.s * r.w, y1 = y0 + q3.s * r.h;
    return { lz: Math.log(z), dx: x0 < mx ? mx - x0 : x1 > 1080 - mx ? 1080 - mx - x1 : 0, dy: y0 < my ? my - y0 : y1 > 1920 - my ? 1920 - my - y1 : 0 };
  };
  var popravit = (p, lz, dx, dy) => {
    const q3 = naezd(p, Math.exp(lz));
    return { ...q3, tx: q3.tx + dx, ty: q3.ty + dy };
  };
  var kameraZhivaya = (ostanovki, t, cel, op = SER) => {
    const o = ostanovki.slice().sort((a, b) => a.at - b.at);
    if (!o.length) return { s: 1, tx: 0, ty: 0 };
    const opc = "x" in op ? { centr: op } : op, c = opc.centr || SER, derzhat = opc.derzhat;
    const nz = opc.naezd === false ? 0 : KAM_NAEZD, cam = kamSled(o, t, cel, c, nz);
    if (!derzhat) return cam;
    let lz = 0, dx = 0, dy = 0, W2 = 0;
    for (let i = 0; i <= DERZH_N; i++) {
      const k = i / DERZH_N, w = ves(k), tt = t + (k - 0.5) * 2 * DERZH_OKNO, r = tt >= 0 ? derzhat(tt) : null;
      W2 += w;
      if (!r) continue;
      const n = nuzhno(kamSled(o, Math.max(0, tt), cel, c, nz), r, DERZH_POLE);
      lz += w * n.lz;
      dx += w * n.dx;
      dy += w * n.dy;
    }
    return popravit(cam, lz / W2, dx / W2, dy / W2);
  };
  var vKadr = (p, r, k) => {
    const s = Math.max(1080 / r.w, 1920 / r.h), q3 = { s, tx: 540 - s * (r.x + r.w / 2), ty: 960 - s * (r.y + r.h / 2) };
    return k <= 0 ? p : k >= 1 ? q3 : mixP(p, q3, k);
  };
  var toKadr = (p, r) => ({ x: p.tx + p.s * r.x, y: p.ty + p.s * r.y, w: p.s * r.w, h: p.s * r.h });
  var q = (v) => Math.round(v * 100) / 100 || 0;
  var NAKL_POLE = 260;
  var NAKL_GLUB = 1700;
  var naklHTML = (a, vnutri) => `<div class="ob-nakl" data-a="${a}"><div class="ob-nakl-in">${vnutri}</div></div>`;
  var setNaklon = (el, p, c = SER) => {
    const nx = p.nx || 0, ny = p.ny || 0, nz = p.nz || 0;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 0.01) {
      el.style.transform = "";
      return;
    }
    el.style.transformOrigin = `${q(c.x + NAKL_POLE)}px ${q(c.y + NAKL_POLE)}px`;
    el.style.transform = `perspective(${NAKL_GLUB}px) rotateX(${q(nx)}deg) rotateY(${q(ny)}deg) rotateZ(${q(nz)}deg)`;
    const rod = el.parentNode, sled = el.nextSibling;
    if (rod) {
      rod.removeChild(el);
      rod.insertBefore(el, sled);
    }
  };
  var vidno = (el, v) => {
    el.style.opacity = String(q(v));
    el.style.visibility = v <= 1e-3 ? "hidden" : "";
  };
  var setPos = (el, p) => {
    el.dataset.kam = "1";
    el.style.transform = `translate(${q(p.tx)}px,${q(p.ty)}px) scale(${Math.round(p.s * 1e5) / 1e5})`;
  };
  var OB_CSS = `
.ob-nakl{position:absolute;left:-${NAKL_POLE}px;top:-${NAKL_POLE}px;width:${1080 + 2 * NAKL_POLE}px;height:${1920 + 2 * NAKL_POLE}px;overflow:hidden}
.ob-nakl-in{position:absolute;left:${NAKL_POLE}px;top:${NAKL_POLE}px;width:1080px;height:1920px}
.ob-reel{position:absolute;left:0;top:0;overflow:hidden;background:#000;transform-origin:0 0}
.ob-reel .ob-slot{position:absolute;overflow:hidden}
.ob-reel .ob-dl{position:absolute;right:10px;bottom:8px;font:600 22px -apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);white-space:nowrap}
.ob-cur{position:absolute;left:0;top:0;transform-origin:0 0;z-index:90}
.ob-cur svg{position:absolute;left:0;top:0}
.ob-cur .ob-pill{position:absolute;left:54px;top:62px;height:58px;padding:0 24px;border-radius:29px;background:#2A1D14;color:#F6EEDC;
 font:500 34px/58px stolz,-apple-system,system-ui,sans-serif;white-space:nowrap;box-shadow:0 6px 18px rgba(20,12,6,.3)}
`;
  var reelHTML = (a = "reel") => `<div class="ob-reel" data-a="${a}"><div class="ob-slot" data-a="slot"></div><div class="ob-dl" data-a="dl"></div></div>`;
  var curHTML = (a, kto) => `<div class="ob-cur" data-a="${a}"><svg width="64" height="78" viewBox="0 0 30 40"><path d="M3 2 L3 31 L10 24.5 L14.8 35.5 L19.6 33.4 L14.9 22.8 L24 22.8 Z" fill="#2A1D14" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg><div class="ob-pill">${kto}</div></div>`;
  var setReel = (el, slot, r, rad = 0, shadow = 0) => {
    const x0 = Math.floor(r.x + 1e-3), y0 = Math.floor(r.y + 1e-3), rw = Math.max(1, Math.ceil(r.x + r.w - 1e-3) - x0), rh = Math.max(1, Math.ceil(r.y + r.h - 1e-3) - y0);
    el.style.transform = `translate(${x0}px,${y0}px)`;
    el.style.width = rw + "px";
    el.style.height = rh + "px";
    el.style.borderRadius = Math.max(0, q(rad)) + "px";
    el.style.boxShadow = shadow > 0.01 ? `0 ${q(24 * shadow)}px ${q(60 * shadow)}px rgba(20,12,6,${q(0.35 * shadow)})` : "none";
    const w = Math.max(rw, rh * 9 / 16), h = w * 16 / 9;
    if (r.w >= 1079.99 && r.h >= 1919.99) {
      slot.style.left = "0px";
      slot.style.top = "0px";
      slot.style.width = "1080px";
      slot.style.height = "1920px";
      return;
    }
    slot.style.left = q((rw - w) / 2) + "px";
    slot.style.top = q((rh - h) / 2) + "px";
    slot.style.width = q(w) + "px";
    slot.style.height = q(h) + "px";
  };
  var setCur = (el, x, y, op, press = 0) => {
    el.style.transform = `translate(${q(x)}px,${q(y)}px) scale(${q(1 - 0.08 * press)})`;
    el.style.opacity = String(q(op));
  };
  var duga = (ax, ay, bx, by, k) => {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, b = Math.sin(k * Math.PI) * len * 0.1;
    return [lerp(ax, bx, k) - dy / len * b, lerp(ay, by, k) + dx / len * b];
  };

  // ../../../reels-system/scene-library/shared/obolochki/iphone_korpus.ts
  var KORPUS_CSS = `
.ipf-ph{position:absolute;left:0;top:0;width:616px;height:1298px;transform-origin:0 0;border-radius:92px;background:#1f1b18;
 box-shadow:0 34px 66px rgba(20,12,6,.3);font-family:-apple-system,"SF Pro Display","SF Pro Text",system-ui,sans-serif}
.ipf-ph *{box-sizing:border-box;margin:0;padding:0}
.ipf-ph .ipf-btn{position:absolute;width:8px;border-radius:4px;background:#1f1b18}
.ipf-scr{position:absolute;left:15px;top:15px;width:586px;height:1268px;border-radius:78px;overflow:hidden;background:#fff;color:#111}
.ipf-ph.ipf-dark .ipf-scr{background:#000;color:#fff}
.ipf-isl{position:absolute;left:207px;top:18px;width:172px;height:50px;border-radius:25px;background:#000;z-index:5}
.ipf-ph.ipf-dark .ipf-isl{background:#0c0c0d}`;
  var korpusHTML = (a, ekran, ostrov = true) => `<div class="ipf-ph" data-a="${a}">
 <div class="ipf-btn" style="left:-6px;top:290px;height:92px"></div><div class="ipf-btn" style="right:-6px;top:360px;height:150px"></div>
 <div class="ipf-scr">${ostrov ? '<div class="ipf-isl"></div>' : ""}${ekran}</div></div>`;

  // ../../../reels-system/scene-library/shared/obolochki/iphone_foto.ts
  var IP = { w: 616, h: 1298, cols: 3, rows: 5, gx: 15, gy: 215, cell: 193.33, gap: 3, clock: { x: 96, y: 56 }, barY: 1298 - 15 - 26 - 94 };
  var ipCell = (i) => ({ x: IP.gx + i % IP.cols * (IP.cell + IP.gap), y: IP.gy + Math.floor(i / IP.cols) * (IP.cell + IP.gap), w: IP.cell, h: IP.cell });
  var IP_CSS = `${KORPUS_CSS}
.ipf-time{position:absolute;left:56px;top:24px;font-size:30px;font-weight:600;letter-spacing:-.5px;transform-origin:20% 60%;white-space:nowrap}
.ipf-moon{position:absolute;left:138px;top:27px;width:26px;height:26px}
.ipf-st{position:absolute;right:44px;top:30px;display:flex;gap:8px;align-items:center}
.ipf-st i{display:block;width:5px;border-radius:2px;background:currentColor}
.ipf-st b{display:block;width:44px;height:21px;border-radius:7px;border:2px solid currentColor;position:relative;opacity:.9}
.ipf-st b:after{content:"";position:absolute;left:2px;top:2px;bottom:2px;right:6px;border-radius:3px;background:currentColor}
.ipf-ttl{position:absolute;left:26px;top:88px;font-size:50px;font-weight:700;letter-spacing:-1px;white-space:nowrap}
.ipf-cnt{position:absolute;left:27px;top:150px;font-size:23px;font-weight:600;color:#8e8e93;white-space:nowrap}
.ipf-sel{position:absolute;right:24px;top:96px;height:46px;padding:0 20px;border-radius:23px;background:#f0f0f3;font-size:24px;font-weight:600;line-height:46px}
.ipf-ph.ipf-dark .ipf-sel{background:#1c1c1e}
.ipf-cell{position:absolute;background:#d9d9de center/cover no-repeat;overflow:hidden}
.ipf-ph.ipf-dark .ipf-cell{background-color:#1c1c1e}
.ipf-cell span{position:absolute;right:8px;bottom:6px;font-size:19px;font-weight:600;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.ipf-bar{position:absolute;left:26px;bottom:26px;width:416px;height:94px;border-radius:47px;background:rgba(246,246,248,.9);box-shadow:0 8px 28px rgba(0,0,0,.16);display:flex;z-index:6}
.ipf-ph.ipf-dark .ipf-bar,.ipf-ph.ipf-dark .ipf-srch{background:rgba(44,44,46,.92)}
.ipf-bar div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:16px;font-weight:600}
.ipf-bar div.ipf-on{margin:6px;border-radius:41px;background:rgba(120,120,128,.2)}
.ipf-srch{position:absolute;right:26px;bottom:26px;width:94px;height:94px;border-radius:47px;background:rgba(246,246,248,.9);box-shadow:0 8px 28px rgba(0,0,0,.16);display:flex;align-items:center;justify-content:center;z-index:6}
`;
  var ic = (d) => `<svg width="34" height="30" viewBox="0 0 34 30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  var ipHTML = (a = "ph") => korpusHTML(a, `<div class="ipf-time" data-a="${a}-time"></div>
  <svg class="ipf-moon" data-a="${a}-moon" viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>
  <div class="ipf-st"><div style="display:flex;gap:3px;align-items:flex-end"><i style="height:8px"></i><i style="height:12px"></i><i style="height:16px"></i><i style="height:20px"></i></div><b></b></div>
  <div class="ipf-ttl" data-a="${a}-ttl"></div><div class="ipf-cnt" data-a="${a}-cnt"></div><div class="ipf-sel">\u0412\u044B\u0431\u0440\u0430\u0442\u044C</div>
  <div data-a="${a}-grid"></div>
  <div class="ipf-bar" data-panel data-a="${a}-bar"><div class="ipf-on">${ic('<rect x="3" y="4" width="28" height="22" rx="5"/><path d="M4 22l8-8 6 6 4-4 8 7"/>')}\u041C\u0435\u0434\u0438\u0430\u0442\u0435\u043A\u0430</div><div>${ic('<rect x="6" y="3" width="9" height="10" rx="2.5"/><rect x="19" y="3" width="9" height="10" rx="2.5"/><rect x="6" y="17" width="9" height="10" rx="2.5"/><rect x="19" y="17" width="9" height="10" rx="2.5"/>')}\u041A\u043E\u043B\u043B\u0435\u043A\u0446\u0438\u0438</div></div>
  <div class="ipf-srch" data-panel>${ic('<circle cx="15" cy="13" r="9"/><path d="M22 20l7 7"/>')}</div>
`);
  var ipFill = (root, a, o) => {
    const $ = (n) => root.querySelector(`[data-a="${n}"]`);
    $(a).classList.toggle("ipf-dark", !!o.dark);
    $(a + "-time").textContent = o.time;
    $(a + "-moon").style.display = o.moon ? "block" : "none";
    $(a + "-ttl").textContent = o.title || "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435";
    $(a + "-cnt").textContent = o.count || "1 284 \u043E\u0431\u044A\u0435\u043A\u0442\u0430";
    let h = "", k = 0;
    for (let i = 0; i < IP.cols * IP.rows; i++) {
      const c = ipCell(i), img = i === o.pusto || !o.photos.length ? "" : `background-image:url('${o.photos[k++ % o.photos.length]}')`;
      h += `<div class="ipf-cell" data-a="${a}-c${i}" style="left:${c.x - 15}px;top:${c.y - 15}px;width:${c.w}px;height:${c.h}px;${img}">${o.dl && o.dl[i] ? `<span>${o.dl[i]}</span>` : ""}</div>`;
    }
    $(a + "-grid").innerHTML = h;
  };

  // ../../../reels-system/scene-library/zagotovki/sam-montiruet/anim.ts
  var MAC_X = 40;
  var MAC_Y = 40;
  var SW = 1470;
  var SH = 893;
  var BOK = 200;
  var VERH = 115;
  var KP = (SH - VERH) / 900;
  var SX = MAC_X + 24;
  var SY = MAC_Y + 24;
  var W = (u, v) => ({ x: SX + BOK + u * KP, y: SY + VERH + v * KP });
  var WR = (r) => {
    const a = W(r.x, r.y);
    return { x: a.x, y: a.y, w: r.w * KP, h: r.h * KP };
  };
  var PV = { x: 318, y: 57, w: 393, h: 393 * 16 / 9 };
  var PLAY = { u: 27, v: 784 };
  var X0 = 50;
  var X1 = 1010;
  var Y_SUB = 841;
  var Y_T = 853;
  var Y_MU = 874;
  var PAUZY = [[96, 150], [330, 378], [560, 632], [820, 858]];
  var XE = X1 - PAUZY.reduce((a, p) => a + p[1] - p[0], 0);
  var TB = [
    { x: 56, w: 56, t: "\u0422\u0435\u043A\u0441\u0442 \u0441\u0432\u2026" },
    { x: 116, w: 110, t: "\u041E\u043A\u043D\u043E" },
    { x: 300, w: 46, t: "\u0422\u0435\u043A\u0441\u0442 \u2026" },
    { x: 350, w: 72, t: "\u041F\u0438\u043B\u044E\u043B\u0438" },
    { x: 440, w: 46, t: "\u0422\u0435\u043A\u0441\u0442 \u0441\u2026" },
    { x: 520, w: 36, t: "\u041F\u0438\u043B\u2026" },
    { x: 660, w: 46, t: "\u0422\u0435\u043A\u0441\u0442 \u0441\u2026" },
    { x: 712, w: 54, t: "\u041F\u0438\u043B\u044E\u043B\u0438" }
  ];
  var SL0 = 1046;
  var SL1 = 1453;
  var Y_GM = 270;
  var Y_GZ = 332;
  var Y_ADD = 756;
  var Y_LIST = 784;
  var ROW = 23;
  var KARTA = { x: 168, y: 222, w: 561, h: 273 };
  var B_GOT = { u: 347, v: 189 };
  var B_MON = { u: 604, v: 189 };
  var TAB_MON = { u: 530, v: 189 };
  var OCH_BTN = { u: 46, v: 26 };
  var REN_BTN = { u: 1411, v: 26 };
  var REN_NOCH = { u: 1235, v: 150 };
  var LUNA = { u: 1232, v: 26 };
  var TAB1 = { x: 167, y: 172, w: 247, h: 34 };
  var TAB2 = { x: 414, y: 172, w: 247, h: 34 };
  var SPIS = { x: 166, y: 220, w: 1138, h: 560 };
  var MENU = { x: 1140, y: 48, w: 321, h: 151 };
  var PIL = { u: 1300, v: 57 };
  var BTN_AKC = { u: 1111, v: 151 };
  var BTN_TXT = { u: 1249, v: 151 };
  var PH_X = MAC_X - 420 - IP.w;
  var PH_Y = MAC_Y + (SH + 48) / 2 - IP.h / 2;
  var Z_YACH = 4;
  var Z_SHIR = 1.14 * 1.18;
  var Z_PODYOM = 0.25;
  var Z_DUGA = 0.15;
  var Z_TEN = 0.75;
  var Z_TEL_VYS = 1450;
  var Z_MAC_SHIR = 1700;
  var Z_VERH = 320;
  var Z_N_TEL = [9, 13, -0.9];
  var Z_N_MAC = [7, -12, 0.8];
  var Z_DO = 1.2;
  var Z_OTEZD = 0.5;
  var Z_RUKA = 0.69;
  var Z_VZLET = 0.28;
  var Z_POSADKA = 1.46;
  var Z_RAST = 0.55;
  var Z_DO_MIN = 0.8;
  var Z_SAM = 1.3;
  var V_KLIK = 0.12;
  var V_VZLET = 0.15;
  var V_POSADKA = 1.5;
  var V_PODYOM = 0.25;
  var V_KVADRAT = [0.35, 0.75];
  var V_PRYG = 0.5;
  var V_VLET = 0.45;
  var V_KACH = 0.8;
  var V_KONEC = IP.cols * (IP.rows - 1) - 1;
  var DOZ = 0.6;
  var ZAPOLNYAYUT = ["sub", "anim", "muz", "zvuki"];
  var DELA = ["zabral", "rez", "sub", "vybor", "muz", "gromk", "gromk_zv", "anim", "zvuki", "ochered", "render", "vernul"];
  var HOD = { zabral: 1, rez: 1.3, sub: 1.5, vybor: 0.9, muz: 1.2, gromk: 0.9, gromk_zv: 0.9, anim: 2, zvuki: 1.2, ochered: 1, render: 0.9, vernul: 1 };
  var K_MIN = 0.55;
  var K_SLOVO = 0.2;
  var MEZHDU = 0.6;
  var MESTO = { zabral: "tel", rez: "shkala", sub: "shkala", muz: "shkala", zvuki: "shkala", anim: "elm", vybor: "zvuk", gromk: "zvuk", gromk_zv: "zvuk", ochered: "och", render: "ren", vernul: "tel2" };
  var GRUPPA_SHAG = 0.35;
  var VKL = { zabral: "", rez: "skl", sub: "txt", vybor: "zvk", muz: "zvk", gromk: "zvk", gromk_zv: "zvk", anim: "elm", zvuki: "zvk", ochered: "", render: "", vernul: "" };
  var VKLADKI = ["skl", "txt", "zvk", "elm"];
  var PR = "sm";
  var SANS = `-apple-system,'SF Pro Text','Helvetica Neue',system-ui,sans-serif`;
  var CSS = `${OB_CSS}${IP_CSS}
.${PR}-stage{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;background:#F6EEDC}
.${PR}-world{position:absolute;left:0;top:0;width:1700px;height:1100px;transform-origin:0 0}
.${PR}-mac{position:absolute;left:${MAC_X}px;top:${MAC_Y}px;width:${SW + 48}px;height:${SH + 48}px}
.${PR}-shad{position:absolute;left:-40px;top:${SH + 56}px;width:${SW + 128}px;height:80px;border-radius:50%;background:radial-gradient(closest-side,rgba(35,23,16,.3),rgba(35,23,16,0))}
.${PR}-base{position:absolute;left:-60px;top:${SH + 46}px;width:${SW + 168}px;height:30px;border-radius:2px 2px 30px 30px;background:linear-gradient(180deg,#e4e5e8 0%,#cfd1d5 55%,#a9acb2 100%)}
.${PR}-base i{position:absolute;left:${(SW + 168) / 2 - 80}px;top:0;width:160px;height:11px;border-radius:0 0 11px 11px;background:#b3b6bb}
.${PR}-lid{position:absolute;left:0;top:0;width:${SW + 48}px;height:${SH + 48}px;border-radius:44px 44px 12px 12px;background:#0d0d0f;box-shadow:inset 0 0 0 3px #3a3b40,0 26px 54px rgba(20,12,6,.26)}
.${PR}-scr{position:absolute;left:24px;top:24px;width:${SW}px;height:${SH}px;overflow:hidden;border-radius:10px;background:#0b0a09;font-family:${SANS}}
.${PR}-scr>div{position:absolute}
.${PR}-r{background-size:1024px 666px;background-repeat:no-repeat}
.${PR}-url{border-radius:13px 0 0 13px;background:#f3f3f3;color:#1f1f1f;font-size:15.5px;line-height:26.5px;text-align:center;letter-spacing:.2px}
.${PR}-cont{left:${BOK}px;top:${VERH}px;width:${SW - BOK}px;height:${SH - VERH}px;overflow:hidden;background:#0b0a09}
.${PR}-pg{position:absolute;left:0;top:0;width:1470px;height:900px;transform-origin:0 0;transform:scale(${KP});color:#ede6d8;font-family:${SANS}}
.${PR}-pg *{position:absolute;box-sizing:border-box}
.${PR}-lay{left:0;top:0;width:1470px;height:900px;background:center/100% 100% no-repeat}
.${PR}-tl{left:0;top:821px;width:1030px;height:79px;background:#191715;overflow:hidden}
.${PR}-ic{left:14px;width:16px;text-align:center;color:#6b645b;font-size:11px;line-height:12px}
.${PR}-sh{top:${Y_SUB - 6}px;height:12px;border-radius:2px;background:repeating-linear-gradient(-45deg,rgba(224,120,74,.85) 0 2.5px,rgba(224,120,74,.18) 2.5px 5px);box-shadow:inset 0 0 0 1px rgba(224,120,74,.7);transform-origin:50% 50%}
.${PR}-sh i{position:absolute;left:3px;right:3px;top:5.5px;height:1px;background:rgba(255,226,206,.7)}
.${PR}-vw{width:1.6px;border-radius:1px;background:rgba(237,230,216,.42)}
.${PR}-rz{top:${Y_SUB - 15}px;width:1.6px;height:30px;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.9),0 0 14px rgba(255,255,255,.5)}
.${PR}-jf{top:${Y_SUB - 9}px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,244,226,.95),rgba(255,244,226,0))}
.${PR}-kus{top:0;left:0;height:900px}
.${PR}-dt{top:${Y_SUB - 6.5}px;height:13px;padding:0 4px;border-radius:3.5px;background:#2a2622;box-shadow:inset 0 0 0 1px #3b3631;color:#ede6d8;font-size:8px;line-height:13px;white-space:nowrap;overflow:hidden;transform-origin:50% 100%}
.${PR}-dt.on{background:#e9dcc2;box-shadow:none;color:#191715}
.${PR}-kar{top:${Y_SUB - 12}px;width:2px;height:24px;border-radius:1px;background:#e9dcc2;box-shadow:0 0 8px rgba(233,220,194,.9)}
.${PR}-tb{top:${Y_T}px;height:17px;padding:0 5px;border-radius:4px;background:#6a5a46;color:#ede6d8;font-size:9px;line-height:17px;white-space:nowrap;overflow:hidden}
.${PR}-mu{top:${Y_MU}px;left:${X0}px;width:${X1 - X0}px;height:17px;border-radius:4px;background:rgba(121,169,143,.16);transform-origin:50% 100%}
.${PR}-mb{bottom:1px;width:3px;border-radius:1px;background:#79a98f}
.${PR}-mc{top:${Y_MU + 2.5}px;left:${X0 + 4}px;height:12px;padding:0 5px;border-radius:3px;background:rgba(0,0,0,.45);color:#d7eadf;font-size:8.5px;line-height:12px;white-space:nowrap}
.${PR}-zv{top:${Y_MU - 5}px;width:9px;height:9px;background:#f3ead6;transform:rotate(45deg);border-radius:1.5px;box-shadow:0 0 6px rgba(243,234,214,.6)}
.${PR}-rp{top:${Y_MU - 9}px;width:18px;height:18px;margin-left:-4.5px;border-radius:50%;box-shadow:0 0 0 1.4px rgba(243,234,214,.85)}
.${PR}-ph{top:821px;left:${X0}px;width:1.5px;height:79px;background:#ede6d8}
.${PR}-pan{background:#191715}
.${PR}-trk{height:3px;border-radius:2px;background:#383632}
.${PR}-fil{height:3px;border-radius:2px;background:#e9dcc2}
.${PR}-knb{width:18px;height:18px;border-radius:50%;background:#e9dcc2;box-shadow:0 1px 3px rgba(0,0,0,.5)}
.${PR}-pct{width:60px;text-align:right;color:#9c9387;font-size:12.5px;line-height:16px}
.${PR}-ttl{left:1100px;top:470px;width:258px;height:21px;background:#2a2622;color:#ede6d8;font-size:13.5px;line-height:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.${PR}-lst{left:${SL0}px;top:${Y_LIST}px;width:${SL1 - SL0}px;border-radius:10px;background:#211e1b;box-shadow:0 0 0 1px #393530,0 14px 30px rgba(0,0,0,.55);overflow:hidden}
.${PR}-row{left:0;width:100%;height:${ROW}px;padding:0 12px;color:#ede6d8;font-size:12px;line-height:${ROW}px;white-space:nowrap}
.${PR}-row i{font-style:normal;color:#79a98f;margin-right:8px}
.${PR}-hl{left:0;width:100%;height:${ROW}px;background:#393530}
.${PR}-glow{border-radius:14px;box-shadow:0 0 0 2.5px #e9dcc2,0 0 26px rgba(233,220,194,.45)}
.${PR}-bdg{width:19px;height:19px;border-radius:50%;font-size:11.5px;font-weight:700;line-height:19px;text-align:center}
.${PR}-pil{left:0;top:0;transform-origin:12px 10px;box-shadow:0 6px 16px rgba(0,0,0,.45);height:20px;padding:0 9px 0 24px;border-radius:10px;background:#2a2622;box-shadow:inset 0 0 0 1px #48423b;color:#e9dcc2;font-size:10.5px;line-height:20px;white-space:nowrap}
.${PR}-sum{left:0;top:0;width:1470px;height:900px;pointer-events:none}
.${PR}-zvz{width:4px;height:4px;border-radius:50%;background:#fff6e4;box-shadow:0 0 6px rgba(255,246,228,.9)}
.${PR}-tab{border-radius:8px;background:#211e1b;box-shadow:inset 0 0 0 1px #322e2a}
.${PR}-chip{height:26px;padding:0 11px 0 28px;border-radius:13px;background:#2a2622;box-shadow:inset 0 0 0 1px #4a443c;color:#e9dcc2;font-size:12px;line-height:26px;white-space:nowrap}
.${PR}-lun{border-radius:50%;background:radial-gradient(closest-side,rgba(233,220,194,.55),rgba(233,220,194,0))}
.${PR}-fx{border-radius:22px;background:rgba(246,238,220,.2);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);backdrop-filter:blur(6px)}
.${PR}-phw{position:absolute;left:${PH_X}px;top:${PH_Y}px}
.${PR}-plr0{background:#000;border-radius:6px;z-index:3}
.${PR}-zflash{border-radius:8px;box-shadow:0 0 0 3px rgba(246,238,220,.95),0 0 26px rgba(246,238,220,.8);z-index:4}
.${PR}-zat{top:${Y_SUB - 16}px;left:${X0 - 4}px;width:${X1 - X0 + 8}px;height:32px;background:#191715;transform-origin:100% 50%}
.${PR}-vfl{box-shadow:0 0 0 3px rgba(255,255,255,.95),0 0 22px rgba(255,255,255,.85);pointer-events:none}
.${PR}-psub{position:absolute;left:0;top:0;text-align:center;color:#fff;font-weight:700;font-family:stolz,${SANS};text-shadow:0 2px 10px rgba(0,0,0,.65);white-space:nowrap;transform-origin:50% 50%}
`;
  var q2 = (v) => Math.round(v * 100) / 100 || 0;
  var LUNA_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" style="position:absolute;left:8px;top:4px"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#e9dcc2"/></svg>`;
  var ramkaHTML = (src) => {
    const c = (x, y, w, h, fx, fy) => `<div class="${PR}-r" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${src ? `background-image:url('${src}');` : ""}background-position:${-fx}px ${-fy}px"></div>`;
    return `<div style="left:0;top:0;width:${SW}px;height:26px;background:#000"></div>
${c(0, 26, BOK, 529, 0, 26)}<div style="left:0;top:555px;width:${BOK}px;height:${SH - 111 - 555}px;background:#edecec;box-shadow:inset -1px 0 0 #d5d4d4"></div>${c(0, SH - 111, BOK, 111, 0, 555)}
<div style="left:${BOK}px;top:26px;width:${SW - BOK}px;height:89px;background:#fff;box-shadow:inset 0 -1px 0 #e5e5e5"></div>
${c(BOK, 26, 220, 44, 200, 26)}${c(SW - 224, 26, 224, 44, 800, 26)}
<div style="left:${BOK}px;top:70px;width:${SW - BOK}px;height:1px;background:#e5e5e5"></div>
${c(BOK, 71, 106, 43, 200, 71)}<div class="${PR}-url" style="left:306px;top:80px;width:${SW - 74 - 306}px;height:26.5px">localhost:8790</div>${c(SW - 74, 71, 74, 43, 950, 71)}`;
  };
  function make(root, data) {
    const dana = (data.dela || []).filter((d) => DELA.includes(d));
    const sredi = dana.filter((d) => d !== "zabral" && d !== "vernul");
    const dela = [...dana.includes("zabral") ? ["zabral"] : [], ...sredi, ...dana.includes("vernul") ? ["vernul"] : []];
    const est = (d) => dela.includes(d);
    const zab = est("zabral"), vern = est("vernul"), dalshe = zab && sredi.length > 0;
    const doz = dalshe && ZAPOLNYAYUT.some((d) => !est(d));
    const slova = (data.words || []).slice(0, 10);
    const slovaSub = (data.words && data.words.length ? data.words : ["\u0441\u043B\u043E\u0432\u043E"]).map((w) => String(w).toLowerCase());
    const music = (data.music || "\u043C\u0443\u0437\u044B\u043A\u0430").replace(/\.(mp3|m4a|wav)$/i, "");
    const treki = (data.treki && data.treki.length ? data.treki : ["Chill Hazy", "Lofi Warm", music, "Flashing Lights"]).slice(0, 5);
    if (!treki.includes(music)) treki[Math.min(2, treki.length - 1)] = music;
    const iTrek = treki.indexOf(music);
    const gm = data.gm || [62, 20], gz = data.gz || [100, 52];
    const img = (k) => data[k] ? `background-image:url('${data[k]}')` : "background:#141210";
    let tl = `<div class="${PR}-tl"></div><div class="${PR}-ic" style="top:${Y_SUB - 6}px">\u2261</div><div class="${PR}-ic" style="top:${Y_T + 2}px">T</div><div class="${PR}-ic" style="top:${Y_MU + 2}px">\u266A</div>`;
    PAUZY.forEach((p, i) => {
      tl += `<div class="${PR}-sh" data-a="sh${i}" style="left:${p[0]}px;width:${p[1] - p[0]}px"><i></i></div>`;
    });
    const kuski = [];
    let a0 = X0;
    PAUZY.forEach((p) => {
      kuski.push([a0, p[0]]);
      a0 = p[1];
    });
    kuski.push([a0, X1]);
    let nd = 0;
    kuski.forEach((k, i) => {
      tl += `<div class="${PR}-kus" data-a="kus${i}">`;
      for (let x = k[0] + 1.5; x < k[1] - 1; x += 3) {
        const h = 3 + 8 * Math.abs(Math.sin(x * 0.37) * Math.cos(x * 0.113) + 0.3 * Math.sin(x * 0.051));
        tl += `<div class="${PR}-vw" style="left:${q2(x)}px;top:${q2(Y_SUB - Math.min(11, h) / 2)}px;height:${q2(Math.min(11, h))}px"></div>`;
      }
      for (let x = k[0] + 2; x < k[1] - 12; nd++) {
        const sl = slovaSub[nd % slovaSub.length], w = Math.min(k[1] - 2 - x, 8 + sl.length * 4.3);
        tl += `<div class="${PR}-dt" data-a="dt${nd}" data-x="${x}" data-k="${i}" style="left:${x}px;width:${q2(w)}px">${sl}</div>`;
        x += w + 2.5;
      }
      tl += `</div>`;
    });
    if (zab) tl += `<div class="${PR}-zat" data-a="zat"></div>`;
    PAUZY.forEach((p, i) => {
      tl += `<div class="${PR}-rz" data-a="rz${i}a"></div><div class="${PR}-rz" data-a="rz${i}b"></div><div class="${PR}-jf" data-a="jf${i}"></div>`;
    });
    TB.forEach((b, i) => {
      tl += `<div class="${PR}-tb" data-a="tb${i}" style="left:${b.x}px;width:${b.w}px">${b.t}</div>`;
    });
    tl += `<div class="${PR}-mu" data-a="mu">`;
    const NB = 150;
    for (let i = 0; i < NB; i++) {
      const h = 3 + 9 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37) + 0.35 * Math.sin(i * 0.11));
      tl += `<div class="${PR}-mb" style="left:${q2(i * (X1 - X0) / NB)}px;height:${q2(Math.min(14, h))}px"></div>`;
    }
    tl += `</div><div class="${PR}-mc" data-a="mc">\u266A ${music}</div>`;
    TB.forEach((b, i) => {
      tl += `<div class="${PR}-rp" data-a="rp${i}" style="left:${b.x + 2}px"></div><div class="${PR}-zv" data-a="zv${i}" style="left:${b.x + 2}px"></div>`;
    });
    tl += `<div class="${PR}-ph" data-a="ph"></div><div class="${PR}-kar" data-a="kar"></div>`;
    const polzunok = (a, y) => `<div class="${PR}-pan" style="left:${SL0 - 10}px;top:${y - 12}px;width:${SL1 - SL0 + 20}px;height:24px"></div>
<div class="${PR}-pan" style="left:${SL1 - 70}px;top:${y - 34}px;width:72px;height:18px"></div><div class="${PR}-pct" data-a="${a}p" style="left:${SL1 - 60}px;top:${y - 34}px"></div>
<div class="${PR}-trk" style="left:${SL0}px;top:${y - 1.5}px;width:${SL1 - SL0}px"></div><div class="${PR}-fil" data-a="${a}f" style="left:${SL0}px;top:${y - 1.5}px"></div><div class="${PR}-knb" data-a="${a}k" style="top:${y - 9}px"></div>`;
    let lst = "";
    treki.forEach((tr, i) => {
      lst += `<div class="${PR}-row" style="top:${i * ROW}px"><i>\u266A</i>${tr}</div>`;
    });
    const zvk = `${polzunok("gm", Y_GM)}${polzunok("gz", Y_GZ)}<div class="${PR}-ttl" data-a="ttl"></div>
<div class="${PR}-lst" data-a="lst" style="height:${treki.length * ROW}px"><div class="${PR}-hl" data-a="hl"></div>${lst}</div>`;
    const och = `<div style="left:${KARTA.x - 2}px;top:${KARTA.y - 2}px;width:${KARTA.w + 4}px;height:${KARTA.h + 4}px;background:#191715" data-a="kpust"></div>
<div class="${PR}-tab" data-a="tab2" style="left:${TAB2.x}px;top:${TAB2.y}px;width:${TAB2.w}px;height:${TAB2.h}px"></div>
<div data-a="tab1" style="left:${TAB1.x}px;top:${TAB1.y}px;width:${TAB1.w}px;height:${TAB1.h}px;border-radius:8px;background:rgba(42,38,34,.78)"></div>
<div data-a="tab2t" style="left:${TAB2.x}px;top:${TAB2.y}px;width:${2 * (TAB_MON.u - TAB2.x)}px;height:${TAB2.h}px;color:#ede6d8;font-size:14.5px;line-height:${TAB2.h}px;text-align:center">\u041E\u0447\u0435\u0440\u0435\u0434\u044C \u043C\u043E\u043D\u0442\u0430\u0436\u0430</div>
<div data-a="spis" style="left:${SPIS.x}px;top:${SPIS.y}px;width:${SPIS.w}px;height:${SPIS.h}px;background:#191715"></div>
<div class="${PR}-bdg" data-a="bgot" style="left:${B_GOT.u - 9.5}px;top:${B_GOT.v - 9.5}px;background:#e9dcc2;color:#191715">4</div>
<div class="${PR}-bdg" data-a="bmon" style="left:${B_MON.u - 9.5}px;top:${B_MON.v - 9.5}px;background:#393530;color:#ede6d8">0</div>
<div class="${PR}-chip" data-a="chip" style="left:${KARTA.x + 69}px;top:${KARTA.y + 196}px">${LUNA_SVG.replace("left:8px;top:4px", "left:10px;top:7px")}\u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438 \xB7 \u043D\u043E\u0447\u044C\u044E</div>
<div data-a="kop" style="left:${KARTA.x}px;top:${KARTA.y}px;width:${KARTA.w}px;height:${KARTA.h}px;border-radius:14px;overflow:hidden;transform-origin:0 0">
 <div class="${PR}-lay" style="left:${-KARTA.x}px;top:${-KARTA.y}px;${img("och")}"></div><div class="${PR}-glow" data-a="kgl" style="left:0;top:0;width:100%;height:100%"></div></div>`;
    const ren = `<div data-a="rhl" style="left:1142px;top:124px;width:318px;height:62px;border-radius:8px;background:rgba(233,220,194,.13)"></div>`;
    const menu = `<div data-a="menu" style="left:${MENU.x}px;top:${MENU.y}px;width:${MENU.w}px;height:${MENU.h}px;border-radius:10px;overflow:hidden;transform-origin:${REN_NOCH.u - MENU.x}px ${REN_NOCH.v - MENU.y}px">
 <div class="${PR}-lay" style="left:${-MENU.x}px;top:${-MENU.y}px;${img("ren")}"></div><div data-a="mhl" style="left:2px;top:76px;width:318px;height:62px;border-radius:8px;background:rgba(233,220,194,.16)"></div></div>`;
    let zvezdy = "";
    for (let i = 0; i < 18; i++) {
      const x = 40 + i * 397 % 1390, y = 60 + i * 211 % 330 + i % 3 * 40;
      zvezdy += `<div class="${PR}-zvz" data-a="zz${i}" style="left:${x}px;top:${y}px"></div>`;
    }
    const sum = `<div class="${PR}-sum" data-a="sum"></div>${zvezdy}<div class="${PR}-sum" data-a="zarya"></div>`;
    let pg = "";
    VKLADKI.forEach((k) => {
      pg += `<div class="${PR}-lay" data-a="L${k}" style="${img(k)}">${k === "zvk" ? zvk : ""}</div>`;
    });
    pg += `<div style="left:0;top:0;width:1470px;height:900px;z-index:3">${tl}</div>`;
    if (zab || vern) pg += `<div class="${PR}-plr0" style="left:${PV.x}px;top:${PV.y}px;width:${PV.w}px;height:${PV.h}px"></div>`;
    if (zab) pg += `<div class="${PR}-zflash" data-a="zfl" style="left:${PV.x - 2}px;top:${PV.y - 2}px;width:${PV.w + 4}px;height:${PV.h + 4}px"></div>`;
    pg += `<div class="${PR}-lay" data-a="Loch" style="${img("och")}">${och}</div><div class="${PR}-lay" data-a="Lren" style="${img("ren")}">${ren}</div>`;
    pg += `<div data-a="nebo" style="left:0;top:0;width:1470px;height:900px;z-index:5">${sum}</div>${menu}`;
    pg += `<div class="${PR}-lun" data-a="lun" style="left:${LUNA.u - 22}px;top:${LUNA.v - 22}px;width:44px;height:44px"></div>`;
    pg += `<div class="${PR}-pil" data-a="pil">${LUNA_SVG}\u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438 \u043D\u0430 \u043D\u043E\u0447\u044C</div>`;
    root.innerHTML = `<div class="${PR}-stage">${naklHTML("nakl", `<div class="${PR}-world" data-a="world">${zab || vern ? `<div class="${PR}-phw" data-a="phw">${ipHTML("tel")}</div>` : ""}
 <div class="${PR}-mac"><div class="${PR}-shad"></div><div class="${PR}-base"><i></i></div><div class="${PR}-lid"><div class="${PR}-scr">
  ${ramkaHTML(data.ramka)}<div class="${PR}-cont"><div class="${PR}-pg">${pg}</div></div>
 </div></div></div>${vern ? `<div class="${PR}-vfl" data-a="vfl" style="position:absolute"></div>` : ""}
</div>${reelHTML()}<div class="${PR}-fx" data-a="fx"></div><div class="${PR}-psub" data-a="psub"></div>${curHTML("cur", "Claude")}`)}</div>`;
    const $ = (a) => root.querySelector(`[data-a="${a}"]`);
    const $$ = (p) => Array.from(root.querySelectorAll(`[data-a^="${p}"]`));
    $("dl").style.display = "none";
    $("reel").dataset.geroy = "play";
    const dots = $$("dt");
    const PVw = WR(PV);
    const centr = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    const vokrug = (r, k) => ({ x: r.x + r.w * (1 - k) / 2, y: r.y + r.h * (1 - k) / 2, w: r.w * k, h: r.h * k });
    const YC = ipCell(Z_YACH), zw = YC.w * Z_SHIR, zh = zw * 16 / 9;
    const KARTAw = { x: PH_X + YC.x + (YC.w - zw) / 2, y: PH_Y + YC.y + YC.h / 2 - zh / 2, w: zw, h: zh };
    const planTel = (() => {
      const s = Z_TEL_VYS / IP.h, kz = clamp((Z_TEL_VYS - 1e3) / 900, 0, 1), kc = centr(KARTAw);
      return { ...posAt(s, lerp(PH_X + IP.w / 2, kc.x, kz), lerp(PH_Y + IP.h / 2, kc.y, kz), 540, lerp(Z_VERH + Z_TEL_VYS / 2, Z_VERH + 420, kz)), nx: Z_N_TEL[0], ny: Z_N_TEL[1], nz: Z_N_TEL[2] };
    })();
    const planMac = (() => {
      const s = Z_MAC_SHIR / (SW + 48);
      return { ...posAt(s, centr(PVw).x, MAC_Y + (SH + 48) / 2, 540, Z_VERH + (SH + 48) * s / 2), nx: Z_N_MAC[0], ny: Z_N_MAC[1], nz: Z_N_MAC[2] };
    })();
    const VC = ipCell(zab ? Z_YACH : V_KONEC), TGTw = { x: PH_X + VC.x, y: PH_Y + VC.y, w: VC.w, h: VC.h };
    const R916w = { x: TGTw.x, y: TGTw.y + TGTw.h / 2 - TGTw.w * 8 / 9, w: TGTw.w, h: TGTw.w * 16 / 9 };
    const planTelV = (() => {
      const s = Z_TEL_VYS / IP.h, kz = clamp((Z_TEL_VYS - 1e3) / 900, 0, 1), kc = centr(TGTw);
      return { ...posAt(s, lerp(PH_X + IP.w / 2, kc.x, kz), lerp(PH_Y + IP.h / 2, kc.y, kz), 540, lerp(Z_VERH + Z_TEL_VYS / 2, Z_VERH + 420, kz)), nx: Z_N_TEL[0], ny: Z_N_TEL[1], nz: Z_N_TEL[2] };
    })();
    const kach = (t) => [V_KACH * Math.sin(t * 1.25 + 0.4), V_KACH * 1.3 * Math.sin(t * 0.85 + 1.7), V_KACH * 0.25 * Math.sin(t * 0.7)];
    const gal = Array.from({ length: 8 }, (_, i) => data[`gal${i + 1}`]).filter((x) => !!x);
    let galNoch = "";
    const knob = (y, p) => ({ u: SL0 + (SL1 - SL0) * p / 100, v: y });
    const SHAGI = (d, h) => {
      switch (d) {
        case "zabral":
          return [];
        // у взятия своя рука — в кадре телефона (render)
        case "vernul":
          return [{ dt: -V_KLIK, u: PV.x + PV.w / 2, v: PV.y + PV.h / 2, klik: true }];
        // курсор жмёт на видео в плеере; дальше несёт его сам (render)
        case "rez":
          return [{ dt: -0.05, u: PAUZY[0][0], v: Y_SUB + 9, klik: true }, { dt: h * 0.8, u: PAUZY[3][0] - (X1 - XE - (PAUZY[3][1] - PAUZY[3][0])), v: Y_SUB + 9, pryamo: true }];
        case "sub":
          return [{ dt: 0, u: X0 + 6, v: Y_SUB + 2, klik: true }, { dt: h, u: XE, v: Y_SUB + 2, pryamo: true }];
        case "anim": {
          const b = istok(0);
          return [{ dt: -0.05, u: b.u, v: b.v, klik: true }, { dt: ANIM_LET, u: TB[0].x + TB[0].w / 2, v: Y_T + 9, pryamo: true }];
        }
        case "muz":
          return [{ dt: 0, u: X0 + 8, v: Y_MU + 8, klik: true }, { dt: h * 0.85, u: X0 + 0.85 * (X1 - X0), v: Y_MU + 8, pryamo: true }];
        case "zvuki":
          return [{ dt: 0, u: TB[0].x + 5, v: Y_MU - 1, klik: true }, { dt: h * 0.8, u: TB[TB.length - 1].x + 5, v: Y_MU - 1, pryamo: true }];
        case "vybor":
          return [{ dt: -0.4, u: 1130, v: Y_ADD, klik: true }, { dt: 0.05, u: 1170, v: Y_LIST + ROW * (iTrek + 0.5), klik: true }];
        case "gromk":
          return [{ dt: -0.15, ...knob(Y_GM, gm[0]), klik: true }, { dt: h - 0.1, ...knob(Y_GM, gm[1]), pryamo: true }];
        case "gromk_zv":
          return [{ dt: -0.15, ...knob(Y_GZ, gz[0]), klik: true }, { dt: h - 0.1, ...knob(Y_GZ, gz[1]), pryamo: true }];
        case "ochered":
          return [{ dt: -0.4, ...OCH_BTN, klik: true }, { dt: 0.05, ...HVAT, klik: true }, { dt: OCH_NESTI, u: TAB2.x + TAB2.w * 0.45, v: TAB2.y + TAB2.h / 2, pryamo: true }];
        default:
          return [{ dt: -0.4, ...REN_BTN, klik: true }, { dt: 0.08, ...REN_NOCH, klik: true }];
      }
    };
    const ANIM_LET = 0.7;
    const istok = (i) => /^Текст/.test(TB[i].t) ? BTN_TXT : BTN_AKC;
    const HVAT = { u: KARTA.x + KARTA.w * 0.55, v: KARTA.y + KARTA.h * 0.4 }, OCH_NESTI = 0.75, OCH_KONEC = 1.75;
    const REN_KONEC = 1.3;
    const PRE = (d) => -Math.min(0, ...SHAGI(d, 1).map((s) => s.dt));
    const POST = {
      zabral: () => Z_POSADKA + (dalshe ? 0.3 : Z_RAST + 0.1),
      rez: (h) => h * 0.9,
      sub: (h) => h,
      muz: (h) => h * 0.9,
      gromk: (h) => h,
      gromk_zv: (h) => h,
      anim: (h) => h,
      zvuki: (h) => h * 0.9,
      vybor: (h) => Math.max(0.3, h * 0.5),
      ochered: () => OCH_KONEC,
      render: () => REN_KONEC,
      vernul: () => V_POSADKA
    };
    const vGruppe = (ev, i) => {
      const a = dela[i - 1], b = dela[i];
      return i > 0 && MESTO[a] === MESTO[b] && ev[a] != null && ev[b] != null && ev[b] - ev[a] < POST[a](HOD[a]) + MEZHDU + PRE(b);
    };
    const plan = (ev) => {
      const dur = Math.max(4, ev.dur || 7.5), end = dur - DVIZH, n = dela.length;
      const gr = dela.map((_, i) => vGruppe(ev, i));
      const rasstavit = (k) => {
        const post2 = (d) => POST[d](HOD[d] * k), t2 = {};
        const nuzhno2 = [];
        for (let i = n - 1; i >= 0; i--) {
          const d = dela[i];
          nuzhno2[i] = i === n - 1 ? post2(d) + (doz && d !== "vernul" ? DOZ : 0) : gr[i + 1] ? Math.max(post2(d), GRUPPA_SHAG + PRE(dela[i + 1]) + nuzhno2[i + 1]) : post2(d) + MEZHDU * k + PRE(dela[i + 1]) + (doz && dela[i + 1] === "vernul" ? DOZ : 0) + nuzhno2[i + 1];
        }
        let pred2 = 0.3, naSlove = true, tDoz2 = 0;
        dela.forEach((d, i) => {
          var _a;
          if (d === "vernul") {
            tDoz2 = pred2;
            if (doz) pred2 += DOZ;
          }
          const lo = d === "zabral" ? Z_DO_MIN : gr[i] ? t2[dela[i - 1]] + GRUPPA_SHAG + PRE(d) : pred2 + PRE(d) + (i ? MEZHDU * k : 0.7), hi = end - 0.6 - nuzhno2[i];
          t2[d] = clamp((_a = ev[d]) != null ? _a : d === "zabral" ? Z_SAM : lo, lo, Math.max(lo, hi));
          pred2 = Math.max(gr[i] ? pred2 : 0, t2[d] + post2(d));
          if (ev[d] != null && Math.abs(t2[d] - ev[d]) > 1e-3) naSlove = false;
        });
        if (!vern) {
          tDoz2 = pred2;
          if (doz) pred2 += DOZ;
        }
        return { t: t2, pred: pred2, tDoz: tDoz2, vlez: pred2 <= end - 0.6 + 1e-3, naSlove };
      };
      const godno = (k) => {
        const r = rasstavit(k);
        return r.vlez && r.naSlove;
      };
      const naibolshiy = (lo, hi) => {
        for (let i = 0; i < 24; i++) {
          const m = (lo + hi) / 2;
          if (godno(m)) lo = m;
          else hi = m;
        }
        return lo;
      };
      const slova2 = dela.some((d) => ev[d] != null);
      const K = godno(1) ? 1 : godno(K_MIN) ? naibolshiy(K_MIN, 1) : !slova2 ? K_MIN : godno(K_SLOVO) ? naibolshiy(K_SLOVO, K_MIN) : K_SLOVO;
      const h = (d) => HOD[d] * K, post = (d) => POST[d](h(d));
      const { t, pred, tDoz } = rasstavit(K);
      const play = clamp(pred + 0.4, pred + 0.2, end - 0.15);
      const noch = ev.noch != null ? clamp(ev.noch, 0.3, end - 0.5) : null;
      const pts = [zab ? { at: t.zabral + Z_POSADKA, dt: 0, u: PV.x + PV.w / 2, v: PV.y + PV.h / 2 } : { at: 0.45, dt: 0, u: PV.x + PV.w * 0.7, v: PV.y + PV.h * 0.75 }];
      dela.forEach((d, i) => {
        const dal = i + 1 < n && gr[i + 1] ? t[dela[i + 1]] + Math.min(0, ...SHAGI(dela[i + 1], h(dela[i + 1])).map((s) => s.dt)) - 0.2 : 1e9;
        SHAGI(d, h(d)).forEach((s, j) => {
          if (!j || t[d] + s.dt < dal) pts.push({ ...s, at: t[d] + s.dt });
        });
      });
      if (!vern) pts.push({ at: play, dt: 0, u: PLAY.u, v: PLAY.v, klik: true });
      const gruppy = [];
      dela.forEach((_, i) => {
        if (gr[i]) gruppy[gruppy.length - 1].push(i);
        else gruppy.push([i]);
      });
      return { dur, end, t, play, noch, pts, K, h, post, gruppy, tDoz };
    };
    const kursorUV = (t, P) => {
      const pts = P.pts;
      let u = pts[0].u, v = pts[0].v;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], st = b.pryamo ? a.at : Math.max(a.at + 0.04, b.at - 0.45);
        if (t <= st) break;
        const k = eio(seg(t, st, b.at));
        if (b.pryamo) {
          u = lerp(a.u, b.u, k);
          v = lerp(a.v, b.v, k);
        } else {
          const w = duga(a.u, a.v, b.u, b.v, k);
          u = w[0];
          v = w[1];
        }
      }
      const ts = P.t.sub, tm = P.t.muz, tr = P.t.rez;
      if (tr != null) {
        const hr = P.h("rez"), n = PAUZY.length, w = seg(t, tr - 0.3, tr - 0.1) * (1 - seg(t, tr + hr, tr + hr + 0.15));
        const x = (i) => PAUZY[i][0] - PAUZY.slice(0, i).reduce((a, p) => a + p[1] - p[0], 0), tc = (i) => tr + i * hr * 0.8 / (n - 1);
        let ur = x(0);
        for (let i = 1; i < n; i++) ur = lerp(ur, x(i), eio(seg(t, tc(i) - 0.26, tc(i) - 0.1)));
        u = lerp(u, ur, w);
        v = lerp(v, Y_SUB + 9, w);
      }
      if (ts != null) {
        const hs = P.h("sub"), w = seg(t, ts, ts + 0.08) * (1 - seg(t, ts + hs, ts + hs + 0.08));
        u = lerp(u, karetka(t, ts, hs) + 3, w);
      }
      if (tm != null) {
        const hm = P.h("muz"), w = seg(t, tm, tm + 0.08) * (1 - seg(t, tm + hm, tm + hm + 0.1));
        u = lerp(u, X0 + (X1 - X0) * volna(t, tm, hm) + 3, w);
      }
      return { u: u + Math.sin(t * 5.3) * 1.5, v: v + Math.cos(t * 4.1) * 1.2 };
    };
    const karetka = (t, ts, hs) => X0 + (XE - X0) * seg(t, ts, ts + hs);
    const volna = (t, tm, hm) => eio(seg(t, tm - 0.05, tm + hm));
    const kursor = (t, P) => {
      const c = kursorUV(t, P);
      return W(c.u, c.v);
    };
    const PROLET = {
      // нарезка: камера низко у дорожки речи, идёт от разреза к разрезу вслед за съезжающимися кусками
      rez: [{ u: PAUZY[0][0] + 10, v: Y_SUB + 2, s: 5.6, gx: 440, gy: 1060, ax: 9, ay: 15, az: -0.6 }, { u: PAUZY[3][0] - (X1 - XE - (PAUZY[3][1] - PAUZY[3][0])) + 10, v: Y_SUB + 2, s: 5.8, gx: 560, gy: 1070, ax: 15, ay: 10, az: -1.1 }],
      // каретка ведёт камеру: низко сбоку, слова уходят вправо вглубь
      sub: [{ u: X0 + 20, v: Y_SUB + 4, s: 3.3, gx: 640, gy: 1260, ax: 16, ay: 19, az: -1.6 }, { u: XE - 20, v: Y_SUB + 4, s: 2.95, gx: 640, gy: 1260, ax: 10, ay: 12, az: -0.6 }],
      // список треков: камера сверху, сходит по строкам к нужному треку
      vybor: [{ u: 1180, v: Y_ADD - 10, s: 2.6, gx: 540, gy: 900, ax: -9, ay: -8, az: 0.6 }, { u: 1200, v: Y_LIST + ROW * (iTrek + 0.5), s: 2.9, gx: 540, gy: 980, ax: -5, ay: -14, az: 0.2 }],
      // музыка: камера с другой стороны, поднимается вместе с волной
      muz: [{ u: X0 + 60, v: Y_MU + 6, s: 3.3, gx: 560, gy: 1230, ax: 20, ay: -8, az: 1.2 }, { u: X1 - 160, v: Y_MU + 6, s: 3.05, gx: 560, gy: 1230, ax: 8, ay: 14, az: -0.8 }],
      // громкость музыки: ручка едет влево — камера справа, скользит за ручкой
      gromk: [{ u: SL0 + (SL1 - SL0) * gm[0] / 100 - 40, v: Y_GM, s: 3, gx: 560, gy: 1010, ax: 12, ay: -18, az: 1.4 }, { u: SL0 + (SL1 - SL0) * gm[1] / 100 + 40, v: Y_GM, s: 3.3, gx: 560, gy: 1010, ax: 7, ay: -11, az: 0.4 }],
      // громкость звуков: камера сверху, ручка уходит от неё вглубь
      gromk_zv: [{ u: SL0 + (SL1 - SL0) * gz[0] / 100 - 30, v: Y_GZ, s: 3.2, gx: 600, gy: 980, ax: -8, ay: -10, az: -0.8 }, { u: SL0 + (SL1 - SL0) * gz[1] / 100 + 30, v: Y_GZ, s: 3, gx: 520, gy: 960, ax: -4, ay: -16, az: 0 }],
      // анимации: сначала видно и кнопки «Элементов», и дорожку — блок летит вниз; камера спускается за ним и идёт вдоль дорожки
      anim: [
        { u: 1190, v: 175, s: 2.5, gx: 600, gy: 900, ax: 6, ay: -10, az: 0.8 },
        { u: TB[0].x + 90, v: Y_T + 8, s: 3.7, gx: 470, gy: 1120, ax: 16, ay: 4, az: 0.2, cherez: ANIM_LET + 0.1 },
        { u: TB[5].x, v: Y_T + 8, s: 3.7, gx: 560, gy: 1120, ax: 13, ay: 13, az: -0.8 }
      ],
      // звуки: камера скользит вдоль меток и переходит с одной стороны на другую
      zvuki: [{ u: TB[0].x + 40, v: Y_MU - 6, s: 5, gx: 500, gy: 1120, ax: 10, ay: -14, az: 1 }, { u: TB[TB.length - 1].x, v: Y_MU - 6, s: 4.8, gx: 580, gy: 1120, ax: 14, ay: 6, az: -1 }],
      // очередь: камера у карточки, пока её поднимают, потом с креном летит вместе с ней к вкладке и смотрит, как она ложится в список
      ochered: [{ u: 470, v: 330, s: 2.3, gx: 540, gy: 980, ax: 8, ay: 10, az: -2.5, derzh: 0.3 }, { u: 450, v: 300, s: 2.45, gx: 540, gy: 960, ax: 4, ay: -8, az: 1.5 }],
      // рендер: камера у меню; после нажатия отъезжает и видит, как по окну проходят сумерки
      render: [{ u: 1300, v: 120, s: 2.3, gx: 560, gy: 980, ax: -10, ay: -14, az: 1.5, derzh: 0.45 }, { u: 860, v: 380, s: 1.2, gx: 540, gy: 960, ax: -4, ay: -7, az: 0.4 }]
    };
    const GRUPPA_PLAN = {
      shkala: { s: 3.2, gx: [300, 780], gy: 980, a0: [11, 15, -0.9], a1: [8, 7, -0.4] },
      zvuk: { s: 2.3, gx: [420, 640], gy: 960, a0: [-7, -12, 0.6], a1: [-4, -8, 0.2] }
    };
    const gruppaKadry = (g, P) => {
      const pl = GRUPPA_PLAN[MESTO[g[0]]], sh = g.flatMap((d) => SHAGI(d, P.h(d)));
      const v = sh.reduce((a, x) => a + x.v, 0) / sh.length, u0 = SHAGI(g[0], P.h(g[0]))[0].u, kd = SHAGI(g[g.length - 1], P.h(g[g.length - 1]));
      const u1 = kd[kd.length - 1].u;
      return [
        { u: u0, v, s: pl.s, gx: pl.gx[0], gy: pl.gy, ax: pl.a0[0], ay: pl.a0[1], az: pl.a0[2] },
        { u: u1, v, s: pl.s, gx: pl.gx[1], gy: pl.gy, ax: pl.a1[0], ay: pl.a1[1], az: pl.a1[2] }
      ];
    };
    const kadrPos = (k, sila) => {
      const f = W(k.u, k.v);
      return { ...posAt(k.s, f.x, f.y, k.gx, k.gy), nx: k.ax * sila, ny: k.ay * sila, nz: k.az * sila };
    };
    const SLp = posAt(0.66, MAC_X + (SW + 48) / 2, MAC_Y + (SH + 48) / 2, 540, 960);
    const SPp = (() => {
      const p = W(370, 560);
      return posAt(1.55, p.x, p.y, 540, 940);
    })();
    const C_NAKL = { x: 540, y: 1100 };
    const op = vidno;
    const render = (t, ev) => {
      const P = plan(ev);
      t = clamp(t, 0, P.dur);
      const T = (d) => {
        var _a;
        return (_a = P.t[d]) != null ? _a : 1e9;
      };
      const sila = lerp(0.6, 1, clamp((P.K - K_MIN) / (1 - K_MIN), 0, 1));
      const Tz = zab ? P.t.zabral : 0, zA0 = Math.max(0.04, Tz - Z_DO), zA1 = Math.max(zA0 + 0.2, Math.min(zA0 + Z_OTEZD, Tz - 0.3));
      const zIn = Math.max(zA1 - 0.1, Tz - Z_RUKA), zP = Tz - 0.06, zF0 = Tz + Z_VZLET, zF1 = Tz + Z_POSADKA;
      const ost = [zab ? { at: zF1, p: planMac, posle: 0.15 } : { at: 0, p: SLp }];
      P.gruppy.forEach((gi) => {
        var _a, _b;
        const g = gi.map((i) => dela[i]), d = g[0];
        if (d === "zabral") return;
        if (d === "vernul") {
          ost.push({ at: T(d) - V_KLIK, p: planMac, posle: 0.1 });
          return;
        }
        const a02 = T(d) + SHAGI(d, P.h(d))[0].dt, kd2 = g.length > 1 && GRUPPA_PLAN[MESTO[d]] ? gruppaKadry(g, P) : PROLET[d], last = kd2[kd2.length - 1];
        const a1 = Math.max(a02 + ((_a = kd2[0].derzh) != null ? _a : 0) + 0.45, ...g.map((x) => T(x) + P.post(x)));
        ost.push({ at: a02, p: kadrPos(kd2[0], sila), posle: (_b = kd2[0].derzh) != null ? _b : 0.02 });
        kd2.slice(1, -1).forEach((k) => {
          var _a2;
          return ost.push({ at: T(d) + ((_a2 = k.cherez) != null ? _a2 : 0), p: kadrPos(k, sila), posle: 0.05 });
        });
        ost.push({ at: a1, p: kadrPos(last, sila), posle: 0.05 });
      });
      if (!vern) ost.push({ at: P.play, p: SPp });
      let cam = kameraZhivaya(ost, t, (tt) => kursor(tt, P));
      if (!zab) cam = vKadr(cam, PVw, otezdK(t, 0, 0.7));
      else if (t < zF1 + 0.4) {
        const cz = t < zA1 ? vKadr(planTel, KARTAw, 1 - posadka(seg(t, zA0, zA1))) : mixP(planTel, planMac, eio(seg(t, zF0, zF1 + 0.05)));
        cam = t < zF1 + 0.05 ? cz : mixP(cz, cam, eio(seg(t, zF1 + 0.05, zF1 + 0.4)));
      }
      const Tv = T("vernul"), vF0 = Tv + V_VZLET, vF1 = Tv + V_POSADKA;
      if (vern) {
        if (t >= vF0 - 0.1) cam = mixP(cam, planTelV, eio(seg(t, vF0 - 0.1, vF1 + 0.15)));
        const w = seg(t, Tv - V_KLIK - 0.4, Tv - V_KLIK), kc2 = kach(t);
        cam = { ...cam, nx: (cam.nx || 0) + w * kc2[0], ny: (cam.ny || 0) + w * kc2[1], nz: (cam.nz || 0) + w * kc2[2] };
      }
      cam = vern ? vKadr(cam, R916w, vletK(t, P.dur, V_VLET)) : vKadr(cam, PVw, vletK(t, P.dur));
      setPos($("world"), cam);
      setNaklon($("nakl"), cam, C_NAKL);
      if (zab || vern) {
        const vozvrat = vern && (!zab || t >= zF1 + 0.45), utro = vozvrat && ev.utro != null && (ev.utro <= vF0 - 0.3 || t >= ev.utro), dark = ev.noch != null && !utro;
        const kolvo = !zab && t >= vF1 ? "1 286 \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432" : "1 285 \u043E\u0431\u044A\u0435\u043A\u0442\u043E\u0432", klyuch = `${dark}|${utro}|${kolvo}`;
        if (galNoch !== klyuch) {
          ipFill(root, "tel", { photos: gal, dark, time: utro ? "7:40" : dark ? "3:12" : "9:41", moon: dark, title: "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435", count: kolvo, pusto: zab ? Z_YACH : V_KONEC });
          if (!zab) for (let i = V_KONEC + 1; i < IP.cols * IP.rows; i++) $("tel-c" + i).style.visibility = "hidden";
          galNoch = klyuch;
        }
        op($("phw"), zab && t < zF1 + 0.45 || vern && t >= vF0 - 0.3 ? 1 : 0);
      }
      const F = (x, y) => ({ x: cam.tx + cam.s * x, y: cam.ty + cam.s * y });
      let cur = VKL[dela.find((d) => VKL[d]) || "sub"] || "txt", prev = cur, sw = -9;
      dela.forEach((d) => {
        const k = VKL[d];
        if (!k || k === cur) return;
        const at = T(d) + SHAGI(d, P.h(d))[0].dt - 0.3;
        if (t >= at) {
          prev = cur;
          cur = k;
          sw = at;
        }
      });
      const kv = seg(t, sw, sw + 0.15);
      VKLADKI.forEach((k) => {
        const el = $("L" + k);
        const v = k === cur ? kv : k === prev ? 1 : 0;
        el.style.display = v > 0 || k === cur ? "" : "none";
        el.style.zIndex = k === cur ? "2" : "1";
        op(el, k === cur && prev === cur ? 1 : v);
      });
      const tF = dalshe ? P.tDoz : zF1 + 0.05;
      const volnaZ = (x) => {
        const a = tF + 0.4 * (x - X0) / (X1 - X0);
        return seg(t, a, a + 0.12);
      };
      if (zab) {
        const kz = eio(seg(t, zF1 + 0.05, zF1 + 0.05 + Z_RAST));
        $("zat").style.transform = `scaleX(${q2(1 - kz)})`;
        op($("zat"), kz < 1 ? 1 : 0);
      }
      const tr = T("rez"), hr = P.h("rez"), estR = est("rez");
      let sdvig = 0;
      const sdv = [0];
      PAUZY.forEach((p, i) => {
        const ti = tr + i * hr * 0.8 / (PAUZY.length - 1), pred = sdvig;
        const kz = estR ? eoBack(seg(t, ti + 0.16, ti + 0.42), 1.3) : 1;
        const kl2 = estR ? seg(t, ti - 0.12, ti - 0.03) * (1 - seg(t, ti + 0.1, ti + 0.22)) : 0, yl = -12 * (1 - eo(seg(t, ti - 0.12, ti - 0.02)));
        [["a", p[0]], ["b", p[1]]].forEach(([k, x]) => {
          const el = $("rz" + i + k);
          el.style.left = `${q2(x - pred - 0.8)}px`;
          op(el, kl2);
          el.style.transform = `translateY(${q2(yl)}px)`;
        });
        const ku = estR ? seg(t, ti, ti + 0.45) : 1, sh = $("sh" + i);
        sh.style.transform = `translate(${q2(-pred)}px,${q2(-9 * Math.sin(Math.PI * Math.min(1, ku / 0.4)) + 30 * eio(seg(ku, 0.3, 1)))}px) rotate(${q2(-7 * ku)}deg)`;
        op(sh, estR ? 1 - seg(t, ti + 0.18, ti + 0.45) : 0);
        const jf = $("jf" + i), kj = estR ? Math.sin(Math.PI * seg(t, ti + 0.36, ti + 0.62)) : 0;
        jf.style.left = `${q2(p[0] - pred)}px`;
        op(jf, kj);
        jf.style.transform = `scale(${q2(0.6 + 0.8 * kj)})`;
        sdvig += (p[1] - p[0]) * kz;
        $("kus" + (i + 1)).style.transform = `translateX(${q2(-sdvig)}px)`;
        sdv.push(sdvig);
      });
      const ts = T("sub"), hs = P.h("sub");
      const karX = karetka(t, ts, hs);
      dots.forEach((el) => {
        const x = +(el.dataset.x || 0) - sdv[+(el.dataset.k || 0)], ti = ts + (x - X0) / (XE - X0) * hs;
        if (!est("sub")) {
          op(el, zab ? volnaZ(x) : 1);
          return;
        }
        op(el, seg(t, ti, ti + 0.04));
        el.style.transform = `scale(${q2(eoBack(seg(t, ti, ti + 0.18), 2.2))})`;
        el.classList.toggle("on", t >= ti && t < ti + 0.16);
      });
      const kar = $("kar");
      kar.style.left = `${q2(karX - 1)}px`;
      op(kar, est("sub") ? seg(t, ts - 0.05, ts + 0.02) * (1 - seg(t, ts + hs, ts + hs + 0.1)) : 0);
      const ta = T("anim"), ha = P.h("anim"), estA = est("anim");
      const shagA = (ha - 0.3 - ANIM_LET) / Math.max(1, TB.length - 2);
      TB.forEach((b, i) => {
        const el = $("tb" + i);
        if (!estA) {
          const kv2 = zab ? volnaZ(b.x) : 1;
          op(el, kv2);
          el.style.transform = kv2 < 1 ? `scale(${q2(lerp(0.85, 1, eo(kv2)))})` : "";
          el.style.boxShadow = "";
          el.style.zIndex = "";
          return;
        }
        const t0 = i === 0 ? ta - 0.05 : ta + 0.3 + (i - 1) * shagA, t1 = i === 0 ? ta + ANIM_LET : t0 + ANIM_LET;
        const src = istok(i), cx = b.x + b.w / 2, cy = Y_T + 8.5, k = eio(seg(t, t0, t1)), dug = i === 0 ? 0 : -70 * Math.sin(Math.PI * k);
        const sc = lerp(1.7, 1, k) * (1 + 0.14 * Math.sin(Math.PI * seg(t, t1, t1 + 0.2)));
        op(el, seg(t, t0 - 0.02, t0 + 0.04));
        el.style.transform = `translate(${q2((src.u - cx) * (1 - k))}px,${q2((src.v - cy) * (1 - k) + dug)}px) scale(${q2(sc)})`;
        const gl = Math.sin(Math.PI * seg(t, t1 - 0.02, t1 + 0.35)), let_ = t > t0 && t < t1 ? 1 - k : 0;
        el.style.boxShadow = `0 ${q2(10 * let_)}px ${q2(20 * let_)}px rgba(0,0,0,${q2(0.5 * let_)}),0 0 ${q2(16 * gl)}px rgba(233,220,194,${q2(0.9 * gl)})`;
        el.style.zIndex = t < t1 ? "4" : "";
      });
      const tm = T("muz"), kw = est("muz") ? volna(t, tm, P.h("muz")) : zab ? eio(seg(t, tF, tF + Z_RAST)) : 1;
      $("mu").style.clipPath = `inset(0 ${q2(100 * (1 - kw))}% 0 0)`;
      op($("mc"), est("muz") ? seg(t, tm, tm + 0.15) : zab ? seg(t, tF + 0.1, tF + 0.25) : 1);
      const tg = T("gromk"), kg = est("gromk") ? eio(seg(t, tg - 0.15, tg + P.h("gromk") - 0.1)) : 1;
      const vGm = lerp(gm[0], gm[1], kg);
      $("mu").style.transform = `scaleY(${q2(0.45 + 0.55 * vGm / Math.max(1, gm[0]))})`;
      const tz = T("zvuki"), hz = P.h("zvuki"), estZ = est("zvuki");
      TB.forEach((b, i) => {
        const ti = tz + i * hz * 0.8 / (TB.length - 1), el = $("zv" + i), rp = $("rp" + i);
        if (!estZ) {
          op(el, zab ? volnaZ(b.x) : 1);
          el.style.transform = "rotate(45deg)";
          op(rp, 0);
          return;
        }
        op(el, seg(t, ti - 0.14, ti - 0.08));
        el.style.transform = `translateY(${q2(-26 * (1 - eo(seg(t, ti - 0.14, ti))))}px) rotate(45deg) scale(${q2(1 + 0.35 * Math.sin(Math.PI * seg(t, ti, ti + 0.16)))})`;
        const kr = seg(t, ti, ti + 0.5);
        op(rp, kr > 0 && kr < 1 ? 0.9 * (1 - kr) : 0);
        rp.style.transform = `scale(${q2(0.4 + 2.8 * eo(kr))})`;
        const gl = Math.sin(Math.PI * seg(t, ti, ti + 0.35));
        if (gl > 0) $("tb" + i).style.boxShadow = `0 0 ${q2(14 * gl)}px rgba(243,234,214,${q2(0.85 * gl)})`;
      });
      $("ph").style.transform = `translateX(${q2((X1 - X0) * 0.5 * eio(seg(t, P.play, P.dur)))}px)`;
      op($("ph"), vern ? 0 : seg(t, P.play - 0.05, P.play + 0.05));
      const sl = (a, v) => {
        const x = SL0 + (SL1 - SL0) * v / 100;
        $(a + "f").style.width = `${q2(x - SL0)}px`;
        $(a + "k").style.left = `${q2(x - 9)}px`;
        $(a + "p").textContent = `${Math.round(v)}%`;
      };
      sl("gm", vGm);
      const tgz = T("gromk_zv");
      sl("gz", est("gromk_zv") ? lerp(gz[0], gz[1], eio(seg(t, tgz - 0.15, tgz + P.h("gromk_zv") - 0.1))) : gz[1]);
      const tv = T("vybor");
      const lo = est("vybor") ? seg(t, tv - 0.34, tv - 0.24) * (1 - seg(t, tv + 0.16, tv + 0.28)) : 0;
      op($("lst"), lo);
      $("lst").style.transform = `translateY(${q2(-6 * (1 - eo(seg(t, tv - 0.34, tv - 0.2))))}px)`;
      $("hl").style.top = `${q2(ROW * iTrek * eio(seg(t, tv - 0.22, tv)))}px`;
      const vybran = !est("vybor") || t >= tv + 0.1;
      $("ttl").textContent = vybran ? music : "\u0422\u0440\u0435\u043A \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D";
      $("ttl").style.color = vybran ? "#ede6d8" : "#6b645b";
      $("ttl").style.textShadow = est("vybor") ? `0 0 ${q2(12 * Math.sin(Math.PI * seg(t, tv + 0.1, tv + 0.5)))}px rgba(233,220,194,.9)` : "";
      const to = T("ochered"), estO = est("ochered");
      const oo = estO ? seg(t, to - 0.34, to - 0.2) * (1 - seg(t, to + OCH_KONEC - 0.15, to + OCH_KONEC)) : 0;
      $("Loch").style.display = oo > 0 ? "" : "none";
      op($("Loch"), oo);
      $("Loch").style.zIndex = "5";
      const kl = eo(seg(t, to + 0.05, to + 0.25)), kn = eio(seg(t, to + 0.25, to + OCH_NESTI));
      const kd = seg(t, to + OCH_NESTI, to + OCH_NESTI + 0.2), kk = seg(t, to + OCH_NESTI + 0.1, to + OCH_NESTI + 0.45);
      const hx = HVAT.u - KARTA.x, hy = HVAT.v - KARTA.y, vx = TAB2.x + TAB2.w * 0.45, vy = TAB2.y + TAB2.h / 2;
      let ksc, kx, ky, krot, kten, kop1 = 1;
      if (kk <= 0) {
        ksc = lerp(1 + 0.04 * kl, 0.3, kn);
        const cx = lerp(HVAT.u, vx, kn), cy = lerp(HVAT.v - 10 * kl, vy, kn);
        kx = cx - hx * ksc;
        ky = cy - hy * ksc;
        krot = -1.8 * kl * (1 - kn) + 3 * Math.sin(Math.PI * kn);
        kten = kl;
        kop1 = 1 - 0.35 * seg(kn, 0.8, 1);
      } else {
        const e = eoBack(kk, 1.4);
        ksc = lerp(0.3, 1, e);
        kx = lerp(vx - hx * 0.3, KARTA.x, e);
        ky = lerp(vy - hy * 0.3, KARTA.y, e);
        krot = 0;
        kten = 1 - kk;
        kop1 = lerp(0.65, 1, seg(kk, 0, 0.3));
      }
      $("kop").style.transform = `translate(${q2(kx - KARTA.x)}px,${q2(ky - KARTA.y)}px) rotate(${q2(krot)}deg) scale(${q2(ksc)})`;
      op($("kop"), estO ? kop1 : 0);
      $("kop").style.boxShadow = `0 ${q2(18 * kten)}px ${q2(40 * kten)}px rgba(0,0,0,${q2(0.55 * kten)})`;
      op($("kgl"), Math.max(Math.sin(Math.PI * seg(t, to - 0.05, to + 0.4)), Math.sin(Math.PI * seg(kk, 0.5, 1))));
      op($("kpust"), estO ? seg(t, to + 0.08, to + 0.14) : 0);
      op($("spis"), estO ? seg(t, to + OCH_NESTI + 0.05, to + OCH_NESTI + 0.18) : 0);
      ["tab2", "tab1", "tab2t"].forEach((a) => op($(a), estO ? kd : 0));
      const gotovo2 = t >= to + OCH_NESTI + 0.05, pop = Math.sin(Math.PI * seg(t, to + OCH_NESTI + 0.05, to + OCH_NESTI + 0.3));
      $("bgot").textContent = gotovo2 ? "3" : "4";
      $("bmon").textContent = gotovo2 ? "1" : "0";
      $("bmon").style.background = gotovo2 ? "#e9dcc2" : "#393530";
      $("bmon").style.color = gotovo2 ? "#191715" : "#ede6d8";
      $("bmon").style.transform = `scale(${q2(1 + 0.4 * pop)})`;
      const kc = seg(t, to + OCH_NESTI + 0.4, to + OCH_NESTI + 0.6);
      op($("chip"), estO ? kc : 0);
      $("chip").style.transform = `scale(${q2(0.8 + 0.2 * eoBack(kc, 1.6))})`;
      $("chip").style.zIndex = "2";
      const tr4 = T("render"), estN = est("render");
      const ro = estN ? seg(t, tr4 - 0.3, tr4 - 0.2) * (1 - seg(t, tr4 + 0.1, tr4 + 0.14)) : 0;
      $("Lren").style.display = ro > 0 ? "" : "none";
      op($("Lren"), ro);
      $("Lren").style.zIndex = "5";
      op($("rhl"), seg(t, tr4 - 0.06, tr4 + 0.06));
      const kf = estN ? seg(t, tr4 + 0.1, tr4 + 0.36) : 0;
      op($("menu"), estN && t >= tr4 + 0.1 && kf < 1 ? 1 - seg(kf, 0.55, 1) : 0);
      $("menu").style.zIndex = "6";
      $("menu").style.transform = `scale(${q2(lerp(1, 0.12, eio(kf)))})`;
      const kpl = seg(t, tr4 + 0.3, tr4 + 0.62), ex = eio(kpl);
      const px = lerp(REN_NOCH.u - 70, PIL.u, ex), py = lerp(REN_NOCH.v, PIL.v, ex) - 40 * Math.sin(Math.PI * kpl);
      const psc = 1.35 * (kpl < 1 ? lerp(0.6, 1, ex) : 1 + 0.18 * Math.sin(Math.PI * seg(t, tr4 + 0.62, tr4 + 0.82)));
      op($("pil"), estN ? seg(t, tr4 + 0.28, tr4 + 0.34) : 0);
      $("pil").style.zIndex = "6";
      $("pil").style.transform = `translate(${q2(px - 12)}px,${q2(py - 10)}px) scale(${q2(psc)})`;
      const ksm = estN ? seg(t, tr4 + 0.14, tr4 + 0.6) : 0, kb = 1 - seg(t, tr4 + 0.9, tr4 + REN_KONEC);
      const rad = 2e3 * eio(ksm), al = ksm > 0 ? 0.6 * kb : 0;
      $("sum").style.background = al > 1e-3 ? `radial-gradient(circle at ${REN_NOCH.u}px ${REN_NOCH.v}px,rgba(10,13,34,${q2(al)}) ${q2(rad)}px,rgba(10,13,34,0) ${q2(rad + 300)}px)` : "none";
      op($("sum"), al > 1e-3 ? 1 : 0);
      for (let i = 0; i < 18; i++) {
        const z = $("zz" + i), zx = parseFloat(z.style.left), zy = parseFloat(z.style.top);
        const vid = Math.hypot(zx - REN_NOCH.u, zy - REN_NOCH.v) < rad ? 1 : 0;
        op(z, al / 0.6 * vid * (0.45 + 0.55 * Math.abs(Math.sin(t * 6 + i * 1.7))));
      }
      const nk = Math.max(P.noch != null ? Math.sin(Math.PI * seg(t, P.noch, P.noch + 0.5)) : 0, estN ? Math.sin(Math.PI * seg(t, tr4 + 0.3, tr4 + 1.1)) : 0);
      const kzr = vern && ev.utro != null && ev.utro < vF0 - 0.3 ? seg(t, ev.utro, ev.utro + 0.9) : 0, azr = 0.26 * Math.sin(Math.PI * kzr), rzr = 2e3 * eio(kzr);
      $("zarya").style.background = azr > 1e-3 ? `radial-gradient(circle at ${LUNA.u}px ${LUNA.v}px,rgba(255,206,140,${q2(azr)}) ${q2(rzr)}px,rgba(255,206,140,0) ${q2(rzr + 300)}px)` : "none";
      op($("zarya"), azr > 1e-3 ? 1 : 0);
      op($("lun"), nk);
      $("lun").style.transform = `scale(${q2(0.6 + 0.9 * nk)})`;
      $("lun").style.zIndex = "6";
      const pr = F(PVw.x, PVw.y), pw = PVw.w * cam.s, ph = PVw.h * cam.s;
      let rw = PVw;
      if (!zab) setReel($("reel"), $("slot"), { x: pr.x, y: pr.y, w: pw, h: ph }, 6 * cam.s * KP * (1 - vletK(t, P.dur)), 0);
      else {
        const kUp = eio(seg(t, Tz + 0.08, zF0 + 0.1)), kF = seg(t, zF0, zF1), kFe = 0.65 * eio(kF) + 0.35 * kF;
        if (t < zF0) rw = vokrug(KARTAw, 1 + Z_PODYOM * kUp);
        else if (t < zF1) {
          const A = vokrug(KARTAw, 1 + Z_PODYOM), ca = centr(A), pc = centr(PVw), dx = pc.x - ca.x, dy = pc.y - ca.y, len = Math.hypot(dx, dy) || 1, b = Math.sin(kFe * Math.PI) * len * Z_DUGA, cx = lerp(ca.x, pc.x, kFe) + dy / len * b, cy = lerp(ca.y, pc.y, kFe) - dx / len * b;
          const ww = lerp(A.w, PVw.w, eio(seg(kF, 0.1, 0.9))), hh = ww * 16 / 9;
          rw = { x: cx - ww / 2, y: cy - hh / 2, w: ww, h: hh };
        }
        const ten = t < zF0 ? lerp(0.35, 1, kUp) * Z_TEN * clamp((t - zA0) / 0.3, 0, 1) : Z_TEN * (1 - eio(seg(kF, 0.8, 1)));
        const rad2 = lerp(10, 6 * KP, eio(kF)) * (t < zA1 ? posadka(seg(t, zA0, zA1)) : 1);
        setReel($("reel"), $("slot"), toKadr(cam, rw), rad2 * cam.s * (1 - vletK(t, P.dur)), t < zF1 ? ten : 0);
        const kFl = seg(t, zF1, zF1 + 0.45);
        op($("zfl"), kFl > 0 && kFl < 1 ? Math.sin(kFl * Math.PI) : 0);
      }
      let rwV = PVw;
      if (vern && t >= Tv - V_KLIK) {
        const kUp = eio(seg(t, Tv - V_KLIK + 0.06, vF0 + 0.1)), kF = seg(t, vF0, vF1), kFe = 0.65 * eio(kF) + 0.35 * kF, A = vokrug(PVw, 1 + V_PODYOM);
        if (t < vF0) rwV = vokrug(PVw, 1 + V_PODYOM * kUp);
        else if (t < vF1) {
          const ca = centr(A), cc = centr(TGTw), dx = cc.x - ca.x, dy = cc.y - ca.y, len = Math.hypot(dx, dy) || 1, b = Math.sin(kFe * Math.PI) * len * Z_DUGA, cx = lerp(ca.x, cc.x, kFe) - dy / len * b, cy = lerp(ca.y, cc.y, kFe) + dx / len * b;
          const ww = lerp(A.w, TGTw.w, eio(seg(kF, 0.1, 0.92))), hh = ww * lerp(16 / 9, 1, eio(seg(kF, V_KVADRAT[0], V_KVADRAT[1])));
          rwV = { x: cx - ww / 2, y: cy - hh / 2, w: ww, h: hh };
        } else {
          const kp2 = seg(t, vF1, vF1 + 0.5);
          rwV = vokrug(TGTw, 1 + V_PRYG * 0.08 * Math.sin(kp2 * Math.PI * 2) * Math.pow(1 - kp2, 1.5));
        }
        const kv2 = vletK(t, P.dur, V_VLET);
        if (kv2 > 0) rwV = { x: lerp(TGTw.x, R916w.x, kv2), y: lerp(TGTw.y, R916w.y, kv2), w: lerp(TGTw.w, R916w.w, kv2), h: lerp(TGTw.h, R916w.h, kv2) };
        const rk = toKadr(cam, rwV), ten = t < vF0 ? kUp * Z_TEN : t < vF1 ? Z_TEN * (1 - eio(seg(kF, 0.8, 1))) : 0;
        setReel($("reel"), $("slot"), rk, (t < vF0 ? 6 * KP : t < vF1 ? 6 * KP * (1 - eio(kF)) : 0) * cam.s, ten);
        const kDl = data.dlina ? seg(t, vF1 + 0.08, vF1 + 0.33) * (1 - seg(t, P.dur - V_VLET, P.dur - V_VLET + 0.12)) : 0, dl = $("dl");
        dl.textContent = data.dlina || "";
        dl.style.display = kDl > 0 ? "" : "none";
        op(dl, kDl);
        dl.style.fontSize = `${q2(19 * cam.s)}px`;
        dl.style.right = `${q2(8 * cam.s)}px`;
        dl.style.bottom = `${q2(6 * cam.s)}px`;
      } else if (vern) $("dl").style.display = "none";
      if (vern) {
        const kFl = seg(t, vF1, vF1 + 0.45), fl = $("vfl");
        fl.style.left = `${q2(TGTw.x - 1)}px`;
        fl.style.top = `${q2(TGTw.y - 1)}px`;
        fl.style.width = `${q2(TGTw.w + 2)}px`;
        fl.style.height = `${q2(TGTw.h + 2)}px`;
        op(fl, kFl > 0 && kFl < 1 ? Math.sin(kFl * Math.PI) : 0);
      }
      op($("reel"), 1 - oo);
      op($("psub"), 0);
      op($("fx"), 0);
      if (zab && t < zF1 + 0.05) {
        const rk = toKadr(cam, rw), ct = centr(rk);
        if (t < zIn) {
          setCur($("cur"), 1180, 1500, 0, 0);
          return;
        }
        if (t < zP) {
          const k = eio(seg(t, zIn, zP - 0.05)), sx = 1150, sy = 1450, dx = ct.x - sx, dy = ct.y - sy, len = Math.hypot(dx, dy) || 1, b = Math.sin(k * Math.PI) * len * 0.12;
          setCur($("cur"), lerp(sx, ct.x, k) - dy / len * b, lerp(sy, ct.y, k) + dx / len * b, clamp((t - zIn) / 0.12, 0, 1), 0);
          return;
        }
        setCur($("cur"), ct.x, ct.y, 1, t < zF1 ? clamp((t - zP) / 0.12, 0, 1) : 1 - clamp((t - zF1) / 0.05, 0, 1));
        return;
      }
      if (vern && t >= Tv - V_KLIK) {
        const ct = centr(toKadr(cam, rwV));
        if (t < vF1 + 0.05) {
          setCur($("cur"), ct.x, ct.y, 1, t < vF1 ? 1 : 1 - clamp((t - vF1) / 0.05, 0, 1));
          return;
        }
        const k = eio(seg(t, vF1 + 0.05, vF1 + 0.55));
        setCur($("cur"), ct.x + 380 * k, ct.y + 520 * k, 1 - k, 0);
        return;
      }
      const kp = kursor(t, P), ks2 = F(kp.x, kp.y);
      let press = 0;
      P.pts.forEach((p, i) => {
        if (p.klik) press = Math.max(press, Math.max(0, 1 - Math.abs(t - p.at) / 0.07));
        if (p.pryamo && i > 0 && t >= P.pts[i - 1].at && t <= p.at + 0.05) press = 1;
      });
      setCur($("cur"), ks2.x, ks2.y, (zab ? 1 : seg(t, 0.35, 0.55)) * (1 - seg(t, P.dur - 0.25, P.dur - 0.05)), press);
    };
    return { render, slot: $("slot") };
  }

  // ../../../reels-system/scene-library/shared/shrifty/stolzl_light.otf
  var stolzl_light_default = "demo/fonts/stolzl_light.otf";

  // ../../../reels-system/scene-library/shared/shrifty/stolzl_regular.otf
  var stolzl_regular_default = "demo/fonts/stolzl_regular.otf";

  // ../../../reels-system/scene-library/shared/shrifty/stolzl_medium.otf
  var stolzl_medium_default = "demo/fonts/stolzl_medium.otf";

  // ../../../reels-system/scene-library/shared/shrifty/stolzl_bold.otf
  var stolzl_bold_default = "demo/fonts/stolzl_bold.otf";

  // ../../../reels-system/scene-library/shared/shrifty/shrifty.ts
  var SHRIFTY = [
    { family: "stolz", weight: 300, url: stolzl_light_default },
    { family: "stolz", weight: 400, url: stolzl_regular_default },
    { family: "stolz", weight: 500, url: stolzl_medium_default },
    { family: "stolz", weight: 700, url: stolzl_bold_default }
  ];
  var SHRIFTY_CSS = SHRIFTY.map((f) => `@font-face{font-family:'${f.family}';src:url('${f.url}');font-weight:${f.weight}}`).join("");
  var gotovo = false;
  var zhdatShrifty = () => Promise.all(SHRIFTY.map((f) => document.fonts.load(`${f.weight} 32px '${f.family}'`))).then(() => {
    gotovo = true;
  });

  // src/nastroyki.ts
  var NASTROYKI = {
    // ролик в плеере: исходник ~/reels-system/input/S261126-IMG_2321.mov (видео про карусели), 2–17 с, 720×1280, без звука
    video: "rolik.mp4",
    // «стало»: готовый рилс про карусели из системы монтажа (output/_etalon-S261126-IMG_2321 — Б.mp4, 0–8,4 с — карусели и субтитры);
    // в плеере сырое видео сменяется готовым на деле «стало» — на анимациях, когда камера подлетает к плееру (паттерн «было → стало», brend/baza.md)
    gotovyy: "gotovyy.mp4",
    stalo: "anim",
    // фон сцены — под фон страницы, чтобы анимация не сидела в цветном прямоугольнике
    fon: "#F5F5F7",
    // секунды от начала цикла — раскадровка sait/teksty/pervyy-ekran-animaciya.md: ночь, «снял — лёг спать» → забрал из галереи →
    // паузы → субтитры → анимации → музыка → утро, вернул в галерею. Дела идут встык, без остановок (слово владельца 07.12):
    // каждое следующее начинается ровно тогда, когда заготовка успевает закончить предыдущее и перелететь к нему (её ход дела +
    // перелёт 0,6 с при полном темпе) — секунды ниже посчитаны так, поэтому дела не ускоряются и не ждут.
    ev: { dur: 18, noch: 0, zabral: 3, rez: 5.43, sub: 7.22, anim: 9.39, muz: 12.01, utro: 13.8, vernul: 14.45 },
    // камера сайта на деле «анимации» (слово владельца 07.12): после субтитров камера плавно поднимается и отдаляется — в кадре
    // плеер окна правки и таймлайн под ним; курсор стоит; на видео в плеере появляются карусели, на таймлайне складываются их
    // полоски; видео из окна не выходит. Ставится поверх камеры заготовки и плавно отдаёт ей кадр перед следующим делом. x, y — точка в центре внимания, в долях плеера (0 — левый/верхний край плеера,
    // 1 — правый/нижний; y больше 1 — ниже плеера, к таймлайну); shir — крупность (больше — ближе); vys — на какой высоте кадра 1080×1920 стоит эта точка (выше центра — шкала дел не закрывает);
    // naklon — сколько наклона заготовки оставить (0 — ровно, 1 — как у заготовки); do — за сколько секунд до дела камера трогается
    // (в этот миг курсор встаёт и стоит до конца дела),
    // vhod — сколько летит; vyhod — за сколько секунд до следующего дела начинает отдавать кадр.
    kamera: { delo: "anim", x: 0.45, y: 0.59, shir: 1.9, vys: 840, naklon: 0.35, do: 0.7, vhod: 1, vyhod: 0.8 },
    // когда в плеере проявляется «стало» (готовый рилс с каруселями): через сколько секунд после начала дела и за сколько секунд
    proyavka: { cherez: 0.6, za: 0.35 },
    // одна и та же картинка «было» и «стало» в миг проявки: секунда сырого видео (rolik.mp4) и секунда готового рилса
    // (gotovyy.mp4), где кадр один и тот же — найдено сверкой кадров (готовый рилс ускорен ~1,2× и порезан; этот кусок —
    // без склеек 1,6 с). syroeKonec, gotovyyKonec — где ролики кончаются (в готовом после 6,9 с — заставка, её не показываем).
    vremya: { syroe: 9.02, gotovyy: 3.5, syroeKonec: 14.9, gotovyyKonec: 6.9 },
    // полоса прогресса: 100 % — когда готовый рилс лёг в галерею (через plus секунд после начала дела do)
    polosa: { do: "vernul", plus: 1.5 },
    // подписи на плашке курсора: 'seychas' — что делает сейчас, 'sdelal' — что сделал (sait/teksty/pervyy-ekran-podpisi.json)
    podpisi: "seychas",
    // множитель скорости всей сцены: 1 — как задано секундами выше (дела встык); владелец подбирает в образце
    temp: 1,
    data: { dela: ["zabral", "rez", "sub", "anim", "muz", "vernul"], words: ["\u0437\u0430\u0431\u0443\u0434\u044C", "\u043F\u0440\u043E", "\u043C\u043E\u043D\u0442\u0430\u0436"], dlina: "0:42" },
    sklad: {
      ramka: "okno-pravki-na-vsyu-shirinu.png",
      skl: "vkladka-skleyka.png",
      txt: "vkladka-tekst.png",
      zvk: "vkladka-zvuk.png",
      elm: "vkladka-elementy.png",
      och: "ochered.png",
      ren: "render-4k-okoshko.png",
      gal1: "galereya-1.jpg",
      gal2: "galereya-2.jpg",
      gal3: "galereya-3.jpg",
      gal4: "galereya-4.jpg",
      gal5: "galereya-5.jpg",
      gal6: "galereya-6.jpg",
      gal7: "galereya-7.jpg",
      gal8: "galereya-8.jpg"
    }
  };

  // src/polosa.ts
  var CSS2 = `
.po-sloy{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;font-family:Stolzl,-apple-system,system-ui,sans-serif;opacity:var(--po-prozr,1)}
.po-b{position:absolute;left:var(--po-pole,20px);right:var(--po-pole,20px);bottom:var(--po-niz,22px);display:flex;align-items:center;flex-wrap:wrap;column-gap:var(--po-zazor,10px);row-gap:var(--po-zazor,10px)}
.po-b::before{content:"";position:absolute;inset:calc(-1 * var(--po-plashka-pole,12px));border-radius:calc(var(--po-plashka-pole,12px) + var(--po-radius,3px));display:none}
.pp-svet .po-b::before{display:block;background:rgba(255,255,255,var(--po-plashka,.5));-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%)}
.pp-tem .po-b::before{display:block;background:rgba(29,29,31,var(--po-plashka,.5));-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%)}
.po-d{position:relative;flex:1 1 0;min-width:40px;height:var(--po-vys,6px);border-radius:var(--po-radius,3px);overflow:hidden;background:rgba(var(--po-dor,255,255,255),var(--po-fon,.3))}
.po-z{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:var(--po-cvet,#2F5FD6)}
.po-p{position:relative;flex:none;font-weight:500;font-size:var(--po-shrift,14px);line-height:1;color:var(--po-p-cvet,#fff);text-shadow:var(--po-ten,0 1px 3px rgba(0,0,0,.35));font-variant-numeric:tabular-nums;min-width:3.4ch;text-align:right}
.pr-sleva .po-p{order:-1;text-align:left}
.pr-nad .po-p,.pr-centr .po-p{order:-1;flex-basis:100%;text-align:right}
.pr-centr .po-p{text-align:center}
.pr-net .po-p{display:none}
.pf-sin{--po-cvet:#2F5FD6}.pf-bel{--po-cvet:#FFFFFF}.pf-chern{--po-cvet:#1D1D1F}
.pd-svet{--po-dor:255,255,255}.pd-tem{--po-dor:29,29,31}
.pt-bel{--po-p-cvet:#FFFFFF;--po-ten:0 1px 3px rgba(0,0,0,.35)}.pt-chern{--po-p-cvet:#1D1D1F;--po-ten:none}.pt-sin{--po-p-cvet:#2F5FD6;--po-ten:none}
`;
  var clamp2 = (v, a, b) => Math.min(b, Math.max(a, v));
  function polosa(sloy, ev, konec) {
    if (!document.getElementById("po-css")) {
      const s = document.createElement("style");
      s.id = "po-css";
      s.textContent = CSS2;
      document.head.appendChild(s);
    }
    sloy.classList.add("po-sloy");
    const b = document.createElement("div");
    b.className = "po-b";
    const d = document.createElement("div");
    d.className = "po-d";
    const z = document.createElement("div");
    z.className = "po-z";
    d.appendChild(z);
    const p = document.createElement("div");
    p.className = "po-p";
    b.appendChild(d);
    b.appendChild(p);
    sloy.appendChild(b);
    return (t) => {
      const k = clamp2(t / konec, 0, 1);
      z.style.transform = `scaleX(${k.toFixed(4)})`;
      p.textContent = `${Math.round(k * 100)} %`;
      b.style.opacity = String(clamp2((ev.dur - t) / 0.35, 0, 1) * clamp2(t / 0.3, 0, 1));
    };
  }

  // ../teksty/pervyy-ekran-podpisi.json
  var pervyy_ekran_podpisi_default = {
    _: "\u041F\u043E\u0434\u043F\u0438\u0441\u0438 \u043D\u0430 \u043F\u043B\u0430\u0448\u043A\u0435 \u043A\u0443\u0440\u0441\u043E\u0440\u0430 \xABClaude\xBB \u0432 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u044D\u043A\u0440\u0430\u043D\u0430 (\u0441\u043B\u043E\u0432\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430 07.12): \u0447\u0442\u043E Claude \u0434\u0435\u043B\u0430\u0435\u0442 \u2014 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 \u0434\u0432\u0443\u0445 \u0441\u043B\u043E\u0432, \u0441\u0442\u0440\u043E\u0447\u043D\u044B\u043C\u0438. seychas \u2014 \u0447\u0442\u043E \u0434\u0435\u043B\u0430\u0435\u0442 \u0441\u0435\u0439\u0447\u0430\u0441, sdelal \u2014 \u0447\u0442\u043E \u0441\u0434\u0435\u043B\u0430\u043B; \u043A\u0430\u043A\u043E\u0439 \u043D\u0430\u0431\u043E\u0440 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C, \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446 \u0432 \u043E\u0431\u0440\u0430\u0437\u0446\u0435 (nastroyki.ts \u2192 podpisi). delo \u2014 \u0434\u0435\u043B\u043E \u0438\u0437 \u0434\u0435\u043C\u043E (sait/demo-montazh/src/nastroyki.ts); start \u2014 \u043D\u0430\u0447\u0430\u043B\u043E \u0446\u0438\u043A\u043B\u0430. \u0420\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0430 \u2014 sait/teksty/pervyy-ekran-animaciya.md.",
    dela: [
      { delo: "start", seychas: "Claude", sdelal: "Claude" },
      { delo: "zabral", seychas: "\u0437\u0430\u0431\u0438\u0440\u0430\u044E \u0432\u0438\u0434\u0435\u043E", sdelal: "\u0437\u0430\u0431\u0440\u0430\u043B \u0432\u0438\u0434\u0435\u043E" },
      { delo: "rez", seychas: "\u0440\u0435\u0436\u0443 \u043F\u0430\u0443\u0437\u044B", sdelal: "\u043E\u0431\u0440\u0435\u0437\u0430\u043B \u043F\u0430\u0443\u0437\u044B" },
      { delo: "sub", seychas: "\u0441\u0442\u0430\u0432\u043B\u044E \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044B", sdelal: "\u043D\u0430\u043B\u043E\u0436\u0438\u043B \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044B" },
      { delo: "anim", seychas: "\u0441\u0442\u0430\u0432\u043B\u044E \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438", sdelal: "\u043D\u0430\u043B\u043E\u0436\u0438\u043B \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438" },
      { delo: "muz", seychas: "\u0441\u0442\u0430\u0432\u043B\u044E \u043C\u0443\u0437\u044B\u043A\u0443", sdelal: "\u043D\u0430\u043B\u043E\u0436\u0438\u043B \u043C\u0443\u0437\u044B\u043A\u0443" },
      { delo: "vernul", seychas: "\u043E\u0442\u0434\u0430\u044E \u0440\u0438\u043B\u0441", sdelal: "\u0432\u0435\u0440\u043D\u0443\u043B \u0440\u0438\u043B\u0441" }
    ]
  };

  // src/plashka.ts
  var CSS3 = `
.sm-stage .ob-cur svg{width:calc(64px * var(--kursor,1.4));height:calc(78px * var(--kursor,1.4))}
.sm-stage .ob-cur .ob-pill{left:calc(54px * var(--kursor,1.4));top:calc(62px * var(--kursor,1.4));box-sizing:border-box;text-align:center;overflow:hidden;
 height:calc(58px * var(--plashka,2));line-height:calc(58px * var(--plashka,2));font-size:calc(34px * var(--plashka,2));padding:0 calc(24px * var(--plashka,2));
 border-radius:calc(29px * var(--plashka,2));background:var(--plashka-fon,#2A1D14);color:var(--plashka-tekst,#F6EEDC);box-shadow:0 calc(6px * var(--plashka,2)) calc(18px * var(--plashka,2)) rgba(20,12,6,.28)}
.sm-stage .ob-cur .ob-pill span{display:inline-block;white-space:nowrap}
.pc-chern{--plashka-fon:#1D1D1F;--plashka-tekst:#FFFFFF}
.pc-sin{--plashka-fon:#2F5FD6;--plashka-tekst:#FFFFFF}
`;
  var clamp3 = (v, a, b) => Math.min(b, Math.max(a, v));
  var seg2 = (t, a, b) => clamp3((t - a) / (b - a), 0, 1);
  var ez = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  var SMENA = 0.45;
  function plashka(stage, ev, nabor) {
    if (!document.getElementById("pk-css")) {
      const s = document.createElement("style");
      s.id = "pk-css";
      s.textContent = CSS3;
      document.head.appendChild(s);
    }
    const D = pervyy_ekran_podpisi_default;
    const dela = D.dela.filter((d) => d.delo === "start" || ev[d.delo] != null);
    const nachalo = dela.map((d) => d.delo === "start" ? 0 : ev[d.delo] - (d.delo === "zabral" ? 0.6 : 0.25));
    const pill = stage.querySelector('[data-a="cur"] .ob-pill');
    if (!pill) return null;
    pill.textContent = "";
    const span = document.createElement("span");
    pill.appendChild(span);
    const zamer = document.createElement("div");
    zamer.className = "ob-cur";
    zamer.style.cssText = "visibility:hidden;pointer-events:none";
    const zp = document.createElement("div");
    zp.className = "ob-pill";
    const zs = document.createElement("span");
    zp.appendChild(zs);
    zamer.appendChild(zp);
    (stage.querySelector(".sm-stage") || stage).appendChild(zamer);
    let klyuch = "", shir = [];
    const korn = getComputedStyle(document.documentElement);
    const izmerit = (n) => {
      const k = stage.getBoundingClientRect().width / 1080 || 1;
      shir = dela.map((d) => {
        zs.textContent = d[n];
        return zp.getBoundingClientRect().width / k;
      });
    };
    return (t) => {
      const n = nabor(), kl = `${n}|${korn.getPropertyValue("--plashka")}|${stage.getBoundingClientRect().width}`;
      if (kl !== klyuch) {
        klyuch = kl;
        izmerit(n);
      }
      let i = 0;
      nachalo.forEach((s, j) => {
        if (t >= s) i = j;
      });
      const k = i > 0 ? seg2(t, nachalo[i], nachalo[i] + SMENA) : 1, pred = Math.max(0, i - 1);
      const w = shir[pred] + (shir[i] - shir[pred]) * ez(k);
      pill.style.width = `${w}px`;
      span.textContent = k < 0.5 ? dela[pred][n] : dela[i][n];
      span.style.opacity = String(k < 0.5 ? 1 - 2 * k : 2 * k - 1);
      return { w, kursor: parseFloat(korn.getPropertyValue("--kursor")) || 1.4, plashka: parseFloat(korn.getPropertyValue("--plashka")) || 2, pill };
    };
  }

  // src/main.ts
  var KRAY = { x0: 50, y0: 90, pole: 40, NIZ: 190, POD: 74 };
  function zapusk(host, put = "./", sloyPolosy) {
    const s = document.createElement("style");
    s.textContent = SHRIFTY_CSS + CSS + `.sm-stage{background:var(--scena-fon,${NASTROYKI.fon})!important}`;
    document.head.appendChild(s);
    host.style.position = "relative";
    host.style.overflow = "hidden";
    const stage = document.createElement("div");
    stage.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0";
    host.appendChild(stage);
    const estZoom = !!(window.CSS && window.CSS.supports && window.CSS.supports("zoom", "0.5"));
    const masshtab = () => {
      const k = host.clientWidth / 1080;
      if (estZoom) stage.style.zoom = String(k);
      else stage.style.transform = `scale(${k})`;
    };
    new ResizeObserver(masshtab).observe(host);
    masshtab();
    const data = { ...NASTROYKI.data };
    for (const k of Object.keys(NASTROYKI.sklad)) data[k] = put + "sklad/" + NASTROYKI.sklad[k];
    zhdatShrifty().then(() => {
      var _a;
      const api = make(stage, data);
      let vbox = null, gotovyy = null, syroe = null;
      const video = (src) => {
        const v = document.createElement("video");
        Object.assign(v, { src, muted: true, playsInline: true, preload: "auto" });
        v.setAttribute("muted", "");
        v.setAttribute("playsinline", "");
        v.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover";
        return v;
      };
      if (api.slot) {
        vbox = document.createElement("div");
        vbox.style.cssText = "position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden;transform-origin:0 0;background:#000";
        syroe = video(put + NASTROYKI.video);
        vbox.appendChild(syroe);
        gotovyy = video(put + NASTROYKI.gotovyy);
        gotovyy.style.opacity = "0";
        vbox.appendChild(gotovyy);
        api.slot.appendChild(vbox);
      }
      const kl = (x) => Math.min(1, Math.max(0, x)), lerp2 = (a, b, k) => a + (b - a) * k;
      const W2 = window, ev = NASTROYKI.ev, adres = new URLSearchParams(location.search);
      const stop = adres.get("t"), tempAdres = parseFloat(adres.get("temp") || "") || NASTROYKI.temp;
      const P_ = NASTROYKI.polosa, po = sloyPolosy ? polosa(sloyPolosy, ev, ((_a = ev[P_.do]) != null ? _a : ev.dur) + P_.plus) : null;
      const pk = plashka(stage, ev, () => W2.__PODPISI || NASTROYKI.podpisi);
      const ez2 = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const dela = NASTROYKI.data.dela;
      const TR = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/, MIR = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/;
      const ugly = (s2) => {
        const u = { X: 0, Y: 0, Z: 0 };
        s2.replace(/rotate([XYZ])\(([-\d.]+)deg\)/g, (_x, o, g) => (u[o] = +g, ""));
        return u;
      };
      const $ = (a) => stage.querySelector(`[data-a="${a}"]`);
      let stoyanka = null;
      const snyat = (tP) => {
        if (stoyanka && stoyanka.tP === tP) return stoyanka;
        api.render(tP, ev);
        const m = MIR.exec($("world").style.transform), c = TR.exec($("cur").style.transform), n = $("nakl");
        const A = { tx: +m[1], ty: +m[2], s: +m[3] };
        stoyanka = {
          tP,
          A,
          cur: c ? { x: (+c[1] - A.tx) / A.s, y: (+c[2] - A.ty) / A.s } : null,
          nakl: ugly(n.style.transform),
          naklStr: n.style.transform,
          naklOrigin: n.style.transformOrigin
        };
        return stoyanka;
      };
      const kamera = (t) => {
        const K = { ...NASTROYKI.kamera, ...W2.__KAM || {} }, tA = ev[K.delo];
        const sled = dela[dela.indexOf(K.delo) + 1], tB = sled ? ev[sled] : ev.dur;
        if (tA == null) return;
        const tP = tA - K.do;
        if (t < tP || t > tB) return;
        const P0 = snyat(tP);
        api.render(t, ev);
        const wIn = ez2(kl((t - tP) / Math.max(0.01, K.vhod))), wOut = ez2(kl((t - tB + K.vyhod) / Math.max(0.01, K.vyhod)));
        const mir = $("world"), reel = $("reel"), m = mir && MIR.exec(mir.style.transform), mr = reel && TR.exec(reel.style.transform);
        if (!mir || !m || !reel || !mr) return;
        const A = { tx: +m[1], ty: +m[2], s: +m[3] };
        const rx = +mr[1], ry = +mr[2], rw = parseFloat(reel.style.width), rh = parseFloat(reel.style.height);
        const P = { x: (rx - A.tx) / A.s, y: (ry - A.ty) / A.s, w: rw / A.s, h: rh / A.s };
        const f = { x: P.x + P.w * K.x, y: P.y + P.h * K.y };
        const centr = (c, vys) => ({ x: (540 - c.tx) / c.s, y: (vys - c.ty) / c.s });
        const smes = (a, b, va, vb, k) => {
          const ca = centr(a, va), cb = centr(b, vb);
          const s2 = Math.exp(lerp2(Math.log(a.s), Math.log(b.s), k)), x = lerp2(ca.x, cb.x, k), y = lerp2(ca.y, cb.y, k), v2 = lerp2(va, vb, k);
          return { s: s2, tx: 540 - s2 * x, ty: v2 - s2 * y };
        };
        const B = { s: K.shir, tx: 540 - K.shir * f.x, ty: K.vys - K.shir * f.y };
        const C = smes(smes(P0.A, B, 960, 960, wIn), A, 960, 960, wOut);
        mir.style.transform = `translate(${C.tx}px,${C.ty}px) scale(${C.s})`;
        const v = (x, y) => ({ x: C.tx + C.s * x, y: C.ty + C.s * y });
        const p0 = v(P.x, P.y), nw = P.w * C.s, nh = P.h * C.s;
        reel.style.transform = `translate(${p0.x}px,${p0.y}px)`;
        reel.style.width = `${nw}px`;
        reel.style.height = `${nh}px`;
        reel.style.borderRadius = `${(parseFloat(reel.style.borderRadius) || 0) * C.s / A.s}px`;
        if (api.slot) {
          const sw = Math.max(nw, nh * 9 / 16), sh = sw * 16 / 9;
          Object.assign(api.slot.style, { left: `${(nw - sw) / 2}px`, top: `${(nh - sh) / 2}px`, width: `${sw}px`, height: `${sh}px` });
        }
        const cur = $("cur"), mc = cur && /translate\(([-\d.]+)px,\s*([-\d.]+)px\)(.*)/.exec(cur.style.transform);
        if (cur && mc && P0.cur) {
          const sejchas = { x: (+mc[1] - A.tx) / A.s, y: (+mc[2] - A.ty) / A.s };
          const q3 = v(lerp2(P0.cur.x, sejchas.x, wOut), lerp2(P0.cur.y, sejchas.y, wOut));
          cur.style.transform = `translate(${q3.x}px,${q3.y}px)${wOut > 0.5 ? mc[3] : " scale(1)"}`;
        }
        const nakl = $("nakl");
        if (nakl) {
          const u0 = P0.nakl, u1 = ugly(nakl.style.transform), d = 1 - wIn * (1 - K.naklon);
          const per = (/perspective\([^)]*\)/.exec(nakl.style.transform || P0.naklStr) || ["perspective(1700px)"])[0];
          if (!nakl.style.transform) nakl.style.transformOrigin = P0.naklOrigin;
          const r = (o) => lerp2(u0[o] * d, u1[o], wOut);
          nakl.style.transform = `${per} rotateX(${r("X")}deg) rotateY(${r("Y")}deg) rotateZ(${r("Z")}deg)`;
        }
      };
      const sinhron = (v, nado, skor, stoim) => {
        if (stoim) {
          if (!v.paused) v.pause();
          if (Math.abs(v.currentTime - nado) > 0.03) v.currentTime = nado;
          return;
        }
        if (Math.abs(v.playbackRate - skor) > 1e-3) v.playbackRate = skor;
        if (v.paused) v.play().catch(() => {
        });
        if (Math.abs(v.currentTime - nado) > 0.25) v.currentTime = nado;
      };
      let tc = 0, pred = performance.now();
      const kadr = (now) => {
        var _a2;
        const temp = W2.__TEMP != null ? +W2.__TEMP : tempAdres, dt = Math.min(0.1, (now - pred) / 1e3);
        pred = now;
        if (W2.__SKOK != null) {
          tc = +W2.__SKOK;
          W2.__SKOK = null;
        }
        if (W2.__T != null) tc = +W2.__T;
        const stoim = !!W2.__PAUZA || W2.__T != null || stop != null;
        if (!stoim) tc = (tc + dt * temp) % ev.dur;
        const t = stop != null ? parseFloat(stop) : tc;
        W2.__TSEK = t;
        api.render(t, ev);
        kamera(t);
        if (api.slot) {
          const okno = api.slot.parentElement, ow = parseFloat(okno.style.width) || 0, oh = parseFloat(okno.style.height) || 0;
          if (ow >= 1080 && oh >= 1920) {
            const w = Math.max(ow, oh * 9 / 16), h = w * 16 / 9;
            Object.assign(api.slot.style, { left: `${(ow - w) / 2}px`, top: `${(oh - h) / 2}px`, width: `${w}px`, height: `${h}px` });
          }
        }
        const pl = pk ? pk(t) : null;
        const cur = $("cur"), m = cur && /translate\(([-\d.]+)px,\s*([-\d.]+)px\)(.*)/.exec(cur.style.transform);
        if (cur && m) {
          const ck = pl ? pl.kursor : 1, pw = pl ? pl.w : 0, ph = pl ? 58 * pl.plashka : 58, pod = KRAY.POD * ck;
          const x = Math.min(Math.max(+m[1], KRAY.x0), 1080 - KRAY.x0), y = Math.min(Math.max(+m[2], KRAY.y0), 1920 - KRAY.NIZ - pod - ph);
          cur.style.transform = `translate(${x}px,${y}px)${m[3]}`;
          const vid = Math.min(1, t / 0.4, (ev.dur - t) / 0.3);
          cur.style.opacity = String(Math.max(0, vid));
          if (pl) {
            const levo = Math.min(Math.max(x - pw / 2, KRAY.pole), 1080 - KRAY.pole - pw);
            pl.pill.style.left = `${levo - x}px`;
            pl.pill.style.top = `${pod}px`;
          }
        }
        const pr = { ...NASTROYKI.proyavka, ...W2.__PROYAVKA || {} }, ts = ((_a2 = ev[NASTROYKI.stalo]) != null ? _a2 : 1e9) + pr.cherez, Vr = NASTROYKI.vremya;
        const seredina = ts + pr.za / 2, kSyr = Vr.syroe / seredina;
        if (syroe) sinhron(syroe, Math.min(Vr.syroeKonec, t * kSyr), kSyr * temp, stoim);
        if (gotovyy) {
          gotovyy.style.opacity = String(kl((t - ts) / Math.max(0.01, pr.za)));
          const L = Vr.gotovyyKonec, g = Vr.gotovyy + (t - seredina);
          sinhron(gotovyy, (g % L + L) % L, temp, stoim);
        }
        if (po) po(t);
        if (vbox && api.slot) vbox.style.transform = `scale(${(parseFloat(getComputedStyle(api.slot).width) || 1080) / 1080})`;
        requestAnimationFrame(kadr);
      };
      requestAnimationFrame(kadr);
    });
  }
  window.rilsometDemo = zapusk;
})();
