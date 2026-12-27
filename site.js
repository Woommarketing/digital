(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let scrollTicking = false;
  let menuOpen = false;

  function updateScrollUI() {
    const y = window.scrollY;
    $('.navbar')?.classList.toggle('scrolled', y > 24);
    $('.back-to-top')?.classList.toggle('visible', y > 650);
    const progress = $('.scroll-progress span');
    if (progress) {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${distance > 0 ? Math.min(y / distance, 1) : 0})`;
    }
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateScrollUI);
      scrollTicking = true;
    }
  }, { passive: true });

  document.addEventListener('click', event => {
    if (event.target.closest('.back-to-top')) {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      return;
    }
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute('href');
    if (!hash || hash === '#') return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', hash);
  });

  function setMenu(open, returnFocus = false) {
    const hamburger = $('.hamburger');
    const mobileMenu = $('.mobile-menu');
    const menuOverlay = $('.menu-overlay');
    if (!hamburger || !mobileMenu || !menuOverlay) return;
    menuOpen = open;
    hamburger.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.inert = !open;
    menuOverlay.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    if (open) $('a', mobileMenu)?.focus({ preventScroll: true });
    else if (returnFocus) hamburger.focus({ preventScroll: true });
  }

  function initHeaderNav(placeholder) {
    const hamburger = $('.hamburger');
    const mobileMenu = $('.mobile-menu');
    const menuOverlay = $('.menu-overlay');

    if (placeholder) {
      const path = window.location.pathname.split('/').pop() || 'index.html';
      const inferredPage = path === '' || path === 'index.html' ? 'home'
        : path.startsWith('about') ? 'about'
          : path.startsWith('digital') ? 'digital'
            : path.startsWith('code') ? 'code'
              : path.startsWith('projects') ? 'projects' : '';
      const activePage = placeholder.dataset.page ?? inferredPage;

      $$('[data-nav]').forEach(link => {
        const isCurrent = activePage && link.dataset.nav === activePage;
        link.classList.toggle('active', Boolean(isCurrent && link.closest('.nav-links')));
        if (isCurrent) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });

      const { ctaHref, ctaLabel, extraHref, extraLabel, faqHref } = placeholder.dataset;
      if (ctaHref) $$('[data-nav-cta]').forEach(el => { el.setAttribute('href', ctaHref); });
      if (ctaLabel) $$('[data-nav-cta-text]').forEach(el => { el.textContent = ctaLabel; });

      if (extraHref === 'none') {
        $$('[data-nav-extra-item], .mobile-menu [data-nav-extra]').forEach(el => el.remove());
      } else {
        if (extraHref) $$('[data-nav-extra]').forEach(el => { el.setAttribute('href', extraHref); });
        if (extraLabel) $$('[data-nav-extra]').forEach(el => { el.textContent = extraLabel; });
      }

      if (faqHref === 'none') {
        $$('[data-nav-faq]').forEach(el => el.remove());
      } else if (faqHref) {
        $$('[data-nav-faq]').forEach(el => { el.setAttribute('href', faqHref); });
      }
    }

    hamburger?.addEventListener('click', () => setMenu(!menuOpen));
    menuOverlay?.addEventListener('click', () => setMenu(false, true));
    $$('.mobile-menu a').forEach(link => link.addEventListener('click', () => setMenu(false)));
    updateScrollUI();
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuOpen) setMenu(false, true);
  });
  window.matchMedia('(min-width: 1081px)').addEventListener('change', event => {
    if (event.matches && menuOpen) setMenu(false);
  });

  function applyFinishingTouches(scope = document) {
    $$('img', scope).forEach(image => {
      if (image.getAttribute('fetchpriority') !== 'high') image.loading = 'lazy';
      image.decoding = 'async';
    });
    $$('a[href^="http"]', scope).forEach(link => {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });
    $$('.footer-bottom-strip p', scope).forEach(copy => {
      copy.textContent = copy.textContent.replace(/©\s*2025/, `© ${new Date().getFullYear()}`);
    });
  }

  function mountPartial(container, html, isHeader) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const fragment = template.content;

    if (isHeader) {
      $$('meta, link', fragment).forEach(node => {
        const clone = node.cloneNode(true);
        document.head.appendChild(clone);
        node.remove();
      });
    }

    const scripts = $$('script', fragment);
    scripts.forEach(s => s.remove());

    container.replaceChildren(fragment);

    scripts.forEach(oldScript => {
      const script = document.createElement('script');
      Array.from(oldScript.attributes).forEach(attr => script.setAttribute(attr.name, attr.value));
      script.async = oldScript.hasAttribute('async');
      script.textContent = oldScript.textContent;
      (isHeader ? document.head : document.body).appendChild(script);
    });
  }

  function loadSharedPartials() {
    const headerPlaceholder = $('#site-header');
    const footerPlaceholder = $('#site-footer');

    if (headerPlaceholder) {
      fetch('header.html')
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then(html => {
          mountPartial(headerPlaceholder, html, true);
          initHeaderNav(headerPlaceholder);
          applyFinishingTouches(headerPlaceholder);
        })
        .catch(() => {});
    } else {
      initHeaderNav(null);
    }

    if (footerPlaceholder) {
      fetch('footer.html')
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then(html => {
          mountPartial(footerPlaceholder, html, false);
          applyFinishingTouches(footerPlaceholder);
          updateScrollUI();
        })
        .catch(() => {});
    }
  }

  loadSharedPartials();
  updateScrollUI();

  // Reveal content only when it approaches the viewport.
  const revealItems = $$('.reveal');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -35px' });
    revealItems.forEach(item => revealObserver.observe(item));
  }

  // Count-up values preserve their exact final value for assistive technology.
  function setCounterFinal(element) {
    const target = Number(element.dataset.target || 0);
    const decimals = String(element.dataset.target).includes('.') ? 1 : 0;
    element.textContent = `${element.dataset.prefix || ''}${target.toFixed(decimals)}${element.dataset.suffix || ''}`;
  }

  function animateCounter(element) {
    if (element.dataset.counted) return;
    element.dataset.counted = 'true';
    if (reducedMotion.matches) return setCounterFinal(element);
    const target = Number(element.dataset.target || 0);
    const decimals = String(element.dataset.target).includes('.') ? 1 : 0;
    const start = performance.now();
    const duration = 1300;
    function frame(now) {
      const elapsed = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - elapsed, 4);
      element.textContent = `${element.dataset.prefix || ''}${(target * eased).toFixed(decimals)}${element.dataset.suffix || ''}`;
      if (elapsed < 1) requestAnimationFrame(frame);
      else setCounterFinal(element);
    }
    requestAnimationFrame(frame);
  }

  const counters = $$('.counter-target');
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(counter => counterObserver.observe(counter));
  } else counters.forEach(setCounterFinal);

  // FAQ drawers expose state and relationships to screen readers.
  $$('.faq-accordion-list').forEach((list, listIndex) => {
    const items = $$('.faq-accordion-item', list);
    items.forEach((item, itemIndex) => {
      const button = $('.faq-header-btn', item);
      const drawer = $('.faq-content-drawer', item);
      if (!button || !drawer) return;
      const id = `faq-${listIndex + 1}-${itemIndex + 1}`;
      button.id = `${id}-button`;
      button.setAttribute('aria-controls', id);
      button.setAttribute('aria-expanded', 'false');
      drawer.id = id;
      drawer.setAttribute('role', 'region');
      drawer.setAttribute('aria-labelledby', button.id);
      drawer.setAttribute('aria-hidden', 'true');
      button.addEventListener('click', () => {
        const willOpen = !item.classList.contains('active');
        items.forEach(other => {
          other.classList.remove('active');
          $('.faq-header-btn', other)?.setAttribute('aria-expanded', 'false');
          const otherDrawer = $('.faq-content-drawer', other);
          if (otherDrawer) {
            otherDrawer.style.maxHeight = '0px';
            otherDrawer.setAttribute('aria-hidden', 'true');
          }
        });
        if (willOpen) {
          item.classList.add('active');
          button.setAttribute('aria-expanded', 'true');
          drawer.setAttribute('aria-hidden', 'false');
          drawer.style.maxHeight = `${drawer.scrollHeight}px`;
        }
      });
    });
  });

  // Interactive, accessible SVG growth model. Values are explicitly illustrative.
  const chartElement = $('#growth-chart');
  const chartData = {
    revenue: {
      title: 'Revenue momentum', total: '₹48.6L', values: [18.2, 22.4, 26.1, 31.8, 39.6, 48.6],
      insight: '+167% across the model period as acquisition and conversion align.',
      description: 'Illustrative monthly revenue rises from 18.2 lakh to 48.6 lakh rupees between November and April.',
      format: value => `₹${value.toFixed(1)}L`, axis: value => `₹${Math.round(value)}L`
    },
    leads: {
      title: 'Qualified lead growth', total: '4,820', values: [1240, 1680, 2150, 2790, 3610, 4820],
      insight: '+288% lead volume while the model improves funnel quality.',
      description: 'Illustrative qualified leads grow from 1,240 to 4,820 between November and April.',
      format: value => Math.round(value).toLocaleString('en-IN'), axis: value => `${(value / 1000).toFixed(1)}k`
    },
    roas: {
      title: 'Blended return on ad spend', total: '7.42x', values: [3.1, 3.8, 4.2, 5.0, 6.1, 7.42],
      insight: 'Efficiency climbs from 3.10x to 7.42x in this illustrative model.',
      description: 'Illustrative blended return on ad spend rises from 3.1 to 7.42 between November and April.',
      format: value => `${value.toFixed(2)}x`, axis: value => `${value.toFixed(1)}x`
    }
  };
  const months = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
  const svgNS = 'http://www.w3.org/2000/svg';

  function svgNode(tag, attributes = {}, text = '') {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    return node;
  }

  function renderChart(key) {
    if (!chartElement || !chartData[key]) return;
    const data = chartData[key];
    const left = 42, right = 425, top = 18, bottom = 128;
    const max = Math.max(...data.values) * 1.08;
    const points = data.values.map((value, index) => ({
      x: left + index * ((right - left) / (data.values.length - 1)),
      y: bottom - (value / max) * (bottom - top), value
    }));
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let index = 0; index < points.length - 1; index++) {
      const current = points[index], next = points[index + 1];
      const middle = (current.x + next.x) / 2;
      path += ` C ${middle} ${current.y}, ${middle} ${next.y}, ${next.x} ${next.y}`;
    }
    const line = $('#chart-line');
    line.setAttribute('d', path);
    line.classList.remove('animate');
    if (!reducedMotion.matches) {
      void line.getBoundingClientRect();
      line.classList.add('animate');
    }
    $('#chart-area').setAttribute('d', `${path} L ${points.at(-1).x} ${bottom} L ${points[0].x} ${bottom} Z`);
    $('#chart-title').textContent = data.title;
    $('#chart-total').textContent = data.total;
    $('#chart-insight').textContent = data.insight;
    $('#growth-chart-title').textContent = data.title;
    $('#growth-chart-desc').textContent = data.description;

    const grid = $('#chart-grid');
    const labels = $('#chart-labels');
    const pointGroup = $('#chart-points');
    grid.replaceChildren(); labels.replaceChildren(); pointGroup.replaceChildren();
    for (let step = 0; step <= 4; step++) {
      const ratio = step / 4;
      const y = bottom - ratio * (bottom - top);
      grid.append(svgNode('line', { x1: left, y1: y, x2: right, y2: y, class: 'chart-grid-line' }));
      labels.append(svgNode('text', { x: 0, y: y + 3, class: 'chart-axis-label' }, data.axis(max * ratio)));
    }
    points.forEach((point, index) => {
      labels.append(svgNode('text', { x: point.x, y: 154, 'text-anchor': 'middle', class: 'chart-axis-label' }, months[index]));
      const circle = svgNode('circle', { cx: point.x, cy: point.y, r: index === points.length - 1 ? 5 : 3.5, class: 'chart-point' });
      circle.append(svgNode('title', {}, `${months[index]}: ${data.format(point.value)}`));
      pointGroup.append(circle);
    });
  }

  const chartTabs = $$('.chart-tab');
  chartTabs.forEach((tab, index) => {
    tab.id = `chart-tab-${tab.dataset.chart}`;
    tab.setAttribute('aria-controls', 'growth-chart');
    tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
    tab.addEventListener('click', () => {
      chartTabs.forEach(other => {
        const active = other === tab;
        other.setAttribute('aria-selected', String(active));
        other.tabIndex = active ? 0 : -1;
      });
      renderChart(tab.dataset.chart);
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % chartTabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + chartTabs.length) % chartTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = chartTabs.length - 1;
      chartTabs[next].focus(); chartTabs[next].click();
    });
  });
  renderChart('revenue');

  // Custom auto-dismissing popup notification for form feedback.
  function showFormPopup({ title, message, isError = false, duration = 4500 }) {
    document.querySelectorAll('.form-popup-backdrop').forEach(el => el.remove());

    const backdrop = document.createElement('div');
    backdrop.className = 'form-popup-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-live', 'polite');

    const card = document.createElement('div');
    card.className = `form-popup-card${isError ? ' is-error' : ''}`;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'form-popup-close';
    closeBtn.setAttribute('aria-label', 'Close notification');
    closeBtn.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';

    const icon = document.createElement('div');
    icon.className = 'form-popup-icon';
    icon.innerHTML = isError
      ? '<i class="fas fa-circle-exclamation" aria-hidden="true"></i>'
      : '<i class="fas fa-check" aria-hidden="true"></i>';

    const heading = document.createElement('h3');
    heading.textContent = title;

    const text = document.createElement('p');
    text.textContent = message;

    const timerBar = document.createElement('div');
    timerBar.className = 'form-popup-timer';
    timerBar.style.animationDuration = `${duration}ms`;

    card.append(closeBtn, icon, heading, text, timerBar);
    backdrop.append(card);
    document.body.append(backdrop);

    requestAnimationFrame(() => backdrop.classList.add('show'));

    let closed = false;
    let hideTimer = null;
    function closePopup() {
      if (closed) return;
      closed = true;
      clearTimeout(hideTimer);
      document.removeEventListener('keydown', onKeyDown);
      backdrop.classList.remove('show');
      setTimeout(() => backdrop.remove(), 260);
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') closePopup();
    }

    closeBtn.addEventListener('click', closePopup);
    backdrop.addEventListener('click', event => {
      if (event.target === backdrop) closePopup();
    });
    document.addEventListener('keydown', onKeyDown);
    hideTimer = setTimeout(closePopup, duration);
  }

  // Connect labels, autocomplete, and submit consultation forms via Google Apps Script.
  const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxELdQFDPyTrFea4s0BSqJaXLe5khwe3v9e7NY0ZSHvwWgoZAn5vpy5Ny2q9my6OU9j/exec';
  const consultationForms = [...new Set($$('#growthForm, .growth-lead-form'))];

  consultationForms.forEach((form, formIndex) => {
    $$('input:not([type="hidden"]), select, textarea', form).forEach((field, fieldIndex) => {
      if (field.name === 'bot_trap') return;
      const id = `form-${formIndex + 1}-${field.name || fieldIndex}`;
      field.id = id;
      const label = field.closest('.form-field-group')?.querySelector('label');
      if (label) label.htmlFor = id;
      if (field.name === 'fullName') field.autocomplete = 'name';
      if (field.name === 'email') field.autocomplete = 'email';
      if (field.name === 'phone') field.autocomplete = 'tel';
      if (field.name === 'countryCode') field.autocomplete = 'tel-country-code';
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting your request...';
      }

      fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        body: new FormData(form)
      })
        .then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then(data => {
          if (data && data.result === 'success') {
            showFormPopup({
              title: 'Thank You!',
              message: 'Your consultation request has been submitted successfully. Our team will get back to you shortly.'
            });
            form.reset();
          } else {
            showFormPopup({
              title: 'Submission Failed',
              message: 'Something went wrong while submitting your request. Please try again.',
              isError: true
            });
          }
        })
        .catch(() => {
          showFormPopup({
            title: 'Network Error',
            message: 'Please check your internet connection and try again.',
            isError: true
          });
        })
        .finally(() => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML;
          }
        });
    });
  });

  // Lightweight legal and sitemap dialogs keep placeholder hash links functional.
  const legalContent = {
    'privacy policy': ['Privacy Policy', 'We only use information you choose to submit to respond to your enquiry and plan requested services. Form submissions are processed through our Google Apps Script enquiry endpoint and delivered to our email inbox. This static website does not use advertising cookies or sell personal information. To request access or deletion of enquiry data, contact Woommarketing.digital@gmail.com.'],
    'terms of service': ['Terms of Service', 'Website content is provided for general information and does not constitute a guaranteed commercial outcome. Project scope, fees, timelines, ownership and responsibilities are agreed in a separate written contract before work begins.'],
    'security protocol': ['Security & Data', 'We minimise the information requested on this website and do not store form submissions in a site database. Project access, credentials and production data should only be shared through agreed secure channels under the applicable engagement terms.'],
    'sitemap': ['Explore Woom Marketing', 'Home: index.html\nAbout: about.html\nDigital Marketing: digital.html\nWeb Development: code.html\nProjects: projects.html']
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('.footer-bottom-links a[href="#"]');
    if (!link) return;
    event.preventDefault();
    const content = legalContent[link.textContent.trim().toLowerCase()];
    if (!content) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'legal-dialog';
    const close = document.createElement('button');
    close.className = 'legal-close';
    close.setAttribute('aria-label', 'Close dialog');
    close.innerHTML = '<i class="fas fa-times" aria-hidden="true"></i>';
    const title = document.createElement('h2');
    title.textContent = content[0];
    const body = document.createElement('p');
    body.textContent = content[1];
    dialog.append(close, title, body);
    if (content[0] === 'Explore Woom Marketing') body.style.whiteSpace = 'pre-line';
    document.body.append(dialog);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', clickEvent => {
      if (clickEvent.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => { dialog.remove(); link.focus(); });
    dialog.showModal();
  });

  // Performance and finishing touches.
  applyFinishingTouches(document);

  // Interactive cursor spotlight + subtle 3D tilt for Co-Founder cards.
  if (matchMedia('(pointer: fine)').matches && !reducedMotion.matches) {
    $$('.founder-stage-card[data-tilt]').forEach(card => {
      let rafId = 0;
      card.addEventListener('mousemove', event => {
        if (rafId) return;
        const { clientX, clientY } = event;
        rafId = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const px = clientX - rect.left;
          const py = clientY - rect.top;
          const rx = ((py / rect.height) - 0.5) * -7;
          const ry = ((px / rect.width) - 0.5) * 7;
          card.style.setProperty('--mx', `${px}px`);
          card.style.setProperty('--my', `${py}px`);
          card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
          rafId = 0;
        });
      });
      card.addEventListener('mouseleave', () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        card.style.transform = '';
      });
    });
  }

  const dashboard = $('.hero-visual-card');
  if (dashboard && matchMedia('(pointer: fine)').matches && !reducedMotion.matches) {
    let tiltRaf = 0;
    dashboard.addEventListener('mousemove', event => {
      if (tiltRaf) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      tiltRaf = requestAnimationFrame(() => {
        const bounds = dashboard.getBoundingClientRect();
        const x = (clientX - bounds.left) / bounds.width - 0.5;
        const y = (clientY - bounds.top) / bounds.height - 0.5;
        dashboard.style.transform = `perspective(1100px) rotateX(${-y * 2}deg) rotateY(${x * 2}deg) rotate(1deg)`;
        tiltRaf = 0;
      });
    });
    dashboard.addEventListener('mouseleave', () => {
      if (tiltRaf) {
        cancelAnimationFrame(tiltRaf);
        tiltRaf = 0;
      }
      dashboard.style.transform = '';
    });
  }
})();


// Lazy-load, loop, and auto-play/pause brand video when visible in viewport
(() => {
  const video = document.getElementById('brand-video');
  if (!video || !('IntersectionObserver' in window)) return;

  let loaded = false;
  let isVisible = false;
  video.muted = true;
  video.playsInline = true;
  video.loop = true;

  function ensureVideoLoaded() {
    if (loaded) return;
    const src = video.dataset.src;
    if (src && !video.getAttribute('src')) {
      video.src = src;
      video.load();
    }
    loaded = true;
  }

  function tryPlay() {
    if (!isVisible) return;
    ensureVideoLoaded();
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  }

  video.addEventListener('canplay', tryPlay);

  // Preload slightly before entering viewport so playback starts smoothly without initial page load impact
  const loadObserver = new IntersectionObserver(
    (entries, obs) => {
      if (entries.some(entry => entry.isIntersecting)) {
        ensureVideoLoaded();
        obs.disconnect();
      }
    },
    { rootMargin: '250px 0px' }
  );
  loadObserver.observe(video);

  // Play when visible, pause when scrolled away, and keep looping
  const playObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          tryPlay();
        } else {
          video.pause();
        }
      });
    },
    { threshold: 0.25 }
  );
  playObserver.observe(video);

  video.addEventListener('ended', () => {
    video.currentTime = 0;
    video.play().catch(() => {});
  });
})();

// Projects page interactive category filter & 1-click preview password copy
(() => {
  const filterBtns = document.querySelectorAll('.project-filter-btn[data-filter]');
  const projectCards = document.querySelectorAll('.project-spotlight-card[data-category]');
  if (filterBtns.length && projectCards.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterBtns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        projectCards.forEach(card => {
          const show = filter === 'all' || card.dataset.category === filter;
          card.classList.toggle('is-hidden', !show);
        });
      });
    });
  }

  document.querySelectorAll('.copy-pass-btn[data-copy-password]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const pwd = btn.dataset.copyPassword || '';
      const original = btn.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(pwd);
        }
        btn.textContent = `Copied ${pwd}!`;
        const targetUrl = btn.dataset.openUrl;
        if (targetUrl) window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } catch {
        btn.textContent = `Use ${pwd}`;
      }
      setTimeout(() => { btn.textContent = original; }, 2400);
    });
  });
})();
