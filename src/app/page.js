"use client";

import { useState, useEffect, useCallback, useMemo, Suspense, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import styles from "./page.module.css";

// ══════════════════════════════════════════════════════════
// AUDIO — Web Audio API
// ══════════════════════════════════════════════════════════
let _ctx = null;
const AC = () => {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  return _ctx;
};

function playCreak() {
  try {
    const ctx = AC();
    const sr = ctx.sampleRate;
    const creak = ctx.createBuffer(1, sr * 2.4, sr);
    const d = creak.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 1.2) * (1 - Math.exp(-t * 8));
      const freq = 90 + Math.sin(t * 2.2) * 35 + t * 20;
      d[i] = env * (
        Math.sin(2 * Math.PI * freq * t) * 0.5 +
        Math.sin(2 * Math.PI * freq * 1.6 * t) * 0.2 +
        (Math.random() * 2 - 1) * 0.04 * Math.exp(-t * 3)
      );
    }
    const squeak = ctx.createBuffer(1, sr * 0.8, sr);
    const sq = squeak.getChannelData(0);
    for (let i = 0; i < sq.length; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 4) * (1 - Math.exp(-t * 20));
      sq[i] = env * Math.sin(2 * Math.PI * (480 - t * 180) * t) * 0.3;
    }
    const g1 = ctx.createGain(); g1.gain.value = 0.52;
    const src1 = ctx.createBufferSource();
    src1.buffer = creak; src1.connect(g1); g1.connect(ctx.destination); src1.start();
    const g2 = ctx.createGain(); g2.gain.value = 0.3;
    const src2 = ctx.createBufferSource();
    src2.buffer = squeak; src2.connect(g2); g2.connect(ctx.destination);
    src2.start(ctx.currentTime + 0.3);
  } catch (_) {}
}

function playPop(n = 1) {
  try {
    const ctx = AC();
    for (let j = 0; j < n; j++) {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.22, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / ctx.sampleRate;
        d[i] = Math.exp(-t * 26) * Math.sin(2 * Math.PI * (1050 - t * 1500) * t) * 0.6;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf; src.connect(ctx.destination);
      src.start(ctx.currentTime + j * 0.11);
    }
  } catch (_) {}
}

function playChime() {
  try {
    const ctx = AC();
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = f;
      const t = ctx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 1.5);
    });
  } catch (_) {}
}

const HB = [
  {f:264,d:.3},{f:264,d:.15},{f:296,d:.45},{f:264,d:.45},{f:352,d:.45},{f:330,d:.9},
  {f:264,d:.3},{f:264,d:.15},{f:296,d:.45},{f:264,d:.45},{f:396,d:.45},{f:352,d:.9},
  {f:264,d:.3},{f:264,d:.15},{f:528,d:.45},{f:440,d:.45},{f:352,d:.45},{f:330,d:.45},{f:296,d:.9},
  {f:468,d:.3},{f:468,d:.15},{f:440,d:.45},{f:352,d:.45},{f:396,d:.45},{f:352,d:.9},
];
const HB_DUR = HB.reduce((s, n) => s + n.d, 0);

function playHB(onProgress) {
  try {
    const ctx = AC();
    let t = ctx.currentTime + 0.1;
    HB.forEach(({ f, d }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle"; osc.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.04);
      g.gain.setValueAtTime(0.2, t + d * 0.75);
      g.gain.linearRampToValueAtTime(0, t + d);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + d + 0.05);
      t += d;
    });
    const start = performance.now();
    const iv = setInterval(() => {
      const pct = Math.min((performance.now() - start) / (HB_DUR * 1000), 1);
      onProgress(pct);
      if (pct >= 1) clearInterval(iv);
    }, 80);
    return iv;
  } catch (_) { return null; }
}

// ══════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════
const r = (a, b) => Math.random() * (b - a) + a;
const COLORS = ["#b44fff","#ff4fa7","#ff9a3c","#4fc3f7","#a5d6a7","#fff176","#f48fb1","#ce93d8","#80cbc4","#ffcc02"];

const STARS = Array.from({ length: 55 }, (_, i) => ({
  id: i, top: `${r(0,100)}%`, left: `${r(0,100)}%`,
  size: r(1, 2.4), d: r(2,5), delay: r(0,5),
}));
function Stars() {
  return (
    <div className={styles.stars}>
      {STARS.map(s => (
        <span key={s.id} className={styles.star} style={{
          top: s.top, left: s.left, width: s.size, height: s.size,
          "--d": `${s.d}s`, "--delay": `${s.delay}s`,
        }} />
      ))}
    </div>
  );
}

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  id: i, left: `${r(5,95)}%`, color: COLORS[i % COLORS.length],
  size: r(5,9), d: r(5,10), delay: r(0,8), dx: r(-50,50),
}));
function Particles() {
  return (
    <>
      {PARTICLES.map(p => (
        <span key={p.id} className={styles.particle} style={{
          left: p.left, bottom: 0, width: p.size, height: p.size,
          background: p.color, boxShadow: `0 0 6px ${p.color}`,
          "--d": `${p.d}s`, "--delay": `${p.delay}s`, "--dx": `${p.dx}px`,
        }} />
      ))}
    </>
  );
}

const CONFETTI = Array.from({ length: 75 }, (_, i) => ({
  id: i, left: `${r(0,100)}%`, color: COLORS[i % COLORS.length],
  w: r(7,14), h: r(8,20), dur: r(2.5,5), del: r(0,3.5),
  dx: r(-140,140), isRect: Math.random() > 0.4,
}));
function Confetti() {
  return (
    <>
      {CONFETTI.map(p => (
        <div key={p.id} className={styles.confettiPiece} style={{
          left: p.left, top: 0, width: p.w, height: p.h,
          background: p.color, borderRadius: p.isRect ? "2px" : "50%",
          "--dur": `${p.dur}s`, "--del": `${p.del}s`, "--dx": `${p.dx}px`,
        }} />
      ))}
    </>
  );
}

function Dots({ step, total = 6 }) {
  return (
    <div className={styles.dots}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`${styles.dot}${i+1===step?" "+styles.dotActive:""}${i+1<step?" "+styles.dotDone:""}`} />
      ))}
    </div>
  );
}

const WLIGHTS = Array.from({ length: 8 }, (_, i) => ({
  id: i, side: i%2===0?"left":"right",
  top: `${14+i*9}%`, color: COLORS[(i*3)%COLORS.length], delay: r(0,2),
}));
function Corridor() {
  return (
    <div className={styles.corridorScene}>
      <div className={styles.corridorTunnel}>
        <div className={`${styles.tunnelWall} ${styles.tunnelFloor}`}/>
        <div className={`${styles.tunnelWall} ${styles.tunnelCeiling}`}/>
        <div className={`${styles.tunnelWall} ${styles.tunnelLeft}`}>
          {WLIGHTS.filter(l=>l.side==="left").map(l=>(
            <span key={l.id} className={styles.wallLight} style={{top:l.top,right:10,background:l.color,color:l.color,"--delay":`${l.delay}s`}}/>
          ))}
        </div>
        <div className={`${styles.tunnelWall} ${styles.tunnelRight}`}>
          {WLIGHTS.filter(l=>l.side==="right").map(l=>(
            <span key={l.id} className={styles.wallLight} style={{top:l.top,left:10,background:l.color,color:l.color,"--delay":`${l.delay}s`}}/>
          ))}
        </div>
      </div>
    </div>
  );
}

function WoodenDoor({ isOpen, onTap }) {
  return (
    <>
      <div className={`${styles.doorLight}${isOpen ? " "+styles.doorLightActive : ""}`} />
      <div className={styles.doorWrap}>
        <div className={styles.doorUnit}>
          <div className={styles.doorFrame} />
          <div className={styles.knobPlate} />
          <div className={styles.doorKnob} />
          <div
            className={`${styles.doorSlab}${isOpen?" "+styles.doorSlabOpen:""}`}
            onClick={!isOpen ? onTap : undefined}
          >
            <div className={styles.doorFace}>
              <div className={`${styles.doorPanel} ${styles.panelTop}`}/>
              <div className={`${styles.doorPanel} ${styles.panelMid}`}/>
              <div className={`${styles.doorPanel} ${styles.panelBot}`}/>
              <div className={styles.doorRail} style={{top:"34%"}}/>
              <div className={styles.doorRail} style={{top:"55%"}}/>
            </div>
            <div className={styles.doorEdge}/>
            {isOpen && <div className={styles.doorBack}/>}
          </div>
        </div>
      </div>
    </>
  );
}

function Countdown({ onDone }) {
  const [num, setNum] = useState(3);
  useEffect(() => {
    if (num === 0) { const t = setTimeout(onDone, 500); return () => clearTimeout(t); }
    const t = setTimeout(() => setNum(n => n-1), 1000);
    return () => clearTimeout(t);
  }, [num, onDone]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={num} className={styles.countNum}
        initial={{ scale:0.1, rotateY:180, opacity:0, filter:"blur(20px)" }}
        animate={{ scale:1, rotateY:0, opacity:1, filter:"blur(0px)",
                   transition:{ duration:0.5, ease:[0.34,1.56,0.64,1] } }}
        exit={{ scale:2.2, opacity:0, filter:"blur(10px)", transition:{ duration:0.3 } }}>
        {num === 0 ? "🎊" : num}
      </motion.span>
    </AnimatePresence>
  );
}

const FAIRY = Array.from({ length: 18 }, (_, i) => ({
  id: i, left: `${5+i*5.2}%`, color: COLORS[i%COLORS.length], d: r(1.2,2.2), delay: r(0,2),
}));
const BALLOON_COLORS = ["#ff4fa7","#b44fff","#ff9a3c","#4fc3f7","#a5d6a7","#fff176","#f48fb1","#ce93d8","#ffcc02","#80cbc4"];

// Infinite flying balloons — each has unique id, never runs out
function FlyingBalloons() {
  const [balloons, setBalloons] = useState(() =>
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      left: `${5 + (i * 8.5) % 90}%`,
      color: BALLOON_COLORS[i % BALLOON_COLORS.length],
      sz: 42 + (i % 5) * 8,
      str: 60 + (i % 4) * 20,
      tilt: ((i % 7) - 3) * 3,
      sway: ((i % 5) - 2) * 30,
      dur: 5.5 + (i % 6) * 0.8,
      delay: -(i * 0.9),   // negative delay = already in progress
      popped: false,
    }))
  );
  const nextId = useRef(13);

  const popBalloon = useCallback((id) => {
    playPop(1);
    setBalloons(prev => {
      // Mark popped
      const updated = prev.map(b => b.id === id ? { ...b, popped: true } : b);
      // After short delay replace with new balloon
      setTimeout(() => {
        const nid = nextId.current++;
        setBalloons(p => [
          ...p.filter(b => b.id !== id),
          {
            id: nid,
            left: `${Math.floor(Math.random() * 88 + 2)}%`,
            color: BALLOON_COLORS[nid % BALLOON_COLORS.length],
            sz: 42 + (nid % 5) * 8,
            str: 60 + (nid % 4) * 20,
            tilt: ((nid % 7) - 3) * 3,
            sway: ((nid % 5) - 2) * 30,
            dur: 5.5 + (nid % 6) * 0.8,
            delay: 0,
            popped: false,
          }
        ]);
      }, 280);
      return updated;
    });
  }, []);

  return (
    <>
      {balloons.map(b => (
        <div
          key={b.id}
          className={`${styles.balloonWrap}${b.popped ? " " + styles.balloonPopped : ""}`}
          style={{
            left: b.left,
            "--d": `${b.dur}s`,
            "--delay": `${b.delay}s`,
            "--tilt": `${b.tilt}deg`,
            "--sway": `${b.sway}px`,
          }}
          onClick={() => !b.popped && popBalloon(b.id)}
        >
          <div
            className={styles.balloonBody}
            style={{ width: b.sz, height: b.sz * 1.22, background: b.color }}
          />
          <div className={styles.balloonTie} style={{ background: b.color }} />
          <div className={styles.balloonString} style={{ height: b.str }} />
        </div>
      ))}
    </>
  );
}
const CHARS = [
  { left:"6%",  emoji:"\uD83E\uDDD1\u200D\uD83C\uDF89", d:1.1, delay:0   },
  { left:"17%", emoji:"\uD83D\uDC69\u200D\uD83C\uDF89", d:1.4, delay:0.4 },
  { left:"73%", emoji:"\uD83E\uDDD1\u200D\uD83C\uDF89", d:1.2, delay:0.2 },
  { left:"84%", emoji:"\uD83D\uDC69\u200D\uD83C\uDF89", d:1.5, delay:0.6 },
];
const STREAMERS = [
  { left:"10%", color:"#ff4fa7", h:120, tilt: 4, d:3.2, delay:0   },
  { left:"20%", color:"#b44fff", h:95,  tilt:-3, d:2.8, delay:0.5 },
  { left:"75%", color:"#ff9a3c", h:110, tilt: 3, d:3.5, delay:0.3 },
  { left:"85%", color:"#4fc3f7", h:100, tilt:-4, d:3.0, delay:0.8 },
];
const CAKE_TIERS = [
  { w:"min(26vw,130px)", h:"min(5vw,26px)", bg:"#b44fff" },
  { w:"min(32vw,160px)", h:"min(6vw,30px)", bg:"#ff4fa7" },
  { w:"min(38vw,190px)", h:"min(7vw,34px)", bg:"#ff9a3c" },
];
const CANDLE_COLORS = ["#b44fff","#ff4fa7","#4fc3f7","#ff9a3c","#a5d6a7"];

function PartyRoom({ onCakeTap }) {
  return (
    <div className={styles.roomScene}>
      <div className={styles.roomBg}/>
      <div className={styles.roomFloor}/>
      <div className={styles.fairyLights}>
        <div className={styles.fairyString}/>
        {FAIRY.map(b=>(
          <span key={b.id} className={styles.fairyBulb} style={{
            left:b.left, background:b.color, boxShadow:`0 0 10px ${b.color}`,
            "--d":`${b.d}s`, "--delay":`${b.delay}s`,
          }}/>
        ))}
      </div>
      {STREAMERS.map((s,i)=>(
        <div key={i} className={styles.streamer} style={{
          left:s.left, height:s.h, background:s.color,
          "--tilt":`${s.tilt}deg`, "--d":`${s.d}s`, "--delay":`${s.delay}s`,
        }}/>
      ))}

      {/* Infinite flying balloons */}
      <FlyingBalloons/>

      {CHARS.map((c,i)=>(
        <div key={i} className={styles.charWrap} style={{ left:c.left, "--d":`${c.d}s`, "--delay":`${c.delay}s` }}>
          <span style={{ fontSize:"clamp(2.2rem,8vw,3.8rem)" }}>{c.emoji}</span>
        </div>
      ))}
      <div className={styles.tableWrap}>
        <div className={styles.cakeWrap} onClick={onCakeTap}>
          <div className={styles.candleWrap}>
            {CANDLE_COLORS.map((cc,i)=>(
              <div key={i} className={styles.candle}>
                <div className={styles.candleFlame}/>
                <div className={styles.candleBody} style={{ height:20, background:cc }}/>
              </div>
            ))}
          </div>
          {CAKE_TIERS.map((t,i)=>(
            <div key={i} className={styles.cakeTier} style={{ width:t.w, height:t.h, background:t.bg }}/>
          ))}
          <span className={styles.cakeTap}>Tap karo! 🎂</span>
        </div>
        <div className={styles.tableTop}/>
        <div className={styles.tableLeg}/>
      </div>
    </div>
  );
}

// ── Rocket sound ──────────────────────────────────────────
function playRocketWhoosh() {
  try {
    const ctx = AC();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / ctx.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 3) * 0.4
           + Math.sin(2 * Math.PI * (200 + t * 400) * t) * Math.exp(-t * 5) * 0.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.5;
    src.connect(f); f.connect(ctx.destination); src.start();
  } catch (_) {}
}

function playBoom() {
  try {
    const ctx = AC();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / ctx.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 8) * 0.7
           + Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 12) * 0.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain(); gain.gain.value = 0.6;
    src.connect(gain); gain.connect(ctx.destination); src.start();
  } catch (_) {}
}

// ── Rocket Fireworks component ─────────────────────────────
const ROCKET_CONFIGS = [
  { left:"12%", del:0,    dist:"-75vh", dur:1.1 },
  { left:"30%", del:0.25, dist:"-80vh", dur:1.0 },
  { left:"50%", del:0.5,  dist:"-85vh", dur:1.2 },
  { left:"68%", del:0.15, dist:"-72vh", dur:1.0 },
  { left:"85%", del:0.4,  dist:"-78vh", dur:1.1 },
  { left:"22%", del:0.7,  dist:"-82vh", dur:1.15 },
  { left:"75%", del:0.6,  dist:"-76vh", dur:1.05 },
];

const BURST_COLORS = ["#ff4fa7","#b44fff","#ff9a3c","#4fc3f7","#fff176","#a5d6a7","#f48fb1"];

function RocketFireworks({ onDone }) {
  const [bursts, setBursts] = useState([]);
  const [flashes, setFlashes] = useState([]);
  const doneRef = useRef(false);

  useEffect(() => {
    // Fire rockets + schedule bursts
    ROCKET_CONFIGS.forEach((rc, ri) => {
      const burstDelay = (rc.del + rc.dur * 0.88) * 1000;

      // Whoosh sound per rocket
      setTimeout(() => playRocketWhoosh(), rc.del * 1000);

      // Burst at peak
      setTimeout(() => {
        playBoom();
        const bid = Date.now() + ri;
        const leftPct = parseFloat(rc.left);
        // Sparks in all directions
        const sparks = Array.from({ length: 16 }, (_, si) => {
          const angle = (si / 16) * Math.PI * 2;
          const dist = 60 + Math.random() * 60;
          return {
            id: si,
            sx: Math.cos(angle) * dist,
            sy: Math.sin(angle) * dist - 20,
            color: BURST_COLORS[(ri + si) % BURST_COLORS.length],
          };
        });
        setBursts(prev => [...prev, { id: bid, left: `${leftPct}%`, sparks, bdel: 0 }]);
        setFlashes(prev => [...prev, bid]);
        setTimeout(() => setFlashes(prev => prev.filter(f => f !== bid)), 500);
      }, burstDelay);
    });

    // All done — call onDone
    const totalTime = Math.max(...ROCKET_CONFIGS.map(rc => (rc.del + rc.dur) * 1000)) + 900;
    const t = setTimeout(() => {
      if (!doneRef.current) { doneRef.current = true; onDone(); }
    }, totalTime);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <>
      {/* Flash overlays */}
      {flashes.map(fid => (
        <div key={fid} className={styles.rocketFlash}
          style={{ background: `radial-gradient(circle at 50% 40%, rgba(255,240,180,0.5) 0%, transparent 65%)` }}
        />
      ))}

      <div className={styles.rocketScene}>
        {/* Rockets going up */}
        {ROCKET_CONFIGS.map((rc, i) => (
          <div key={i} className={styles.rocket} style={{
            left: rc.left,
            "--dur": `${rc.dur}s`,
            "--del": `${rc.del}s`,
            "--dist": rc.dist,
          }}>
            <div className={styles.rocketBody}>🚀</div>
            <div className={styles.rocketTrail}/>
          </div>
        ))}

        {/* Burst explosions */}
        {bursts.map(b => (
          <div key={b.id} style={{
            position:"absolute",
            left: b.left,
            top: "18%",
            transform: "translateX(-50%)",
          }}>
            {/* Ring burst */}
            <div className={styles.burst} style={{
              width: 80, height: 80,
              borderRadius: "50%",
              border: `3px solid ${BURST_COLORS[b.id % BURST_COLORS.length]}`,
              marginLeft: -40, marginTop: -40,
              "--bdur": "0.65s", "--bdel": "0s",
            }}/>
            {/* Sparks */}
            {b.sparks.map(sp => (
              <div key={sp.id} className={styles.spark} style={{
                background: sp.color,
                boxShadow: `0 0 6px ${sp.color}`,
                marginLeft: -3, marginTop: -3,
                "--sx": `${sp.sx}px`,
                "--sy": `${sp.sy}px`,
                "--sdur": `${0.6 + Math.random() * 0.4}s`,
                "--sdel": "0s",
              }}/>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

const BG = {
  0:"bgWelcome", 1:"bgCorridor", 2:"bgDoor", 3:"bgDoor",
  4:"bgRoom", 5:"bgRoom", 6:"bgRoom", 7:"bgRoom", 8:"bgRoom", 9:"bgWish",
};


function BirthdayExperience() {
  const sp = useSearchParams();

  const [phase, setPhase]       = useState(0);
  const [doorOpen, setDoorOpen] = useState(false);
  const [flash, setFlash]       = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [songPct, setSongPct]   = useState(0);
  const songIv = useRef(null);

  const startJourney = useCallback(() => {
    setPhase(1);
    setTimeout(() => setPhase(2), 2900);
  }, []);

  const openDoor = useCallback(() => {
    if (phase !== 2) return;
    playCreak();
    setDoorOpen(true);
    setPhase(3);
    setTimeout(() => {
      setFlash(true);
      setTimeout(() => { setFlash(false); setPhase(4); playChime(); }, 380);
    }, 1800);
  }, [phase]);

  const tapCake = useCallback(() => {
    if (phase !== 4) return;
    setPhase(5);
  }, [phase]);

  const countdownDone = useCallback(() => {
    setPhase(6); // rockets
  }, []);

  const rocketsDone = useCallback(() => {
    setConfetti(true);
    setPhase(7);
    songIv.current = playHB(pct => {
      setSongPct(pct);
      if (pct >= 1) setPhase(8);
    });
  }, []);

  const goWish = useCallback(() => {
    setPhase(9);
    playChime();
  }, []);

  useEffect(() => () => { if (songIv.current) clearInterval(songIv.current); }, []);

  const bgCls = styles[BG[phase] || "bgWelcome"];

  return (
    <div className={`${styles.root} ${bgCls}`}>
      <Stars/>
      <Particles/>

      {phase === 1 && <Corridor/>}

      {(phase === 2 || phase === 3) && (
        <WoodenDoor isOpen={doorOpen} onTap={openDoor}/>
      )}

      <AnimatePresence>
        {flash && (
          <motion.div className={styles.flash}
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            transition={{ duration:0.35 }}/>
        )}
      </AnimatePresence>

      {confetti && <Confetti/>}

      {phase >= 4 && phase < 9 && <PartyRoom onCakeTap={tapCake}/>}

      {phase === 6 && <RocketFireworks onDone={rocketsDone}/>}

      {(phase === 7 || phase === 8) && (
        <motion.div className={styles.hbScreen}
          initial={{ opacity:0, scale:0.5 }}
          animate={{ opacity:1, scale:1, transition:{ duration:0.8, ease:[0.34,1.56,0.64,1] } }}>
          <motion.h1 className={styles.hbTitle}
            initial={{ opacity:0, y:30 }}
            animate={{ opacity:1, y:0, transition:{ delay:0.2, duration:0.7 } }}>
            Happy Birthday Mustafa!
          </motion.h1>
          <motion.p style={{ fontSize:"2rem", margin:0 }}
            initial={{ opacity:0 }} animate={{ opacity:1, transition:{ delay:0.5 } }}>
            🎂 🎉 🎊
          </motion.p>
          <motion.div className={styles.hbSongCard}
            initial={{ opacity:0, y:20 }}
            animate={{ opacity:1, y:0, transition:{ delay:0.6 } }}>
            <div className={styles.songLabel}>
              <span className={styles.noteAnim}>🎵</span>
              <span>Happy Birthday to You</span>
              <span className={styles.noteAnim}>🎶</span>
            </div>
            <div className={styles.songBar}>
              <div className={styles.songFill} style={{ width:`${songPct*100}%` }}/>
            </div>
            {phase === 8 && (
              <motion.button className={`${styles.btn} ${styles.btnGold}`}
                onClick={goWish}
                initial={{ opacity:0, y:10 }}
                animate={{ opacity:1, y:0, transition:{ duration:0.5 } }}
                whileHover={{ scale:1.05, y:-3 }} whileTap={{ scale:0.96 }}>
                Birthday Wish Parho 💜
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}

      <AnimatePresence mode="wait">

        {phase === 0 && (
          <motion.div key="p0" className={styles.overlayCenter}
            initial={{ opacity:0 }}
            animate={{ opacity:1, transition:{ duration:0.7 } }}
            exit={{ opacity:0, scale:0.9, transition:{ duration:0.4 } }}>
            <motion.div className={styles.card}
              initial={{ y:60, scale:0.85, opacity:0 }}
              animate={{ y:0, scale:1, opacity:1,
                transition:{ delay:0.2, duration:0.75, ease:[0.34,1.56,0.64,1] } }}>
              <span className={styles.cardIcon}>💌</span>
              <h1 className={styles.cardTitle}>Mustafa… ek pal ruko</h1>
              <p className={styles.cardSub}>
                Kuch baatein zuban tak nahi aatin —<br/>
                isliye unhe thoda alag andaaz mein kaha hai.<br/>
                Sirf tumhare liye, dil ki geherayion se.
              </p>
              <Dots step={1}/>
              <motion.button className={`${styles.btn} ${styles.btnPurple}`}
                onClick={startJourney}
                whileHover={{ scale:1.05, y:-3 }} whileTap={{ scale:0.96 }}>
                Chalte Hain ✨
              </motion.button>
            </motion.div>
          </motion.div>
        )}

        {phase === 1 && (
          <motion.div key="p1" className={styles.overlayBottom}
            initial={{ opacity:0, y:20 }}
            animate={{ opacity:1, y:0, transition:{ duration:0.6 } }}
            exit={{ opacity:0, transition:{ duration:0.3 } }}>
            <div className={styles.overlayBottomInner}>
              <span className={styles.hint}>Har raah ka anjaam ek khaas jagah hoti hai…</span>
              <Dots step={2}/>
            </div>
          </motion.div>
        )}

        {phase === 2 && (
          <motion.div key="p2" className={styles.overlayBottom}
            initial={{ opacity:0, y:30 }}
            animate={{ opacity:1, y:0, transition:{ duration:0.8, ease:[0.34,1.56,0.64,1] } }}
            exit={{ opacity:0, transition:{ duration:0.3 } }}>
            <div className={styles.overlayBottomInner}>
              <span className={styles.hint}>Is darwaaze ke paar ek naya jahaan hai…</span>
              <span className={styles.tapLabel}>darwaaza tap karo ya button dabao</span>
              <motion.button className={`${styles.btn} ${styles.btnPurple}`}
                onClick={openDoor}
                whileHover={{ scale:1.05, y:-3 }} whileTap={{ scale:0.96 }}>
                Darwaaza Kholo 🔑
              </motion.button>
              <Dots step={2}/>
            </div>
          </motion.div>
        )}

        {phase === 4 && (
          <motion.div key="p4" className={styles.overlayBottom}
            initial={{ opacity:0, y:30 }}
            animate={{ opacity:1, y:0, transition:{ duration:0.9, ease:[0.34,1.56,0.64,1] } }}
            exit={{ opacity:0, transition:{ duration:0.3 } }}>
            <div className={styles.overlayBottomInner}>
              <span className={styles.hint}>Yeh sab sirf tumhare liye sajaya hai, Mustafa 🎂</span>
              <span className={styles.tapLabel}>cake tap karo — balloons bhi pop kar sakte ho 🎈</span>
              <Dots step={3}/>
            </div>
          </motion.div>
        )}

        {phase === 5 && (
          <motion.div key="p5" className={styles.overlayCenter}
            initial={{ opacity:0, scale:0.5 }}
            animate={{ opacity:1, scale:1, transition:{ duration:0.5, ease:[0.34,1.56,0.64,1] } }}
            exit={{ opacity:0, scale:1.4, transition:{ duration:0.35 } }}>
            <div className={styles.card}>
              <p style={{ fontSize:"1.1rem", color:"rgba(255,255,255,0.75)", margin:0 }}>
                Ab woh lamha aa gaya hai… 🎊
              </p>
              <Countdown onDone={countdownDone}/>
              <Dots step={4}/>
            </div>
          </motion.div>
        )}

        {phase === 9 && (
          <motion.div key="p9" className={styles.overlayCenter}
            initial={{ opacity:0 }}
            animate={{ opacity:1, transition:{ duration:0.6 } }}
            style={{ alignItems: "center" }}>
            <motion.div className={styles.wishCard}
              style={{ alignSelf: "center", flexShrink: 0 }}
              initial={{ scale:0.3, opacity:0, rotateX:20, filter:"blur(20px)" }}
              animate={{ scale:1, opacity:1, rotateX:0, filter:"blur(0px)",
                transition:{ duration:0.9, ease:[0.34,1.56,0.64,1] } }}>
              <motion.div className={styles.wishEmoji}
                initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }}
                transition={{ delay:0.2 }}>
                🎂 ❤️ �
              </motion.div>
              <motion.h1 className={styles.wishName}
                initial={{ scale:0.3, opacity:0, filter:"blur(16px)" }}
                animate={{ scale:1, opacity:1, filter:"blur(0px)" }}
                transition={{ delay:0.4, duration:0.9, ease:[0.34,1.56,0.64,1] }}>
                Happy Birthday, Mustafa! ❤️🎂
              </motion.h1>
              <motion.p className={styles.wishMsg}
                initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
                transition={{ delay:0.75, duration:0.7 }}>
                First of all, I pray that Allah blesses you with endless happiness, success, good health and everything your heart desires. Ameen! 🤲🏻❤️
                <br/><br/>
                Tum meri zindagi ka bohat hi special hissa ho. I feel so lucky to have you in my life. ❤️ Tumhari khushi mere liye bohat matter karti hai, aur meri hamesha yehi dua hai ke tumhari zindagi mein kabhi khushiyon ki kami na ho.
                <br/><br/>
                I may not always express my feelings perfectly, but you truly mean so much to me. Tumhari smile, tumhari baatein aur tumhara saath mere liye bohat precious hai. 🥹❤️
                <br/><br/>
                May every new year of your life bring you closer to your dreams. Allah tumhein har buri nazar se bachaye, tumhari har mushkil asaan kare aur hum dono ka saath hamesha khushiyon aur mohabbat se bhara rakhe. Ameen! ❤️
                <br/><br/>
                I want to see you achieve everything you've ever dreamed of, and I hope I get to celebrate countless more birthdays with you.
                <br/><br/>
                <em style={{ color:"rgba(255,200,220,0.95)", fontStyle:"normal", fontWeight:600 }}>
                  Happy Birthday once again, my favourite person, my Mustafa! ❤️🫶🏻
                </em>
                <br/><br/>
                <span style={{ color:"rgba(255,160,180,0.9)", fontWeight:600 }}>Love you so much! ❤️</span>
              </motion.p>
              <motion.div className={styles.wishEmoji}
                initial={{ opacity:0 }} animate={{ opacity:1 }}
                transition={{ delay:1.1 }}>
                ❤️ 🫶� ✨ 🎁 🌟
              </motion.div>
              <motion.a
                href="https://codeverza.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.poweredBy}
                initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }}
                transition={{ delay:1.4 }}>
                <span className={styles.poweredByText}>Generated by</span>
                <span className={styles.poweredByBrand}>Codeverza</span>
                <span className={styles.poweredByDot}>✦</span>
              </motion.a>
              <Dots step={6}/>
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight:"100vh", background:"#000",
        display:"flex", alignItems:"center",
        justifyContent:"center", fontSize:"3rem"
      }}>
        🎉
      </div>
    }>
      <BirthdayExperience/>
    </Suspense>
  );
}
