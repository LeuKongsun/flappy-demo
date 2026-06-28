"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "ready" | "playing" | "over";
type Pipe = { id: number; x: number; gapY: number; counted: boolean };
type GameView = { phase: Phase; birdY: number; rotation: number; pipes: Pipe[]; score: number; best: number };

const WIDTH = 400;
const HEIGHT = 600;
const GROUND = 74;
const BIRD_X = 92;
const BIRD_W = 42;
const BIRD_H = 34;
const PIPE_W = 66;
const GAP = 152;

const initialView: GameView = {
  phase: "ready",
  birdY: 255,
  rotation: -5,
  pipes: [],
  score: 0,
  best: 0,
};

export default function FlappyGame() {
  const [view, setView] = useState(initialView);
  const [muted, setMuted] = useState(false);
  const game = useRef({ ...initialView, velocity: 0, last: 0, spawn: 0, nextId: 0 });
  const raf = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);

  const tone = useCallback((frequency: number, duration = 0.06, type: OscillatorType = "sine") => {
    if (muted) return;
    try {
      const context = audio.current ?? new AudioContext();
      audio.current = context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.055, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    } catch { /* Audio is a bonus; the game works without it. */ }
  }, [muted]);

  const publish = useCallback(() => {
    const g = game.current;
    setView({ phase: g.phase, birdY: g.birdY, rotation: g.rotation, pipes: g.pipes, score: g.score, best: g.best });
  }, []);

  const reset = useCallback(() => {
    const best = game.current.best;
    game.current = { ...initialView, best, velocity: 0, last: 0, spawn: 0, nextId: 0 };
    publish();
  }, [publish]);

  const start = useCallback(() => {
    const g = game.current;
    g.phase = "playing";
    g.birdY = 255;
    g.velocity = -360;
    g.score = 0;
    g.pipes = [];
    g.spawn = 0.85;
    g.last = performance.now();
    tone(520, 0.07, "triangle");
    publish();
  }, [publish, tone]);

  const flap = useCallback(() => {
    const g = game.current;
    if (g.phase === "ready" || g.phase === "over") {
      start();
      return;
    }
    g.velocity = -360;
    tone(520, 0.055, "triangle");
  }, [start, tone]);

  useEffect(() => {
    const saved = Number(localStorage.getItem("flappy-post-best") ?? 0);
    game.current.best = Number.isFinite(saved) ? saved : 0;
    publish();
  }, [publish]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (["Space", "ArrowUp", "KeyW"].includes(event.code)) {
        event.preventDefault();
        flap();
      }
      if (event.code === "KeyR" && game.current.phase === "over") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flap, reset]);

  useEffect(() => {
    const loop = (time: number) => {
      const g = game.current;
      if (g.phase === "playing") {
        const dt = Math.min((time - g.last) / 1000, 0.034);
        g.last = time;
        g.velocity += 1120 * dt;
        g.birdY += g.velocity * dt;
        g.rotation = Math.max(-22, Math.min(82, g.velocity * 0.13));
        g.spawn -= dt;

        if (g.spawn <= 0) {
          const gapY = 120 + Math.random() * 250;
          g.pipes = [...g.pipes, { id: g.nextId++, x: WIDTH + 20, gapY, counted: false }];
          g.spawn = 1.48;
        }

        let scored = false;
        g.pipes = g.pipes
          .map((pipe) => {
            const moved = { ...pipe, x: pipe.x - 142 * dt };
            if (!moved.counted && moved.x + PIPE_W < BIRD_X) {
              moved.counted = true;
              g.score += 1;
              scored = true;
            }
            return moved;
          })
          .filter((pipe) => pipe.x > -PIPE_W - 10);

        const birdLeft = BIRD_X + 7;
        const birdRight = BIRD_X + BIRD_W - 5;
        const birdTop = g.birdY + 5;
        const birdBottom = g.birdY + BIRD_H - 4;
        const hitPipe = g.pipes.some((pipe) => {
          const horizontal = birdRight > pipe.x && birdLeft < pipe.x + PIPE_W;
          return horizontal && (birdTop < pipe.gapY || birdBottom > pipe.gapY + GAP);
        });

        if (scored) tone(820, 0.1, "sine");
        if (hitPipe || birdBottom >= HEIGHT - GROUND || birdTop <= 0) {
          g.phase = "over";
          g.velocity = 0;
          g.best = Math.max(g.best, g.score);
          localStorage.setItem("flappy-post-best", String(g.best));
          tone(110, 0.22, "sawtooth");
        }
        publish();
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [publish, tone]);

  return (
    <div className="game-column">
      <div className="game-topline">
        <span>FLIGHT <b>FP-01</b></span>
        <button
          className="sound-button"
          type="button"
          aria-label={muted ? "Turn sound on" : "Mute sound"}
          onClick={() => setMuted((value) => !value)}
        >
          {muted ? "SOUND OFF" : "SOUND ON"}<i aria-hidden="true" />
        </button>
      </div>

      <div
        className={`game-stage phase-${view.phase}`}
        role="application"
        aria-label="Flappy Post game. Press space or tap to flap."
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          flap();
        }}
      >
        <div className="cloud cloud-one" /><div className="cloud cloud-two" />
        <div className="far-city" aria-hidden="true" />

        {view.pipes.map((pipe) => (
          <div className="pipe-pair" key={pipe.id} style={{ left: `${(pipe.x / WIDTH) * 100}%` }}>
            <div className="pipe pipe-top" style={{ height: `${(pipe.gapY / HEIGHT) * 100}%` }}><span /></div>
            <div className="pipe pipe-bottom" style={{ top: `${((pipe.gapY + GAP) / HEIGHT) * 100}%` }}><span /></div>
          </div>
        ))}

        <div
          className="bird"
          style={{ left: `${(BIRD_X / WIDTH) * 100}%`, top: `${(view.birdY / HEIGHT) * 100}%`, transform: `rotate(${view.rotation}deg)` }}
          aria-hidden="true"
        >
          <span className="wing" /><span className="eye" /><span className="beak" /><span className="letter">✦</span>
        </div>

        <div className="score" aria-live="polite">{String(view.score).padStart(2, "0")}</div>

        {view.phase === "ready" && (
          <div className="game-card ready-card">
            <span className="mini-stamp">AIR MAIL</span>
            <h2>Ready for<br />takeoff?</h2>
            <p>Deliver the letter. Dodge the chimneys.</p>
            <button type="button" onClick={start}>Start flying <span>→</span></button>
          </div>
        )}

        {view.phase === "over" && (
          <div className="game-card over-card">
            <span className="mini-stamp">ROUTE ENDED</span>
            <h2>Wind happens.</h2>
            <div className="results">
              <p><span>THIS FLIGHT</span><b>{view.score}</b></p>
              <p><span>PERSONAL BEST</span><b>{view.best}</b></p>
            </div>
            <button type="button" onClick={start}>Fly again <span>↗</span></button>
          </div>
        )}

        <div className="ground"><div className="ground-track" /></div>
      </div>

      <div className="game-caption">
        <span><i /> Live route</span>
        <p>Clear every gate to earn a point</p>
        <span>BEST <b>{String(view.best).padStart(2, "0")}</b></span>
      </div>
    </div>
  );
}
