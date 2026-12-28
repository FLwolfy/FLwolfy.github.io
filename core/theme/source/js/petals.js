(() => {
    // ======================================================
    // 配置区（只需要改这里）
    // ======================================================

    const image = document.currentScript.dataset.image;
    const FLOAT_COUNT = 10; // 漂浮物数量
    const STEP_MS = 1000 / 60;

    // ======================================================
    // 全局变量区
    // ======================================================

    var img = new Image();
    img.src = image;

    const canvas = document.getElementById("canvas_float");
    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    // ======================================================
    // 漂浮物类
    // ======================================================

    function Float(x, y, s, r, fn) {
        this.x = x;
        this.y = y;
        this.s = s;
        this.r = r;
        this.fn = fn;
    }

    Float.prototype.draw = function (cxt) {
        cxt.save();
        cxt.translate(this.x, this.y);
        cxt.rotate(this.r);
        cxt.drawImage(img, 0, 0, 35 * this.s, 35 * this.s);
        cxt.restore();
    };

    Float.prototype.update = function () {
        this.x = this.fn.x(this.x, this.y);
        this.y = this.fn.y(this.x, this.y);
        this.r = this.fn.r(this.r);

        if (
            this.x > window.innerWidth ||
            this.x < 0 ||
            this.y > window.innerHeight ||
            this.y < 0
        ) {
            this.r = getRandom("fnr");
            if (Math.random() > 0.4) {
                this.x = getRandom("x");
                this.y = 0;
                this.s = getRandom("s");
                this.r = getRandom("r");
            } else {
                this.x = window.innerWidth;
                this.y = getRandom("y");
                this.s = getRandom("s");
                this.r = getRandom("r");
            }
        }
    };

    // ======================================================
    // 漂浮物列表
    // ======================================================

    function FloatList() {
        this.list = [];
    }

    FloatList.prototype.push = function (float) {
        this.list.push(float);
    };

    FloatList.prototype.update = function () {
        for (var i = 0; i < this.list.length; i++) {
            this.list[i].update();
        }
    };

    FloatList.prototype.draw = function (cxt) {
        for (var i = 0; i < this.list.length; i++) {
            this.list[i].draw(cxt);
        }
    };

    // ======================================================
    // 随机生成器
    // ======================================================

    function getRandom(option) {
        var ret, random;
        switch (option) {
            case "x": ret = Math.random() * window.innerWidth; break;
            case "y": ret = Math.random() * window.innerHeight; break;
            case "s": ret = Math.random(); break;
            case "r": ret = Math.random() * 6; break;
            case "fnx":
                random = -0.5 + Math.random() * 1;
                ret = (x, y) => x + 0.5 * random - 0.6;
                break;
            case "fny":
                random = 0.8 + Math.random() * 0.7;
                ret = (x, y) => y + random;
                break;
            case "fnr":
                random = Math.random() * 0.03;
                ret = r => r + random;
                break;
        }
        return ret;
    }

    // ======================================================
    // 启动漂浮物
    // ======================================================

    function startFloat() {
        const cxt = canvas.getContext("2d");
        const floatList = new FloatList();
        for (let i = 0; i < FLOAT_COUNT; i++) {
            floatList.push(new Float(
                getRandom("x"),
                getRandom("y"),
                getRandom("s"),
                getRandom("r"),
                { x: getRandom("fnx"), y: getRandom("fny"), r: getRandom("fnr") }
            ));
        }

        let previousFrame, elapsed = STEP_MS;
        function loop(now) {
            requestAnimationFrame(loop);
            elapsed += Math.min(50, now - (previousFrame ?? now));
            previousFrame = now;
            if (elapsed + 1e-7 < STEP_MS) return;
            while (elapsed + 1e-7 >= STEP_MS) {
                floatList.update();
                elapsed -= STEP_MS;
            }
            cxt.clearRect(0, 0, canvas.width, canvas.height);
            floatList.draw(cxt);
        }
        requestAnimationFrame(loop);
    }

    startFloat();
})();
