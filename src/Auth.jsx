import { useState } from 'react'
import { login, register } from './api'

const input =
  'w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30'

// Edit these to match the real apps inside your Drive
const apps = [
  { name: 'Files', color: 'bg-teal-400' },
  { name: 'Docs', color: 'bg-sky-400' },
  { name: 'Sheets', color: 'bg-emerald-400' },
  { name: 'Photos', color: 'bg-amber-400' },
  { name: 'Notes', color: 'bg-rose-400' },
]

const files = [
  { name: 'Project plan.docx', meta: 'Edited today', color: 'bg-sky-500' },
  { name: 'Budget 2026.xlsx', meta: 'Shared with 3', color: 'bg-emerald-500' },
  { name: 'Trip photos', meta: '148 items', color: 'bg-amber-500' },
  { name: 'Meeting notes', meta: 'Edited 2d ago', color: 'bg-rose-500' },
]

const EyeIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {off ? (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6a12.6 12.6 0 0 1-2.9 3.5M6.5 7.6A12.7 12.7 0 0 0 2.5 12c1 2 4.5 6 9.5 6a9.6 9.6 0 0 0 4-.9" />
        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      </>
    ) : (
      <>
        <path d="M2.5 12C3.5 10 7 6 12 6s8.5 4 9.5 6c-1 2-4.5 6-9.5 6s-8.5-4-9.5-6z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
)

function Showcase() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-teal-950 p-12 text-white lg:flex">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-700/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />

      <div className="relative flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-400 text-teal-950">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
          </svg>
        </span>
        <span className="text-lg font-semibold tracking-tight">Drive</span>
      </div>

      <div className="relative">
        <h2 className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
          Your files and the apps that open them, in one place.
        </h2>
        <p className="mt-4 max-w-sm text-teal-100/70">
          Store, edit and share from any device. Docs, sheets and photos live side by side.
        </p>

        {/* Mock Drive window */}
        <div className="mt-10 max-w-md rounded-xl border border-white/10 bg-white/95 p-4 text-stone-800 shadow-2xl">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
            <div className="ml-3 h-6 flex-1 rounded-md bg-stone-100 px-2.5 text-xs leading-6 text-stone-400">Search in Drive</div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {files.map((f) => (
              <div key={f.name} className="flex items-center gap-3 rounded-lg border border-stone-200 p-2.5">
                <span className={`h-9 w-9 shrink-0 rounded-md ${f.color}`} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{f.name}</p>
                  <p className="text-[11px] text-stone-500">{f.meta}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-stone-200">
              <div className="h-full w-[55%] rounded-full bg-teal-600" />
            </div>
            <p className="mt-1.5 text-[11px] text-stone-500">8.2 GB of 15 GB used</p>
          </div>
        </div>
      </div>

      <div className="relative flex flex-wrap gap-2">
        {apps.map((a) => (
          <span key={a.name} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1.5 pl-2 pr-3.5 text-sm text-teal-50">
            <span className={`h-4 w-4 rounded-full ${a.color}`} />
            {a.name}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function Auth() {
  const [signup, setSignup] = useState(false)
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [msg, setMsg] = useState({ text: '', ok: false })

  const field = (key, props) => (
    <input
      required
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      className={input}
      {...props}
    />
  )

  async function submit(e) {
    e.preventDefault()
    setMsg({ text: '', ok: false })
    try {
      if (signup) {
        await register(form)
        setSignup(false)
        setForm({ ...form, password: '' })
        setMsg({ text: 'Account created. Log in to continue.', ok: true })
      } else {
        await login(form.email, form.password) // the store gets the token and App switches to Drive
      }
    } catch (x) {
      const wrongLogin = !signup && [401, 403].includes(x.status)
      setMsg({ text: wrongLogin ? 'Wrong email or password.' : x.message, ok: false })
    }
  }

  return (
    <div className="grid min-h-screen bg-stone-50 lg:grid-cols-[1.1fr_1fr]">
      <Showcase />

      <main className="grid place-items-center px-5 py-10">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-700 text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
              </svg>
            </span>
            <span className="font-semibold text-stone-800">Drive</span>
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              {signup ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              {signup ? 'Get started with your own Drive.' : 'Log in to open your Drive.'}
            </p>
          </div>

          <div className="space-y-3.5">
            {signup && field('name', { placeholder: 'Name', autoComplete: 'name' })}
            {field('email', { type: 'email', placeholder: 'Email', autoComplete: 'email' })}
            <div className="relative">
              {field('password', {
                type: show ? 'text' : 'password',
                placeholder: 'Password',
                autoComplete: signup ? 'new-password' : 'current-password',
                className: `${input} pr-11`,
              })}
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-stone-400 hover:text-stone-700 focus:outline-none focus-visible:text-teal-700"
              >
                <EyeIcon off={show} />
              </button>
            </div>
          </div>

          {msg.text && (
            <p
              role="alert"
              className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-teal-50 text-teal-800' : 'bg-red-50 text-red-700'}`}
            >
              {msg.text}
            </p>
          )}

          <button className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-medium text-white transition hover:bg-teal-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2">
            {signup ? 'Create account' : 'Log in'}
          </button>

          <p className="text-center text-sm text-stone-500">
            {signup ? 'Already have an account?' : 'New here?'}{' '}
            <button
              type="button"
              onClick={() => {
                setSignup(!signup)
                setMsg({ text: '', ok: false })
              }}
              className="font-medium text-teal-700 hover:underline"
            >
              {signup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}