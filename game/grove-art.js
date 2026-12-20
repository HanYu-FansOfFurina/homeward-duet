(() => {
  // Only the distant sky is painted. Flowers, light trails and seals are drawn
  // in world space from the same coordinates used by the collisions.
  window.Echoes.makeGroveArt = ({rect, glow, ring, fillCircle, sprite, idlePose, reducedMotion}) => {
    const gold="#ffde8e", jade="#81ffe1", violet="#e6abff", ink="#0b142c";
    const sky = new Image();
    sky.src = "assets/eclipse.png";
    let panorama;
    const timeOf = state => reducedMotion.matches ? 0 : state.visualTime;
    const clamp = n => Math.min(1,Math.max(0,n));

    function backdrop(ctx,state) {
      if (!sky.naturalWidth) return false;
      if (!panorama) {
        panorama = document.createElement("canvas");
        panorama.width = Math.round(sky.naturalWidth * 360 / sky.naturalHeight);
        panorama.height = 360;
        const brush = panorama.getContext("2d");
        brush.drawImage(sky,0,0,panorama.width,360);
        const haze = brush.createLinearGradient(0,48,0,360);
        haze.addColorStop(0,"#09072c0a");
        haze.addColorStop(.45,"#0b173858");
        haze.addColorStop(1,"#040c29cd");
        rect(brush,0,0,panorama.width,360,haze);
      }
      const t = timeOf(state);
      const drift = reducedMotion.matches ? .55 : clamp(state.cameraX / (state.room.width-640));
      const dx = (panorama.width-640)*(.18 + .79*drift);
      ctx.drawImage(panorama, -Math.round(dx),0);
      if (state.chapter.theme==="shadow") rect(ctx,0,0,640,360,"#4309404d");
      if (state.chapter.run) rect(ctx,0,0,640,360,"#09132838");
      for (let i=0;i<42;i++) {
        const u = (i*.618+t*.061)%1;
        const x = (780 + i*137 - drift*154 + 12*Math.sin(t+i))%714 - 25;
        const y = 358-u*300;
        const hue = i%3 ? gold : jade;
        ctx.globalAlpha = Math.sin(u*Math.PI)*.78;
        if (i%3===0) glow(ctx,x,y,9,hue,.52);
        rect(ctx,x,y,i%2+1,2,hue);
      }
      ctx.globalAlpha = 1;
      return true;
    }

    function path(ctx,points,color,width=1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const [x,y] of points) ctx.lineTo(x,y);
      ctx.stroke();
    }

    function diamond(ctx,x,y,r,color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x-r,y);ctx.lineTo(x,y-r*1.5);
      ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*1.5);
      ctx.fill();
    }

    function petals(ctx,x,y,count,radius,angle,tip,base) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      for (let i=0;i<count;i++) {
        ctx.rotate(2*Math.PI/count);
        const r=radius*(i%2 ? .91 : 1);
        ctx.beginPath();
        ctx.moveTo(-4,0);
        ctx.quadraticCurveTo(-r*.45,-r*.42,0,-r);
        ctx.quadraticCurveTo(r*.44,-r*.41,4,0);
        ctx.fillStyle=base;
        ctx.fill();
        ctx.strokeStyle=tip;
        ctx.lineWidth=1.25;
        ctx.stroke();
        path(ctx,[[0,-5],[-1,-r*.51],[0,-r*.79]],tip);
      }
      ctx.restore();
    }

    function flower(ctx,state,[x,y],i) {
      const g=state.grove, t=timeOf(state);
      const held=g.held===i;
      const age=state.visualTime-g.launchAt;
      const flash=g.lastFlower===i && !reducedMotion.matches ? clamp(1-age/.56) : 0;
      const size=held ? 35 : 26+1.6*Math.sin(t*3+i);
      glow(ctx,x,y,held ? 101 : 67,"#ff992e",.76);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.51);
      ctx.strokeStyle="#ffc35ec4";
      ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(0,0,size*1.54,size*.61,0,0,Math.PI*2);ctx.stroke();
      for (let j=0;j<3;j++) {
        const a=t*1.4 + j*2.094;
        diamond(ctx,Math.cos(a)*size*1.54,Math.sin(a)*size*.61,2.5,"#fff6c9");
      }
      ctx.restore();
      petals(ctx,x,y,10,size+flash*14,t*.22+i,gold,"#bc5b42");
      petals(ctx,x,y,8,size*.78,-t*.36,"#fff9bd","#f7a53e");
      fillCircle(ctx,x,y,held ? 16 : 11,ink);
      ring(ctx,x,y,held ? 16 : 11,"#fff0af",false,1.3);
      if (!held) {
        glow(ctx,x,y,19,gold,.82);
        diamond(ctx,x,y,5,"#fffac7");
      } else {
        for (const [k,arc] of (g.arcs??[]).entries()) {
          for (const dot of arc) {
            const color=dot.hit ? "#ff7788" : k ? jade : gold;
            fillCircle(ctx,dot.x,dot.y,2.65,ink);
            fillCircle(ctx,dot.x,dot.y,1.7,color);
            if (dot.hit) {
              path(ctx,[[dot.x-4,dot.y-4],[dot.x+4,dot.y+4]],color,2);
              path(ctx,[[dot.x+4,dot.y-4],[dot.x-4,dot.y+4]],color,2);
            }
          }
        }
      }
      if (flash>0) {
        ctx.save();
        ctx.globalAlpha=flash;
        ring(ctx,x,y,24+83*(1-flash),gold,false,2);
        for (let n=0;n<24;n++) {
          const d=(1-flash)*(38+23*(n%4));
          diamond(ctx,x+Math.cos(n*2.4)*d,y+Math.sin(n*2.4)*d,2.5, n%2 ? gold : "#fff7de");
        }
        ctx.restore();
      }
    }

    function phase(ctx,state,block,i) {
      const [x,y,w,h]=block;
      const g=state.grove;
      const solid=g.phase===i%2;
      const hue=i%2 ? jade : violet;
      const body=i%2 ? "#196d68" : "#643b90";
      const t=timeOf(state);
      ctx.save();
      ctx.translate(x,y);
      if (solid) {
        glow(ctx,w/2,4,w*.82,hue,.43,38);
        rect(ctx,0,0,w,h,ink);
        rect(ctx,1,1,w-2,h-3,body);
        rect(ctx,6,h-1,w-12,3,body);
        rect(ctx,10,h+2,w-20,1,hue+"9c");
        for (let j=3;j<w-9;j+=10) {
          path(ctx,[[j,9],[j+4,15],[j+8,9]],hue+"80");
          rect(ctx,j,5,6,2,hue+"64");
        }
        rect(ctx,0,-1,w,4,hue);
        rect(ctx,2,-1,w-4,1,"#ffffff");
        for (let j=0;j<7;j++) {
          const v=(t*.72+j*.39)%1;
          rect(ctx,4+(j*23)%(w-7),-5-v*18,2,2,hue);
        }
      } else {
        rect(ctx,0,0,w,h,ink+"70");
        ctx.setLineDash([5,4]);
        ctx.lineDashOffset=-t*9;
        ctx.lineWidth=1.5;ctx.strokeStyle=hue;
        ctx.strokeRect(.5,.5,w-1,h-1);
        ctx.setLineDash([]);
      }
      fillCircle(ctx,w/2,11,10,ink);
      ring(ctx,w/2,11,6.5,hue,i%2===0,1.6);
      if (solid) fillCircle(ctx,w/2,11,3,hue);
      ctx.restore();
    }

    function seal(ctx,x,t,unlocked) {
      const hue=unlocked ? jade : violet;
      const y=165+3*Math.sin(t*2);
      glow(ctx,x,175,47,hue,.48,247);
      rect(ctx,x-9,-10,18,380,"#15102db8");
      for (const sign of [-1,1]) {
        rect(ctx,x+sign*9,0,1,360,hue);
        for (let i=0;i<18;i++) {
          const yy=(i*24+sign*t*26+420)%408-24;
          rect(ctx,x+sign*5,yy,2,7,hue);
          diamond(ctx,x+sign*13,yy+6,1.9,hue);
        }
      }
      fillCircle(ctx,x,y,24,ink);
      ring(ctx,x,y,25,hue,false,1);
      ring(ctx,x,y,33,hue,true,1.5);
      for (const sign of [-1,1]) {
        const dx=x+12*sign, dy=y-5*sign;
        path(ctx,[[x-11*sign,dy],[dx,dy],[dx-6*sign,dy-5*sign]],hue,2);
        path(ctx,[[dx,dy],[dx-6*sign,dy+5*sign]],hue,2);
      }
    }

    function duet(ctx,state) {
      const g=state.grove, {pads,seals,swaps}=g.config;
      const t=timeOf(state), done=state.used.has("twin");
      seals.forEach(([x],i)=>seal(ctx,x+10,t,state.used.has(i ? "across" : "first")));
      swaps.forEach(([x,y],i)=>{
        const on=i===g.swapIndex(state), hue=on ? gold : "#6285a7";
        if (on) glow(ctx,x,y-4,61,hue,.76,22);
        rect(ctx,x-39,y,78,7,ink);
        rect(ctx,x-39,y,78,2,hue);
        for (const sign of [-1,1]) {
          const dx=x+sign*20;
          path(ctx,[[dx-6*sign,y-20],[dx,y-14],[dx-6*sign,y-8]],hue,2);
          path(ctx,[[dx-14*sign,y-20],[dx-8*sign,y-14],[dx-14*sign,y-8]],hue,2);
        }
      });
      const [a,b]=pads;
      const sync=state.visualTime-g.syncAt;
      ctx.save();
      ctx.lineWidth=1.5;
      ctx.strokeStyle=done ? gold : "#ecd0ff83";
      if (!done) ctx.setLineDash([3,5]);
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(647,320,b[0],b[1]);ctx.stroke();
      ctx.restore();
      pads.forEach(([x,y],i)=>{
        const on=done || g.activePads[i], hue=done ? gold : i ? jade : violet;
        rect(ctx,x-30,y-2,60,8,ink);
        rect(ctx,x-29,y-2,58,on ? 6 : 2,hue);
        if (on) glow(ctx,x,y-9,50,hue,.78,29);
        for (const dx of [-27,27]) {
          rect(ctx,x+dx-1,y-10,2,9,hue);
          diamond(ctx,x+dx,y-13,3,hue);
        }
        if (done) petals(ctx,x,y+11,6,13,t*.3,gold,"#c66750");
        else {
          const r=on ? 13 : 10;
          fillCircle(ctx,x,y-41,r+2,ink);
          ring(ctx,x,y-41,r,hue,false,1.6);
          const progress=g.padProgress(i,state.visualTime);
          if (progress>0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(x,y-41,r+3,-Math.PI/2,(2*progress-.5)*Math.PI);
            ctx.lineWidth=2.5;
            ctx.strokeStyle=gold;
            ctx.stroke();
            ctx.restore();
          }
          for(const side of [-1,1]) {
            const top=y-46+side*2;
            rect(ctx,x+side*3-1,top,3,5,hue);
            rect(ctx,x+side*3-1,top+6,3,2,hue);
          }
        }
      });
      if (!done && g.trace.length) {
        ctx.save();
        ctx.globalAlpha=.73;
        for (let n=0;n<g.trace.length;n+=4) {
          const pos=g.trace[n];
          rect(ctx,pos.x,pos.y-3,3,2,violet);
        }
        ctx.restore();
      }
      if (sync<.96 && !reducedMotion.matches) {
        ctx.save();ctx.globalAlpha=1-sync;
        for (const [x,y] of pads) ring(ctx,x,y,21+147*sync,gold,false,2);
        ctx.restore();
      }
      if (sync<1.16 && g.syncEcho) {
        // Let both partners remain visible on the completed pair for a moment.
        const {x,y,facing}=g.syncEcho;
        ctx.save();
        ctx.globalAlpha=.86*clamp((1.16-sync)/.65);
        glow(ctx,x,y-11,37,gold,.88);
        sprite(ctx,x,y,facing??1,t,idlePose,true);
        ctx.restore();
      }
      const peer=g.peer;
      if (!peer) return;
      if (g.exchange) {
        const {from,to}=g.exchange;
        for (let k=0;k<40;k++) {
          const u=k/40, x=from.x+(to.x-from.x)*u, y=from.y+(to.y-from.y)*u-12;
          const dy=reducedMotion.matches ? 0 : 57*Math.sin(u*Math.PI);
          diamond(ctx,x,y-dy,k%5 ? 1.7 : 3,gold);
          diamond(ctx,x,y+dy,k%5 ? 1.7 : 3,violet);
        }
      }
      const moving=done && !state.used.has("across") && !g.exchange;
      const lit=moving && g.highSwap;
      if (moving) {
        const {x,y,rx,ry}=g.orbit;
        const cy=y-11;
        for (let n=-10;n<=10;n++) {
          const a=n*Math.PI/15;
          rect(ctx,x+rx*Math.sin(a)-1,cy+ry*Math.cos(a)-1,2,2,violet);
        }
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x,cy,rx,ry,0,Math.PI*7/6,Math.PI*11/6);
        ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
        ctx.strokeStyle=gold;ctx.lineWidth=lit?3:1.8;ctx.stroke();
        ctx.restore();
        for(const side of [-1,1]) diamond(ctx,x+side*rx*Math.sqrt(.75),cy-ry/2,3,gold);
      }
      glow(ctx,peer.x,peer.y-11,47,lit?gold:violet,.83);
      ring(ctx,peer.x,peer.y-11,21+1.5*Math.sin(t*3),lit?gold:violet,true,lit?2:1);
      const pose=peer.grounded ? idlePose : {...idlePose,state:"apex",air:1};
      sprite(ctx,peer.x,peer.y,peer.facing ?? -1,t,pose,true);
    }

    function grove(ctx,state) {
      const g=state.grove;
      const {flowers, phases, rest, swaps}=g.config;
      if (flowers) {
        for (const [x,y,w,,face] of state.room.hazards) {
          if (face!=="down") continue;
          rect(ctx,x-1,y-12,w+2,12,"#422442");
          rect(ctx,x,y-14,w,3,"#d9798d");
          for (let k=6;k<w;k+=10) diamond(ctx,x+k,y-7,2,"#ffb09d");
        }
        flowers.forEach((f,i)=>flower(ctx,state,f,i));
        if (g.comet.length && !reducedMotion.matches && !state.failure) {
          const hue=g.flat ? jade : gold;
          ctx.save();
          for (const pt of g.comet) {
            const alpha=clamp(1-(state.visualTime-pt.time)/.27);
            ctx.globalAlpha=alpha;
            glow(ctx,pt.x,pt.y,16,hue,.31);
            fillCircle(ctx,pt.x,pt.y,alpha*3,hue);
            diamond(ctx,pt.x,pt.y+(1-alpha)*Math.sin(pt.time*75)*16,1.9,hue);
          }
          ctx.restore();
        }
      }
      if (phases) {
        phases.forEach((block,i)=>phase(ctx,state,block,i));
        const age=state.visualTime-g.switchAt;
        if (age<.52 && !reducedMotion.matches) {
          ctx.save();
          const [x,y]=g.switchPoint;
          ctx.globalAlpha=.74*(1-age/.52);
          const hue=g.phase ? jade : violet;
          const r=10+390*age;
          ring(ctx,x,y,r,hue,false,2);
          ring(ctx,x,y,8+350*age,hue,true,1);
          for (let i=0;i<28;i++) {
            const a=i*Math.PI/14 + age*.55;
            const d=r*(i%2 ? 1 : .91);
            diamond(ctx,x+d*Math.cos(a),y+d*Math.sin(a),i%2 ? 2.2 : 1,hue);
          }
          ctx.restore();
        }
      }
      if (swaps) duet(ctx,state);
      if (rest) {
        const [index,x]=rest,y=state.room.blocks[index][1];
        const hue=state.restIndex===index ? gold : "#8db7c4";
        rect(ctx,x-2,y-26,4,26,"#392844");
        diamond(ctx,x,y-27,6,hue);
        ring(ctx,x,y-27,13,hue,true,1);
        glow(ctx,x,y-27,24,hue,.52);
      }
    }

    function thorns(ctx,state) {
      for (const event of state.events) {
        if (!event.thorns) continue;
        const [x,y,w,h] = event.thorns;
        if (x<state.cameraX-80 || x>state.cameraX+720) continue;
        const age=state.visualTime-event.brokenAt;
        const intact=event.status==="pending";
        if (!intact && (age>.72 || reducedMotion.matches)) continue;
        ctx.save();
        if (!intact) ctx.globalAlpha=clamp(1-age/.72);
        for (let i=0;i<16;i++) {
          const u=i/16;
          const dx=intact ? 0 : age*(41+i*47%117);
          const dy=intact ? 0 : age*((u-.5)*367+age*164);
          const px=x+w/2+Math.sin(i*1.3)*4+dx, py=y+u*h+dy;
          if (intact) {
            rect(ctx,px-6,py,12,13,"#431931");
            rect(ctx,px-1,py,3,12,"#b13a60");
            const flip=i%2 ? 1 : -1;
            path(ctx,[[px,py+9],[px+flip*12,py-4],[px+3*flip,py+3]],"#ff917f",2);
          } else {
            petals(ctx,px,py,5,7,age*6+i,i%2 ? jade : violet,"#f8ae58");
          }
        }
        if (intact) {
          glow(ctx,x+10,y+66,32,"#ff527a",.83);
          petals(ctx,x+10,y+66,8,22,0,"#ff8a84","#6d193d");
          diamond(ctx,x+10,y+66,7,"#ffddab");
        } else {
          ring(ctx,event.x,event.y-24,37+age*250,gold,false,3);
          ring(ctx,event.x,event.y-24,26+age*222,jade,false,1);
        }
        ctx.restore();
      }
    }

    return {backdrop,grove,thorns};
  };
})();
