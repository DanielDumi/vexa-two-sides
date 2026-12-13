/* VEXA · TWO SIDES */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 720px)');
  const fmt = (t) => { t = Math.max(0, t | 0); return `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`; };
  const fill = (input) => input.style.setProperty('--p', `${(input.value - input.min) / (input.max - input.min) * 100}%`);
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce.matches ? 0 : ms));

  /* ---------- hero ---------- */
  const hero = $('.hero');
  const heroVid = $('.hero__video');
  const setHeroSrc = () => {
    const src = small.matches ? heroVid.dataset.srcM : heroVid.dataset.src;
    heroVid.poster = small.matches ? heroVid.dataset.posterM : 'assets/hero.webp';
    if (reduce.matches) { heroVid.removeAttribute('src'); heroVid.load(); return; }
    if (!heroVid.src.endsWith(src)) { heroVid.src = src; heroVid.play().catch(() => {}); }
  };
  setHeroSrc();
  small.addEventListener('change', setHeroSrc);
  reduce.addEventListener('change', setHeroSrc);
  new IntersectionObserver(([e]) => {
    if (reduce.matches) return;
    e.isIntersecting ? heroVid.play().catch(() => {}) : heroVid.pause();
  }).observe(hero);

  // a little depth: the wordmark climbs faster than the picture as you leave
  // the header steps aside while you read down, and comes back when you scroll up
  const bar = $('#bar');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) { bar.classList.toggle('is-away', y > lastY && y > innerHeight * .6); lastY = y; }
  }, { passive: true });
  bar.addEventListener('focusin', () => bar.classList.remove('is-away'));

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking || reduce.matches) return;
    ticking = true;
    requestAnimationFrame(() => {
      const p = Math.min(1, scrollY / hero.offsetHeight);
      hero.style.setProperty('--hp', p.toFixed(3));
      ticking = false;
    });
  }, { passive: true });

  /* ---------- film ---------- */
  const stage = $('#film');
  const film = $('#film-video');
  const seek = $('.seek input', stage);
  const marks = $('.seek__marks', stage);
  const chapterBtns = $$('.chapters button');
  const DUR = 45.06;
  let filmLoaded = false;
  let priming = false, wantPlay = false;

  const loadFilm = () => {
    if (filmLoaded) return;
    filmLoaded = true;
    const thin = (navigator.connection && navigator.connection.saveData) || innerWidth < 900;
    film.src = thin ? film.dataset.srcS : film.dataset.src;
    film.preload = 'auto';
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) loadFilm(); }, { rootMargin: '600px' }).observe(stage);

  chapterBtns.forEach((b) => {
    const i = document.createElement('i');
    i.style.left = `${(+b.dataset.at / DUR) * 100}%`;
    if (+b.dataset.at > 0) marks.append(i);
  });

  const syncFilmUI = () => {
    const t = film.currentTime || 0;
    seek.value = t; fill(seek);
    $('[data-t="cur"]', stage).textContent = fmt(t);
    let cur = 0;
    chapterBtns.forEach((b, i) => { if (t >= +b.dataset.at - .05) cur = i; });
    chapterBtns.forEach((b, i) => b.setAttribute('aria-current', i === cur && stage.dataset.state === 'film' ? 'true' : 'false'));
  };
  film.addEventListener('timeupdate', syncFilmUI);
  film.addEventListener('loadedmetadata', () => { seek.max = film.duration; $('[data-t="dur"]', stage).textContent = fmt(film.duration); });
  film.addEventListener('play', () => { if (priming) return; stage.classList.add('is-playing', 'is-started'); $('.ctl--play', stage).setAttribute('aria-label', 'Pause'); song.pause(); idle(); });
  film.addEventListener('pause', () => { if (priming) return; stage.classList.remove('is-playing', 'is-idle'); $('.ctl--play', stage).setAttribute('aria-label', 'Play'); });
  film.addEventListener('ended', () => { stage.classList.remove('is-started'); });
  seek.addEventListener('input', () => { film.currentTime = +seek.value; fill(seek); });

  const playFilm = () => {
    loadFilm();
    if (priming) { wantPlay = true; return Promise.resolve(); }
    return film.play().catch((err) => {
      // no sound allowed yet: play muted and show it, one tap on the speaker fixes it
      if (err && err.name === 'NotAllowedError' && !film.muted) {
        film.muted = true;
        stage.classList.add('is-muted');
        $('.ctl--mute', stage).setAttribute('aria-label', 'Unmute');
        film.play().catch(() => {});
      }
    });
  };
  const toggleFilm = () => (film.paused ? playFilm() : film.pause());
  $('.ctl--play', stage).addEventListener('click', toggleFilm);
  $('.film__big', stage).addEventListener('click', playFilm);
  film.addEventListener('click', toggleFilm);
  $('.ctl--mute', stage).addEventListener('click', (e) => {
    film.muted = !film.muted;
    stage.classList.toggle('is-muted', film.muted);
    e.currentTarget.setAttribute('aria-label', film.muted ? 'Unmute' : 'Mute');
  });
  $('.ctl--full', stage).addEventListener('click', () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen(); // iPhone: native player
  });

  let idleT;
  const idle = () => {
    stage.classList.remove('is-idle');
    clearTimeout(idleT);
    if (!film.paused) idleT = setTimeout(() => stage.classList.add('is-idle'), 2400);
  };
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach((ev) => stage.addEventListener(ev, idle));

  stage.addEventListener('keydown', (e) => {
    if (stage.dataset.state !== 'film' || e.target.matches('input')) return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggleFilm(); }
    if (e.key === 'ArrowRight') film.currentTime = Math.min(film.duration || DUR, film.currentTime + 5);
    if (e.key === 'ArrowLeft') film.currentTime = Math.max(0, film.currentTime - 5);
    if (e.key === 'f') $('.ctl--full', stage).click();
    if (e.key === 'm') $('.ctl--mute', stage).click();
  });

  /* ---------- the opening: 1. e4 d5, then the board opens into the film ---------- */
  const board = $('#board');
  const log = $('#movelog');
  const pw = $('.piece--w', board), pb = $('.piece--b', board);
  // start offsets = source head minus destination head, in % of each sprite (see styles.css)
  const startW = 'translate(5.77%, 108.06%)';
  const startB = 'translate(3.23%, -96.34%)';
  let busy = false;

  // iOS only lets a video start with sound inside a tap, so prime it there.
  const unlock = () => {
    loadFilm();
    if (!film.paused) return;
    const wasMuted = film.muted;
    film.muted = true;
    priming = true;
    const done = () => {
      priming = false;
      film.muted = wasMuted;
      if (wantPlay) { wantPlay = false; film.currentTime = 0; if (film.paused) playFilm(); else film.dispatchEvent(new Event('play')); }
      else { film.pause(); film.currentTime = 0; }
    };
    const p = film.play();
    if (p) p.then(done, done); else done();
  };

  const lifted = (from, lift) => `${from} translateY(-${lift}%) scale(1.06)`;
  const raise = (el, from, lift, down) => {
    const k = [{ transform: from }, { transform: lifted(from, lift) }];
    return el.animate(down ? k.reverse() : k, { duration: reduce.matches ? 0 : 280, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }).finished;
  };
  const glide = (el, from, lift, isUp) => {
    if (reduce.matches) { el.getAnimations().forEach((a) => a.cancel()); el.style.transform = 'none'; return Promise.resolve(); }
    const a = el.animate([
      { transform: isUp ? lifted(from, lift) : from, offset: 0 },
      { transform: lifted(from, lift), offset: isUp ? .05 : .22 },
      { transform: `translateY(-${lift}%) scale(1.06)`, offset: .8 },
      { transform: 'none', offset: 1 },
    ], { duration: 1100, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
    return a.finished;
  };

  const openFilm = async (withPlay) => {
    stage.dataset.state = 'film';
    $('.spot--e2', board).tabIndex = -1;
    await wait(700);
    if (withPlay) { film.currentTime = 0; playFilm(); }
    $('.ctl--play', stage).focus({ preventScroll: true });
  };

  const playOpening = async () => {
    if (busy || !['board', 'lifted'].includes(stage.dataset.state)) return;
    busy = true;
    unlock();
    const isUp = stage.dataset.state === 'lifted';
    stage.dataset.state = 'moving';
    pw.style.opacity = 1;
    $('.patch--e2', board).style.opacity = 1;
    await glide(pw, startW, 22, isUp);
    log.innerHTML = '<b>1. e4</b>';
    await wait(650);
    pb.style.opacity = 1;
    $('.patch--d7', board).style.opacity = 1;
    await glide(pb, startB, 16);
    log.innerHTML = '<b>1. e4 d5</b>. Black answers. Now watch.';
    $('.board__img--open', board).style.opacity = 1;
    await wait(900);
    pw.style.opacity = 0; pb.style.opacity = 0;
    $$('.patch', board).forEach((p) => (p.style.opacity = 0));
    await wait(350);
    await openFilm(true);
    busy = false;
  };

  $('.spot--e2', board).addEventListener('click', () => {
    if (stage.dataset.state === 'board') {
      unlock();
      stage.dataset.state = 'lifted';
      pw.style.opacity = 1;
      $('.patch--e2', board).style.opacity = 1;
      raise(pw, startW, 22);
      $('.spot--e4', board).tabIndex = 0;
      log.innerHTML = 'Pawn on e2 lifted. Now e4.';
    } else if (stage.dataset.state === 'lifted') {
      stage.dataset.state = 'board';
      $('.spot--e4', board).tabIndex = -1;
      raise(pw, startW, 22, true).then(() => { if (stage.dataset.state === 'board') { pw.style.opacity = 0; $('.patch--e2', board).style.opacity = 0; } });
      log.innerHTML = '<span class="movelog__hint">White to move.</span>';
    }
  });
  $('.spot--e4', board).addEventListener('click', () => { if (stage.dataset.state === 'lifted') playOpening(); });
  $('#play-e4').addEventListener('click', playOpening);
  $('#skip-board').addEventListener('click', () => {
    unlock();
    log.innerHTML = 'Skipped the opening. The film is yours.';
    openFilm(true);
  });
  $('.skip').addEventListener('click', () => { if (stage.dataset.state !== 'film') openFilm(false); });
  $$('a[href="#opening"]').forEach((a) => a.addEventListener('click', loadFilm));

  chapterBtns.forEach((b) => b.addEventListener('click', () => {
    if (stage.dataset.state !== 'film') { unlock(); openFilm(false); }
    loadFilm();
    const go = () => { film.currentTime = +b.dataset.at; playFilm(); };
    film.readyState >= 1 ? go() : film.addEventListener('loadedmetadata', go, { once: true });
  }));

  /* ---------- two sides: the line moves the room ---------- */
  const sides = $('#sides');
  const compare = $('#compare');
  const range = $('.compare__range', compare);
  const setSplit = () => {
    const x = +range.value;
    compare.style.setProperty('--x', `${x}%`);
    if (small.matches) { sides.style.removeProperty('--split'); return; }
    const r = compare.getBoundingClientRect(), s = sides.getBoundingClientRect();
    sides.style.setProperty('--split', `${(r.left - s.left + r.width * x / 100).toFixed(1)}px`);
  };
  range.addEventListener('input', setSplit);
  // drag anywhere on the portrait; the hidden range keeps it usable from the keyboard
  const dragTo = (e) => {
    const r = compare.getBoundingClientRect();
    range.value = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
    setSplit();
  };
  compare.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    range.focus({ preventScroll: true });
    range.dataset.touched = 1;
    compare.setPointerCapture(e.pointerId);
    dragTo(e);
    const move = (ev) => dragTo(ev);
    const up = () => { compare.removeEventListener('pointermove', move); compare.removeEventListener('pointerup', up); compare.removeEventListener('pointercancel', up); };
    compare.addEventListener('pointermove', move);
    compare.addEventListener('pointerup', up);
    compare.addEventListener('pointercancel', up);
  });
  addEventListener('resize', setSplit);
  setSplit();
  // drift once to show that the line moves, the first time it comes into view
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting || reduce.matches) return;
    o.disconnect();
    const t0 = performance.now();
    const step = (now) => {
      if (range.dataset.touched) return;
      const k = Math.min(1, (now - t0) / 2200);
      range.value = 50 + Math.sin(k * Math.PI * 2) * 14 * (1 - k);
      setSplit();
      if (k < 1) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 400);
  }, { threshold: .6 }).observe(compare);
  range.addEventListener('keydown', () => (range.dataset.touched = 1));

  /* ---------- the record ---------- */
  const song = $('#song-audio');
  const record = $('#record');
  const playBtn = $('#song-play');
  const sseek = $('#song-seek');
  const list = $('.lyrics__list');
  const np = $('#np');
  const npLine = $('#np-line');
  const L = window.LYRICS || [];

  L.forEach((l, i) => {
    const li = document.createElement('li');
    li.className = `is-${l.v}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l.s;
    if (l.v === 'both') b.dataset.caps = l.s;
    b.setAttribute('aria-label', `Play from: ${l.s}`);
    b.addEventListener('click', () => { song.currentTime = l.t; playSong(); });
    li.append(b);
    list.append(li);
  });
  const items = [...list.children];
  let curLine = -1;
  const showLine = (i) => {
    if (i === curLine) return;
    items[curLine]?.classList.remove('is-now');
    curLine = i;
    const el = items[Math.max(0, i)];
    if (i >= 0) el.classList.add('is-now');
    const box = $('#lyrics').clientHeight;
    list.style.transform = `translateY(${Math.round(box * .42 - el.offsetTop - el.offsetHeight / 2)}px)`;
    npLine.textContent = i >= 0 ? L[i].s : 'TWO SIDES';
  };
  showLine(-1);

  const playSong = () => { song.play().catch(() => {}); };
  const toggleSong = () => (song.paused ? playSong() : song.pause());
  playBtn.addEventListener('click', toggleSong);
  record.addEventListener('click', toggleSong);
  record.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSong(); } });
  $$('[data-song-toggle]').forEach((b) => b.addEventListener('click', toggleSong));
  np.addEventListener('click', toggleSong);

  let songSeen = false;
  const setSongState = () => {
    const on = !song.paused;
    [playBtn, record].forEach((el) => el.classList.toggle('is-playing', on));
    record.setAttribute('aria-pressed', on);
    playBtn.setAttribute('aria-label', on ? 'Pause TWO SIDES' : 'Play TWO SIDES');
    $$('[data-song-toggle]').forEach((b) => (b.textContent = on ? 'Pause TWO SIDES' : 'Play TWO SIDES'));
    np.classList.toggle('is-paused', !on);
    np.setAttribute('aria-label', on ? 'Pause TWO SIDES' : 'Play TWO SIDES');
    np.hidden = !(song.currentTime > 0 && !songSeen);
  };
  song.addEventListener('play', () => { film.pause(); setSongState(); });
  song.addEventListener('pause', setSongState);
  song.addEventListener('ended', () => { song.currentTime = 0; setSongState(); });
  song.addEventListener('timeupdate', () => {
    const t = song.currentTime;
    if (!sseek.matches(':active')) { sseek.value = t; fill(sseek); }
    $('#song-cur').textContent = fmt(t);
    let i = -1;
    for (let k = 0; k < L.length; k++) { if (L[k].t <= t + .15) i = k; else break; }
    showLine(i);
  });
  sseek.addEventListener('input', () => { song.currentTime = +sseek.value; fill(sseek); });
  new IntersectionObserver(([e]) => { songSeen = e.isIntersecting; setSongState(); }, { threshold: .25 }).observe($('#song'));

  /* ---------- pieces ---------- */
  const lb = $('#lb');
  const shots = $$('.cell button');
  let at = 0;
  const show = (i) => {
    at = (i + shots.length) % shots.length;
    const b = shots[at];
    const img = $('img', lb);
    img.src = b.dataset.full;
    img.alt = $('img', b).alt;
    $('figcaption', lb).textContent = b.dataset.cap;
  };
  shots.forEach((b, i) => b.addEventListener('click', () => { show(i); lb.showModal(); }));
  lb.addEventListener('click', (e) => {
    const a = e.target.closest('[data-lb]')?.dataset.lb;
    if (a === 'prev') show(at - 1);
    else if (a === 'next') show(at + 1);
    else if (a === 'close' || e.target === lb) lb.close();
  });
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(at + 1);
    if (e.key === 'ArrowLeft') show(at - 1);
  });
  lb.addEventListener('close', () => shots[at].focus({ preventScroll: true }));

  /* ---------- close ---------- */
  $('[data-watch-again]').addEventListener('click', () => {
    if (stage.dataset.state !== 'film') { unlock(); openFilm(false); }
    stage.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
    film.currentTime = 0;
    playFilm();
  });

  [seek, sseek].forEach(fill);
})();
