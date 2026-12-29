// SWA zum Ausprobieren. Sechs lose Kabel an einem Stecker, zwei sind vertauscht.
// Das Gerät kennt nur den Pin und den Plan. Den Aufdruck vergleicht der Mensch.
{
  const aufdruck = ['K1', 'K2', 'K3', 'K5', 'K4', 'K6'];   // steht auf dem Kabel, von Pin 1 bis 6
  const plan = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'];
  const laenge = [88, 100, 80, 94, 84, 97];                // in Prozent, damit es wie echte lose Enden aussieht

  const strang = document.getElementById('strang');
  const soll = document.getElementById('soll');
  const pin = document.getElementById('pin');
  const volt = document.getElementById('volt');
  const urteil = document.getElementById('urteil');
  const schirm = document.getElementById('schirm');

  strang.innerHTML = '<span class="stecker" aria-hidden="true"></span>' +
    aufdruck.map((k, i) => `<button type="button" class="ader" style="--l:${laenge[i]}%" aria-label="Kabel mit Aufdruck ${k} antippen"><span>${k}</span></button>`).join('') +
    '<svg class="finger" viewBox="0 0 480 54" aria-hidden="true"><path d="M27 5H470V49H27A22 22 0 0 1 27 5Z"/><path class="nagel" d="M22 11H44A8 8 0 0 1 44 25H17A20 20 0 0 1 22 11Z"/><path class="band" d="M150 1H196V53H150Z"/></svg>';

  const adern = [...strang.querySelectorAll('.ader')];
  const finger = strang.querySelector('.finger');
  let loslassen;

  function antippen(i) {
    const ader = adern[i];
    const passt = aufdruck[i] === plan[i];
    clearTimeout(loslassen);
    finger.style.top = ader.offsetTop + ader.offsetHeight / 2 + 'px';
    finger.style.left = ader.offsetLeft + ader.offsetWidth + 'px';
    finger.classList.add('dran');
    adern.forEach(a => a.classList.toggle('an', a === ader));
    ader.classList.add(passt ? 'gut' : 'falsch');
    soll.textContent = plan[i];
    pin.textContent = 'Pin ' + (i + 1);
    volt.textContent = '0,45\u00a0V';
    schirm.classList.add('kontakt');
    urteil.textContent = passt ? `Aufdruck ${aufdruck[i]}. Passt.` : `Aufdruck ${aufdruck[i]}. Vertauscht!`;
    urteil.className = 'urteil ' + (passt ? 'gut' : 'falsch');
    loslassen = setTimeout(() => {
      finger.classList.remove('dran');
      ader.classList.remove('an');
      schirm.classList.remove('kontakt');
      volt.textContent = '5,0\u00a0V';
    }, 650);
  }

  // Tak, tak, tak: einmal von selbst durchgehen, sobald man hinscrollt. Wer selbst tippt, übernimmt.
  let takt;
  const stopp = () => { clearInterval(takt); takt = null; };
  adern.forEach((a, i) => a.addEventListener('click', () => {
    stopp();
    urteil.setAttribute('aria-live', 'polite');
    antippen(i);
  }));
  strang.addEventListener('pointerover', e => {
    const i = adern.indexOf(e.target.closest('.ader'));
    if (i >= 0 && e.pointerType === 'mouse' && !takt) antippen(i);
  });
  new IntersectionObserver(([e], beobachter) => {
    if (!e.isIntersecting) return;
    beobachter.disconnect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0;
    takt = setInterval(() => { antippen(i++); if (i === adern.length) stopp(); }, 900);
  }, { threshold: 0.6 }).observe(strang);
}
