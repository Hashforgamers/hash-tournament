import Image from "next/image"
import type { ReactNode } from "react"

const ABOUT = {
  label: "For tournament hosts", title: "Run your esports tournament from one place.",
  points: ["Entries, brackets, groups and points tables", "Room IDs sent only to the teams that play", "A verified page that shows the prizes you paid"],
}

/** Split sign-in layout: brand art on the left, the form card on the right (art hides on small screens). */
export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="hx-auth">
      <div className="hx-auth-art" aria-hidden="true">
        <div className="hx-auth-glow" />
        <div className="hx-auth-copy">
          <span className="hx-eyebrow">Hash for Gamers</span>
          <h2>{ABOUT.title}</h2>
          <ul>
            {ABOUT.points.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </div>
      </div>
      <main className="hx-auth-panel">
        <div className={wide ? "hx-auth-card wide" : "hx-auth-card"}>
          <div className="hx-auth-brand">
            <Image src="/hash_for_gamer_logo.png" alt="" width={40} height={40} priority />
            <div>
              <strong>Hash</strong>
              <span>{ABOUT.label}</span>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
