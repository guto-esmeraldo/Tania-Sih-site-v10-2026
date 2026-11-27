(() => {
  'use strict';

  /* O catálogo é mantido em HTML. Duplique um article[data-catalog-book]
     para outro título e um link.catalog-cover para outra edição. */
  const language = document.documentElement.lang.split('-')[0];
  const messages = {
    pt: { previous: 'Edição anterior', next: 'Próxima edição', covers: 'Capas de', languages: 'Idiomas de', of: 'de' },
    en: { previous: 'Previous edition', next: 'Next edition', covers: 'Covers of', languages: 'Languages of', of: 'of' },
    es: { previous: 'Edición anterior', next: 'Siguiente edición', covers: 'Portadas de', languages: 'Idiomas de', of: 'de' }
  };
  const t = messages[language] || messages.pt;
  const icon = direction => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${direction < 0 ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'}"/></svg>`;

  document.querySelectorAll('[data-catalog-book]').forEach((card, number) => {
    const track = card.querySelector('.catalog-track');
    const links = [...track.querySelectorAll('.catalog-cover')];
    const title = card.querySelector('.catalog-title').textContent.trim();
    const navigation = card.querySelector('.catalog-navigation');
    const options = card.querySelector('.catalog-languages');
    const status = card.querySelector('.catalog-status');
    if (!links.length) return;

    options.setAttribute('aria-label', `${t.languages} ${title}`);
    track.id = `catalog-track-${number + 1}`;
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', `${t.covers} ${title}`);

    if (links.length === 1) {
      const label = document.createElement('span');
      label.className = 'catalog-single-language';
      label.textContent = links[0].dataset.language;
      options.append(label);
      card.dataset.ready = 'true';
      return;
    }

    track.tabIndex = 0;
    track.setAttribute('aria-roledescription', 'carousel');
    const arrows = document.createElement('div');
    arrows.className = 'catalog-arrows';
    arrows.innerHTML = `<button type="button" class="catalog-prev">${icon(-1)}</button><button type="button" class="catalog-next">${icon(1)}</button>`;
    navigation.append(arrows);

    const previous = arrows.querySelector('.catalog-prev');
    const next = arrows.querySelector('.catalog-next');
    previous.setAttribute('aria-label', `${t.previous}: ${title}`);
    next.setAttribute('aria-label', `${t.next}: ${title}`);
    previous.setAttribute('aria-controls', track.id);
    next.setAttribute('aria-controls', track.id);

    let current = 0;
    const buttons = links.map((link, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = link.dataset.code;
      button.setAttribute('aria-label', `${link.dataset.language}: ${title}`);
      button.setAttribute('aria-controls', track.id);
      button.addEventListener('click', () => go(index));
      options.append(button);
      return button;
    });

    function render() {
      buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === current)));
      links.forEach((link, index) => { link.inert = index !== current; });
      previous.disabled = current === 0;
      next.disabled = current === links.length - 1;
      status.textContent = `${links[current].dataset.language}, ${current + 1} ${t.of} ${links.length}`;
    }

    function go(index) {
      const coverFocused = links.includes(document.activeElement);
      current = Math.max(0, Math.min(links.length - 1, index));
      track.scrollTo({ left: current * track.clientWidth, behavior: 'instant' });
      render();
      if (coverFocused) track.focus({ preventScroll: true });
    }

    previous.addEventListener('click', () => go(current - 1));
    next.addEventListener('click', () => go(current + 1));
    track.addEventListener('scroll', () => {
      if (!track.clientWidth) return;
      current = Math.max(0, Math.min(links.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
      render();
    }, { passive: true });
    track.addEventListener('keydown', event => {
      const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: links.length - 1 }[event.key];
      if (target !== undefined) { event.preventDefault(); go(target); }
    });

    new ResizeObserver(() => { if (track.clientWidth) go(current); }).observe(track);
    card.dataset.ready = 'true';
    render();
  });
})();