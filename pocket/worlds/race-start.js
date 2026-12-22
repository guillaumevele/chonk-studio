// The starting lights run on the player's fixed ticks, outside the input replay.
// No scheduled sounds or timers can outlive a pause, restart or cartridge change.
export function startingLights(el,music,en=false){
  const second=60,green=3*second,clear=green+42;
  let frame=clear,panel,number;
  function mount(){
    const style=document.createElement('style');
    style.textContent=`
      #kartStart{position:absolute;pointer-events:none;left:50%;top:75px;transform:translateX(-50%);display:grid;justify-items:center;gap:4px;padding:12px 24px 10px;min-width:150px;white-space:nowrap;line-height:1;color:#fff9eb;background:linear-gradient(#1b2c45f7,#0c192eee);border:2px solid #fff4;border-radius:26px;box-shadow:0 6px 14px #08163238}
      #kartCount{font:900 86px/.96 DM,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.04em}
      #kartStart>span{display:flex;gap:11px}
      #kartStart i{width:20px;height:20px;border-radius:50%;background:#40516c;box-shadow:inset 0 2px 3px #0c152980}
      #kartStart i:first-child,#kartStart[data-count="2"] i:nth-child(2),#kartStart[data-count="1"] i{background:#ff6266;box-shadow:inset 0 2px 2px #ffc8a980,0 0 12px #fa4d6070}
      #kartStart[data-count="go"] i{background:#68efc1;box-shadow:0 0 12px #68efc175}
      #kartStart[data-count="go"] #kartCount{font-size:58px;color:#84f7cd}
      /* Portrait HUD places the lap timer inside the top of the track. */
      body.tall #kartStart{top:116px;padding-block:9px}
      body.tall #kartCount{font-size:72px}
      @media(max-width:359px){body.tall #kartStart{top:134px}}
      @media(prefers-reduced-motion:no-preference){
        #kartStart[data-count="go"] #kartCount{animation:kartGreen .16s ease-out}
        @keyframes kartGreen{from{transform:scale(.94)}}
      }`;
    document.head.append(style);
    panel=document.createElement('div');panel.id='kartStart';panel.hidden=true;
    panel.setAttribute('role','status');panel.setAttribute('aria-atomic','true');
    const row=document.createElement('span');row.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++)row.append(document.createElement('i'));
    number=document.createElement('strong');number.id='kartCount';
    panel.append(row,number);el('screen').append(panel);
  }
  function enable(on){
    el('kartUse').disabled=el('kartRear').disabled=!on;
  }
  function light(){
    const go=frame===green,n=3-frame/second;
    panel.dataset.count=go?'go':String(n);
    number.textContent=go?(en?'Go!':'Partez !'):String(n);
    enable(go);
    music.tone(go?880:440,go?.28:.13,go?.21:.16,0,'triangle');
  }
  function reset(){
    frame=clear;
    if(panel){panel.hidden=true;enable(true)}
  }
  return {
    reset,
    begin(){
      if(!panel)mount();
      frame=0;panel.hidden=false;light();
    },
    visible(playing){if(panel)panel.hidden=!playing||frame===clear},
    get readyNextTick(){return frame+1>=green},
    get waiting(){return frame<green},
    tick(){
      if(frame===clear)return;
      frame++;
      if(frame===clear)reset();
      else if(frame%second===0)light();
    }
  };
}
