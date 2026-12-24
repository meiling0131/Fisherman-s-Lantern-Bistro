// 调色板与颜色工具。暗部往紫褐偏、亮部往暖白偏，整体才会暖。
(function (G) {
  'use strict';

  const hex2rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(G.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  };

  const LINE = '#3a2434';
  const WARM = '#fff3d0';

  G.Color = {
    hex2rgb, rgb2hex, mix,
    lit: (c, t) => mix(c, WARM, t == null ? 0.3 : t),
    dim: (c, t) => mix(c, LINE, t == null ? 0.3 : t),
  };

  G.PAL = {
    line: LINE,
    warm: WARM,
    white: '#fff8e8',
    gold: '#ffd342',
    shadow: 'rgba(40, 24, 50, 0.28)',

    // 地面
    grass: ['#9bd25f', '#7fc04f', '#66a845', '#4f8c3f'],
    dirt: ['#e2bd86', '#d0a56b', '#b98952', '#9c6e3f'],
    sand: ['#f8e9b8', '#efd898', '#dfc07a', '#c9a361'],
    shallow: ['#8fe0df', '#6ccdd6', '#4fb5cb'],
    deep: ['#3f9cc4', '#2f84b4', '#266d9f'],
    far: ['#2a72a8', '#215c92', '#1b4a7c'],
    foam: '#f0fdff',
    plank: ['#d7a468', '#bd8850', '#9c6a3c', '#774c2c'],
    floorWood: ['#e0b67c', '#cc9c62', '#b3824e'],
    floorStone: ['#d9d0c0', '#c2b7a6', '#a89c8e'],
    mat: ['#e6cf8a', '#d2b56c', '#b8974f'],

    // 材料
    wood: '#a8703f',
    woodDark: '#7a4c2c',
    stone: '#a9a4a4',
    leaf: '#5fae4a',
    leafDark: '#3f8544',
    pine: '#3f8f64',
    thatch: '#e0bd62',
    brick: '#c56a4a',
    plaster: '#f4e6c6',
    iron: '#6d6a7c',
    fire: ['#fff2a0', '#ffc44d', '#ff8a2e', '#e2502a'],
    glow: '#ffd27a',

    // 人物
    skin: ['#f9d9b4', '#eebb8e', '#cf9468', '#a36c4a'],
    hair: ['#5b3826', '#2f2536', '#d9a441', '#b5522f', '#8a7f85', '#7a4a6a', '#3f5a7a'],
    cloth: ['#e2634a', '#f0a43c', '#f2d45c', '#6fb55a', '#4aa3a0', '#5a86c8', '#8b6fc0', '#d97aa6', '#f4ead2', '#7b5a44'],
    pants: ['#4f6590', '#6b5a48', '#3f4a56', '#8a5a3c'],

    // 界面
    ui: { wood: '#8a5630', woodDark: '#5a3520', paper: '#f7e9c4', paperDark: '#e6d2a2', ink: '#4a2f27', red: '#c8553d', green: '#5f9a45', gold: '#e8b23a', blue: '#4f8fb8' },
  };
})(globalThis.G = globalThis.G || {});
