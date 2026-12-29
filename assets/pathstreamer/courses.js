'use strict';

// Coordinates in the course definitions are measured up from the start.
const Courses = (() => {
    const width = 540, height = 2634, base = height - 42;
    const tau = Math.PI * 2;
    const stages = [
        {name:'Костяной лог', color:'#ffae23', cols:5, rows:7, road:51, bend:.49, jitter:12, length:17, kinds:['skull']},
        {name:'Часовой завод',color:'#ff713d',cols:7, rows:8, road:43, bend:.14, jitter:0, length:23, kinds:['saw']},
        {name:'Бездна',color:'#56e0db',cols:5, rows:8, road:44, bend:.49, jitter:14, length:21, kinds:['mine']},
        {name:'Звездопад',color:'#ffd256',cols:7, rows:8, road:38, bend:.24, jitter:5, length:24, kinds:['fall']},
        {name:'Чёрная корона',color:'#ff525f',cols:7, rows:9, road:36, bend:.42, jitter:8, length:29,
            kinds:['skull','mine','fall','saw']}
    ];

    // Keep the hand-drawn approach and its spiral through the first checkpoint.
    const opening = `M270 -50 V48 C270 140 94 78 94 202
        C94 316 435 208 435 354 C435 484 75 366 75 564
        C75 696 279 712 327 608 C363 527 228 474 190 556
        Q174 605 236 601
        M75 564 C75 752 412 639 412 770 V792`;

    // Original 1-bit sprites from concept art.bmp, in top-to-bottom order.
    const skulls = [
        [
            '.......#......',
            '....#######...',
            '..##########..',
            '..###########.',
            '.###.###.####.',
            '.#############',
            '##############',
            '.##.#####..###',
            '.##...###.####',
            '..####....###.',
            '..###########.',
            '....#######...',
        ],
        [
            '........#.........',
            '....##########....',
            '...############...',
            '..##############..',
            '.################.',
            '#####..###..######',
            '#####..###..######',
            '##################',
            '########.#########',
            '########.#########',
            '#######...########',
            '##################',
            '##################',
            '.#####.##.#..####.',
            '..##..........##..',
            '...###.##.#.###...',
            '....##.##.#.##....',
            '....##.##.#.##....',
            '....##.##.#.##....',
            '....##.##.#.##....',
        ],
        [
            '.......#.......',
            '....########...',
            '...##########..',
            '..############.',
            '.####.###.#####',
            '.##############',
            '.##############',
            '###############',
            '.##############',
            '.###..#.#.#.###',
            '.##.##.#.#.####',
            '..############.',
            '...##########..',
            '....########...',
        ],
        [
            '.....##.....',
            '..###.####..',
            '.#.#.#.#.##.',
            '.##.#.#.#.#.',
            '##.#.#.#.#.#',
            '#.#.#.#.#.##',
            '##.#.#.#.#.#',
            '.##.#.#.#.#.',
            '.#.#.#.#.##.',
            '..###.####..',
            '.....##.....',
        ],
    ].map(makeSkull);

    function makeSkull(rows) {
        const w=rows[0].length, h=rows.length;
        const sprite=document.createElement('canvas');
        sprite.width=w+2;
        sprite.height=h+2;
        const g=sprite.getContext('2d');
        const spans=[];
        // White backing only shows outside the white road, keeping black
        // sprites visible while they approach. It never counts as a hit.
        g.fillStyle='white';
        rows.forEach((row,y)=>{
            for(const match of row.matchAll(/#+/g)){
                const x=match.index, len=match[0].length;
                g.fillRect(x,y,len+2,3);
                spans.push([x-w/2,x+len-w/2,y-h/2]);
            }
        });
        g.fillStyle='black';
        for(const [a,b,y] of spans)g.fillRect(a+w/2+1,y+h/2+1,b-a,1);
        return {sprite,spans,extent:Math.hypot(w,h)/2};
    }

    // Sweep the ball in sprite space against runs of black pixels.
    function hitsSkull(skull,x,y,vx,vy,r) {
        const rr=r*r, speed2=vx*vx+vy*vy;
        for(const [left,right,top] of skull.spans){
            const bottom=top+1;
            const dx=Math.max(left-x,0,x-right);
            const dy=Math.max(top-y,0,y-bottom);
            if(dx*dx+dy*dy<=rr)return true;
            const ex=Math.max(left-x-vx,0,x+vx-right);
            const ey=Math.max(top-y-vy,0,y+vy-bottom);
            if(ex*ex+ey*ey<=rr)return true;
            if(!speed2)continue;
            for(const cx of [left,right]){
                for(const cy of [top,bottom]){
                    const t=((cx-x)*vx+(cy-y)*vy)/speed2;
                    if(t>0 && t<1 && (x+t*vx-cx)**2+(y+t*vy-cy)**2<=rr)return true;
                }
            }
        }
        return false;
    }

    function shuffled(list, rnd) {
        const copy=list.slice();
        for(let i=copy.length-1;i>0;i--){
            const j=Math.floor(rnd()*(i+1));
            [copy[i],copy[j]]=[copy[j],copy[i]];
        }
        return copy;
    }

    // Sample complete, non-intersecting walks. Prefer switchbacks, but
    // never require descending more than half of the 640px viewport.
    function mainWalk(start,goal,target,rnd) {
        let best, bestCost=Infinity;
        for(let trial=0;trial<64;trial++){
            const stack=[], seen=new Set();
            function search(node) {
                stack.push(node);
                seen.add(node);
                if(node===goal)return true;
                for(const next of shuffled(node.links,rnd)){
                    if(!seen.has(next) && search(next))return true;
                }
                stack.pop();
                return false;
            }
            search(start);
            let peak=0, drop=0, turns=0;
            for(let i=0;i<stack.length;i++){
                peak=Math.max(peak,stack[i].h);
                drop=Math.max(drop,peak-stack[i].h);
                if(i>1 && stack[i].col!==stack[i-2].col && stack[i].row!==stack[i-2].row)turns++;
            }
            if(drop>310)continue;
            const cost=Math.abs(stack.length-target)+Math.max(0,100-drop)/40-turns*.14;
            if(cost<bestCost){bestCost=cost;best=stack;}
        }
        if(best)return best;
        // A monotone fallback is possible for every pair of gates.
        const path=[start];
        while(path.at(-1)!==goal){
            const node=path.at(-1);
            path.push(node.links.find(n=>node.row<goal.row ?
                n.row>node.row && n.col===node.col : n.row===goal.row && Math.abs(n.col-goal.col)<Math.abs(node.col-goal.col)));
        }
        return path;
    }

    function curve(points,bend) {
        const path=new Path2D();
        path.moveTo(points[0].x,points[0].h);
        for(let i=1;i<points.length-1;i++){
            const a=points[i-1], b=points[i], c=points[i+1];
            path.lineTo(b.x+(a.x-b.x)*bend,b.h+(a.h-b.h)*bend);
            path.quadraticCurveTo(b.x,b.h,b.x+(c.x-b.x)*bend,b.h+(c.h-b.h)*bend);
        }
        const end=points.at(-1);
        path.lineTo(end.x,end.h);
        return path;
    }

    function buildLayout(index,rnd) {
        const stage=stages[index];
        const {cols, rows, road, bend, jitter}=stage;
        const routes=[], obstacles=[], gates=[];
        const colX=c=>54+c*(width-108)/(cols-1);
        const middle=(cols-1)/2;
        const add=(path,size)=>routes.push({path,size});
        let skullIndex=0;
        const order=shuffled([0,1,2,3],rnd);
        function trap(x,h,dx,dy,flyer=false){
            const kinds = Math.abs(dy)<.65 ? stage.kinds.filter(k=>k!=='fall') : stage.kinds;
            if(!flyer && !kinds.length)return false;
            const kind=flyer?'skull':kinds[Math.floor(rnd()*kinds.length)];
            const range=kind==='skull'?road*.7+rnd()*9:road*.88+rnd()*14;
            const enemy={kind,x,y:base-h,dx:dx*range,dy:dy*range,
                offset:rnd()*4,period:3.55-index*.2+rnd()*.65};
            if(kind==='skull'){
                enemy.variant=order[skullIndex++ % order.length];
                enemy.bob=6+rnd()*6;
            }
            obstacles.push(enemy);
            return true;
        }
        let entry={x:270,h:0,col:middle};
        if(index===0){
            add(new Path2D(opening),60);
            trap(94,202,1,0);trap(271,270,0,1);
            trap(411,414,1,0);trap(75,564,1,0);
            entry={x:412,h:792,col:3};
            gates.push(entry);
        } else add(new Path2D('M270 -55 V0'),road);

        for(let section=index===0?1:0;section<3;section++){
            const endH=section===2?2400:792*(section+1);
            const exitCol=section===2?middle:1+Math.floor(rnd()*(cols-2));
            const exit={x:colX(exitCol),h:endH,col:exitCol};
            const nodes=Array.from({length:cols*rows},(_,i)=>{
                const row=Math.floor(i/cols), col=i%cols;
                const shift=index===3?(row%2?18:-18):0;
                return {col,row,x:colX(col)+shift+(rnd()*2-1)*jitter,
                    h:entry.h+(row+1)*(endH-entry.h)/(rows+1)+(rnd()*2-1)*jitter};
            });
            for(const node of nodes){
                node.links=nodes.filter(n=>{
                    const dc=n.col-node.col, dr=n.row-node.row;
                    if(Math.abs(dc)+Math.abs(dr)===1)return true;
                    // Triangular cells give the meteor field its diagonal forks.
                    return index===3 && Math.abs(dr)===1 && dc===(node.row%2?1:-1);
                });
            }
            const spine=mainWalk(nodes[entry.col],nodes[(rows-1)*cols+exitCol],stage.length+section,rnd);
            const used=new Set(spine);
            const forks=new Set();
            const branches=[];
            // Grow false leads into unused cells. One branch per section
            // can rejoin farther along the main route as a narrow bypass.
            let joined=false;
            for(const root of shuffled(spine.slice(1,-1),rnd)){
                if(branches.length>=4+Math.floor(index/2))break;
                if(root.links.some(n=>forks.has(n)))continue;
                const branch=[root];
                const limit=3+Math.floor(rnd()*4);
                while(branch.length<limit){
                    const last=branch.at(-1);
                    const options=shuffled(last.links,rnd);
                    if(!joined && branch.length>=3){
                        const link=options.find(n=>used.has(n)&&spine.includes(n)&&!forks.has(n)
                            && Math.abs(spine.indexOf(n)-spine.indexOf(root))>=3
                            && Math.abs(spine.indexOf(n)-spine.indexOf(root))<=branch.length+3);
                        if(link){
                            branch.push(link);forks.add(link);joined=true;
                            break;
                        }
                    }
                    const next=options.find(n=>!used.has(n)&&!branch.includes(n));
                    if(!next)break;
                    branch.push(next);
                }
                if(branch.length<3 && (branch.length<2 || branches.length>=2))continue;
                branch.forEach(n=>used.add(n));
                forks.add(root);
                branches.push(branch);
            }
            add(curve([entry,...spine,exit],bend),road);
            for(const branch of branches){
                add(curve(branch,bend),road-4-rnd()*3);
            }
            // Edge midpoints are on the track, even on a tight hairpin.
            const candidates=shuffled(spine.slice(0,-1).map((a,i)=>{
                const b=spine[i+1], dx=b.x-a.x, dh=b.h-a.h, len=Math.hypot(dx,dh);
                return {x:(a.x+b.x)/2,h:(a.h+b.h)/2,dx:dh/len,dy:dx/len};
            }),rnd);
            let count=0;
            for(const {x,h,dx,dy} of candidates){
                if(count>=4+Math.floor(index/2)+section)break;
                if(h<200 || h-entry.h<110 || endH-h<110)continue;
                if(obstacles.some(o=>Math.hypot(o.x-x,base-o.y-h)<145))continue;
                if(stage.kinds.includes('fall') && [...gates,exit].some(g=>Math.abs(g.x-x)<32&&Math.abs(g.h-h)<160))continue;
                // Mix a flying enemy into each later zone between its
                // signature hazards. Keep the same spacing and gate guards.
                if(trap(x,h,dx,dy,index!==0 && count===1))count++;
            }
            if(section<2)gates.push(exit);
            entry=exit;
        }
        add(new Path2D('M270 2400 V2650'),road);
        return {routes,traps:obstacles,checkpoints:gates.map((gate,i)=>({
            percent:33*(i+1),mapX:gate.x,mapY:base-gate.h
        }))};
    }

    // Small ink drawings use a common 200 x 200 coordinate space.
    function drawEmblem(g, kind, color, variant) {
        const black = '#020203', bone = '#ebebdf', gray = '#626263';
        function shape(d,fill,stroke,w=2) {
            const p=new Path2D(d);
            if(fill){g.fillStyle=fill;g.fill(p,'evenodd')}
            if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
        }
        function disk(x,y,r,fill,stroke,w=2) {
            g.beginPath();g.arc(x,y,r,0,tau);
            if(fill){g.fillStyle=fill;g.fill()}
            if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
        }
        function repeat(n,fn) {
            g.save();
            for(let i=0;i<n;i++){fn(i);g.rotate(tau/n)}
            g.restore();
        }
        function skull() {
            shape('M-54 9Q-82 -81 0 -81Q82 -81 54 9L62 25L40 39L32 75L-32 75L-40 39L-62 25Z',black,color,5);
            shape('M-50 -17Q-54 -76 0 -76Q53 -76 51 -17L44 14L52 22L29 31L24 45H-24L-29 31L-52 22L-44 14Z',color);
            for(const sign of [-1,1]){
                g.save();g.scale(sign,1);
                shape('M8 -6L40 -20Q50 12 27 15Q9 17 8 -6 M14 -67L2 -44L15 -45L-1 -26L7 -40H-6Z',black);
                disk(25,1,3.8,bone);
                shape('M33 -52L46 -35M34 -44L47 -27M34 -36L44 -23',null,black,2);
                g.restore();
            }
            shape('M0 10L10 29L0 25L-10 29Z',black);
            for(let i=-2;i<=2;i++)shape('M'+(i*10)+' 42v22',null,bone,6);
        }
        function gear(n,r) {
            repeat(n,()=>shape('M-9 -78L-7 -98H7L9 -78',color));
            disk(0,0,86,black,color,6);
            disk(0,0,74,null,color,2);
            repeat(8,()=>{
                shape('M-10 -69H10L6 -18H-6Z',color);
                disk(0,-62,3,black);
                shape('M13 -66L20 -59M15 -61L21 -55',null,bone,1);
            });
            disk(0,0,29,black,color,6);disk(0,0,17,bone);disk(0,0,9,black);
            repeat(32,i=>shape('M0 -'+(i%4?75:70)+'V-80',null,bone,2));
            if(r){
                shape('M-4 10L-6 -38L0 -62L6 -38L4 10Z',bone,black);
                shape('M-5 -3L32 -28L50 -31L41 -16L3 6Z',bone,black);
                disk(0,0,6,color);
            }
        }
        function medusa(){
            for(let i=-3;i<=3;i++){
                g.save();g.translate(i*16,0);
                shape('M0 -11C-27 28 28 31 0 62Q-10 77 5 94',null,i%2?color:bone,i%2?4:2);
                disk(0,62,3,black,color,1);g.restore();
            }
            shape('M-78 -9C-71 -115 71 -115 78 -9Q66 8 52 -6Q39 9 26 -6Q13 10 0 -6Q-13 9 -26 -6Q-39 9 -52 -6Q-65 9 -78 -9Z',black,color,5);
            for(let i=-3;i<=3;i++){
                shape('M0 -83 Q'+(i*19)+' -59 '+(i*18)+' -15',null,color,2);
                disk(i*17,-16,3,bone);
            }
            shape('M-56 -44Q-44 -67 -22 -69',null,bone,5);
        }
        function fish(){
            shape('M-80 17Q-53 -52 28 -21L79 -60L64 -5L88 43L27 17Q-35 65 -80 17Z',black,color,4);
            shape('M-78 17L-40 5L-33 29L-15 0L-3 25L10 2L22 11 M-31 -26Q-81 -92 -90 -30 M-20 -30L13 -69L20 -28',null,bone,3);
            disk(-89,-30,8,color);disk(-45,-8,8,bone);disk(-42,-9,4,black);
            for(let i=0;i<5;i++)shape('M'+(20+i*6)+' -16l-7 11 7 11',null,color,2);
        }
        function planet(){
            g.rotate(-.43);
            const ring=new Path2D();
            ring.ellipse(0,0,99,19,0,0,tau);
            g.strokeStyle=bone;g.lineWidth=4;g.stroke(ring);
            disk(0,0,64,black,color,4);
            g.save();g.clip();
            shape('M-46 -57Q8 -40 72 -58L72 -25Q-24 0 -76 -18V-72Z M-74 25Q-21 45 74 21V34Q-27 66 -74 40Z',color);
            for(let i=0;i<9;i++)shape('M-75 '+(i*8-47)+'q60 22 150 0',null,color,1.8);
            disk(40,-29,14,black,color,2);disk(42,-30,8,bone);
            g.restore();
            g.beginPath();g.ellipse(0,0,99,19,0,0,Math.PI);
            g.lineWidth=12;g.strokeStyle=black;g.stroke();g.lineWidth=4;g.strokeStyle=bone;g.stroke();
            disk(-85,-46,6,bone);disk(74,49,7,color);
        }
        function sun(){
            repeat(24,i=>shape(i%2?'M0 -58L0 -77':'M-7 -57L0 -99L7 -57',i%2?null:color,color,2));
            disk(0,0,54,black,color,4);disk(0,0,43,null,color,1);
            shape('M-40 0Q0 -41 40 0Q0 41 -40 0Z',bone);
            disk(0,0,18,color);disk(0,0,10,black);disk(5,-5,3,bone);
        }
        function crown(){
            shape('M-74 -44L-34 -11L0 -71L34 -11L74 -44L53 36H-53Z',black,color,5);
            shape('M-58 -19L-29 6L0 -37L29 6L58 -19L47 20H-47Z',color);
            shape('M0 -14L13 4L0 24L-13 4Z',black,bone,2);
            for(let i=-2;i<=2;i++)disk(i*21,48,5,bone);
            for(let i=-1;i<=1;i++)disk(i*74,i?-55:-83,6,bone);
        }
        function castle(){
            shape('M-86 73V-20L-61 -65L-36 -20V0H-23V-53L0 -99L23 -53V0H36V-20L61 -65L86 -20V73Z',black,color,4);
            shape('M-86 -20L-61 -65L-36 -20Z M-23 -53L0 -99L23 -53Z M36 -20L61 -65L86 -20Z',color);
            shape('M-18 77V45Q0 7 18 45V77',null,bone,4);
            for(let i=-1;i<=1;i++){
                for(let j=0;j<3;j++)disk(i*61+j*10-10,i?5:-28,3,bone);
                if(i)shape('M'+(i*61)+' 23v31',null,color,8);
            }
            shape('M-85 65H-26M26 65H85M-100 86H100',null,color,3);
        }
        g.lineCap='round';g.lineJoin='round';
        switch(kind){
            case 1:g.rotate(variant*.48);gear(16,variant%2===0);break;
            case 2:if(variant%2)fish();else medusa();break;
            case 3:if(variant%3===0)planet();else sun();break;
            case 4:
                if(variant%3===0)castle();
                else if(variant%3===1){
                    for(let i of [-1,1]){
                        g.save();g.scale(i,1);
                        shape('M19 -24Q50 -64 99 -56Q92 -2 43 23L15 25Z',color);
                        for(let j=0;j<5;j++)shape('M31 '+(j*10-15)+'q45 -19 61 -39',null,black,4);
                        g.restore();
                    }
                    g.scale(.65,.65);skull();
                }else crown();
        }
    }
    // Find open areas in the finished mask for the ink motifs. Distances
    // are measured on a coarse grid so this runs only once per new course.
    function ornaments(index,mask,rnd){
        const art=index===0?[[365,143,84],[97,372,56],[261,558,15],[465,626,52]]:[];
        const stride=5, w=width/stride, h=Math.floor(height/stride);
        const dist=new Float32Array(w*h);
        const bottom=index===0?720:0;
        for(let j=1;j<h-1;j++){
            for(let i=1;i<w-1;i++){
                const k=j*w+i;
                if(mask[j*stride*width+i*stride] || base-j*stride<bottom)continue;
                dist[k]=Math.min(dist[k-1]+1,dist[k-w]+1,dist[k-w-1]+1.414,dist[k-w+1]+1.414);
            }
        }
        const spaces=[];
        for(let j=h-2;j>0;j--){
            for(let i=w-2;i>0;i--){
                const k=j*w+i;
                dist[k]=Math.min(dist[k],dist[k+1]+1,dist[k+w]+1,dist[k+w-1]+1.414,dist[k+w+1]+1.414);
                const r=Math.min(94,(dist[k]*stride-9)*.9);
                if(r>=24)spaces.push({x:i*stride,y:base-j*stride,r,weight:r*(1+rnd()*.12)});
            }
        }
        spaces.sort((a,b)=>b.weight-a.weight);
        for(const {x,y,r} of spaces){
            if(art.length>=21)break;
            if(art.every(([u,v,s])=>(x-u)**2+(y-v)**2>(r+s+46)**2))art.push([x,y,r]);
        }
        return art;
    }

    // Enlarge the exact sprite runs with a two-ink, stepped print shadow.
    function skullPrint(g,x,y,r,index,color){
        const motif=skulls[[1,2,3,0][index%4]];
        const unit=Math.max(1,Math.floor(r*1.62/(motif.sprite.height-2)));
        const gold=index%2===0;
        g.save();
        g.translate(Math.round(x),Math.round(y));
        for(const shadow of [true,false]){
            g.fillStyle=shadow?(gold?'#75410c':'#565553'):(gold?color:'#e4e3d9');
            for(const [a,b,row] of motif.spans){
                const d=shadow?Math.ceil(unit*.5):0;
                g.fillRect(Math.round(a*unit)+d,Math.round(row*unit)+d,(b-a)*unit,unit);
            }
        }
        g.restore();
    }

    function create(index, seed = Math.floor(Math.random()*4294967296)) {
        const stage = stages[index];
        const image = document.createElement('canvas');
        image.width=width; image.height=height;
        const g=image.getContext('2d',{willReadFrequently:true});
        const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const {routes,traps,checkpoints}=buildLayout(index,rnd);
        function paintRoad(color,extra) {
            g.save();
            g.translate(0,base);g.scale(1,-1);
            g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;
            routes.forEach(({path,size})=>{
                g.lineWidth=size+extra;
                g.stroke(path);
            });
            g.restore();
        }
        // Capture the white track before adding any decorative ink.
        paintRoad('white',0);
        const pixels=g.getImageData(0,0,width,height).data;
        const mask=new Uint8Array(width*height);
        let run=0;
        for(let i=mask.length-1;i>=0;i--){
            run=pixels[i*4+3]===255?Math.min(255,run+1):0;
            mask[i]=run;
        }
        g.fillStyle='black';g.fillRect(0,0,width,height);
        for(let i=0;i<1300;i++){
            const x=rnd()*width,y=rnd()*height,r=1+rnd()*3;
            g.save();g.translate(x,y);
            g.strokeStyle=rnd()<.42?stage.color:'#fff';
            g.globalAlpha=.16+rnd()*.55;
            g.lineWidth=rnd()<.92?1:2;
            g.beginPath();
            if(index===2)g.arc(0,0,r,0,tau);
            else if(index===1){g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r)}
            else if(index===3 && rnd()<.24){
                g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r*2);g.lineTo(0,r*2);
            } else {g.moveTo(0,0);g.lineTo(-r,r*(index===3?.5:2))}
            g.stroke();g.restore();
        }
        ornaments(index,mask,rnd).forEach(([x,h,r],i)=>{
            if(index===0){
                skullPrint(g,x,base-h,r,i,stage.color);
                return;
            }
            g.save();g.translate(x,base-h);g.scale(r/100,r/100);
            if(r>70){
                g.strokeStyle=stage.color;g.lineWidth=1.5;
                g.setLineDash([2,6]);g.beginPath();g.arc(0,0,105,0,tau);g.stroke();g.setLineDash([]);
            }
            drawEmblem(g,index,stage.color,i);
            g.restore();
        });
        // Distress the printed ornaments, keeping the track completely clean.
        g.fillStyle='#0009';
        for(let i=0;i<26000;i++)g.fillRect(rnd()*width,rnd()*height,1+rnd()*2,1+rnd()*2);
        paintRoad('#000',10);
        paintRoad('#fff',0);
        // The map scrolls from the bottom. Generation order is random.
        const firstByKind=new Map();
        for(const trap of traps){
            const first=firstByKind.get(trap.kind);
            if(!first || trap.y>first.y)firstByKind.set(trap.kind,trap);
        }
        for(const trap of firstByKind.values())trap.hint=true;
        return {image,mask,traps,name:stage.name,checkpoints};
    }

    // One position function drives both animation and collision, including
    // pauses, warning intervals and the inactive part of each cycle.
    function pose(trap,time) {
        const {x,y,kind,dx,dy,period,offset}=trap;
        const t=((time+offset)%period)/period;
        if(kind==='mine'){
            const scale=Math.max(0,Math.min(1,(t-.32)*12,(.77-t)*12));
            return {x,y,r:15*scale,warning:t<.32};
        }
        if(kind==='fall'){
            const f=(t-.26)/.57;
            const active=f>=0 && f<=1;
            return {x,y:y-122+244*f*f,r:active?12:0,warning:t<.26};
        }
        const u=Math.sin(t*tau);
        if(kind==='skull'){
            // A shallow figure eight, perpendicular to the corridor.
            const v=Math.sin(2*t*tau)*trap.bob/Math.hypot(dx,dy);
            return {x:x+dx*u-dy*v,y:y+dy*u+dx*v,r:skulls[trap.variant].extent};
        }
        return {x:x+dx*u,y:y+dy*u,r:15};
    }

    // Cross the viewport independently of the scrolling map. Both ends of
    // a pass are offscreen, with a quiet interval before the next flight.
    function flight(time){
        const pass=Math.floor(time/10);
        const t=(time-pass*10-3)/5;
        if(t<0 || t>1)return null;
        return {x:(pass%2?1-t:t)*680-70,y:t*680-20,variant:(pass+1)%skulls.length};
    }

    function drawSkull(g,p,top){
        const sprite=skulls[p.variant].sprite;
        g.drawImage(sprite,Math.round(p.x-sprite.width/2),Math.round(p.y-top-sprite.height/2));
    }

    function flightHit(ax,ay,bx,by,start,end,radius){
        const a=flight(start), b=flight(end);
        if(!a || !b)return false;
        const skull=skulls[a.variant], margin=skull.extent+radius;
        const x=ax-a.x,y=ay-a.y,u=bx-b.x,v=by-b.y;
        if(Math.min(x,u)>margin || Math.max(x,u)<-margin ||
           Math.min(y,v)>margin || Math.max(y,v)<-margin)return false;
        return hitsSkull(skull,x,y,u-x,v-y,radius);
    }

    function hits(traps,ax,ay,bx,by,start,end,ballRadius) {
        for(const trap of traps){
            const reach=trap.kind==='fall'?150:Math.abs(trap.dy)+(trap.bob||0)+26;
            if(trap.y<Math.min(ay,by)-reach || trap.y>Math.max(ay,by)+reach)continue;
            const a=pose(trap,start), b=pose(trap,end);
            if(!a.r&&!b.r)continue;
            const x=ax-a.x,y=ay-a.y;
            const vx=bx-b.x-x,vy=by-b.y-y;
            const d=vx*vx+vy*vy;
            const t=d?Math.min(1,Math.max(0,-(x*vx+y*vy)/d)):0;
            if((x+t*vx)**2+(y+t*vy)**2 > (ballRadius+Math.max(a.r,b.r))**2)continue;
            if(trap.kind!=='skull' || hitsSkull(skulls[trap.variant],x,y,vx,vy,ballRadius))return true;
        }
        return false;
    }

    function drawHint(g,trap){
        const {kind,x,y,dx,dy}=trap;
        g.save();
        g.lineWidth=1.5;
        g.strokeStyle='#e53439aa';
        g.setLineDash([3,5]);
        g.beginPath();
        if(kind==='skull'){
            for(let i=0;i<=80;i++){
                const p=pose(trap,i*trap.period/80);
                g.lineTo(p.x-x,p.y-y);
            }
        }else if(kind==='fall'){
            g.moveTo(0,-122);g.lineTo(0,122);
        }else if(kind==='mine')g.arc(0,0,16,0,tau);
        else {g.moveTo(-dx,-dy);g.lineTo(dx,dy)}
        g.stroke();
        g.restore();
    }

    function drawTraps(g,traps,top,time,flightTime) {
        const danger='#ed3039';
        for(const trap of traps){
            if(trap.y<top-155||trap.y>top+795)continue;
            const {kind,x,y}=trap;
            const p=pose(trap,time);
            g.save();g.translate(x,y-top);
            if(trap.hint)drawHint(g,trap);
            if(kind==='skull'){
                g.restore();
                drawSkull(g,{...p,variant:trap.variant},top);
                continue;
            }
            if(p.warning){
                g.fillStyle=danger;g.font='bold 20px Consolas, monospace';g.textAlign='center';
                g.fillText('!',0,7);
            }
            if(p.r){
                g.translate(p.x-x,p.y-y);
                g.fillStyle='#070707';g.strokeStyle=danger;g.lineWidth=2;
                if(kind==='fall'){
                    g.fillStyle='#ff531a';g.fill(new Path2D('M-10 0L-5 -41L0 -25L5 -49L10 0Z'));
                    g.fillStyle='#111';
                }
                if(kind==='mine'||kind==='saw'){
                    g.rotate(time*(kind==='saw'?4:1.6));
                    g.beginPath();
                    for(let i=0;i<24;i++){
                        const r=p.r*(i%2?.72:1);
                        g.lineTo(r*Math.cos(i*tau/24),r*Math.sin(i*tau/24));
                    }
                    g.closePath();g.fill();g.stroke();
                    g.beginPath();g.arc(0,0,p.r*.35,0,tau);g.fillStyle=danger;g.fill();
                }else{
                    g.beginPath();g.arc(0,0,p.r,0,tau);g.fill();g.stroke();
                    g.fillStyle='#ffbd40';g.fill(new Path2D('M-5 -3L1 -8L7 -2L2 6L-5 5Z'));
                }
            }
            g.restore();
        }
        const flyer=flight(flightTime);
        if(flyer)drawSkull(g,flyer,0);
    }
    return {names:stages.map(s=>s.name),create,hits,flightHit,drawTraps};
})();
