'use strict';
let board,queue,bag,held,piece,used,score,lines,streak,mode='ready',elapsed=0,grounded=0,resets=0,last=0,frame=0;
const get=(k,fallback)=>{try{return localStorage.getItem('netris.'+k)??localStorage.getItem('forma.'+k)??fallback}catch{return fallback}};
const save=(k,v)=>{try{localStorage.setItem('netris.'+k,String(v))}catch{}};
const RULES={
 endless:{name:'Endless',icon:'infinity',height:6,hint:'Keep clearing lines to beat your high score.',key:'record',interval:930,lock:490,levelLines:8},
 sprint:{name:'Sprint',icon:'timer',height:2,hint:'Clear 20 lines as fast as you can.',key:'fastest20',interval:930,lock:490,levelLines:8},
 hard:{name:'Hard',icon:'fire',height:8,hint:'Start two rows higher at double speed.',key:'hardRecord',interval:465,lock:275,levelLines:5}
};
let rule=Object.hasOwn(RULES,get('mode',''))?get('mode','endless'):'endless';
let runMs=0,won=false,pendingRule=null;
const sprint=()=>rule==='sprint';
const timeString=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+Math.floor(ms%1000/100);
let best=0,recordAtStart=0,muted=get('muted','0')==='1',dark=get('theme','light')==='dark',audio;
const guide=$('#guide'),confirmBox=$('#confirm'),play=$('#play'),hold=$('#hold'),resume=$('#resume'),restart=$('#restart'),shade=$('#shade');
const fmt=n=>n.toLocaleString('en-US'),level=()=>1+Math.floor(lines/RULES[rule].levelLines),delay=()=>Math.max(rule==="hard"?50:100,RULES[rule].interval*Math.pow(.84,level()-1));
function effects(type){
 if(muted||!window.AudioContext)return;
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const [from,to,len,volume]={lock:[140,55,.085,.115],rotate:[500,700,.055,.035],move:[270,180,.038,.019],clear:[550,1500,.22,.085],swap:[320,640,.11,.055],start:[410,675,.12,.05],end:[290,70,.36,.065]}[type];
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';
  osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+len);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+len);
 }catch{}
}
function preferences(){
 const theme=$('#theme'),sound=$('#sound');
 document.documentElement.classList.toggle('dark',dark);
 document.querySelector('meta[name="theme-color"]').content=dark?'#151622':'#eff1f7';
 icon(theme.firstElementChild,dark?'sun':'moon');icon(sound.firstElementChild,muted?'muted':'volume');
 theme.title=dark?'Light mode':'Dark mode';theme.setAttribute('aria-label',theme.title);
 sound.title=muted?'Enable sound':'Mute sound';sound.setAttribute('aria-label',sound.title);
}
$('#theme').onclick=()=>{dark=!dark;save('theme',dark?'dark':'light');preferences();paintAll()};
$('#sound').onclick=()=>{muted=!muted;save('muted',muted?'1':'0');preferences();effects('move')};
function shuffle(items){
 for(let i=items.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [items[i],items[j]]=[items[j],items[i]]
 }
 return items
}
function drawPiece(){
 if(!bag.length)bag=shuffle(Object.keys(SHAPES));
 return bag.pop()
}
function refill(){
 while(queue.length<4)queue.push(drawPiece())
}
const empty=()=>Array(COLS).fill(null);
function openingBoard(height,first){
 // Keep a reachable gap for the first piece, with a new location each game.
 const m=SHAPES[first][1],width=m[0].length;
 const start=Math.floor(Math.random()*(COLS-width+1));
 const heights=Array(COLS).fill(0);
 eachCell(m,(x,y)=>{heights[start+x]=m.length-1-y});
 // Grow the sides in short steps, keeping the mode's exact peak height.
 const columns=shuffle(Array.from({length:COLS},(_,x)=>x)
  .filter(x=>x<start||x>=start+width));
 const low=height===2?1:height===6?2:3;
 for(const x of columns)heights[x]=low+Math.floor(Math.random()*(height-low+1));
 heights[columns[0]]=height;
 for(let i=1;i<columns.length;i++){
  const x=columns[i];
  const neighbor=[x-1,x+1].find(n=>columns.indexOf(n)>=0&&columns.indexOf(n)<i);
  if(neighbor!==undefined)heights[x]=Math.max(low,Math.min(height,heights[neighbor]+Math.floor(Math.random()*5)-2))
 }
 // Fill connected groups instead of giving every square an independent color.
 const rows=Array.from({length:ROWS},empty);
 const free=(x,y)=>x>=0&&x<COLS&&y<ROWS&&y>=ROWS-heights[x]&&!rows[y][x];
 let colors=[];
 for(let y=ROWS-1;y>=ROWS-height;y--)for(let x=0;x<COLS;x++){
  if(!free(x,y))continue;
  if(!colors.length)colors=shuffle(Object.keys(COLOR));
  const color=colors.pop(),frontier=[[x,y]],size=3+Math.floor(Math.random()*3);
  let count=0;
  while(frontier.length&&count<size){
   const [u,v]=frontier.splice(Math.floor(Math.random()*frontier.length),1)[0];
   if(!free(u,v))continue;
   rows[v][u]=color;count++;
   frontier.push([u+1,v],[u-1,v],[u,v-1],[u,v+1])
  }
 }
 return rows
}
function reset(){
 const {height,icon:symbol,hint}=RULES[rule];
 bag=[];queue=[];
 const first=drawPiece();
 held=drawPiece();refill();
 icon($('#modeIcon'),symbol);
 $('#modeHint').textContent=hint;
 board=openingBoard(height,first);
 runMs=0;won=false;
 best=Number(get(RULES[rule].key,'0'))||0;
 document.body.dataset.rule=rule;
 all('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rule===rule)));
 $('#scoreLabel').textContent=sprint()?'Time':'Score';
 used=false;
 score=lines=streak=0;recordAtStart=best;
 $('#callout').classList.remove('show');
 spawn(first,rule==='hard'?2:3);setMode('ready');paintAll()
}
function fits(m,x,y){
 let ok=true;eachCell(m,(a,b)=>{let u=a+x,v=b+y;if(u<0||u>=COLS||v>=ROWS||(v>=0&&board[v][u]))ok=false});
 return ok
}
function spawn(id,y=0){
 const m=SHAPES[id][1],x=Math.floor((COLS-m[0].length)/2);
 elapsed=grounded=resets=0;
 piece={id,x,y,m};
 if(!fits(m,x,y)){piece=null;finish()}
}
function landing(){
 let y=piece.y;while(fits(piece.m,piece.x,y+1))y++;return y
}
function counters(){
 if(!sprint()&&score>best){best=score;save(RULES[rule].key,best)}
 $('#score').textContent=sprint()?timeString(runMs):fmt(score);
 $('#best').textContent=sprint()?(best?timeString(best):'–'):fmt(best);
 $('#lines').textContent=sprint()?Math.min(20,lines)+'/20':fmt(lines);
 $('#level').textContent=fmt(level());
 const goal=sprint()?20:RULES[rule].levelLines,progress=sprint()?Math.min(20,lines):lines%goal;
 const track=$('#track');
 track.setAttribute('aria-label',sprint()?'Lines cleared':'Lines toward next level');
 track.setAttribute('aria-valuenow',progress);
 track.setAttribute('aria-valuemax',goal);
 track.style.setProperty('--steps',goal);track.firstElementChild.style.width=(progress/goal*100)+'%';
 $('#score').style.fontSize=sprint()?'':score>=100000?'clamp(17px,3.4vmin,36px)':score>=10000?'clamp(18px,4.2vmin,44px)':'';
 hold.disabled=used||mode==='paused'||mode==='over';
 hold.title=used?'Place this piece before swapping again':'Swap with reserve (C)'
}
let calloutId;
function announce(text){
 const el=$('#callout');el.textContent=text;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
 clearTimeout(calloutId);calloutId=setTimeout(()=>el.classList.remove('show'),1280)
}
function finish(){setMode('over');effects('end')}
function lock(){
 const k=SHAPES[piece.id][0];let out=false;
 eachCell(piece.m,(a,b)=>{const y=b+piece.y;if(y<0)out=true;else board[y][a+piece.x]=k});
 if(out){finish();return}
 const remains=board.filter(r=>!r.every(Boolean)),cleared=ROWS-remains.length;
 const oldLevel=level();score+=5;
 if(cleared){
  streak++;const bonus=(cleared*cleared*90+cleared*30+(streak-1)*45)*oldLevel;
  score+=bonus;lines+=cleared;board=[...Array.from({length:cleared},empty),...remains];
  announce(sprint()?(20-lines===1?'1 line left':Math.max(0,20-lines)+' lines left'):level()>oldLevel?'Level '+level():streak>1?streak+' in a row  +'+fmt(bonus):'+'+fmt(bonus));
  effects('clear')
 }else{streak=0;effects('lock')}
 if(sprint()&&lines>=20){
  won=true;piece=null;
  if(!best||runMs<best){best=runMs;save(RULES[rule].key,best)}
  setMode('over');return
 }
 used=false;const next=queue.shift();refill();counters();spawn(next);paintAll()
}
function transform(x,y,m){
 if(!fits(m,x,y))return false;
 if(grounded>0&&resets<10){grounded=0;resets++}
 Object.assign(piece,{x,y,m});return true
}
function rotate(direction){
 const {x,y,m}=piece;
 const r=[...m[0]].map((_,i)=>m.map(row=>row[i]).reverse().join(''));
 if(direction<0){r.reverse();r.forEach((row,i)=>r[i]=[...row].reverse().join(''))}
 const focus=(m[0].length-m.length)/2;
 const cx=x+Math.trunc(focus),cy=Math.max(0,y-Math.trunc(focus));
 for(const [a,b] of [[0,0],[1,0],[-1,0],[0,-1],[0,1],[2,0],[-2,0],[0,-2],[1,-1],[-1,-1],[0,-3],[0,-4]]){
  if(transform(cx+a,cy+b,r)){effects('rotate');return}
 }
}
function go(action){
 if(activeDialog)return;
 if(mode==='ready')setMode('playing');
 if(mode!=='playing')return;
 const {x,y,m}=piece;
 if(action==='hold'){
  if(used)return;
  used=true;const next=held;held=piece.id;
  spawn(next);counters();effects('swap');paintAll();return
 }
 if(action==='left'||action==='right'){
  if(transform(x+(action==='left'?-1:1),y,m))effects('move')
 }else if(action==='rotate'||action==='back')rotate(action==='back'?-1:1);
 else if(action==='down'){
  if(fits(m,x,y+1)){piece.y++;score++;elapsed=0;grounded=0;counters()}
 }else if(action==='drop'){
  const dest=landing();score+=2*(dest-y);piece.y=dest;lock();return
 }
 paintBoard()
}
let repeatTimer,repeatInterval,repeating;
function stopRepeat(){clearTimeout(repeatTimer);clearInterval(repeatInterval);repeating=null}
function press(key){
 stopRepeat();go(key);
 if(mode==='playing'&&['left','right','down'].includes(key)){
  repeating=key;repeatTimer=setTimeout(()=>{go(key);repeatInterval=setInterval(()=>go(key),key==='down'?45:83)},key==='down'?90:190)
 }
}
function tick(now){
 if(mode!=='playing')return;
 const passed=Math.max(0,now-last);
 let dt=Math.min(110,passed);last=now;
 if(sprint()){
  const before=Math.floor(runMs/100);runMs+=passed;
  if(Math.floor(runMs/100)!==before)$('#score').textContent=timeString(runMs)
 }
 elapsed+=dt;
 if(!fits(piece.m,piece.x,piece.y+1)){
  grounded+=dt;
  if(grounded>=RULES[rule].lock)lock()
 }else if(elapsed>=delay()){
  elapsed-=delay();piece.y++;grounded=0;paintBoard()
 }
 if(mode==='playing')frame=requestAnimationFrame(tick)
}
function setMode(which){
 cancelAnimationFrame(frame);stopRepeat();mode=which;
 document.body.dataset.mode=which;
 const over=which==='over',paused=which==='paused',running=which==='playing';
 shade.hidden=!over&&!paused;restart.hidden=which==='ready'||over;
 const label=paused?'Resume':over?'Play again':running?'Pause':'Play '+RULES[rule].name;
 play.querySelector('span').textContent=label;play.setAttribute('aria-label',label);play.title=label;
 icon(play.firstElementChild,running?'pause':'play');
 if(over||paused){
  $('#callout').classList.remove('show');
  const personalBest=sprint()?won&&(!recordAtStart||runMs<recordAtStart):score>recordAtStart;
  $('#stateTitle').textContent=over?(personalBest?'New best!':won?'Sprint complete':'Game over'):'Paused';
  $('#result').textContent=sprint()?timeString(runMs)+' · '+Math.min(lines,20)+'/20 lines':'Score '+fmt(score);resume.querySelector('span').textContent=over?'Play again':'Resume';
  icon($('#pauseIcon i'),over?'trophy':'pause');
 }
 if(running){last=performance.now();frame=requestAnimationFrame(tick)}
 counters();paintBoard()
}
function playToggle(){
 if(mode==='playing'){setMode('paused');return}
 if(mode==='over')reset();
 setMode('playing');effects('start')
}
let activeDialog=null,previous;
function dialogOpen(el){
 if(activeDialog)return;
 previous=mode;if(mode==='playing')setMode('paused');
 if(el===confirmBox){
  $('#confirm-title').textContent=pendingRule?'Switch to '+RULES[pendingRule].name+'?':'Restart game?';
  $('#yes').textContent=pendingRule?'Switch mode':'Restart'
 }
 activeDialog=el;el.showModal()
}
function dialogClose(resetRun=false){
 if(!activeDialog)return;
 activeDialog.close();activeDialog=null;
 const target=pendingRule;pendingRule=null;
 if(resetRun&&target){chooseRule(target)}
 else if(resetRun){reset();playToggle()}
 else if(previous==='playing'&&document.hasFocus())setMode('playing')
}
for(const el of [guide,confirmBox]){
 el.oncancel=e=>{e.preventDefault();dialogClose()};
 el.onclick=e=>{if(e.target===el){
   const r=el.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialogClose()
 }}
}
function chooseRule(next){
 rule=next;save('mode',rule);reset()
}
all('.modes button').forEach(b=>b.onclick=()=>{
 const next=b.dataset.rule;
 if(next===rule)return;
 if(mode==='playing'||mode==='paused'){pendingRule=next;dialogOpen(confirmBox)}
 else chooseRule(next)
});
all('[data-close]').forEach(b=>b.onclick=()=>dialogClose());
$('#help').onclick=()=>dialogOpen(guide);restart.onclick=()=>dialogOpen(confirmBox);$('#yes').onclick=()=>dialogClose(true);
play.onclick=resume.onclick=playToggle;hold.onclick=()=>go('hold');
const keys={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rotate',KeyZ:'back',KeyX:'rotate',KeyC:'hold',Space:'drop',KeyA:'left',KeyD:'right',KeyW:'rotate',KeyS:'down'};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||activeDialog)return;
 if(e.code==='KeyP'||e.code==='Escape'){
  if(!e.repeat&&(mode==='playing'||mode==='paused'))playToggle();
  return
 }
 if(e.code==='Space'&&e.target.closest('button')&&e.target.matches(':focus-visible')&&mode!=='playing'&&!e.target.closest('.modes'))return;
 if(e.code==='Enter'&&e.target===document.body&&!e.repeat){playToggle();return}
 const key=keys[e.code];if(!key)return;e.preventDefault();if(e.repeat)return;
 if(mode==='paused'||mode==='over'){if(key==='drop')playToggle();return}
 press(key)
});
document.addEventListener('keyup',e=>{if(keys[e.code]===repeating)stopRepeat()});
function autoPause(){stopRepeat();gesture=null;if(mode==='playing')setMode('paused')}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
all('.pad button').forEach(b=>{
 b.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.move)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=stopRepeat;
 b.onclick=e=>{if(e.detail===0)go(b.dataset.move)}
});
let gesture=null;
field.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||activeDialog)return;
 field.setPointerCapture(e.pointerId);gesture={x:e.clientX,initialY:e.clientY,y:e.clientY,at:performance.now(),s:cell()*.9,drag:false}
};
field.onpointermove=e=>{
 const g=gesture;if(!g||!e.isPrimary)return;
 const dx=e.clientX-g.x;let n=Math.trunc(dx/g.s);
 if(n){
  g.x+=n*g.s;g.drag=true;
  for(let i=0;i<Math.min(COLS,Math.abs(n));i++)go(n<0?'left':'right')
 }
 if(performance.now()-g.at>=190){
  const down=Math.floor((e.clientY-g.y)/g.s);
  if(down>=1){
   g.drag=true;g.y+=down*g.s;
   for(let i=0;i<Math.min(down,ROWS);i++)go('down')
  }
 }
};
field.onpointerup=e=>{
 const g=gesture;if(!g||!e.isPrimary)return;gesture=null;
 const dy=e.clientY-g.initialY;
 if(dy>g.s*1.75&&performance.now()-g.at<300)go('drop');
 else if(!g.drag&&Math.abs(dy)<g.s*.65)go('rotate')
};
field.onpointercancel=()=>gesture=null;
preferences();reset();
new ResizeObserver(paintAll).observe(field);
document.fonts.ready.then(paintAll);
