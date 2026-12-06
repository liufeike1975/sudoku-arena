const $=id=>document.getElementById(id);
const N=9, box=3;
let puzzle=[],solution=[],values=[],notes=[],given=[],selected=-1,history=[],noteMode=false,seconds=0,tick=null,mistakes=0,finished=false,thermos=[],skyClues=null;
const targets={easy:40,medium:34,hard:29,expert:25,contest:22,legend:19,god:17};
const tips={
 classic:["普通數獨攻略","先找單一候選數與唯一位置；再用區塊與行列交互排除。"],
 diagonal:["對角線數獨攻略","除了一般行、列、宮，兩條主對角線也各自不能重複 1–9。先找對角線上的唯一候選數。"],
 sky:["摩天樓數獨攻略","外側數字代表從該方向看得到的樓房數。較高的數字會遮住後方較矮的數字；先利用 1、2、8、9 等強線索限制排列。"],
 thermo:["溫度計數獨攻略","每支溫度計由球泡端往尖端必須嚴格遞增。球泡端較小、末端較大，可先排除不可能的候選數。"]
};
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function valid(g,r,c,n,variant){
 for(let i=0;i<9;i++)if(g[r][i]===n||g[i][c]===n)return false;
 let br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3;
 for(let y=br;y<br+3;y++)for(let x=bc;x<bc+3;x++)if(g[y][x]===n)return false;
 if(variant==='diagonal'&&r===c)for(let i=0;i<9;i++)if(g[i][i]===n)return false;
 if(variant==='diagonal'&&r+c===8)for(let i=0;i<9;i++)if(g[i][8-i]===n)return false;
 return true;
}
function fillGrid(g,variant){
 let best=null,opts=null;
 for(let r=0;r<9;r++)for(let c=0;c<9;c++)if(!g[r][c]){
  let a=shuffle([1,2,3,4,5,6,7,8,9]).filter(n=>valid(g,r,c,n,variant));
  if(!opts||a.length<opts.length){best=[r,c];opts=a}if(a.length===0)return false;
 }
 if(!best)return true;
 let [r,c]=best;for(let n of opts){g[r][c]=n;if(fillGrid(g,variant))return true;g[r][c]=0}return false;
}
function makeSky(sol){let out={top:[],bottom:[],left:[],right:[]};const vis=a=>{let m=0,k=0;for(let n of a)if(n>m){m=n;k++}return k};
 for(let i=0;i<9;i++){out.top.push(vis(sol.map(row=>row[i])));out.bottom.push(vis(sol.map(row=>row[i]).reverse()));out.left.push(vis(sol[i]));out.right.push(vis([...sol[i]].reverse()))}return out}
function makeThermos(sol){
 let paths=[];let cells=shuffle(Array.from({length:81},(_,i)=>i));
 for(let start of cells){if(paths.length>=7)break;let path=[start],r=Math.floor(start/9),c=start%9;
  while(path.length<5){let opts=[];for(let [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){let y=r+dr,x=c+dc;if(y>=0&&y<9&&x>=0&&x<9){let id=y*9+x;if(!path.includes(id)&&sol[y][x]>sol[Math.floor(path[path.length-1]/9)][path[path.length-1]%9])opts.push(id)}}if(!opts.length)break;let next=shuffle(opts)[0];path.push(next);r=Math.floor(next/9);c=next%9}
  if(path.length>=3&&!paths.some(p=>p.some(x=>path.includes(x))))paths.push(path);
 }return paths;
}
function generate(){
 clearInterval(tick);seconds=0;mistakes=0;finished=false;history=[];selected=-1;noteMode=false;$('noteBtn').classList.remove('primary');
 const variant=$('variant').value,diff=$('difficulty').value;
 let g=Array.from({length:9},()=>Array(9).fill(0));
 // Standard Sudoku uses a randomized valid pattern; diagonal uses constraint solver.
 if(variant==='diagonal'){if(!fillGrid(g,'diagonal')){alert('產生題目失敗，請再試一次');return}}
 else {let nums=shuffle([1,2,3,4,5,6,7,8,9]),rows=shuffle([0,1,2]),cols=shuffle([0,1,2]),rperm=shuffle([0,1,2]),cperm=shuffle([0,1,2]);for(let r=0;r<9;r++)for(let c=0;c<9;c++)g[r][c]=nums[(r*3+Math.floor(r/3)+c)%9];let old=g.map(x=>x.slice());for(let r=0;r<9;r++)for(let c=0;c<9;c++){let rr=rows[Math.floor(r/3)]*3+rperm[r%3],cc=cols[Math.floor(c/3)]*3+cperm[c%3];g[rr][cc]=old[r][c]} }
 solution=g.map(x=>x.slice());skyClues=variant==='sky'?makeSky(solution):null;thermos=variant==='thermo'?makeThermos(solution):[];
 puzzle=solution.map(x=>x.slice());let remove=81-targets[diff];for(let id of shuffle(Array.from({length:81},(_,i)=>i)).slice(0,remove))puzzle[Math.floor(id/9)][id%9]=0;
 values=puzzle.flat();given=values.map(Boolean);notes=Array.from({length:81},()=>[]);startClock();render();saveState();
}
function startClock(){clearInterval(tick);tick=setInterval(()=>{if(!finished){seconds++;$('timer').textContent=fmt(seconds)}},1000)}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function render(){
 const board=$('board');board.innerHTML='';
 let counts=Array(10).fill(0);values.forEach(v=>{if(v)counts[v]++});
 for(let id=0;id<81;id++){let r=Math.floor(id/9),c=id%9,el=document.createElement('div');el.className='cell';if(given[id])el.classList.add('given');if(id===selected)el.classList.add('selected');if(selected>=0&&values[selected]&&values[id]===values[selected])el.classList.add('same');if(selected>=0&&(Math.floor(selected/9)===r||selected%9===c||Math.floor(selected/27)===Math.floor(id/27)&&Math.floor(selected%9/3)===Math.floor(c/3)))el.classList.add('peer');
  let v=values[id];if(v){el.innerHTML='<span class="v">'+v+'</span>';if(!given[id]&&solution.flat()[id]!==v)el.classList.add('conflict')}
  else {let ns=notes[id];if(ns.length){let d=document.createElement('div');d.className='notes';for(let n=1;n<=9;n++){let s=document.createElement('span');s.textContent=ns.includes(n)?n:'';d.appendChild(s)}el.appendChild(d)}}
  el.addEventListener('click',()=>{selected=id;render()});board.appendChild(el)
 }
 drawDecor();
 $('keypad').innerHTML='';for(let n=1;n<=9;n++){let b=document.createElement('button');b.textContent=n;if(counts[n]>=9)b.className='hidden-key';b.addEventListener('click',()=>input(n));$('keypad').appendChild(b)}
 let filled=values.filter(Boolean).length;$('progress').textContent=`已填 ${filled} / 81`;$('mistakes').textContent=`錯誤 ${mistakes}`;
 $('tipTitle').textContent=tips[$('variant').value][0];$('tipText').textContent=tips[$('variant').value][1];
}
function drawDecor(){
 ['topClues','bottomClues','leftClues','rightClues'].forEach(id=>$(id).innerHTML='');
 if($('variant').value==='sky'&&skyClues){for(let [id,key] of [['topClues','top'],['bottomClues','bottom'],['leftClues','left'],['rightClues','right']])skyClues[key].forEach(n=>{let s=document.createElement('span');s.textContent=n;$(id).appendChild(s)})}
 if($('variant').value==='thermo'&&thermos.length){let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','thermo');svg.setAttribute('viewBox','0 0 900 900');for(let path of thermos){let pts=path.map(id=>`${(id%9+.5)*100},${(Math.floor(id/9)+.5)*100}`).join(' ');let pl=document.createElementNS(svg.namespaceURI,'polyline');pl.setAttribute('points',pts);pl.setAttribute('fill','none');pl.setAttribute('stroke','#9baec0');pl.setAttribute('stroke-width','24');pl.setAttribute('stroke-linecap','round');pl.setAttribute('stroke-linejoin','round');svg.appendChild(pl);let [x,y]=pts.split(' ')[0].split(',');let circle=document.createElementNS(svg.namespaceURI,'circle');circle.setAttribute('cx',x);circle.setAttribute('cy',y);circle.setAttribute('r','39');circle.setAttribute('fill','#9baec0');svg.appendChild(circle)}$('board').appendChild(svg)}
}
function snapshot(){history.push({values:[...values],notes:notes.map(a=>[...a])});if(history.length>100)history.shift()}
function input(n){if(selected<0||given[selected]||finished)return;let count=values.filter(v=>v===n).length;if(count>=9&&!noteMode)return;snapshot();if(noteMode){let a=notes[selected];notes[selected]=a.includes(n)?a.filter(x=>x!==n):[...a,n].sort();}else{values[selected]=n;notes[selected]=[]}render();saveState()}
function erase(){if(selected<0||given[selected]||finished)return;snapshot();values[selected]=0;notes[selected]=[];render();saveState()}
function undo(){let h=history.pop();if(!h)return;values=h.values;notes=h.notes;render();saveState()}
function check(){if(finished)return;let wrong=0;for(let i=0;i<81;i++)if(values[i]&&values[i]!==solution.flat()[i])wrong++;mistakes+=wrong;if(wrong){toast(`目前有 ${wrong} 格與解答不同`);render();return}if(values.every(Boolean)){finished=true;clearInterval(tick);recordResult();toast('恭喜完成！成績已保存');}else toast('目前已填數字都正確，繼續加油！');render()}
function hint(){if(selected<0||given[selected]||finished){toast('請先選擇一個空格');return}snapshot();values[selected]=solution.flat()[selected];notes[selected]=[];render();saveState();toast('已填入此格正確答案')}
function showSolution(){values=[...solution.flat()];notes=Array.from({length:81},()=>[]);finished=true;clearInterval(tick);render();toast('已顯示解答')}
function restart(){values=[...puzzle.flat()];notes=Array.from({length:81},()=>[]);history=[];selected=-1;mistakes=0;finished=false;seconds=0;$('timer').textContent='00:00';startClock();render();saveState()}
function toast(s){let t=$('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)}
function recordResult(){let all=JSON.parse(localStorage.getItem('sudokuResults')||'[]');all.unshift({date:new Date().toLocaleString(),variant:$('variant').value,difficulty:$('difficulty').value,time:seconds,mistakes});localStorage.setItem('sudokuResults',JSON.stringify(all.slice(0,300)))}
function showStats(){let a=JSON.parse(localStorage.getItem('sudokuResults')||'[]');if(!a.length){alert('目前還沒有完成紀錄');return}alert('最近完成紀錄：\\n'+a.slice(0,12).map(x=>`${x.date}｜${x.variant}｜${x.difficulty}｜${fmt(x.time)}｜錯誤 ${x.mistakes}`).join('\\n'))}
function saveState(){try{localStorage.setItem('sudokuCurrent',JSON.stringify({puzzle,solution,values,notes,given,variant:$('variant').value,difficulty:$('difficulty').value,seconds,mistakes,skyClues,thermos}))}catch(e){}}
function loadState(){try{let s=JSON.parse(localStorage.getItem('sudokuCurrent')||'null');if(!s)return false;({puzzle,solution,values,notes,given,seconds,mistakes,skyClues,thermos}=s);$('variant').value=s.variant;$('difficulty').value=s.difficulty;startClock();render();return true}catch(e){return false}}
$('newBtn').onclick=generate;$('variant').onchange=generate;$('difficulty').onchange=generate;$('noteBtn').onclick=()=>{noteMode=!noteMode;$('noteBtn').classList.toggle('primary',noteMode);toast(noteMode?'筆記模式開啟':'筆記模式關閉')};$('eraseBtn').onclick=erase;$('undoBtn').onclick=undo;$('hintBtn').onclick=hint;$('checkBtn').onclick=check;$('solutionBtn').onclick=showSolution;$('restartBtn').onclick=restart;$('statsBtn').onclick=showStats;
document.addEventListener('keydown',e=>{if(e.key>='1'&&e.key<='9')input(+e.key);if(e.key==='Backspace'||e.key==='Delete')erase();if(e.key==='ArrowRight'&&selected>=0){selected=Math.min(80,selected+1);render()}});
if(!loadState())generate();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
