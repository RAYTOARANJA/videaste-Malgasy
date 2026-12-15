"use client";

/**
 * Vérification « je ne suis pas un robot » avec l'animation 3D.
 *
 * - Au repos : la première image de la vidéo reste affichée, le robot flotte.
 * - Au clic sur le robot blanc : la vidéo 3D se lance (retournement, scan jaune,
 *   bouclier vert). Les fonds, les textes et la barre suivent le temps de la vidéo.
 * - Quand la vidéo arrive sur l'image du bouclier : redirection vers `redirectUrl`.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import "./robot-verification.css";

export type RobotVerificationTexts = {
  eyebrow: string;
  idleTitle: string;
  idleSub: string;
  hint: string;
  scanTitle: string;
  scanSub: string;
  okTitle: string;
  /** {label} est remplacé par `redirectLabel` */
  okSub: string;
  continueBtn: string;
  replay: string;
  videoMissing: string;
};

export type RobotVerificationProps = {
  /** Lien vers lequel le client est redirigé quand il est vérifié (ton lien Trial Dropbox). */
  redirectUrl: string;
  /** Nom affiché dans « Redirection vers … » */
  redirectLabel?: string;
  videoSrc?: string;
  posterSrc?: string;
  /** Repères dans la vidéo, en secondes */
  scanAt?: number; // le fond devient brun
  okBgAt?: number; // le fond devient vert
  okAt?: number; // le bouclier est formé : « Vérifié ! »
  endAt?: number; // la vidéo s'arrête ici (juste avant que le bouclier disparaisse)
  /** Pause (ms) entre la fin de la vidéo et la redirection */
  redirectDelay?: number;
  /** true = aucun redirect réel + bouton « Rejouer » (pour tester) */
  demo?: boolean;
  texts?: Partial<RobotVerificationTexts>;
};

const DEFAULT_TEXTS: RobotVerificationTexts = {
  eyebrow: "Vérification de sécurité",
  idleTitle: "Vérifions que vous n'êtes pas un robot",
  idleSub: "Cliquez sur le robot blanc pour continuer.",
  hint: "Cliquez sur le robot",
  scanTitle: "Vérification en cours…",
  scanSub: "Analyse de votre navigateur. Ne fermez pas cette page.",
  okTitle: "Vérifié !",
  okSub: "Vous êtes bien un humain. Redirection vers {label}…",
  continueBtn: "Continuer maintenant",
  replay: "Rejouer l'aperçu",
  videoMissing:
    "La vidéo robot.mp4 est introuvable : vérifie le dossier public/verification.",
};

type Grp = "idle" | "scan" | "ok";
type Bg = "idle" | "scan" | "ok";

export function RobotVerification({
  redirectUrl,
  redirectLabel = "Trial Dropbox",
  videoSrc = "/verification/robot.mp4",
  posterSrc = "/verification/robot-poster.jpg",
  scanAt = 1.9,
  okBgAt = 4.6,
  okAt = 4.8,
  endAt = 7.1,
  redirectDelay = 700,
  demo = false,
  texts,
}: RobotVerificationProps) {
  const X = { ...DEFAULT_TEXTS, ...texts };

  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const finishedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [grp, setGrp] = useState<Grp>("idle");
  const [bg, setBg] = useState<Bg>("idle");
  const [error, setError] = useState(false);

  const go = useCallback(() => {
    if (!demo) window.location.assign(redirectUrl);
  }, [demo, redirectUrl]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    /* on met en pause : l'image du bouclier reste affichée (sans « seek », donc sans risque) */
    videoRef.current?.pause();
    barRef.current?.style.setProperty("--rv-p", "100%");
    setGrp("ok");
    setBg("ok");
    timerRef.current = setTimeout(go, redirectDelay);
  }, [go, redirectDelay]);

  /** clic sur le robot : on lance l'animation 3D */
  const start = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const v = videoRef.current;
    setGrp("scan");
    if (!v) return;
    if (v.currentTime > 0.05) {
      try {
        v.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => setError(true));
  }, []);

  /** (aperçu seulement) revenir à l'état de repos */
  const reset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const v = videoRef.current;
    if (v) {
      v.pause();
      try {
        v.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    startedRef.current = false;
    finishedRef.current = false;
    barRef.current?.style.setProperty("--rv-p", "0%");
    setGrp("idle");
    setBg("idle");
  }, []);

  /** boucle : flottement au repos, puis fonds / textes / barre suivent le temps de la vidéo */
  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = (now: number) => {
      const v = videoRef.current;
      const wrap = wrapRef.current;
      if (v && wrap) {
        if (!startedRef.current) {
          wrap.style.setProperty(
            "translate",
            reduce ? "0 0" : `0 ${(5 * Math.sin(now / 520)).toFixed(2)}px`,
          );
        } else {
          wrap.style.setProperty("translate", "0 0");
          const t = v.currentTime;
          setBg(t >= okBgAt ? "ok" : t >= scanAt ? "scan" : "idle");
          setGrp(t >= okAt ? "ok" : "scan");
          if (!finishedRef.current) {
            barRef.current?.style.setProperty(
              "--rv-p",
              `${(Math.min(1, t / endAt) * 100).toFixed(1)}%`,
            );
            if (t >= endAt || v.ended) finish();
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [scanAt, okBgAt, okAt, endAt, finish]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      start();
    }
  };

  return (
    <main
      className={`rv-stage${demo ? " rv-is-demo" : ""}`}
      data-grp={grp}
      data-bg={bg}
    >
      <div className="rv-bg rv-b-idle" />
      <div className="rv-bg rv-b-scan" />
      <div className="rv-bg rv-b-ok" />

      <div className="rv-center">
        <div className={`rv-scene${error ? " rv-err" : ""}`}>
          {/* l'animation 3D */}
          <div className="rv-vidwrap" ref={wrapRef}>
            <video
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              poster={posterSrc}
              aria-hidden="true"
              onError={() => setError(true)}
              onEnded={finish}
              onLoadedMetadata={(e) => {
                try {
                  e.currentTarget.currentTime = 0;
                } catch {
                  /* ignore */
                }
              }}
            >
              <source
                src={videoSrc}
                type="video/mp4"
                onError={() => setError(true)}
              />
            </video>
          </div>

          {/* LE ROBOT BLANC : c'est lui qu'on clique */}
          <button
            type="button"
            className="rv-robot-btn"
            onClick={start}
            onKeyDown={onKeyDown}
            aria-label="Cliquer sur le robot pour confirmer que vous n'êtes pas un robot"
          />
          <p className="rv-verr">{X.videoMissing}</p>
        </div>

        <section className="rv-copy" aria-live="polite">
          <p className="rv-eyebrow">{X.eyebrow}</p>

          <div className="rv-t rv-t-idle">
            <h1>{X.idleTitle}</h1>
            <p>{X.idleSub}</p>
            <span className="rv-hint">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              <span>{X.hint}</span>
            </span>
          </div>

          <div className="rv-t rv-t-scan">
            <h1>{X.scanTitle}</h1>
            <p>{X.scanSub}</p>
          </div>

          <div className="rv-t rv-t-ok">
            <h1>{X.okTitle}</h1>
            <p>{X.okSub.replace("{label}", redirectLabel)}</p>
            <div className="rv-actions">
              <a
                className="rv-btn"
                href={redirectUrl}
                {...(demo ? { target: "_blank", rel: "noopener" } : {})}
              >
                {X.continueBtn}
              </a>
              {demo && (
                <button type="button" className="rv-btn rv-sec" onClick={reset}>
                  {X.replay}
                </button>
              )}
            </div>
            {demo && (
              <p className="rv-demo-note">
                Aperçu : la redirection est simulée. En production, la page ira
                vers <code>{redirectUrl}</code>.
              </p>
            )}
          </div>

          <div className="rv-bar" aria-hidden="true">
            <i ref={barRef} />
          </div>
        </section>
      </div>
    </main>
  );
}

export default RobotVerification;
