import Image from 'next/image'
import portrait from '../../public/almoustafa.jpg'
import { ABOUT, SITE } from 'app/site'
import { TopBar } from 'app/components/lists'
import { Arrow, Colofon } from 'app/components/magazine'
import './over.css'

export const metadata = {
  title: 'Over mij',
  description: `Wie ik ben en wat ik doe tijdens mijn stage bij ${SITE.company}.`,
  alternates: { canonical: '/over' },
}

export default function AboutPage() {
  return (
    <div id="pg" className="pg pg--list" data-page="about">
      <header className="mh">
        <TopBar />
      </header>

      <main className="about">
        <header className="about-profile">
          <div>
            <p className="list-kicker">Over mij</p>
            <h1 className="list-h">{SITE.author}</h1>
          </div>
          <div className="about-photo">
            <Image
              src={portrait}
              alt={`Portret van ${SITE.author}`}
              sizes="(max-width: 640px) 68vw, (max-width: 1200px) 28vw, 340px"
              loading="eager"
            />
          </div>
          <p className="about-intro">{ABOUT.intro}</p>
        </header>

        <dl className="about-facts">
          {ABOUT.facts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="about-sections">
          {ABOUT.sections.map(({ title, lines }) => (
            <section key={title}>
              <h2>{title}</h2>
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </section>
          ))}
        </div>

        <a className="about-link" href="/#inhoud">
          Lees mijn blogs <Arrow />
        </a>
      </main>

      <Colofon />
    </div>
  )
}
