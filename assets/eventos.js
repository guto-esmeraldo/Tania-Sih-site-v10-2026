/* Todo o conteúdo é editado em eventos.html.
   Este arquivo atende automaticamente a todos os anos e galerias. */
(function () {
  'use strict';

  const labels = {
    pt: { event: 'evento', events: 'eventos', previous: 'Fotos anteriores', next: 'Próximas fotos', menu: 'Abrir menu', closeMenu: 'Fechar menu' },
    en: { event: 'event', events: 'events', previous: 'Previous photos', next: 'Next photos', menu: 'Open menu', closeMenu: 'Close menu' },
    es: { event: 'evento', events: 'eventos', previous: 'Fotos anteriores', next: 'Fotos siguientes', menu: 'Abrir menú', closeMenu: 'Cerrar menú' }
  };
  const t = labels[document.documentElement.lang.split('-')[0]] || labels.pt;
  const years = [...document.querySelectorAll('.year-item')];
  const yearButtons = [...document.querySelectorAll('.year-links [data-year]')];
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function selectYear(year) {
    yearButtons.forEach(button => {
      const selected = button.dataset.year === String(year);
      button.classList.toggle('selected', selected);
      if (selected) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  function openYear(year, updateUrl, scroll) {
    const details = document.getElementById(`ano-${year}`);
    if (!details) return;
    details.open = true;
    selectYear(year);
    if (updateUrl) history.replaceState(null, '', `#ano-${year}`);
    if (scroll) requestAnimationFrame(() => details.scrollIntoView({
      behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start'
    }));
  }

  yearButtons.forEach(button => {
    button.addEventListener('click', () => openYear(button.dataset.year, true, true));
  });
  years.forEach(details => {
    const events = details.querySelectorAll(':scope > .year-content > .event');
    details.querySelector('.year-description').textContent = events.length
      ? `${events.length} ${events.length === 1 ? t.event : t.events}` : '—';
    details.querySelector('.year-trigger').addEventListener('click', () => selectYear(details.dataset.year));
  });

  const openFromHash = () => {
    const match = location.hash.match(/^#ano-(\d{4})$/);
    if (match) openYear(match[1], false, true);
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  document.querySelectorAll('[data-event-gallery]').forEach((gallery, number) => {
    const track = gallery.querySelector('.photo-track');
    const cards = [...track.querySelectorAll('.photo-card')];
    const previous = gallery.querySelector('.photo-prev');
    const next = gallery.querySelector('.photo-next');
    const count = gallery.querySelector('.photo-count');
    const title = gallery.closest('.event').querySelector('h3').textContent.trim();
    // Automatically unique control IDs also work when a block was duplicated.
    track.id = `galeria-evento-${number + 1}`;
    previous.setAttribute('aria-controls', track.id);
    next.setAttribute('aria-controls', track.id);
    previous.setAttribute('aria-label', `${t.previous}: ${title}`);
    next.setAttribute('aria-label', `${t.next}: ${title}`);
    if (cards.length < 2) {
      previous.hidden = true;
      next.hidden = true;
    }

    function update() {
      if (!track.clientWidth || !cards.length) return;
      const origin = cards[0].offsetLeft;
      const position = cards.reduce((best, card, index) =>
        Math.abs(card.offsetLeft - origin - track.scrollLeft)
        < Math.abs(cards[best].offsetLeft - origin - track.scrollLeft) ? index : best, 0);
      const secondary = document.createElement('span');
      secondary.textContent = `/ ${String(cards.length).padStart(2, '0')}`;
      count.replaceChildren(document.createTextNode(`${String(position + 1).padStart(2, '0')} `), secondary);
      previous.disabled = track.scrollLeft < 3;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 3;
    }

    function move(direction) {
      if (!cards.length) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = cards[0].getBoundingClientRect().width + gap;
      track.scrollBy({ left: direction * step, behavior: reducedMotion() ? 'instant' : 'smooth' });
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', update, { passive: true });
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        track.scrollTo({ left: event.key === 'Home' ? 0 : track.scrollWidth, behavior: 'instant' });
      }
    });
    cards.forEach(card => {
      const image = card.querySelector('img');
      if (!image) return;
      function unavailable() {
        image.hidden = true;
        card.dataset.error = 'true';
      }
      image.addEventListener('error', unavailable);
      if (image.complete && !image.naturalWidth) unavailable();
    });
    new ResizeObserver(update).observe(track);
    gallery.closest('.year-item').addEventListener('toggle', update);
    update();
  });

  const menuButton = document.querySelector('.menu-button');
  const menu = document.querySelector('#menu-principal');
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
})();
