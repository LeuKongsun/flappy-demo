import FlappyGame from "./flappy-game";

export default function Home() {
  return (
    <main className="page-shell">
      <div className="sunburst" aria-hidden="true" />
      <header className="site-header">
        <a className="brand" href="#game" aria-label="Flappy Post home">
          <span className="brand-mark">FP</span>
          <span>Flappy Post</span>
        </a>
        <p>Special delivery, against the wind.</p>
      </header>

      <section className="hero" id="game">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Sky route 01 · Now boarding</p>
          <h1>Fly me<br /><em>higher</em></h1>
          <p className="intro">
            One little courier. One very questionable flight path.
            Keep the post moving and thread the skyline.
          </p>
          <div className="controls-card">
            <span className="keycap">Up Arrow</span>
            <span>or tap anywhere to flap</span>
          </div>
        </div>

        <FlappyGame />
      </section>

      <footer>
        <p>Made for brave little birds.</p>
        <div className="footer-rule" />
        <p>Melbourne · Fair winds</p>
      </footer>
    </main>
  );
}
