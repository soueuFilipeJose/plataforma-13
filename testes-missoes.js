const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const script=html.split('<script>\n')[1].split('</script>')[0];
const ctx={console,Math,localStorage:{getItem(){return null},setItem(){}},matchMedia:()=>({matches:false}),document:{getElementById:()=>({getContext:()=>({}),style:{}}),createElement:()=>({getContext:()=>({})})},performance:{now:()=>0}};
vm.createContext(ctx);vm.runInContext(script,ctx);
const code=`
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const idle={x:0,y:0,shoot:false,dash:false};
const make=(hero,stage,arcade=true)=>{const r=new Run(()=>{},randomSequence(13),hero);r.arcade=arcade;if(stage>1)r.enterMission(stage,arcade);if(r.mode==='choice')r.choose(0);return r};
for(const hero of ['lia','raul','nina','romeo','alba','dandara']){
 const r=make(hero,1),p=r.player;
 r.enemies=[];r.aim={x:p.x+140,y:p.y};r.spawn('arrastado',{x:p.x+110,y:p.y});
 const before=r.enemies[0].hp;r.skill(p,{x:1,y:0,shoot:false});
 if(hero==='lia'){check(p.boost>0&&p.skillCD===12,'Lia boost');r.shoot();check(r.enemies[0].hp<before,'Lia damage');check(p.fire.eco<weapons.eco.cooldown,'Lia cooldown');}
 if(hero==='raul'){check(r.turret&&p.skillCD===15,'Raul deploy');r.tickSkill(.28);check(r.enemies[0].hp<before,'turret hit');check(hornCharges(p)===4,'Raul sirens');}
 if(hero==='nina'){check(p.dash&&p.dashCD===blink.cooldown,'Nina existing dash');}
}
// Os disparos bloqueados pela cadência não contam para a terceira batida.
{
 const r=make('lia',1),p=r.player;
 p.x=590;p.y=355;p.angle=0;r.aim={x:980,y:p.y};r.skill(p,idle);
 r.spawn('brutamontes',{x:p.x,y:p.y+80});
 const z=r.enemies[0],hp=z.hp,y=z.y;
 r.shoot();r.shoot();check(p.beat===1&&z.hp===hp,'Lia conta apenas disparos reais');
 p.fire.eco=0;r.shoot();check(p.beat===2&&z.hp===hp,'segunda batida');
 p.fire.eco=0;r.shoot();check(!p.beat&&z.hp<hp&&z.stun>0&&z.y>y,'terceira batida empurra e atordoa');
 r.tickSkill(4.6);r.skill(p,idle);check(!p.boost&&p.skillCD>0,'fim da amplificação e recarga');
 r.tickSkill(7.4);r.skill(p,idle);check(p.boost>0,'Lia pode reativar');
}
for(const hero of ['lia','raul']){
 const r=make(hero,1),p=r.player;
 p.x=443;p.y=245;p.angle=Math.PI/2;r.aim={x:610,y:245};
 r.spawn('brutamontes',{x:541,y:245});const z=r.enemies[0],hp=z.hp;
 r.skill(p,idle);
 if(hero==='lia'){p.beat=2;r.shoot()}
 else {check(r.turret.x<473 && clearLine(p,r.turret),'torreta antes da pilastra');r.tickSkill(.3)}
 check(z.hp===hp && !z.stun,hero+' respeita pilastra');
}
{
 const r=make('raul',1),p=r.player;
 r.aim={x:p.x+190,y:p.y};r.skill(p,idle);
 const gun=r.turret,charges=p.charges;
 r.spawn('brutamontes',{x:p.x+150,y:p.y});r.tickSkill(.23);
 const normal=gun.fire;
 r.use('horn');r.tickSkill(.1);
 check(gun.hot&&gun.fire>.1&&gun.fire<normal&&p.sirens===1&&p.charges===charges,'turbo com sirene extra');
 r.signalTime=0;r.tickSkill(.2);check(!gun.hot&&gun.fire===normal,'fim do turbo');
 r.tickSkill(9);r.skill(p,idle);check(!r.turret && p.skillCD>0,'fim da torreta e recarga');
}
{
 const r=make('lia',3),p=r.player,v=r.transport;
 v.x=329;p.x=340;p.y=v.y;r.missionObjective(.1);
 const lock=r.blockade;check(lock.id==='A'&&!lock.open,'primeira cancela');
 r.missionObjective(4);check(!lock.charge&&v.x===330,'caminhão espera o painel');
 p.x=lock.x;p.y=lock.y;r.missionObjective(.75);
 p.x=v.x;p.y=v.y;r.missionObjective(3);
 check(lock.charge===.75&&v.x===330&&!lock.open,'carga parcial preservada');
 p.x=lock.x;p.y=lock.y;r.missionObjective(1.25);r.missionObjective(2);
 check(lock.open&&!r.blockade&&v.x===330,'cancela abre em dois segundos e veículo espera');
 p.x=v.x;p.y=v.y;r.missionObjective(.2);check(v.x>330,'escolta retomada');
}
// A sniper sorteia uma vez por alvo atingido. Os valores na fronteira são determinísticos.
for(const value of [0,.849999,.85,.9999]){
 const r=make('romeo',1),p=r.player;
 r.changeWeapon('escopeta');r.skill(p,idle);
 check(p.weapon==='sniper' && p.rounds===6 && !specialReady(p),'seis projéteis');
 r.tickSkill(30);r.skill(p,idle);r.changeWeapon('sub');
 check(p.weapon==='sniper' && p.rounds===6,'sem recarga ou troca durante o especial');
 r.spawn('cobrador',{x:p.x+115,y:p.y});
 const z=r.boss;z.stun=1;z.hp=80;
 r.random=()=>value;r.shoot();r.shoot();
 check(p.rounds===5 && (z.hp<=0)===(value<.85),'limiar de execução e bloqueio por cadência');
 r.enemies=[];
 for(let i=0;i<5;i++){p.fire.sniper=0;r.shoot()}
 check(p.rounds===0 && p.weapon==='escopeta' && !specialReady(p),'erros consomem munição e restauram a arma anterior');
 r.tickSkill(techniques.romeo.cooldown);
 check(specialReady(p),'recarga após o sexto tiro');
 r.changeWeapon();check(p.weapon==='pistola','troca por toque');
 r.changeWeapon('eco');check(p.weapon==='pistola','Romeo só usa armas de fogo');
}
for(const id of ['romeo','alba','dandara']){
 const r=make(id,1),p=r.player;
 p.x=459;p.y=245;p.angle=0;r.aim={x:580,y:245};
 r.spawn('brutamontes',{x:523,y:245});
 const z=r.enemies[0],hp=z.hp;
 r.skill(p,idle);r.shoot();
 check(z.hp===hp && !z.stun,'pilastra bloqueia '+id);
 r.wave=2;r.finishWave();
 check(r.reason==='upgrade' && r.choices.length===3 && r.choices.every(k=>!weapons[k]&&!rayMods.includes(k)),'melhorias por personagem');
 r.choose(0);
 check(!p.aura && !p.rounds && p.weapon===p.primary,'sem efeito residual entre ondas');
 for(const stage of [2,3,4]){
  const a=make(id,stage),u=a.player;
  check(!u.special && u.weapon===u.primary,'equipamento Arcade de '+id);
  a.skill(u,idle);a.shoot();if(stage===2)a.resetTunnel();else a.resetMission();
  check(!a.player.rounds&&!a.player.aura&&a.player.weapon===u.primary,'restauração de equipamento');
 }
}
{
 const r=make('romeo',1),p=r.player;
 for(const k of firearms){
  r.changeWeapon(k);r.enemies=[];r.spawn('brutamontes',{x:p.x+100,y:p.y});
  r.shoot();check(r.enemies[0].hp<r.enemies[0].maxHp && p.fire[k]>0,'disparo de '+k);
 }
 r.enemies=[];r.changeWeapon('pistola');p.fire.pistola=0;
 r.spawn('brutamontes',{x:p.x+70,y:p.y});r.spawn('brutamontes',{x:p.x+127,y:p.y});
 upgrades.magnum.enable(p);r.shoot();check(r.enemies.every(z=>z.hp<z.maxHp),'alto calibre');
}
{
 const r=make('alba',1),p=r.player;
 r.spawn('brutamontes',{x:p.x-90,y:p.y});const z=r.enemies[0];
 r.shoot();check(z.hp===z.maxHp,'ângulo normal do espadão');
 r.skill(p,idle);check(p.invulnerable===4 && z.stun>0,'Bastião');
 r.shoot();check(z.hp<=0,'corte circular');
}
{
 const r=make('dandara',1),p=r.player;
 r.spawn('brutamontes',{x:p.x+55,y:p.y});
 const z=r.enemies[0];z.hp=1000;
 r.skill(p,idle);upgrades.footwork.enable(p);p.invulnerable=0;
 for(let i=1;i<=4;i++){
  p.fire.luvas=0;r.shoot();
  check(p.combo===i && p.fire.luvas===weapons.luvas.cooldown/2,'sequência de boxe');
 }
 check(z.stun>0 && p.invulnerable>0 && z.x>p.x+55,'uppercut e jogo de pernas');
}
const combinations=[];
for(const hero of ['lia','raul','nina','romeo','alba','dandara']){
 for(let stage=1;stage<=4;stage++){
  const r=make(hero,stage);check(r.stage===stage && r.arcade,'arcade start');
  if(stage===1){r.wave=lastWave;r.finishWave();check(r.mode==='win','arcade 1 independent');}
  if(stage===2){r.panels.forEach(x=>{x.active=true;x.charge=panelTime});r.mode='exit';r.player.x=wayOut.x;r.player.y=wayOut.y;r.tick(1/60,idle);check(r.mode==='win','arcade 2 independent')}
  if(stage===3){
   const p=r.player; r.delay=1e6;
   p.x=1000;p.y=100;const x=r.transport.x;r.missionObjective(1);check(r.transport.x===x,'escort stops alone');
   for(let i=0;i<1500 && r.mode!=='exit';i++){
    if(r.mode==='choice')r.choose(0);
    const goal=r.blockade||r.transport;p.x=goal.x;p.y=goal.y;
    r.missionObjective(1/30);
   }
   check(r.mode==='exit' && r.cargoIndex===4 && r.barriers.every(b=>b.open),'escort completes');
   p.x=wayOut.x;p.y=wayOut.y;r.tick(1/60,idle);check(r.mode==='win','arcade 3 independent');
  }
  if(stage===4){
   const p=r.player;
   p.x=100;p.y=100;r.missionObjective(1);check(r.uploaded===0,'relay pauses outside');
   p.x=r.relay.x;p.y=r.relay.y;for(let i=0;i<1000;i++){if(r.mode==='choice')r.choose(0);if(r.mode==='exit')break;r.missionObjective(.05);}
   check(r.uploaded>=relayTime-1e-6 && r.bossCalled && r.mode!=='exit','relay needs boss');
   r.spawn('cobrador',{x:1050,y:353});r.boss.hp=0;
   r.missionObjective(.1);check(r.mode==='exit','relay boss defeated');
   p.x=wayOut.x;p.y=wayOut.y;r.tick(1/60,idle);check(r.mode==='win','arcade 4 independent');
  }
  combinations.push(hero+' '+stage);
 }
}
for(const hero of ['lia','raul','nina','romeo','alba','dandara']){
 const r=make(hero,1,false);
 r.score=12345;r.player.power=2;r.wave=lastWave;r.finishWave();
 check(r.stage===2&&!r.arcade && r.player.power===2 && r.score>12345,'campaign 1 to 2');
 r.choose(0);r.mode='exit';r.player.x=wayOut.x;r.player.y=wayOut.y;r.tick(1/60,idle);
 check(r.stage===3&&!r.arcade && r.player.power===2,'campaign 2 to 3');
 r.choose(0);r.mode='exit';r.player.x=wayOut.x;r.player.y=wayOut.y;r.tick(1/60,idle);
 check(r.stage===4&&!r.arcade && r.player.power===2,'campaign 3 to 4');
 r.choose(0);r.mode='exit';r.player.x=wayOut.x;r.player.y=wayOut.y;r.tick(1/60,idle);check(r.mode==='win','campaign 4 victory');
}
for(const [stage,key] of [[3,'transport'],[4,'relay']]){
 const r=make('raul',stage);r[key].hp=0;r.missionObjective(.1);check(r.mode==='lose','objective failure');r.resetMission();check(r[key].hp===r[key].maxHp&&r.stage===stage && r.player.hero.id==='raul','checkpoint retry');
}
for(const [stage,key] of [[3,'transport'],[4,'relay']]){
 const r=make('lia',stage),v=r[key];
 r.player.x=1150;r.player.y=360;
 r.spawn('brutamontes',{x:v.x+28,y:v.y});const z=r.enemies[0];
 const hp=v.hp;r.moveEnemy(z,1/60);check(v.hp<hp,'infectado danifica objetivo');
 const after=v.hp;r.moveEnemy(z,1/60);check(v.hp===after,'objetivo respeita intervalo de dano');
}
console.log('ARCADE: '+combinations.join(', '));
console.log('OK • seis especiais, transições de campanha, derrota e reinício');
`;
vm.runInContext(code,ctx);
