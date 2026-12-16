import React, { useEffect, useMemo, useState } from "react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  PieChart, Pie, Cell
} from "recharts";
import {
  ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown,
  CircleHelp, Edit3, Filter, LayoutDashboard, Plus, Search, Sparkles,
  Target, Trash2, Wallet, X, TrendingUp, PiggyBank
} from "lucide-react";

const KEY = "moneywise.transactions.v1";
const GOAL_KEY = "moneywise.goal.v1";
const COLORS = ["#22c55e", "#ef4444", "#86efac", "#f87171", "#15803d", "#b91c1c"];
const CATEGORIES = ["Pocket money", "Food & snacks", "Travel", "Books", "Entertainment", "Shopping", "Other"];
const dateKey = (date) => { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, "0"); const d = String(date.getDate()).padStart(2, "0"); return `${y}-${m}-${d}`; };
const today = () => dateKey(new Date());
const addDays = (date, days) => { const result = new Date(date); result.setDate(result.getDate() + days); return result; };
const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n || 0));
const daysBetween = (a, b) => Math.max(0, Math.ceil((new Date(`${b}T23:59:59`) - new Date(`${a}T00:00:00`)) / 86400000));
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function load(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
}
function seed() {
  const d = (offset) => dateKey(addDays(new Date(), -offset));
  return [
    { id: uid(), date: d(0), type: "in", category: "Pocket money", amount: 1200, note: "Monthly pocket money" },
    { id: uid(), date: d(0), type: "out", category: "Food & snacks", amount: 120, note: "Lunch and snacks" },
    { id: uid(), date: d(1), type: "out", category: "Travel", amount: 60, note: "Bus fare" },
    { id: uid(), date: d(2), type: "out", category: "Books", amount: 240, note: "Notebook" },
    { id: uid(), date: d(3), type: "out", category: "Food & snacks", amount: 85, note: "Evening snacks" },
    { id: uid(), date: d(5), type: "in", category: "Pocket money", amount: 300, note: "Extra allowance" }
  ];
}

function App() {
  const [transactions, setTransactions] = useState(() => load(KEY, null) || seed());
  const [goal, setGoal] = useState(() => load(GOAL_KEY, { title: "New headphones", target: 3000, date: dateKey(addDays(new Date(), 30)) }));
  const [modal, setModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [range, setRange] = useState("all");
  const [toast, setToast] = useState("");

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(transactions)), [transactions]);
  useEffect(() => localStorage.setItem(GOAL_KEY, JSON.stringify(goal)), [goal]);

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.type === "in").reduce((s,t) => s + Number(t.amount), 0);
    const spent = transactions.filter(t => t.type === "out").reduce((s,t) => s + Number(t.amount), 0);
    return { income, spent, balance: income - spent };
  }, [transactions]);

  const expenses = transactions.filter(t => t.type === "out");
  const byCategory = useMemo(() => {
    const grouped = expenses.reduce((acc,t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc; }, {});
    return Object.entries(grouped).map(([name,value]) => ({ name, value })).sort((a,b) => b.value-a.value);
  }, [expenses]);
  const goalProgress = Math.min(100, goal.target > 0 ? Math.max(0, totals.balance / Number(goal.target) * 100) : 0);
  const remaining = Math.max(0, Number(goal.target) - Math.max(0, totals.balance));
  const daysLeft = daysBetween(today(), goal.date);
  const daily = daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
  const biggest = byCategory[0];
  const biggestShare = biggest && totals.spent ? Math.round(biggest.value / totals.spent * 100) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = range === "7" ? dateKey(addDays(new Date(), -6))
      : range === "30" ? dateKey(addDays(new Date(), -29)) : "";
    return [...transactions].filter(t => (!q || `${t.note} ${t.category} ${t.amount} ${t.type}`.toLowerCase().includes(q))
      && (category === "All categories" || t.category === category)
      && (!cutoff || t.date >= cutoff)).sort((a,b) => b.date.localeCompare(a.date));
  }, [transactions, query, category, range]);

  const trend = useMemo(() => {
    return Array.from({length: 7}, (_,i) => {
      const date = addDays(new Date(), -(6-i));
      const key = dateKey(date);
      const day = transactions.filter(t => t.date === key);
      return { day: date.toLocaleDateString("en-IN",{weekday:"short"}), income: day.filter(t=>t.type==="in").reduce((s,t)=>s+Number(t.amount),0),
        spent: day.filter(t=>t.type==="out").reduce((s,t)=>s+Number(t.amount),0) };
    });
  }, [transactions]);

  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 2400); }
  function saveTransaction(data) {
    if (editing) setTransactions(prev => prev.map(t => t.id === editing.id ? {...data, id: editing.id} : t));
    else setTransactions(prev => [...prev, {...data, id: uid()}]);
    setEditing(null); setModal(false); notify(editing ? "Transaction updated" : "Transaction saved");
  }
  function removeTransaction(id) {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) return;
    setTransactions(prev => prev.filter(t => t.id !== id)); notify("Transaction deleted");
  }
  function openEdit(item) { setEditing(item); setModal(true); }

  return <div className="app-shell">
    <header className="topbar glass">
      <a className="brand" href="#"><span className="brand-mark"><Wallet size={20}/></span><span>moneywise<span className="brand-dot">.</span></span></a>
      <div className="topbar-right"><span className="local-badge"><span className="pulse"/> Saved on this device</span><button className="icon-btn" aria-label="Notifications"><Bell size={18}/></button><div className="avatar">A</div></div>
    </header>

    <main className="page">
      <section className="welcome-row">
        <div><p className="eyebrow">YOUR PERSONAL MONEY SPACE</p><h1>Good morning<span className="wave"> ✨</span></h1><p className="muted">A clearer view of your money starts here.</p></div>
        <button className="primary-btn" onClick={() => {setEditing(null);setModal(true)}}><Plus size={18}/> Add transaction</button>
      </section>

      <section className="stats-grid">
        <StatCard label="Total received" value={money(totals.income)} icon={<ArrowDownLeft/>} tone="mint" foot="Money coming in"/>
        <StatCard label="Total spent" value={money(totals.spent)} icon={<ArrowUpRight/>} tone="rose" foot="Money going out"/>
        <StatCard label="Available balance" value={money(totals.balance)} icon={<Wallet/>} tone="blue" foot={totals.balance < 0 ? "You're spending more than you receive" : "You're in control"}/>
      </section>

      <section className="main-grid">
        <div className="panel chart-panel">
          <div className="panel-head"><div><p className="eyebrow">YOUR ACTIVITY</p><h2>Money flow</h2></div><span className="period-pill"><CalendarDays size={14}/> Last 7 days</span></div>
          <div className="chart-legend"><span><i className="legend-dot income"/> Received</span><span><i className="legend-dot spent"/> Spent</span></div>
          <div className="area-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{top:10,right:8,left:-22,bottom:0}}>
            <defs><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22c55e" stopOpacity={.25}/><stop offset="100%" stopColor="#22c55e" stopOpacity={0}/></linearGradient><linearGradient id="spentFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity={.2}/><stop offset="100%" stopColor="#ef4444" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid stroke="#29332d" vertical={false} strokeDasharray="4 5"/><Tooltip formatter={v=>money(v)} contentStyle={{border:"1px solid #303a33",borderRadius:14,boxShadow:"0 10px 30px #22335512"}}/>
            <Area type="monotone" dataKey="income" name="Received" stroke="#22c55e" strokeWidth={2.5} fill="url(#incomeFill)"/><Area type="monotone" dataKey="spent" name="Spent" stroke="#ef4444" strokeWidth={2.5} fill="url(#spentFill)"/>
          </AreaChart></ResponsiveContainer></div>
          <div className="chart-foot"><span>Small steps make a big difference.</span><span className="trend-note"><TrendingUp size={14}/> Keep it up</span></div>
        </div>

        <div className="panel goal-panel">
          <div className="panel-head"><div><p className="eyebrow">YOUR NEXT MILESTONE</p><h2>Savings goal</h2></div><button className="soft-icon" onClick={()=>setGoalModal(true)} aria-label="Edit savings goal"><Edit3 size={16}/></button></div>
          <div className="goal-hero"><div className="goal-icon"><Target size={22}/></div><div><span className="muted small">Saving for</span><h3>{goal.title || "Your next goal"}</h3></div></div>
          <div className="goal-numbers"><div><strong>{money(Math.max(0,totals.balance))}</strong><span>Saved so far</span></div><div className="align-right"><strong>{money(goal.target)}</strong><span>Target amount</span></div></div>
          <div className="progress-track"><div className="progress-fill" style={{width:`${goalProgress}%`}}/></div>
          <div className="progress-meta"><b>{Math.round(goalProgress)}% complete</b><span>{money(remaining)} to go</span></div>
          <div className="goal-bottom"><span><CalendarDays size={14}/> Target: {new Date(`${goal.date}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span><button onClick={()=>setGoalModal(true)}>Edit goal <ChevronDown size={13}/></button></div>
        </div>
      </section>

      <section className="insights-grid">
        <div className="panel category-panel">
          <div className="panel-head"><div><p className="eyebrow">SPENDING BREAKDOWN</p><h2>Where it goes</h2></div></div>
          {byCategory.length ? <div className="category-content"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={byCategory} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="92%" paddingAngle={3} stroke="none">{byCategory.map((entry,i)=><Cell key={entry.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={v=>money(v)}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{money(totals.spent)}</strong><span>Total spent</span></div></div><div className="category-list">{byCategory.slice(0,5).map((item,i)=><div className="category-line" key={item.name}><span className="category-name"><i style={{background:COLORS[i%COLORS.length]}}/>{item.name}</span><b>{Math.round(item.value/totals.spent*100)}%</b></div>)}</div></div>
          : <EmptyState text="Add an expense to see your spending breakdown."/>}
        </div>
        <div className="panel alerts-panel">
          <div className="panel-head"><div><p className="eyebrow">A LITTLE GUIDANCE</p><h2>Smart insights</h2></div><span className="sparkle"><Sparkles size={17}/></span></div>
          <div className="insight-card mint-insight"><span className="insight-icon"><PiggyBank size={18}/></span><div><b>{remaining === 0 ? "You're at your savings target!" : daysLeft > 0 ? `Save ${money(daily)} a day to reach your goal.` : "Your goal date is here."}</b><p>{remaining === 0 ? "Your current balance meets or exceeds the target. Nice work!" : daysLeft > 0 ? `${money(remaining)} left across ${daysLeft} day${daysLeft===1?"":"s"} until ${new Date(`${goal.date}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}.` : `You still need ${money(remaining)} to reach your goal.`}</p></div></div>
          <div className="insight-card peach-insight"><span className="insight-icon"><Filter size={18}/></span><div><b>{biggest ? `${biggest.name} is ${biggestShare}% of your spending.` : "Your spending patterns will show here."}</b><p>{biggest ? `${money(biggest.value)} spent in this category out of ${money(totals.spent)} total expenses.` : "Record a few expenses and MoneyWise will highlight your biggest category."}</p></div></div>
          <div className="insight-tip"><Sparkles size={15}/><span>Tip: Try setting aside a little money whenever you receive pocket money.</span></div>
        </div>
      </section>

      <section className="panel transactions-panel">
        <div className="transactions-heading"><div><p className="eyebrow">YOUR RECORDS</p><h2>Recent transactions</h2></div><span className="record-count">{transactions.length} records</span></div>
        <div className="filters"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions..."/></div><select value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select><select value={range} onChange={e=>setRange(e.target.value)}><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></div>
        <div className="transaction-list">
          {filtered.length ? filtered.map(item=><TransactionRow key={item.id} item={item} onEdit={()=>openEdit(item)} onDelete={()=>removeTransaction(item.id)}/>) : <EmptyState text="No transactions found. Try changing your filters or add a new entry."/>}
        </div>
      </section>
      <footer><span>moneywise<span className="brand-dot">.</span></span><span>Made for mindful money habits <span className="footer-heart">♥</span></span><span>Your data stays on this device</span></footer>
    </main>

    {modal && <TransactionModal item={editing} onClose={()=>{setModal(false);setEditing(null)}} onSave={saveTransaction}/>}
    {goalModal && <GoalModal goal={goal} onClose={()=>setGoalModal(false)} onSave={g=>{setGoal(g);setGoalModal(false);notify("Savings goal updated")}}/>}
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function StatCard({label,value,icon,tone,foot}) {
  return <div className={`stat-card glass ${tone}`}><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{foot}</small></div>;
}
function TransactionRow({item,onEdit,onDelete}) {
  const income = item.type === "in";
  return <div className="transaction-row"><div className={`transaction-symbol ${income?"symbol-in":"symbol-out"}`}>{income?<ArrowDownLeft size={18}/>:<ArrowUpRight size={18}/>}</div><div className="transaction-main"><b>{item.category}</b><span>{item.note || (income?"Money received":"Expense")} · {new Date(`${item.date}T00:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span></div><strong className={income?"amount-in":"amount-out"}>{income?"+":"−"}{money(item.amount)}</strong><div className="row-actions"><button onClick={onEdit} aria-label="Edit transaction"><Edit3 size={15}/></button><button onClick={onDelete} aria-label="Delete transaction"><Trash2 size={15}/></button></div></div>;
}
function EmptyState({text}) { return <div className="empty-state"><CircleHelp size={22}/><span>{text}</span></div>; }

function TransactionModal({item,onClose,onSave}) {
  const [form,setForm] = useState(item || {date:today(),type:"out",category:"Food & snacks",amount:"",note:""});
  const [error,setError] = useState("");
  const change = (key,value) => setForm(p=>({...p,[key]:value}));
  function submit(e) {
    e.preventDefault();
    if (!form.date || !form.type || !form.category || form.amount === "" || !Number.isFinite(Number(form.amount)) || Number(form.amount)<=0) return setError("Enter a valid date, category and amount greater than ₹0.");
    if (form.date > today()) return setError("Transaction date cannot be in the future.");
    onSave({...form,amount:Number(form.amount),note:form.note.trim()});
  }
  return <Modal title={item?"Edit transaction":"Add transaction"} onClose={onClose}><form onSubmit={submit} className="modal-form">
    <div className="segmented"><button type="button" className={form.type==="out"?"active":""} onClick={()=>change("type","out")}><ArrowUpRight size={16}/> Expense</button><button type="button" className={form.type==="in"?"active":""} onClick={()=>change("type","in")}><ArrowDownLeft size={16}/> Income</button></div>
    <label>Date<input type="date" max={today()} value={form.date} onChange={e=>change("date",e.target.value)} required/></label>
    <label>Category<select value={form.category} onChange={e=>change("category",e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Amount (₹)<input type="number" min="0.01" step="0.01" placeholder="e.g. 250" value={form.amount} onChange={e=>change("amount",e.target.value)} required/></label>
    <label>Note <span className="optional">Optional</span><input maxLength="90" placeholder="What was this for?" value={form.note} onChange={e=>change("note",e.target.value)}/></label>
    {error&&<p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button className="primary-btn" type="submit">{item?"Save changes":"Save transaction"}</button></div>
  </form></Modal>;
}
function GoalModal({goal,onClose,onSave}) {
  const [form,setForm]=useState(goal); const [error,setError]=useState("");
  function submit(e){e.preventDefault();if(!form.title.trim()||!Number.isFinite(Number(form.target))||Number(form.target)<=0||!form.date)return setError("Add a goal name, a target above ₹0 and a target date.");if(form.date<today())return setError("Choose today or a future date.");onSave({...form,title:form.title.trim(),target:Number(form.target)});}
  return <Modal title="Set your savings goal" onClose={onClose}><form className="modal-form" onSubmit={submit}><label>What are you saving for?<input maxLength="50" value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="e.g. New headphones" required/></label><label>Target amount (₹)<input type="number" min="1" step="1" value={form.target} onChange={e=>setForm(p=>({...p,target:e.target.value}))} required/></label><label>Target date<input type="date" min={today()} value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))} required/></label>{error&&<p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button className="primary-btn" type="submit">Save goal</button></div></form></Modal>;
}
function Modal({title,onClose,children}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal-card glass"><div className="modal-head"><h2>{title}</h2><button className="soft-icon" onClick={onClose} aria-label="Close"><X size={18}/></button></div>{children}</div></div>; }

export default App;