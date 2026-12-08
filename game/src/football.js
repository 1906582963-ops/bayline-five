(() => {
  'use strict';
  const Bayline = window.Bayline = {};
  const PITCH = { width: 104, depth: 64, goalTop: 23, goalBottom: 41, bar: 5.8 };
  const TEAMS = [
    { name: 'Breakwater', short: 'BRK', color: '#e54d3b', light: '#fff0cb', dark: '#8f2c42', accent: '#ff8a72', numbers: [1, 3, 6, 8, 11], names: ['Vale', 'Rios', 'Quay', 'Reed', 'Cove'] },
    { name: 'Lantern Athletic', short: 'LNT', color: '#3470de', light: '#ffe075', dark: '#223f81', accent: '#84adff', numbers: [1, 4, 5, 9, 10], names: ['Ember', 'Lumen', 'Wick', 'Flint', 'Halo'] },
  ];
  const clamp = (n, a, b) => Math.min(Math.max(n, a), b);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function vector(x, y) {
    const length = Math.hypot(x, y);
    return length > 0.001 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  }

  Object.assign(Bayline, { PITCH, TEAMS, clamp, distance, vector });
})();
