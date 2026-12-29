// What moves on MagVocoder's page, in the way of MagTracker's. Nothing here is needed to read it or to
// download: without it, or for someone who asks their computer for less motion, the page stands still.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Things come into view as they are reached.
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(element => seen.observe(element));

  // The opening: a voice wavering past, and the voices tuned from it: the note itself, a third and a
  // fifth above in the scale, and an octave below.
  const canvas = document.getElementById('voice');
  if (canvas) {
    const context = canvas.getContext('2d');
    const scale = [0, 2, 3, 5, 7, 8, 10];   // A minor
    const pitch = step => scale[((step % 7) + 7) % 7] + 12 * Math.floor(step / 7);
    const tune = [0, 2, 4, 4, 3, 2, 1, 0, 0, -1, 1, 3, 2, 2, 1, -3];   // steps of the scale, one note each
    const parts = [[0, '#38a9ff'], [2, '#2fd0dc'], [4, '#9a7bff'], [-7, '#ffac33']];
    const length = 0.85;   // seconds a note
    let width = 0, height = 0, visible = true;
    const size = () => {
      const density = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * density;
      canvas.height = height * density;
      context.setTransform(density, 0, 0, density, 0, 0);
    };
    const noteAt = time => tune[((Math.floor(time / length) % tune.length) + tune.length) % tune.length];
    // The singer slides between the notes, with vibrato and a little out of tune
    const sung = time => {
      const into = time / length - Math.floor(time / length);
      const slide = Math.min(1, into / 0.28), ease = slide * slide * (3 - 2 * slide);
      const from = pitch(noteAt(time - length)), to = pitch(noteAt(time));
      return from + (to - from) * ease + 0.38 * Math.sin(time * 34) * Math.min(1, into * 2) + 0.5 * Math.sin(time * 1.9);
    };
    const draw = now => {
      context.clearRect(0, 0, width, height);
      const tall = Math.min(height, 860), semitone = tall / 44, middle = tall * 0.5;
      const span = width / 190, y = note => middle - (note - 3) * semitone;
      const time = x => now - span * (1 - x / width);
      // Faint behind the words on the left, clear on the right
      const across = (colour, clear) => {
        const g = context.createLinearGradient(0, 0, width, 0);
        g.addColorStop(0, colour + '00');
        g.addColorStop(0.42, colour + '18');
        g.addColorStop(0.72, colour + clear);
        g.addColorStop(1, colour + clear);
        return g;
      };
      context.lineWidth = 1;
      context.strokeStyle = across('#7f9cc8', '22');
      context.beginPath();
      for (let step = -9; step <= 11; step++) {
        const line = Math.round(y(pitch(step))) + 0.5;
        context.moveTo(0, line);
        context.lineTo(width, line);
      }
      context.stroke();
      for (const [above, colour] of parts)
        for (const [thick, clear] of [[9, '20'], [2.4, 'e0']]) {
          context.strokeStyle = across(colour, clear);
          context.lineWidth = thick;
          context.beginPath();
          for (let first = Math.floor(time(0) / length), n = first; n * length < now; n++) {
            const x = t => (1 - (now - t) / span) * width, at = y(pitch(noteAt((n + 0.5) * length) + above));
            // The other voices leave a breath between the notes
            context.moveTo(x(n * length + (above ? 0.05 : 0)), at);
            context.lineTo(x(Math.min(now, (n + 1) * length - (above ? 0.07 : 0))), at);
            if (!above && (n + 1) * length < now) context.lineTo(x((n + 1) * length), y(pitch(noteAt((n + 1.5) * length))));
          }
          context.stroke();
        }
      context.strokeStyle = across('#ffffff', '8c');
      context.lineWidth = 1.4;
      context.beginPath();
      for (let x = 0; x <= width; x += 2) x ? context.lineTo(x, y(sung(time(x)))) : context.moveTo(x, y(sung(time(x))));
      context.stroke();
    };
    size();
    addEventListener('resize', () => { size(); if (still) draw(9.3); });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
    if (still) draw(9.3);
    else {
      const frame = now => { if (visible) draw(now / 1000); requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    }
  }

  // The window leans toward the mouse, a light on its glass.
  const tilt = document.getElementById('tilt');
  if (tilt && !still && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', event => {
      const box = tilt.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
      tilt.style.setProperty('--ry', `${Math.max(-1, Math.min(1, x * 2 - 1)) * 5}deg`);
      tilt.style.setProperty('--rx', `${Math.max(-1, Math.min(1, 1 - y * 2)) * 4 + 2}deg`);
      tilt.style.setProperty('--gx', `${x * 100}%`);
      tilt.style.setProperty('--gy', `${y * 100}%`);
    }, { passive: true });
  }

  // A light under the mouse in each cell.
  document.querySelectorAll('.cell').forEach(cell => cell.addEventListener('pointermove', event => {
    const box = cell.getBoundingClientRect();
    cell.style.setProperty('--mx', `${event.clientX - box.left}px`);
    cell.style.setProperty('--my', `${event.clientY - box.top}px`);
  }, { passive: true }));

  // The keyboard: a line and the two voices over it, and the mouse, each voice in its colour.
  const piano = document.getElementById('piano');
  if (piano) {
    const octaves = innerWidth < 620 ? 3 : 5, white = [0, 2, 4, 5, 7, 9, 11], black = [1, 3, 6, 8, 10];
    const keys = [], whites = octaves * 7;
    const add = (className, index) => {
      const key = document.createElement('div');
      key.className = className;
      keys[index] = key;
      piano.append(key);
      return key;
    };
    for (let o = 0; o < octaves; o++)
      for (const note of white) add('w', o * 12 + note);
    for (let o = 0; o < octaves; o++)
      for (const note of black) {
        const key = add('b', o * 12 + note);
        const before = white.filter(n => n < note).length;
        key.style.left = `calc(${(o * 7 + before) / whites * 100}% - ${100 / whites * 0.3}%)`;
        key.style.width = `${100 / whites * 0.6}%`;
      }
    const light = (index, voice, ms) => {
      const key = keys[index];
      if (!key) return;
      key.classList.add(`on${voice}`);
      setTimeout(() => key.classList.remove(`on${voice}`), ms);
    };
    keys.forEach((key, index) => key.addEventListener('pointerenter', () => light(index, 1 + index % 3, 260)));
    if (!still) {
      // C major: the sung note, a third and a fifth above it in the scale, all at once
      const line = [0, 2, 4, 3, 2, 1, 0, 0, 4, 5, 4, 2, 3, 1, 0, -1];
      const key = step => white[((step % 7) + 7) % 7] + 12 * (Math.floor(step / 7) + (octaves >> 1));
      let at = 0, near = false;
      new IntersectionObserver(([entry]) => { near = entry.isIntersecting; }).observe(piano);
      setInterval(() => {
        if (!near) return;
        const step = line[at++ % line.length];
        [0, 2, 4].forEach((above, voice) => light(key(step + above), voice + 1, 430));
      }, 520);
    }
  }

  // The version, the date and the download follow the newest release of MagVocoder, which has its
  // releases beside other programs', as magvocoder-vX.Y. What the page says stands until GitHub
  // answers, or if it does not.
  fetch('https://api.github.com/repos/MagnarHarestad/magnarharestad.github.io/releases?per_page=100')
    .then(response => response.ok ? response.json() : null)
    .then(releases => {
      const release = (releases || []).find(r => /^magvocoder-v\d+\.\d+$/.test(r.tag_name) && !r.prerelease);
      if (!release) return;
      const version = release.tag_name.replace('magvocoder-', '');
      document.getElementById('version').textContent = version;
      document.getElementById('titled').textContent = `MagVocoder ${version}`;
      // GitHub's time is UTC; the day is the reader's own
      const at = new Date(release.published_at || ''), two = n => String(n).padStart(2, '0');
      if (!isNaN(at)) {
        const day = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
        const time = document.getElementById('released');
        time.textContent = day;
        time.dateTime = day;
      }
      const zip = (release.assets || []).find(asset => asset.name.endsWith('-windows-x64.zip'));
      if (zip) document.getElementById('windows').href = zip.browser_download_url;
      document.getElementById('notes').href = release.html_url;
    })
    .catch(() => {});
})();
