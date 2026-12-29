// Ronaxi von oben, mit seinen echten Maßen (mm). Er läuft im Tripod-Gang der Maus oder dem Finger nach.
{
  const flaeche = document.getElementById('auslauf');
  const stift = flaeche.getContext('2d');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hüften: Lage und Richtung aus seiner Konfiguration. Gruppe 0 und 1 wechseln sich ab.
  const beine = [
    { x: 40.9, y: 70.84, w: 60, g: 0 }, { x: 81.8, y: 0, w: 0, g: 1 }, { x: 40.9, y: -70.84, w: -60, g: 0 },
    { x: -40.9, y: 70.84, w: 120, g: 1 }, { x: -81.8, y: 0, w: 180, g: 0 }, { x: -40.9, y: -70.84, w: 240, g: 1 },
  ].map(b => ({ ...b, w: b.w * Math.PI / 180, fuss: null, von: null, hoch: 0 }));
  const REICHWEITE = 98, KNIE = 58, SCHRITT = 0.2, TEMPO = 330;

  let breite = 0, hoehe = 0, massstab = 1, sichtbar = false, zuletzt = 0, laeuft = false;
  const er = { x: 0, y: 0, r: 0, vx: 0, vy: 0, dreh: 0 };
  let ziel = null, gruppe = 0, takt = 1, ruhe = 2, selbst = 0;

  // Roboter-Koordinaten (vorne ist +y) auf die Fläche (y nach unten)
  const nach = (x, y) => {
    const c = Math.cos(er.r), s = Math.sin(er.r);
    return { x: er.x + (x * c + y * s) * massstab, y: er.y + (x * s - y * c) * massstab };
  };
  const huefte = b => nach(b.x, b.y);
  const stand = b => nach(b.x + Math.cos(b.w) * REICHWEITE, b.y + Math.sin(b.w) * REICHWEITE);

  function groesse() {
    const f = Math.min(devicePixelRatio || 1, 2);
    const neu = !breite;
    const alt = breite;
    breite = flaeche.clientWidth; hoehe = flaeche.clientHeight;
    flaeche.width = breite * f; flaeche.height = hoehe * f;
    stift.setTransform(f, 0, 0, f, 0, 0);
    massstab = Math.min(1, breite / 620) * 0.92;
    er.x = neu ? breite * (breite < 700 ? 0.5 : 0.68) : er.x * breite / alt;
    er.y = neu ? hoehe * (breite < 700 ? 0.66 : 0.52) : Math.min(er.y, hoehe - 60);
    if (neu) er.r = -0.5;
    beine.forEach(b => { b.fuss = stand(b); b.hoch = 0; });
    takt = 1;
    malen();
  }

  function schritt(dt) {
    // Ohne Besuch dreht er langsam seine Runde
    let z = ziel;
    if (!z) {
      selbst += dt * 0.5;
      const schmal = breite < 700;   // am Handy steht der Text oben, also weiter unten laufen
      z = { x: breite * (schmal ? 0.5 + 0.12 * Math.cos(selbst) : 0.64 + 0.2 * Math.cos(selbst)), y: hoehe * (schmal ? 0.66 + 0.08 * Math.sin(selbst * 2) : 0.5 + 0.14 * Math.sin(selbst * 2)) };
    }
    const dx = z.x - er.x, dy = z.y - er.y, weit = Math.hypot(dx, dy);
    const abstand = ziel ? 105 * massstab : 10;
    const v = Math.min(TEMPO * massstab, Math.max(0, weit - abstand) * 2.4) * (ziel ? 1 : 0.35);
    er.vx += ((weit ? dx / weit * v : 0) - er.vx) * Math.min(1, dt * 7);
    er.vy += ((weit ? dy / weit * v : 0) - er.vy) * Math.min(1, dt * 7);
    let a = 0;
    if (weit > 20) {
      a = Math.atan2(dx, -dy) - er.r;
      a = Math.atan2(Math.sin(a), Math.cos(a));
    }
    er.dreh = Math.max(-2.4, Math.min(2.4, a * 3.2)) * (v > 4 || Math.abs(a) > 0.25 ? 1 : 0);
    er.x += er.vx * dt; er.y += er.vy * dt; er.r += er.dreh * dt;
    er.x = Math.max(70 * massstab, Math.min(breite - 70 * massstab, er.x));
    er.y = Math.max(70 * massstab, Math.min(hoehe - 70 * massstab, er.y));

    // Gang: eine Dreiergruppe schwingt, die andere steht fest auf dem Boden
    const daneben = Math.max(...beine.map(b => { const s = stand(b); return Math.hypot(s.x - b.fuss.x, s.y - b.fuss.y); }));
    if (takt >= 1) {
      if (daneben > 14 * massstab) ruhe = 2;
      if (ruhe > 0) {
        gruppe = 1 - gruppe; takt = 0; ruhe--;
        beine.forEach(b => { if (b.g === gruppe) b.von = { ...b.fuss }; });
      }
    }
    if (takt < 1) {
      takt = Math.min(1, takt + dt / SCHRITT);
      const t = takt * takt * (3 - 2 * takt);
      for (const b of beine) {
        if (b.g !== gruppe) { b.hoch = 0; continue; }
        const s = stand(b), vor = SCHRITT * 0.55;
        // Beim Drehen muss der Fuß weiter vorgreifen
        const zx = s.x + er.vx * vor - (s.y - er.y) * er.dreh * vor;
        const zy = s.y + er.vy * vor + (s.x - er.x) * er.dreh * vor;
        b.fuss = { x: b.von.x + (zx - b.von.x) * t, y: b.von.y + (zy - b.von.y) * t };
        b.hoch = takt < 1 ? Math.sin(Math.PI * takt) : 0;
      }
    }
  }

  const linie = (a, b, d, f) => {
    stift.strokeStyle = f; stift.lineWidth = d * massstab;
    stift.beginPath(); stift.moveTo(a.x, a.y); stift.lineTo(b.x, b.y); stift.stroke();
  };
  const punkt = (p, r, f) => { stift.fillStyle = f; stift.beginPath(); stift.arc(p.x, p.y, r * massstab, 0, 7); stift.fill(); };

  function malen() {
    stift.clearRect(0, 0, breite, hoehe);
    stift.lineCap = 'round';
    if (ziel) {
      stift.strokeStyle = '#cf3222'; stift.lineWidth = 3;
      stift.beginPath(); stift.arc(ziel.x, ziel.y, 11, 0, 7); stift.stroke();
    }
    // Schatten der Beine in der Luft
    for (const b of beine) punkt({ x: b.fuss.x + b.hoch * 9, y: b.fuss.y + b.hoch * 13 }, 9, `rgb(23 20 15/${0.3 - b.hoch * 0.16})`);
    for (const b of beine) {
      const h = huefte(b), f = { x: b.fuss.x, y: b.fuss.y - b.hoch * 15 * massstab };
      const l = Math.hypot(f.x - h.x, f.y - h.y) || 1, k = Math.min(0.64, KNIE * massstab / l);
      const knie = { x: h.x + (f.x - h.x) * k, y: h.y + (f.y - h.y) * k };
      linie(knie, f, 15, '#17140f');
      linie(h, knie, 25, '#17140f'); linie(h, knie, 12, '#cf3222');
      punkt(knie, 12, '#17140f'); punkt(f, 6 + b.hoch * 2, b.hoch > 0.05 ? '#fff' : '#17140f');
    }
    // Körper: schwarze Platte, vorne das weiße Visier mit zwei Augen
    const ecken = (r, n = 6) => {
      stift.beginPath();
      for (let i = 0; i < n; i++) { const w = i / n * 2 * Math.PI, p = nach(Math.cos(w) * r, Math.sin(w) * r); i ? stift.lineTo(p.x, p.y) : stift.moveTo(p.x, p.y); }
      stift.closePath();
    };
    stift.lineJoin = 'round';
    ecken(76); stift.fillStyle = stift.strokeStyle = '#cf3222'; stift.lineWidth = 14 * massstab; stift.fill(); stift.stroke();
    ecken(60); stift.fillStyle = stift.strokeStyle = '#17140f'; stift.lineWidth = 12 * massstab; stift.fill(); stift.stroke();
    linie(nach(-31, 72), nach(31, 72), 25, '#fff');
    linie(nach(-17, 72), nach(-13, 72), 11, '#2c5fd0'); linie(nach(13, 72), nach(17, 72), 11, '#2c5fd0');
  }

  function bild(jetzt) {
    if (!sichtbar) { laeuft = false; return; }
    const dt = Math.min(0.04, (jetzt - zuletzt) / 1000 || 0.016);
    zuletzt = jetzt;
    if (!ruhig || ziel) schritt(dt);
    malen();
    requestAnimationFrame(bild);
  }

  const zeigen = e => {
    const r = flaeche.getBoundingClientRect();
    ziel = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  flaeche.addEventListener('pointermove', zeigen);
  flaeche.addEventListener('pointerdown', zeigen);
  flaeche.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { ziel = null; selbst = 0; } });

  new ResizeObserver(groesse).observe(flaeche);
  new IntersectionObserver(([e]) => {
    sichtbar = e.isIntersecting;
    if (sichtbar && !laeuft) { laeuft = true; zuletzt = performance.now(); requestAnimationFrame(bild); }
  }).observe(flaeche);
}
