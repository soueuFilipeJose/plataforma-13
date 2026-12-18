const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const script=html.split('<script>\n')[1].split('</script>')[0];
const ctx={console,Math,localStorage:{getItem(){return null},setItem(){}},matchMedia:()=>({matches:false}),document:{getElementById:()=>({getContext:()=>({}),style:{}}),createElement:()=>({getContext:()=>({})})},performance:{now:()=>0}};
vm.createContext(ctx);vm.runInContext(script,ctx);
const code=`
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const idle={x:0,y:0,shoot:false,dash:false};
const make=(hero,stage,arcade=true)=>{const r=new Run(()=>{},randomSequence(13),hero);r.arcade=arcade;if(stage>1)r.enterMission(stage,arcade);if(r.mode==='choice')r.choose(0);return r};
for(const hero of ['lia','raul','nina']){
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
const combinations=[];
for(const hero of ['lia','raul','nina']){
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
for(const hero of ['lia','raul','nina']){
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
console.log('3 skills, 3 campaign transitions, objective failure + retry passed');
`;
vm.runInContext(code,ctx);
