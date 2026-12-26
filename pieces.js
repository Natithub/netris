'use strict';
// Shapes have independent silhouettes and colors. Each matrix rotates about its bounding box.
const SHAPES={
 tee: ['V',['111','010']],
 hook:['O',['001','111']],
 trio:['G',['111']],
 step:['P',['110','011']],
 square:['Y',['11','11']],
 pocket:['B',['101','111']],
 corner:['C',['11','10']],
 plus:['V',['010','111','010']],
 stair:['G',['100','110','011']],
 pair:['Y',['11']],
 bend:['B',['110','011','001']],
 peak:['O',['010','111']],
 house:['P',['110','111']],
 rod:['C',['11111']]
};
const COLOR={
 V:['#a47bff','#8956f3','#7241da'],B:['#668aff','#4671f7','#3256dd'],
 Y:['#ffda63','#ffc130','#efa21a'],P:['#ff839d','#fa587e','#e6436b'],
 O:['#ffac65','#ff8742','#eb6d2c'],G:['#48dfbc','#20c9a2','#0eac89'],
 C:['#5cd5fb','#2dbbf1','#16a0dc']
};
const COLS=10,ROWS=18;
const OPENING=[
 '........C.',
 'G.......CC',
 'GG.....YYC',
 'GBB...PYYO',
 'BBBV.PPPOO',
 'VVVVY.BBOO'
];
const design={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9.2 9.3a2.82 2.82 0 1 1 4.5 2.25C12.6 12.35 12 12.6 12 14 M12 17h.01',
 moon:'M20.8 14a9 9 0 0 1-10.9-10.9A9.05 9.05 0 1 0 20.8 14Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
 volume:'M11 4.5 6 9H3v6h3l5 4.5zM15 8.4a5.3 5.3 0 0 1 0 7.2M18 5.5a9.4 9.4 0 0 1 0 13',
 muted:'M11 4.5 6 9H3v6h3l5 4.5zM16 9.5 21 14.5M21 9.5 16 14.5',
 trophy:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a5 5 0 0 0 5 5M17 5h4v2a5 5 0 0 1-5 5M12 14v4M8 21h8M10 21l.5-3h3l.5 3',
 left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7', down:'M12 4v16m-7-7 7 7 7-7',
 drop:'M12 3v13m-6-6 6 6 6-6M5 21h14',close:'M5 5l14 14M19 5 5 19',
 play:'M5 4.6Q5 1.9 7.6 3.4L20 10.6Q22.3 12 20 13.4L7.6 20.6Q5 22.1 5 19.4Z',
 pause:'M5 4h5v16H5zM14 4h5v16h-5Z',
 restart:'M3.8 10a8.4 8.4 0 1 1 .6 6M3.8 4v6H10',
 rotate:'M20.5 9.5a8.5 8.5 0 1 0-.7 7M20.5 3.5v6h-6',
 layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
 bolt:'M13 2 4 14h7l-1 8 10-13h-8z',
 move:'M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4'
};
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
function icon(el,key){
 const full=key==='play'||key==='pause';
 el.dataset.i=key;el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(full?'currentColor':'none')+'" stroke="'+(full?'none':'currentColor')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+design[key]+'"/></svg>'
}
all('[data-i]').forEach(el=>icon(el,el.dataset.i));
function rounded(c,x,y,w,h,r){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function tile(c,k,x,y,s,ghost=false){
 const [upper,face,lip]=COLOR[k],g=Math.max(.85,s*.036),r=s*.178;
 x+=g;y+=g;const w=s-2*g;
 if(ghost){
  c.fillStyle=face+'22';rounded(c,x,y,w,w,r);
  c.lineWidth=Math.max(1.25,s*.045);c.strokeStyle=face+'99';
  c.beginPath();c.roundRect(x+c.lineWidth/2,y+c.lineWidth/2,w-c.lineWidth,w-c.lineWidth,r*.9);c.stroke();return
 }
 c.fillStyle=lip;rounded(c,x,y,w,w,r);
 const gradient=c.createLinearGradient(x,y,x+s*.28,y+w);
 gradient.addColorStop(0,upper);gradient.addColorStop(.85,face);
 c.fillStyle=gradient;rounded(c,x,y,w,w-s*.085,r);
 c.fillStyle='#ffffff3d';rounded(c,x+w*.12,y+w*.064,w*.76,Math.max(.75,w*.035),w*.03)
}
function canvasContext(el){
 const dpr=Math.min(devicePixelRatio||1,3),{width:w,height:h}=el.getBoundingClientRect();
 if(!w||!h)return null;
 const width=Math.round(w*dpr),height=Math.round(h*dpr);
 if(width!==el.width||height!==el.height){el.width=width;el.height=height}
 const c=el.getContext('2d');c.setTransform(width/w,0,0,height/h,0,0);c.clearRect(0,0,w,h);
 return {c,w,h}
}
function eachCell(a,fn){a.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')fn(x,y)}))}
function preview(canvas,id){
 const info=canvasContext(canvas);if(!info)return;
 const {c,w,h}=info,[k,m]=SHAPES[id],s=Math.min((w-4)/m[0].length,(h-5)/m.length,cell()*((canvas.id==='reserve')?.85:.74));
 const x=(w-s*m[0].length)*.5,y=(h-s*m.length)*.5;
 eachCell(m,(a,b)=>tile(c,k,x+s*a,y+s*b,s))
}
const field=$('#field'),reserve=$('#reserve'),previews=all('.previews canvas');
const cell=()=>field.getBoundingClientRect().width/COLS;
function paintBoard(){
 const data=canvasContext(field);if(!data)return;
 const {c,w,h}=data,s=w/COLS;
 c.scale(1,h/(s*ROWS));
 const theme=getComputedStyle(document.documentElement);
 c.fillStyle=theme.getPropertyValue('--grid');rounded(c,0,0,w,s*ROWS,s*.27);
 c.fillStyle=theme.getPropertyValue('--panel');rounded(c,1,1,w-2,s*ROWS-2,s*.246);
 c.strokeStyle=theme.getPropertyValue('--grid');c.lineWidth=1;c.beginPath();
 for(let x=1;x<COLS;x++){c.moveTo(s*x,0);c.lineTo(s*x,s*ROWS)}
 for(let y=1;y<ROWS;y++){c.moveTo(0,s*y);c.lineTo(w,s*y)}
 c.stroke();
 board.forEach((row,y)=>row.forEach((k,x)=>{if(k)tile(c,k,x*s,y*s,s)}));
 if(mode==='over'||!piece)return;
 const key=SHAPES[piece.id][0];
 const floor=landing();
 if(floor!==piece.y)eachCell(piece.m,(x,y)=>tile(c,key,(x+piece.x)*s,(y+floor)*s,s,true));
 eachCell(piece.m,(x,y)=>tile(c,key,(x+piece.x)*s,(y+piece.y)*s,s))
}
function paintAll(){
 paintBoard();preview(reserve,held);
 previews.forEach((canvas,i)=>preview(canvas,queue[i]));
}
const badge=document.createElement('canvas');badge.width=badge.height=64;
const bc=badge.getContext('2d');['#897bff','#ff9463','#534aea','#7165ff'].forEach((col,i)=>{bc.fillStyle=col;rounded(bc,2+i%2*32,2+Math.floor(i/2)*32,28,28,7)});
const fav=document.createElement('link');fav.rel='icon';fav.href=badge.toDataURL();document.head.append(fav);
