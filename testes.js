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
vm.runInNewContext(source+'\nObject.assign(globalThis,{Run,survivors,legPose,walkBob,randomSequence,upgrades,distance,inside,clearLine,routeTo,bounds,terminal,tunnel,gridState,panels,depot,weaponPose,rayStop});',api);
const {Run,survivors,legPose,walkBob,randomSequence,upgrades,distance,inside,clearLine,routeTo,bounds,terminal,tunnel,gridState,panels,depot,weaponPose,rayStop}=api;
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
// Compare os números da interface com o desempenho real de cada sobrevivente.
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
  g.spawn('brutamontes',{x:800,y:p.y});
  const enemy=g.enemies[0],hp=enemy.hp;
  aim(g,880,p.y);
  near(hp-enemy.hp,20*h.damage/100);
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
for(const weapon of ['eco','grave','faisca']){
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
console.log('OK • 2.160 direções com recuo e mira');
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
function campaign(seed,special,direct,order,heroId='lia'){
  const g=new Run(()=>{},randomSequence(seed),heroId);
  if(direct)g.enterTunnel(true);
  let stage2Time=0,seenBoss=false;
  for(let i=0;i<730*60 && !['win','lose'].includes(g.mode);i++){
    if(g.mode==='choice'){
      const priority=[special,'heal','power','rate','drain','pierce','width','bounce','charge'];
      pick(g,priority.find(k=>g.choices.includes(k))||g.choices[0]);
    }
    const p=g.player;
    if(g.boss)seenBoss=true;
    if(g.stage===2){
      stage2Time+=dt;
      if(!direct)assert.equal(p.special,special);
    }
    const dest=g.mode==='exit'?(g.stage===1?terminal:tunnel).wayOut:
      g.stage===2?(g.carrying?panels[order[g.online]]:depot):null;
    const input={...idle};
    if(dest && distance(p,dest)>24){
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
      g.aim={x:close.x,y:close.y};
      const next=p.special && !p.fire[p.special] && (p.special==='faisca'||distance(p,close)<226)?p.special:'eco';
      if(p.weapon!==next)g.changeWeapon(next);
      if(distance(p,close)<58 && p.charges)g.use('pulse');
      input.shoot=true;
    }
    g.tick(dt,input);
    assert(inside(g.player,g.player.r-.01));
    for(const z of g.enemies)assert(inside(z,z.r-.01));
  }
  console.log(direct?'Atalho':'Campanha',g.player.hero.name,special,'•',g.mode,'• fase',g.stage,'• ondas concluídas',direct?0:g.wave,'• painéis',g.online,'• tempo no túnel',Math.round(stage2Time),'s • HP',g.player.hp,'• abates',g.kills);
  assert.equal(g.mode,'win');
  if(!direct)assert(seenBoss && g.wave===13);
  assert.equal(g.online,3);
}
campaign(4,'grave',false,[0,1,2]);
campaign(11,'faisca',false,[1,2,0]);
campaign(11,'faisca',false,[2,1,0],'raul');
campaign(4,'grave',false,[1,0,2],'nina');
for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  campaign(16+order[0],'faisca',true,order);
}
console.log('OK • quatro campanhas, seis ordens de ativação e fuga pelo portão');
