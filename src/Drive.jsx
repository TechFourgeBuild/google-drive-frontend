import { useEffect, useState } from 'react'
import { api, download, logout } from './api'
import { claims, useAuth } from './store'

const ROOT = { id: null, name: 'My Drive' }
const MAX_UPLOAD_MB = 100 // same as spring.servlet.multipart.max-file-size in file-service

const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`)
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

const input =
  'rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40'

const PATHS = {
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5',
  download: 'M12 4v11m0 0l-4-4m4 4l4-4M5 20h14',
  upload: 'M12 16V5m0 0l-4 4m4-4l4 4M5 20h14',
  plus: 'M12 5v14M5 12h14',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4m0 0l4-4m-4 4h12',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-8z',
}

const Icon = ({ name, className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)

const extStyle = (name) => {
  const ext = name.split('.').pop().toLowerCase()
  if (ext === 'pdf') return 'bg-red-100 text-red-600'
  if (['doc', 'docx', 'txt', 'md'].includes(ext)) return 'bg-sky-100 text-sky-600'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'bg-emerald-100 text-emerald-600'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'bg-amber-100 text-amber-600'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'bg-violet-100 text-violet-600'
  return 'bg-stone-200 text-stone-600'
}

const act =
  'grid h-8 w-8 place-items-center rounded-lg text-stone-400 transition hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600'

function Logo({ dark }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`grid h-9 w-9 place-items-center rounded-lg ${dark ? 'bg-teal-400 text-teal-950' : 'bg-teal-700 text-white'}`}>
        <Icon name="folder" className="h-5 w-5" />
      </span>
      <span className={`text-lg font-semibold tracking-tight ${dark ? 'text-white' : 'text-stone-900'}`}>Drive</span>
    </div>
  )
}

function FolderCard({ f, admin, onOpen, onRename, onDelete }) {
  return (
    <div className="group relative flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
      <button onClick={() => onOpen(f)} className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-teal-100 text-teal-700">
          <Icon name="folder" className="h-6 w-6" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-stone-800 group-hover:text-teal-800">{f.name}</span>
          <span className="block truncate text-xs text-stone-500">
            {fmtDate(f.createdAt)}
            {admin && ` · user ${f.ownerId}`}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {onRename && (
          <button onClick={() => onRename(f)} className={`${act} hover:text-teal-700`} title="Rename" aria-label={`Rename ${f.name}`}>
            <Icon name="pencil" />
          </button>
        )}
        {onDelete && (
          <button onClick={() => onDelete('folders', f)} className={`${act} hover:text-red-600`} title="Delete" aria-label={`Delete ${f.name}`}>
            <Icon name="trash" />
          </button>
        )}
      </div>
    </div>
  )
}

// Used for the folder view and for search results. Rename/Delete only show when handlers are passed.
function List({ folders, files, admin, onOpen, onGet, onRename, onDelete }) {
  if (!folders.length && !files.length)
    return (
      <div className="rounded-2xl border-2 border-dashed border-stone-300 bg-white/60 px-4 py-20 text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-teal-100 text-teal-700">
          <Icon name="upload" className="h-8 w-8" />
        </span>
        <p className="mt-5 text-base font-semibold text-stone-800">Nothing here yet</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-stone-500">Upload a file or create a folder to start organising your drive.</p>
      </div>
    )
  return (
    <div className="space-y-8">
      {folders.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-stone-700">Folders</h3>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {folders.map((f) => (
              <FolderCard key={`folder-${f.id}`} f={f} admin={admin} onOpen={onOpen} onRename={onRename} onDelete={onDelete} />
            ))}
          </div>
        </section>
      )}
      {files.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-stone-700">Files</h3>
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-500">
              <span className="w-10 shrink-0" />
              <span className="flex-1">Name</span>
              {admin && <span className="hidden w-20 text-right md:block">Owner</span>}
              <span className="hidden w-20 text-right sm:block">Size</span>
              <span className="hidden w-28 text-right sm:block">Created</span>
              <span className="w-[72px]" />
            </div>
            <ul className="divide-y divide-stone-100">
              {files.map((f) => (
                <li key={`file-${f.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-teal-50/50">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${extStyle(f.name)}`}>
                    <Icon name="file" className="h-5 w-5" />
                  </span>
                  <button onClick={() => onGet(f)} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-stone-800 hover:text-teal-700">
                    {f.name}
                  </button>
                  {admin && <span className="hidden w-20 text-right text-sm text-stone-400 md:block">user {f.ownerId}</span>}
                  <span className="hidden w-20 text-right text-sm text-stone-500 sm:block">{fmtSize(f.size)}</span>
                  <span className="hidden w-28 text-right text-sm text-stone-500 sm:block">{fmtDate(f.createdAt)}</span>
                  <div className="flex w-[72px] justify-end gap-1">
                    <button
                      onClick={() => onGet(f)}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-700 transition hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                      title="Download"
                      aria-label={`Download ${f.name}`}
                    >
                      <Icon name="download" />
                    </button>
                    {onDelete && (
                      <button onClick={() => onDelete('files', f)} className={`${act} hover:bg-red-50 hover:text-red-600`} title="Delete" aria-label={`Delete ${f.name}`}>
                        <Icon name="trash" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}

export default function Drive() {
  const { sub: email, role } = claims(useAuth((s) => s.token))
  const admin = role === 'ADMIN'

  const [path, setPath] = useState([ROOT]) // breadcrumb, last item is the open folder
  const [folders, setFolders] = useState([])
  const [files, setFiles] = useState([])
  const [found, setFound] = useState(null) // search response, or null
  const [q, setQ] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const cur = path.at(-1).id

  const load = () =>
    Promise.all([
      api(`/folders${cur ? `?parentId=${cur}` : ''}`),
      api(`/files${cur ? `?folderId=${cur}` : ''}`),
    ])
      .then(([fo, fi]) => {
        setFolders(fo)
        setFiles(fi)
      })
      .catch((e) => setErr(e.message))

  useEffect(() => {
    load()
  }, [cur])

  // Runs a write call, reloads the list, and resolves to true or false.
  const run = (action) => {
    setErr('')
    return action()
      .then(() => (load(), true))
      .catch((e) => (setErr(e.message), false))
  }

  const open = (f) => {
    setErr('')
    setFound(null)
    setPath([...(found ? [ROOT] : path), { id: f.id, name: f.name }])
  }
  const get = (f) => download(f).catch((e) => setErr(e.message))

  const mkdir = (e) => {
    e.preventDefault()
    const n = name.trim()
    if (n) run(() => api('/folders', { method: 'POST', body: { name: n, parentId: cur } })).then((ok) => ok && setName(''))
  }

  const rename = (f) => {
    const n = prompt('Rename folder', f.name)?.trim()
    if (n && n !== f.name) run(() => api(`/folders/${f.id}`, { method: 'PUT', body: { name: n } }))
  }

  const remove = (kind, f) => confirm(`Delete "${f.name}"?`) && run(() => api(`/${kind}/${f.id}`, { method: 'DELETE' }))

  const upload = (e) => {
    const file = e.target.files[0]
    e.target.value = '' // lets the same file be picked again
    if (!file) return
    if (file.size > MAX_UPLOAD_MB * 1048576) return setErr(`${file.name} is larger than ${MAX_UPLOAD_MB} MB.`)
    const body = new FormData()
    body.append('file', file)
    if (cur) body.append('folderId', cur)
    run(() => api('/files', { method: 'POST', body }))
  }

  const search = (e) => {
    e.preventDefault()
    const term = q.trim()
    if (!term) return setFound(null)
    setErr('')
    api(`/search?q=${encodeURIComponent(term)}`)
      .then(setFound)
      .catch((x) => setErr(x.message))
  }
  const clear = () => (setFound(null), setQ(''))
  const home = () => (clear(), setPath([ROOT]))

  const shown = found ?? { folders, files }
  const totalSize = shown.files.reduce((s, f) => s + (f.size || 0), 0)

  return (
    <div className="flex min-h-screen bg-stone-100 text-stone-800">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-hidden bg-teal-950 p-5 text-white lg:flex">
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="relative space-y-8">
          <Logo dark />
          <nav className="space-y-1">
            <button
              onClick={home}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                !found && path.length === 1 ? 'bg-white/10 text-white' : 'text-teal-100/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon name="home" className="h-[18px] w-[18px]" /> My Drive
            </button>
          </nav>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-medium text-teal-100/60">{found ? 'In search results' : 'In this folder'}</p>
            <p className="mt-2 text-2xl font-semibold">{fmtSize(totalSize)}</p>
            <p className="mt-1 text-sm text-teal-100/70">
              {plural(shown.folders.length, 'folder')}, {plural(shown.files.length, 'file')}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-3 border-t border-white/10 pt-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-400 text-sm font-semibold uppercase text-teal-950">{email?.[0]}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{email}</p>
            {admin && <p className="text-xs text-amber-300">Admin</p>}
          </div>
          <button onClick={logout} title="Log out" aria-label="Log out" className="grid h-8 w-8 place-items-center rounded-lg text-teal-100/70 hover:bg-white/10 hover:text-white">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Top bar */}
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <form onSubmit={search} className="relative flex-1 sm:max-w-xl">
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-stone-400">
              <Icon name="search" />
            </span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={100}
              placeholder="Search files and folders"
              aria-label="Search files and folders"
              className={`${input} w-full border-transparent bg-stone-100 pl-9 focus:border-teal-500 focus:bg-white`}
            />
          </form>
          <button onClick={logout} className="ml-auto rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100 lg:hidden">
            Log out
          </button>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8">
          {/* Hero banner */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 to-teal-950 p-6 text-white shadow-lg sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-5">
              <div className="min-w-0">
                {found ? (
                  <>
                    <h2 className="text-2xl font-semibold tracking-tight">Results for “{found.query}”</h2>
                    <p className="mt-1 text-sm text-teal-100/70">
                      {plural(found.folders.length, 'folder')}, {plural(found.files.length, 'file')} found
                    </p>
                  </>
                ) : (
                  <>
                    <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1.5 text-2xl font-semibold tracking-tight">
                      {path.map((p, i) => (
                        <span key={i} className="flex items-center gap-1.5">
                          {i > 0 && <span className="text-teal-300/50">/</span>}
                          {i === path.length - 1 ? (
                            <span>{p.name}</span>
                          ) : (
                            <button onClick={() => setPath(path.slice(0, i + 1))} className="text-teal-200/70 hover:text-white">
                              {p.name}
                            </button>
                          )}
                        </span>
                      ))}
                    </nav>
                    <p className="mt-1 text-sm text-teal-100/70">
                      {plural(folders.length, 'folder')}, {plural(files.length, 'file')}
                    </p>
                  </>
                )}
              </div>

              {found ? (
                <button onClick={clear} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/20 transition hover:bg-white/20">
                  Clear search
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <form onSubmit={mkdir} className="flex gap-2">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={255}
                      placeholder="Folder name"
                      aria-label="Folder name"
                      className={`${input} w-36 border-white/20 bg-white/10 text-white placeholder:text-teal-100/50 focus:border-teal-300`}
                    />
                    <button className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-sm font-medium ring-1 ring-white/20 transition hover:bg-white/20">
                      <Icon name="plus" /> New folder
                    </button>
                  </form>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal-900 shadow-sm transition hover:bg-teal-50 focus-within:ring-2 focus-within:ring-white focus-within:ring-offset-2 focus-within:ring-offset-teal-900">
                    <Icon name="upload" /> Upload file
                    <input type="file" hidden onChange={upload} />
                  </label>
                </div>
              )}
            </div>
          </section>

          {err && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {err}
            </p>
          )}

          {found && (!found.filesAvailable || !found.foldersAvailable) && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {found.filesAvailable ? 'Folder' : 'File'} results are unavailable right now. Showing the rest.
            </p>
          )}

          {found ? (
            <List folders={found.folders} files={found.files} admin={admin} onOpen={open} onGet={get} />
          ) : (
            <List folders={folders} files={files} admin={admin} onOpen={open} onGet={get} onRename={rename} onDelete={remove} />
          )}
        </main>
      </div>
    </div>
  )
}
