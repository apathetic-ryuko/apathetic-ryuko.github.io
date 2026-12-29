(() => {
  const M=Modnar, $=id=>document.getElementById(id);
  const key="modnar.v1", mode=$("mode");
  let history=[], selected=null, cursor=0, keyboard=false, timer;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved && Array.isArray(saved.history) && saved.history.every(h=>/^[XO-]{36}$/.test(h.board))) {
      history=saved.history;
      mode.value=saved.mode;
    }
  } catch {}
  const design=$("design");
  try { if(localStorage.getItem("modnar.design")==="ASCII") design.value="ASCII"; } catch {}
  const ascii=()=>design.value==="ASCII";
  design.onchange=()=>{
    try { localStorage.setItem("modnar.design",design.value); } catch {}
    render();
    design.blur();
  };
  const board=()=>history.at(-1)?.board || M.start;
  const player=()=>history.length%2?"O":"X";
  const cpu=()=>player()==="O" && mode.value!=="local";
  const coord=i=>"ABCDEF"[i%6]+(1+Math.floor(i/6));
  const buttons=M.cells.map(i=>{
    const button=document.createElement("button");
    button.onclick=()=>{keyboard=false;select(i)};
    $("board").append(button);
    return button;
  });
  function render() {
    const b=board(), p=player(), done=M.over(b);
    document.body.classList.toggle("ascii",ascii());
    const valid=selected===null?[]:M.targets(b,selected);
    const x=M.count(b,"X"),o=M.count(b,"O");
    $("nameX").textContent=mode.value==="local"?"Игрок 1":"Вы";
    $("nameO").textContent=mode.value==="local"?"Игрок 2":mode.selectedOptions[0].text.split(" ·")[0];
    for(const side of ["X","O"]) {
      $(side).classList.toggle("active",!done && side===p);
      $(side).querySelector("strong").textContent=String(M.count(b,side)).padStart(2,"0");
    }
    buttons.forEach((button,i)=>{
      const target=valid.includes(i);
      const style=target?(M.distance(selected,i)===1?"copy":"jump"):b[i]==="-"?"empty":b[i];
      button.className=[style,selected===i?"selected":"",keyboard&&cursor===i?"cursor":"",history.at(-1)?.t===i?"last":""].join(" ");
      button.textContent=target?"*":b[i];
      if(ascii() && keyboard && cursor===i && selected!==i && !done && !cpu()) {
        button.textContent=p.toLowerCase();
        button.classList.add("pointer"+p);
      }
      button.setAttribute("aria-label",coord(i)+" "+({copy:"копия",jump:"прыжок",empty:"свободно"}[style]||b[i]));
      button.setAttribute("aria-pressed",String(i===selected));
      button.tabIndex=i===cursor?0:-1;
    });
    $("turn").textContent="Ходов "+history.length;
    $("status").textContent=done?(x===o?"Ничья":"Победа "+(x>o?"X":"O")):cpu()?"O думает…":"Ход "+p;
    $("status").className=done?"":p;
    $("log").textContent=history.slice(-3).map(h=>h.p+"   "+coord(h.f)+" → "+coord(h.t)+"   +"+h.gain).join("\n")||"Начало партии";
    $("hint").innerHTML=done?"Партия завершена · "+x+" / "+o:cpu()?"Ход компьютера…":selected===null?
      "Выберите фишку "+p:'<span class="copy">* Копия</span> &nbsp; <span class="jump">* Прыжок</span> &nbsp; Esc — сброс';
    if(ascii() && selected!==null) $("hint").textContent="* Выберите клетку для хода";
    $("undo").disabled=!history.length;
  }
  function update() {
    clearTimeout(timer);
    selected=null;
    cursor=board().indexOf(player());
    if(cursor<0) cursor=0;
    try {
      localStorage.setItem(key,JSON.stringify({history,mode:mode.value}));
      $("saveState").textContent="✓ Автосохранение";
    } catch { $("saveState").textContent="Без сохранения"; }
    render();
    if(cpu() && !M.over(board())) timer=setTimeout(()=>{
      const {f,t}=M.choose(board(),mode.value);
      move(f,t);
    },520);
  }
  function move(f,t) {
    const b=board(), next=M.play(b,f,t),p=player();
    history.push({board:next,f,t,p,gain:M.count(next,p)-M.count(b,p)});
    update();
  }
  function select(i) {
    const b=board();
    if(cpu()||M.over(b)) return;
    cursor=i;
    if(b[i]===player()) selected=selected===i?null:i;
    else if(selected!==null && M.targets(b,selected).includes(i)) return move(selected,i);
    render();
  }
  mode.onchange=update;
  $("undo").onclick=()=>{
    history.pop();
    if(cpu()) history.pop();
    update();
  };
  $("help").onclick=()=>$("rules").showModal();
  $("new").onclick=()=>{
    if(history.length&&!M.over(board())) $("restart").showModal();
    else {history=[]; update();}
  };
  $("restart").onclose=()=>{
    if($("restart").returnValue==="yes"){history=[];update();}
    $("restart").returnValue="";
  };
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
    1:[-1,1],2:[0,1],3:[1,1],4:[-1,0],6:[1,0],7:[-1,-1],8:[0,-1],9:[1,-1]};
  document.addEventListener("keydown",e=>{
    if(document.querySelector("dialog[open]")||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==="SELECT") return;
    if(e.key==="Escape"){selected=null;keyboard=false;render();return;}
    if(cpu()||M.over(board())) return;
    const delta=directions[e.key];
    if(delta) {
      const clamp=n=>Math.min(5,Math.max(0,n));
      cursor=clamp(cursor%6+delta[0])+6*clamp(Math.floor(cursor/6)+delta[1]);
    } else if(["Enter","5"," "].includes(e.key)) {
      if(e.target.tagName==="BUTTON"&&!$("board").contains(e.target)) return;
      if(e.repeat) return;
      select(cursor);
    } else return;
    e.preventDefault();
    keyboard=true;
    render();
    buttons[cursor].focus({preventScroll:true});
  });
  update();
})();

