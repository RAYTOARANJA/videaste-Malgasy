"use client";

import {useEffect} from "react";
import "./DownloadExperience.css";

type Props = {
  token?: string;
  linkId?: string;
  preview?: boolean;
  previewBackgroundType?: string;
  previewBackgroundUrl?: string;
};

export default function DownloadExperience({
  token = "",
  linkId = "",
  preview = false,
  previewBackgroundType = "color",
  previewBackgroundUrl = ""
}: Props) {
  useEffect(() => {
    const root = document.getElementById("download-stage");
    if (!root) return;

    const byId = (id: string) => document.getElementById(id);
    const bg = byId("dl-bg")!;
    const shade = byId("dl-shade")!;
    const ext = byId("dl-ext")!;
    const logo = byId("dl-logo") as HTMLButtonElement;
    const dash = byId("dl-dash")!;
    const oc = byId("dl-oc") as unknown as SVGPathElement;
    const oa = byId("dl-oa") as unknown as SVGPathElement;
    const line = byId("dl-line")!;
    const fillG = byId("dl-fill")!;
    const arrowF = byId("dl-arrow")!;
    const glow = byId("dl-glow")!;
    const tint = byId("dl-tint")!;
    const cur = byId("dl-cur")!;
    const hint = byId("dl-hint")!;
    const again = byId("dl-again")!;
    const toast = byId("dl-toast")!;

    const safeUrl = (value: unknown) => {
      try {
        const parsed = new URL(String(value || "").trim());
        return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
      } catch {
        return "";
      }
    };

    function setBackground(type: string, rawUrl: string) {
      const url = safeUrl(rawUrl);
      bg.innerHTML = "";
      (bg as HTMLElement).style.backgroundImage = "";
      (bg as HTMLElement).style.backgroundColor = "#000";
      (shade as HTMLElement).style.opacity = type === "color" || !url ? "0" : "1";
      if (!url || type === "color") return;

      if (type === "image") {
        (bg as HTMLElement).style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
      } else if (type === "video" || type === "mp4") {
        const video = document.createElement("video");
        video.src = url;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        bg.appendChild(video);
        video.play().catch(() => {});
      } else if (type === "youtube") {
        const match = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
        if (!match) return;
        const frame = document.createElement("iframe");
        frame.src = "https://www.youtube.com/embed/" + match[1] + "?autoplay=1&mute=1&controls=0&loop=1&playlist=" + match[1] + "&modestbranding=1&playsinline=1";
        frame.allow = "autoplay";
        bg.appendChild(frame);
      } else if (type === "vimeo") {
        const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        if (!match) return;
        const frame = document.createElement("iframe");
        frame.src = "https://player.vimeo.com/video/" + match[1] + "?background=1&autoplay=1&loop=1&muted=1";
        frame.allow = "autoplay";
        bg.appendChild(frame);
      }
    }

    async function loadBackground() {
      if (preview) {
        setBackground(previewBackgroundType, previewBackgroundUrl);
        return;
      }
      try {
        const response = await fetch("/api/download-settings", {cache: "no-store"});
        if (!response.ok) throw new Error();
        const settings = await response.json();
        setBackground(settings.backgroundType || "color", settings.backgroundUrl || "");
      } catch {
        setBackground("color", "");
      }
    }

    const CLOUD = "M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z";
    const NS = "http://www.w3.org/2000/svg";
    const N = 16;
    const layers: SVGSVGElement[] = [];

    for (let i = N; i >= 1; i--) {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "70 130 460 330");
      svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible;opacity:0;transform:translateZ(" + (-i * 1.5) + "px)";
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", CLOUD);
      path.setAttribute("fill", i > N - 3 ? "#0707a0" : (i % 2 ? "#1010c4" : "#0c0cb0"));
      svg.appendChild(path);
      ext.appendChild(svg);
      layers.push(svg);
    }
    (ext as HTMLElement).style.cssText = "position:absolute;inset:0;transform-style:preserve-3d";

    const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
    const eIO = (x: number) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const eO = (x: number) => 1 - Math.pow(1 - x, 3);
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const BIG = 2.1;
    let phase = "intro";
    let t0 = performance.now();
    let outT = 0;
    let raf = 0;

    function draw(o: any) {
      const width = logo.offsetWidth;
      const unit = width / 460;
      logo.style.transform = "translateY(" + (o.y || 0) + "px) scale(" + o.s + ") rotateX(" + o.rx + "deg) rotateY(" + o.ry + "deg) rotateZ(" + o.rz + "deg)";
      oc.style.strokeDashoffset = String(1 - o.oc);
      oa.style.strokeDashoffset = String(1 - o.oa);
      (line as HTMLElement).style.opacity = String(o.lineOp);
      fillG.setAttribute("opacity", String(o.fill));
      arrowF.setAttribute("fill", o.arrow);
      layers.forEach(layer => layer.style.opacity = String(o.ext));
      (dash as HTMLElement).style.opacity = String(o.dashOp);
      (dash as HTMLElement).style.transform = "scaleX(" + o.dashS + ")";
      (glow as HTMLElement).style.opacity = String(o.glow);
      (glow as HTMLElement).style.transform = "scale(" + (o.s * .55 + .45) + ")";
      (tint as HTMLElement).style.opacity = String(o.tint);
      (cur as HTMLElement).style.opacity = String(o.curOp);
      (cur as HTMLElement).style.transform = "translate(" + (o.cx * unit) + "px," + (o.cy * unit) + "px) scale(" + o.cs + ")";
    }

    function introState(t: number) {
      const o: any = {s:.85,rx:0,ry:0,rz:0,y:0,oc:0,oa:0,lineOp:1,fill:0,arrow:"#9c9dff",ext:0,dashOp:0,dashS:.4,glow:0,tint:0,curOp:0,cx:-330,cy:190,cs:1};
      o.dashOp = seg(t,0,.12) * (1 - seg(t,.4,.62));
      o.dashS = lerp(.35,1.1,eO(seg(t,0,.5)));
      o.oc = eIO(seg(t,.35,1.1));
      o.oa = eIO(seg(t,.6,1.2));
      const move = eO(seg(t,.8,1.7));
      o.cx = lerp(-330,0,move);
      o.cy = lerp(190,48,move);
      o.curOp = seg(t,.8,1.0);
      const press = seg(t,1.78,1.88) - seg(t,1.88,2.0);
      o.cs = 1 - .25 * press;
      const fill = eIO(seg(t,1.9,2.6));
      o.fill = fill;
      o.lineOp = 1 - seg(t,2.0,2.5);
      o.glow = .55 * fill;
      o.tint = .8 * fill;
      o.ext = fill;
      o.arrow = "#9c9dff";
      const exit = eIO(seg(t,2.2,2.9));
      o.cx = lerp(o.cx,360,exit);
      o.curOp *= 1 - seg(t,2.7,3.0);
      const grow = eIO(seg(t,3.0,3.9));
      o.s = lerp(.85,BIG,grow);
      o.ry = -17 * grow;
      o.rx = 9 * grow;
      o.rz = -5 * grow;
      o.glow = lerp(o.glow,1,grow);
      o.arrow = "rgb(" + Math.round(lerp(156,255,grow)) + "," + Math.round(lerp(157,255,grow)) + ",255)";
      return o;
    }

    function readyState(time: number) {
      const o = introState(9);
      o.s = BIG;
      o.ry = -17 + Math.sin(time * 1.1) * 3;
      o.rx = 9 + Math.cos(time * .8) * 2;
      o.rz = -5 + Math.sin(time * .7);
      o.y = Math.sin(time * 1.3) * 4;
      o.glow = .9 + .1 * Math.sin(time * 2);
      return o;
    }

    function outState(progress: number) {
      const o = readyState(outT);
      const ease = eIO(progress);
      o.s = lerp(BIG,.02,ease);
      o.ry = lerp(o.ry,0,ease);
      o.rx = lerp(o.rx,0,ease);
      o.rz = lerp(o.rz,0,ease);
      o.glow *= 1 - ease;
      o.tint = .8 * (1 - ease * .8);
      o.y = 0;
      return o;
    }

    async function finish() {
      if (preview) {
        toast.textContent = "Aperçu : redirection désactivée";
        toast.classList.add("on");
        again.classList.add("on");
        return;
      }
      if (!token || !linkId) {
        toast.textContent = "Lien de téléchargement indisponible.";
        toast.classList.add("on");
        again.classList.add("on");
        return;
      }
      const form = new FormData();
      form.set("token", token);
      form.set("linkId", linkId);
      try {
        const response = await fetch("/api/downloads/consume", {
          method: "POST",
          body: form,
          headers: {Accept: "application/json"},
          cache: "no-store"
        });
        const result = await response.json();
        const destination = safeUrl(result?.url);
        if (!response.ok || !destination) throw new Error(result?.error || "Téléchargement indisponible. Réessaie.");
        window.location.assign(destination);
      } catch (error) {
        toast.textContent = error instanceof Error ? error.message : "Une erreur est survenue. Réessaie.";
        toast.classList.add("on");
        again.classList.add("on");
      }
    }

    function setReady() {
      phase = "ready";
      t0 = performance.now();
      logo.disabled = false;
      logo.classList.add("ready");
      logo.setAttribute("aria-label","Télécharger");
      hint.classList.add("on");
      logo.focus({preventScroll:true});
    }

    function go() {
      if (phase !== "ready") return;
      phase = "out";
      outT = performance.now();
      hint.classList.remove("on");
      logo.disabled = true;
      logo.classList.remove("ready");
    }

    function replay() {
      toast.classList.remove("on");
      again.classList.remove("on");
      hint.classList.remove("on");
      logo.disabled = true;
      phase = "intro";
      t0 = performance.now();
    }

    function frame(now: number) {
      if (phase === "intro") {
        const time = (now - t0) / 1000;
        draw(introState(time));
        if (time >= 4.2) setReady();
      } else if (phase === "ready") {
        draw(readyState((now - t0) / 1000));
      } else if (phase === "out") {
        const progress = clamp((now - outT) / 820);
        draw(outState(progress));
        if (progress >= 1) {
          phase = "done";
          void finish();
        }
      }
      raf = requestAnimationFrame(frame);
    }

    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted && !preview) window.location.reload(); };
    window.addEventListener("pageshow", onPageShow);

    logo.addEventListener("click", go);
    hint.addEventListener("click", go);
    again.addEventListener("click", replay);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      requestAnimationFrame(() => {
        t0 = performance.now();
        setReady();
      });
    }
    raf = requestAnimationFrame(frame);
    void loadBackground();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pageshow", onPageShow);
      logo.removeEventListener("click", go);
      hint.removeEventListener("click", go);
      again.removeEventListener("click", replay);
      ext.innerHTML = "";
    };
  }, [token, linkId, preview, previewBackgroundType, previewBackgroundUrl]);

  return <div id="download-stage">
    <div id="dl-bg"></div>
    <div id="dl-shade"></div>
    <div id="dl-tint"></div>
    <div id="dl-glow"></div>
    <div id="dl-scene">
      <div id="dl-dash"></div>
      <button id="dl-logo" type="button" aria-label="Télécharger" disabled>
        <div id="dl-ext"></div>
        <svg viewBox="70 130 460 330" aria-hidden="true">
          <defs>
            <linearGradient id="dl-gF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b8cff"/><stop offset=".35" stopColor="#3a3aff"/><stop offset="1" stopColor="#0c0cc8"/></linearGradient>
            <radialGradient id="dl-gH" cx=".42" cy=".62" r=".5"><stop offset="0" stopColor="#b9baff" stopOpacity=".75"/><stop offset="1" stopColor="#3030ff" stopOpacity="0"/></radialGradient>
            <linearGradient id="dl-gR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff"/><stop offset=".45" stopColor="#9a9bff"/><stop offset="1" stopColor="#4a4aff" stopOpacity=".6"/></linearGradient>
            <clipPath id="dl-cc"><path d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z"/></clipPath>
            <filter id="dl-bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
            <filter id="dl-ag" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <g id="dl-fill" opacity="0">
            <path d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z" fill="url(#dl-gF)"/>
            <path d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z" fill="url(#dl-gH)"/>
            <g clipPath="url(#dl-cc)"><path d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z" fill="none" stroke="#aeb0ff" strokeOpacity=".7" strokeWidth="22" filter="url(#dl-bl)"/></g>
            <path d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z" fill="none" stroke="url(#dl-gR)" strokeWidth="5"/>
            <path id="dl-arrow" d="M272 242H327V305H384L299 392L214 305H272Z" fill="#9c9dff" filter="url(#dl-ag)"/>
          </g>
          <g id="dl-line" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round">
            <path id="dl-oc" pathLength="1" strokeDasharray="1" strokeDashoffset="1" d="M190 432C130 432 92 390 92 330C92 275 135 235 188 230C200 185 245 158 300 158C360 158 410 200 428 262C470 268 503 300 503 340C503 395 465 432 410 432Z"/>
            <path id="dl-oa" pathLength="1" strokeDasharray="1" strokeDashoffset="1" d="M272 242H327V305H384L299 392L214 305H272Z"/>
          </g>
        </svg>
      </button>
      <svg id="dl-cur" viewBox="0 0 24 34"><path d="M2 2V28L9 22L14 32L19 30L14 20H23Z" fill="#8b8cff" stroke="#0a0a30" strokeWidth="2" strokeLinejoin="round"/></svg>
    </div>
    <div id="dl-hint">Cliquez ici pour télécharger</div>
    <button id="dl-again" type="button">Rejouer</button>
    <div id="dl-toast"></div>
  </div>;
}
