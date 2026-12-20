(() => {
  const palettes = {
    plain:  { sky: "#153c47", air: "#86b9a5", light: "#fae0a1", far: "#467473", mid: "#315b60", near: "#204748", ground: "#193835", rim: "#8bc8a0", spark: "#def4af" },
    lake:   { sky: "#182f58", air: "#597ca9", light: "#b4d9f6", far: "#496788", mid: "#334f78", near: "#203950", ground: "#1c2d45", rim: "#7fbacb", spark: "#bcf1ff" },
    desert: { sky: "#64485c", air: "#d59a82", light: "#ffe1aa", far: "#b47874", mid: "#9a6567", near: "#714f63", ground: "#503b50", rim: "#dfaa7d", spark: "#ffe2aa" },
    fire:   { sky: "#452637", air: "#a95052", light: "#ffb277", far: "#784054", mid: "#65323d", near: "#482936", ground: "#33232d", rim: "#ee896f", spark: "#ffd689" },
    forest: { sky: "#102531", air: "#446b66", light: "#a2e6c3", far: "#315254", mid: "#234448", near: "#193635", ground: "#142b2a", rim: "#7bbfa0", spark: "#bbf8ce" },
    shadow: { sky: "#251c40", air: "#755584", light: "#e2b4ec", far: "#59446f", mid: "#453657", near: "#332841", ground: "#271e38", rim: "#b383ca", spark: "#f0baf6" },
    dawn:   { sky: "#254d54", air: "#91c6ac", light: "#ffe7b0", far: "#6f9988", mid: "#4b7d74", near: "#2d5a52", ground: "#24463e", rim: "#b5d8a1", spark: "#fff0c7" },
  };

  const regions = ["平原", "湖泊", "沙漠", "火山", "森林"];
  const high = [72, 76, 79, 76, 74];
  const low = [62, 58, 55, 58, 60];
  const route = [
    [1.5, "jump"], [3, "jump"], [4.5, "jump"], [6, "interact"],
    [7.5, "jump"], [9, "jump"], [10.5, "jump"], [12, "interact"],
    [13.5, "jump"], [15, "jump"], [16.5, "jump"], [18, "interact"],
    [19.5, "jump"], [21, "jump"], [22.5, "jump"],
  ];
  const score = (id, region, theme, title, bpm, length, entries, extra = {}) => ({
    type: "rhythm", id, region, theme, title, bpm, length, entries, ...extra,
  });
  const walk = (id, region, theme, title, hint) => ({
    type: "walk", id, region, theme, title, hint,
  });
  const story = (id, region, theme, lines, image) => ({
    type: "story", id, region, theme, lines, image,
  });
  // 回音始终站在左侧。第三项也可以是序章漫画的格号。
  const pair = (partner, speaker, text, direction = {}) => [speaker, text, { partner, ...direction }];
  const wisp = (speaker, text, direction) => pair("残响", speaker, text, direction);
  const shadow = (speaker, text, direction) => pair("暗声", speaker, text, direction);

  const levels = [
    { name: "平原", title: "风从哪里来", theme: "plain", intro: "草丛里传来两声短哨。一只风兔在等你。", stages: [
    story("prologue", 0, "forest", [
      ["从前", "每到傍晚，回音就沿着河岸唱歌。唱到第二句，总有个低低的声音接上来。", 0],
      ["那一夜", "歌唱到一半，紫色的风卷过森林。河边的灯，一盏接一盏地灭了。", 1],
      ["长老", "回音，快走！我来封住裂隙。", 2],
      ["长老", "别忘了那首歌。等你能听清两个声音，就回来。", 2],
      ["回音", "……这是哪儿？我刚才，好像在唱歌。", 3],
      ["陌生的声音", "回音，醒醒。你得回森林去。看见那只风兔了吗？跟着它。", 3],
    ]),
    walk("plain-meadow", 0, "plain", "风兔的脚印", "按住向右跑，按 {jump} 跳上草坡。"),
    story("rabbit", 0, "plain", [
      ["絮语", "你把我的风兔引来了。它最喜欢听这只铃。"],
      ["回音", "我只敲了一下。后面那声，低一点的……是它在叫吗？"],
      ["絮语", "平时它会跟着唱两声。可刚才，它一直竖着耳朵听呢。你从哪儿来？"],
      ["回音", "我记不清了。有人叫我回森林。"],
      ["絮语", "那就先过湖。路上的风铃，你敲一下，等它回你一声，再跟着敲。"],
    ], "rabbit"),
    walk("plain-echo", 0, "plain", "隔岸答铃", "跑到崖边，长按 {jump} 起跳，在空中向右按 {dash} 冲刺。"),
    score("plain-beats", 0, "plain", "脉冲平台", 140, 11.5, [
      [1, "jump"], [2.5, "jump"], [4, "jump"], [5.5, "jump"], [7, "jump"], [8.5, "jump"], [10, "jump"],
    ], { pursuit: true, visualLead: 1.5 }),
    story("plain-warning", 0, "plain", [
      wisp("回音", "刚才我每跳一步，你就跟着唱一声。你叫什么？"),
      wisp("残响", "我叫残响。我醒来的时候，耳边有两句话，一直在响。"),
      wisp("残响", "回到森林。消灭暗声。"),
      wisp("回音", "……暗声做了什么？"),
      wisp("残响", "我只记得那场风。风一停，我就听不见它了。", { cue: "answer" }),
      wisp("回音", "那咱们回去问问。路上，你还给我打拍子吗？", { left: "reach", right: "reach" }),
    ]),
    walk("plain", 0, "plain", "逆风高台", "沿谷底向右，敲响崖边的风铃。"),
    walk("plain-ravine", 0, "plain", "风芽断谷", "向右跳，冲向薄荷色风芽。碰到它会弹起，并补满二段跳和冲刺。"),
    walk("plain-canopy", 0, "plain", "低檐风廊", "沿檐顶向左，从风标旁的缺口落到下层。"),
    walk("plain-windworks", 0, "plain", "风车栈道", "踩弹簧跃上高台，站稳在缆车上，让它送你过谷。"),
    walk("plain-crosswind", 0, "plain", "回响折井", "向右找到井底的风铃。敲响它，再往高处走。"),
    story("plain-bank", 0, "plain", [
      wisp("回音", "你听，水那边也有人在唱。", { left: "reach" }),
      wisp("残响", "……我认得这一句。你小时候总要我再唱一遍。", { right: "reach", cue: "answer" }),
      wisp("回音", "你还记得我小时候的事？"),
      wisp("残响", "刚刚才想起来。走吧，再给你唱一遍。", { right: "reach" }),
    ]),
    score("plain-reprise", 0, "plain", "回风梯", 135, 52, [
      [1, "jump"], [2.5, "jump"], [4, "jump"], [5.5, "jump"], [7, "jump"], [8.5, "jump"],
      [10, "jump"], [11.5, "jump"], [13.5, "jump"], [15, "jump"], [16.5, "jump"],
      [18, "interact"], [21.5, "jump"], [23, "jump"],
      [25.5, "travel", "well"], [29.5, "jump"], [31, "travel", "spring"], [34, "travel", "ferry"], [38, "jump"],
      [39.5, "jump"], [41, "jump"], [42.5, "jump"], [45, "interact", "bridge"],
      [47.5, "jump", "bridge-deck"], [50, "jump"],
    ], { pursuit: true }),
    ] },
    { name: "湖泊", title: "水记得那首歌", theme: "lake", intro: "听水下的低音。在潮窗关闭前打开桥面。", stages: [
    walk("lake", 1, "lake", "湖下回声", "跳过宽水面时按住 {jump}，借湖风缓降。留意头上的尖刺。"),
    story("fisher", 1, "lake", [
      pair("泊", "泊", "手搭在船舷上。等你唱完，听听水底。"),
      pair("泊", "回音", "咦？我都停了，底下还有两声。", { left: "reach", cue: "answer" }),
      pair("泊", "泊", "你小时候就爱坐这儿唱歌。那会儿，它也这么答你。"),
    ]),
    walk("lake-lock", 1, "lake", "两道潮闸", "紫闸旁按 {interact}。虚线变实后，踩水桥去下一道闸。"),
    walk("lake-sluice", 1, "lake", "倒悬水渠", "在高台开闸，从尖刺下方穿过，过桥后再起跳。"),
    score("lake-beats", 1, "lake", "水下共鸣", 126, 14.5, [
      [1.5, "jump"], [3, "interact", "tide"], [5, "jump"], [6.5, "jump"],
      [8, "interact", "tide"], [10, "jump"], [11.5, "jump"], [13, "jump"],
    ], { pursuit: true, run: "lake", visualLead: 1.5 }),
    score("lake-reprise", 1, "lake", "回潮连拍", 130, 21, [
      [1.5, "jump"], [3, "jump"], [4.5, "interact", "tide"], [6.5, "jump"], [8, "jump"],
      [9.5, "interact", "tide"], [11.5, "jump"], [13, "jump"], [14.5, "interact", "tide"],
      [16.5, "jump"], [18, "jump"], [19.5, "jump"],
    ], { pursuit: true, run: "lake", visualLead: 1.5 }),
    ] },
    { name: "沙漠", title: "背光的影子", theme: "desert", intro: "沙晶会接住你。听清低音，再从阴影里冲出去。", stages: [
    walk("desert", 2, "desert", "沙上的影子", "跳向沙晶，按 {interact} 吸附，再跳向对岸。"),
    story("fox", 2, "desert", [
      pair("铃", "铃", "刚才石头掉下来，砾尾吓得直叫。你看见是谁推了你一把吗？"),
      pair("铃", "回音", "我看见一只手。可身后只有我的影子。", { left: "reach" }),
      pair("铃", "铃", "你站稳了，它才把手收回去。砾尾追着它跑了好远。"),
    ]),
    walk("sand-needle", 2, "desert", "风针裂谷", "从短台起跳，金线连上沙晶时按 {interact} 吸附。"),
    walk("sand-bells", 2, "desert", "断钟石庭", "先在断柱间对准沙晶。右岸落脚处的尖刺需要降速躲开。"),
    score("sand-beats", 2, "desert", "风门", 132, 15, [
      [1.5, "jump"], [3, "jump"], [4.5, "interact", "magnet"], [6, "jump"], [7.5, "interact"],
      [9, "jump"], [10.5, "interact", "magnet"], [12, "jump"], [13.5, "jump"],
    ], { pursuit: true, run: "sand", visualLead: 1.5 }),
    score("sand-reprise", 2, "desert", "双钟回廊", 136, 21, [
      [1.5, "jump"], [3, "interact"], [4.5, "jump"], [6, "interact", "magnet"], [7.5, "jump"], [9, "jump"],
      [10.5, "jump"], [12, "interact", "magnet"], [13.5, "jump"], [15, "interact"], [16.5, "jump"],
      [18, "interact", "magnet"], [19.5, "jump"],
    ], { pursuit: true, run: "sand", visualLead: 1.5 }),
    ] },
    { name: "火山", title: "最后一炉火", theme: "fire", intro: "借石壁升高，在重新燃起的闸口前找到落点。", stages: [
    walk("fire", 3, "fire", "焦土旧痕", "跳向金色箭头，贴墙后按住向右攀爬。"),
    story("embers", 3, "fire", [
      ["铄", "那晚我就在河边。长老封住裂隙的时候，光从你和影子中间穿了过去。", 2],
      pair("铄", "回音", "后来呢？它跟我一起出来了吗？"),
      pair("铄", "铄", "我只接住了你。长老用尽了最后一点力气，门那头还传来一声「回音」。"),
    ]),
    walk("fire-kiln", 3, "fire", "余火竖井", "沿金色箭头攀到顶，按 {interact} 冷却炉桥。"),
    walk("fire-spine", 3, "fire", "灰桥炉心", "沿金色箭头攀上隔墙。拧开冷灰阀，从尖刺下穿过。"),
    score("fire-beats", 3, "fire", "余火之门", 132, 16, [
      [1.5, "jump"], [3, "interact", "vent"], [4.5, "jump", "climb"], [7, "jump"],
      [8.5, "interact", "vent"], [10, "jump"], [11.5, "jump"], [13, "jump"], [14.5, "jump"],
    ], { pursuit: true, run: "fire", visualLead: 1.5 }),
    score("fire-reprise", 3, "fire", "熔岩双门", 138, 23.5, [
      [1.5, "jump"], [3, "interact", "vent"], [4.5, "jump", "climb"], [7, "jump"], [8.5, "jump"],
      [10, "interact", "vent"], [11.5, "jump"], [13, "jump"], [14.5, "jump", "climb"],
      [17, "jump"], [18.5, "interact", "vent"], [20, "jump"], [21, "jump"], [22, "jump"],
    ], { pursuit: true, run: "fire", visualLead: 1.5 }),
    ] },
    { name: "森林", title: "两个声音的归途", theme: "forest", intro: "把沿途的线索拼在一起，听见那段熟悉的拍型。", stages: [
    walk("memory", 4, "forest", "归途的投影", "按 {interact} 触碰四道记忆，看看那晚谁留在了门后。"),
    walk("forest-lantern", 4, "forest", "旧灯索桥", "跨过断索，点亮第一盏旧灯，再越过林口。"),
    walk("forest-stars", 4, "forest", "星轨花谷", "跳进金色花心。停稳后按 {jump} 高抛，按 {dash} 平射。"),
    walk("forest-phase", 4, "shadow", "月蚀栈道", "每次冲刺都会切换平台。实心能踩，虚线会穿过。"),
    story("reflection", 4, "forest", [
      pair("柯", "回音", "柯，门那头的人，还能听见我吗？"),
      pair("柯", "柯", "你跑几步试试。这座桥传得最远的，就是脚步声。"),
      pair("柯", "柯", "绿环合拢就跳，紫环合拢就按 {interact}。谁在替你接桥，你可得看仔细了。", { left: "reach" }),
    ]),
    score("forest-b", 4, "forest", "回音的路线", 136, 24, route, { pursuit: true, run: "forest", visualLead: 1.5 }),
    walk("rift", 4, "shadow", "封印裂隙", "沿紫色树根向前，用 {interact} 触碰裂隙核心。"),
    score("forest-c", 4, "shadow", "暗声的路线", 136, 24, route, { pursuit: true, run: "forest", visualLead: 1.5, mirror: true }),
    story("truth", 4, "forest", [
      shadow("回音", "三步，一声钟。换到你那边，我闭着眼也知道下一步该往哪儿跳。"),
      shadow("暗声", "你小时候怕黑，我就这样陪你走夜路。你走三步，我哼两声。", { right: "reach", cue: "answer" }),
      shadow("回音", "我想起来了。每次我害怕、生气，又说不出口，你就替我喊出来。"),
      shadow("暗声", "后来你总叫我闭嘴。那晚我憋不住了，一声喊，风就掀翻了整片林子。"),
      shadow("暗声", "长老把我们分开了。门合上前，我只来得及把一点声音放进你手里。", { right: "reach" }),
      wisp("残响", "那一点声音就是我。我终于记起那两句话是谁说的了。"),
      wisp("残响", "「回到森林」是长老说的。「消灭暗声」……回音，那是你自己的声音。"),
      shadow("回音", "我一直以为，只要让你消失，我就再也不会害怕了。对不起。"),
      shadow("回音", "那场风，我也有份。倒下的树，我们一棵棵种回来，好吗？", { left: "reach" }),
      shadow("暗声", "好。下回要是怕了，记得跟我说。第一句，还是你先唱？", { left: "reach", right: "reach", cue: "call" }),
      shadow("回音", "嗯。第二句，咱们一起。", { left: "reach", right: "reach", cue: "together" }),
      shadow("暗声", "前面的封印还在。站到双箭头上，咱们换个位置试试。", { right: "reach" }),
    ], "duet"),
    walk("forest-link", 4, "forest", "两个人的脚步", "站上双箭头，按 {interact} 和暗声交换位置。"),
    story("forest-promise", 4, "forest", [
      pair("柯", "柯", "只剩桥上的荆棘了。两个人的声音凑在一起，能把它震开。"),
      pair("柯", "柯", "等双色光环合拢，{chord}。先试两次，我在桥头等你们。", { left: "reach" }),
    ]),
    score("forest-rehearsal", 4, "forest", "引声合练", 136, 10.5, [
      [1.5, "jump"], [3, "interact"], [4.5, "jump"], [6, "chord"], [7.5, "jump"], [9, "chord"],
    ], { pursuit: true, run: "forest", visualLead: 1.5 }),
    score("forest-d", 4, "forest", "双声合奏", 136, 26.5, [
      [1.5, "jump"], [3, "interact"], [4.5, "jump"], [6, "interact"], [7.5, "jump"], [9, "interact"],
      [10.5, "jump"], [12, "jump"], [13.5, "jump"], [15, "jump"], [16.5, "jump"], [18, "jump"],
      [20, "jump"], [21, "jump"], [22, "interact"], [23, "jump"], [24, "jump"], [25, "chord", "final"],
    ], { pursuit: true, run: "forest", visualLead: 1.5, duet: true }),
    story("epilogue", 0, "dawn", [
      shadow("暗声", "快看河心！那晚最先灭的那盏灯，又亮了。", { right: "reach" }),
      shadow("回音", "灯芯里掉出来一粒种子。摸摸，还热呢。", { left: "seed", right: "reach" }),
      shadow("暗声", "种在哪儿？", { left: "seed" }),
      shadow("回音", "平原那棵倒下的树旁边。我醒来的时候，那里一点儿树荫也没有。", { left: "seed", right: "reach", cue: "together" }),
    ], "seed"),
    walk("home", 0, "dawn", "第一粒种子", "带种子回到风里的树下。"),
    ] },
  ];
  const chapters = levels.flatMap((level, index) => {
    let number = 0;
    level.rooms = level.stages.filter(stage => stage.type !== "story").length;
    return level.stages.map(stage => {
      if (stage.type !== "story") number += 1;
      return { ...stage, level: index, roomNumber: number };
    });
  });
  levels.forEach((level, index) => { level.start = chapters.findIndex(chapter => chapter.level === index); });

  function timingWindow(type, assist, pursuit = false) {
    if (pursuit) return assist ? 0.105 : 0.065;
    if (type === "chord") return assist ? 0.18 : 0.12;
    return assist ? 0.158 : 0.09;
  }

  function perfectWindow(type, pursuit = false) {
    if (pursuit) return 0.032;
    return type === "chord" ? 0.06 : 0.045;
  }

  window.Echoes = { palettes, regions, high, low, levels, chapters, timingWindow, perfectWindow, pair };
})();
