(function () {
"use strict";
/* O conteúdo permanece em premios.html. Este comportamento é reutilizado
   automaticamente por qualquer homenagem com data-gallery. */
const messages = {
  pt: { gallery: 'Imagens da homenagem', previous: 'Imagem anterior', next: 'Próxima imagem', enlarge: 'Ampliar', hint: 'Clique na imagem para ampliar', close: 'Fechar imagem ampliada', menu: 'Abrir menu', closeMenu: 'Fechar menu' },
  en: { gallery: 'Award images', previous: 'Previous image', next: 'Next image', enlarge: 'Enlarge', hint: 'Select the image to enlarge', close: 'Close enlarged image', menu: 'Open menu', closeMenu: 'Close menu' },
  es: { gallery: 'Imágenes del reconocimiento', previous: 'Imagen anterior', next: 'Siguiente imagen', enlarge: 'Ampliar', hint: 'Seleccione la imagen para ampliarla', close: 'Cerrar imagen ampliada', menu: 'Abrir menú', closeMenu: 'Cerrar menú' }
};
const language = document.documentElement.lang.split('-')[0];
const t = messages[language] || messages.pt;
const icon = direction => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${direction < 0 ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'}"/></svg>`;
const count = (index, length) => `${String(index + 1).padStart(2, '0')} / ${String(length).padStart(2, '0')}`;
const dialog = document.querySelector('.award-lightbox');
const lightboxImage = dialog.querySelector('.lightbox-image');
const lightboxCaption = dialog.querySelector('#lightbox-caption');
const lightboxCount = dialog.querySelector('.lightbox-count');
const lightboxPrevious = dialog.querySelector('.lightbox-prev');
const lightboxNext = dialog.querySelector('.lightbox-next');
const lightboxClose = dialog.querySelector('.lightbox-close');
let activeGallery = null;
let opener = null;
lightboxPrevious.innerHTML = icon(-1);
lightboxNext.innerHTML = icon(1);
lightboxPrevious.setAttribute('aria-label', t.previous);
lightboxNext.setAttribute('aria-label', t.next);
lightboxClose.setAttribute('aria-label', t.close);

function renderLightbox() {
  if (!activeGallery) return;
  const { images, index } = activeGallery;
  const image = images[index];
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  lightboxCaption.textContent = image.alt;
  lightboxCount.textContent = count(index, images.length);
  lightboxPrevious.disabled = index === 0;
  lightboxNext.disabled = index === images.length - 1;
  lightboxPrevious.hidden = lightboxNext.hidden = images.length < 2;
}
function openLightbox(gallery, index, trigger) {
  activeGallery = gallery;
  opener = trigger;
  gallery.go(index, false);
  renderLightbox();
  dialog.showModal();
  document.body.classList.add('has-lightbox');
  lightboxClose.focus();
}
lightboxClose.addEventListener('click', () => dialog.close());
lightboxPrevious.addEventListener('click', () => activeGallery?.go(activeGallery.index - 1, false));
lightboxNext.addEventListener('click', () => activeGallery?.go(activeGallery.index + 1, false));
dialog.addEventListener('keydown', event => {
  if (!activeGallery) return;
  const { index, images } = activeGallery;
  const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: images.length - 1 }[event.key];
  if (target !== undefined) { event.preventDefault(); activeGallery.go(target, false); }
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('has-lightbox');
  opener?.focus({ preventScroll: true });
  activeGallery = null;
  lightboxImage.removeAttribute('src');
});

document.querySelectorAll('[data-gallery]').forEach((gallery, number) => {
  const track = gallery.querySelector('.award-track');
  const links = [...track.querySelectorAll('.award-image')];
  const images = links.map(link => link.querySelector('img'));
  if (!images.length) return;
  track.id = `award-gallery-${number + 1}`;
  track.tabIndex = 0;
  track.setAttribute('role', 'region');
  track.setAttribute('aria-roledescription', 'carousel');
  track.setAttribute('aria-label', t.gallery);
  const bottom = document.createElement('div');
  bottom.className = 'award-gallery-bottom';
  bottom.innerHTML = `<span class="award-count" aria-live="polite" aria-atomic="true"></span><div class="award-gallery-controls"><button type="button" class="award-prev">${icon(-1)}</button><button type="button" class="award-next">${icon(1)}</button></div>`;
  const counter = bottom.querySelector('.award-count');
  const previous = bottom.querySelector('.award-prev');
  const next = bottom.querySelector('.award-next');
  previous.setAttribute('aria-label', t.previous);
  next.setAttribute('aria-label', t.next);
  previous.setAttribute('aria-controls', track.id);
  next.setAttribute('aria-controls', track.id);
  gallery.append(bottom);
  const hint = document.createElement('p');
  hint.className = 'award-hint';
  hint.textContent = t.hint;
  gallery.append(hint);
  if (images.length < 2) bottom.querySelector('.award-gallery-controls').hidden = true;
  const controller = {
    images, index: 0,
    go(index, smooth = true) {
      this.index = Math.max(0, Math.min(images.length - 1, index));
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({ left: this.index * track.clientWidth, behavior: smooth && !reduced ? 'smooth' : 'instant' });
      render();
      if (activeGallery === this) renderLightbox();
    }
  };
  function render() {
    counter.textContent = count(controller.index, images.length);
    previous.disabled = controller.index === 0;
    next.disabled = controller.index === images.length - 1;
  }
  track.addEventListener('scroll', () => {
    if (!track.clientWidth) return;
    controller.index = Math.max(0, Math.min(images.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
    render();
  }, { passive: true });
  previous.addEventListener('click', () => controller.go(controller.index - 1));
  next.addEventListener('click', () => controller.go(controller.index + 1));
  track.addEventListener('keydown', event => {
    const index = controller.index;
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: images.length - 1 }[event.key];
    if (target !== undefined) { event.preventDefault(); controller.go(target, false); }
  });
  links.forEach((link, index) => {
    link.setAttribute('aria-label', `${t.enlarge}: ${images[index].alt}`);
    link.addEventListener('click', event => { event.preventDefault(); openLightbox(controller, index, link); });
  });
  const observer = new ResizeObserver(() => {
    if (track.clientWidth) controller.go(controller.index, false);
  });
  observer.observe(track);
  render();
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
