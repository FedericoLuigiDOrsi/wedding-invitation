// F51 scheda 2: regole comuni alle finestre (menu e luoghi).
// A1: dietro una finestra aperta la pagina sta ferma. B1: «indietro» chiude la finestra invece di lasciare l'invito.
let lockedY = 0;
export function lockScroll() {
  lockedY = scrollY;
  document.body.style.setProperty('--sheet-scroll-top', `${-lockedY}px`);
  [document.documentElement, document.body].forEach(el => el.classList.add('sheet-scroll-locked'));
}
export function unlockScroll() {
  [document.documentElement, document.body].forEach(el => el.classList.remove('sheet-scroll-locked'));
  document.body.style.removeProperty('--sheet-scroll-top');
  scrollTo(0, lockedY);
  return lockedY;
}

// Una voce di cronologia per finestra aperta. Il ripristino della posizione resta manuale finché la voce non è tolta,
// e chi deve scorrere (voce del menu) aspetta il ritorno: in WebKit il ritorno interrompe uno scorrimento già partito
// (nella cornice desktop arriva dopo ~0,5 s).
let onBack = null;
const pendingBacks = []; // ritorni chiesti dalla pagina e non ancora arrivati: non devono chiudere una finestra aperta nel frattempo
addEventListener('popstate', () => {
  if (pendingBacks.length) pendingBacks.shift()();
  else { const close = onBack; onBack = null; close?.(); }
});
export function pushWindow(close) {
  onBack = close;
  history.scrollRestoration = 'manual';
  history.pushState({ finestra: true }, '');
}
// Chiusura dalla pagina (Chiudi, Esc, tocco fuori, voce del menu): toglie la voce aggiunta.
// Si risolve all'arrivo del ritorno (ponytail: 1 s di riserva se non arriva, poi si scorre comunque).
export function popWindow() {
  if (!onBack) return Promise.resolve();
  onBack = null;
  return new Promise(done => {
    const timer = setTimeout(done, 1000);
    // al fotogramma dopo: WebKit nella cornice ignora uno scorrimento chiesto dentro il popstate
    pendingBacks.push(() => { clearTimeout(timer); requestAnimationFrame(() => done()); });
    history.back();
  });
}
