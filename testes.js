// Execute com "node testes.js". Os testes usam a própria lógica do HTML distribuído.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const section=(a,b)=>{
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0 && j>i);
  return html.slice(i,j);
};
const source=section('const $ = id =>','function readSetting')+
  section('// Todas as distâncias','const canvas=');
const api={};
vm.runInNewContext(source+'\nObject.assign(globalThis,{Run,survivors,weaponTimers,specialWeapons,weapons,waveLevels,waveSeconds,lastWave,bladeArc,hornCharges,isBlade,legPose,walkBob,randomSequence,upgrades,distance,inside,clearLine,routeTo,bounds,terminal,tunnel,cargo,antenna,cargoRoute,relayRadius,relayTime,missions,techniqueFor,gridState,panels,depot,weaponPose,rayStop});',api);
const {Run,survivors,weaponTimers,specialWeapons,weapons,waveLevels,waveSeconds,lastWave,bladeArc,hornCharges,isBlade,legPose,walkBob,randomSequence,upgrades,distance,inside,clearLine,routeTo,bounds,terminal,tunnel,cargo,antenna,cargoRoute,relayRadius,relayTime,missions,techniqueFor,gridState,panels,depot,weaponPose,rayStop}=api;
const fresh=(seed=17)=>new Run(()=>{},randomSequence(seed));
const dt=1/60;
const idle={x:0,y:0,shoot:false};
const tick=(g,n=1,input=idle)=>{for(let i=0;i<n;i++)g.tick(dt,input)};
const beams=g=>g.effects.filter(e=>e.kind==='line'||e.kind==='electric');
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' diferente de '+b);
const aim=(g,x,y)=>{
  const p=g.player;
  g.aim={x,y};
  p.angle=Math.atan2(y-p.y,x-p.x);
  p.aimDist=distance(p,g.aim);
  p.face=x<p.x?-1:1;
  g.shoot();
};
const pick=(g,key)=>{
  assert.equal(g.mode,'choice');
  assert(g.choices.includes(key));
  g.choose(g.choices.indexOf(key));
  assert.equal(g.mode,'playing');
};
// Atributos internos, limites individuais e comportamento das armas.
assert.equal(new Set(survivors.map(h=>h.id)).size,survivors.length);
assert.deepEqual(JSON.parse(JSON.stringify(survivors)),JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'elenco.json'),'utf8')));
for(const h of survivors){
  const g=new Run(()=>{},randomSequence(33),h.id);
  const p=g.player;
  assert.equal(p.hero.id,h.id);
  assert.equal(p.hp,h.hp);
  assert.equal(p.maxHp,h.hp);
  assert.equal(p.speed,h.speed);
  near(p.power,h.damage/100);
  const startX=p.x;
  tick(g,12,{...idle,x:1});
  near(p.x-startX,h.speed*.2);
  assert(p.gait>.9 && p.step>0);
  const first=legPose(p,true,walkBob(p));
  p.step=(p.step+Math.PI)%(2*Math.PI);
  assert(distance(first.ankle,legPose(p,true,walkBob(p)).ankle)>1);
  tick(g,15);
  assert.equal(p.gait,0);
  assert.equal(p.step,0);
  // A parede à esquerda absorve o movimento. A passada deve permanecer parada.
  p.x=bounds.left+p.r;
  tick(g,20,{...idle,x:-1});
  assert.equal(p.gait,0);
  p.x=startX;
  g.spawn('brutamontes',{x:['katana','espada','luvas'].includes(p.primary)?667:800,y:p.y});
  const enemy=g.enemies[0],hp=enemy.hp;
  aim(g,880,p.y);
  if(p.primary==='ancora'){assert.equal(hp,enemy.hp);tick(g,14)}
  near(hp-enemy.hp,weapons[p.primary].damage*h.damage/100);
  p.hp=p.maxHp-7;
  g.packs.push({x:p.x,y:p.y,life:2});
  tick(g);
  assert.equal(p.hp,h.hp);
  p.hp=h.hp-20;
  upgrades.heal.enable(p);
  assert.equal(p.hp,h.hp);
  for(let i=0;i<2;i++){
    assert(upgrades.speed.available(p));
    upgrades.speed.enable(p);
  }
  assert(!upgrades.speed.available(p));
  near(p.speed,h.speed*1.12**2);
  g.enterTunnel(false);
  assert.equal(g.player.hero.id,h.id);
  assert.equal(g.player.hp,h.hp);
  near(g.player.speed,p.speed);
  g.resetTunnel();
  assert.equal(g.player.hero.id,h.id);
  assert.equal(g.player.hp,h.hp);
  const direct=new Run(()=>{},randomSequence(60),h.id);
  direct.enterTunnel(true);
  near(direct.player.power,1.2*h.damage/100);
  assert.equal(direct.player.hero.id,h.id);
  assert.equal(direct.player.maxHp,h.hp);
}
console.log('OK • '+survivors.length+' personagens, atributos, caminhada, colisões, cura e retorno ao túnel');

// As quatro bordas absorvem o raio, mesmo com os três níveis de ricochete.
for(const [x,y,axis,border] of [[0,353,'x','left'],[1280,353,'x','right'],[612,0,'y','top'],[612,720,'y','bottom']]){
  const g=fresh();
  g.player.bounces=3;
  aim(g,x,y);
  assert.equal(beams(g).length,1);
  near(beams(g)[0].end[axis],bounds[border]);
}
{
  const g=fresh();
  Object.assign(g.player,{x:590,y:228,bounces:1});
  aim(g,430,248);
  const [out,back]=beams(g);
  assert.equal(beams(g).length,2);
  near(out.end.x,513);
  assert(back.end.x>back.x && back.end.y>back.y);
  near((back.end.y-back.y)/(back.end.x-back.x),-(out.end.y-out.y)/(out.end.x-out.x));
}
{
  const g=fresh();
  Object.assign(g.player,{x:570,y:230,bounces:2});
  g.spawn('arrastado',{x:665,y:230});
  aim(g,440,230);
  assert.equal(beams(g).length,2);
  assert.equal(g.enemies[0].hp,16);
}
{
  const g=fresh();
  g.player.bounces=1;
  g.spawn('arrastado',{x:710,y:353});
  g.spawn('arrastado',{x:777,y:269});
  aim(g,1100,353);
  assert(g.enemies.every(z=>z.hp===16));
}
for(let level=0;level<3;level++){
  const g=fresh();
  for(let i=0;i<level;i++)upgrades.width.enable(g.player);
  g.spawn('arrastado',{x:814,y:353+42});
  aim(g,1195,353);
  assert.equal(g.enemies[0].hp,level===2?16:36);
  assert.equal(beams(g)[0].width,[8,38,68][level]);
}
{
  const g=fresh();
  upgrades.pierce.enable(g.player);
  for(const x of [665,755,810,920])g.spawn('arrastado',{x,y:353});
  aim(g,1250,353);
  assert.deepEqual(Array.from(g.enemies,z=>z.hp),[16,16,16,36]);
}
{
  const g=fresh();
  g.player.hp=40;
  upgrades.drain.enable(g.player);
  upgrades.shock.enable(g.player);
  for(let i=0;i<6;i++)g.spawn('arrastado',{x:625+i*16,y:353});
  g.use('pulse');
  assert.equal(g.player.hp,45);
  assert.equal(g.kills,6);
}
console.log('OK • bordas, reflexão, saltos, largura, perfuração, cura e pulso');
for(const weapon of ['eco',...specialWeapons]){
  const p=fresh().player;
  for(let i=0;i<720;i++){
    p.weapon=weapon;
    p.angle=i*Math.PI/360;
    p.face=Math.cos(p.angle)<0?-1:1;
    p.flash=i%2?.1:0;
    p.aimDist=320;
    const pose=weaponPose(p);
    const dest={x:p.x+Math.cos(p.angle)*320,y:p.y+Math.sin(p.angle)*320};
    near((dest.x-pose.x)*Math.sin(pose.angle)-(dest.y-pose.y)*Math.cos(pose.angle),0);
    const stop=rayStop(pose,Math.cos(pose.angle),Math.sin(pose.angle));
    assert(stop.length>=0 && stop.end.x<=bounds.right+.001 && stop.end.y<=bounds.bottom+.001);
  }
}
console.log('OK • 3.600 direções com recuo e mira');
{
  const g=fresh();
  g.enterTunnel(true);
  pick(g,'width');
  assert.equal(g.player.special,'faisca');
  Object.assign(g.player,{x:panels[0].x,y:panels[0].y});
  tick(g,120);
  near(g.panels[0].charge,2);
  Object.assign(g.player,depot);
  tick(g,1);
  near(g.panels[0].charge,2);
  Object.assign(g.player,{x:panels[0].x,y:panels[0].y});
  tick(g,120);
  assert.equal(g.online,1);
  assert(!g.carrying);
  pick(g,'bounce');
  assert.equal(gridState(g.panels[0],4),'off');
  Object.assign(g.player,{x:panels[1].x,y:panels[1].y});
  g.service(5);
  assert.equal(g.online,1);
  Object.assign(g.player,depot);g.service(dt);
  assert(g.carrying);
  g.waveElapsed=2.3;
  assert.equal(gridState(g.panels[1],g.waveElapsed),'live');
  Object.assign(g.player,{x:621,y:365,invulnerable:0});
  g.spawn('arrastado',{x:621,y:323});
  g.electricity();
  assert.equal(g.player.hp,88);
  assert(g.enemies.at(-1).hp<=0);
  g.end(false);g.resetTunnel();
  assert.equal(g.online,0);assert.equal(g.score,0);
  assert.equal(g.player.width,0);
  pick(g,'bounce');
  tick(g,6000);
  assert.equal(g.mode,'lose');
}
console.log('OK • ativação parcial, célula, grade elétrica, derrota e reinício');
// A campanha nunca exige andar até uma porta entre as fases.
assert.deepEqual(Array.from(waveLevels),[1,4,6,8,10]);
assert.equal(lastWave,5);
assert(waveSeconds<35);
{
  const g=fresh();
  for(let wave=1;wave<=5;wave++){
    assert.equal(g.wave,wave);
    assert.equal(g.timer,waveSeconds);
    g.planArrivals();
    if(wave===2)assert(g.warnings.some(w=>w.type==='disparado'));
    if(wave===4)assert(g.warnings.some(w=>w.type==='brutamontes'));
    assert.equal(g.warnings.some(w=>w.type==='cobrador'),wave===5);
    g.warnings=[];g.waveElapsed=waveSeconds;
    g.spawn('arrastado',{x:660,y:365});
    if(wave===5){
      assert.equal(g.enemies[0].hp,63);
      assert(g.enemies[0].speed>=61+9*2.45);
    }
    tick(g);
    assert.equal(g.stage,1);
    g.enemies=[];tick(g);
    assert.equal(g.mode,'choice');
    if(wave===2)assert.deepEqual(Array.from(g.choices),['grave','faisca','leque','sismo']);
    if(wave<5)pick(g,wave===2?'sismo':g.choices[0]);
  }
  assert.equal(g.stage,2);assert.equal(g.reason,'arrival');
  assert.equal(g.player.special,'sismo');assert(g.carrying);
  assert.equal(g.player.width,1);
  assert.equal(g.player.maxHp,g.player.hp);
}
for(const h of survivors){
  const g=new Run(()=>{},randomSequence(7),h.id);
  const p=g.player;
  const bonus=h.hornBonus||0;
  assert.equal(hornCharges(p),2+bonus);
  if(h.id==='raul')assert.equal(bonus,2);
  if(['lia','nina'].includes(h.id))assert.equal(bonus,0);
  for(let j=0;j<bonus;j++)g.use('horn');
  assert.equal(p.charges,2);
  g.use('pulse');g.use('pulse');
  assert.equal(hornCharges(p),0);
  g.nextWave();
  assert.equal(hornCharges(p),2+bonus);
  g.use('pulse');g.use('pulse');
  g.signalTime=0;g.use('horn');
  assert.equal(g.signalTime>0,bonus>0);
  g.enterTunnel(true);
  g.choose(0);
  assert.equal(hornCharges(g.player),2+bonus);
  for(let j=0;j<2+bonus;j++)g.use('horn');
  Object.assign(g.player,panels[0]);g.service(5);
  assert.equal(hornCharges(g.player),2+bonus);
}
// A katana só atinge o arco curto. O último golpe pode girar, defender ou curar.
const nina=()=>new Run(()=>{},randomSequence(17),'nina');
{
  const g=nina(),p=g.player;
  assert(p.maxHp>2*heroHp('lia') && p.maxHp>heroHp('raul'));
  function heroHp(id){return survivors.find(h=>h.id===id).hp}
  g.changeWeapon('eco');assert.equal(p.weapon,'katana');
  for(const x of [675,775,558])g.spawn('arrastado',{x,y:p.y});
  aim(g,920,p.y);
  assert(g.enemies[0].hp<=0 && g.enemies[1].hp>0 && g.enemies[2].hp>0);
  assert.equal(beams(g).length,0);
  assert(g.effects.some(e=>e.kind==='cut'));
  g.finishWave();pick(g,'edge');
  g.finishWave();pick(g,'finisher');
  assert(!p.special);
  for(const reason of ['mod','upgrade','panel','arrival']){
    g.offer(reason);
    assert(g.choices.every(k=>!['width','bounce','pierce','faisca','grave','leque','sismo'].includes(k)));
  }
  g.enterTunnel();g.choose(0);
  assert.equal(g.player.technique,'finisher');
  g.resetTunnel();assert.equal(g.player.weapon,'katana');
}
// Corte Relâmpago. Cada pressionamento dispara um avanço, com um impacto
// por alvo e um remate independente se houver ataque durante a janela.
const dashInput={...idle,dash:true};
const dashSim=(g,params={})=>{tick(g,1,{...dashInput,...params});tick(g,9)};
for(const id of ['lia','raul']){
  const g=new Run(()=>{},randomSequence(17),id),p=g.player;
  const origin={x:p.x,y:p.y};
  dashSim(g);
  assert.equal(distance(p,origin),0);
  assert(!p.dash && !p.dashCD && !p.invulnerable);
}
{
  const g=nina(),p=g.player;
  g.delay=999;g.aim={x:1050,y:p.y};
  const start=p.x,charges=hornCharges(p);
  for(const [x,y] of [[651,353],[744,350],[730,434]]){
    g.spawn('brutamontes',{x,y});
    g.enemies.at(-1).speed=0;
  }
  const [a,b,c]=g.enemies;
  tick(g,1,dashInput);
  assert(p.dash && p.invulnerable && g.effects.some(e=>e.kind==='echoNina'));
  g.aim={x:p.x,y:50};
  tick(g,9);
  near(p.x-start,208);near(p.y,353);
  assert(!p.dash && p.landing && p.dashCD && !p.cross);
  near(p.hp,p.maxHp);
  near(a.maxHp-a.hp,weapons.katana.damage*p.power);
  near(b.maxHp-b.hp,weapons.katana.damage*p.power);
  near(c.hp,c.maxHp);
  near(hornCharges(p),charges);
  const landed=p.x;
  tick(g,1,dashInput);
  near(p.x,landed);assert(!p.dash);
  tick(g,140);
  assert(!p.dashCD && !p.landing && !p.invulnerable);
  tick(g,1,{...dashInput,x:-1});
  assert(p.dash && p.x<landed);
}
for(const at of [0,4,15]){
  const g=nina(),p=g.player;
  g.aim={x:1100,y:p.y};
  for(const [x,y] of [[798,353],[821,407],[934,353]]){
    g.spawn('brutamontes',{x,y});
    g.enemies.at(-1).speed=0;
  }
  const [a,b,c]=g.enemies;
  for(let i=0;i<19;i++)tick(g,1,{...idle,shoot:i===at,dash:i===0});
  assert(p.cross && !p.landing && !p.dash);
  assert.equal(g.effects.filter(e=>e.kind==='cross').length,1);
  assert(a.hp<=0 && g.kills===1);
  near(b.maxHp-b.hp,1.35*weapons.katana.damage*p.power);
  near(c.hp,c.maxHp);
  assert(!g.effects.some(e=>e.kind==='cut'));
  tick(g,23);tick(g,1,{...idle,shoot:true});
  assert(!p.cross && p.swing && p.combo===1);
}
{
  const g=nina(),p=g.player;
  p.x=405;p.y=245;
  g.spawn('arrastado',{x:532,y:245});
  dashSim(g,{x:1,shoot:true});
  assert(p.x>456 && p.x<=457 && inside(p,p.r));
  assert.equal(g.kills,0); // O alvo estaria no raio do X, atrás da pilastra.
  g.nextWave();assert(!p.dashCD && !p.cross);
  p.x=457;dashSim(g,{x:1});
  near(p.x,457);assert(!p.dashCD);
  dashSim(g,{y:1});near(p.x,457);near(p.y,453);
  g.nextWave();p.x=457;p.y=245;
  dashSim(g,{x:-1});assert(p.x>337 && p.x<338); // Parte da pilastra e para na bilheteria.
  g.nextWave();p.x=1160;p.y=351;
  dashSim(g,{x:1});near(p.x,bounds.right-p.r);
}
{
  const g=nina(),p=g.player;
  g.spawn('cobrador',{x:p.x+96,y:p.y});
  Object.assign(g.boss,{state:'dash',countdown:.8,heading:Math.PI});
  dashSim(g,{x:1});
  assert(p.x>g.boss.x && p.hp===p.maxHp);
  g.enterTunnel(true);
  assert(!g.player.dash && !g.player.dashCD);
  const pos={...g.player};
  tick(g,5,dashInput);near(distance(g.player,pos),0);
  g.choose(0);
  const q=g.player;
  q.x=335;q.y=375;q.invulnerable=0;g.waveElapsed=3.7;
  assert.equal(gridState(g.panels[0],g.waveElapsed),'live');
  dashSim(g,{x:1});
  assert(q.x>405 && q.hp===q.maxHp && q.dashCD);
  g.resetTunnel();assert(!g.player.dash && !g.player.dashCD && !g.player.landing);
}
{
  const g=nina();
  const rand=randomSequence(139);
  // Verificar os cantos e laterais inclusive nos quadros intermediários.
  for(const stage of [1,2]){
    if(stage===2){g.enterTunnel(true);g.choose(0)}
    const q=g.player;g.delay=9999;
    for(let i=0;i<720;i++){
      do{q.x=40+1200*rand();q.y=101+530*rand()}while(!inside(q,q.r));
      const a=i*Math.PI/360,x=Math.cos(a),y=Math.sin(a);
      q.dashCD=0;g.waveElapsed=0;
      const start={x:q.x,y:q.y};
      tick(g,1,{x,y,dash:true,shoot:i%4===0});
      for(let j=0;j<10;j++){
        assert(inside(q,q.r-1e-5) && clearLine(start,q,q.r-1e-5));
        assert(distance(start,q)<=208.0001);
        tick(g);
      }
      assert.equal(g.mode,'playing');
    }
  }
}
console.log('OK • dash, esquiva, acerto único, remate em X, recarga e 1.440 trajetórias nas duas fases');
for(const style of ['finisher','parry','harvest']){
  const g=nina(),p=g.player;
  upgrades[style].enable(p);
  p.hp-=10;
  g.spawn('arrastado',{x:p.x+(style==='finisher'?-60:60),y:p.y});
  p.combo=2;p.comboTime=.5;
  aim(g,1000,p.y);
  assert.equal(p.combo,3);
  assert.equal(g.kills,1);
  if(style==='parry')assert(p.invulnerable>0);
  if(style==='harvest')assert(p.hp>p.maxHp-10);
}
{
  const g=fresh(),p=g.player;
  p.weapon='grave';
  g.spawn('brutamontes',{x:p.x+295,y:p.y+35});
  g.spawn('brutamontes',{x:p.x+390,y:p.y});
  aim(g,1200,p.y);
  assert(g.enemies[0].hp===12 && g.enemies[0].stun>0 && g.enemies[0].x>p.x+295);
  assert.equal(g.enemies[1].hp,156);
  assert(p.fire.grave<.93);
}
{
  const g=fresh(),p=g.player;
  p.weapon='leque';
  g.spawn('brutamontes',{x:672,y:353});
  aim(g,1200,353);
  assert(g.enemies[0].hp<=0);
  assert.equal(g.effects.filter(e=>e.kind==='pellet').length,7);
}
{
  const g=fresh(),p=g.player;
  p.weapon='sismo';
  for(const y of [353,410,500])g.spawn('arrastado',{x:802,y});
  aim(g,1200,353);
  assert.equal(g.kills,0);
  for(let i=0;i<30;i++)g.flyOrbs(dt);
  assert.equal(g.orbs.length,0);assert.equal(g.kills,2);
  assert(g.effects.some(e=>e.kind==='blast'));
}
for(const key of ['grave','sismo','leque','katana']){
  const g=key==='katana'?nina():fresh();
  Object.assign(g.player,{weapon:key,x:534,y:240});
  g.spawn('arrastado',{x:455,y:240});
  aim(g,350,240);
  for(let i=0;i<80;i++)g.flyOrbs(dt);
  assert.equal(g.enemies[0].hp,36,'Obstáculo deve bloquear '+key);
  assert.equal(g.orbs.length,0);
}
for(const type of ['arrastado','disparado','brutamontes','cobrador']){
  const g=fresh();
  g.spawn(type,{x:801,y:352});
  const z=g.enemies[0],s=z.step;
  tick(g,8);assert(z.gait>0 && z.step!==s);
  const frozen=z.step;z.stun=1;tick(g,12);
  assert(z.step===frozen && z.gait===0);
}
console.log('OK • dificuldade, passagem automática, sirenes, katana, armas e infectados');
function campaign(seed,special,direct,order,heroId='lia',dash=false){
  let uses=0;
  const brawler=['alba','dandara'].includes(heroId),armed=heroId==='romeo';
  const g=new Run(()=>{},randomSequence(seed),heroId);
  if(direct===1)g.arcade=true;
  else if(direct)g.enterMission(direct===true?2:direct,true);
  let stage2Time=0,seenBoss=false;
  for(let i=0;i<730*60 && !['win','lose'].includes(g.mode);i++){
    if(g.mode==='choice'){
      const priority=[special,'finisher','edge','guard','sweep','heal','power','rate','drain','pierce','width','bounce','charge'];
      pick(g,priority.find(k=>g.choices.includes(k))||g.choices[0]);
    }
    const p=g.player;
    if(g.boss)seenBoss=true;
    if(g.stage===2){
      stage2Time+=dt;
      if(!direct)assert.equal(brawler||armed?p.primary:p.special||p.weapon,special);
    }
    const dest=g.mode==='exit'?missions[g.stage].map.wayOut:
      g.stage===2?(g.carrying?panels[order[g.online]]:depot):g.stage===3?(g.blockade||g.transport):g.stage===4?g.relay:null;
    const input={...idle};
    if(dest && distance(p,dest)>(g.stage===3&&g.mode==='playing'?(g.blockade?20:72):g.stage===4&&g.mode==='playing'?65:24)){
      const n=routeTo(p,dest);
      const a=Math.atan2(n.y-p.y,n.x-p.x);
      input.x=Math.cos(a);input.y=Math.sin(a);
    }
    // Saia da linha da investida e desvie a horda para um alto-falante.
    const boss=g.boss;
    if(g.stage===1 && g.mode==='playing' && boss && boss.hp>0){
      if(boss.state==='tell' && p.charges && boss.countdown<.2){
        g.aim={x:86,y:409};
        g.use('horn');
      }
      if(boss.state!=='walk' && distance(p,boss)<420){
        input.x=-Math.sin(boss.heading);
        input.y=Math.cos(boss.heading);
        if((p.y>425 && input.y>0) || (p.y<290 && input.y<0)){
          input.x*=-1;input.y*=-1;
        }
      }else if(distance(p,{x:612,y:353})>16){
        const n=routeTo(p,{x:612,y:353});
        const a=Math.atan2(n.y-p.y,n.x-p.x);
        input.x=Math.cos(a);input.y=Math.sin(a);
      }
    }
    const close=g.enemies.filter(z=>z.hp>0 && clearLine(p,z)).sort((a,b)=>distance(p,a)-distance(p,b))[0];
    if(close){
      if(g.stage>=3 && !g.blockade && g.mode==='playing' && (isBlade(p)||brawler) && distance(p,close)>(brawler?43:65) && distance(dest,close)<(g.stage===3?155:145)){
        const n=routeTo(p,close),a=Math.atan2(n.y-p.y,n.x-p.x);input.x=Math.cos(a);input.y=Math.sin(a);
      }
      if(!isBlade(p) && (!brawler || distance(p,close)<125) && !p.skillCD && g.mode==='playing')input.dash=true;
      if(isBlade(p) && !p.dashCD && !g.blockade && g.stage>=3 && distance(p,close)>75 && distance(p,close)<140){input.dash=true}
      g.aim={x:close.x,y:close.y};
      const next=armed?(distance(p,close)<120?'escopeta':'sub'):p.special && !p.fire[p.special] && (['sismo','faisca'].includes(p.special)||distance(p,close)<320)?p.special:p.primary;
      if(p.weapon!==next)g.changeWeapon(next);
      if(distance(p,close)<(isBlade(p)||brawler?32:58) && p.charges)g.use('pulse');
      input.shoot=true;
    }
    if(dash && !p.dashCD && g.mode==='playing'){
      if(g.stage===1 && close && distance(p,close)>110 && distance(p,close)<240)input.dash=true;
      if(g.stage===2 && dest && distance(p,routeTo(p,dest))>229)input.dash=true;
    }
    g.tick(dt,input);
    if(input.dash && p.dashCD>0)uses++;
    assert(inside(g.player,g.player.r-.01));
    for(const z of g.enemies)assert(inside(z,z.r-.01));
  }
  console.log(direct?'Atalho':'Campanha',g.player.hero.name,special,'•',g.mode,'• fase',g.stage,'• ondas concluídas',direct?0:g.wave,'• painéis',g.online||0,'• tempo no túnel',Math.round(stage2Time),'s • HP',g.player.hp,'• abates',g.kills);
  assert.equal(g.mode,'win');
  if(dash && !direct)assert(uses>2);
  if(!direct)assert(seenBoss && g.wave===5);
  if(direct)assert.equal(g.stage,direct===true?2:direct);else assert.equal(g.stage,4);
}
const kits={romeo:'pistola',alba:'espada',dandara:'luvas'};
for(const hero of Object.keys(kits)){
  campaign(17,kits[hero],false,[0,1,2],hero);
  for(const stage of [3,4])campaign(13+stage,kits[hero],stage,[0,1,2],hero);
}
campaign(4,'grave',false,[0,1,2]);
campaign(11,'faisca',false,[1,2,0]);
campaign(11,'faisca',false,[2,1,0],'raul');
campaign(4,'katana',false,[1,0,2],'nina');
campaign(9,'katana',false,[0,2,1],'nina',true);
campaign(6,'leque',false,[0,2,1],'lia');
campaign(8,'sismo',false,[1,2,0],'raul');
for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  campaign(16+order[0],'faisca',true,order);
}
for(const stage of [3,4])for(const hero of ['lia','raul','nina']){
  campaign(13+stage,hero==='nina'?'katana':'faisca',stage,[0,1,2],hero,hero==='nina');
}
for(const h of survivors.filter(h=>['brasa','iris','bento','caio'].includes(h.id))){
  campaign(11,h.primary,false,[1,2,0],h.id);
  for(const stage of [1,2,3,4])campaign(13+stage,h.primary,stage,[0,1,2],h.id);
}
console.log('OK • quatorze campanhas de quatro fases, seis ordens dos painéis e partidas no Arcade');

