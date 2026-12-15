/**
 * DownloadFX — moteur WebGL (sans dépendance, sans framework).
 * Reproduit la séquence de la vidéo de référence :
 *   bulle de verre → tuile en verre (icône Download) → l'icône s'effondre en sphère
 *   → la sphère s'ouvre sur le mot (« Télécharger ») avec franges chromatiques → mot net.
 * Tout est généré en temps réel (shader de réfraction + aberration chromatique).
 */
const END = 3.15;
const HOLD = 1.0;
const ICON_PX = 290; // taille du pictogramme (px de design, cadre de référence 720×900)
/* ---------------- keyframes (relevées image par image sur la vidéo) ---------------- */
const T = {
    h: [[0, 0], [0.07, 40], [0.125, 128], [0.25, 166], [0.4, 238], [0.55, 226], [0.8, 220], [1.15, 220], [1.3, 150], [1.42, 80], [1.5, 77], [1.6, 82], [1.75, 110], [1.875, 160], [2.0, 205], [2.3, 255], [2.7, 305], [3.2, 340]],
    round: [[0, 1], [0.3, 1], [0.44, 0.1], [1.2, 0.1], [1.42, 1], [5, 1]],
    rimA: [[0, 0], [0.1, 1], [1.1, 1], [1.35, 0.25], [1.45, 0.6], [2.0, 0.5], [2.7, 0.08], [3.2, 0]],
    outside: [[0, 0], [1.1, 0], [1.3, 1], [5, 1]],
    m: [[0, 0.3], [0.125, 0.38], [0.25, 0.5], [0.4, 0.62], [0.7, 0.85], [1.1, 1], [1.4, 0.9], [1.45, 0.45], [1.6, 0.5], [1.9, 0.62], [2.3, 0.85], [2.8, 1], [5, 1]],
    chroma: [[0, 0.12], [0.125, 0.1], [0.3, 0.12], [0.7, 0.05], [1.1, 0.01], [1.4, 0.02], [1.6, 0.07], [1.9, 0.1], [2.3, 0.05], [2.8, 0], [5, 0]],
    streak: [[0, 0.3], [0.4, 0.5], [0.9, 0.1], [1.1, 0], [1.6, 0.2], [1.9, 1], [2.3, 0.7], [2.7, 0.15], [3.0, 0], [5, 0]],
    twist: [[0, 0.8], [0.3, 0.5], [0.6, 0], [1.1, 0], [1.35, 3], [1.5, 5], [1.7, 2.5], [2.0, 0.5], [2.3, 0], [5, 0]],
    iconA: [[0, 1], [1.4, 1], [1.58, 0], [5, 0]],
    iconS: [[0, 1], [1.1, 1], [1.3, 0.55], [1.45, 0.3], [1.6, 0.1], [5, 0.1]],
    textA: [[0, 0], [1.5, 0], [1.75, 1], [5, 1]],
    textS: [[0, 0.15], [1.5, 0.15], [1.75, 0.45], [1.95, 0.8], [2.3, 1], [5, 1]],
    ghost: [[0, 0], [0.4, 0.8], [1.0, 0.8], [1.3, 0], [5, 0]],
    halo: [[0, 0], [0.15, 1], [2.5, 1], [3.2, 0.35]],
};
/** interpolation monotone (PCHIP) : fluide, sans dépassement */
function track(k, t) {
    if (t <= k[0][0])
        return k[0][1];
    const n = k.length;
    if (t >= k[n - 1][0])
        return k[n - 1][1];
    let i = 0;
    while (t > k[i + 1][0])
        i++;
    const [x0, y0] = k[i], [x1, y1] = k[i + 1];
    const h = x1 - x0, d = (y1 - y0) / h;
    const slope = (j) => {
        if (j <= 0)
            return (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]);
        if (j >= n - 1)
            return (k[n - 1][1] - k[n - 2][1]) / (k[n - 1][0] - k[n - 2][0]);
        const dl = (k[j][1] - k[j - 1][1]) / (k[j][0] - k[j - 1][0]);
        const dr = (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
        return dl * dr <= 0 ? 0 : (2 * dl * dr) / (dl + dr);
    };
    let m0 = slope(i), m1 = slope(i + 1);
    if (d === 0) {
        m0 = 0;
        m1 = 0;
    }
    const s = (t - x0) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * m1;
}
const VS = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `
precision highp float;
uniform vec2 uRes; uniform float uScale;
uniform sampler2D uIcon; uniform sampler2D uText;
uniform vec4 uA; // h, radius, rimAlpha, outsideContent
uniform vec4 uB; // lens m, chroma, streak, twist
uniform vec4 uC; // iconAlpha, iconScale, textAlpha, textScale
uniform vec4 uD; // ghost, idle, hover, halo
uniform vec2 uTS; uniform vec2 uOff;
const float ICON=${ICON_PX}.0;

float sdBox(vec2 p,float h,float r){vec2 q=abs(p)-vec2(h-r);return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
float sh(vec2 p){return sdBox(p,uA.x,uA.y);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}

float samp(vec2 p){
  float v=0.0;
  vec2 ip=p/(uC.y*ICON)+0.5;
  if(uC.x>0.001&&ip.x>0.0&&ip.x<1.0&&ip.y>0.0&&ip.y<1.0) v+=texture2D(uIcon,vec2(ip.x,1.0-ip.y)).r*uC.x;
  vec2 tp=p/(uC.w*uTS)+0.5;
  if(uC.z>0.001&&tp.x>0.0&&tp.x<1.0&&tp.y>0.0&&tp.y<1.0) v+=texture2D(uText,vec2(tp.x,1.0-tp.y)).r*uC.z;
  return v;
}
float chan(vec2 pr,float w,float m,float k,float st){
  float s=mix(1.0,m,w)*(1.0+k);
  if(st<0.5) return samp(pr*s);
  float acc=0.0,ws=0.0;
  for(int i=-3;i<=3;i++){
    float o=float(i)/3.0; float wt=exp(-o*o*1.6);
    acc+=samp(vec2(pr.x*s+o*st,pr.y*s))*wt; ws+=wt;
  }
  return acc/ws;
}
void main(){
  vec2 p=(gl_FragCoord.xy-uRes*0.5)/uScale-uOff;
  float h=max(uA.x,0.5);
  float sd=sh(p);
  float u=clamp(-sd/h,0.0,1.0);
  float inside=smoothstep(1.0,-1.0,sd);
  float w=pow(u,0.7)*inside;
  float ang=uB.w*u*u*inside;
  float cs=cos(ang),sn=sin(ang);
  vec2 pr=mat2(cs,-sn,sn,cs)*p;
  float edge=1.0-u;
  float ch=uB.y*inside;
  float st=uB.z*inside*smoothstep(0.7,0.0,u)*42.0;
  float m=uB.x;
  vec3 c=vec3(chan(pr,w,m, ch*(0.6+edge),st), chan(pr,w,m,0.0,st), chan(pr,w,m,-ch*(0.6+edge),st));
  float vis=mix(inside,1.0,uA.w);
  c*=vis*0.94;

  // verre
  vec2 e=vec2(1.0,0.0);
  vec2 g=vec2(sh(p+e.xy)-sh(p-e.xy),sh(p+e.yx)-sh(p-e.yx));
  vec2 n=normalize(g+vec2(1e-5));
  float d=uB.y*9.0;
  vec3 rim=vec3(exp(-abs(sd-d)/1.5),exp(-abs(sd)/1.4),exp(-abs(sd+d)/1.5));
  float rimIn=exp(-max(-sd,0.0)/11.0)*step(sd,0.0);
  float a=uD.y*0.6-0.8;
  vec2 L=vec2(cos(a),sin(a));
  float spec=pow(max(dot(n,L),0.0),3.0)+0.35*pow(max(dot(-n,L),0.0),4.0);
  float boost=1.0+uD.z*0.9;
  vec3 glass=rim*(0.26+0.55*spec)*boost*vec3(0.82,0.9,1.0)+rimIn*(0.12+0.2*spec)*boost*vec3(0.75,0.85,1.0);
  glass+=inside*vec3(0.010,0.013,0.021)*(0.5+0.5*u);
  float gl=(exp(-abs(sd-14.0)/1.2)+0.6*exp(-abs(sd-28.0)/1.2))*pow(abs(n.x),2.0)*uD.x;
  glass+=vec3(0.55,0.6,0.7)*gl*0.30;
  float halo=exp(-max(sd,0.0)/75.0)*uD.w*0.055;
  vec3 col=c+glass*uA.z+vec3(0.45,0.55,0.8)*halo*uA.z;
  col+=(hash(gl_FragCoord.xy)-0.5)/255.0;
  gl_FragColor=vec4(col,1.0);
}`;
export class DownloadFX {
    constructor(canvas, o) {
        this.canvas = canvas;
        this.o = o;
        this.loc = {};
        this.raf = 0;
        this.last = 0;
        this.t = 0;
        this.idle = 0;
        this.hover = 0;
        this.hoverTarget = 0;
        this.playing = false;
        this.stopAt = Infinity;
        this.phase = "intro";
        this.doneFired = false;
        this.scale = 1;
        this.dpr = 1;
        this.ts = [474, 118];
        this.dead = false;
        this.loop = () => {
            this.raf = 0;
            if (this.dead)
                return;
            const now = performance.now();
            const dt = Math.min(0.05, (now - this.last) / 1000);
            this.last = now;
            this.hover += (this.hoverTarget - this.hover) * Math.min(1, dt * 9);
            this.idle += dt;
            if (this.playing) {
                this.t += dt;
                if (this.t >= this.stopAt) {
                    this.t = this.stopAt;
                    this.playing = false;
                    if (this.t >= END) {
                        this.setPhase("text");
                        if (!this.doneFired) {
                            this.doneFired = true;
                            this.o.onDone?.();
                        }
                    }
                    else
                        this.setPhase("tile");
                }
            }
            this.render();
            const settled = this.phase === "text" && Math.abs(this.hover - this.hoverTarget) < 0.002;
            if (!settled)
                this.raf = requestAnimationFrame(this.loop);
        };
    }
    async init() {
        const gl = this.canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false });
        if (!gl)
            return false;
        this.gl = gl;
        const sh = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
                throw new Error(gl.getShaderInfoLog(s) || "shader");
            return s;
        };
        try {
            const p = gl.createProgram();
            gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
            gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS))
                throw new Error("link");
            this.prog = p;
        }
        catch (e) {
            console.error(e);
            return false;
        }
        gl.useProgram(this.prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const a = gl.getAttribLocation(this.prog, "a");
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        for (const n of ["uRes", "uScale", "uIcon", "uText", "uA", "uB", "uC", "uD", "uTS", "uOff"])
            this.loc[n] = gl.getUniformLocation(this.prog, n);
        try {
            await document.fonts.load(`800 120px ${this.o.fontFamily}`, this.o.text);
        }
        catch { /* police de secours */ }
        if (this.dead)
            return false;
        this.makeTextures();
        this.resize();
        this.ro = new ResizeObserver(() => { this.resize(); this.render(); });
        this.ro.observe(this.canvas);
        if (this.o.reducedMotion) {
            this.t = END;
            this.setPhase("text");
            this.render();
        }
        else {
            this.playing = true;
            this.stopAt = this.o.mode === "click" ? (this.o.holdAt ?? HOLD) : END;
            this.last = performance.now();
            this.loop();
        }
        return true;
    }
    /* ---------- textures ---------- */
    makeTextures() {
        const gl = this.gl;
        // pictogramme Download (traits épais arrondis, comme la note de la vidéo)
        const ic = document.createElement("canvas");
        ic.width = ic.height = 1024;
        const x = ic.getContext("2d");
        x.fillStyle = "#000";
        x.fillRect(0, 0, 1024, 1024);
        x.strokeStyle = "#fff";
        x.fillStyle = "#fff";
        x.lineCap = "round";
        x.lineJoin = "round";
        x.lineWidth = 118;
        x.beginPath();
        x.moveTo(512, 150);
        x.lineTo(512, 600);
        x.stroke();
        x.beginPath();
        x.moveTo(300, 410);
        x.lineTo(512, 622);
        x.lineTo(724, 410);
        x.stroke();
        x.beginPath();
        x.moveTo(178, 640);
        x.lineTo(178, 800);
        x.quadraticCurveTo(178, 858, 236, 858);
        x.lineTo(788, 858);
        x.quadraticCurveTo(846, 858, 846, 800);
        x.lineTo(846, 640);
        x.stroke();
        // mot
        const tc = document.createElement("canvas");
        tc.width = 2048;
        tc.height = 512;
        const y = tc.getContext("2d");
        y.fillStyle = "#000";
        y.fillRect(0, 0, 2048, 512);
        y.fillStyle = "#fff";
        y.textAlign = "center";
        y.textBaseline = "alphabetic";
        let size = 300;
        y.font = `800 ${size}px ${this.o.fontFamily}`;
        const wMeasured = y.measureText(this.o.text).width;
        size = Math.min(300, size * (1880 / wMeasured));
        y.font = `800 ${size}px ${this.o.fontFamily}`;
        const met = y.measureText(this.o.text);
        const asc = met.actualBoundingBoxAscent || size * 0.72, desc = met.actualBoundingBoxDescent || size * 0.2;
        y.fillText(this.o.text, 1024, 256 + (asc - desc) / 2);
        const finalW = y.measureText(this.o.text).width;
        // largeur finale du mot ≈ 440 px de design (max), hauteur de texture = largeur/4
        const designW = Math.min(440, 440 * (finalW / 1500)); // mots courts = plus petits
        this.ts = [designW * (2048 / finalW), designW * (2048 / finalW) / 4];
        const mk = (c, unit) => {
            const t = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        mk(ic, 0);
        mk(tc, 1);
        gl.uniform1i(this.loc.uIcon, 0);
        gl.uniform1i(this.loc.uText, 1);
    }
    resize() {
        const c = this.canvas;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(c.clientWidth * this.dpr));
        const h = Math.max(1, Math.round(c.clientHeight * this.dpr));
        if (c.width !== w || c.height !== h) {
            c.width = w;
            c.height = h;
        }
        const s = Math.max(0.4, Math.min(1.5, Math.min(c.clientWidth / 720, c.clientHeight / 900)));
        this.scale = s * this.dpr;
        c.parentElement?.style.setProperty("--dl-s", String(s));
        this.gl.viewport(0, 0, w, h);
    }
    /* ---------- API ---------- */
    setHover(v) { this.hoverTarget = v ? 1 : 0; this.kick(); }
    /** clic : en mode "click", lance la suite (tuile → mot) */
    click() {
        if (this.phase === "tile") {
            this.stopAt = END;
            this.playing = true;
            this.setPhase("busy");
            this.last = performance.now();
            this.kick();
        }
    }
    getPhase() { return this.phase; }
    destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro?.disconnect(); }
    setPhase(p) { if (p !== this.phase) {
        this.phase = p;
        this.o.onPhase?.(p);
    } }
    kick() { if (!this.raf && !this.dead) {
        this.last = performance.now();
        this.loop();
    } }
    render() {
        const gl = this.gl, L = this.loc, t = this.t;
        const hov = this.hover;
        const tilePhase = this.phase === "tile";
        const floatY = tilePhase ? Math.sin(this.idle * 1.4) * 4 : 0;
        let h = track(T.h, t);
        if (t < 1.2)
            h *= 1 + 0.03 * hov * (tilePhase ? 1 : 0);
        const round = track(T.round, t);
        const rad = (0.24 + (1 - 0.24) * round) * h;
        gl.uniform2f(L.uRes, this.canvas.width, this.canvas.height);
        gl.uniform1f(L.uScale, this.scale);
        gl.uniform4f(L.uA, h, rad, track(T.rimA, t), track(T.outside, t));
        gl.uniform4f(L.uB, track(T.m, t), track(T.chroma, t), track(T.streak, t), track(T.twist, t));
        const ts = track(T.textS, t) * (1 + 0.02 * hov * (this.phase === "text" ? 1 : 0));
        gl.uniform4f(L.uC, track(T.iconA, t), track(T.iconS, t), track(T.textA, t), ts);
        gl.uniform4f(L.uD, track(T.ghost, t), this.idle, hov, track(T.halo, t));
        gl.uniform2f(L.uTS, this.ts[0], this.ts[1]);
        gl.uniform2f(L.uOff, 0, floatY);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
}
