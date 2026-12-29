// Videos laufen nur, solange man sie sieht. Wer Bewegung abgeschaltet hat, startet sie selbst.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const film of document.querySelectorAll('.film')) {
  const video = film.querySelector('video');
  const halt = film.querySelector('.halt');
  let angehalten = ruhig;
  const beschriften = () => { halt.textContent = angehalten ? 'Play' : 'Pause'; };
  beschriften();
  halt.addEventListener('click', () => {
    angehalten = !angehalten;
    beschriften();
    angehalten ? video.pause() : video.play().catch(() => {});
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !angehalten) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.25 }).observe(video);
}
