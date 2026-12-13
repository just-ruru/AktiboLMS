import { Link } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { useEffect, useRef, useState } from 'react'

const benefits = [
  {
    number: '01',
    title: 'Code inside the lesson',
    description:
      'Read a concept, then write, run, and test code without leaving the page — no setup, no context switching.',
  },
  {
    number: '02',
    title: 'Practice that sticks',
    description:
      'Rapid questions after non-technical lessons check understanding while it\'s fresh, with immediate feedback.',
  },
  {
    number: '03',
    title: 'Progress you can see',
    description:
      'Completed lessons, quiz results, and activity are tracked so you and your instructor can spot where you\'re stuck.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Read and watch',
    description: 'Structured lessons with multimedia — not a wall of text.',
  },
  {
    number: '02',
    title: 'Do it yourself',
    description: 'Run code in the lesson or answer a practice question right after.',
  },
  {
    number: '03',
    title: 'Keep the rhythm',
    description: 'Your progress saves automatically. Pick up exactly where you left off.',
  },
]

const faqs = [
  {
    question: 'How is this different from other LMS platforms?',
    answer:
      'Lessons are interactive, not just text. You can run code inside a lesson and answer practice questions immediately after, so you learn by doing instead of passively reading.',
  },
  {
    question: 'Do I need to install anything to write code?',
    answer:
      'No. The coding environment runs in your browser within the lesson — no setup required.',
  },
  {
    question: 'Can I track my progress?',
    answer:
      'Yes. Completed lessons, quiz results, and activity history are saved so you can see how far you\'ve come.',
  },
]

function WorkspacePreview() {
  const tiltCardRef = useRef(null)

  useEffect(() => {
    const card = tiltCardRef.current
    if (!card) return

    const maxTilt = 5
    const spring = 0.18 // lower = smoother/slower return, higher = snappier
    let currentX = 0
    let currentY = 0
    let targetX = 0
    let targetY = 0
    let frameId

    const animate = () => {
      currentX += (targetX - currentX) * spring
      currentY += (targetY - currentY) * spring

      card.style.transform = `perspective(1000px) rotateX(${currentY.toFixed(2)}deg) rotateY(${currentX.toFixed(2)}deg)`

      if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
        frameId = requestAnimationFrame(animate)
      } else {
        currentX = targetX
        currentY = targetY
        card.style.transform = `perspective(1000px) rotateX(${currentY}deg) rotateY(${currentX}deg)`
        frameId = null
      }
    }

    const onMove = (e) => {
      const rect = card.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      const cx = rect.width / 2
      const cy = rect.height / 2
      targetX = -((x - cx) / cx) * maxTilt
      targetY = ((y - cy) / cy) * maxTilt

      if (!frameId) {
        frameId = requestAnimationFrame(animate)
      }
    }

    const onLeave = () => {
      targetX = 0
      targetY = 0
      if (!frameId) {
        frameId = requestAnimationFrame(animate)
      }
    }

    card.addEventListener('mousemove', onMove)
    card.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(frameId)
      card.removeEventListener('mousemove', onMove)
      card.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <div
      ref={tiltCardRef}
      className="relative h-[426px] w-full max-w-[620px] overflow-hidden rounded-[14px] bg-white text-text-primary"
    >
      <div className="flex h-[52px] items-center justify-between bg-surface-light px-5 font-sans text-[13px] font-semibold text-aktif-navy">
        <span>AKTIBO / My learning</span>

        <span className="text-[10px] text-text-secondary">EXAMPLE</span>
      </div>

      <div className="grid h-[374px] grid-cols-1 gap-6 sm:grid-cols-[140px_minmax(0,1fr)]">
        <aside className="hidden space-y-4 bg-surface-light px-3 pt-7 font-sans text-[12px] text-text-secondary sm:block">
          <p className="pl-1.5 text-[9px] font-bold">WORKSPACE</p>

          <p className="flex h-[38px] items-center rounded-[6px] bg-aktif-navy px-3 font-semibold text-white">
            My learning
          </p>

          <p className="pl-3">My account</p>

          <p className="pl-3">Get help</p>
        </aside>

        <div className="min-w-0 pl-5 pr-5 pt-6 font-sans sm:pl-0">
          <h2 className="text-[23px] font-semibold leading-[1.45]">Welcome back.</h2>

          <p className="text-[13px] leading-[1.45] text-text-secondary">
            A small step forward starts here.
          </p>

          <article className="mt-5 flex h-[226px] flex-col items-start rounded-[10px] border border-[#dee4ee] bg-white px-5 pt-[18px]">
            <p className="text-[9px] font-bold text-text-secondary">YOUR LEARNING SPACE</p>

            <h3 className="mt-3 text-[19px] font-semibold">Courses in one place</h3>

            <p className="mt-2 max-w-[330px] text-[12px] leading-[1.45] text-text-secondary">
              Explore courses and find the right next step for you.
            </p>

            <Link
              to="/login"
              className="mt-4 mb-4 inline-flex h-9 shrink-0 items-center rounded-[6px] bg-aktif-navy px-4 text-[12px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#162a75]"
            >
              Explore
            </Link>
          </article>
        </div>
      </div>

      <div className="absolute bottom-[10px] right-2 h-[100px] w-[min(266px,calc(100%-16px))] rounded-[12px] bg-aktif-gold px-6 py-[18px] text-[21px] font-semibold leading-[1.45] text-aktif-navy shadow-md sm:right-6">
        <p>A little progress.</p>

        <p>Every day.</p>
      </div>
    </div>
  )
}

function Marquee() {
  const items = [
    'Interactive courses',
    'Hands-on lessons',
    'Code practice',
    'Quizzes',
    'Progress tracking',
    'Modules',
    'Build skills',
    'Master topics',
  ]

  // Build one set: word + logo alternating. Logos are decorative (aria-hidden).
  const base = items.flatMap((item, i) => [
    <span
      key={`word-${i}`}
      className="px-3 py-1.5 text-[13px] font-semibold text-aktif-gold whitespace-nowrap"
    >
      {item}
    </span>,
    <img
      key={`logo-${i}`}
      src="/assets/aktibo-symbol.png"
      alt=""
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
      decoding="async"
    />,
  ])

  // Duplicate the set so translate3d(-50%) loops seamlessly: after moving left by
  // exactly half the track width, the second copy lands where the first copy was,
  // so the reset snap is invisible. `will-change` keeps it GPU-smooth.
  const track = [...base, ...base]

  return (
    <div className="overflow-hidden w-full relative">
      <div className="flex items-center gap-6 animate-marquee">{track}</div>
    </div>
  )
}

function LiveDemo() {
  const [runClicked, setRunClicked] = useState(false)
  const [answer, setAnswer] = useState(null) // null | 'correct' | 'wrong'

  return (
    <section className="bg-surface-light px-6 py-[56px] md:px-[72px]">
      <div className="mx-auto max-w-page">
        <div className="text-center mb-10">
          <p className="text-[12px] font-bold text-text-secondary uppercase tracking-widest">
            See it in action
          </p>
          <h2 className="mt-2 text-[32px] font-semibold sm:text-[38px] leading-[1.35]">
            Read it, then do it.
          </h2>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Code lesson mock */}
          <article className="rounded-[16px] bg-aktif-navy p-6 text-white shadow-lg">
            <div className="flex items-center gap-2 mb-4">
              <div className="size-2.5 rounded-full bg-red-500" />
              <div className="size-2.5 rounded-full bg-yellow-500" />
              <div className="size-2.5 rounded-full bg-green-500" />
              <span className="ml-4 text-[11px] font-medium text-text-muted">
                example.js
              </span>
            </div>

            <pre className="overflow-auto text-[12px] font-mono text-text-muted">
              {`function greet(name) {\n  return "Hello, " + name + "!";\n}\n\nconsole.log(greet("learner"));`}
            </pre>

            <button
              onClick={() => setRunClicked(true)}
              className="mt-5 inline-flex h-9 items-center gap-2 rounded-[6px] border border-[#304074] px-3 text-[12px] font-medium text-aktif-gold hover:bg-white/10 transition"
            >
              {runClicked ? 'Running…' : 'Run code'}
            </button>

            {runClicked && (
              <p className="mt-3 text-[12px] text-[#7dd3fc]">
                Hello, learner!
              </p>
            )}
          </article>

          {/* Practice question mock */}
          <article className="rounded-[16px] bg-white p-6 text-text-primary shadow-lg border border-[#dee4ee]">
            <p className="text-[11px] font-bold text-text-secondary uppercase tracking-widest mb-3">
              Practice question
            </p>
            <p className="text-[17px] font-semibold mb-6 leading-[1.5]">
              What makes a lesson "active" instead of passive?
            </p>

            <div className="space-y-2">
              <button
                onClick={() => setAnswer('wrong')}
                className={`w-full text-left px-4 py-3 rounded-[8px] border text-[14px] text-text-primary transition ${
                  answer === 'wrong'
                    ? 'border-state-danger bg-[#fdecea] text-state-danger'
                    : 'border-[#dee4ee] hover:bg-[#f4f6fa]'
                }`}
              >
                Students read a lot of text
              </button>
              <button
                onClick={() => setAnswer('correct')}
                className={`w-full text-left px-4 py-3 rounded-[8px] border text-[14px] text-text-primary transition ${
                  answer === 'correct'
                    ? 'border-[#16a34a] bg-[#ecfdf5] text-[#16a34a]'
                    : 'border-[#dee4ee] hover:bg-[#f4f6fa]'
                }`}
              >
                They run code and answer questions right after
              </button>
              <button
                onClick={() => setAnswer('wrong')}
                className={`w-full text-left px-4 py-3 rounded-[8px] border text-[14px] text-text-primary transition ${
                  answer === 'wrong'
                    ? 'border-state-danger bg-[#fdecea] text-state-danger'
                    : 'border-[#dee4ee] hover:bg-[#f4f6fa]'
                }`}
              >
                Instructors record long videos
              </button>
            </div>

            {answer === 'correct' && (
              <p className="mt-4 flex items-center gap-2 text-[13px] font-medium text-[#16a34a]">
                <span role="img">✓</span> Exactly — practice while it's fresh, with immediate feedback.
              </p>
            )}
            {answer === 'wrong' && (
              <p className="mt-4 flex items-center gap-2 text-[13px] font-medium text-state-danger">
                <span role="img">✗</span> Not quite. Active learning means doing, not just consuming.
              </p>
            )}
          </article>
        </div>
      </div>
    </section>
  )
}

/** Public product overview, including interactive demonstrations and workspace links. */
export function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-text-primary animate-page-fade">
      <Navbar />

      <main>
        {/* ── Hero ── */}
        <section className="min-h-[656px] bg-aktif-navy px-6 pb-12 pt-10 text-text-inverse md:px-[72px] md:pt-[72px]">
          <div className="mx-auto max-w-page">
            <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,600fr)_minmax(0,620fr)] xl:gap-[clamp(24px,5.27vw,76px)]">
              <div className="flex flex-col items-start pt-0.5">
                <div className="mb-[18px]">
                  <p className="text-[12px] font-bold leading-[1.45] text-aktif-gold uppercase tracking-widest">
                    Interactive Learning, Made Active
                  </p>
                </div>

                <h1 className="text-[clamp(44px,4.45vw,64px)] font-semibold leading-[1.1] tracking-[-1.92px]">
                  Stop reading. Start doing.
                </h1>

                <p className="mt-[22px] max-w-[520px] pt-3 text-[18px] leading-[1.45] text-[#d1d8ee] sm:text-[20px]">
                  Most online courses are still a wall of text — passive, tiring,
                  easy to quit. AKTIBO LMS flips it: rich-media lessons, code you can
                  run inside the lesson, and practice questions the moment a concept
                  sinks in.
                </p>

                <div className="mt-[50px] flex flex-wrap gap-4">
                  <Link
                    to="/register"
                    className="flex h-14 w-[216px] items-center justify-center rounded-lg bg-aktif-gold px-4 text-center text-[16px] font-semibold text-aktif-navy transition hover:-translate-y-0.5 hover:bg-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aktif-gold"
                  >
                    Create an account
                  </Link>

                  <Link
                    to="/login"
                    className="flex h-14 w-[200px] items-center justify-center rounded-lg border border-[#5d6994] px-4 text-center text-[16px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aktif-gold"
                  >
                    Explore courses
                  </Link>
                </div>

                <Link
                  to="/login"
                  className="mt-3 text-[14px] leading-[1.45] text-[#d1d8ee] underline-offset-4 hover:underline"
                >
                  Already learning with us? Log in to continue.
                </Link>

                <div className="mt-7 flex items-center gap-3">
                  <span className="flex h-6 w-16 items-center justify-center rounded-full bg-[#ffb600] text-[10px] font-medium text-aktif-navy">
                    NEW
                  </span>

                  <span className="text-[12px] text-[#cfd6e5]">Start your learning journey</span>
                </div>
              </div>

              <div className="relative mt-1 w-full max-w-[620px]">
                <p className="mb-3 text-right text-[11px] font-medium leading-[1.45] text-[#d1d8ee]">
                  AN EXAMPLE OF YOUR LEARNING SPACE
                </p>

                <WorkspacePreview />
              </div>
            </div>
          </div>
        </section>

        {/* ── Marquee ── */}
        <section className="bg-[#000e53] py-4 overflow-hidden md:px-[72px]">
          <Marquee />
        </section>

        {/* ── The problem ── */}
        <section className="bg-white px-6 py-[56px] md:px-[72px]">
          <div className="mx-auto max-w-page">
            <div className="grid items-start gap-8 xl:grid-cols-2 xl:gap-[clamp(24px,5.27vw,76px)]">
              <div>
                <span className="inline-block mb-4 px-3 py-1 rounded-full bg-surface-light text-[11px] font-bold text-text-secondary uppercase tracking-widest">
                  The problem
                </span>

                <h2 className="text-[32px] font-semibold sm:text-[38px] leading-[1.35]">
                  Learning shouldn't feel like a wall of text.
                </h2>

                <p className="mt-4 text-[17px] leading-[1.6] text-text-secondary max-w-[480px]">
                  Traditional LMS courses pile on static, text-dense modules. Students
                  scroll, skim, and fatigue — then disengage. There's no place to try
                  what they just read, so nothing sticks and completion drops.
                </p>
              </div>

              <div className="hidden xl:flex items-center justify-center">
                {/* Stylized "wall of text" — pure CSS, no new image asset */}
                <div className="relative h-[340px] w-[440px] rounded-[20px] bg-surface-light border border-[#dee4ee] overflow-hidden">
                  <div className="absolute inset-0 p-6">
                    <div className="space-y-3 h-full">
                      <div className="h-3 w-full bg-[#cfd6e5] rounded-sm" />
                      <div className="h-3 w-[75%] bg-[#596579] rounded-sm opacity-70" />
                      <div className="h-4 w-full bg-[#cfd6e5] rounded-sm" />
                      <div className="h-3 w-[90%] bg-[#596579] rounded-sm opacity-70" />
                      <div className="h-5 w-full bg-[#596579] rounded-sm" />
                      <div className="h-3 w-[60%] bg-[#cfd6e5] rounded-sm opacity-50" />
                      <div className="h-4 w-full bg-[#596579] rounded-sm opacity-70" />
                      <div className="h-3 w-full bg-[#cfd6e5] rounded-sm opacity-50" />
                      <div className="h-5 w-[85%] bg-[#596579] rounded-sm" />
                    </div>
                    <div className="absolute bottom-6 left-6 right-6 h-[1px] bg-aktif-gold opacity-30 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── The solution ── */}
        <section className="bg-aktif-gold px-6 py-[58px] md:px-[72px]">
          <div className="mx-auto max-w-page">
            <div className="text-center mb-14">
              <p className="text-[12px] font-bold text-aktif-navy uppercase tracking-widest">
                The solution
              </p>
              <h2 className="mt-2 text-[32px] font-semibold sm:text-[38px] leading-[1.35] text-aktif-navy">
                Interactive learning, made active.
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {benefits.map((benefit) => (
                <article
                  className="min-h-[240px] rounded-[12px] bg-white px-6 py-[22px] text-text-primary"
                  key={benefit.number}
                >
                  <p className="text-[14px] font-bold text-aktif-navy">{benefit.number}</p>

                  <h3 className="mt-3 text-[21px] font-semibold">{benefit.title}</h3>

                  <p className="mt-3 text-[16px] leading-[1.45] text-text-secondary">
                    {benefit.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── See it in action ── */}
        <LiveDemo />

        {/* ── How it works ── */}
        <section className="bg-white px-6 py-[54px] md:px-[72px]">
          <div className="mx-auto max-w-page">
            <div className="text-center mb-10">
              <p className="text-[12px] font-bold text-text-secondary uppercase tracking-widest">
                How it works
              </p>
              <h2 className="mt-2 text-[32px] font-semibold sm:text-[38px] leading-[1.35]">
                A simple start. A steady rhythm.
              </h2>
            </div>

            <div className="mt-8 mb-6 px-4">
              <div className="flex justify-between mb-2 text-[10px] font-bold text-aktif-navy uppercase tracking-widest">
                <span>1</span>
                <span>2</span>
                <span>3</span>
              </div>
              <div className="relative h-2 w-full bg-[#dee4ee] rounded-full overflow-hidden">
                <div className="h-full bg-aktif-gold animate-progress-fill" />
              </div>
              <p className="mt-3 text-[13px] text-text-secondary text-center">
                Work through the three steps to keep your rhythm going.
              </p>
            </div>

            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {steps.map((step) => (
                <article className="relative" key={step.number}>
                  <span className="relative z-[1] inline-flex size-12 items-center justify-center rounded-[10px] bg-aktif-navy text-[16px] font-semibold text-white">
                    {step.number}
                  </span>

                  <h3 className="mt-4 text-[22px] font-semibold">{step.title}</h3>

                  <p className="mt-2 text-[16px] text-text-secondary">{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="bg-aktif-navy px-6 py-[52px] text-white md:px-[72px]">
          <div className="mx-auto max-w-page text-center">
            <p className="text-[11px] font-bold text-aktif-gold uppercase tracking-widest">
              YOUR NEXT CHAPTER
            </p>

            <h2 className="mt-2 text-[36px] font-semibold sm:text-[44px]">
              Start small. Go further.
            </h2>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register"
                className="flex h-14 w-full sm:w-auto items-center justify-center rounded-lg bg-aktif-gold px-6 font-semibold text-aktif-navy transition hover:-translate-y-0.5 hover:bg-amber-400 md:w-[288px]"
              >
                Create an account
              </Link>
            </div>

            <div className="mt-4 flex flex-col gap-3 text-[16px] text-[#d1d8ee] sm:flex-row sm:items-center sm:justify-between">
              <p>Make your next step a learning step with AKTIBO.</p>

              <Link to="/login" className="text-[14px] underline underline-offset-4">
                Already registered? Log in
              </Link>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="bg-surface-light px-6 py-[56px] md:px-[72px]">
          <div className="mx-auto max-w-page">
            <div className="text-center mb-10">
              <p className="text-[12px] font-bold text-text-secondary uppercase tracking-widest">
                A little clarity
              </p>
              <h2 className="mt-2 text-[34px] font-semibold leading-[1.35]">
                Before you get started.
              </h2>
            </div>

            <div>
              {faqs.map((faq, index) => (
                <article
                  className={`min-h-[112px] py-5 ${index < faqs.length - 1 ? 'border-b border-[#dee4ee]' : ''}`}
                  key={faq.question}
                >
                  <h3 className="text-[20px] font-semibold">{faq.question}</h3>

                  <p className="mt-2 text-[16px] text-text-secondary">{faq.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-aktif-navy px-6 pb-8 pt-8 text-white md:px-[72px]">
        <div className="mx-auto max-w-page border-t border-[#304074] pt-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/" className="flex items-center gap-3">
              <img src="/assets/aktibo-symbol.png" alt="" className="size-10 object-contain" />

              <span className="font-display text-[18px]">AKTIBO LMS</span>
            </Link>

            <nav aria-label="Footer navigation" className="flex flex-wrap gap-2">
              {[
                {
                  to: '/login',
                  label: 'Explore',
                },
                {
                  to: '/login',
                  label: 'Log in',
                },
              ].map((item) => (
                <Link
                  to={item.to}
                  className="flex min-h-11 items-center justify-center rounded-lg px-4 text-[14px] font-medium hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-aktif-gold"
                  key={item.label}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-3 flex flex-col gap-2 text-[14px] text-[#d1d8ee] sm:flex-row sm:items-center sm:justify-between">
            <p>A more focused way to learn.</p>

            <p>Learning, with focus.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
