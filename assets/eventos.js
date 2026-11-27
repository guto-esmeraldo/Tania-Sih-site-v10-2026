(() => {
  'use strict';

  const yearItems = [...document.querySelectorAll('.year-item[data-year]')];
  const yearButtons = [...document.querySelectorAll('.year-links [data-year]')];

  function updateYearDescriptions() {
    yearItems.forEach(item => {
      const desc = item.querySelector('.year-description');
      if (!desc) return;
      const count = item.querySelectorAll('.event').length;
      desc.textContent = count === 0 ? '—' : `${count} ${count === 1 ? 'evento' : 'eventos'}`;
    });
  }

  function setSelectedYear(year) {
    yearButtons.forEach(btn => {
      const active = btn.dataset.year === year;
      btn.classList.toggle('selected', active);
      if (active) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current'); 
    });
  }

  function resetVimeoEmbeds(container) {
    container.querySelectorAll('.photo-card[data-vimeo-active]').forEach(card => {
      const trigger = card._vimeoTrigger;
      if (trigger) {
        card.replaceChildren(trigger);
        delete card.dataset.vimeoActive;
      }
    });
  }

  function pauseMediaInside(container, exceptVideo = null) {
    container.querySelectorAll('video').forEach(video => {
      if (video !== exceptVideo && !video.paused) video.pause();
    });
    resetVimeoEmbeds(container);
  }

  yearButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const year = btn.dataset.year;
      const target = document.getElementById(`ano-${year}`);
      if (!target) return;
      target.open = true;
      setSelectedYear(year);
      history.replaceState(null, '', `#ano-${year}`);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  yearItems.forEach(item => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        setSelectedYear(item.dataset.year);
      } else {
        pauseMediaInside(item);
      }
    });
  });

  function openFromHash() {
    const match = location.hash.match(/^#ano-(\d{4})$/);
    if (!match) return;
    const target = document.getElementById(`ano-${match[1]}`);
    if (target) {
      target.open = true;
      setSelectedYear(match[1]);
    }
  }
  window.addEventListener('hashchange', openFromHash);

  document.querySelectorAll('video').forEach(video => {
    const card = video.closest('.photo-card');
    video.addEventListener('play', () => {
      if (card) card.dataset.playing = 'true';
      pauseMediaInside(document, video);
    });
    video.addEventListener('pause', () => {
      if (card) delete card.dataset.playing;
    });
    video.addEventListener('ended', () => {
      if (card) delete card.dataset.playing;
    });
    video.addEventListener('error', () => {
      if (card) card.dataset.error = 'true';
    });
  });

  document.querySelectorAll('.vimeo-trigger[data-vimeo-id]').forEach(trigger => {
    const card = trigger.closest('.photo-card');
    if (!card) return;
    card._vimeoTrigger = trigger;

    trigger.addEventListener('click', () => {
      pauseMediaInside(document);
      const id = trigger.dataset.vimeoId;
      const hash = trigger.dataset.vimeoHash ? `&h=${encodeURIComponent(trigger.dataset.vimeoHash)}` : '';
      const iframe = document.createElement('iframe');
      iframe.src = `https://player.vimeo.com/video/${encodeURIComponent(id)}?autoplay=1&dnt=1${hash}`;
      iframe.title = trigger.getAttribute('aria-label') || 'Vídeo do evento';
      iframe.allow = 'autoplay; fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      card.dataset.vimeoActive = 'true';
      card.replaceChildren(iframe);
    });
  });

  document.querySelectorAll('[data-event-gallery]').forEach((gallery, idx) => {
    const track = gallery.querySelector('.photo-track');
    const cards = [...track.querySelectorAll('.photo-card')];
    const countEl = gallery.querySelector('.photo-count');
    const prev = gallery.querySelector('.photo-prev');
    const next = gallery.querySelector('.photo-next');
    if (!cards.length) return;

    if (!track.id) track.id = `galeria-evento-${idx + 1}`;
    let current = 0;

    cards.forEach(card => {
      const img = card.querySelector('img');
      if (!img) return;
      const markError = () => {
        img.hidden = true;
        card.dataset.error = 'true';
      };
      if (img.complete && img.naturalWidth === 0) markError();
      img.addEventListener('error', markError, { once: true });
    });

    function render() {
      const total = String(cards.length).padStart(2, '0');
      const active = String(current + 1).padStart(2, '0');
      if (countEl) countEl.innerHTML = `${active} <span>/ ${total}</span>`;
      if (prev) prev.disabled = current === 0;
      if (next) next.disabled = current >= cards.length - 1;
    }

    function go(index) {
      const nextIndex = Math.max(0, Math.min(cards.length - 1, index));
      if (nextIndex !== current) pauseMediaInside(gallery);
      current = nextIndex;
      const targetLeft = cards[current].offsetLeft - track.offsetLeft;
      track.scrollTo({ left: targetLeft, behavior: 'smooth' });
      render();
    }

    function syncFromScroll() {
      const scrollPos = track.scrollLeft;
      let closest = 0;
      let minDist = Infinity;
      cards.forEach((card, i) => {
        const dist = Math.abs((card.offsetLeft - track.offsetLeft) - scrollPos);
        if (dist < minDist) {
          minDist = dist;
          closest = i;
        }
      });
      if (closest !== current) {
        pauseMediaInside(gallery);
        current = closest;
        render();
      }
    }

    prev?.addEventListener('click', () => go(current - 1));
    next?.addEventListener('click', () => go(current + 1));
    track.addEventListener('scroll', syncFromScroll, { passive: true });
    track.addEventListener('keydown', event => {
      const target = {
        ArrowLeft: current - 1,
        ArrowRight: current + 1,
        Home: 0,
        End: cards.length - 1
      }[event.key];
      if (target !== undefined) {
        event.preventDefault();
        go(target);
      }
    });

    new ResizeObserver(render).observe(track);
    render();
  });

  const menuButton = document.querySelector('.menu-button');
  const menu = document.querySelector('#menu-principal');
  if (menuButton && menu) {
    function setMenu(open) {
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      menu.classList.toggle('is-open', open);
    }
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') { setMenu(false); menuButton.focus(); }
    });
  }

  updateYearDescriptions();
  openFromHash();
})();