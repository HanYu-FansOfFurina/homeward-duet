(() => {
  const { pair } = window.Echoes;
  const WIDTH = 640;
  const GRAVITY = 820;
  const RUN = 182;
  const PULL_TIME = 0.27;
  const TETHER_READY = 0.24, TETHER_RELEASE = 1.15;
  const JUMP = 318;
  const GRACE = 0.1;
  const airHold = 0.12;

  // Room geometry uses pixels and bottom-center coordinates for the spirit.
  const terrain = {
    "plain-meadow": {
      spawn: [42, 292], exit: [593, 208],
      blocks: [[0, 292, 155, 68], [155, 256, 161, 104], [316, 170, 131, 190],
        [447, 284, 193, 76], [519, 208, 121, 76]],
      hazards: [], flags: [[127, 292, 1, -1], [291, 256, 1, -1], [434, 170, 1]],
      devices: [{ kind: "bell", label: "敲响小铃", x: 388, y: 170, tone: 0 }],
      note: [437, 88], rabbit: [556, 208],
      returnHint: "风兔在右边的门口等你。金色音符可以顺路收集。",
    },
    "plain-echo": {
      spawn: [42, 260], exit: [590, 209],
      blocks: [[0, 260, 164, 100], [332, 260, 118, 100], [518, 209, 122, 151]],
      hazards: [[164, 341, 168, 19], [450, 341, 68, 19]],
      flags: [[142, 260, 1], [437, 260, 1, -1]],
      devices: [{ kind: "echo", label: "轻敲一次，听它回应", x: 391, y: 260, tone: 1 }],
      note: [244, 143], rest: [[1, 357, 1]],
      returnHint: "门亮了。下一段，按住向右，双环重合时按 {jump}。",
    },
    plain: {
      spawn: [49, 308], exit: [70, 121],
      blocks: [
        [0, 308, 124, 52], [158, 294, 96, 35], [289, 314, 83, 31], [411, 293, 77, 28], [513, 307, 127, 53],
        [406, 151, 77, 25], [295, 167, 73, 23], [176, 147, 79, 22], [0, 121, 109, 26],
      ],
      hazards: [[124, 341, 389, 19]],
      flags: [[116, 308, 1], [457, 293, 1], [455, 151, -1], [228, 147, -1]],
      devices: [{ kind: "bell", label: "敲铃转动风向", x: 587, y: 307, tone: 0, facing: -1 }],
      wind: { area: [521, 115, 111, 199], before: [24, 0], after: [-9, 422], device: 0, flag: [613, 307],
        crest: 172, dashY: 146, takeoff: [556, 307], shear: { area: [487, 0, 59, 216], push: 227 }, landing: 5 },
      crumbles: [{ index: 6, delay: 0.72 }],
      note: [329, 53], rest: [[5, 445, -1, 1]],
      returnHint: "在金色标记处向上二段跳，越过金线后向左冲刺。",
    },
    "plain-ravine": {
      height: 530, spawn: [42, 455], exit: [53, 126],
      blocks: [[0, 455, 154, 75], [500, 430, 140, 100], [554, 345, 86, 27],
        [412, 278, 90, 24], [300, 242, 74, 23], [185, 211, 69, 24], [0, 126, 112, 30]],
      hazards: [[154, 504, 346, 26]],
      buds: [[322, 390]], note: [332, 143],
      crumbles: [{ index: 4, delay: 0.8 }, { index: 5, delay: 0.72 }],
      flags: [[125, 455, 1], [536, 430, 1, -1], [567, 345, -1, -1], [425, 278, -1], [194, 211, -1, -1]],
      rest: [[1, 526, 1], [3, 463, -1, 1]],
      devices: [{ kind: "bell", label: "唤醒山谷的风铃", x: 597, y: 345, tone: 2, facing: -1 }],
      returnHint: "沿风旗向左上。白边的石台会碎，落脚后马上跳。",
    },
    "plain-canopy": {
      height: 494,
      spawn: [581, 117, -1], exit: [610, 325],
      blocks: [
        [530, 117, 110, 31], [410, 137, 73, 25], [295, 154, 69, 25], [173, 162, 77, 26], [0, 188, 55, 28],
        [153, 225, 487, 29],
        [0, 316, 139, 178], [164, 324, 75, 27], [271, 354, 67, 32], [379, 329, 75, 29], [489, 354, 62, 29], [582, 325, 58, 169],
      ],
      hazards: [[153, 211, 487, 14], [139, 416, 443, 18], [497, 254, 42, 10, "down"]],
      pendulum: { anchor: [365, 254], length: 77, radius: 10, swing: 0.74, period: 2.45, trigger: 7 },
      note: [229, 46], rest: [[9, 415, 1, 1]],
      crumbles: [{ index: 2, delay: 0.67 }],
      flags: [[555, 117, -1], [329, 154, -1], [42, 188, 1, 1], [122, 316, 1], [302, 354, 1], [528, 354, 1]],
      devices: [{ kind: "bell", label: "敲响廊底风铃", x: 80, y: 316, tone: 3 }],
      returnHint: "铜边踏板会唤醒摆铃。等它荡开，跳起后向右冲刺。",
    },
    "plain-windworks": {
      width: 1180, height: 550,
      spawn: [49, 471], exit: [1137, 252],
      blocks: [[0, 471, 149, 79], [191, 318, 122, 28], [513, 338, 160, 33], [673, 338, 78, 25],
        [764, 357, 79, 28], [877, 312, 100, 25], [1019, 252, 161, 68]],
      hazards: [[148, 531, 1032, 19], [810, 345, 16, 12]],
      springs: [{ x: 108, y: 471, radius: 15, speed: 596 }],
      movers: [
        { kind: "ferry", from: [311, 318], to: [526, 338], size: [69, 14], duration: 1.45 },
        { kind: "wall", from: [710, -58], to: [710, -180], size: [32, 435], duration: 1.05, rest: 0.66 },
      ],
      devices: [{ kind: "lever", label: "扳动滑墙拉杆", x: 627, y: 338 }],
      rest: [[1, 252, 1], [5, 916, 1, 1]], note: [425, 240],
      flags: [[265, 318, 1], [548, 338, 1], [784, 357, 1], [943, 312, 1, -1]],
      returnHint: "从滑墙底部穿过去，再沿岩台上升。",
    },
    "plain-crosswind": {
      width: 976, height: 690,
      spawn: [48, 600], exit: [380, 86],
      blocks: [
        [0, 600, 126, 90], [162, 563, 76, 28], [269, 598, 83, 32], [388, 553, 76, 25],
        [502, 537, 81, 26], [620, 551, 79, 26], [734, 525, 242, 165],
        [681, 351, 84, 25], [556, 326, 79, 26], [426, 302, 91, 26], [237, 285, 84, 24],
        [126, 256, 72, 27], [0, 213, 88, 25], [99, 148, 64, 22], [196, 112, 72, 24], [322, 86, 100, 25],
      ],
      hazards: [[127, 676, 607, 14], [333, 586, 13, 12], [635, 540, 16, 11], [246, 274, 14, 11]],
      rest: [[3, 426, 1], [10, 292, -1, 2]], note: [378, 197],
      crumbles: [{ index: 4, delay: 0.65 }, { index: 14, delay: 0.65 }],
      springs: [{ x: 844, y: 525, radius: 15, speed: 596 }],
      devices: [
        { kind: "echo", label: "敲响井底的答铃", x: 807, y: 525, tone: 1, hint: "踩弹簧，向左落到井的中层。" },
        { kind: "relay", label: "放下中层临时桥", x: 470, y: 302, seconds: 2.12, bridge: [320, 285, 96, 11],
          door: [357, 184, 14, 222], hint: "过桥后继续往左上攀，点亮高处风标。" },
        { kind: "bell", label: "点亮井口风标", x: 44, y: 213, tone: 3 },
      ],
      flags: [[108, 600, 1], [411, 553, 1], [828, 525, -1, -1], [718, 351, -1], [192, 256, -1], [53, 213, 1, -1],
        [238, 112, 1]],
      returnHint: "从井口折回右侧，越过三座高台。",
    },
    lake: {
      spawn: [44, 285], exit: [590, 232],
      blocks: [[0, 285, 142, 75], [166, 264, 89, 28], [384, 251, 89, 32], [515, 232, 125, 128]],
      hazards: [[142, 329, 373, 31], [227, 251, 24, 13], [302, 137, 64, 13, "down"]],
    },
    "lake-lock": {
      spawn: [45, 282], exit: [595, 228],
      blocks: [[0, 282, 149, 78], [277, 254, 96, 31], [511, 228, 129, 132]],
      hazards: [[145, 335, 370, 25], [184, 169, 74, 11, "down"], [417, 157, 78, 11, "down"]],
      devices: [
        { kind: "relay", label: "外潮闸", x: 111, y: 282, seconds: 2.4, bridge: [161, 270, 105, 11], door: [225, 138, 12, 211] },
        { kind: "relay", label: "内潮闸", x: 322, y: 254, seconds: 2.3, bridge: [386, 240, 113, 11], door: [455, 118, 12, 230] },
      ],
    },
    "lake-sluice": {
      spawn: [44, 286], exit: [590, 224],
      blocks: [[0, 286, 120, 74], [149, 250, 102, 35], [421, 264, 82, 29], [534, 224, 106, 136]],
      hazards: [[116, 338, 426, 22], [264, 155, 80, 11, "down"], [478, 251, 18, 13]],
      devices: [{ kind: "relay", label: "水渠闸", x: 206, y: 250, seconds: 2.55, bridge: [271, 256, 128, 11], door: [365, 111, 12, 231] }],
    },
    desert: {
      spawn: [44, 289], exit: [590, 239], magnet: [300, 225],
      blocks: [[0, 289, 114, 71], [138, 270, 59, 55], [393, 246, 83, 40], [511, 239, 129, 121]],
      hazards: [[197, 334, 196, 26], [139, 259, 16, 11], [461, 234, 15, 12]],
    },
    "sand-needle": {
      spawn: [43, 292], exit: [588, 238], magnet: [337, 178],
      blocks: [[0, 292, 138, 68], [175, 258, 83, 27], [412, 208, 67, 29], [522, 238, 118, 122]],
      hazards: [[135, 337, 391, 23], [241, 246, 14, 12], [449, 196, 23, 12], [370, 136, 36, 11, "down"]],
    },
    "sand-bells": {
      spawn: [44, 292], exit: [585, 213], magnet: [361, 194],
      blocks: [[0, 292, 117, 68], [141, 268, 64, 26], [228, 244, 68, 33], [442, 222, 65, 27], [538, 213, 102, 147]],
      hazards: [[113, 339, 435, 21], [489, 211, 17, 11], [398, 155, 42, 10, "down"]],
    },
    fire: {
      climbFace: 1,
      spawn: [43, 293], exit: [587, 216],
      blocks: [[0, 293, 222, 67], [222, 193, 79, 167], [348, 207, 79, 38], [493, 216, 147, 144]],
      hazards: [[301, 333, 192, 27], [169, 281, 19, 12], [301, 255, 12, 34, "right"], [360, 127, 43, 12, "down"]],
    },
    "fire-kiln": {
      climbFace: 2,
      spawn: [43, 294], exit: [585, 223],
      blocks: [[0, 294, 137, 66], [161, 248, 65, 31], [242, 172, 67, 188], [428, 203, 74, 28], [541, 223, 99, 137]],
      hazards: [[128, 337, 414, 23], [311, 240, 11, 40, "right"], [469, 191, 18, 12]],
      devices: [
        { kind: "relay", label: "冷却阀", x: 280, y: 172, seconds: 2.45, bridge: [322, 190, 94, 12], door: [387, 30, 13, 318] },
      ],
    },
    "fire-spine": {
      climbFace: 2,
      spawn: [47, 295], exit: [585, 216],
      blocks: [[0, 295, 133, 65], [150, 258, 70, 32], [238, 158, 71, 202], [442, 199, 72, 31], [551, 216, 89, 144]],
      hazards: [[124, 337, 438, 23], [315, 238, 12, 46, "right"], [379, 108, 43, 11, "down"], [488, 188, 20, 11]],
      devices: [{ kind: "relay", label: "冷灰阀", x: 276, y: 158, seconds: 2.5, bridge: [326, 177, 99, 12], door: [403, 31, 12, 316] }],
    },
    memory: {
      width: 1080, height: 490, spawn: [45, 388], exit: [1030, 255], magnet: [591, 249],
      blocks: [[0, 388, 148, 102], [187, 359, 100, 36], [321, 385, 136, 40], [490, 363, 83, 35],
        [624, 322, 97, 36], [751, 298, 95, 36], [882, 272, 61, 31], [970, 255, 110, 63]],
      hazards: [[148, 460, 822, 30], [751, 286, 18, 12]],
      flags: [[112, 388, 1], [436, 385, 1], [687, 322, 1], [815, 298, 1]],
      devices: [
        { kind: "memory", label: "平原的两声", x: 90, y: 388, tone: 0, lines: [
          ["第一道记忆", "风兔竖起耳朵。铃只响了一下，草丛里却传来两声低低的哼唱。"],
          ["回音", "第一声长，第二声短。我还以为是风兔在学我。"],
        ] },
        { kind: "memory", label: "湖底的回声", x: 402, y: 385, tone: 1, lines: [
          ["第二道记忆", "小小的回音趴在船舷上，唱一句，等水底答一句。"],
          ["回音", "那时还没起风。我们早就一起唱过了。"],
        ] },
        { kind: "memory", label: "风沙中的影子", x: 685, y: 322, tone: 2, lines: [
          ["第三道记忆", "落石砸在沙地上。影子的手还护在回音背后。"],
          ["回音", "我记起这只手了。那晚在河边，它也这样推了我一把。"],
        ] },
        { kind: "memory", label: "火中的光", x: 813, y: 298, tone: 3, lines: [
          ["第四道记忆", "长老松开最后一道光。紫影伸出手，把一点微光塞进回音的掌心。", 2],
          ["回音", "难怪醒来那天，我的手一直攥得紧紧的。"],
        ] },
      ],
    },
    "forest-lantern": {
      spawn: [46, 288], exit: [587, 199],
      blocks: [[0, 288, 125, 72], [154, 269, 67, 30], [259, 219, 87, 37], [385, 245, 70, 42], [500, 199, 140, 161]],
      hazards: [[120, 338, 388, 22]],
      devices: [{ kind: "memory", label: "点亮旧灯", x: 298, y: 219, tone: 0, lines: [
        pair("柯", "柯", "桥头这盏亮了。可你们常坐的河边，还是黑的。"),
        pair("柯", "回音", "给我留着吧。那盏灯，我想等它一起点。", { left: "reach" }),
      ] }],
    },
    "forest-stars": {
      width: 1100, spawn: [46, 275], exit: [1044, 205],
      blocks: [[0,275,136,85], [349,210,156,53], [810,215,60,145], [914,205,186,155]],
      hazards: [[136,339,674,21], [870,339,44,21], [620,140,94,15,"down"], [810,201,60,14]],
      grove: { flowers: [[198,229], [570,218], [748,229]], rest: [1,410] },
    },
    "forest-phase": {
      width: 1373, spawn: [48,266], exit: [1308,191],
      blocks: [[0,266,139,94], [542,222,113,42], [1240,191,133,169]],
      hazards: [[139,337,1101,23]],
      required: [["violet","踩亮一块紫色菱形台"],["jade","踩亮一块绿色圆形台"]],
      grove: { phases: [[219,231,99,22], [402,198,94,22], [911,184,109,22], [1092,220,94,22]],
        flowers: [[725,231]], rest: [1,596] },
    },
    "forest-link": {
      width: 1416, spawn: [51,268], exit: [1358,228],
      blocks: [[0,268,240,92], [409,244,181,45], [692,244,266,45], [1246,228,170,132]],
      hazards: [[240,340,1006,20]],
      required: [["twin","让两枚脚印同时亮起"],["across","与空中的暗声换位"]],
      grove: {
        seals: [[309,-250,20,620], [997,-250,20,620]],
        swaps: [[168,268],[891,244]], pads: [[534,244],[760,244]],
      },
    },
    rift: {
      spawn: [42, 289], exit: [580, 238],
      blocks: [[0, 289, 156, 71], [184, 268, 105, 35], [310, 252, 100, 35], [458, 238, 182, 58]],
      hazards: [[157, 340, 300, 20]],
      devices: [{ kind: "memory", label: "触碰裂隙核心", x: 361, y: 252, tone: 3, lines: [
        ["当晚的记忆", "风卷过河面。回音被推出裂隙，指尖从那只手里一点点滑了出去。", 1],
        pair("暗声", "回音", "是你把我推出来的。那你呢？", { left: "reach" }),
        pair("暗声", "暗声", "我在桥的另一头。你每走一步，我都听得见。", { left: "reach", right: "reach", cue: "answer" }),
        pair("暗声", "暗声", "这次往左跑。前面那道金色的光，是你刚才走过的路。", { right: "reach" }),
      ] }],
    },
    home: {
      spawn: [47, 291], exit: [568, 268],
      blocks: [[0, 291, 233, 69], [233, 281, 173, 79], [406, 268, 234, 92]],
      hazards: [],
      devices: [{ kind: "seed", label: "种下种子", x: 525, y: 268, lines: [
        ["平原", "回音把种子埋在断枝旁，轻轻拍了三下土。"],
        pair("暗声", "暗声", "嗯，嗯。", { right: "reach", cue: "answer" }),
        pair("暗声", "回音", "再唱一遍吧。", { left: "reach", right: "reach" }),
      ] }],
    },
  };

  // At full run speed, 1.5 beats cover 117 px on 脉冲平台 and 121 px on 回风梯.
  const windRoutes = {
    "plain-beats": {
      width: 1150, height: 490,
      spawn: [40, 411], startX: 204, exit: [1121, 226],
      blocks: [[0, 411, 107, 79], [122, 391, 196, 28], [365, 365, 66, 27], [482, 377, 65, 26],
        [599, 342, 65, 28], [716, 308, 65, 27], [833, 276, 64, 27], [950, 248, 64, 28], [1066, 226, 84, 51]],
      hazards: [[75, 399, 32, 12], [0, 470, 1150, 20]],
      launch: [282, 399, 516, 633, 750, 867, 984],
      lead: 1.43,
      flags: [[65, 411, 1], [204, 391, 1], [739, 308, 1, -1]],
    },
    "plain-reprise": {
      width: 2240, height: 1040, waveChase: true,
      spawn: [41, 556], startX: 290, exit: [2212, 558],
      blocks: [[0, 556, 106, 84], [123, 535, 286, 26], [459, 517, 65, 25], [581, 485, 65, 25], [702, 454, 65, 24],
        [823, 422, 65, 27], [945, 382, 65, 26], [1066, 341, 65, 25], [1157, 300, 104, 30],
        [1007, 232, 85, 24], [891, 210, 66, 24], [770, 175, 67, 23], [646, 138, 98, 28],
        [375, 319, 180, 28], [246, 297, 87, 26], [99, 277, 119, 31],
        [185, 746, 210, 30], [418, 748, 101, 30], [628, 589, 95, 26], [985, 638, 104, 27], [1141, 651, 80, 25],
        [1262, 638, 77, 24], [1384, 621, 76, 27], [1496, 595, 165, 28], [1896, 594, 170, 29], [2101, 558, 139, 38]],
      hazards: [[78, 544, 28, 12], [0, 619, 1285, 21], [0, 1018, 2240, 22], [511, 737, 8, 11], [1220, 550, 35, 10, "down"]],
      launch: [371, 492, 614, 735, 856, 978, 1099, 1213, 1046, 925, 804, 683, 412, 291,
        94, 350, 470, 698, 1062, 1183, 1305, 1426, 1628, 2032],
      lead: 1.38,
      flags: [[67, 556, 1], [290, 535, 1], [865, 422, 1, -1], [1213, 300, -1, -1], [1053, 232, -1], [790, 175, -1],
        [662, 138, -1, 1], [416, 319, -1], [110, 277, -1, 1], [321, 746, 1], [470, 748, 1, -1],
        [1015, 638, 1], [1160, 651, 1], [2160, 558, 1]],
      wind: { area: [1128, 173, 175, 144], before: [0, 0], after: [-42, 415], turn: 8, turnPush: -70, crest: 260 },
      movers: [
        { kind: "wall", from: [619, -29], to: [619, -191], size: [25, 278], duration: 0.27,
          once: true, pass: -1, passBand: [110, 239] },
        { kind: "ferry", from: [690, 589], to: [985, 638], size: [54, 14], beats: 3, once: true },
      ],
      springs: [{ x: 470, y: 748, radius: 25, speed: 596 }],
      pendulum: { anchor: [1237, 537], length: 89, radius: 11, swing: 0.76, beats: 4,
        trigger: 20, triggerBeat: 39.5 },
      crumbles: [{ index: 22, fallBeat: 43, mark: "crumble" }],
      devices: [{ kind: "relay", beatLocked: true, mark: "bridge", label: "踩拍放下末段桥", x: 1628, y: 595,
        openBeats: 5, takeoff: 1830, bridge: [1676, 605, 180, 12], door: [1790, 480, 16, 245] }],
      gateSwitch: [683, 138, 12],
      checkpoint: { block: 15, spawn: [123, 277, -1], needs: ["wind", "switch", "wall"] },
      required: [["wind", "借风越过折返点"], ["switch", "踩拍打开高台开关"], ["wall", "穿过移开的挡墙"],
        ["spring", "踩下井底弹簧"], ["ferry", "乘平台渡过长沟"], ["pendulum", "踩踏板启动摆锤"],
        ["crumble", "踩过白边碎台"], ["bridge", "踩拍放桥并落到桥面"]],
    },
  };

  function windRoute(chapter) {
    const room = windRoutes[chapter.id];
    const pulse = 60 / chapter.bpm;
    let block = 0;
    const gates = chapter.entries.map(([beat, type, target]) => {
      const bridgeJump = target === "bridge-deck";
      if (!bridgeJump) block += 1;
      const [x, y, width] = room.blocks[block + 1];
      const bridge = bridgeJump ? room.devices.find(device => device.beatLocked) : null;
      const ferry = target === "ferry" ? room.movers.find(mover => mover.kind === "ferry") : null;
      const takeoff = bridge?.takeoff ?? room.launch[block - 1];
      const support = bridge?.bridge ?? (ferry ? [...ferry.from, ...ferry.size] : room.blocks[block]);
      return { beat, type, target, block, support, x: takeoff, y: support[1],
        direction: Math.sign(x + width / 2 - takeoff),
        goalX: x + width / 2, goalY: y, status: type === "travel" ? "route" : "pending",
        time: beat * pulse, pressed: {} };
    });
    for (const [index, event] of gates.entries()) {
      if (event.type !== "jump") continue;
      // Land before the next cue with a repeatable arc, independent of key hold.
      const rise = event.y - event.goalY;
      const next = gates[index + 1];
      const flight = next?.target === "spring" ? next.time - event.time : 0.59;
      event.speed = event.block === room.wind?.turn ? 271 : GRAVITY * flight / 2 + rise / flight;
    }
    const stops = [
      { beat: 0, x: 8, y: room.spawn[1] - 12 },
      { beat: 0.88, x: 83, y: room.spawn[1] - 12 },
      ...gates.filter(event => event.target !== "bridge-deck").map(event => {
        const [x, y, width] = room.blocks[event.block];
        return { beat: event.beat + room.lead, x: x + width * 0.54, y: y - 12 };
      }),
    ];
    const pendulum = room.pendulum && { ...room.pendulum, period: room.pendulum.beats * pulse };
    const devices = room.devices?.map(device => ({ ...device, seconds: device.openBeats * pulse }));
    return { ...room, gates, stops, pendulum, devices, entranceSpikes: room.hazards[0] };
  }

  function activeHazards(room, swept = -1) {
    if (swept < 0) return room.hazards;
    return room.hazards.filter((hazard, index) => hazard !== room.entranceSpikes
      && !(room.checkpoint && room.checkpoint.resumeBeat === undefined && index === 1 && swept >= room.checkpoint.block - 1));
  }

  const runningHeights = {
    "lake-beats": [393, 374, 392, 352, 325, 343, 316, 332, 307],
    "lake-reprise": [393, 373, 349, 367, 339, 316, 334, 304, 282, 300, 274, 293, 268],
    "sand-beats": [393, 371, 347, 355, 326, 350, 358, 332, 310],
    "sand-reprise": [393, 370, 344, 352, 324, 347, 322, 330, 303, 326, 334, 308],
    "fire-beats": [393, 372, 289, 315, 294, 316, 287, 268],
    "fire-reprise": [393, 372, 289, 312, 338, 318, 350, 267, 308, 294, 280, 267],
    "forest-b": [393, 370, 348, 364, 330, 307, 325, 300, 271, 287, 258, 228, 244],
    "forest-rehearsal": [393, 370, 349, 365, 337, 320],
    "forest-d": [393, 377, 355, 367, 343, 321, 337, 311, 292, 308, 299, 281, 295, 275, 257],
  };
  const runningCheckpoints = { "lake-reprise": 13, "sand-reprise": 10.5, "fire-reprise": 13, "forest-d": 20 };
  // A climb takes roughly 53 px out of the normal horizontal stride.
  const climbRunLoss = 53;

  function runningRoute(chapter) {
    const pulse = 60 / chapter.bpm;
    const start = 208;
    const climbs = chapter.entries.filter(([, , role]) => role === "climb").length;
    const width = Math.round(start + RUN * pulse * chapter.length - climbs * climbRunLoss) + 48;
    const direction = chapter.mirror ? -1 : 1;
    const xAt = beat => start + RUN * pulse * beat;
    const mirrorX = x => direction > 0 ? x : width - x;
    const rectAt = (x, y, w, h) => [direction > 0 ? x : width - x - w, y, w, h];
    const heights = runningHeights[chapter.mirror ? "forest-b" : chapter.id];
    const blocks = [rectAt(0, 414, 106, 76)];
    const stops = [{ beat: 0, x: mirrorX(8), y: 402 }, { beat: 0.88, x: mirrorX(84), y: 402 }];
    const gates = [];
    const movers = [];
    const devices = [];
    const required = [];
    const flags = [[mirrorX(start), heights[0], direction]];
    let left = 124;
    let ledgeDepth = 29;
    let block = 1;
    let runLoss = 0;
    let checkpoint;
    for (const [index, [beat, type, role]] of chapter.entries.entries()) {
      const x = xAt(beat) - runLoss;
      const y = heights[block - 1];
      const departure = type !== "interact" || role === "tide" || role === "magnet";
      const event = { x: mirrorX(x), y, block, beat, type, role, direction, time: beat * pulse, status: "pending", pressed: {} };
      if (type === "chord") event.thorns = rectAt(x + 61, y - 112, 19, 152);
      gates.push(event);
      if (!departure) {
        if (chapter.run === "forest") {
          // One sweep index for the approach, deck and far bank.
          const far = xAt(chapter.entries[index + 1][0]) - 30;
          event.crossing = { deck: rectAt(x + 26, y, far - x - 26, 10) };
        } else if (role === "vent") {
          devices.push({ kind: "vent", beatLocked: true, beat, x, y, label: "冷却蒸汽阀", openBeats: 1.4,
            hazard: [x + 52, y - 91, 18, 91] });
        } else {
          const from = rectAt(x + 48, y - 104, 19, 104);
          movers.push({ kind: "wall", from, to: [from[0], y - 233], size: [19, 104], duration: 0.18, once: true, coreBeat: beat, coreBlock: block });
        }
        continue;
      }
      if (runningCheckpoints[chapter.id] === beat) {
        const resumeBeat = beat - (chapter.duet ? 0.75 : 0.5);
        const startX = xAt(resumeBeat) - runLoss;
        checkpoint = { block, resumeBeat, startX, spawn: [Math.max(left + 5, startX - 37), y, direction] };
      }
      const nextBeat = chapter.entries[index + 1]?.[0] ?? chapter.length;
      const flight = Math.min(0.59, (nextBeat - beat) * pulse - 0.07);
      const rise = y - heights[block];
      event.speed = role === "climb" ? JUMP : GRAVITY * flight / 2 + rise / flight;
      const edge = x + (role === "tide" ? 34 : 26);
      const crossing = gates[index - 1]?.crossing;
      if (crossing) {
        const near = x - 30 - crossing.deck[2];
        blocks.push(rectAt(left, y, near - left, ledgeDepth));
        crossing.bank = rectAt(x - 30, y, edge - x + 30, ledgeDepth);
        event.support = crossing.bank;
      } else blocks.push(rectAt(left, y, edge - left, ledgeDepth));
      stops.push({ beat: beat + 1.35, x: mirrorX(x - 8), y: y - 12 });
      if (role === "tide") {
        left = xAt(nextBeat) - runLoss - 47;
        const mark = "tide-" + beat;
        devices.push({ kind: "relay", beatLocked: true, beat, mark, x, y, label: "放下潮桥", openBeats: 1.75,
          bridge: [x + 46, y + 8, left - x - 55, 12], door: [x + 70, y - 105, 15, 126] });
        required.push([mark, "踩过第 " + beat + " 拍的潮桥"]);
      } else if (role === "magnet") {
        event.anchor = [x + RUN * PULL_TIME, y - 54];
        left = x + 84;
      } else if (role === "climb") {
        left = x + 72;
        runLoss += climbRunLoss;
      } else left = x + 51;
      ledgeDepth = role === "climb" ? 118 : 29;
      block += 1;
    }
    const exitY = heights.at(-1);
    blocks.push(rectAt(left, exitY, width - left, 58));
    gates.forEach(event => { event.support ??= blocks[event.block]; });
    const hazards = [rectAt(78, 402, 28, 12), [0, 476, width, 14]];
    return { width, height: 490, direction, startX: mirrorX(start), spawn: [mirrorX(41), 414, direction],
      exit: [mirrorX(width - 28), exitY], blocks, hazards, entranceSpikes: hazards[0], stops, gates, movers, flags, checkpoint,
      devices: devices.map(device => ({ ...device, seconds: device.openBeats * pulse })), required };
  }

  // The practice guide and storm follow the player's takeoff velocities.
  function forestPoint(room, time) {
    const x = room.startX + room.direction * RUN * time;
    const leap = room.gates.findLast(mark => mark.speed && mark.time <= time);
    if (!leap) return { x, y: room.blocks[1][1], grounded: true };
    const t = time - leap.time;
    const y = leap.y - leap.speed * t + GRAVITY * t * t / 2;
    const floor = room.blocks[leap.block + 1][1];
    const grounded = GRAVITY * t >= leap.speed && y >= floor;
    return { x, y: grounded ? floor : y, grounded };
  }

  function roomFor(chapter) {
    if (chapter.type === "walk") return terrain[chapter.id];
    return chapter.run ? runningRoute(chapter) : windRoute(chapter);
  }

  function abilitiesFor(chapter) {
    return { float: chapter.region >= 1, magnet: chapter.region >= 2, climb: chapter.region >= 3 };
  }

  function createPlayer([x, y, facing = 1]) {
    return {
      x, y, facing, vx: 0, vy: 0, grounded: true, coyote: GRACE, buffer: 0,
      airUsed: false, airBurst: 0, downHold: 0, floatBeat: 0, floatUsed: false, floating: false, hover: 0,
      dashes: 1, dash: 0, wall: 0, kick: 0, tether: null,
      dashBuffer: 0, dashFacing: 1, sparks: [], dashStop: 0, echoes: [],
      pose: { state: "idle", stride: 0, pace: 0, tilt: 0, stretch: 0, trail: 0, air: 0, takeoff: 0, landing: 0, impact: 0 },
    };
  }

  function burst(p, kind, x = p.x, y = p.y) {
    p.sparks.push({ kind, x, y, facing: p.facing, age: 0 });
  }

  function leap(p, speed) {
    if (p.grounded || p.coyote > 0) burst(p, "launch");
    p.vy = -speed;
    p.grounded = false;
    p.coyote = 0;
    p.buffer = 0;
    p.floating = false;
    p.downHold = 0;
    p.hover = 0;
    p.springLift = false;
    p.pose.takeoff = 0.145;
    p.pose.landing = 0;
  }

  function jump(p, abilities, hover = 0) {
    if (p.dash > 0) {
      p.buffer = GRACE;
      return false;
    }
    if (p.tether?.age >= TETHER_READY) {
      p.tether = null;
      leap(p, JUMP);
      p.floatBeat = hover;
      return true;
    }
    if (p.tether) {
      if (!p.tether.pace && p.tether.age >= TETHER_READY - GRACE) p.buffer = GRACE;
      return false;
    }
    if (p.grounded || p.coyote > 0 || (abilities.climb && p.wall)) {
      if (p.wall && !p.grounded && p.coyote <= 0) {
        p.vx = -p.wall * 205;
        p.facing = -p.wall;
        p.kick = 0.14;
      }
      leap(p, JUMP);
      p.floatBeat = hover;
      return true;
    }
    if (!p.airUsed) {
      p.airUsed = true;
      p.airBurst = 0.27;
      burst(p, "double");
      leap(p, 280);
      p.floatBeat = hover;
      return true;
    }
    p.buffer = GRACE;
    return false;
  }

  function releaseJump(p) {
    if (p.vy < -105 && p.dash <= 0 && !p.springLift) p.vy *= 0.55;
    p.floating = false;
    p.hover = 0;
    p.downHold = 0;
  }

  function bounce(p, speed) {
    leap(p, speed);
    p.springLift = true;
  }

  function dash(p, direction, onBeat) {
    if (p.dash || p.tether) return false;
    if (p.dashes <= 0) {
      p.dashBuffer = 0.085;
      p.dashFacing = direction || p.facing;
      return false;
    }
    p.dashBuffer = 0;
    p.dashes -= 1;
    p.dashSerial = (p.dashSerial ?? 0) + 1;
    p.dash = 0.16;
    p.dashStop = 1 / 30;
    p.echoes.length = 0;
    p.pose.state = "dash";
    p.facing = direction || p.facing;
    p.vx = p.facing * (onBeat ? 470 : 420);
    burst(p, "dash", p.x, p.y - 11);
    p.vy = 0;
    p.floating = false;
    p.hover = 0;
    p.downHold = 0;
    return true;
  }

  function canMagnet(p, anchor) {
    return !!anchor && !p.tether && Math.hypot(p.x - anchor[0], p.y - 13 - anchor[1]) <= 132;
  }

  function magnet(p, anchor, paced = false) {
    if (!canMagnet(p, anchor)) return false;
    burst(p, "activate", ...anchor);
    p.buffer = p.dashBuffer = 0;
    const pace = paced ? RUN * Math.sign(anchor[0] - p.x) : 0;
    p.tether = { age: 0, x: anchor[0], y: anchor[1] + 25, fromX: p.x, fromY: p.y, pace };
    p.vx = 0;
    p.vy = 0;
    p.dash = 0;
    p.grounded = false;
    p.airUsed = false;
    p.floatUsed = false;
    p.floatBeat = 0;
    p.hover = 0;
    p.downHold = 0;
    p.dashes = 1;
    return true;
  }

  function animate(p, dt, direction = 0, impact = 0, climbing = false) {
    const a = p.pose;
    a.spent = !p.dashes && !p.dash;
    a.usedJump = p.airUsed;
    a.takeoff = Math.max(0, a.takeoff - dt);
    a.landing = impact > 94 ? 0.19 : Math.max(0, a.landing - dt);
    if (impact > 94) a.impact = Math.min(1, impact / 365);
    const speed = Math.min(1, Math.abs(p.vx) / RUN);
    const braking = Math.abs(p.vx) > 42 && Math.sign(p.vx) !== direction;
    a.reach = Math.max(0, (a.reach || 0) - dt);
    const pace = p.grounded && !p.dash ? speed : 0;
    const tilt = p.dash ? p.facing * 0.31 : p.vx / RUN * (p.grounded ? 0.14 : 0.085);
    const recoil = a.landing / 0.19 * a.impact;
    const air = Math.min(1, Math.abs(p.vy) / 320);
    const stretch = p.dash ? -0.14 : recoil > 0 ? -0.23 * recoil : !p.grounded ? air * 0.13 : 0;
    const blend = 1 - Math.exp(-dt * 19);
    a.pace += (pace - a.pace) * blend;
    a.air += (Number(!p.grounded) - a.air) * blend;
    a.tilt += ((braking && p.grounded ? -tilt * 0.5 : tilt) - a.tilt) * blend;
    a.stretch += (stretch - a.stretch) * (1 - Math.exp(-dt * (recoil > 0 ? 29 : 17)));
    a.trail += (Math.max(-1, Math.min(1, p.vy / 320)) - a.trail) * (1 - Math.exp(-dt * 9));
    a.stride = (a.stride + dt * (1.4 + speed * 2.9) * a.pace) % 1;
    if (p.dash) a.state = "dash";
    else if (p.tether) a.state = "tether";
    else if (climbing) a.state = "climb";
    else if (p.kick && !p.grounded) a.state = "kick";
    else if (!p.grounded) a.state = p.floating ? "glide" : p.vy > 37 ? "fall"
      : p.vy < -26 ? (p.airBurst > 0.12 ? "double" : "rise") : "apex";
    else if (a.landing > 0.065) a.state = "land";
    else if (braking) a.state = "brake";
    else a.state = pace > 0.12 ? "run" : "idle";
    if (climbing) a.stride = (a.stride + dt * 3.8) % 1;
    if (a.state === "brake" && !a.skidding) burst(p, "skid");
    a.skidding = a.state === "brake";
    for (const echo of p.echoes) echo.age += dt;
    while (p.echoes[0]?.age >= 0.145) p.echoes.shift();
    if (p.dash && (!p.echoes.length || p.echoes.at(-1).age >= 0.033)) {
      p.echoes.push({ x: p.x, y: p.y, facing: p.facing, age: 0 });
    }
  }

  function move(p, dt, controls, abilities, blocks) {
    const { direction, jumpHeld, wind, width = WIDTH, free = false } = controls;
    for (const spark of p.sparks) spark.age += dt;
    while (p.sparks[0]?.age > 0.38) p.sparks.shift();
    p.airBurst = Math.max(0, p.airBurst - dt);
    if (p.tether) {
      const tether = p.tether;
      tether.age += dt;
      const t = Math.min(1, tether.age / PULL_TIME);
      p.x = tether.fromX + (tether.x - tether.fromX) * (tether.pace ? t : 1 - (1 - t) ** 2);
      p.y = tether.fromY + (tether.y - tether.fromY) * (1 - (1 - t) ** 2);
      if (free && p.buffer > 0 && tether.age >= TETHER_READY) {
        jump(p, abilities);
        if (!jumpHeld) releaseJump(p);
      } else if (tether.pace && t === 1) {
        p.tether = null;
        p.vx = tether.pace;
      } else if (tether.age >= TETHER_RELEASE) {
        p.tether = null;
        p.coyote = GRACE;
      }
      animate(p, dt);
      return;
    }

    p.coyote = p.grounded ? GRACE : Math.max(0, p.coyote - dt);
    p.buffer = Math.max(0, p.buffer - dt);
    p.kick = Math.max(0, p.kick - dt);
    p.dashBuffer = Math.max(0, p.dashBuffer - dt);
    if (p.buffer > 0 && !p.dash && (p.grounded || !p.airUsed || p.coyote > 0)) {
      jump(p, abilities);
      if (!jumpHeld) releaseJump(p);
    }
    if (p.dashBuffer > 0 && p.dashes > 0) dash(p, direction || p.dashFacing, false);
    if (abilities.float && !p.floatUsed && !p.grounded && !p.dash && p.vy >= 0 && jumpHeld) {
      p.downHold += dt;
      if (p.downHold >= airHold) {
        p.floatUsed = true;
        p.floating = true;
        p.hover = p.floatBeat;
      }
    }
    if (!jumpHeld) {
      p.floating = false;
      p.hover = 0;
    }

    const dashing = p.dash > 0;
    const inWind = !p.grounded && inAirArea(p, wind?.area);
    const inShear = !p.grounded && inAirArea(p, wind?.shear?.area);
    if (dashing) {
      p.dash = Math.max(0, p.dash - dt);
    } else if (!p.kick) {
      const push = inShear ? wind.shear.push : inWind ? wind.force[0] : 0;
      const delta = direction * RUN + push - p.vx;
      p.vx += Math.sign(delta) * Math.min(Math.abs(delta), dt * (direction ? 1510 : 2000));
      if (direction) p.facing = direction;
    }

    const previousX = p.x;
    const previousY = p.y;
    const half = 5.5;
    const height = 20;
    // Nudge only into empty space, never through a second solid or a hazard.
    const clearAt = (x, y) => x >= 9 && x <= width - 9 && y >= height
      && !blocks.some(([bx, by, w, h]) => x + half > bx && x - half < bx + w && y > by && y - height < by + h)
      && !harmed({ x, y }, controls.hazards ?? [], Infinity);
    p.x = Math.max(9, Math.min(width - 9, p.x + p.vx * dt));
    p.wall = 0;
    for (const [x, y, w, h] of blocks) {
      if (previousY <= y + 0.02 || previousY - height >= y + h) continue;
      if (p.vx > 0 && previousX + half <= x + 0.1 && p.x + half >= x) {
        p.x = x - half;
        p.wall = 1;
      } else if (p.vx < 0 && previousX - half >= x + w - 0.1 && p.x - half <= x + w) {
        p.x = x + w + half;
        p.wall = -1;
      }
      if (p.wall) {
        if (free && dashing && p.y > y && p.y - y <= 4 && clearAt(previousX + p.vx * dt, y)) {
          p.x = previousX + p.vx * dt;
          p.y = y;
          p.wall = 0;
          break;
        }
        p.vx = 0;
        p.dash = 0;
        break;
      }
    }

    const climbing = abilities.climb && p.wall && direction === p.wall && !p.grounded && !p.kick;
    if (climbing) {
      p.vy = p.vy < -96 ? p.vy + GRAVITY * dt : -96;
    } else if (p.hover > 0) {
      p.vy = 0;
      p.hover = Math.max(0, p.hover - dt);
    } else if (!dashing) {
      const apex = free && jumpHeld && !p.springLift && !inWind && Math.abs(p.vy) < 42;
      const gravity = GRAVITY * (p.floating ? 0.23 : apex ? 0.65 : 1);
      p.vy = Math.min(p.floating ? 57 : 580, p.vy + dt * (gravity - (inWind ? wind.force[1] : 0)));
    }
    p.y += p.vy * dt;
    const airSpeed = p.grounded ? 0 : p.vy;
    p.grounded = false;
    let support;
    for (const block of blocks) {
      const [x, y, w, h] = block;
      if (p.x + half <= x || p.x - half >= x + w) continue;
      if (p.vy >= 0 && previousY <= y + 0.05 && p.y >= y) {
        p.y = y;
        p.vy = 0;
        p.grounded = true;
        support = block;
        p.coyote = GRACE;
        p.airUsed = false;
        p.downHold = 0;
        p.floatBeat = 0;
        p.floatUsed = false;
        p.floating = false;
        if (!dashing) p.dashes = 1;
      } else if (p.vy < 0 && previousY - height >= y + h && p.y - height < y + h) {
        const edge = p.x < x + w / 2 ? x - half : x + w + half;
        if (free && Math.abs(edge - p.x) <= 4 && clearAt(edge, p.y)) {
          p.x = edge;
          continue;
        }
        p.y = y + h + height;
        p.vy = 0;
      }
    }
    if (p.grounded && airSpeed > 110) burst(p, "land");
    animate(p, dt, direction, p.grounded ? airSpeed : 0, climbing && !p.grounded);
    return support;
  }

  function inAirArea(player, area) {
    if (!area) return false;
    const [x, y, width, height] = area;
    return player.x >= x && player.x <= x + width && player.y - 10 >= y && player.y - 10 <= y + height;
  }

  function pendulumAt(pendulum, time) {
    const [anchorX, anchorY] = pendulum.anchor;
    const angle = Math.cos(time * Math.PI * 2 / pendulum.period) * pendulum.swing;
    return { ...pendulum, x: anchorX + Math.sin(angle) * pendulum.length, y: anchorY + Math.cos(angle) * pendulum.length };
  }

  function hitsPendulum(p, bell) {
    const dx = Math.max(0, Math.abs(p.x - bell.x) - 4.5);
    const dy = Math.max(0, Math.abs(p.y - 10 - bell.y) - 9);
    return dx * dx + dy * dy < bell.radius * bell.radius;
  }

  function harmed(p, hazards, roomHeight = 360) {
    return p.y > roomHeight + 40 || hazards.some(([x, y, w, h, face]) => {
      const top = face === "down" ? y : y + 2;
      const bottom = y + h - (face === "down" ? 2 : 0);
      return p.x + 4 > x + 1 && p.x - 4 < x + w - 1 && p.y > top && p.y - 19 < bottom;
    });
  }

  window.Echoes.Platform = { roomFor, forestPoint, abilitiesFor, createPlayer, move, jump, leap, releaseJump, dash, magnet, canMagnet, TETHER_READY, TETHER_RELEASE, burst, harmed, animate, pendulumAt, hitsPendulum, activeHazards, bounce, inAirArea };
})();
