// 布庄后来上的十对衣裳，整身照字符画：四季各一对、五个外镇各一对、压箱底的一对；还有各自头上戴的。开了局才下载，没到以前照 look 里的剪裁凑合着画，见 art/sprites.js 的 S.SUIT。
// 最底下是铺子里的：镜子跟前那一小间、柜台两头的木头人、「新」字牌子。
// 小人内框 14 × 22：头在第 3–13 行，衣裳从第 14 行画到脚底（第 21 行）。s 是皮肤，w、x 是白和白的暗部，别的字母在各自的 pal 里；行和行之间写 /。
(function (G) {
  'use strict';

  const S = G.Sprites;
  const frame = (rows) => { const all = rows.split('/'); return [22 - all.length, ...all]; };
  /** 三帧各写各的：站、迈左、迈右。 */
  const each = (...frames) => frames.map(frame);
  /** 盖住脚的裙摆、斗篷：迈步的时候最底下一行往那边一晃。 */
  const gown = (rows) => { const n = rows.length - 14, low = rows.slice(n); return each(rows, rows.slice(0, n) + low.slice(1) + '.', rows.slice(0, n) + '.' + low.slice(0, -1)); };
  /** 长衫：下摆不动，底下露着两只鞋。ch 是鞋的颜色，side 是侧面。 */
  const robe = (rows, ch, side) => each(...(side ? ['.....BBB......', '...BB...BB....', '......BBB.....'] : ['....BB..BB....', '....BB........', '........BB....']).map((low) => `${rows}/${low.replace(/B/g, ch)}`));

  // ---------- 四季 ----------

  S.sew({
    // 花朝裙：一朵倒扣的花，腰上是花萼，底下一层一层的瓣；背后停着只蝴蝶
    huachao: {
      pal: { a: '#fff6f2', p: '#ffdfe8', q: '#ff9db8', r: '#e8648c', g: '#8fd05c', G: '#5a9a44', B: '#5aa8e8', W: '#e6f6ff' },
      down: gown('...saaaaaas.../.qqggGggGggqq./.qrpgppppgprq./..sppqppqpps../..qpqqppqqpq../.qqqrqqqqrqqq./.rqqrrqqrrqqr./.rrr.rrrr.rrr.'),
      up: gown('...aaaaaaaa.../.qqggGggGggqq./.qrpgppppgprq./..spBBqBBpps../..qpBWeWBqpq../.qqqqBeBqrqqq./.rqqrrqqrrqqr./.rrr.rrrr.rrr.'),
      right: gown('....saaaa...../....gqqqgg..../....pqrrpp..../...pppsqppp.../...qpqqpqqp.../..qqrqqqrqqq../..rqqrqqrrqq../..rrr.rrr.rr..'),
    },
    // 踏青衫：葱绿的半臂，一枝桃花从下摆斜着长到肩上
    taqing: {
      pal: { a: '#fdf8ea', v: '#e4d9be', g: '#a5d077', G: '#7aa850', b: '#8a5a3c', r: '#ff8fb0', R: '#d85a84', y: '#ffe07a', z: '#c98a5a', B: '#6b4a3a' },
      down: robe('...ggassagg.../..ggggaaggrg../.aagggaagryrv./.saagggabgrvs./..zzzzzbzzzz../..aaaabaaaav../..arabaaaavv..', 'B'),
      up: robe('...gggggggg.../..grggggggGg../.aryrgggggGvv./.sargbgggGavs./..zzzzbzzzzz../..aaaaabaaav../..aaaaaabrvv..', 'B'),
      right: robe('....gggggr..../...ggggbryr.../...gaavbgrg.../...gavsbggg.../....zzbzzz..../...aaabaaav.../...araaaaavv..', 'B', 1),
    },
    // 浪花裙：裙边滚着一道浪，浪尖翻着白
    langhua: {
      pal: { a: '#f2fbff', b: '#a5dcf2', c: '#5ab9e0', C: '#2f8fc4', n: '#1f6a9e', y: '#ffe3a0', o: '#fff3e0' },
      down: each(...['..wwccccccww../.wCCwwccwwCCw./.CCCCCwwCCCCC./wCnCCwCCwCCnCw', '..wccccccwwc../.CCwwccwwCCww./.CCCCwwCCCCCC./CnCCwCCwCCnCw.', '..cwwccccccw../.wwCCwwccwwCC./.CCCCCCwwCCCC./.wCnCCwCCwCCnC'].map((low) => '...sowowows.../..saabbbbaas../..syyyyyyyys../..sbbbbbbbbs../' + low)),
      up: each(...['..wwcyyyycww../.wCCwyccywCCw./.CCCCywwyCCCC./wCnCCwCCwCCnCw', '..wccyyyywwc../.CCwwyccyCCww./.CCCywwCyCCCC./CnCCwCCwCCnCw.', '..cwwyyyyccw../.wwCCyccywwCC./.CCCCyCwwyCCC./.wCnCCwCCwCCnC'].map((low) => '...sowowows.../..saabbbbaas../..syyyyyyyys../..sbbbbbbbbs../' + low)),
      right: each(...['...wwccccww.../..wCCwwcwwCC../..CCCCCwCCCCw./..CnCwCCCwCnC.', '...wccccwwc.../..CCwwcwwCCw../.CCCCCwCCCCC../.CnCwCCCwCnC..', '...cwwccccw.../..wwCCwwcwwC../..CCCCCCwCCCC./...CnCwCCCwCnC'].map((low) => '....sowows..../....abbsba..../....yyysyy..../....bbbsbb..../' + low)),
    },
    // 听潮衫：上头是白的，越往下越是海；裤腿挽着，光脚，腰上挂一只海螺
    tingchao: {
      pal: { a: '#f7fcff', v: '#cfe3f0', b: '#a5dcf2', c: '#5ab9e0', C: '#2f8fc4', n: '#1f6a9e', y: '#ffe3a0', o: '#fff3dc', O: '#f0bd8e', P: '#ee7a62' },
      down: each(...['...nnn..oPP.../...sss..sss...', '...nnn..oPP.../...sss........', '...sss..oPP.../........sss...'].map((low) => '...aaassaaa.../..aaaassaaav../..abbbbbbbbv../..sccccccccs../...yyyyynon.../..CwwCwnOoon../' + low)),
      up: each(...['...nnn..nnn.../...sss..sss...', '...nnn..sss.../...sss........', '...sss..nnn.../........sss...'].map((low) => '...aaaaaaaa.../..aaaaaaaaav../..abbbbbbbbv../..sccccccccs../...yyyyyyyy.../..CwwCCwwCCw../' + low)),
      right: each(...['.....nPPn...../.....ssss.....', '...nnnPPnn..../...ss...sss...', '.....nPPn...../......sss.....'].map((low) => '....aaaas...../....aavaaa..../....bbvbbb..../....ccsccc..../....ynonyy..../...CnOoonwC.../' + low)),
    },
    // 银杏裙：细细的腰是叶柄，裙摆撑开是一片大银杏叶，当中一道缺口；背后一只大蝴蝶结
    yinxing: {
      pal: { a: '#fff8e6', v: '#ecdcb8', y: '#ffd23f', Y: '#f2ac1f', o: '#d88a20', b: '#8a4a24', l: '#fff2a8' },
      down: gown('...aabbbbaa.../..aaaabbaaaa../..avaabbaava../..s.bbbbbb.s../...yYylylYy.../..lyYyYYyYyl../.yyYyyYYyyYyy./yyYyyyaayyyYyy'),
      up: gown('...aaaaaaaa.../..aaaaaaaaaa../..bbbabbabbb../..bbbbbbbbbb../..bbbYbbYbbb../..yyYbYYbYyy../.yyYyyYYyyYyy./yyYyyyaayyyYyy'),
      right: gown('....aaaabb..../....aavabb..../...bbavaa...../..bb.bsbbb..../...byyYyyYy.../..lyYyyYyyYl../..yYyyyYyyyYy./.yyYyyyYyaaYyy'),
    },
    // 扫叶衫：金黄的长围巾，衣摆上、脚边上都是叶子
    saoye: {
      pal: { a: '#9a6846', v: '#7a5036', y: '#ffd23f', Y: '#e8a020', l: '#fff2a8', z: '#5f3a28', B: '#4a3028' },
      down: each('..yyyyyyyyyy../..yYyyyyyYyy../.aaaayYaaaavv./.saaayYaaavvs./..zzzyYzzzzz../..aayYaaayav../..ayaaaylyav../.y..BB..BB.y..', '..yyyyyyyyyy../..yYyyyyyYyy../.aaaayYaaaavv./.saaayYaaavvs./..zzzyYzzzzz../..aayYaaayav../..ayaaaylyav../y...BB.....y..', '..yyyyyyyyyy../..yYyyyyyYyy../.aaaayYaaaavv./.saaayYaaavvs./..zzzyYzzzzz../..aayYaaayav../..ayaaaylyav../.y......BB..y.'),
      up: robe('..yyyyyyyyyy../..yyyYyYyyyy../.aaaaayYaaavv./.saaaayYaavvs./..zzzzyYzzzz../..aylyyYaaav../..aaylaaaylv..', 'B'),
      right: robe('...yyyyyyy..../..yyYyyyYy..../.yY.aavvaa..../.yYaaavsaa..../.y..zzzzzz..../...aayaaaav.../...aylyaayvv..', 'B', 1),
    },
    // 寻梅斗篷：手笼里暖着，一枝红梅从下摆开上来
    xunmei: {
      pal: { m: '#bdaee4', M: '#9584c8', o: '#d6ccf2', f: '#fffaf4', F: '#ddd2ea', r: '#e03a52', R: '#ff8a96', b: '#6b4a5e' },
      down: gown('..ffffrrffff../.ommmfrrfmmmM./.ommmmffmmmmM./.ommffffffmmM./ommmfFFFFfmmMM/ombrmmffmmmmMM/obrRrmffmmrmMM/ffffffffffffff'),
      up: gown('.ffffffffffff./.ommmmMmmmmmM./.ommmmMmmmmmM./ommmmmMmmrmmMM/ommmmmMmrRrmMM/ommrmmMmbrmMMM/omrRrbbbmmmMMM/ffffffffffffff'),
      right: gown('..ffffffrf..../..ommmmmfrf.../..ommMmmmf..../.ommmMmmfff.../.ommmMmmfFf.../.ombrmMmmff.../ombrRrmmmmf.../ffffffffffff..'),
    },
    // 白鹤氅：两只大袖子是翅膀，袖口一排黑翎
    hechang: {
      pal: { a: '#fbfcff', v: '#d3daec', n: '#2e2a3a', N: '#565170', r: '#e2362e', B: '#c8453a' },
      down: robe('...nnnssnnn.../..aaannnnaaa../.aavaannaavaa./aavaavrravaava/avaavaaaavaava/nNavaaaaaavaNn/.nNnaaaaaanNn.', 'B'),
      up: robe('...nnnnnnnn.../..aavaaaavaa../.aavaavvaavaa./aavaavaavaavaa/avaavaavaavaav/nNnavaavaavnNn/.nNnNaaaaNnNn.', 'B'),
      right: robe('....nnnns...../...aavaaa...../..aavaavaa..../..avaavaara.../.aavaavaaa..../.nNavaavaav.../..nNnNaaaavv..', 'B', 1),
    },

    // ---------- 五个外镇 ----------

    // 江枫裙：枫叶裁的云肩，裙子从傍晚一路暗到夜里的河，河上三点灯，灯底下拖着影子
    jiangfeng: {
      pal: { c: '#fff2dc', r: '#ec4a34', R: '#b8281e', o: '#ff9a3a', m: '#8a4a86', M: '#5f4390', n: '#3a4490', N: '#283070', y: '#ffe07a', O: '#ff9a3a' },
      down: gown('...rrroorrr.../..rrorrrrorr../.crrRrrrrRrrc./.scrRcrrcRrcs./...mrmmmmrm.../..mmmmymmmmm../.nnynMOMnnynn./.NNONNNNNNONN.'),
      up: gown('...rrrrrrrr.../..rrorrrrorr../.crrRrooRrrrc./.sccrRrrRrccs./...mmrRRrmm.../..mymmrrmmym../.nnOnnnnnnOnn./.NyNNNyNNNNyN.'),
      right: gown('....rrrrr...../...rrorrrr..../...rrrRrrR..../....rcsRrr..../....mmmmmm..../...mmmymmmm.../..nnnnOnnynn../..NNyNNNNONN..'),
    },
    // 渔火衫：夜里的江。衣襟是一道枫红，前头三点灯；背后一弯月亮，四点灯
    yuhuo: {
      pal: { a: '#46529c', b: '#364488', n: '#28376f', w: '#7fa6d6', y: '#ffe07a', O: '#ff9a3a', r: '#e2483a', m: '#fff3c0', B: '#2a2438' },
      down: robe('...aarssraa.../..aaaarrraaa../.aaaaaaraaabb./.saaaaabbbbbs./..rrrrrrrrrr../..bbybbbbybb../..nwOwnynwOw..', 'B'),
      up: robe('...aaammaaa.../..aaammaaaaa../.aaaammaaaabb./.saaaammmbbbs./..rrrrrrrrrr../..bybbybbbyb../..wOnwOwynOw..', 'B'),
      right: robe('....aarrs...../...aaaarra..../...aabbaaa..../...aabsbbb..../....rrrrrr..../...bbybbbby.../...nwOwnnwOw..', 'B', 1),
    },
    // 滚滚斗篷：一只会走路的熊猫，手里啃着竹子，后头一团尾巴
    gungun: {
      pal: { a: '#fffdf6', v: '#dcd3c6', n: '#46424f', N: '#2e2a38', g: '#8fd05c', G: '#5a9a44' },
      down: each(...['..nnnn..nnnn..', '..nnnn........', '........nnnn..'].map((low) => '..nnnnnnnnnn../.nnnnaaaannnn./.nnnaaaaaannn./.nngGggGggGnn./..aaaaaaaaav../.aaaaaaaaaaav./.aaaaaaaaaavv./' + low)),
      up: each(...['..nnnn..nnnn..', '..nnnn........', '........nnnn..'].map((low) => '..nnnnnnnnnn../.nnnnnnnnnnnn./.nnaaaaaaaann./.naaaavvaaaan./..aaavwwvaaa../.aaavwwwwvaav./.aaaavwwvaavv./' + low)),
      right: each(...['...nnnnnnn....', '..nnnn.nnnn...', '....nnnnnnn...'].map((low) => '....nnnnnn..../...nnnnnnn..../...annnnaagG../..aaannnggG.../.vaaaaaaaaa.../vwaaaaaaaaa.../.vaaaaaaavv.../' + low)),
    },
    // 墨竹长衫：一身宣纸，一竿墨竹从下摆长上来，角上盖着个红印
    mozhu: {
      pal: { a: '#fdfaf0', v: '#ddd6c6', g: '#9a9aa8', G: '#3c3c4a', R: '#e2362e', B: '#2e2a38' },
      down: robe('...aaassaaa.../..aaaaaaaGga../.aaaaaGaGgavv./.saaaaaGGaavs./..aaaaaaGaGv../..aRaaaaGGvv../..aaaaaaGavv..', 'B'),
      up: robe('...aaaaaaaa.../..aaGaaaagaa../.aGaGaGaagagv./.saGGGaagaavs./..aaGaaaaggv../..aaGGaaagvv../..aaGaaaagvv..', 'B'),
      right: robe('....aaaas...../...aaaaaaG..../...aavvGaG..../...aavsaGG..../...aaaaaGa..../...aaaGaGav.../...aaaaGGavv..', 'B', 1),
    },
    // 泉边舞衣：绿松石的裙子缀着金，一条长带子绕过两只胳膊，飘在身后
    feitian: {
      pal: { a: '#e8503c', g: '#ffd24a', y: '#fff0a0', p: '#35b8b0', q: '#238a8a', n: '#ff8fb8', m: '#d85a8a' },
      down: each('...sggyyggs.../n.saaaggaaas.n/nnsaaaaaaaasnn/.mnssssssssnm./..mggygygygm../.mpppppppppqm./.npppgpppgqqn./nngppgppgppqnn', '...sggyyggs.../..saaaggaaas.n/n.saaaaaaaasnn/nnnssssssssnm./.mmggygygygm../.mpppppppppqm./.npppgpppgqqn./.ngppgppgppqnm', '...sggyyggs.../n.saaaggaaas../nnsaaaaaaaas.n/.mnssssssssnnn/..mggygygygmm./.mpppppppppqm./.npppgpppgqqn./mnpgppgppgpqn.'),
      up: each('...ssssssss.../n.saaaaaaaas.n/nnsaaaaaaaasnn/.mnnssssssnnm./..mgnnnnnngm../.mpppmmmmppqm./.npppgpppgqqn./nngppgppgppqnn', '...ssssssss.../..saaaaaaaas.n/n.saaaaaaaasnn/nnnnssssssnnm./.mmgnnnnnngm../.mpppmmmmppqm./.npppgpppgqqn./.ngppgppgppqnm', '...ssssssss.../n.saaaaaaaas../nnsaaaaaaaas.n/.mnnssssssnnnn/..mgnnnnnngmm./.mpppmmmmppqm./.npppgpppgqqn./mnpgppgppgpqn.'),
      right: each('....sggyg...../.nn.aasaaa..../nmmnaasaag..../m..mnsnsss..../....ggnygg..../..mmppnpppq.../.mn.ppgpnpgq../nn.pgppgppgpq.', '....sggyg...../nn..aasaaa..../mmmnaasaag..../...mnsnsss..../....ggnygg..../..mmppnpppq.../.mnpppgpnpgq../nnpgppgppgpqq.', '....sggyg...../....aasaaa..../nn.naasaag..../mmmmnsnsss..../....ggnygg..../...mppnpppq.../..mnppgpnpgq../.nn.gppgppgpqq'),
    },
    // 鼓手短褂：敞着怀，光着胳膊，一面腰鼓；走一步，换只手敲
    gushou: {
      pal: { a: '#2f9a98', g: '#ffd24a', r: '#e2483a', R: '#b02a24', c: '#fff3d6', p: '#f6e2b4', q: '#d8bc84', z: '#f0704a', b: '#a8562e' },
      down: each(...[['..sagssssgas../..acrrrrrrca../..scrggggrcs..', '..pppp..pqqq../...bb....bb...'], ['.s.agssssgas../..acrrrrrrca../..zcrggggrcs..', '..pppp..pqbb../...bb.........'], ['..sagssssga.s./..acrrrrrrca../..scrggggrcz..', '..bbpp..pqqq../.........bb...']].map(([mid, low]) => `...agssssga.../..saggssggas../${mid}/..pcRRRRRRcq../${low}`)),
      up: each(...['..pppp..pqqq../...bb....bb...', '..pppp..pqbb../...bb.........', '..bbpp..pqqq../.........bb...'].map((low) => '...aaaaaaaa.../..saagggaaas../..sagaggagas../..saagggaaas../..szzzzzzzzs../..ppppppppqq../' + low)),
      right: each('....aaags...../....asags...../....asssrr..../....aaarccr.../....zzzrccr.../...ppppprr..../...ppppppq..../....bbbb......', '....aaags...../....asags...../....assrr...../....aarccrs.../....zzrccr..../...ppppprrq.../..ppp..pqq..../..bbb...bbb...', '....aaags...../....asags...../....asssrr..../....aaarccr.../....zzzrccr.../...ppppprr..../...ppppppq..../.....bbbb.....'),
    },
    // 雪山节盛装：一围裙的彩虹，胸口珊瑚、松石、蜜蜡挂了三层
    xueshan: {
      pal: { n: '#434a8c', N: '#31366c', f: '#fffaf0', F: '#ddd2dc', C: '#f0503c', T: '#45c4b8', o: '#ffb02e', r: '#e84a5a', y: '#ffd84a', p: '#f07fa8', P: '#c85a86' },
      down: gown('..fffoCCofff../.ppnCTooTCnpP./.ppnnoCConnpP./.fsyyyTTyyysf./..nrrrrrrrrN../.nnyyyyyyyynN./.nnTTTTTTTTnN./ffnppppppppnff'),
      up: gown('..ffffffffff../.ppnnnTTnnnpP./.ppnnnoonnnpP./.fsyyyCCyyysf./..nnnnTTnnnN../.nnnnnoonnnnN./.rryyTTppyyrr./ffffffffffffff'),
      right: gown('...ffffCC...../...nnpppoT..../...nnpppCo..../...yyyfsTy..../...nnnnnrrr.../..nnnnnnyyy.../..nnnnnnTTTT../.ffffffnpppp..'),
    },
    // 转山袍：褪下一只袖子，空袖子掖在腰里
    zhuanshan: {
      pal: { n: '#434a8c', N: '#31366c', f: '#fffaf0', a: '#fffdf4', v: '#ddd2c4', r: '#e2483a', y: '#ffd24a', T: '#45c4b8', p: '#f07fa8', b: '#a8443a' },
      down: each(...['..ffbbb..bbb..', '..ffbbb.......', '..ff.....bbb..'].map((low) => '...aaaaffnn.../..aaaaffnnnn../.vaaaffnnnnnn./.saaffnnnnnNs./..nnrrrrrrrr../.Nnnnnnnnnnn../.NNnTpyTpyTp../' + low)),
      up: each(...['..bbb..bbbff..', '..bbb.....ff..', '.......bbbff..'].map((low) => '...nnffaaaa.../..nnnnffaaaa../.nnnnnnffaaav./.snnnnnnffaas./..rrrrrrrrnn../..nnnnnnnnnnN./..pTypTypTnNN./' + low)),
      right: each(...['..ff.bbbb.....', '..ffbb..bbb...', '..ff..bbbb....'].map((low) => '....aaffn...../....aaaffn..../....vaaafn..../....vaasff..../...nrrrrrr..../..Nnnnnnnn..../..NnTpyTpyT.../' + low)),
    },
    // 织金马面裙：立领短袄，前头一幅平平的裙门，两边细褶，一道织金
    mamian: {
      pal: { a: '#fff4e0', v: '#e4d0b0', r: '#d8362c', g: '#ffcf4d', O: '#d89a28', b: '#2f92c0', B: '#1f6d96' },
      down: gown('...aarggraa.../..aaaaggaaaa../.aagaaggaagav./.srrrrrrrrrrs./..bBbbbbbbBb../.bBbBbbbbBbBb./gOgOggrrggOgOg/bBbBbbbbbbBbBb'),
      up: gown('...aaaaaaaa.../..aaagggaaaa../.aagaagaaagav./.srrrrrrrrrrs./..bBbbbbbbBb../.bBbBbbbbBbBb./gOgOggrrggOgOg/bBbBbbbbbbBbBb'),
      right: gown('....aaarg...../....avvaag..../....aavvaa..../....rrrsrr..../...bBbBbbb..../..bBbBbbbbb.../..gOgOggrgg.../.bBbBbbbbbbb..'),
    },
    // 飞鱼袍：胸口一条长翅膀的金鱼，下摆百褶，一道金襕
    feiyu: {
      pal: { r: '#d8402e', R: '#a82a26', g: '#ffd24a', O: '#e09a2a', w: '#fff8ec', n: '#2e2636', b: '#2e2636' },
      down: robe('...rrrwwrrr.../..grrrgOrrrr../.rrggggggegrR./.sgrrgOOgrrRs./..nnnnggnnnn../..rRrrRrrRrr../.gggOgggOggOg.', 'b'),
      up: robe('...rrrrrrrr.../..grrrgOrrrr../.rrggggggegrR./.sgrrgOOgrrRs./..nnnnnnnnnn../..rRrrRrrRrr../.gggOgggOggOg.', 'b'),
      right: robe('....rrrrw...../...rrrrrgg..../...rrRRgge..../...rrRsrgg..../....nnnngn..../...rRrrRrrR.../..ggOgggOggg..', 'b', 1),
    },

    // ---------- 压箱底 ----------

    // 银河天衣：从霞光一路染到半夜，星星一步一换
    tianyi: {
      pal: { p: '#ffd9ec', q: '#eab4f0', c: '#b394f2', b: '#7a80e6', n: '#4a55c4', N: '#323a96', Y: '#ffd85a', y: '#fff6b0' },
      down: each(...['ccceccyccceccb/bybebbbbbbebwb/YYYenwnnyneYYY/..NNNNNNNNNN..', 'cwcecccccceccb/bbbebybbbbebby/YYYennnwnneYYY/.NNNNNNNNNN...', 'ccceccccwcecyb/bbwebbbbybebbb/YYYeynnnnweYYY/...NNNNNNNNNN.'].map((low) => '...ppYssYpp.../..ppppYYpppp../ppqppppppppqpp/qqqeYYYYYYeqqq/' + low)),
      up: each(...['cccecYccYceccb/bybebYbbYbebwb/YYYenwnnyneYYY/..NNNNNNNNNN..', 'cwcecYccYceccb/bbbebYbbYbebby/YYYennnwnneYYY/.NNNNNNNNNN...', 'cccecYccYcecyb/bbwebYbbYbebbb/YYYeynnnnweYYY/...NNNNNNNNNN.'].map((low) => '...pppppppp.../..pppppppppp../ppqppppppppqpp/qqqeYYYYYYeqqq/' + low)),
      right: each(...['...cccqqcc..../..bbbecccebb../.nynbeYYYebwn./NNNnNNNNNNNN..', '...cccqqcc..../..bybecccebb../.nnnbeYYYebnn./.NNwNNNNNNNN..', '...cccqqcc..../..bbbecccewb../.nnwbeYYYebyn./.NNNnNNNNNNNN.'].map((low) => '....pppYs...../...ppppYp...../...pppqqpp..../...qqqqqqs..../' + low)),
    },
    // 星斗披风：背后北斗七颗星连成一把勺，走起来轮着亮
    xingdou: {
      pal: { n: '#36409a', N: '#252c70', m: '#6f7fd0', a: '#f2f4ff', v: '#c4cdf4', y: '#ffe08a', Y: '#ffb83a', w: '#ffffff', z: '#8a98dc' },
      down: gown('..yynassanyy../.nnnyaaaaynnn./.nnnnyYYynnnN./nwnnnaaaannnnN/nnnnnzzzznnwnN/nnnwnaaaavnnnN/nynnnaaavvnynN/yyyyyaaavvyyyy'),
      up: each('.yyyyyyyyyyyy./nwmnnnnnnnnnnN/nnnwmwnnnmmwnN/nnnnnnmwmnnmnN/nnnnnnnmnnnmnN/nnnnnnnnwmmwnN/NnnnnnnnnnnnNN/yyyyyyyyyyyyyy', '.yyyyyyyyyyyy./nymnnnnnnnnnnN/nnnwmynnnmmwnN/nnnnnnmwmnnmnN/nnnnnnnmnnnmnN/nnnnnnnnymmwnN/NnnnnnnnnnnnNN/yyyyyyyyyyyyy.', '.yyyyyyyyyyyy./nwmnnnnnnnnnnN/nnnymwnnnmmynN/nnnnnnmymnnmnN/nnnnnnnmnnnmnN/nnnnnnnnwmmynN/NnnnnnnnnnnnNN/.yyyyyyyyyyyyy'),
      right: gown('...yyyyya...../..nnnnnyaa..../..nwnnnnya..../.nnnnnnnaa..../.nnnwnnnzz..../.nnnnnnnaav.../nnynnwnnaavv../yyyyyyyyaavv..'),
    },
  });

  // ---------- 头上戴的 ----------
  // 写法同 art/wear.js 的 G.Pins：从第 top 行往下贴，数字对各自的 pal，h、k 是头发；cap 是整顶的，把两个髻收进去。另挑了头饰、帽子，这一样就让开。
  const pin = (top, pal, down, up, right, cap) => { const side = (rows) => [top, ...rows.split('/')]; return { cap, pal, down: side(down), up: side(up), right: side(right) }; };
  G.join(G.Pins, {
    c_huachao: pin(2, { 0: '#ff8fb0', 1: '#ffc4d4', 2: '#ffd23f', 3: '#fffaf2', 4: '#6fbf4f', 5: '#c3a4f5', 6: '#e0557e' },
      '....401104..../..4341221434../.432301103234./55434600643455/52.4......4.25/.5..........5.',
      '....401104..../..4341111434../.433301103334./55434600643455/55.4..44..4.55/.5....44....5./.....4..4...../.....4..4.....',
      '....401104..../..4341221434../.432301103234./55434600643455/52.4......4.5./.5............'),
    c_taqing: pin(0, { 0: '#f6eed8', 1: '#ddceaa', 2: '#c98a5a', 3: '#8a5a3c', 4: '#ff8fb0', 5: '#d85a84', 6: '#ffe07a' },
      '............4./.....001...464/...00000013.4./..00000000135./..0000000013../.222222222222.',
      '.4............/464...001...../.4.3000000..../.53000000001../..3000000001../.222222222222./.....0000...../.....0..0...../.....0..0...../.....0..0...../.....1..1.....',
      '.4............/464..001....../.4.3000001..../.53000000001../..3000000001../.222222222222./00............/0............./0............./1.............'),
    c_langhua: pin(0, { 0: '#fff6ea', 1: '#ffb6c4', 2: '#f08fa0', 3: '#5ab9e0' },
      '.....0110...../....010010..../....011110..../.3.3.0220.3.3./0.0.0....0.0.0/.0..........0.',
      '///.3.3.3..3.3.3./0.0.0.00.0.0.0/.0..........0.',
      '......0110..../.....010010.../.....011110.../.3.3.302203.3./0.0.0....0.0../.0............'),
    c_tingchao: pin(0, { 0: '#f7fcff', 1: '#3f9fd0', 2: '#1f6a9e' },
      '.....hhhh...../....hhhhhk..../.....1001...../............../............../.000000000000./.111111111111./............11/............0.',
      '.....hhhh...../....hhhhhk..../.....1001...../............../............../.000000000000./.111110011111./.....1..1...../....00..00..../....1....1....',
      '...hhhh......./..hhhhhk....../...1001......./............../............../.000000000000./1111111111111./11............/00............/1.............'),
    c_yinxing: pin(0, { 0: '#ffd23f', 1: '#f2ac1f', 2: '#fff2a8', 3: '#b8642a' },
      '...000..000.../..0002002000../...01200210.../....011110..../.....1331...../......33......',
      '...000..000.../..0002002000../...01200210.../....011110..../.....1331...../......33......',
      '....000.000.../...00200200.../....012021..../.....0111...../......33....../......3.......'),
    c_saoye: pin(0, { 0: '#a8744e', 1: '#7a5036', 2: '#ffd23f', 3: '#e8a020', 4: '#5f3a28' },
      '..22.22......./..22222001..../...2320000..../..0030000001../..0000000001../.444444444444.',
      '.......22.22../....00122222../....0000232.../..0000000300../..0000000001../.444444444444./.....0000...../.....0..0...../.....0..0...../.....0..0...../.....1..1.....',
      '..22.22......./..22222001..../...2320000..../..0030000001../..0000000001../.444444444444./00............/0............./0............./1.............'),
    c_xunmei: pin(0, { 0: '#bdaee4', 1: '#9584c8', 2: '#fffaf4', 3: '#ddd2ea', 4: '#e03a52', 5: '#ff8a96', 6: '#d6ccf2' },
      '......00....../.....6001...../....600001..../..6000000001../.600222222001./.602222222201./60223....32201/602........201/602........201/602........201/602........201/602........201/.622......221.',
      '......00....../.....6001...../....600001..../..6000010001../.600000100001./.600000100001./60000001000001/60000001000001/60000001000001/60000001000001/60000001000001/60000001000001/.600000100001./.600000100011.',
      '....00......../...60001....../..60000001..../.6000000002.../.60000000222../600000002222../60000002223.../600000022...../600000022...../600000022...../600000022...../600000022...../.60000022.....', 1),
    c_hechang: pin(0, { 0: '#fbfcff', 1: '#c4cde2', 2: '#e2362e', 3: '#ff8a7a' },
      '......22....../.....3222...../....002200..../...00000001.../..0000000001../.111111111111.',
      '......22....../.....2222...../....002200..../...00000001.../..0000000001../.111111111111./.....0000...../.....0..0...../.....0..0...../.....0..0...../.....1..1.....',
      '......22....../.....3222...../....002200..../...00000001.../..0000000001../.111111111111./00............/0............./0............./1.............'),
    c_jiangfeng: pin(0, { 0: '#ec4a34', 1: '#b8281e', 2: '#ff9a3a', 3: '#ffd24a' },
      '......00....../...0..00..0.../...00200200.../....020020..../.2...0110...2./222...11...222/.2..........2./.3..........3.',
      '......00....../...0..00..0.../...00200200.../....020020..../.2...0110...2./222...11...222/.2..........2./.3..........3.',
      '......0......./...0..0..0..../...0020200..../....02020...../.2...010...2../222...1...222./.2.........2../.3............'),
    c_yuhuo: pin(0, { 0: '#364488', 1: '#28376f', 2: '#e2483a', 3: '#ec4a34', 4: '#ff9a3a', 5: '#5f74b8' },
      '...........3../.....500.3.3.3/...5000000343./..500000003343/..5000000013../.222222222222.',
      '..3.........../3.3.3.500...../.343000000..../34330000000.../..3100000000../.222222222222./.....0000...../.....0..0...../.....0..0...../.....0..0...../.....1..1.....',
      '..3.........../3.3.3500....../.343000000..../34330000000.../..3100000000../.222222222222./00............/0............./0............./1.............'),
    c_gungun: pin(0, { 0: '#fffdf6', 1: '#dcd3c6', 2: '#46424f', 3: '#1f1c28' },
      '.222......222./2222......2222/22200000000222/.200000000002./.022200002220./00232000023200/00000022000000/00..........01/00..........01/00..........01/00..........01/00..........01/.00........01.',
      '.222......222./2222......2222/22200000000222/.200000000002./.000000000000./00000000000001/00000000000001/00000000000001/00000000000001/00000000000001/00000000000001/00000000000011/.000000000011./.000000000111.',
      '..222...222.../.2222..2222.../.22200000222../..0000000000../.000000002220./.0000000023202/.000000000000./.000000......./.00000......../.00000......../.00000......../.00000......../.00000........', 1),
    c_mozhu: pin(0, { 0: '#3c3c4a', 1: '#5f5f72', 2: '#2a2834', 3: '#d8a04a', 4: '#fff6e0', 5: '#1f1c28' },
      '............55/.....110...44./...11000003.../..1000000300../..1000003000../.222222222222.',
      '55............/.44...110...../...3000000..../..0030000001../..0003000001../.222222222222./.....0000...../.....0..0...../.....0..0...../.....0..0...../.....2..2.....',
      '55............/.44..110....../...3000000..../..0030000001../..0003000001../.222222222222./00............/0............./0............./2.............'),
    c_feitian: pin(0, { 0: '#ffd24a', 1: '#fff0a0', 2: '#35b8b0', 3: '#e8503c', 4: '#ff8fb8' },
      '..hhh.11.hhh../.hh.hh00hh.hh./.hh..h33h..hh./..0h003300h0../.020020020020./0............0/2............2/0............0/4............4',
      '..hhh.11.hhh../.hh.hh00hh.hh./.hh..h00h..hh./..0h000000h0../.000000000000./0............0/2............2/0............0/4............4',
      '..hhh..11...../.hh.hh.00hh.../.hh..hh33.hh../..0hhh0330h0../.020020020020./...0........../...2........../...0........../...4..........', 1),
    c_gushou: pin(1, { 0: '#c03a44', 1: '#ffd24a', 2: '#fff3d6', 3: '#8a2230' },
      '....000000..../...01200210.../...02100120.../..1111111111../.1............/.1............/.2............',
      '....000000..../...01200210.../...02100120.../..1111111111../............1./............1./............2.',
      '....000000..../...01200210.../...02100120.../..1111111111../..1.........../..1.........../..2...........'),
    c_xueshan: pin(2, { 0: '#ffb02e', 1: '#f0503c', 2: '#45c4b8', 3: '#fff3dc', 4: '#ffd84a' },
      '......00....../.414020020414./0.3..3..3..3.0/2............2/1............1/0............0/2............2/1............1/0............0/3............3',
      '............../.414041140414./0............0/2............2/1............1/0............0/2............2/1............1/0............0/3............3',
      '........00..../.414020020414./...3..3..3..../...2........../...1........../...0........../...2........../...1........../...0........../...3..........'),
    c_zhuanshan: pin(0, { 0: '#ffd24a', 1: '#d8922a', 2: '#fff0a0', 3: '#fffaf0', 4: '#ddd2dc', 5: '#e2483a' },
      '......55....../....001100..../...01200210.../..0010220100../.333333333333./33433433433433/333........333/.3..........3.',
      '......55....../....001100..../...01200210.../..0010220100../.333333333333./33433433433433/.333333333333./.343343343343.',
      '......55....../....001100..../...01200210.../..0010220100../.333333333333./33433433433433/.3333........./.333..........'),
    c_mamian: pin(0, { 0: '#ffcf4d', 1: '#fff0b8', 2: '#e2362e', 3: '#ff7a6a', 4: '#fff6ea', 5: '#3f9fd0' },
      '......11....../..2..0110..2../.232.0550.232./..20.0110.02../.000000000000./4............4/0............0/4............4/2............2',
      '......11....../..2..0110..2../.232.0000.232./..20.0000.02../.000000000000./4............4/0............0/4............4/2............2',
      '.......11...../..2...0110.2../.232..0550232./..20..0110.2../.000000000000./...4........../...0........../...4........../...2..........', 1),
    c_feiyu: pin(0, { 0: '#2e2636', 1: '#54486a', 2: '#e2362e', 3: '#ffcf4d', 4: '#fff0b8' },
      '......33....../....000000..../...01000000.../...01000000.../...22233222.../01111111111110/.000000000000./.3..........3./.2..........2./.3..........3.',
      '......33....../....000000..../...01000000.../...01000000.../...22222222.../01111111111110/.000000000000.',
      '......33....../....000000..../...01000000.../...01000000.../...22222332.../01111111111110/.000000000000./..3.........../..2.........../..3...........'),
    c_tianyi: pin(0, { 0: '#ffe08a', 1: '#fff6d0', 2: '#ffffff', 3: '#e8b84a', 4: '#b394f2' },
      '..0...22...0../.00..2222..00./.000..22..000./..0000000000../...31000013.../.1.3......3.1./0............0/4............4/1............1/0............0/4............4',
      '..0...22...0../.00..2222..00./.000..22..000./..0000000000../...30000003.../.1..........1./0............0/4............4/1............1/0............0/4............4',
      '...0...2..0.../..00..222.00../..000..2.000../...00000000.../....310013..../............../...0........../...4........../...1........../...0........../...4..........', 1),
    c_xingdou: pin(0, { 0: '#ffe08a', 1: '#fff6d0', 2: '#c4cdf4', 3: '#ffffff', 4: '#6f7fd0' },
      '......00....../....hhhhhk..../....2hhhh2..../....230032..../.222234432222.',
      '......00....../....hhhhhk..../....2hhhh2..../....222222..../.222222222222./............../.....4..4...../.....4..4...../.....4..4...../.....0..0.....',
      '......00....../....hhhhhk..../....2hhhh2..../....222232..../.222222222342./4............./4............./4............./0.............'),
  });

  // 相片里、牵着手的时候，胳膊是另外画的，照 look 的底子上色；滚滚的胳膊是黑的
  const pal = S.pal;
  S.pal = (look) => Object.assign(pal(look), look.suit === 'gungun' && { y: '#46424f' });

  // ---------- 铺子里 ----------

  const A = (G.ClothArt = {}), { Px, PAL } = G, { dim, lit } = G.Color, memo = Px.memo();
  const WOOD = '#a86f42', WOODD = '#7a4a2c', WOODL = '#d29a62';
  /** 试衣裳的地方，见 ui/cloth.js：她站 her 那儿，他站 him 那儿；只她一个，站 one 那儿。脚都踩在 foot。 */
  A.STAGE = { w: 48, h: 42, her: 15, him: 33, one: 24, foot: 38 };
  A.stage = () => memo('stage', () => {
    const { w, h } = A.STAGE, b = Px.brush(w, h);
    b.r(0, 0, w, 30, '#f2dcc4');
    for (let x = 1; x < w; x += 4) b.r(x, 0, 1, 27, '#ead0b4');
    b.r(0, 27, w, 2, WOOD).r(0, 27, w, 1, WOODL).r(0, 29, w, 1, WOODD).r(0, 30, w, 12, '#c98f5c');
    for (const [x, y, q] of [[0, 30, 22], [22, 30, 26], [0, 34, 34], [34, 34, 14], [0, 38, 16], [16, 38, 32]]) b.r(x, y, q, 1, '#dba873').r(x + q - 1, y, 1, 4, '#a9713f').r(x, y + 3, q, 1, '#a9713f');
    // 顶上一根竹竿，挂着染好的料子；两边架上一卷一卷的布头
    b.r(0, 2, w, 1, WOODD).r(0, 1, w, 1, WOODL);
    [[6, 7, 12, '#e98aa8'], [13, 6, 9, '#ffd98a'], [19, 9, 14, '#8fc7e8'], [28, 7, 10, '#c8b0ec'], [35, 7, 12, '#a8d48c']].forEach(([x, q, n, c]) => { b.r(x, 1, q, n, c).r(x, 1, 1, n, lit(c, 0.35)).r(x + q - 1, 1, 1, n, dim(c, 0.18)).r(x, n, q, 1, dim(c, 0.25)); for (let i = 1; i < q - 1; i += 2) b.r(x + i, 3 + (i % 4), 1, n - 5, lit(c, 0.18)); });
    for (const [x, list] of [[0, ['#d8504a', '#5a86c8', '#f0b44a']], [43, ['#6fb0a0', '#c86a9a', '#7a6ac0']]]) { b.r(x, 14, 5, 13, WOODD); list.forEach((c, i) => b.r(x, 15 + i * 4, 5, 3, c).r(x, 15 + i * 4, 5, 1, lit(c, 0.35)).p(x + 2, 16 + i * 4, dim(c, 0.35))); }
    b.ell(24, 37.6, 22, 4.2, '#8a3a44').ell(24, 37.3, 21, 3.6, '#c8505a').ell(24, 37.3, 18.4, 2.7, '#ffe0b4').ell(24, 37.3, 17, 2.1, '#d86a72');
    return b.c;
  });

  // 木头人穿上这一身：没有脸，头上几道木纹，脚底下一块圆座
  A.doll = (look) => memo('doll:' + JSON.stringify(look), () => {
    const p = S.pal(look), b = Px.brush(16, 28), g = b.g, turn = {};
    for (const [from, to] of [[p.s, '#e2b27a'], [p.d, '#e2b27a'], [p.h, '#cf9a64'], [p.k, '#b9834f'], [p.l, '#dba873']]) turn[parseInt(from.slice(1), 16)] = G.Color.hex2rgb(to);
    b.r(2, 23, 12, 3, PAL.line).r(3, 22, 10, 5, PAL.line).r(3, 23, 10, 3, WOODD).r(3, 23, 10, 2, WOOD).r(4, 24, 8, 1, WOODL);
    g.drawImage(S.char(look).down[0], 0, 0);
    const img = g.getImageData(0, 0, 16, 24), d = img.data, face = G.Color.hex2rgb('#e2b27a');
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % 16, y = i / 64 | 0, to = turn[(d[i] << 16) | (d[i + 1] << 8) | d[i + 2]] || (x > 3 && x < 12 && y > 8 && y < 14 && d[i] < 70 && d[i + 1] < 50 ? face : 0);      // 眼睛也抹平
      if (d[i + 3] && to) [d[i], d[i + 1], d[i + 2]] = to;
    }
    g.putImageData(img, 0, 0);
    for (const [x, y, n] of [[5, 10, 4], [7, 12, 4], [4, 13, 2]]) b.r(x, y, n, 1, '#c48e58');
    return b.c;
  });
  G.Icons.defineMap('cloth_new', ['.rrrrrrrrrrrr.', 'rRRRRRRRRRRRRr', 'rRRwRRRRwwwRRr', 'rwwwwwRwwRRRRr', 'rRwRwRRwRRRRRr', 'rwwwwwRwwwwwRr', 'rRRwRRRwRwRRRr', 'rwwwwwRwRwRRRr', 'rRwwwRRwRwRRRr', 'rwRwRwwRRwRRRr', 'rRRwRRRRRwRRRr', 'rRRRRRRRRRRRRr', '.rrrrrrrrrrrr.'], { r: '#a8281e', R: '#e2442e', w: '#fff6dc' });
})(globalThis.G = globalThis.G || {});
