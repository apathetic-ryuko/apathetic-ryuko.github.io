(() => {
    const design = document.documentElement.dataset.menu;
    const title = document.querySelector("#logo");
    const ctx = title.getContext("2d");

    // Угловатые буквы в общей системе координат для трёх вариантов логотипа.
    const letters = new Path2D([
        "M0 0 H106 V22 H66 V100 H40 V22 H0 Z",
        "M116 100 V0 H207 L222 15 V51 L207 66 H196 L226 100 H192 L164 66 H142 V100 Z",
        "M142 21 V45 H192 L196 41 V25 L192 21 Z",
        "M236 100 V18 L254 0 H324 L342 18 V100 H316 V68 H262 V100 Z",
        "M262 47 H316 V27 L310 21 H268 L262 27 Z",
        "M356 0 H383 V100 H356 Z",
        "M397 0 H423 V77 H488 V100 H397 Z",
        "M499 100 V78 H578 V61 H514 L499 46 V15 L514 0 H603 V22 H525 V39 H589 L604 54 V85 L589 100 Z"
    ].join(" "));

    function gradient(stops) {
        const fill = ctx.createLinearGradient(0, 0, 0, 100);
        for (const [at, color] of stops) fill.addColorStop(at, color);
        return fill;
    }

    function wordmark() {
        title.width = 1296;
        title.height = 286;
        ctx.scale(2, 2);
        ctx.translate(22, 16);
        ctx.lineJoin = "round";
        if (design === "gold-2") {
            ctx.fillStyle = "#02112a";
            ctx.fill(letters, "evenodd");
            ctx.shadowColor = "#009dff";
            ctx.shadowBlur = 18;
            ctx.lineWidth = 6;
            ctx.strokeStyle = "#009bee";
            ctx.stroke(letters);
            ctx.shadowBlur = 0;
            ctx.lineWidth = 2.8;
            ctx.strokeStyle = "#c5ffff";
            ctx.stroke(letters);
        } else if (design === "gold-3") {
            ctx.fillStyle = "#fafaff";
            ctx.fill(letters, "evenodd");
            ctx.fillStyle = "#ffcf14";
            ctx.fillRect(356, 0, 27, 100);
        } else {
            ctx.strokeStyle = "#180629";
            ctx.lineWidth = 11;
            ctx.stroke(letters);
            ctx.save();
            ctx.translate(0, 7);
            ctx.strokeStyle = "#9c198b";
            ctx.stroke(letters);
            ctx.restore();
            ctx.strokeStyle = "#f9c5ff";
            ctx.lineWidth = 4;
            ctx.stroke(letters);
            ctx.fillStyle = gradient([[0, "#83cdff"], [.32, "#fafaff"], [.47, "#a9eaff"],
                [.49, "#31247a"], [.54, "#750fb1"], [.82, "#ff52c4"], [1, "#ffe8fa"]]);
            ctx.fill(letters, "evenodd");
            for (const [x, y] of [[48, 1], [316, 68], [581, 2]]) {
                ctx.fillStyle = "white";
                ctx.beginPath();
                ctx.moveTo(x, y - 16);
                for (const [a,b] of [[3,-3],[23,0],[3,3],[0,16],[-3,3],[-23,0],[-3,-3]]) {
                    ctx.lineTo(x+a, y+b);
                }
                ctx.fill();
            }
        }
    }

    function helmet(button, dual) {
        const canvas = button.querySelector("canvas");
        canvas.width = dual ? 36 : 22;
        canvas.height = 20;
        const pen = canvas.getContext("2d");
        const sprite = [
            "      #########       ",
            "    ##wwwwwwwww##     ",
            "   #wwwwwwwwwwyyy#    ",
            "  #wwyyyyyyyyyyyyy#   ",
            " #wwyyyyyyyyyyyyyyy#  ",
            " #wyyyyyy###########  ",
            "#wyyyyyy#ccbbbbbbbb#  ",
            "#yyyyyy#ccbbdddddddd# ",
            "#yyyyy##bbdddddddddd# ",
            "#yyyy#yy#ddddddddddd# ",
            "#yyyy#yy#dddddddddd#  ",
            "#oyyyy##y###########  ",
            "#oyyyyyyyyyyyyyyyyyy# ",
            " #oyyyyyyyyyyy#y#y#y# ",
            " #ooyyyyyyyyyyyyyyyy# ",
            "  #oooooyyyyyyyyyyy#  ",
            "   ####ooooooyyyyy#   ",
            "       ###########    "
        ];
        function draw(x, light, shade) {
            const inks = {"#": "#101027", w: "#fffbe5", y: light, o: shade,
                c: "#85fbff", b: "#42619b", d: "#202140"};
            sprite.forEach((row, i) => {
                for (let j = 0; j < row.length; j++) {
                    if (row[j] === " ") continue;
                    pen.fillStyle = inks[row[j]];
                    pen.fillRect(j+x, i+1, 1, 1);
                }
            });
        }
        if (dual) draw(0, "#b28aff", "#6950bd");
        if (dual) draw(14, "#62eeef", "#148999");
        else draw(0, "#ffda32", "#ee860b");
    }

    function compactSettings() {
        const settings = document.createElement("dialog");
        settings.id = "settings";
        settings.setAttribute("aria-label", "Настройки");
        const open = document.createElement("button");
        open.textContent = "Настройки";
        open.id = "openSettings";
        open.setAttribute("aria-haspopup", "dialog");
        const fields = menu.querySelector("fieldset");
        fields.before(open);
        const form = document.createElement("form");
        form.method = "dialog";
        form.innerHTML = '<label class="menu-motion">Анимация фона<input id="menuMotion" type="checkbox" checked></label><button>Готово</button>';
        settings.append(fields, menu.querySelector(".speed"), form);
        document.body.append(settings);
        open.onclick = () => settings.showModal();
    }

    if (design === "gold-1") {
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = "#ffda24";
        ctx.fillRect(0, 0, title.width, title.height);
    }
    if (["gold-2", "gold-3", "gold-4"].includes(design)) wordmark();
    if (["gold-2", "gold-4", "gold-6"].includes(design)) compactSettings();
    if (design === "gold-5") {
        helmet(solo, false);
        helmet(duo, true);
    }
    function showSpeed() {
        const min = Number(speed.min);
        const max = Number(speed.max);
        const progress = design === "gold-1"
            ? speed.valueAsNumber / max
            : (speed.valueAsNumber - min) / (max - min);
        speed.style.setProperty("--progress", progress * 100 + "%");
    }
    speed.addEventListener("input", showSpeed);
    showSpeed();

    function animateMenu() {
        // Сетка остаётся на фоне меню. Поверх него рисуем только небо до горизонта.
        decoration.width = 1672;
        decoration.height = 941;
        const ctx = decoration.getContext("2d");
        const horizon = 380;
        const vanishingX = 328;
        const skyImage = new Image();
        const skyUrl = new URL("gold-road.png?v=2", document.currentScript.src);
        const sky = new Path2D("M0 60 H1672 V376 H1210 Q1000 292 866 376 H0 Z");
        const blue = ctx.createLinearGradient(0, horizon, 0, horizon - 100);
        blue.addColorStop(0, "#db41ff");
        blue.addColorStop(.24, "#445bff");
        blue.addColorStop(.63, "#009fff");
        blue.addColorStop(1, "#06efff");

        // У точки схода столбики ниже. У каждого своя скорость и фаза подъёма.
        const columns = [];
        for (let x = 5; x < decoration.width; x += 8 + Math.floor(Math.random() * 12)) {
            const distance = Math.abs(x - vanishingX) / 1344;
            const height = 8 + distance * (55 + Math.random() ** 2 * 245);
            const size = Math.round(2 + distance * 2);
            columns.push({x, height, size, spacing: size + 5 + Math.random() * 4,
                speed: 5 + Math.random() * 7, phase: Math.random()});
        }

        const motion = document.querySelector("#menuMotion");
        const reduced = matchMedia("(prefers-reduced-motion: reduce)");
        let frame;
        function drawBackground(time) {
            if (reduced.matches) time *= .5;
            ctx.drawImage(skyImage, 0, 0, decoration.width, horizon, 0, 0, decoration.width, horizon);
            ctx.save();
            ctx.clip(sky);
            ctx.fillStyle = blue;
            for (const {x, height, size, spacing, speed, phase} of columns) {
                const offset = (phase * spacing + time * speed / 1000) % spacing;
                for (let rise = offset; rise < height; rise += spacing) {
                    ctx.globalAlpha = Math.min(1, rise / 10, (1 - rise / height) * 3);
                    ctx.fillRect(x, Math.round(horizon - rise), size, size);
                }
            }
            ctx.restore();
            frame = requestAnimationFrame(drawBackground);
        }

        function syncAnimation() {
            cancelAnimationFrame(frame);
            const enabled = !motion || motion.checked;
            menu.classList.toggle("animated", enabled);
            if (enabled && !menu.hidden && !document.hidden) {
                if (!skyImage.src) skyImage.src = skyUrl;
                if (skyImage.naturalWidth) frame = requestAnimationFrame(drawBackground);
            }
        }

        skyImage.onload = syncAnimation;
        if (motion) {
            // Локальные HTML-файлы могут открываться без доступа к хранилищу.
            try { motion.checked = localStorage.getItem("trails.motion") !== "off"; } catch {}
            motion.onchange = () => {
                syncAnimation();
                try { localStorage.setItem("trails.motion", motion.checked ? "on" : "off"); } catch {}
            };
        }
        new MutationObserver(syncAnimation).observe(menu, {attributeFilter: ["hidden"]});
        document.addEventListener("visibilitychange", syncAnimation);
        syncAnimation();
    }
    animateMenu();
})();
