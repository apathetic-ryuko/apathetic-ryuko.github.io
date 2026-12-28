(() => {
    const variant = Number(document.documentElement.dataset.menu);
    const title = document.querySelector("#logo");
    const logo = title.getContext("2d");

    function line(ctx, color, width, points) {
        ctx.beginPath();
        for (const [x, y] of points) ctx.lineTo(x, y);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    }

    function circle(ctx, color, x, y, radius) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    function gradient(ctx, height, stops) {
        const fill = ctx.createLinearGradient(0, 0, 0, height);
        for (const [at, color] of stops) fill.addColorStop(at, color);
        return fill;
    }

    // Учитываем и размер окна, и масштаб сцены внутри мобильного меню.
    function keepAspect(ctx, x, y) {
        const transform = ctx.getTransform();
        const {width, height} = ctx.canvas.getBoundingClientRect();
        const ratio = (width * transform.a / ctx.canvas.width) /
            (height * transform.d / ctx.canvas.height);
        ctx.translate(x, y);
        ctx.scale(Math.min(1, 1 / ratio), Math.min(1, ratio));
        ctx.translate(-x, -y);
    }

    // Фиксированная композиция при каждом возврате в меню.
    function randomSequence() {
        let seed = 1987;
        return () => {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
        };
    }

    function city(ctx, mobile) {
        const random = randomSequence();
        const cx = mobile ? 720 : 375;
        const horizon = 600;
        ctx.fillStyle = gradient(ctx, 900, [[0, "#090821"], [.35, "#341a70"],
            [.55, "#a03384"], [.67, "#ff9976"], [.68, "#221134"], [1, "#0b061e"]]);
        ctx.fillRect(0, 0, 1440, 900);
        for (let i = 0; i < 250; i++) {
            ctx.fillStyle = random() > .85 ? "#ffd9f5" : "#c2aaff9e";
            const size = random() * 2.4;
            ctx.fillRect(random() * 1440, random() * 450, size, size);
        }
        ctx.save();
        keepAspect(ctx, cx, 480);
        ctx.save();
        ctx.shadowBlur = 60;
        ctx.shadowColor = "#ff7359";
        circle(ctx, "#ff646455", cx, 480, 176);
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, 480, 176, 0, 2 * Math.PI);
        ctx.clip();
        ctx.fillStyle = gradient(ctx, 650, [[.47,"#fff39c"],[.68,"#ff964f"],[.91,"#ff357b"]]);
        ctx.fillRect(cx-180, 300, 360, 107);
        for (let i = 0; i < 13; i++) ctx.fillRect(cx-180, 409+i*17, 360, 16-i);
        ctx.restore();
        ctx.restore();
        for (let layer = 0; layer < 3; layer++) {
            for (let x = -20; x < 1440;) {
                const width = 17 + Math.floor(random() * 53);
                const distance = Math.min(1, Math.abs(x + width/2 - cx) / 320);
                const roof = Math.round(horizon - 18 - (50 + random() * 240) * distance + layer * 24);
                ctx.fillStyle = ["#6e387e", "#321959", "#100c2b"][layer];
                ctx.fillRect(x, roof, width, horizon - roof);
                ctx.fillRect(x + 5, roof - 10, width * .55, 11);
                if (random() < .4) ctx.fillRect(x+9, roof-48, 2, 48);
                if (layer > 0) {
                    ctx.fillStyle = random() < .5 ? "#ff85b3" : "#867aff";
                    for (let y = roof + 6; y < horizon; y += 11) {
                        for (let k = 6; k < width - 3; k += 8) {
                            if (random() < .28) ctx.fillRect(x+k, y, 4, 3);
                        }
                    }
                }
                x += width;
            }
        }
        ctx.fillStyle = "#0e0825";
        ctx.fillRect(0,horizon,1440,300);
        for (let x = -1400; x < 2200; x += 94) {
            line(ctx,"#623ab6a6",1.6,[[cx,591],[cx+x,900]]);
        }
        for (let i = 0; i < 13; i++) {
            const y = horizon + Math.pow(i, 2.3);
            line(ctx,"#7044d8",1.6,[[0,y],[1440,y]]);
        }
        const paths = [
            ["#ff51c7", [[-80,846],[440,846],[398,745],[255,745],[343,636]]],
            ["#54eeff", [[800,900],[707,748],[575,748],[466,638]]],
            ["#ffd555", [[555,900],[493,798],[708,798]]]
        ];
        for (const [color, points] of paths) {
            const path = points.map(([x,y])=>[x+cx-375,y]);
            ctx.shadowColor = color;
            ctx.shadowBlur = 15;
            line(ctx,color,6,path);
            line(ctx,"#fff",1.5,path);
            const [x,y] = path.at(-1);
            ctx.fillStyle = color;
            ctx.fillRect(x-7,y-7,14,14);
        }
    }

    function poster(ctx, mobile) {
        if (mobile) {
            ctx.translate(1440, 905);
            ctx.rotate(Math.PI);
            ctx.scale(2, .61);
            ctx.translate(0,-325);
        }
        const inks = ["#ff572b", "#794bee", "#20af79", "#ffcb00"];
        const paths = [
            [[-60,395],[375,395],[375,545],[610,545],[610,425]],
            [[-60,470],[298,470],[298,716],[455,716],[455,946]],
            [[-60,545],[217,545],[217,795],[92,795],[92,710]],
            [[535,980],[535,712],[631,712],[631,647],[378,647]]
        ];
        for (const [i, points] of paths.entries()) {
            line(ctx,inks[i],56,points);
            const [x,y] = points.at(-1);
            ctx.fillStyle = "#181713";
            ctx.fillRect(x-29,y-29,58,58);
            ctx.fillStyle = inks[i];
            ctx.fillRect(x-11,y-11,22,22);
        }
        line(ctx, "#181713", 56, [[-40,620],[92,620],[92,648]]);
    }

    function terminal(ctx, mobile) {
        ctx.fillStyle = "#61ff9a20";
        for (let y = 0; y < 900; y += 24) {
            for (let x = 0; x < 1440; x += 24) ctx.fillRect(x, y, 1.8, 1.8);
        }
        for (const flip of [false,true]) {
            ctx.save();
            if (flip) {
                ctx.translate(1440,900);
                ctx.rotate(Math.PI);
            }
            if (mobile) {
                ctx.translate(0,-75);
                ctx.scale(.96,.25);
            } else if (innerWidth < 1120) ctx.scale(.79,1);
            for (let i = 0; i < 8; i++) {
                const x = 274 - i*25;
                const y = 207 + i*26;
                const end = 430 - i*17;
                const bottom = 485 + i*24;
                const color = i === 3 ? "#78ffa0" : "#296c4d";
                line(ctx,color,i === 3 ? 4 : 2,[[0,y],[x,y],[x+56,y+56],[x+56,bottom-40],[x+96,bottom],[end,bottom]]);
                circle(ctx,color,end,bottom,6);
                circle(ctx,"#04130c",end,bottom,3);
            }
            for (let i = 0; !mobile && i < 4; i++) {
                const y = 692 + i*20;
                line(ctx,"#1d593b",2,[[0,y],[171-i*18,y],[280-i*18,y+109],[492-i*18,y+109]]);
                circle(ctx,"#3e995b",492-i*18,y+109,4);
            }
            ctx.restore();
        }
        for (const x of [44,1396]) for (const y of [44,856]) {
            ctx.fillStyle = "#62c687";
            ctx.fillRect(x-10,y,22,2);
            ctx.fillRect(x,y-10,2,22);
        }
    }

    function stripes() {
        title.width = 724;
        title.height = 144;
        const letters = [
            [[0,8],[100,8],[50,8],[50,136]],
            [[134,136],[134,8],[222,8],[222,70],[134,70],[183,70],[229,136]],
            [[264,136],[264,8],[350,8],[350,136],[350,75],[264,75]],
            [[398,8],[398,136]],
            [[446,8],[446,136],[541,136]],
            [[688,8],[581,8],[581,72],[684,72],[684,136],[577,136]]
        ];
        const inks = ["#ffe521","#41f580","#ff8725","#b16aff","#ffe521","#41f580"];
        logo.translate(18,0);
        logo.lineCap = "square";
        for (const [i, points] of letters.entries()) line(logo,inks[i],13,points);
    }

    function lcd() {
        const stamp = document.createElement("canvas");
        stamp.width = 46;
        stamp.height = 9;
        const ink = stamp.getContext("2d");
        ink.drawImage(title,0,0);
        ink.globalCompositeOperation = "source-in";
        ink.fillStyle = "#233520";
        ink.fillRect(0,0,46,9);
        title.width = 184;
        title.height = 71;
        logo.imageSmoothingEnabled = false;
        logo.fillStyle = "#b7c780";
        logo.fillRect(0,0,184,71);
        logo.fillStyle = "#94a762";
        for (let x=0; x<184; x++) {
            const height = Math.round(17+Math.sin(.13*x)*5 + Math.cos(x*.23)*2);
            logo.fillRect(x,71-height,1,height);
        }
        logo.fillStyle = "#293924";
        for (let x=0; x<184; x++) {
            logo.fillRect(x, 58+Math.round(4*Math.sin(x*.15)),1,14);
        }
        for (const x of [4,11,26,34,136,140,159,165,177]) {
            const y = 42 + x%7;
            for (let i=0; i<10; i++) logo.fillRect(x-Math.floor(i/2),y+i,1+2*Math.floor(i/2),1);
            logo.fillRect(x-1,y+8,3,14);
        }
        logo.fillStyle = "#b7c780";
        logo.fillRect(76,60,36,3);
        logo.fillRect(61,65,57,4);
        logo.fillRect(86,55,18,2);
        logo.drawImage(stamp,23,11,138,27);
    }
    function grandPrix(ctx, mobile) {
        const red = "#ff4526";
        const black = "#111";
        const white = "#fff4d8";
        function polygon(color, points) {
            ctx.beginPath();
            for (const [x,y] of points) ctx.lineTo(x,y);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
        }
        if (mobile) {
            ctx.scale(1.7,1.35);
            ctx.translate(-630,-120);
        }
        polygon(red,[[870,0],[1440,0],[1440,900],[623,900]]);
        ctx.save();
        ctx.transform(1,0,-.275,1,871,0);
        for (let y=0;y<40;y++) for (let x=0;x<2;x++) {
            ctx.fillStyle = (x+y)%2 ? black : white;
            ctx.fillRect(x*23,y*23,23.5,23.5);
        }
        ctx.restore();
        polygon("#eb301c",[[1340,0],[1440,0],[1090,900],[986,900]]);
        keepAspect(ctx, 1100, 438);
        for (let i=0;i<6;i++) {
            const y = 389 + i*32;
            const x = 686 + (i*71)%140;
            polygon(black,[[x,y],[1180,y-18],[1050,y+7]]);
        }
        ctx.translate(738,284);
        ctx.rotate(-.083);
        line(ctx,black,7,[[-29,409],[744,409]]);
        function wheel(x) {
            for (const [r,color] of [[113,black],[89,white],[83,black],[69,red],[61,black],[32,white],[18,black]]) {
                circle(ctx,color,x,296,r);
            }
            for (let a=0;a<6;a++) {
                const angle = a * Math.PI / 3;
                line(ctx,black,12,[[x+36*Math.cos(angle),296+36*Math.sin(angle)],
                    [x+74*Math.cos(angle+.42),296+74*Math.sin(angle+.42)]]);
            }
        }
        wheel(139);
        wheel(559);
        polygon(black,[[139,310],[113,284],[211,198],[243,153],[381,143],[454,94],
            [560,90],[604,129],[608,163],[543,171],[487,230],[453,332],[289,350],[220,301]]);
        polygon(white,[[270,225],[345,147],[464,113],[575,119],[598,148],[526,149],
            [466,201],[417,306],[286,329],[249,291]]);
        polygon(black,[[243,209],[48,140],[14,96],[210,118],[314,165]]);
        polygon(white,[[59,120],[207,137],[258,170],[181,164]]);
        polygon(red,[[80,128],[173,140],[195,153],[98,138]]);
        line(ctx,black,29,[[473,136],[560,296]]);
        line(ctx,white,8,[[485,152],[560,296]]);
        polygon(black,[[560,90],[461,93],[443,38],[526,55]]);
        polygon(white,[[469,60],[511,67],[534,84],[479,83]]);
        polygon(black,[[196,151],[211,79],[315,6],[376,-5],[417,37],[409,81],[350,99],
            [295,180],[342,220],[265,289],[204,286],[228,254],[275,206]]);
        polygon(white,[[219,103],[230,85],[313,28],[353,20],[302,55],[269,97]]);
        polygon(black,[[362,31],[371,-34],[401,-68],[462,-71],[507,-42],[517,-8],
            [504,47],[462,77],[426,62],[396,93],[324,85],[254,141],[205,132]]);
        polygon(white,[[390,-29],[411,-54],[460,-55],[493,-31],[497,-14],[439,-14],[417,14],[392,0]]);
        polygon(red,[[443,0],[504,0],[486,25],[429,24]]);
        polygon(white,[[431,38],[496,32],[479,50],[454,55]]);
        polygon(white,[[337,41],[365,26],[404,89],[489,103],[472,123],[384,113]]);
        polygon(black,[[385,178],[511,144],[428,228],[357,239],[407,207],[331,213]]);
        polygon(red,[[355,252],[445,236],[424,280],[329,296]]);
        line(ctx,white,9,[[226,262],[273,261],[304,228]]);
    }

    if (variant === 4) stripes();
    if (variant === 5) lcd();
    if (variant === 1 || variant === 3) {
        logo.globalCompositeOperation = "source-in";
        logo.fillStyle = variant === 1
            ? gradient(logo, 9, [[0,"#fff"],[.45,"#ffd8f2"],[.5,"#ffd0ed"],[1,"#fa78c2"]])
            : "#83ffa8";
        logo.fillRect(0,0,46,9);
    }
    const scenes = {1: city, 2: poster, 3: terminal, 6: grandPrix};
    window.drawMenuScene = ctx => {
        if (!scenes[variant]) return;
        ctx.scale(ctx.canvas.width / 1440, ctx.canvas.height / 900);
        scenes[variant](ctx, innerWidth <= 900);
    };
})();
