import type { readClock } from "../config/clock"

export function Countdown({clock}: {clock: ReturnType<typeof readClock>}) {
return (
<main className="screen locked" id="locked">
<div className="shell">
<header className="top">
<div className="wordmark">A<span> & </span>M</div>
<div className="kicker">Una edición para ti · Vol. II</div>
</header>
<div className="lockgrid">
<div>
<div className="kicker chapter">Próximamente · 02.12.26</div>
<h1>Todo<br />empieza <br />
<em>contigo.</em>
</h1>
<p className="intro">Mi amor, hay historias que merecen celebrarse de una manera especial. La nuestra es una de ellas.</p>
<section className="count track-count" aria-label="Cuenta regresiva">
<div className="track-title">
<span>
<span className="track-no">01</span> / LA ESPERA</span>
<span className="track-side">LADO A</span>
</div>
<div className="track-main">
<div className="day-block">
<strong >{clock.days}</strong>
<small>días</small>
</div>
<div className="track-time">
<div className="time-digits">
<span>
<strong >{clock.hours}</strong>
<small>HRS</small>
</span>
<i>:</i>
<span>
<strong >{clock.minutes}</strong>
<small>MIN</small>
</span>
<i>:</i>
<span>
<strong >{clock.seconds}</strong>
<small>SEG</small>
</span>
</div>
<span className="track-note">para volver a elegirte.</span>
</div>
</div>
<div className="track-progress" aria-hidden="true">
<div className="track-groove">
<div className="track-fill" style={{width: clock.progress + "%"}}>
</div>
<span className="track-needle" style={{left: clock.progress + "%"}}>
</span>
</div>
<div className="track-dates">
<span>25 NOV</span>
<span>02 DIC</span>
</div>
</div>
</section>
<div className="date">2 de diciembre de 2026 · 00:00 · Ciudad de México</div>
</div>
<div className="record" aria-hidden="true">
<div className="record-label">
<strong>II</strong>
<span>CONTIGO, SIEMPRE</span>
<i>
</i>
<span>A &amp; M · 2026</span>
</div>
<div className="sleeve">
<span>EDICIÓN PRIVADA</span>
<b>Para<br />mi Sol.</b>
<span>02 / 12</span>
</div>
</div>
</div>
<footer className="lockfooter">
<span>Una historia que sigue sonando.</span>
<span>Desde el 02.12.2024</span>
</footer>
</div>
</main>
)
}
