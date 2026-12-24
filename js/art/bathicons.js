// 温泉馆头一批就要用的图标：支线、岗位、横幅上那口冒气的池子。别的都晚到，见 art/bathfolk.js。
(function (G) {
  'use strict';

  G.Icons.define('bh_steam', (b) => {
    b.ell(7, 10.8, 6.8, 3.2, '#8a8496').ell(7, 10.2, 6.6, 2.8, '#d6d0d2').ell(7, 10.4, 5, 2, '#4f9fa8').ell(7, 10.7, 4.8, 1.5, '#9fe0da').r(4, 10, 3, 1, '#ffffff');
    for (const x of [2, 6, 10]) b.r(x + 1, 0, 2, 2, '#ffffff').r(x, 2, 2, 2, '#ffffff').r(x + 1, 4, 2, 2, '#ffffff').r(x + 1, 6, 1, 1, '#d4ecec');
  });
})(globalThis.G = globalThis.G || {});
