(() => {
  'use strict';
  const { Controls, Match, Scoreboard, Stadium, StadiumSound } = window.Bayline;
  const byId = id => document.getElementById(id);
  const canvas = byId('pitch');
  const stadium = new Stadium(canvas);
  const scoreboard = new Scoreboard();
  const sound = new StadiumSound();
  const match = new Match(event => sound.event(event));
  const controls = new Controls(canvas, stadium, {
    start,
    charge: () => match.beginShot(),
    shoot: aim => match.fireShot(aim),
    pass: aim => match.playPass(aim),
    switchPlayer: () => match.switchPlayer(),
    cancel: () => { match.charging = false; match.charge = 0; },
  });

  function start() {
    if (match.phase !== 'title' && match.phase !== 'full') return;
    sound.unlock();
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    controls.clear();
    match.start();
  }

  byId('kickoff').addEventListener('click', start);
  byId('rematch').addEventListener('click', start);
  byId('sound').addEventListener('click', event => {
    sound.enabled = !sound.enabled;
    if (sound.enabled) sound.unlock();
    else sound.context?.suspend().catch(() => {});
    event.currentTarget.textContent = sound.enabled ? 'Sound on' : 'Sound off';
    event.currentTarget.setAttribute('aria-pressed', String(!sound.enabled));
    event.currentTarget.blur();
  });
  byId('mouse').addEventListener('click', event => {
    controls.pointerMode = !controls.pointerMode;
    controls.pointer = null;
    event.currentTarget.textContent = `Pointer move ${controls.pointerMode ? 'on' : 'off'}`;
    event.currentTarget.setAttribute('aria-pressed', String(controls.pointerMode));
    event.currentTarget.blur();
  });

  let last = performance.now();
  let bank = 0;
  const step = 1 / 100;
  function frame(now) {
    bank += Math.min(.08, (now - last) / 1000);
    last = now;
    while (bank >= step) {
      match.tick(step, controls.sample(match.selected));
      bank -= step;
    }
    stadium.draw(match, controls.pointerShot ? controls.pointer : null);
    scoreboard.render(match);
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) controls.clear();
    last = performance.now();
    bank = 0;
  });

  requestAnimationFrame(frame);
})();
