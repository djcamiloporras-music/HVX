/* CVMILOPORRAS_SERVER */

(async () => {

  // HERO VIDEO
  /* Placed before anything that awaits, so a wide screen starts fetching
     immediately instead of queueing behind the content request below.

     Hiding a video with display:none does not stop the browser downloading
     it. At 375px the hero is hidden and the page was still pulling 14 MB
     nobody could see, on whatever data plan the visitor was paying for. */
  (function heroVideo() {
    const video = document.querySelector('.hero-video[data-src]');
    if (!video) return;

    const wide = window.matchMedia('(min-width: 901px)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const conn = navigator.connection || {};
    /* Two different ways of saying "not now": the system motion setting,
       and the browser's own data saver. Either one and it stays unloaded. */
    const unwelcome = () => calm.matches || conn.saveData === true;

    const attach = () => {
      if (video.src || !wide.matches || unwelcome()) return;
      video.src = video.dataset.src;
      /* The autoplay attribute does the starting: with no src it had nothing
         to act on, and once one is attached it plays on its own. This call
         is the backup for browsers that want an explicit request, and its
         rejection is not a failure. Autoplay can be refused anyway, in low
         power mode for instance, and nothing breaks: the wrap is black on a
         black page, so a video that never starts simply is not there. */
      video.play().catch(() => {});
    };

    attach();
    /* A tablet turned sideways, or a window dragged wider, crosses the
       breakpoint after load and should get the video then. */
    if (wide.addEventListener) wide.addEventListener('change', attach);
    else if (wide.addListener) wide.addListener(attach);
  })();


  // IMAGE SIZING
  /* The admin uploads whatever the phone or camera produced, and a 2321x3480
     shirt photo was being sent whole to a 343px card. Netlify's Image CDN
     resizes and re-encodes at the edge, so the stored original stays intact
     and the visitor gets the size actually drawn.

     Only same-site uploads are rewritten. A link the client pasted to another
     host is left exactly as typed, and so is anything already a data URI. */
  const sized = (src, width) => {
    const s = String(src || '');
    if (s.indexOf('/api/media?') !== 0) return s;
    return '/.netlify/images?url=' + encodeURIComponent(s) + '&w=' + width + '&q=76';
  };


  // FETCH SHARED DATA FROM SERVER (admin-published content)
  await Promise.all(
    [['artists','hvx_artists'],['merch','hvx_merch'],['releases','hvx_releases']].map(([k, sk]) =>
      Promise.race([
        fetch('/api/data?key=' + k)
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d) && d.length) localStorage.setItem(sk, JSON.stringify(d)); }),
        new Promise(res => setTimeout(res, 2500))
      ]).catch(() => {})
    )
  );


  // CUSTOM CURSOR
  const cursor   = document.getElementById('cursor');
  const follower = document.getElementById('cursor-follower');
  let mx = 0, my = 0, fx = 0, fy = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
  });

  (function animFollower() {
    fx += (mx - fx) * 0.12;
    fy += (my - fy) * 0.12;
    follower.style.left = fx + 'px';
    follower.style.top  = fy + 'px';
    requestAnimationFrame(animFollower);
  })();

  // Cursor scale on interactive elements
  const interactiveSelector = 'a, button, .artist-card, .filter-btn, .faq-question, .release-row, .about-card';
  document.querySelectorAll(interactiveSelector).forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.style.transform = 'translate(-50%,-50%) scale(2)';
      cursor.style.background = 'transparent';
      cursor.style.border = '1.5px solid var(--accent)';
      follower.style.opacity = '0';
    });
    el.addEventListener('mouseleave', () => {
      cursor.style.transform = 'translate(-50%,-50%) scale(1)';
      cursor.style.background = 'var(--accent)';
      cursor.style.border = 'none';
      follower.style.opacity = '1';
    });
  });


  // SCROLL PROGRESS BAR
  const progressBar = document.getElementById('scroll-progress');
  function updateProgress() {
    const scrollTop = window.scrollY;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? (scrollTop / docH) * 100 : 0;
    progressBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });


  // NAV SCROLL
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });


  // MOBILE MENU
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  let menuOpen = false;

  hamburger.addEventListener('click', () => {
    menuOpen = !menuOpen;
    mobileMenu.classList.toggle('open', menuOpen);
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    const spans = hamburger.querySelectorAll('span');
    if (menuOpen) {
      spans[0].style.transform = 'translateY(6.5px) rotate(45deg)';
      spans[1].style.opacity   = '0';
      spans[2].style.transform = 'translateY(-6.5px) rotate(-45deg)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });
  document.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      menuOpen = false;
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
      hamburger.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });


  // SCROLL REVEAL
  const baseReveal = '.stats-band,.section-header,.artist-card,.release-row,.about-card,.footer-top,.faq-item,.channel-link,.service-card';

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const delay = (i * 0.07);
        entry.target.style.transitionDelay = delay + 's';
        entry.target.classList.add('visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll(baseReveal).forEach(el => {
    el.classList.add('reveal');
    revealObs.observe(el);
  });

  // Directional reveals
  const leftRevealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); leftRevealObs.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.about-text, .contact-text, .faq-header').forEach(el => {
    el.classList.add('reveal-left'); leftRevealObs.observe(el);
  });

  const rightRevealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); rightRevealObs.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.about-visual, .contact-form, .faq-list').forEach(el => {
    el.classList.add('reveal-right'); rightRevealObs.observe(el);
  });





  // ARTIST FILTER
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      document.querySelectorAll('.artist-card').forEach(card => {
        const show = filter === 'all' || card.dataset.genre === filter;
        card.style.transition = 'opacity 0.4s, transform 0.4s';
        card.style.opacity    = show ? '1' : '0.12';
        card.style.transform  = show ? 'scale(1)' : 'scale(0.96)';
        card.style.pointerEvents = show ? '' : 'none';
      });
    });
  });


  // RIPPLE ON BUTTONS
  function addRipple(e) {
    const btn  = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const r    = Math.max(rect.width, rect.height);
    const x    = e.clientX - rect.left - r / 2;
    const y    = e.clientY - rect.top  - r / 2;
    const rip  = document.createElement('span');
    rip.className = 'ripple';
    rip.style.cssText = `width:${r}px;height:${r}px;left:${x}px;top:${y}px`;
    btn.appendChild(rip);
    rip.addEventListener('animationend', () => rip.remove());
  }
  document.querySelectorAll('.btn').forEach(btn => btn.addEventListener('click', addRipple));


  // CLICK PARTICLE BURST
  const COLORS = ['#a259ff','#ff6b35','#ffffff','#c084fc','#fb923c'];
  document.addEventListener('click', e => {
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const angle = (i / 8) * 2 * Math.PI;
      const dist  = 40 + Math.random() * 40;
      p.style.cssText = `
        left:${e.clientX}px; top:${e.clientY}px;
        background:${COLORS[Math.floor(Math.random() * COLORS.length)]};
        --dx:${Math.cos(angle) * dist}px;
        --dy:${Math.sin(angle) * dist}px;
      `;
      document.body.appendChild(p);
      p.addEventListener('animationend', () => p.remove());
    }
  });


  // MAGNETIC BUTTONS
  document.querySelectorAll('.btn-primary, .btn-outline').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const rect = btn.getBoundingClientRect();
      const dx   = e.clientX - (rect.left + rect.width  / 2);
      const dy   = e.clientY - (rect.top  + rect.height / 2);
      btn.style.transform = `translate(${dx * 0.25}px, ${dy * 0.25}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });


  // FAQ ACCORDION
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item   = btn.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isOpen = btn.getAttribute('aria-expanded') === 'true';

      // Close all others
      document.querySelectorAll('.faq-item').forEach(other => {
        if (other !== item) {
          other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
          other.querySelector('.faq-answer').classList.remove('open');
        }
      });

      // Toggle current
      btn.setAttribute('aria-expanded', String(!isOpen));
      answer.classList.toggle('open', !isOpen);

      // Ripple on the icon
      addRipple({ currentTarget: btn, clientX: btn.getBoundingClientRect().right - 14,
                  clientY: btn.getBoundingClientRect().top + 14 });
    });
  });


  // ARTIST CARD TILT
  document.querySelectorAll('.artist-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;
      card.style.transform = `perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });


  // RELEASE ROW HOVER
  document.querySelectorAll('.release-row').forEach(row => {
    row.addEventListener('mouseenter', () => { row.style.background = 'rgba(162,89,255,0.04)'; });
    row.addEventListener('mouseleave', () => { row.style.background = ''; });
  });


  // ABOUT CARD CLICK EXPAND
  document.querySelectorAll('.about-card').forEach(card => {
    card.addEventListener('click', () => {
      card.classList.toggle('expanded');
      const val = card.querySelector('.ac-value');
      if (card.classList.contains('expanded')) {
        card.style.background = 'rgba(162,89,255,0.08)';
        card.style.borderColor = 'rgba(162,89,255,0.5)';
      } else {
        card.style.background = '';
        card.style.borderColor = '';
      }
    });
  });


  // -- AUDIO VISUALIZER (live random) ------------------------
  const bars = document.querySelectorAll('.bar');
  function randomizeBars() {
    bars.forEach(bar => {
      bar.style.setProperty('--h', (Math.random() * 85 + 10) + '%');
    });
  }
  setInterval(randomizeBars, 700);


  // ACTIVE NAV LINK ON SCROLL
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const sectionObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      }
    });
  }, { threshold: 0.35 });
  sections.forEach(s => sectionObs.observe(s));


  // CONTACT FORM
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', e => {
      e.preventDefault();
      const emailEl = contactForm.querySelector('[type="email"]');
      if (emailEl && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailEl.value)) {
        emailEl.style.borderColor = '#ef4444';
        emailEl.focus();
        setTimeout(() => { emailEl.style.borderColor = ''; }, 2500);
        return;
      }
      // Save submission to localStorage for admin inbox
      try {
        const name = (contactForm.querySelector('[placeholder="Your Name"]') || {}).value || 'Anonymous';
        const type = (contactForm.querySelector('select') || {}).value || 'Inquiry';
        const msg  = (contactForm.querySelector('textarea') || {}).value || '';
        const inbox = JSON.parse(localStorage.getItem('hvx_contacts') || '[]');
        inbox.unshift({ id: Date.now(), name, email: emailEl.value, type, message: msg, date: new Date().toISOString(), read: false });
        localStorage.setItem('hvx_contacts', JSON.stringify(inbox));
        // Send to server so the admin inbox receives it from any device
        fetch('/api/data?key=contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email: emailEl.value, type, message: msg })
        }).catch(() => {});
      } catch(_e) {}
      const btn  = contactForm.querySelector('button[type="submit"]');
      const orig = btn.textContent;
      btn.textContent = 'Message Sent - Thank you!';
      btn.style.background = '#22c55e';
      setTimeout(() => { btn.textContent = orig; btn.style.background = ''; contactForm.reset(); }, 3000);
    });
  }


  // SECTION ENTRANCE TEXT SCRAMBLE
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#';
  function scramble(el) {
    const original = el.textContent;
    let iteration  = 0;
    const interval = setInterval(() => {
      el.textContent = original
        .split('')
        .map((char, idx) => {
          if (char === ' ') return ' ';
          if (idx < iteration) return original[idx];
          return chars[Math.floor(Math.random() * chars.length)];
        })
        .join('');
      if (iteration >= original.length) clearInterval(interval);
      iteration += 0.5;
    }, 30);
  }

  const scrambleObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        scramble(e.target);
        scrambleObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.8 });
  document.querySelectorAll('.section-tag').forEach(el => scrambleObs.observe(el));



  // WIRE SOCIAL LINKS FROM CONFIG
  const cfg = window.HVX_CONFIG;
  if (cfg) {
    document.querySelectorAll('[data-social]').forEach(el => {
      const key = el.dataset.social;
      if (cfg.social[key]) {
        el.href = cfg.social[key];
        if (cfg.social[key] !== '#') {
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        }
      }
    });
  }


  // RENDER ARTISTS FROM DATA
  const artistsGrid   = document.getElementById('artists-grid');
  const artistsFilter = document.getElementById('artists-filter');

  const _storedArtists = (() => { try { return JSON.parse(localStorage.getItem('hvx_artists')); } catch(_e) { return null; } })();
  const _artistSrc = (_storedArtists && _storedArtists.length) ? _storedArtists : (window.HVX && window.HVX.artists || []);

  if (artistsGrid && _artistSrc.length) {
    const data = _artistSrc;

    // Build genre filter buttons dynamically
    if (artistsFilter) {
      const genres = [...new Set(data.filter(a => !a.placeholder).map(a => a.genre))];
      if (genres.length > 1) {
        genres.forEach(g => {
          const btn = document.createElement('button');
          btn.className = 'filter-btn';
          btn.dataset.filter = g;
          btn.textContent = g;
          artistsFilter.appendChild(btn);
        });
        artistsFilter.style.display = '';
      }
    }

    // Render cards
    data.forEach(artist => {
      const card = document.createElement('div');
      card.className = 'artist-card';
      card.dataset.genre = artist.genre;

      const imgHTML = artist.photo
        ? `<img src="${sized(artist.photo, 600)}" alt="${artist.name}" class="artist-img" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;">`
        : `<div class="artist-img-placeholder"><span>${artist.placeholder ? 'COMING SOON' : 'ARTIST'}</span></div>`;

      const socialHTML = (!artist.placeholder && artist.social)
        ? `<div class="artist-social">
             <a href="${artist.social.instagram}" target="_blank" rel="noopener noreferrer" class="social-link">IG</a>
             <a href="${artist.social.soundcloud}" target="_blank" rel="noopener noreferrer" class="social-link">SC</a>
             <a href="${artist.social.spotify}"   target="_blank" rel="noopener noreferrer" class="social-link">SP</a>
           </div>`
        : '';

      card.innerHTML = `
        <div class="artist-img-wrap">
          ${imgHTML}
          <div class="artist-overlay">${socialHTML}</div>
        </div>
        <div class="artist-info">
          <span class="artist-genre">${artist.genre}</span>
          <h3 class="artist-name">${artist.placeholder ? 'Coming Soon' : artist.name}</h3>
          <p class="artist-bio">${artist.bio}</p>
        </div>`;

      artistsGrid.appendChild(card);

      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width  - 0.5;
        const y = (e.clientY - rect.top)  / rect.height - 0.5;
        card.style.transform = `perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
      card.classList.add('reveal');
      revealObs.observe(card);
    });

    // Filter logic for dynamically created buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        document.querySelectorAll('.artist-card').forEach(card => {
          const show = filter === 'all' || card.dataset.genre === filter;
          card.style.transition   = 'opacity 0.4s, transform 0.4s';
          card.style.opacity      = show ? '1' : '0.12';
          card.style.transform    = show ? 'scale(1)' : 'scale(0.96)';
          card.style.pointerEvents = show ? '' : 'none';
        });
      });
    });
  }


  // RENDER RELEASES FROM DATA
  const releasesList = document.getElementById('releases-list');

  if (releasesList) {
    /* Published releases win over the ones bundled with the site, the same
       way the roster works. Newest first: the section is called Latest. */
    const _storedReleases = (() => { try { return JSON.parse(localStorage.getItem('hvx_releases')); } catch (_e) { return null; } })();
    const releases = ((_storedReleases && _storedReleases.length)
      ? _storedReleases
      : ((window.HVX && window.HVX.releases) || []))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (releases.length === 0) {
      releasesList.innerHTML =
        `<div class="releases-empty">
           <p class="releases-empty-label">Catalog</p>
           <p class="releases-empty-msg">First releases coming soon.</p>
         </div>`;
    } else {
      releases.forEach(r => {
        /* A bare YYYY-MM-DD is parsed as UTC midnight and then printed a day
           earlier anywhere west of Greenwich. Pinning it to local midnight
           keeps the date the admin actually typed. */
        const date = r.date
          ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date + 'T00:00:00' : r.date)
              .toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
          : '--';

        /* One link per platform the admin filled in. Order is fixed so the
           row reads the same way every time, whichever ones exist. */
        const PLATFORMS = [
          ['spotify', 'Spotify'],
          ['beatport', 'Beatport'],
          ['soundcloud', 'SoundCloud'],
          ['appleMusic', 'Apple Music'],
        ];
        const rl = r.links || {};
        const listenLinks = PLATFORMS
          .filter(([key]) => rl[key])
          .map(([key, label]) =>
            `<a href="${rl[key]}" target="_blank" rel="noopener noreferrer" class="release-link">${label}</a>`)
          .join('');

        const row = document.createElement('div');
        row.className = 'release-row';
        row.innerHTML =
          `<div class="release-artwork">${r.art ? `<img src="${sized(r.art, 160)}" alt="${r.title}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;border-radius:2px;">` : ''}</div>
           <span class="release-date">${date}</span>
           <div class="release-info">
             <p class="release-artist">${r.artist}</p>
             <p class="release-title">${r.title}</p>
           </div>
           <span class="release-genre">${r.genre}</span>
           <div class="release-links">${listenLinks || '<span class="release-soon">Soon</span>'}</div>`;

        row.addEventListener('mouseenter', () => { row.style.background = 'rgba(162,89,255,0.04)'; });
        row.addEventListener('mouseleave', () => { row.style.background = ''; });
        row.classList.add('reveal');
        revealObs.observe(row);
        releasesList.appendChild(row);
      });
    }
  }



  // RENDER MERCH FROM ADMIN DATA
  /* Arrows nudge the same scroll a finger would, so both inputs end up in
     the same place. The dots follow the scroll position rather than a
     counter we keep, which means a swipe updates them too.

     SLIDES ARE NOT LOADED UNTIL THEY ARE WANTED
     loading="lazy" is no help inside a horizontal scroller. The slides sit
     within the viewport's reach, so the browser fetches nearly all of them
     the moment the card appears - measured at 21 of 24 images on an eight
     product grid where only eight were ever visible. So only the cover
     carries a src when the card is built; the rest hold their URL in
     data-src and get it when the visitor moves towards them. */
  function wireMerchGallery(card) {
    const track = card.querySelector('.merch-track');
    if (!track) return;
    const slides = [...track.querySelectorAll('img')];
    const dots = [...card.querySelectorAll('.merch-dots i')];

    /* The one either side as well, so the next photo is already arriving by
       the time the swipe lands on it. */
    const hydrate = (at) => {
      for (let i = at - 1; i <= at + 1; i++) {
        const s = slides[i];
        if (s && !s.getAttribute('src') && s.dataset.src) s.setAttribute('src', s.dataset.src);
      }
    };

    const indexNow = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const step = (dir) => {
      hydrate(indexNow() + dir);
      track.scrollBy({ left: dir * track.clientWidth, behavior: 'smooth' });
    };

    const prev = card.querySelector('.merch-nav.prev');
    const next = card.querySelector('.merch-nav.next');
    if (prev) prev.addEventListener('click', (e) => { e.preventDefault(); step(-1); });
    if (next) next.addEventListener('click', (e) => { e.preventDefault(); step(1); });

    /* Toggling three classes is not work worth deferring, and waiting for an
       animation frame means the dots stop updating wherever frames are
       throttled. Do it on the event. */
    const syncDots = () => {
      const at = indexNow();
      hydrate(at);
      dots.forEach((d, i) => d.classList.toggle('on', i === at));
    };
    track.addEventListener('scroll', syncDots, { passive: true });

    /* A pointer resting on the card, or a keyboard tabbing into it, means the
       second photo is about to be asked for. Once is enough: from there the
       scroll handler keeps up. */
    const warm = () => hydrate(indexNow() + 1);
    card.addEventListener('pointerenter', warm, { once: true });
    card.addEventListener('focusin', warm, { once: true });
  }

  const merchGrid = document.getElementById('merch-grid');
  if (merchGrid) {
    const allProducts = (() => { try { return JSON.parse(localStorage.getItem('hvx_merch') || '[]'); } catch(_e) { return []; } })();
    if (!allProducts.length) {
      merchGrid.innerHTML = '<div class="merch-empty"><p class="merch-empty-label">HVX Store</p><p class="merch-empty-msg">Shop coming soon.</p></div>';
    } else {
      const LABELS = { available: 'In Stock', preorder: 'Pre-order', soldout: 'Sold Out', coming: 'Coming Soon' };

      /* Product names and descriptions are typed in the admin panel, not by
         visitors, but an ampersand or a less-than in a product name would
         still break the card it is pasted into. */
      const mEsc = (value) => String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

      /* Products saved before galleries existed carry a single img, so read
         whichever field is there. */
      const shotsOf = (p) => (Array.isArray(p.images) && p.images.length)
        ? p.images
        : (p.img ? [p.img] : []);

      /* One photo means no arrows and no dots: controls for a carousel of
         one are just noise. */
      const merchGallery = (p) => {
        const shots = shotsOf(p);
        if (!shots.length) return '&#128717;';
        const name = mEsc(p.name || '');
        const slides = shots.map((src, i) => {
          const url = mEsc(sized(src, 700));
          const alt = name + (shots.length > 1 ? ' ' + (i + 1) + ' of ' + shots.length : '');
          return i === 0
            ? `<img src="${url}" alt="${alt}" loading="lazy" decoding="async">`
            : `<img data-src="${url}" alt="${alt}" decoding="async">`;
        }).join('');
        if (shots.length === 1) return slides;
        return `<div class="merch-gallery">
            <div class="merch-track">${slides}</div>
            <button class="merch-nav prev" type="button" aria-label="Previous image">&lsaquo;</button>
            <button class="merch-nav next" type="button" aria-label="Next image">&rsaquo;</button>
            <div class="merch-dots">${shots.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
          </div>`;
      };

      /* SEARCH AND ORDER
         The admin mints every id as merch-<milliseconds>, so the id is also
         the moment the product was created and newest-first needs no extra
         field. Anything saved without that shape sorts as oldest rather than
         throwing the comparator off. */
      const createdAt = (p) => {
        const m = /^merch-(\d{10,16})$/.exec(String((p && p.id) || ''));
        return m ? Number(m[1]) : 0;
      };
      /* A price is stored as a string. A malformed one must not produce NaN:
         a NaN comparator does not just misplace one card, it scrambles the
         whole order. */
      const priceOf = (p) => {
        const n = Number(String((p && p.price) || '').replace(/[^0-9.]/g, ''));
        return Number.isFinite(n) ? n : 0;
      };
      /* Accents folded so "nino" finds "NINO" however it was accented and a visitor need not match
         the punctuation of a product name to find it. */
      const fold = (value) => String(value == null ? '' : value)
        .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      const SORTS = {
        'new':        (a, b) => createdAt(b) - createdAt(a),
        'old':        (a, b) => createdAt(a) - createdAt(b),
        'price-asc':  (a, b) => priceOf(a) - priceOf(b),
        'price-desc': (a, b) => priceOf(b) - priceOf(a),
        'name-asc':   (a, b) => fold(a.name).localeCompare(fold(b.name)),
        'name-desc':  (a, b) => fold(b.name).localeCompare(fold(a.name))
      };

      const toolbar = document.getElementById('merch-toolbar');
      const qInput  = document.getElementById('merch-q');
      const qClear  = document.getElementById('merch-q-clear');
      const sortSel = document.getElementById('merch-sort');
      const countEl = document.getElementById('merch-count');

      const buildCard = (p) => {
        const status = p.status || 'available';
        const buyable = status === 'available' || status === 'preorder';
        const preorder = status === 'preorder';
        const card = document.createElement('div');
        card.className = 'merch-card reveal';
        card.innerHTML =
          `<div class="merch-card-img">${merchGallery(p)}</div>
           <div class="merch-card-body">
             <p class="merch-card-name">${mEsc(p.name)}</p>
             <p class="merch-card-price">$${mEsc(p.price)}</p>
             ${p.desc ? `<p class="merch-card-desc">${mEsc(p.desc)}</p>` : ''}
             <span class="merch-card-badge ${status}">${LABELS[status] || 'Available'}</span>
             ${preorder && p.releaseDate ? `<p class="hvx-release-note">Ships from ${mEsc(p.releaseDate)}</p>` : ''}
             <div class="hvx-card-actions">
               <button class="hvx-add-btn${preorder ? ' preorder' : ''}"
                       ${buyable ? `data-hvx-add="${mEsc(p.id)}"` : 'disabled'}>
                 ${preorder ? 'Pre-order' : buyable ? 'Add to Cart' : LABELS[status]}
               </button>
             </div>
           </div>`;
        return card;
      };

      /* Every word has to appear somewhere in the name or the description,
         in any order, so "black tee" finds a black t-shirt however the name
         was written. */
      const selection = () => {
        const terms = fold(qInput ? qInput.value : '').trim().split(/\s+/).filter(Boolean);
        const rows = terms.length
          ? allProducts.filter((p) => {
              const hay = fold(p.name) + ' ' + fold(p.desc);
              return terms.every((t) => hay.indexOf(t) !== -1);
            })
          : allProducts.slice();
        const mode = (sortSel && SORTS[sortSel.value]) ? sortSel.value : 'new';
        /* Ties fall back to newest, so equal prices never shuffle between
           one render and the next. */
        rows.sort((a, b) => SORTS[mode](a, b) || (createdAt(b) - createdAt(a)));
        return rows;
      };

      let firstPaint = true;
      const paint = () => {
        const rows = selection();
        merchGrid.innerHTML = '';
        if (!rows.length) {
          merchGrid.innerHTML = '<div class="merch-empty"><p class="merch-empty-label">No matches</p>'
            + '<p class="merch-empty-msg">Nothing here goes by that name. Try fewer words.</p></div>';
        } else {
          rows.forEach((p) => {
            const card = buildCard(p);
            /* The first grid of the visit animates in on scroll like the rest
               of the page. A grid the visitor just re-sorted must not: they
               are looking at it, and fading it back in reads as a glitch. */
            if (firstPaint) revealObs.observe(card); else card.classList.add('visible');
            merchGrid.appendChild(card);
            wireMerchGallery(card);
          });
        }
        if (countEl) countEl.textContent = rows.length === 1 ? '1 product' : rows.length + ' products';
        if (qClear) qClear.hidden = !(qInput && qInput.value);
        firstPaint = false;
      };

      if (toolbar) toolbar.hidden = false;

      /* Typing re-sorts the whole grid, so wait for the typing to pause
         rather than rebuilding it on every keystroke. */
      let qTimer = null;
      if (qInput) {
        qInput.addEventListener('input', () => {
          window.clearTimeout(qTimer);
          qTimer = window.setTimeout(paint, 120);
        });
        qInput.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && qInput.value) {
            e.preventDefault();
            qInput.value = '';
            window.clearTimeout(qTimer);
            paint();
          }
        });
      }
      if (sortSel) sortSel.addEventListener('change', paint);
      if (qClear) qClear.addEventListener('click', () => {
        if (!qInput) return;
        qInput.value = '';
        qInput.focus();
        window.clearTimeout(qTimer);
        paint();
      });

      paint();
    }
  }


  // SITE INDEX PANEL
  const navMenu = document.getElementById('nav-menu');
  const navMenuBtn = document.getElementById('nav-menu-btn');
  const navPanel = document.getElementById('nav-links');
  if (navMenu && navMenuBtn && navPanel) {
    const setPanel = open => {
      navPanel.classList.toggle('open', open);
      navMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    navMenuBtn.addEventListener('click', e => {
      e.stopPropagation();
      setPanel(navMenuBtn.getAttribute('aria-expanded') !== 'true');
    });
    /* Every way out closes it. A panel you cannot dismiss is worse than
       no panel: picking a destination, clicking away, or pressing Escape. */
    navPanel.addEventListener('click', e => { if (e.target.closest('a')) setPanel(false); });
    document.addEventListener('click', e => { if (!e.target.closest('#nav-menu')) setPanel(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setPanel(false); });
  }


  // TRACKSTACK DEMO SUBMISSION
  /* The button and the open call only appear once a real link exists.
     An entry point that leads nowhere is worse than no entry point. */
  const demoUrl = (window.HVX_CONFIG && window.HVX_CONFIG.demos
    && window.HVX_CONFIG.demos.trackstack) || '';
  const demoSection = document.getElementById('demo');
  const demoLink = document.getElementById('trackstack-link');
  const demoNote = document.querySelector('.trackstack-note');
  const demoEntries = document.querySelectorAll('.js-demos-entry');

  if (demoUrl) {
    if (demoLink) {
      demoLink.href = demoUrl;
      /* TrackStack is somebody else's site: open it in its own tab, and
         deny it any handle back on this one. */
      demoLink.target = '_blank';
      demoLink.rel = 'noopener noreferrer';
    }
    if (demoNote) demoNote.remove();
    /* In the menu, Demos is an action, not a place: send people straight
       to the submission form. The open call stays on the page for anyone
       who arrives by scrolling. */
    demoEntries.forEach(el => {
      el.hidden = false;
      const a = el.querySelector('a');
      if (a) {
        a.href = demoUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
  } else {
    if (demoSection) demoSection.hidden = true;
  }

})();
