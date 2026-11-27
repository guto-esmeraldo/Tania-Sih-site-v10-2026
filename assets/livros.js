(() => {
  'use strict';

  /* Cada edição é um article em livros.html. Este arquivo atende a todas as
     edições automaticamente: nenhum conteúdo editorial fica no JavaScript. */
  const messages = {
    pt: { previous: 'Edição anterior', next: 'Próxima edição', gallery: 'Edições do livro', close: 'Fechar capa ampliada', enlarge: 'Ampliar capa', menu: 'Abrir menu', closeMenu: 'Fechar menu' },
    en: { previous: 'Previous edition', next: 'Next edition', gallery: 'Book editions', close: 'Close enlarged cover', enlarge: 'Enlarge cover', menu: 'Open menu', closeMenu: 'Close menu' },
    es: { previous: 'Edición anterior', next: 'Siguiente edición', gallery: 'Ediciones del libro', close: 'Cerrar portada ampliada', enlarge: 'Ampliar portada', menu: 'Abrir menú', closeMenu: 'Cerrar menú' }
  };
  const t = messages[document.documentElement.lang.split('-')[0]] || messages.pt;

  const dialog = document.querySelector('.book-lightbox');
  if (dialog) {
    const dialogImage = dialog.querySelector('.book-lightbox-image');
    const dialogCaption = dialog.querySelector('#cover-caption');
    const dialogWindow = dialog.querySelector('.book-lightbox-window');
    const closeButton = dialog.querySelector('.book-lightbox-close');
    let opener = null;

    closeButton.setAttribute('aria-label', t.close);
    document.querySelectorAll('.book-cover-link').forEach(link => {
      const image = link.querySelector('img');
      if (!image) return;
      link.setAttribute('aria-label', `${t.enlarge}: ${image.alt}`);
      link.addEventListener('click', event => {
        event.preventDefault();
        opener = link;
        dialogImage.src = link.href;
        dialogImage.alt = image.alt;
        dialogWindow.style.cssText = link.querySelector('.book-cover-window')?.style.cssText || '';
        dialogCaption.textContent = image.alt;
        if (!dialog.open) dialog.showModal();
        document.body.classList.add('has-book-lightbox');
        closeButton.focus();
      });
    });

    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('has-book-lightbox');
      dialogImage.removeAttribute('src');
      opener?.focus({ preventScroll: true });
    });
  }

  document.querySelectorAll('[data-book-slider]').forEach((slider, number) => {
    const track = slider.querySelector('.book-track');
    const editions = [...track.querySelectorAll('.book-edition')];
    const navigation = slider.querySelector('.book-navigation');
    if (editions.length < 2) return;

    const options = slider.querySelector('.book-language-options');
    const previous = slider.querySelector('.book-prev');
    const next = slider.querySelector('.book-next');
    const position = slider.querySelector('.book-position');
    let current = 0;
    let scrollingTo = null;

    track.id = `book-editions-${number + 1}`;
    track.tabIndex = 0;
    track.setAttribute('role', 'region');
    track.setAttribute('aria-roledescription', 'carousel');
    track.setAttribute('aria-label', t.gallery);
    previous.setAttribute('aria-label', t.previous);
    next.setAttribute('aria-label', t.next);
    previous.setAttribute('aria-controls', track.id);
    next.setAttribute('aria-controls', track.id);
    navigation.hidden = false;

    const buttons = editions.map((edition, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = edition.dataset.language || edition.lang;
      button.lang = document.documentElement.lang;
      button.setAttribute('aria-controls', track.id);
      button.addEventListener('click', () => go(index));
      options.append(button);
      return button;
    });

    function updateOptionsFade() {
      const overflows = options.scrollWidth > options.clientWidth + 1;
      options.classList.toggle('is-scrollable', overflows);
      options.classList.toggle('has-fade-left', overflows && options.scrollLeft > 4);
      options.classList.toggle('has-fade-right', overflows && options.scrollLeft + options.clientWidth < options.scrollWidth - 4);
    }

    function fitTrackHeight() {
      if (matchMedia('(max-width: 799px)').matches) {
        track.style.height = `${Math.ceil(editions[current].getBoundingClientRect().height)}px`;
      } else {
        track.style.removeProperty('height');
      }
    }

    function render() {
      buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === current)));
      previous.disabled = current === 0;
      next.disabled = current === editions.length - 1;
      position.textContent = `${String(current + 1).padStart(2, '0')} / ${String(editions.length).padStart(2, '0')}`;
      editions.forEach((edition, index) => { edition.inert = index !== current; });
      fitTrackHeight();

      const selected = buttons[current];
      if (options.scrollWidth > options.clientWidth) {
        const left = selected.offsetLeft - options.offsetLeft;
        if (left < options.scrollLeft || left + selected.offsetWidth > options.scrollLeft + options.clientWidth) {
          options.scrollTo({ left: Math.max(0, left - (options.clientWidth - selected.offsetWidth) / 2), behavior: 'instant' });
        }
      }
      updateOptionsFade();
    }

    function go(index, smooth = false) {
      current = Math.max(0, Math.min(editions.length - 1, index));
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollingTo = smooth && !reduced ? current : null;
      track.scrollTo({ left: current * track.clientWidth, behavior: smooth && !reduced ? 'smooth' : 'instant' });
      render();
    }

    function updateFromScroll() {
      if (!track.clientWidth) return;
      current = Math.max(0, Math.min(editions.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
      render();
    }

    options.addEventListener('scroll', updateOptionsFade, { passive: true });
    track.addEventListener('scroll', () => { if (scrollingTo === null) updateFromScroll(); }, { passive: true });
    track.addEventListener('scrollend', () => { scrollingTo = null; updateFromScroll(); });
    track.addEventListener('pointerdown', () => { scrollingTo = null; }, { passive: true });
    track.addEventListener('wheel', () => { scrollingTo = null; }, { passive: true });
    previous.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    track.addEventListener('keydown', event => {
      const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: editions.length - 1 }[event.key];
      if (target !== undefined) { event.preventDefault(); go(target, false); }
    });

    new ResizeObserver(() => {
      if (track.clientWidth) go(current, false);
      updateOptionsFade();
    }).observe(track);

    const heightObserver = new ResizeObserver(fitTrackHeight);
    editions.forEach(edition => heightObserver.observe(edition));
    render();
  });

  const menuButton = document.querySelector('.menu-button');
  const menu = document.querySelector('#menu-principal');
  if (menuButton && menu) {
    function setMenu(open) {
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? t.closeMenu : t.menu);
      menu.classList.toggle('is-open', open);
    }
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') { setMenu(false); menuButton.focus(); }
    });
  }
})();