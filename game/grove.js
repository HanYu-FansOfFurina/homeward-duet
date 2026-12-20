// Forest traversal rooms. The room definitions never hold mutable run state.
(() => {
  const { Platform } = window.Echoes;
  const ECHO_DELAY = 1.85;
  const orbit = { x:1140, y:184, rx:27, ry:56 };
  const padAt = (pads, p) => p.grounded ? pads.findIndex(([x,y]) =>
    Math.abs(x - p.x) <= 29 && Math.abs(y - p.y) < 2) : -1;

  function fire(p, flat, direction) {
    Platform.bounce(p, flat ? 140 : 370);
    p.facing = direction;
    p.vx = direction * (flat ? 425 : 305);
    p.kick = flat ? .4 : .5;
    p.floatUsed = true; // Holding the launch button must not bend the arc.
  }

  // Preview the first half-second using the same gravity and collision as play.
  function aim(room, flower, direction, flat) {
    const p = Platform.createPlayer([flower[0],flower[1]+11]);
    fire(p, flat, direction);
    const points = [];
    for (let i = 1; i <= 60; i++) {
      Platform.move(p, 1/120, { direction, width: room.width, free: true, hazards: room.hazards }, {}, room.blocks);
      const hit = Platform.harmed(p,room.hazards);
      if (i % 5 === 0 || hit) points.push({x:p.x, y:p.y-11, hit});
      if (hit || p.grounded || p.wall) break;
    }
    return points;
  }

  class Grove {
    constructor(state, sound) {
      this.config = state.room.grove;
      this.orbit = orbit;
      this.sound = sound;
      this.held = null;
      this.lastFlower = -1;
      this.phase = 1;
      this.dashes = 0;
      this.switchAt = -Infinity;
      this.launchAt = -Infinity;
      this.restAt = -Infinity;
      this.trace = [];
      this.comet = [];
      this.peer = null;
      this.exchange = null;
      this.syncAt = -Infinity;
      this.syncEcho = null;
      this.activePads = [false,false];
      if (this.config.swaps) this.peer = this.partner(state);
    }

    checkpoint(state, x, y) {
      state.respawn = [x,y,1];
      state.savedUses = [...state.used];
      this.restAt = state.visualTime;
      Platform.burst(state.player,"activate",x,y-12);
      this.sound.grove("save");
    }

    partner(state) {
      if (!state.used.has("first")) return {x:449,y:244,grounded:true};
      if (!state.used.has("twin")) return this.trace[0] ?? {x:168,y:268,grounded:true};
      if (state.used.has("across")) return this.peer;
      const t = state.visualTime * 2.2;
      return { x:orbit.x + Math.sin(t)*orbit.rx, y:orbit.y + Math.cos(t)*orbit.ry, grounded:false };
    }

    swapIndex(state) {
      if (!this.config.swaps || this.exchange || state.used.has("across")) return -1;
      if (!state.used.has("first")) return 0;
      return state.used.has("twin") ? 1 : -1;
    }

    get highSwap() {
      // The upper third of the orbit is a suggestion, not an input lock.
      return this.peer && this.peer.y <= orbit.y-orbit.ry/2;
    }

    // Track the next recorded contact, even if the player has already jumped away.
    padProgress(index, now) {
      const entry = this.trace.find(sample => padAt(this.config.pads,sample) === index);
      return entry ? Math.min(1,(now-entry.time)/ECHO_DELAY) : 0;
    }

    target(state) {
      const index = this.swapIndex(state);
      if (index < 0) return null;
      const [x,y] = this.config.swaps[index];
      const p = state.player;
      return p.grounded && Math.abs(p.x-x) <= 40 && Math.abs(p.y-y) < 2
        ? {kind:"swap",x,y,index} : null;
    }

    startSwap(state, target) {
      const {x,y} = state.player;
      this.exchange = { from:{x,y}, to:{...this.peer}, start:state.visualTime, index:target.index, t:0 };
      state.interactUntil = 0;
      state.support = null;
      this.sound.grove("swap");
    }

    input(state, action, direction) {
      if (this.exchange) return true;
      if (this.held === null) return false;
      if (action === "dash" || action === "jump") {
        const p = state.player;
        const flat = action === "dash";
        this.lastFlower = this.held;
        this.held = null;
        this.launchAt = state.visualTime;
        this.flat = flat;
        state.used.add("flower-" + this.lastFlower);
        fire(p,flat,direction || 1);
        Platform.burst(p,"activate",p.x,p.y-11);
        this.sound.grove(flat ? "shoot" : "lift");
      }
      return true;
    }

    // Return true while a blossom or a swap owns the position.
    animate(state, dt, direction, reduced) {
      const p = state.player;
      const swap = this.exchange;
      if (swap) {
        const {from,to,index} = swap;
        const t = Math.min(1,(state.visualTime-swap.start)/(reduced ? .06 : .32));
        const u = t*t*(3-2*t);
        const lift = reduced ? 0 : Math.sin(t*Math.PI)*57;
        swap.t = t;
        p.x = from.x + (to.x-from.x)*u;
        p.y = from.y + (to.y-from.y)*u - lift;
        this.peer = { x:to.x+(from.x-to.x)*u, y:to.y+(from.y-to.y)*u+lift, grounded:false };
        if (t === 1) {
          this.exchange = null;
          Object.assign(p,Platform.createPlayer([to.x,to.y]));
          state.used.add(index ? "across" : "first");
          if (!index) {
            this.checkpoint(state,to.x,to.y);
          } else {
            p.grounded = false;
            Platform.leap(p,190);
            p.vx = 148;
            p.kick = .18;
          }
          Platform.burst(p,"double");
        }
        return true;
      }
      if (this.held === null) return false;
      p.facing = direction || 1;
      if (this.aimDir !== p.facing) {
        this.aimDir = p.facing;
        const flower = this.config.flowers[this.held];
        this.arcs = [false,true].map(flat=>aim(state.room,flower,p.facing,flat));
      }
      Platform.animate(p,dt);
      p.pose.state = "apex";
      return true;
    }

    switchPhase(state) {
      const p = state.player;
      const serial = p.dashSerial ?? 0;
      if (!this.config.phases || this.dashes === serial) return;
      this.dashes = serial;
      this.phase = 1 - this.phase;
      this.switchAt = state.visualTime;
      this.switchPoint = [p.x,p.y-11];
      this.sound.grove(this.phase ? "jade" : "violet");
    }

    solids(state, blocks) {
      if (this.config.phases) {
        this.switchPhase(state);
        this.config.phases.forEach((block,i)=>{
          if (this.phase === i % 2) blocks.push(block);
        });
      }
      if (this.config.seals) blocks.push(...this.config.seals);
    }

    pads(state) {
      const {player:p, visualTime:now, used} = state;
      const {pads} = this.config;
      if (!used.has("first") || used.has("twin")) {
        this.peer = this.partner(state);
        return;
      }
      if (!this.trace.length || now-this.trace.at(-1).time >= 1/60) {
        this.trace.push({ time:now, x:p.x, y:p.y, grounded:p.grounded, facing:p.facing });
      }
      while (this.trace.length>1 && this.trace[1].time <= now-ECHO_DELAY) this.trace.shift();
      const echo = this.trace[0];
      if (echo.time <= now-ECHO_DELAY) this.peer = echo;
      const real = padAt(pads,p);
      const shadow = padAt(pads,this.peer);
      this.activePads = pads.map((_,i)=>real===i || shadow===i);
      if (real !== this.pad && real >= 0) this.sound.grove("pad");
      this.pad = real;
      if (real >= 0 && shadow >= 0 && real !== shadow) {
        used.add("twin");
        this.syncEcho = this.peer;
        this.trace.length = 0;
        this.syncAt = now;
        this.checkpoint(state,847,244);
        this.sound.grove("twin");
      }
    }

    afterMove(state, support) {
      const {player:p,room,visualTime:now} = state;
      const {flowers,phases,rest,swaps} = this.config;
      if (flowers) {
        if (now-this.launchAt<.75 && (!this.comet.length || now-this.comet.at(-1).time>.013)) {
          this.comet.push({x:p.x,y:p.y-11,time:now});
        }
        while (this.comet.length && now-this.comet[0].time>.27) this.comet.shift();
        const i = flowers.findIndex(([x,y],index) =>
          (this.lastFlower !== index || now-this.launchAt>.46) && Math.hypot(p.x-x,p.y-11-y)<37);
        if (i>=0) {
          const [x,y] = flowers[i];
          this.held = i;
          this.comet.length = 0;
          this.phase = 1;
          this.dashes = p.dashSerial ?? 0;
          this.aimDir = 0;
          state.support = null;
          state.interactUntil = 0;
          Object.assign(p,Platform.createPlayer([x,y+11]));
          p.grounded = false;
          this.sound.grove("catch");
          return;
        }
      }
      if (phases) {
        this.switchPhase(state); // Also catch buffered dashes consumed on landing.
        const i = phases.indexOf(support);
        if (i>=0) {
          const key = i%2 ? "jade" : "violet";
          if (!state.used.has(key)) this.sound.grove("pad");
          state.used.add(key);
        }
      }
      if (rest && support===room.blocks[rest[0]] && state.restIndex<0) {
        state.restIndex = rest[0];
        this.checkpoint(state,rest[1],support[1]);
      }
      if (swaps) this.pads(state);
    }

    hint(state) {
      const {player:p,used} = state;
      if (this.config.flowers && !this.config.phases) {
        if (this.held !== null) return this.held===1 ? "低檐下按 {dash} 平射，飞进下一朵花。" : "按 {jump} 高抛越过深谷，左右键可调方向。";
        if (state.visualTime-this.launchAt<.7) return "空中可以再跳一次，也可以冲刺。";
        if (p.x>900) return "向右走到共鸣门。";
        return p.x>340 ? "走下平台，落进第二朵花。" : "跳进花心，按 {jump} 高抛或按 {dash} 平射。";
      }
      if (this.config.phases) {
        if (this.held!==null) return "按 {jump} 高抛，到最高点按 {dash} 切出紫台。";
        if (p.x>=542 && p.x<705 && state.visualTime-this.launchAt>.85) return "向右走下石台，落入花心。";
        if (used.has("violet") && used.has("jade") && p.x>1105) return "跳上右边的石岸。";
        if (!p.dashes) return (this.phase ? "绿圆台" : "紫菱台") + "已凝实，落地恢复冲刺。";
        return "跳起后按 {dash}，" + (this.phase ? "紫色菱形" : "绿色圆形") + "平台会变实。";
      }
      if (this.exchange) return "换位中";
      if (!used.has("first")) return "走到双箭头上，按 {interact} 交换位置。";
      if (!used.has("twin")) {
        if (this.pad===1) return "站在印记上等暗声。错过了就往回跑一次。";
        if (this.pad===0) return "现在跳到右印，等暗声踩住这里。";
        return "暗声会重走你的脚步。先踩左印，再跳到右印。";
      }
      if (!used.has("across")) {
        if (!this.target(state)) return "走到双箭头上，留意暗声头顶的金弧。";
        return this.highSwap ? "现在按 {interact} 换位，再向右冲刺！" : "等暗声进入金弧，按 {interact} 换位。";
      }
      return "向右冲刺，再接一次跳跃。";
    }

    snapshot(state) {
      return { held:this.held, phase:this.config.phases ? (this.phase ? "jade" : "violet") : null,
        platforms:this.config.phases, flowers:this.config.flowers, seals:this.config.seals,
        peer:this.peer, swapping:!!this.exchange, pads:this.activePads, delay:ECHO_DELAY,
        highSwap:this.swapIndex(state)===1 && this.highSwap,
        respawn:state.respawn, progress:[...state.used] };
    }
  }
  window.Echoes.Grove = Grove;
})();
