'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const menu = $('menu'), music = $('music'), hint = $('hint');
const size = canvas.width, radius = 6.6;
const hitRadius = radius - 1;
const finishY = size * 0.30;
const original = new Image();
const series = $('series');
let level, originalMask, checkpoints, traps = [], clock = 0;
let stage = -1, selected = 0, flightStart = 0;
const twoDigits = n => String(n).padStart(2, '0');
const percentLabel = $('percent'), progressBar = $('bar');
const speedInput = $('speed'), godInput = $('god');
const checkpointInput = $('checkpoints');
// Centers of the two white corridors in level.png, in map coordinates.
const originalCheckpoints = [
    {percent:33, mapX:343.5, mapY:4023},
    {percent:66, mapX:395, mapY:2136}
];
let saved = null;
let nextCheckpoint = 0;
let shownPercent = -1;
let state = 'loading', mask, left, camera, x, y, lastTime, pointer;
let soundOn = true, finished = false;
music.volume = 0.6;
menu.dataset.design = '5';

function decodeMask(level) {
    const data = atob(maskRuns);
    const cells = new Uint8Array(level.width * level.height);
    let offset = 0;
    for (let i = 0; i < data.length; i += 2) {
        const length = data.charCodeAt(i) + 256 * data.charCodeAt(i + 1);
        // A nonzero byte skips that many consecutive clear pixels.
        // Zero marks a wall, which still gets the exact swept circle test.
        if (i % 4 !== 0) {
            for (let k = 0; k < length; k++) cells[offset+k] = Math.min(255, length-k);
        }
        offset += length;
    }
    if (offset !== cells.length) throw Error('Размер маски не совпадает с картой');
    return cells;
}

// Sweep the disk in map coordinates. For each solid pixel test the
// segment endpoints against its square and its corners against the segment.
function blocked(ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, length2 = dx*dx + dy*dy;
    const r2 = hitRadius * hitRadius;
    const minX = Math.floor(Math.min(ax,bx) - hitRadius);
    const maxX = Math.floor(Math.max(ax,bx) + hitRadius);
    const minY = Math.max(0, Math.floor(Math.min(ay,by) - hitRadius));
    const maxY = Math.min(level.height-1, Math.floor(Math.max(ay,by) + hitRadius));
    if (minX < 0 || maxX >= level.width) return true;
    for (let j = minY; j <= maxY; j++) {
        const row = j * level.width;
        for (let i = minX; i <= maxX;) {
            const clear = mask[row+i];
            if (clear) {
                i += clear;
                continue;
            }
            const ex = Math.max(i-bx, 0, bx-i-1);
            const ey = Math.max(j-by, 0, by-j-1);
            if (ex*ex + ey*ey <= r2) return true;
            // The start was already checked at the previous position.
            for (let u = i; u <= i+1; u++) {
                for (let v = j; v <= j+1; v++) {
                    const t = ((u-ax)*dx + (v-ay)*dy) / length2;
                    if (t > 0 && t < 1 && (ax+t*dx-u)**2 + (ay+t*dy-v)**2 <= r2) return true;
                }
            }
            i++;
        }
    }
    return false;
}

function progress() {
    return finished ? 100 : Math.min(99, Math.floor(100*(level.height-42-camera-y)/(level.height-42-finishY)));
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0,0,left+1,size);
    ctx.fillRect(left+level.width-1,0,left+1,size);
    ctx.drawImage(level,0,camera,level.width,size,left,0,level.width,size);
    ctx.fillStyle = '#252525';
    ctx.fillRect(left,0,1,size);
    ctx.fillRect(left+level.width,0,1,size);
    if (camera === 0 && !finished) {
        ctx.fillStyle = '#ddd';
        for (let i=0; i<level.width; i+=10) ctx.fillRect(left+i,finishY,5,2);
    }
    if (traps.length) {
        ctx.save();
        ctx.translate(left,0);
        Courses.drawTraps(ctx,traps,camera,clock,clock-flightStart);
        ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.fillStyle = 'black';
    ctx.fill();
    const percent = Math.max(0, progress());
    if (percent !== shownPercent) {
        shownPercent = percent;
        percentLabel.textContent = percent + '%';
        progressBar.style.width = percent + '%';
    }
}

function arm(mode) {
    state = mode;
    canvas.style.cursor = 'default';
    hint.hidden = false;
    hint.classList.toggle('start', mode === 'ready');
    hint.textContent = mode === 'ready' ? 'Press on the ball to start' : 'Press on the ball to resume';
    if (mode === 'checkpoint') hint.textContent = 'Move to the ball to resume';
    hint.style.top = Math.abs(y-size/2) < 60 ? '25%' : '50%';
    draw();
}

function loadStage(index) {
    stage = index;
    if (stage === -1) {
        level = original;
        mask = originalMask;
        checkpoints = originalCheckpoints;
        traps = [];
        $('courseName').textContent = 'УРОВЕНЬ 01';
    } else {
        const course = Courses.create(stage);
        level = course.image;
        mask = course.mask;
        checkpoints = course.checkpoints;
        traps = course.traps;
        $('courseName').textContent = twoDigits(stage+1) + ' / 05 · ' + course.name.toUpperCase();
    }
    left = (size-level.width)/2;
    reset();
}

function reset() {
    flightStart = 0;
    clock = 0;
    saved = null;
    nextCheckpoint = 0;
    music.pause();
    music.currentTime = 0;
    finished = false;
    $('outcome').hidden = true;
    camera = level.height - size;
    x = left + (stage === -1 ? 234 : level.width / 2);
    y = size - 42;
    arm('ready');
}

function updateRetry() {
    const retry = $('retry');
    if (finished && stage >= 0) {
        retry.hidden = false;
        retry.textContent = stage+1 < Courses.names.length
            ? 'Далее · ' + Courses.names[stage+1] : 'Финал · К первому уровню';
        $('outcome').ariaLabel = retry.textContent;
        return;
    }
    retry.hidden = finished || !saved || !checkpointInput.checked;
    retry.textContent = retry.hidden ? '' : 'Продолжить с ' + saved.percent + '%';
    $('outcome').ariaLabel = retry.hidden ? 'Вернуться на старт' : retry.textContent;
}

function retryLevel() {
    if (finished && stage >= 0) return loadStage((stage+1) % Courses.names.length);
    if (finished || !saved || !checkpointInput.checked) return loadStage(stage);
    $('outcome').hidden = true;
    x = left + saved.mapX;
    y = size / 2;
    camera = saved.mapY - y;
    clock = saved.clock;
    flightStart = clock;
    music.currentTime = saved.musicTime;
    arm('checkpoint');
}

function endGame(won) {
    state = 'ended';
    finished = won;
    music.pause();
    canvas.style.cursor = 'default';
    draw();
    const outcome = $('outcome');
    outcome.classList.toggle('win', won);
    outcome.firstElementChild.textContent = won ? "You've WON!!!" : 'GAME OVER';
    updateRetry();
    outcome.hidden = false;
}

function selection() {
    return series.value === 'new' ? selected : -1;
}

function refreshPicker() {
    $('stages').hidden = series.value !== 'new';
    $('stageName').textContent = Courses.names[selected];
    for (const [i,button] of Array.from($('numbers').children).entries()) {
        button.setAttribute('aria-pressed', String(i === selected));
    }
    const change = selection() !== stage;
    $('resume').textContent = change ? 'Начать уровень' :
        state === 'ended' ? 'К результату' : state === 'ready' ? 'К игре' : 'Продолжить';
    $('restart').hidden = change || state === 'ready';
}

Courses.names.forEach((name,i) => {
    const button = document.createElement('button');
    button.textContent = twoDigits(i+1);
    button.title = name;
    button.setAttribute('aria-label', (i+1) + '. ' + name);
    button.onclick = () => { selected = i; refreshPicker(); };
    $('numbers').append(button);
});
series.onchange = refreshPicker;

function openMenu() {
    if (menu.open || state === 'loading') return;
    if (state === 'running') state = 'paused';
    music.pause();
    canvas.style.cursor = 'default';
    series.value = stage < 0 ? 'classic' : 'new';
    selected = Math.max(0,stage);
    refreshPicker();
    draw();
    menu.showModal();
}

function closeMenu(restart = false) {
    menu.close();
    if (restart || selection() !== stage) loadStage(selection());
    else if (state !== 'ended') arm(state);
}

function playMusic() {
    if (soundOn && state === 'running') music.play().catch(() => {});
}

function collisionTo(tx, ty, top, tick) {
    return blocked(x-left,y+camera,tx-left,ty+top) ||
        (traps.length && (
            Courses.hits(traps,x-left,y+camera,tx-left,ty+top,clock,tick,hitRadius) ||
            Courses.flightHit(x-left,y,tx-left,ty,clock-flightStart,tick-flightStart,hitRadius)
        ));
}

// Move in short segments to keep the swept bounding boxes small.
function advance(nx, ny, time) {
    const elapsed = Math.max(0, time-lastTime);
    lastTime += elapsed;
    const next = Math.max(0, camera - elapsed * 0.032 * speedInput.valueAsNumber/5);
    const dx = nx-x, dy = ny-y, dc = next-camera;
    const vulnerable = !godInput.checked;
    const duration = traps.length ? elapsed/1000 : 0;
    const startClock = clock;
    // Subdivide time even with a stationary pointer: a trap can cross the ball.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy+dc)/5), Math.ceil(duration*90));
    const startX = x, startY = y, startCamera = camera;
    for (let i=1; i<=steps; i++) {
        const t = i/steps;
        const tx = startX+dx*t, ty = startY+dy*t, top = startCamera+dc*t;
        const tick = startClock + t*duration;
        if (vulnerable && collisionTo(tx,ty,top,tick)) {
            // Freeze at contact, not at the previous safe sample. Only the
            // final segment of a failed run needs this extra precision.
            let lo = 0, hi = 1;
            for (let j=0; j<8; j++) {
                const mid = (lo+hi)/2;
                if (collisionTo(x+(tx-x)*mid, y+(ty-y)*mid,
                    camera+(top-camera)*mid, clock+(tick-clock)*mid)) hi = mid;
                else lo = mid;
            }
            x += (tx-x)*hi;
            y += (ty-y)*hi;
            camera += (top-camera)*hi;
            clock += (tick-clock)*hi;
            endGame(false);
            return;
        }
        x = tx;
        y = ty;
        camera = top;
        clock = tick;
        if (checkpointInput.checked) {
            const target = checkpoints[nextCheckpoint];
            if (target && progress() >= target.percent) {
                saved = {...target, clock, musicTime:music.currentTime};
                nextCheckpoint++;
            }
        }
        if (camera === 0 && y < finishY) {
            endGame(true);
            return;
        }
    }
}

function frame(time) {
    if (state !== 'running') return;
    advance(x,y,time);
    if (state === 'running') {
        draw();
        requestAnimationFrame(frame);
    }
}

function position(event, rect = canvas.getBoundingClientRect()) {
    const clamp = n => Math.max(radius, Math.min(size-radius,n));
    return [clamp((event.clientX-rect.left)*size/rect.width),
            clamp((event.clientY-rect.top)*size/rect.height)];
}
const onBall = (px,py) => Math.hypot(px-x,py-y) <= radius;

function startAtBall(event) {
    const [px,py] = position(event);
    if (!onBall(px,py)) return;
    pointer = event.pointerId;
    state = 'running';
    hint.hidden = true;
    canvas.style.cursor = 'none';
    lastTime = performance.now();
    playMusic();
    advance(px,py,lastTime);
    frame(lastTime);
}
canvas.onpointerdown = event => {
    if (['ready','paused','checkpoint'].includes(state) && event.button === 0) startAtBall(event);
};
canvas.onpointermove = event => {
    if (state === 'checkpoint') return startAtBall(event);
    if (state !== 'running') {
        canvas.style.cursor = onBall(...position(event)) ? 'pointer' : 'default';
        return;
    }
    if (event.pointerId !== pointer) return;
    const samples = event.getCoalescedEvents?.();
    const rect = canvas.getBoundingClientRect();
    if (!samples?.length) {
        advance(...position(event,rect),event.timeStamp);
        return;
    }
    for (const point of samples) {
        advance(...position(point,rect),point.timeStamp);
        if (state !== 'running') break;
    }
};
function pause() {
    if (state === 'running') openMenu();
}
canvas.onpointerleave = event => {
    if (state !== 'running' || event.pointerId !== pointer) return;
    if ($('god').checked) advance(...position(event), event.timeStamp);
    else pause();
};
canvas.onpointercancel = pause;
window.onblur = window.onresize = pause;
document.onvisibilitychange = () => { if (document.hidden) pause(); };
document.onkeydown = event => {
    if (event.key === 'Escape') {
        event.preventDefault();
        if (!event.repeat) menu.open ? closeMenu() : openMenu();
        return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat) return;
    switch (event.code) {
        case 'KeyX':
            speedInput.stepUp();
            updateSpeed();
            break;
        case 'KeyZ':
            speedInput.stepDown();
            updateSpeed();
            break;
        case 'KeyI':
            godInput.checked = !godInput.checked;
            break;
        default:
            return;
    }
    event.preventDefault();
};
menu.oncancel = event => { event.preventDefault(); closeMenu(); };
$('settings').onclick = () => openMenu();
$('resume').onclick = $('close').onclick = () => closeMenu();
$('restart').onclick = () => closeMenu(true);
$('outcome').onclick = retryLevel;
checkpointInput.onchange = () => {
    if (!checkpointInput.checked) {
        saved = null;
        nextCheckpoint = 0;
    }
    if (state === 'ended') updateRetry();
};
function updateSpeed() {
    const min = Number(speedInput.min), max = Number(speedInput.max);
    const speed = speedInput.valueAsNumber;
    $('value').textContent = speed + ' / ' + max;
    menu.style.setProperty('--fill', (speed - min) / (max - min) * 100 + '%');
}
speedInput.oninput = updateSpeed;
updateSpeed();
$('sound').onclick = () => {
    soundOn = !soundOn;
    $('sound').textContent = soundOn ? '♫ Музыка вкл.' : '♫ Музыка выкл.';
    if (!soundOn) music.pause();
    else playMusic();
};
original.onload = () => {
    originalMask = decodeMask(original);
    loadStage(-1);
};
original.onerror = () => { hint.textContent = 'Карта не загрузилась'; };
original.src = new URL('level.png', document.currentScript.src).href;
