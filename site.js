const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const nav = one('#nav');
const toggle = one('.toggle');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// Preserve the entry channel across guide clicks. Only these public labels
// can reach Steam. No cookies, stored identifiers or raw referrers.
const channel = new URLSearchParams(location.search).get('ref');
if (['youtube', 'itch', 'alternativeto'].includes(channel)) {
  for (const link of all('a[href]')) {
    const url = new URL(link.href);
    if (url.origin === 'https://store.steampowered.com' && url.searchParams.get('utm_source') === 'website') {
      url.searchParams.set('utm_term', channel);
    } else if (url.origin === location.origin && !link.getAttribute('href').startsWith('#') &&
               (url.pathname === '/' || /^\/guides\/(?:[a-z-]+\.html)?$/.test(url.pathname))) {
      url.searchParams.set('ref', channel);
    } else {
      continue;
    }
    link.href = url.href;
  }
}

function menu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
matchMedia('(max-width: 860px)').addEventListener('change', () => menu(false));

const preview = one('#preview');
if (preview) {
  const guest = one('#guest');
  const result = one('#result');
  const resize = () => {
    result.style.fontSize = '';
    if (result.scrollWidth > result.clientWidth && result.clientWidth > 0) {
      result.style.fontSize = Math.max(0.52, result.clientWidth / result.scrollWidth - .015) + 'em';
    }
  };
  document.fonts.ready.then(resize);
  window.addEventListener('resize', resize);
  guest.addEventListener('focus', () => guest.select());
  guest.addEventListener('input', () => guest.setCustomValidity(''));
  preview.addEventListener('submit', event => {
    event.preventDefault();
    const name = guest.value.trim();
    if (!name) {
      guest.setCustomValidity('Enter a name to preview the card.');
      guest.reportValidity();
      return;
    }
    result.textContent = name + '!';
    resize();
    const card = one('.sunset');
    card.classList.remove('animate');
    void card.offsetWidth;
    card.classList.add('animate');
    one('#status').textContent = 'Welcome, ' + name + '! Preview only. Nothing was sent.';
  });
  const shot = one('#shot');
  const steps = all('[data-step]');
  steps.forEach(button => button.addEventListener('click', () => {
    steps.forEach(s => s.setAttribute('aria-pressed', String(button === s)));
    const src = 'assets/' + button.dataset.step + '.webp';
    shot.href = src;
    shot.querySelector('img').src = src;
    shot.querySelector('img').alt = button.dataset.alt;
    shot.setAttribute('aria-label','Enlarge screenshot. ' + button.dataset.alt);
  }));
  const choices = all('[data-choice]');
  choices.forEach(button => button.addEventListener('click', () => {
    choices.forEach(choice => {
      choice.setAttribute('aria-pressed', String(button === choice));
      document.getElementById(choice.getAttribute('aria-controls')).hidden = choice !== button;
    });
  }));

  const modal = one('#viewer');
  const media = one('#media');
  function openViewer(el) {
    media.replaceChildren(el);
    modal.showModal();
  }
  one('[data-video]').addEventListener('click', event => {
    if (!modal.showModal) return;
    event.preventDefault();
    const player = document.createElement('video');
    player.src = event.currentTarget.href;
    player.controls = player.playsInline = true;
    player.setAttribute('aria-label', 'Build your bot. Product tour with on-screen instructions and music.');
    openViewer(player);
    player.play().catch(() => {});
  });
  all('[data-zoom]').forEach(link => link.addEventListener('click', event => {
    if (!modal.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const img = new Image();
    img.src = link.href;
    img.alt = link.querySelector('img').alt;
    openViewer(img);
  }));
  modal.addEventListener('click', event => {
    if (event.target === modal || event.target.closest('button')) modal.close();
  });
  modal.addEventListener('close', () => {
    media.querySelector('video')?.pause();
    media.replaceChildren();
  });
  const welcome = one('#welcome');
  function playWelcome() {
    welcome.currentTime = 0;
    welcome.play().catch(() => { welcome.controls = true; });
  }
  one('#replay').addEventListener('click', playWelcome);
  if ('IntersectionObserver' in window && !reduce.matches) {
    const observer = new IntersectionObserver(records => {
      if (records.some(r => r.isIntersecting)) {
        observer.disconnect();
        if (!reduce.matches) playWelcome();
      }
    }, { threshold: .55 });
    observer.observe(welcome);
  }
}
