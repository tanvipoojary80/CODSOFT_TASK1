import { Logo } from "../components/common";
import {
  ArrowRight,
  Users,
  CalendarCheck,
  ChartNoAxesCombined,
  Wallet,
  CheckCircle2,
} from "lucide-react";
export default function Home() {
  return (
    <main className="home">
      <nav>
        <Logo />
        <div className="links">
          <a href="#features">Features</a>
          <a href="#roles">Who it's for</a>
          <a href="#benefits">Benefits</a>
        </div>
        <a className="btn" href="/login">
          Log in <ArrowRight />
        </a>
      </nav>
      <section className="hero">
        <div>
          <small>
            <b /> SMART EDUCATION MANAGEMENT
          </small>
          <h1>
            One campus.
            <br />
            <em>One platform.</em>
          </h1>
          <p>
            Bring students, teachers and administrators together. Manage
            attendance, academics and fees in one connected workspace.
          </p>
          <div className="flex gap-3 flex-wrap">
            <a className="btn" href="/login">
              Go to portal <ArrowRight />
            </a>
            <a className="btn secondary" href="#features">
              Explore features
            </a>
          </div>
        </div>
        <svg
          viewBox="0 0 600 490"
          role="img"
          aria-label="University clock tower among purple hills"
        >
          <defs>
            <linearGradient id="sky" x2="0" y2="1">
              <stop stopColor="#d7d1ff" />
              <stop offset="1" stopColor="#fff2e7" />
            </linearGradient>
            <linearGradient id="wall">
              <stop stopColor="#fff9eb" />
              <stop offset="1" stopColor="#e7def9" />
            </linearGradient>
          </defs>
          <circle cx="310" cy="249" r="223" fill="url(#sky)" />
          <circle cx="435" cy="145" r="55" fill="#ffcc86" />
          <path
            fill="white"
            d="M80 170q10-20 37-16q24-48 62-9q33-1 42 25M421 212q21-20 40-17q24-39 57-8q35 0 38 25"
          />
          <path fill="#b1a7ed" d="M45 350Q82 194 250 300Q530 125 558 370Z" />
          <path fill="#7967cc" d="M24 381Q50 253 215 331Q540 202 577 381Z" />
          <ellipse cx="300" cy="412" rx="283" ry="25" fill="#c4bcf7" />
          <path
            stroke="#20255a"
            strokeWidth="3"
            fill="none"
            d="M143 100q11-2 16 8q4-10 15-12m8-23q8 0 13 6q3-8 10-9m266 21q10-2 16 8q4-10 15-12M300 115V27"
          />
          <path fill="#7453ed" d="M301 27q20-9 49 3v26q-25-12-49-4" />
          <path fill="#353474" d="M240 149Q300 16 360 149" />
          <path fill="#6960bb" d="M269 148Q300 18 331 148" />
          <path
            fill="url(#wall)"
            d="M248 145H352V254H248Z M75 260H525V401H75Z"
          />
          <path
            fill="#252959"
            d="M237 143H363V154H237Z M58 272L93 225H507L542 272Z"
          />
          <circle
            cx="300"
            cy="185"
            r="25"
            stroke="#45417d"
            strokeWidth="6"
            fill="white"
          />
          <path d="M300 169V185L313 191" stroke="#333568" strokeWidth="4" />
          {[95, 135, 175, 405, 445, 485].map((x) => (
            <g key={x}>
              {[288, 345].map((y) => (
                <g transform={"translate(" + x + " " + y + ")"} key={y}>
                  <path fill="#454781" d="M0 40V10a10 10 0 0 1 20 0V40Z" />
                  <path stroke="#aea8ee" d="M10 0V40M0 15H20" />
                </g>
              ))}
            </g>
          ))}
          <path fill="#575393" d="M205 281H395V403H205Z" />
          <path fill="#ffc578" d="M275 400V346a25 25 0 0 1 50 0V400Z" />
          <path stroke="#313267" strokeWidth="5" d="M300 320V400" />
          {[206, 241, 343, 378].map((x) => (
            <g key={x}>
              <rect x={x} y="292" width="19" height="110" fill="url(#wall)" />
              <path
                stroke="white"
                strokeWidth="10"
                d={"M" + (x - 4) + " 300h27m-27 95h27"}
              />
            </g>
          ))}
          <path
            fill="#fff8ed"
            stroke="#333567"
            strokeWidth="8"
            d="M176 285L300 217L424 285Z"
          />
          <path fill="#aea2ef" d="M216 275L300 230L384 275Z" />
          <circle cx="300" cy="257" r="12" fill="#fff9ed" />
          <path
            stroke="#333567"
            strokeWidth="10"
            d="M60 405H540M185 415H415M170 425H430"
          />
          {[49, 100, 506, 552].map((x, i) => (
            <g
              key={x}
              transform={
                "translate(" +
                x +
                " 415) scale(" +
                (i === 1 || i === 2 ? 0.68 : 1) +
                ")"
              }
            >
              <path
                fill={i % 2 ? "#5951ab" : "#8772e9"}
                d="M0-160C-20-160-81-31 0-33C81-31 21-160 0-160"
              />
              <path
                fill="none"
                stroke="#262951"
                strokeWidth="5"
                d="M0 0V-120M0-65L20-90M0-85L-15-105"
              />
            </g>
          ))}
        </svg>
      </section>
      {[
        [
          "features",
          "Campus essentials",
          "Everything in one place",
          [
            "Student records",
            "Daily attendance",
            "Academic results",
            "Fee tracking",
          ],
          [
            "Find profiles, courses and class lists.",
            "Mark a class and spot low attendance.",
            "Publish grades and track progress.",
            "Record payments and print receipts.",
          ],
        ],
        [
          "roles",
          "Who it’s for",
          "A workspace for every role",
          ["Administrators", "Teachers", "Students"],
          [
            "Manage enrolment, finances and campus reports.",
            "Take attendance and assess your classes.",
            "Check schedules, grades and outstanding fees.",
          ],
        ],
      ].map(([id, tag, title, names, text]: any) => (
        <section key={id} id={id}>
          <small>{tag}</small>
          <h2>{title}</h2>
          <div className="gridcards">
            {names.map((name: string, i: number) => {
              const Icon = [Users, CalendarCheck, ChartNoAxesCombined, Wallet][
                i
              ];
              return (
                <article key={name}>
                  <i>
                    <Icon />
                  </i>
                  <h3>{name}</h3>
                  <p>{text[i]}</p>
                </article>
              );
            })}
          </div>
        </section>
      ))}
      <section id="benefits">
        <h2>More time for learning</h2>
        <div className="flex flex-wrap gap-6">
          {[
            "Enter records once",
            "See progress as it happens",
            "Access your workspace on any device",
          ].map((x) => (
            <span key={x}>
              <CheckCircle2 className="inline text-violet-500" /> {x}
            </span>
          ))}
        </div>
      </section>
      <footer>
        EduManage – Smart Education Management System
        <br />
        Developed by Tanvi C P · CodSoft Full-Stack Web Development Internship –
        Task 1
      </footer>
    </main>
  );
}
