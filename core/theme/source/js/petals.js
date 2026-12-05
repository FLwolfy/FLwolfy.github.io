(() => {
    // ======================================================
    // 配置区（只需要改这里）
    // ======================================================

    const image = document.currentScript.dataset.image;
    const FLOAT_COUNT = 10; // 漂浮物数量
    const FLOAT_SCROLL_THRESHOLD = 50; // 顶部缓冲区 px
    const FADE_SPEED = 0.05; // 每帧透明度变化
    const STEP_MS = 1000 / 60;
    const OPACITY_THRESHOLD = 0.01; // 透明度阈值（低于该值时隐藏）

    // ======================================================
    // 全局变量区
    // ======================================================

    var img = new Image();
    img.src = image;

    let canvas; // 全局 canvas
    let canvasOpacity = 0; // 当前透明度
    let targetOpacity = 1; // 滚动目标透明度
    let floatList = null;
    let animationFrameId = null;

    // ======================================================
    // 工具函数
    // ======================================================

    function createCanvas() {
        if (canvas) return canvas;
        canvas = document.createElement("canvas");
        canvas.id = "canvas_float";
        canvas.style.position = "fixed";
        canvas.style.left = "0";
        canvas.style.top = "0";
        canvas.style.pointerEvents = "none";
        canvas.style.opacity = "0";
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        document.body.appendChild(canvas);
        return canvas;
    }

    function updateCanvasOpacity() {
        if (!canvas) return;
        canvasOpacity += (targetOpacity - canvasOpacity) * FADE_SPEED;
        canvas.style.opacity = canvasOpacity;

        // 当接近 0 时隐藏，提高性能
        if (canvasOpacity < OPACITY_THRESHOLD) {
            canvas.style.display = "none";
        } else {
            canvas.style.display = "block";
        }
    }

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
        createCanvas();
        const cxt = canvas.getContext("2d");
        if (!floatList) {
          floatList = new FloatList();
          for (var i = 0; i < FLOAT_COUNT; i++) {
              const float = new Float(
                  getRandom("x"),
                  getRandom("y"),
                  getRandom("s"),
                  getRandom("r"),
                  { x: getRandom("fnx"), y: getRandom("fny"), r: getRandom("fnr") }
              );
              floatList.push(float);
          }
        }

        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }

        let previousFrame, elapsed = STEP_MS;
        function loop(now) {
            animationFrameId = requestAnimationFrame(loop);
            elapsed += Math.min(50, now - (previousFrame ?? now));
            previousFrame = now;
            if (elapsed + 1e-7 < STEP_MS) return;
            while (elapsed + 1e-7 >= STEP_MS) {
                floatList.update();
                updateCanvasOpacity();
                elapsed -= STEP_MS;
            }
            cxt.clearRect(0, 0, canvas.width, canvas.height);
            floatList.draw(cxt);
        }
        animationFrameId = requestAnimationFrame(loop);
    }

    // ======================================================
    // 自适应窗口变化
    // ======================================================

    window.addEventListener("resize", () => {
        if (!canvas) return;

        // 重新设定画布尺寸
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        // 不重启动画循环，避免移动端下拉刷新导致重复 requestAnimationFrame
    });


    // ======================================================
    // 滚动窗口变化
    // ======================================================

    function onSakuraScrollTop() {
        if (!canvas) return;
        targetOpacity = window.scrollY < FLOAT_SCROLL_THRESHOLD ? 1 : 0;
    }


    // ======================================================
    // 页面加载完成后执行
    // ======================================================

    window.addEventListener("DOMContentLoaded", () => {
        const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        const start = () => {
            if (motion?.matches) canvasOpacity = window.scrollY < FLOAT_SCROLL_THRESHOLD ? 1 : 0;
            startFloat();
            onSakuraScrollTop();
            window.addEventListener("scroll", onSakuraScrollTop);
        };

        if (document.documentElement?.classList.contains("page-transition-pending") && !motion?.matches) {
            document.addEventListener("page-transition-reveal", start, { once: true });
        } else start();
    });
})();
