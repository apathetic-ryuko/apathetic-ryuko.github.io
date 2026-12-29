const Modnar = (() => {
  const cells = Array.from({length:36}, (_,i)=>i);
  const start = "X" + "-".repeat(34) + "O";
  const distance = (a,b) => Math.max(Math.abs(a%6-b%6), Math.abs(Math.floor(a/6)-Math.floor(b/6)));
  const near = cells.map(i=>cells.filter(j=>distance(i,j)===1));
  const other = p=>p==="X"?"O":"X";
  const over = b=>!b.includes("-") || !b.includes("X") || !b.includes("O");
  const count = (b,p)=>b.split(p).length-1;
  function targets(b,f) {
    const free=cells.filter(i=>b[i]==="-");
    const radius=Math.max(2,Math.min(...free.map(i=>distance(i,f))));
    return free.filter(i=>distance(i,f)<=radius);
  }
  function play(b,f,t) {
    const next=[...b];
    if(distance(f,t)>1) next[f]="-";
    next[t]=b[f];
    for(const i of near[t]) if(b[i]===other(b[f])) next[i]=b[f];
    return next.join("");
  }

  // Pascal array[x,y] is contiguous along y. Preserve the linear edge reads
  // and repeated NW test in the twelve patterns at CS:4CDB.
  const patterns=[[-6,-1,-7],[6,-1,5],[-6,1,-5],[6,1,7],
    [6,7,1],[6,5,-1],[-6,-5,1],[-6,-7,-1],
    [1,7,6],[1,-5,-6],[-1,-7,-6],[-1,5,6]];
  const transpose=i=>i%6*6+Math.floor(i/6);
  function classicScore(b,f,t) {
    if(near[f].filter(i=>b[i]==="O").length>=5) return 0;
    let score=Number(distance(f,t)===1), friends=0;
    for(const i of cells) {
      if(b[i]==="O" && near[t].includes(i)) friends++;
      // The DOS loop awards this bonus on every iteration while the count is five.
      if(friends===5) score+=3;
      if(b[i]==="X" && near[t].includes(i)) score++;
    }
    const at=d=>{
      const i=transpose(t)+d;
      return i<0||i>=36 ? undefined : b[transpose(i)];
    };
    const occupied=d=>at(d)==="X"||at(d)==="O";
    // CS:5664 uses the finished scan counters (6,6), not the candidate coordinates.
    if(t===35 && score>2 && patterns.some(([a,c,d])=>occupied(a)&&occupied(c)&&(at(-7)==="-"||at(d)==="-"))) score-=3;
    return score;
  }
  function best(list,score) {
    let high=-Infinity, choices=[];
    for(const item of list) {
      const n=score(item);
      if(n>high){ high=n; choices=[]; }
      if(n===high) choices.push(item);
    }
    return choices;
  }
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function classic(b) {
    const sources=cells.filter(i=>b[i]==="O").map(f=>{
      const moves=best(targets(b,f),t=>classicScore(b,f,t));
      return {f,moves,score:classicScore(b,f,moves[0])};
    });
    return best(sources,s=>s.score);
  }

  // Web modes. Equivalent clones lead to the same position.
  function moves(b,p) {
    const seen=new Set(), result=[];
    for(const f of cells) if(b[f]===p) for(const t of targets(b,f)) {
      if(distance(f,t)===1) {
        if(seen.has(t)) continue;
        seen.add(t);
      }
      const gain=Number(distance(f,t)===1)+2*near[t].filter(i=>b[i]===other(p)).length;
      result.push({f,t,gain});
    }
    return result.sort((a,b)=>b.gain-a.gain);
  }
  function search(b,p,depth,alpha,beta) {
    const diff=count(b,p)-count(b,other(p));
    if(over(b)) return Math.sign(diff)*1000+diff;
    if(!depth) return diff;
    for(const {f,t} of moves(b,p)) {
      alpha=Math.max(alpha,-search(play(b,f,t),other(p),depth-1,-beta,-alpha));
      if(alpha>=beta) break;
    }
    return alpha;
  }
  function choose(b,mode) {
    if(over(b)) return null;
    if(mode==="classic") {
      const {f,moves}=pick(classic(b));
      return {f,t:pick(moves)};
    }
    let value=-Infinity, choice;
    for(const move of moves(b,"O")) {
      const score=-search(play(b,move.f,move.t),"X",mode==="deep"?2:1,-Infinity,-value);
      if(score>value){ value=score; choice=move; }
    }
    return choice;
  }
  return {start,cells,distance,other,over,count,targets,play,classic,choose};
})();
if(typeof module!=="undefined") module.exports=Modnar;

