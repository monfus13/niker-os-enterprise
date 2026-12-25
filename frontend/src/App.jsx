import { useState } from 'react'

const initialMessages = {
  comercial: [{
    role: 'assistant',
    content: 'Hola, soy Copilotitu. Puedo ayudarte a interpretar el inventario y los datos comerciales disponibles.'
  }],
  desarrollo: [{
    role: 'assistant',
    content: 'Hola, soy Copilotitu. Indica un repositorio público de GitHub y una consulta para analizar su documentación y archivos relevantes.'
  }]
}

export default function App() {
  const [token, setToken] = useState(sessionStorage.getItem('niker-token') || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [mode, setMode] = useState('comercial')
  const [repository, setRepository] = useState('monfus13/niker-os-enterprise')
  const [messages, setMessages] = useState(initialMessages)
  const [question, setQuestion] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const login = async (event) => {
    event.preventDefault()
    setLoginError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo iniciar sesión.')
      sessionStorage.setItem('niker-token', result.token)
      setToken(result.token)
      setPassword('')
    } catch (err) {
      setLoginError(err.message)
    }
  }

  const sendQuestion = async (event) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || sending) return
    const conversation = messages[mode]
    setError('')
    setQuestion('')
    setMessages(current => ({
      ...current,
      [mode]: [...conversation, { role: 'user', content: text }]
    }))
    setSending(true)
    try {
      const response = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode,
          message: text,
          history: conversation.slice(-10),
          ...(mode === 'desarrollo' ? { repository } : {})
        })
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'No se pudo obtener una respuesta.')
      setMessages(current => ({
        ...current,
        [mode]: [...current[mode], { role: 'assistant', content: result.answer }]
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const logout = () => {
    sessionStorage.removeItem('niker-token')
    setToken('')
  }

  if (!token) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="brand-mark">N</div>
          <p className="eyebrow">NIKER OS</p>
          <h1>Ingresar</h1>
          <p className="muted">Accede para usar Copilotitu.</p>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
          {loginError && <p className="error" role="alert">{loginError}</p>}
          <button className="primary-button" type="submit">Entrar</button>
        </form>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="NIKER OS inicio">
          <span className="brand-mark">N</span>
          <span>NIKER <strong>OS</strong></span>
        </a>
        <button className="text-button" type="button" onClick={logout}>Cerrar sesión</button>
      </header>
      <section className="assistant-layout">
        <aside className="sidebar">
          <p className="eyebrow">ASISTENTE</p>
          <h1>Copilotitu</h1>
          <p className="muted">Tu apoyo para operar y entender cada proyecto.</p>
          <label className="mode-option">
            <input type="radio" name="mode" value="comercial" checked={mode === 'comercial'} onChange={() => setMode('comercial')} />
            <span><strong>Comercial</strong><small>Inventario y actividad del negocio</small></span>
          </label>
          <label className="mode-option">
            <input type="radio" name="mode" value="desarrollo" checked={mode === 'desarrollo'} onChange={() => setMode('desarrollo')} />
            <span><strong>Desarrollo</strong><small>Documentación y repositorios públicos</small></span>
          </label>
          {mode === 'desarrollo' && (
            <div className="repo-field">
              <label htmlFor="repository">Repositorio público</label>
              <input id="repository" value={repository} onChange={e => setRepository(e.target.value)} placeholder="propietario/repositorio" />
            </div>
          )}
          <p className="privacy-note">Las consultas y el contexto necesario se envían al proveedor de IA para generar respuestas. No incluyas contraseñas ni datos sensibles.</p>
        </aside>
        <section className="chat-panel" aria-label="Conversación con Copilotitu">
          <div className="chat-heading">
            <div>
              <p className="eyebrow">{mode === 'comercial' ? 'NEGOCIO' : 'PROYECTO'}</p>
              <h2>{mode === 'comercial' ? 'Asistente comercial' : 'Asistente de desarrollo'}</h2>
            </div>
            <span className="status-indicator">Consultas vía backend</span>
          </div>
          <div className="messages" aria-live="polite">
            {messages[mode].map((item, index) => (
              <article className={`message ${item.role}`} key={`${mode}-${index}`}>
                <span className="message-author">{item.role === 'assistant' ? 'COPILOTITU' : 'TÚ'}</span>
                <p>{item.content}</p>
              </article>
            ))}
            {sending && <p className="muted loading-message">Copilotitu está preparando una respuesta…</p>}
          </div>
          <form className="composer" onSubmit={sendQuestion}>
            {error && <p className="error" role="alert">{error}</p>}
            <label className="sr-only" htmlFor="question">Escribe tu consulta</label>
            <textarea
              id="question"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder={mode === 'comercial' ? 'Pregunta por inventario o actividad comercial…' : 'Describe qué quieres revisar del repositorio…'}
              maxLength={4000}
              rows={3}
              required
            />
            <div className="composer-footer">
              <span className="muted">Hasta 4.000 caracteres</span>
              <button className="primary-button" type="submit" disabled={sending || !question.trim()}>
                {sending ? 'Consultando…' : 'Enviar consulta'}
              </button>
            </div>
          </form>
        </section>
      </section>
    </main>
  )
}
