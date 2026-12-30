// The car in the header drives along the menu to the item whose section is on screen, and reverses on the way back up.
// Its place comes from the scroll position. What it passes and how its wheels turn come from its place.
{
  const header = document.querySelector('.scenic');
  const menu = header.querySelector('nav');
  const links = [...menu.querySelectorAll('a')];
  const sections = [...document.querySelectorAll('main > section')];
  const car = header.querySelector('.ride');
  const shell = car.querySelector('.shell');
  const wheels = car.querySelectorAll('.wheel');
  const asphalt = header.querySelector('.asphalt');
  const dashes = header.querySelector('.dashes');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const HEIGHT = 80;   // of the drawings
  const CAMERA = .55;  // how far the view follows the car, for each pixel that it drives
  const DASH = 44;     // one dash of the road with its gap
  const FORWARD = 1500, REVERSE = 1200; // the most pixels per second

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  /* What the car passes: the farther away, the less it moves. */
  const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647; // the same picture every time
  const hills = (width, base, waves, color) => {
    let path = `M0 ${HEIGHT}`;
    for (let x = 0; x <= width + 12; x += 12) {
      const height = base + waves.reduce((sum, [size, length, start]) => sum + size * Math.sin(x / length + start), 0);
      path += `L${x} ${(HEIGHT - height).toFixed(1)}`;
    }
    return `<path fill="${color}" d="${path}V${HEIGHT}Z"/>`;
  };
  const city = width => {
    const next = random(7);
    let walls = '', windows = '';
    for (let x = width * .52; x < width;) {
      const wide = 14 + next() * 20;
      const high = 16 + next() * 34 * clamp((x / width - .5) * 4, .35, 1);
      walls += `M${x.toFixed(1)} ${HEIGHT}v${-high.toFixed(1)}h${wide.toFixed(1)}v${high.toFixed(1)}Z`;
      for (let y = HEIGHT + 4 - high; y < 66; y += 6) {
        for (let i = 4; i < wide - 4; i += 5) if (next() > .74) windows += `M${(x + i).toFixed(1)} ${y.toFixed(1)}h1.8v2.2h-1.8Z`;
      }
      x += wide + next() * 8;
    }
    return `<path fill="#163246" d="${walls}"/><path fill="#d9b978" opacity=".55" d="${windows}"/>`;
  };
  const roadside = width => {
    const next = random(21);
    let trees = '', posts = '', lamps = '';
    for (let x = 20; x < width; x += 60 + next() * 90) {
      if (x > width * .6) {
        posts += `M${x} 70V44q0-3 4-3h7`;
        lamps += `M${x + 7} 41h7l-1 2.5h-5Z`;
      } else {
        for (const [aside, high] of [[0, 17 + next() * 9], [11, 11 + next() * 7]]) trees += `M${x + aside - 6} 70L${x + aside} ${70 - high}L${x + aside + 6} 70Z`;
      }
    }
    return `<path fill="#1f4a4c" d="${trees}"/><path fill="none" stroke="#48617a" stroke-width="1.5" d="${posts}"/><path fill="#f3dca4" d="${lamps}"/>`;
  };
  const layers = [
    { depth: .06, picture: width => hills(width, 34, [[7, 90, 0], [4, 37, 2]], '#183548') },
    { depth: .16, picture: city },
    { depth: .3, picture: width => hills(width * .62, 20, [[6, 70, 1], [3, 26, 0]], '#122a3a') },
    { depth: .7, picture: roadside },
  ];
  for (const layer of layers) layer.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

  let stops = [];      // where the car stands in the menu for each section
  let tops = [];       // where each section starts on the page
  let centers = [];    // of the menu items
  let owners = [];     // the menu item of each section, if it has one
  let menuLeft = 0, menuWidth = 0, slides = false, wheelSize = 1;
  let place = 0, speed = 0, lean = 0, last = 0, frame = 0, parked = -1, fade = 0;

  const measureSections = () => { tops = sections.map(section => section.getBoundingClientRect().top + scrollY); };

  const measureHeader = () => {
    const brand = header.querySelector('.brand');
    const carWidth = car.offsetWidth;
    menuLeft = menu.offsetLeft;
    menuWidth = menu.clientWidth;
    slides = menu.scrollWidth > menuWidth + 1;
    wheelSize = carWidth * 37 / 475;
    centers = links.map(link => link.offsetLeft + link.offsetWidth / 2);
    owners = sections.map(section => links.findIndex(link => link.hash === `#${section.dataset.menu ?? section.id}`));
    const start = brand.offsetLeft + brand.offsetWidth + 14 + carWidth / 2 - menuLeft;
    const end = slides ? centers.at(-1) + carWidth : Math.min(centers.at(-1) + carWidth, header.clientWidth - menuLeft - carWidth / 2 - 6);
    // A section without a menu item is somewhere between the items around it.
    stops = owners.map((owner, i) => {
      if (owner >= 0) return centers[owner];
      const before = owners.slice(0, i).findLast(other => other >= 0);
      const after = owners.slice(i).find(other => other >= 0);
      if (before === undefined) return start;
      return after === undefined ? end : (centers[before] + centers[after]) / 2;
    });
    const farthest = (end - start) * CAMERA + menu.scrollWidth - menuWidth;
    for (const { depth, picture, svg } of layers) {
      const width = Math.ceil(header.clientWidth + farthest * depth);
      svg.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);
      svg.setAttribute('width', width);
      svg.setAttribute('height', HEIGHT);
      svg.innerHTML = picture(width);
      asphalt.before(svg); // only once it's drawn, or the page shifts while it loads
    }
  };

  // The car stays while a section is read, and drives on as the next one comes up.
  const destination = () => {
    const line = scrollY + innerHeight * .4;
    const now = Math.max(0, tops.findLastIndex(top => top <= line));
    if (now === tops.length - 1) return { now, x: stops[now] };
    const stretch = Math.min(innerHeight * .6, (tops[now + 1] - tops[now]) * .7);
    const part = clamp((line - tops[now + 1] + stretch) / stretch, 0, 1);
    return { now, x: stops[now] + (stops[now + 1] - stops[now]) * part * part * (3 - 2 * part) };
  };

  const draw = now => {
    const slid = slides ? menu.scrollLeft : 0;
    const driven = place - stops[0];
    const view = (calm.matches ? 0 : driven * CAMERA) + slid;
    for (const { depth, svg } of layers) svg.style.transform = `translate3d(${-view * depth}px, 0, 0)`;
    dashes.style.transform = `translate3d(${-(view % DASH)}px, 0, 0)`;
    car.style.transform = `translate3d(${menuLeft + place - slid}px, 0, 0)`;
    shell.style.transform = `rotate(${lean}deg)`;
    const angle = (driven + (calm.matches ? 0 : driven * CAMERA)) / wheelSize * 180 / Math.PI % 360;
    for (const wheel of wheels) wheel.style.transform = `rotate(${angle}deg)`;
    links.forEach((link, i) => {
      link.style.setProperty('--near', clamp(1.4 - Math.abs(place - centers[i]) / 32, 0, 1).toFixed(2));
      if (i === owners[now]) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    });
  };

  const followWithMenu = () => { if (slides) menu.scrollLeft = place - menuWidth / 2; };

  const step = time => {
    const seconds = clamp((time - last) / 1000, .001, .034);
    last = time;
    const { now, x } = destination();
    const before = speed;
    // Follows without overshooting, and no faster than looks like driving.
    speed = clamp(speed + ((x - place) * 60 - speed * 15.5) * seconds, -REVERSE, FORWARD);
    place += speed * seconds;
    // The nose dips when the car slows down going forward, and rises when it slows down in reverse.
    lean += (clamp((before - speed) / seconds / 1400, -1.6, 1.6) - lean) * Math.min(1, seconds * 12);
    const isThere = Math.abs(x - place) < .3 && Math.abs(speed) < 2 && Math.abs(lean) < .02;
    if (isThere) { place = x; speed = lean = 0; }
    car.classList.toggle('braking', lean * Math.sign(speed) > .3);
    car.classList.toggle('reversing', speed < -14);
    if (!isThere) followWithMenu();
    draw(now);
    frame = isThere ? 0 : requestAnimationFrame(step);
  };

  const standAt = now => {
    parked = now;
    place = stops[now];
    speed = lean = 0;
    car.classList.remove('braking', 'reversing');
    followWithMenu();
    draw(now);
    car.classList.add('shown');
  };

  // With Reduce Motion, nothing drives: the car fades out and stands at the next item.
  const park = now => {
    if (now === parked) return;
    parked = now;
    clearTimeout(fade);
    car.classList.remove('shown');
    fade = setTimeout(standAt, 200, now);
  };

  const follow = () => {
    if (calm.matches) return park(destination().now);
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const restart = () => {
    cancelAnimationFrame(frame);
    clearTimeout(fade);
    frame = 0;
    measureHeader();
    measureSections();
    standAt(destination().now);
    follow();
  };

  // One frame does the work, however many scroll events there are, and none runs while the car stands still.
  addEventListener('scroll', follow, { passive: true });
  menu.addEventListener('scroll', () => { if (!frame) draw(destination().now); }, { passive: true });
  calm.addEventListener('change', restart);
  document.fonts.ready.then(restart);
  let width = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    restart();
  }).observe(header);
  new ResizeObserver(() => { measureSections(); follow(); }).observe(document.body);
}
