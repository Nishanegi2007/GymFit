import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './AuthContext';
import { AdminDataPanel, DashboardRoutines, TrainerDataPanel, PortalPage } from './Portal';

function Protected({ children }) {
  const { session } = useAuth();
  return session?.accessToken ? children : <Navigate to="/login" replace />;
}

function AuthPage({ mode }) {
  const { session, signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  if (session) return <Navigate to="/dashboard" replace />;
  const submit = async e => {
    e.preventDefault(); setError('');
    try { await signIn(mode === 'register' ? 'register' : 'login', form); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
  };
  return <main className="auth-shell"><Link className="wordmark" to="/">GYM<span>FIT</span><b>.</b></Link><section className="auth-card"><p className="eyebrow">YOUR NEXT REP STARTS HERE</p><h1>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1><p className="muted">{mode === 'register' ? 'Join a community built around showing up.' : 'Pick up right where you left off.'}</p>
    <form onSubmit={submit} className="form-stack">{mode === 'register' && <label>Full name<input required minLength="2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Alex Morgan" /></label>}<label>Email address<input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>{mode === 'register' && <label>Create account as<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="member">Member</option><option value="trainer">Trainer</option></select></label>}{mode === 'login' && <label>Sign in as<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="member">Member</option><option value="trainer">Trainer</option><option value="admin">Admin</option></select></label>}<label>Password<input type="password" required minLength="8" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>{error && <p className="error">{error}</p>}<button className="button primary full">{mode === 'register' ? 'Create account' : 'Sign in'} <span>↗</span></button></form>
    <p className="switch-auth">{mode === 'register' ? 'Already have an account?' : 'New to GymFit?'} <Link to={mode === 'register' ? '/login' : '/register'}>{mode === 'register' ? 'Sign in' : 'Create an account'}</Link></p></section><p className="auth-foot">BUILT FOR THE LONG GAME. © GYMFIT 2026</p></main>;
}

function Dashboard() {
  const { session, logout } = useAuth();
  const { user, accessToken: token } = session;
  const [menuOpen, setMenuOpen] = useState(false);
  const [subscriptions, setSubscriptions] = useState([]);
  const [report, setReport] = useState(null); const [error, setError] = useState('');
  const refresh = async () => {
    try {
      setSubscriptions(await api('/subscriptions', { token }));
      if (user.role === 'member') setReport(await api(`/reports/progress/${user.id}`, { token }));
    } catch (e) { setError(e.message); }
  };
  useEffect(() => { refresh(); }, []);
  return <div className="app-shell"><aside className="sidebar"><Link className="wordmark" to="/">GYM<span>FIT</span><b>.</b></Link><div className="side-label">WORKSPACE</div><Link className="side-link active" to="/dashboard">◫ <span>Dashboard</span></Link>{user.role!=='member'&&<Link className="side-link" to="/plans">▤ <span>Plan</span></Link>}<Link className="side-link" to="/subscriptions">▤ <span>Subscription</span></Link><Link className="side-link" to="/routines">◷ <span>Routine</span></Link><Link className="side-link" to="/workouts">◷ <span>WorkoutLog</span></Link><div className="sidebar-bottom"><div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div><div className="user-meta"><strong>{user.name}</strong><small>{user.role}</small></div><button aria-label="User menu" className="icon-button" onClick={()=>setMenuOpen(!menuOpen)}>↗</button>{menuOpen&&<div className="profile-menu"><Link to="/profile">Profile</Link><button onClick={logout}>Sign out</button></div>}</div></aside>
    <main className="main-content"><header className="topbar"><span>GYMFIT PORTAL <i>·</i> <strong>{user.role.toUpperCase()}</strong></span><span className="live"><i /> LIVE</span></header><section className="welcome" id="overview"><div><p className="eyebrow">GYMFIT WORKSPACE</p><h1>Let’s get to work, {user.name?.split(' ')[0]}<span>.</span></h1><p className="muted">Progress is built one session at a time. Here’s where you stand.</p></div><div className="streak">✳ <span><b>SHOW UP</b><small>THEN LEVEL UP</small></span></div></section>
      {user.role === 'admin' && <AdminDataPanel/>}{user.role === 'trainer' && <TrainerDataPanel/>}{user.role === 'member' && <DashboardRoutines/>}
      {error && <div className="alert error">{error}</div>}
      <section className="stats-grid" style={{display:user.role === 'member' ? '' : 'none'}}><article className="stat-card"><span>WORKOUTS LOGGED</span><strong>{report?.workoutCount ?? '—'}</strong><small>ALL TIME <b>↗</b></small></article><article className="stat-card"><span>TIME PUT IN</span><strong>{report?.totalMinutes ? <>{Math.floor(report.totalMinutes / 60)}<small>h</small> {report.totalMinutes % 60}<small>m</small></> : <>0<small>h</small> 0<small>m</small></>}</strong><small>TOTAL TRAINING TIME</small></article><article className="stat-card"><span>ACTIVE MEMBERSHIP</span><strong className="plan-stat">{subscriptions.find(s => s.status === 'active')?.plan?.name || 'No plan'}</strong><small>{subscriptions.find(s => s.status === 'active') ? `UNTIL ${new Date(subscriptions.find(s => s.status === 'active').expiryDate).toLocaleDateString()}` : 'VIEW SUBSCRIPTIONS TO CHOOSE A PLAN'}</small></article><article className="stat-card"><span>WEIGHT CHANGE</span><strong>{Number.isFinite(report?.weightChangeKg) ? <>{report.weightChangeKg > 0 ? '+' : ''}{report.weightChangeKg.toFixed(1)}<small>kg</small></> : '—'}</strong><small>FROM FIRST TO LATEST LOG</small></article></section>
      <footer>GYMFIT <span>KEEP SHOWING UP.</span><small>© 2026</small></footer>
    </main></div>;
}

function Landing() { return <main className="landing"><nav><Link className="wordmark" to="/">GYM<span>FIT</span><b>.</b></Link><div><Link to="/login">Sign in</Link><Link className="button primary" to="/register">Get started ↗</Link></div></nav><section className="hero"><div className="hero-copy"><p className="eyebrow">YOUR TRAINING, YOUR TERMS</p><h1>Stronger starts<br/>with <em>showing up.</em></h1><p className="muted">One place for your membership, your training plan and every bit of progress in between.</p><Link className="button primary" to="/register">Start your journey <span>↗</span></Link><div className="hero-foot"><span>✳</span> BUILT FOR THE LONG GAME</div></div><div className="hero-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-figure">✳</div><div className="art-tag">TRAIN WITH INTENTION <b>01 / 03</b></div></div></section><section className="landing-bottom"><div><span>01</span> MEMBERSHIP THAT FITS</div><div><span>02</span> ROUTINES BUILT FOR YOU</div><div><span>03</span> PROGRESS YOU CAN SEE</div></section><footer>GYMFIT <span>KEEP SHOWING UP.</span><small>© 2026</small></footer></main>; }

export default function App() { return <Routes><Route path="/" element={<Landing />} /><Route path="/login" element={<AuthPage mode="login" />} /><Route path="/register" element={<AuthPage mode="register" />} /><Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />{['plans','subscriptions','routines','workouts','profile'].map(page=><Route key={page} path={`/${page}`} element={<Protected><PortalPage page={page}/></Protected>} />)}<Route path="/people/:id" element={<Protected><PortalPage page="person"/></Protected>} /><Route path="/payment-success" element={<Protected><PortalPage page="payment-success"/></Protected>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>; }
