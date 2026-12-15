"use client";

import {useEffect, useRef, useState} from "react";
import * as THREE from "three";
import "./DownloadRobotVerification.css";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

type Props = {token: string; linkId: string; preview?: boolean};
type SceneRig = {
  renderer: THREE.WebGLRenderer;
  robot: THREE.Group;
  eyes: THREE.MeshStandardMaterial[];
  arms: THREE.Group[];
  shield: THREE.Mesh;
  shieldLines: THREE.LineSegments;
  rings: THREE.Mesh[];
  dispose: () => void;
};

export default function DownloadRobotVerification({token, linkId, preview = false}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SceneRig | null>(null);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Cliquez sur le robot blanc pour continuer.");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const widgetId = useRef<string | null>(null);
  const startedAt = useRef(0);
  const challengeRef = useRef("");
  const completedRef = useRef(false);
  const waitingRef = useRef(false);
  const startedRef = useRef(false);
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (preview) setVisible(true);
    const begin = () => {
      setVisible(true);
      setStarted(false);
      startedRef.current = false;
      setChallengeToken("");
      challengeRef.current = "";
      completedRef.current = false;
      waitingRef.current = false;
      setProgress(0);
      setError("");
      setVerified(false);
      verifiedRef.current = false;
      setMessage("Cliquez sur le robot blanc pour continuer.");
    };
    window.addEventListener("download:verification-start", begin);
    return () => window.removeEventListener("download:verification-start", begin);
  }, []);

  useEffect(() => {
    if (!visible || !canvasRef.current) return;
    let alive = true;
    let frame = 0;
    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 1.15, 7.6);
    camera.lookAt(0, 0.85, 0);

    const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: "high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    scene.add(new THREE.HemisphereLight(0xdcecff, 0x111827, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 3.1);
    key.position.set(-3, 5, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x27d9ff, 24, 12);
    rim.position.set(3, 2, -2);
    scene.add(rim);
    const fill = new THREE.PointLight(0x8bbcff, 9, 10);
    fill.position.set(-3, 1, 3);
    scene.add(fill);

    const robot = new THREE.Group();
    robot.position.y = 1.12;
    scene.add(robot);

    const white = new THREE.MeshPhysicalMaterial({color:0xf5f8ff, metalness:0.22, roughness:0.24, clearcoat:1, clearcoatRoughness:0.12});
    const whiteMetal = new THREE.MeshStandardMaterial({color:0xcbd5e1, metalness:0.62, roughness:0.24});
    const dark = new THREE.MeshPhysicalMaterial({color:0x050a14, metalness:0.55, roughness:0.12, clearcoat:1});
    const blueEye = new THREE.MeshStandardMaterial({color:0x66e8ff, emissive:0x12bfff, emissiveIntensity:3.5, metalness:0.1, roughness:0.18});
    const eyes: THREE.MeshStandardMaterial[] = [];

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.76, 48, 36), white);
    torso.scale.set(0.82, 1.13, 0.67);
    robot.add(torso);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), dark);
    visor.scale.set(0.57, 0.255, 0.105);
    visor.position.set(0, 0.35, 0.49);
    robot.add(visor);

    for (const x of [-0.205, 0.205]) {
      const eye = blueEye.clone();
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.066, 24, 18), eye);
      mesh.position.set(x, 0.35, 0.592);
      robot.add(mesh);
      eyes.push(eye);
      const glow = new THREE.PointLight(0x32dfff, 1.8, 1.1);
      glow.position.copy(mesh.position);
      robot.add(glow);
    }

    const chestBadge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.055, 6),
      new THREE.MeshStandardMaterial({color:0x0c1d30, metalness:0.8, roughness:0.2, emissive:0x073c5a, emissiveIntensity:0.5})
    );
    chestBadge.rotation.x = Math.PI / 2;
    chestBadge.position.set(0, -0.29, 0.48);
    robot.add(chestBadge);
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), new THREE.MeshStandardMaterial({color:0x6cecff, emissive:0x21cfff, emissiveIntensity:2.4}));
    chestCore.position.set(0, -0.29, 0.53);
    robot.add(chestCore);

    const arms: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.61, 0.02, 0);
      robot.add(shoulder);
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 20), whiteMetal);
      shoulder.add(joint);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.34, 5, 12), white);
      upper.position.set(side * 0.04, -0.28, 0);
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.set(side * 0.04, -0.48, 0);
      shoulder.add(elbow);
      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), whiteMetal);
      elbow.add(elbowJoint);
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 5, 12), white);
      forearm.position.set(side * 0.025, -0.27, 0);
      elbow.add(forearm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), whiteMetal);
      hand.scale.set(0.9, 0.72, 0.8);
      hand.position.set(side * 0.025, -0.52, 0);
      elbow.add(hand);
      arms.push(shoulder);
    }

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 5, 12), whiteMetal);
      leg.position.set(side * 0.25, -0.82, 0.02);
      robot.add(leg);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), white);
      foot.scale.set(1.15, 0.48, 1.25);
      foot.position.set(side * 0.25, -1.03, 0.11);
      robot.add(foot);
    }

    const floor = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64), new THREE.MeshBasicMaterial({color:0x06111e, transparent:true, opacity:0.42}));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.48;
    scene.add(floor);

    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.85 + i * 0.28, 0.009 + (i % 2) * 0.003, 8, 120),
        new THREE.MeshBasicMaterial({color:0x35dfff, transparent:true, opacity:0.58 - i * 0.08})
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -1.43 + i * 0.006;
      ring.scale.set(1, 0.43 + i * 0.09, 1);
      scene.add(ring);
      rings.push(ring);
    }

    const shieldMaterial = new THREE.MeshPhysicalMaterial({color:0x35ff9a, emissive:0x0bbd68, emissiveIntensity:0.65, transparent:true, opacity:0, roughness:0.14, metalness:0.12, transmission:0.18, side:THREE.DoubleSide, depthWrite:false});
    const shield = new THREE.Mesh(new THREE.SphereGeometry(1.88, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), shieldMaterial);
    shield.position.y = 0.98;
    scene.add(shield);
    const shieldWireMaterial = new THREE.LineBasicMaterial({color:0x48ffad, transparent:true, opacity:0, depthWrite:false});
    const shieldLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.9, 1)), shieldWireMaterial);
    shieldLines.position.y = 0.98;
    scene.add(shieldLines);

    const resize = () => {
      if (!alive) return;
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 540 ? 8.5 : 7.6;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const clock = new THREE.Clock();
    const animate = () => {
      if (!alive) return;
      frame = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const scanning = startedRef.current && !verifiedRef.current;
      const success = verifiedRef.current;
      robot.position.y = 1.12 + Math.sin(elapsed * 1.35) * 0.075;
      if (scanning) {
        const scan = Math.min(1, (performance.now() - startedAt.current) / 4000);
        robot.rotation.y = Math.sin(scan * Math.PI * 5) * 0.58;
        robot.rotation.x = Math.sin(scan * Math.PI * 3) * 0.08;
        arms[0].rotation.z = THREE.MathUtils.lerp(0.12, 0.78, Math.sin(scan * Math.PI) ** 2);
        arms[1].rotation.z = THREE.MathUtils.lerp(-0.12, -0.78, Math.sin(scan * Math.PI) ** 2);
        eyes.forEach(eye => {
          eye.color.set("#66e8ff");
          eye.emissive.set("#12bfff");
          eye.emissiveIntensity = 3.8 + Math.sin(elapsed * 18) * 1.2;
        });
        rim.color.set("#27d9ff");
        rings.forEach((ring, index) => {
          ring.material = ring.material as THREE.MeshBasicMaterial;
          (ring.material as THREE.MeshBasicMaterial).color.set("#35dfff");
          ring.rotation.z = elapsed * (0.4 + index * 0.12);
        });
      } else if (success) {
        robot.rotation.y = Math.sin(elapsed * 0.7) * 0.05;
        robot.rotation.x = 0;
        arms[0].rotation.z = 0.12;
        arms[1].rotation.z = -0.12;
        eyes.forEach(eye => {
          eye.color.set("#64ffae");
          eye.emissive.set("#12f58a");
          eye.emissiveIntensity = 4.2;
        });
        rim.color.set("#22f59a");
        (shield.material as THREE.MeshPhysicalMaterial).opacity = 0.16 + Math.sin(elapsed * 2) * 0.025;
        (shieldLines.material as THREE.LineBasicMaterial).opacity = 0.82;
        shield.scale.setScalar(1 + Math.sin(elapsed * 2) * 0.012);
        rings.forEach(ring => (ring.material as THREE.MeshBasicMaterial).color.set("#35ff9a"));
      } else {
        robot.rotation.y = Math.sin(elapsed * 0.42) * 0.1;
        robot.rotation.x = 0;
        arms[0].rotation.z = 0.12 + Math.sin(elapsed * 1.2) * 0.025;
        arms[1].rotation.z = -0.12 - Math.sin(elapsed * 1.2) * 0.025;
        eyes.forEach(eye => {
          eye.color.set("#66e8ff");
          eye.emissive.set("#12bfff");
          eye.emissiveIntensity = 3.5;
        });
        rim.color.set("#27d9ff");
        rings.forEach((ring, index) => {
          ring.rotation.z = elapsed * (0.12 + index * 0.05);
          (ring.material as THREE.MeshBasicMaterial).color.set("#35dfff");
        });
      }
      renderer.render(scene, camera);
    };
    animate();

    const dispose = () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose();
    };
    sceneRef.current = {renderer, robot, eyes, arms, shield, shieldLines, rings, dispose};
    return () => {
      dispose();
      sceneRef.current = null;
    };
  }, [visible]);

  useEffect(() => {
    startedRef.current = started;
    verifiedRef.current = verified;
  }, [started, verified]);

  useEffect(() => {
    if (!visible || preview) return;
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey) {
      setError("La vérification de sécurité n'est pas configurée. Contactez le support.");
      return;
    }
    let cancelled = false;
    let script = document.querySelector<HTMLScriptElement>('script[data-turnstile="download"]');
    const render = () => {
      if (cancelled || !window.turnstile) return;
      const target = document.getElementById("dl-robot-turnstile");
      if (!target || widgetId.current) return;
      widgetId.current = window.turnstile.render(target, {
        sitekey: siteKey,
        action: "download",
        theme: "dark",
        callback: (value: string) => {
          challengeRef.current = value;
          waitingRef.current = false;
          setChallengeToken(value);
        },
        "expired-callback": () => {
          challengeRef.current = "";
          setChallengeToken("");
        },
        "error-callback": () => setError("La vérification a échoué. Réessayez.")
      });
    };
    if (!script) {
      script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "download";
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    if (window.turnstile) render();
    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [visible, preview]);

  useEffect(() => {
    if (!started || preview) return;
    let raf = 0;
    let requestInFlight = false;
    const animate = () => {
      const elapsed = (performance.now() - startedAt.current) / 4000;
      const next = Math.min(100, Math.floor(elapsed * 100));
      setProgress(current => current === next ? current : next);
      if (next < 100) {
        raf = requestAnimationFrame(animate);
        return;
      }
      if (challengeRef.current && !requestInFlight && !completedRef.current) {
        requestInFlight = true;
        completedRef.current = true;
        void consume(challengeRef.current);
      } else if (!completedRef.current) {
        if (!waitingRef.current) {
          waitingRef.current = true;
          setMessage("Analyse terminée. Validation de sécurité en attente…");
        }
        raf = requestAnimationFrame(animate);
      }
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [started, challengeToken, preview]);

  async function consume(proof: string) {
    setMessage("Vérification en cours côté serveur…");
    try {
      const response = await fetch("/api/downloads/consume", {
        method: "POST",
        headers: {"Content-Type": "application/json", Accept: "application/json"},
        body: JSON.stringify({token, linkId, turnstileToken: proof}),
        cache: "no-store"
      });
      const result = await response.json();
      const destination = new URL(String(result?.url || ""));
      if (!response.ok || !["https:", "http:"].includes(destination.protocol)) {
        throw new Error(result?.error || "Téléchargement indisponible. Réessayez.");
      }
      setProgress(100);
      setVerified(true);
      verifiedRef.current = true;
      setMessage("Vérification terminée. Redirection en cours…");
      window.setTimeout(() => window.location.assign(destination.href), 2500);
    } catch (e) {
      completedRef.current = false;
      setStarted(false);
      startedRef.current = false;
      setProgress(0);
      setError(e instanceof Error ? e.message : "Une erreur est survenue. Réessayez.");
      setMessage("La vérification n'a pas abouti.");
    }
  }

  function start() {
    if (started || error || preview) return;
    startedAt.current = performance.now();
    completedRef.current = false;
    setStarted(true);
    startedRef.current = true;
    setMessage("Analyse de votre navigateur. Ne fermez pas cette page.");
  }

  if (!visible) return null;
  if (preview) return <div className="dl-robot-overlay"><section className="dl-robot-card"><p>Aperçu de la vérification anti-robot</p><div className="dl-robot-canvas-wrap"><canvas ref={canvasRef} className="dl-robot-canvas"/></div><p>Animation de démonstration — aucun téléchargement ne sera déclenché.</p></section></div>;

  return <div className="dl-robot-overlay" role="dialog" aria-modal="true" aria-labelledby="dl-robot-title">
    <section className="dl-robot-card">
      <span className="dl-robot-badge">Vérification de sécurité</span>
      <h1 id="dl-robot-title">{verified ? "Vérifié !" : started ? "Vérification en cours…" : "Vérifions que vous n'êtes pas un robot"}</h1>
      <p className="dl-robot-description">{message}</p>
      <button type="button" className={"dl-robot-canvas-wrap" + (started ? " scanning" : "") + (verified ? " verified" : "")} onClick={start} disabled={started || !!error || verified} aria-label="Démarrer la vérification en cliquant sur le robot">
        <canvas ref={canvasRef} className="dl-robot-canvas" aria-hidden="true"/>
        {!started && !verified && <span className="dl-robot-click-hint">CLIQUEZ SUR LE ROBOT</span>}
        {verified && <span className="dl-robot-success-mark">✓</span>}
      </button>
      {started && <div className="dl-robot-progress"><span style={{width: progress + "%"}}/></div>}
      {started && <p className="dl-robot-percent">{progress}% <span aria-hidden="true">·</span> 00:0{Math.max(0, 4 - Math.floor(progress / 25))}</p>}
      <div id="dl-robot-turnstile" className="dl-robot-turnstile"/>
      {error && <p className="dl-robot-error" role="alert">{error}</p>}
      <p className="dl-robot-footnote">Protection anti-robot sécurisée.</p>
    </section>
  </div>;
}
