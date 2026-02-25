import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Bar, Line, Pie } from 'react-chartjs-2'
import { computeFinancialPlan, computeOptimizedPlan } from '../lib/finance.js'
import { formatINR } from '../lib/format.js'
import { clearAll, clearUser, loadInput, loadUser } from '../lib/storage.js'

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement
)

function HealthBadge({ color, score }) {
  return (
    <span className={`badge ${color}`}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: 'currentColor', opacity: 0.8 }} />
      Health score: <b>{score}/100</b>
    </span>
  )
}

function GoalBadge({ g }) {
  if (g.status === 'achievable_now') return <span className="badge green">You can achieve this goal now</span>
  if (g.status === 'past_due') return <span className="badge red">Target year passed</span>
  if (g.unrealistic) return <span className="badge red">Unrealistic</span>
  return <span className="badge green">Feasible</span>
}

export default function DashboardPage() {
  const nav = useNavigate()
  const user = useMemo(() => loadUser(), [])
  const input = useMemo(() => loadInput(), [])

  const [optOn, setOptOn] = useState(false)
  const [selectedGoalId, setSelectedGoalId] = useState('')

  const basePlan = useMemo(() => (input ? computeFinancialPlan(input) : null), [input])
  const optimizedBundle = useMemo(() => (input ? computeOptimizedPlan(input) : null), [input])

  const plan = optOn ? optimizedBundle?.optimized : basePlan
  const compare = optimizedBundle

  useEffect(() => {
    if (!user?.name || !user?.phone) nav('/login')
    else if (!input) nav('/input')
  }, [user, input, nav])

  const goals = plan?.goals || []
  const goalForChart =
    goals.find((g) => g.id === selectedGoalId) || goals[0] || null

  const pieData = useMemo(() => {
    if (!plan) return null
    const s = plan.salarySplit
    const labels = ['Needs', 'Wants', 'Savings', 'Emergency fund', 'EMI']
    const values = [s.needs, s.wants, s.savings, s.emergencyFund, s.emi].map((x) => Math.max(0, x))
    return {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: [
            'rgba(124, 92, 255, 0.55)',
            'rgba(59, 130, 246, 0.45)',
            'rgba(34, 197, 94, 0.45)',
            'rgba(251, 191, 36, 0.45)',
            'rgba(251, 113, 133, 0.45)',
          ],
          borderColor: 'rgba(255,255,255,0.14)',
          borderWidth: 1,
        },
      ],
    }
  }, [plan])

  const lineData = useMemo(() => {
    if (!plan || !goalForChart) return null
    const cost = Math.max(0, goalForChart.cost || 0)
    const currentSavings = Math.max(0, input?.currentSavings || 0)
    const months = Math.min(60, Math.max(1, goalForChart.monthsLeft || 12))
    const monthlyToGoal = plan.salarySplit.savings // savings after emergency contribution
    const labels = Array.from({ length: months + 1 }, (_, i) => `M${i}`)
    const values = labels.map((_, i) => {
      const saved = currentSavings + monthlyToGoal * i
      return cost > 0 ? Math.min(100, (saved / cost) * 100) : 0
    })
    return {
      labels,
      datasets: [
        {
          label: 'Progress to goal (%)',
          data: values,
          borderColor: 'rgba(124, 92, 255, 0.95)',
          backgroundColor: 'rgba(124, 92, 255, 0.18)',
          fill: true,
          tension: 0.35,
          pointRadius: 0,
        },
        {
          label: 'Target (100%)',
          data: labels.map(() => 100),
          borderColor: 'rgba(255,255,255,0.2)',
          borderDash: [6, 6],
          pointRadius: 0,
        },
      ],
    }
  }, [plan, goalForChart, input?.currentSavings])

  const comparisonBar = useMemo(() => {
    if (!compare) return null
    const a = compare.base.salarySplit
    const b = compare.optimized.salarySplit
    return {
      labels: ['Wants', 'Savings', 'Emergency contribution'],
      datasets: [
        {
          label: 'Current plan',
          data: [a.wants, a.savings, a.emergencyFund],
          backgroundColor: 'rgba(255,255,255,0.16)',
          borderColor: 'rgba(255,255,255,0.18)',
          borderWidth: 1,
        },
        {
          label: 'Optimized plan',
          data: [b.wants, b.savings, b.emergencyFund],
          backgroundColor: 'rgba(34, 197, 94, 0.35)',
          borderColor: 'rgba(34, 197, 94, 0.45)',
          borderWidth: 1,
        },
      ],
    }
  }, [compare])

  if (!plan) return null

  const a = plan.input.allocation
  const income = plan.input.income

  return (
    <div className="fadeIn">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <div className="sectionTitle">Output dashboard</div>
          <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.02em', marginTop: 4 }}>
            {user?.name ? `${user.name}’s Financial Dashboard` : 'Financial Dashboard'}
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            Your plan uses deterministic rules for income split, emergency fund, goal feasibility and EMI safety.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => nav('/input')}>
            Edit inputs
          </button>
          <button className={`btn ${optOn ? 'primary' : ''}`} onClick={() => setOptOn((v) => !v)}>
            {optOn ? 'Viewing Optimized Plan' : 'Optimize My Plan'}
          </button>
          <button className="btn danger" onClick={() => { clearUser(); nav('/login'); }}>
            Logout
          </button>
          <button className="btn" onClick={() => { clearAll(); nav('/login'); }}>
            Clear all data
          </button>
        </div>
      </div>

      <div style={{ height: 14 }} />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <HealthBadge color={plan.health.color} score={plan.health.score} />
        <span className="badge">
          Split rule: <b>{Math.round(a.needsPct * 100)}–{Math.round(a.wantsPct * 100)}–{Math.round(a.savingsPct * 100)}</b>
        </span>
        <span className="badge">Income: <b>{formatINR(income)}</b></span>
        {plan.emergency.gap > 0 ? (
          <span className="badge yellow">
            Emergency gap: <b>{formatINR(plan.emergency.gap)}</b>
          </span>
        ) : (
          <span className="badge green">Emergency fund ready</span>
        )}
      </div>

      <div style={{ height: 16 }} />

      <div className="grid three">
        <div className="surface" style={{ padding: 14 }}>
          <div className="kpi">
            <div className="title">Recommended emergency contribution / month</div>
            <div className="value">{formatINR(plan.emergency.recommendedMonthlyContribution)}</div>
            <div className="muted2" style={{ fontSize: 12 }}>
              Rule: 10% of income until 6× needs expense saved.
            </div>
          </div>
        </div>
        <div className="surface" style={{ padding: 14 }}>
          <div className="kpi">
            <div className="title">Maximum safe EMI</div>
            <div className="value">{formatINR(plan.affordability.safeEmiMax)}</div>
            <div className="muted2" style={{ fontSize: 12 }}>
              Rule: EMI ≤ 20% of monthly income.
            </div>
          </div>
        </div>
        <div className="surface" style={{ padding: 14 }}>
          <div className="kpi">
            <div className="title">Savings for goals / month (after emergency)</div>
            <div className="value">{formatINR(plan.salarySplit.savings)}</div>
            <div className="muted2" style={{ fontSize: 12 }}>
              Used in goal timeline projection.
            </div>
          </div>
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="grid two">
        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Charts</div>
          <div style={{ height: 10 }} />
          <div style={{ fontSize: 14, fontWeight: 800 }}>Salary split (full)</div>
          <div className="muted2" style={{ fontSize: 12, marginTop: 4 }}>
            Needs vs Wants vs Savings vs Emergency contribution vs EMI
          </div>
          <div style={{ height: 12 }} />
          {pieData ? <Pie data={pieData} /> : null}
        </div>

        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Goal line graph</div>
          <div style={{ height: 10 }} />

          {goals.length > 0 ? (
            <>
              <div className="field">
                <div className="label">Select goal</div>
                <select
                  className="control"
                  value={goalForChart?.id || ''}
                  onChange={(e) => setSelectedGoalId(e.target.value)}
                >
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {(g.name || g.type) + ` • ${g.targetYear}`}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ height: 12 }} />
              {lineData ? (
                <Line
                  data={lineData}
                  options={{
                    responsive: true,
                    plugins: { legend: { labels: { color: 'rgba(255,255,255,0.85)' } } },
                    scales: {
                      x: { ticks: { color: 'rgba(255,255,255,0.6)', maxTicksLimit: 8 } },
                      y: { ticks: { color: 'rgba(255,255,255,0.6)' }, min: 0, max: 100 },
                    },
                  }}
                />
              ) : null}
            </>
          ) : (
            <div className="muted2" style={{ fontSize: 12 }}>
              No goals added. Add goals in Inputs to see feasibility and progress tracking.
            </div>
          )}
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="grid two">
        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Alerts</div>
          <div style={{ height: 10 }} />
          {plan.alerts.length === 0 ? (
            <span className="badge green">No warnings detected</span>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {plan.alerts.map((a, idx) => (
                <div key={idx} className="badge yellow" style={{ justifyContent: 'flex-start' }}>
                  {a}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Smart suggestions</div>
          <div style={{ height: 10 }} />
          {plan.suggestions.length === 0 ? (
            <span className="badge green">You’re in a healthy zone. Keep tracking monthly.</span>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {plan.suggestions.map((s, idx) => (
                <div key={idx} className="badge" style={{ justifyContent: 'flex-start' }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="grid two">
        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Goals feasibility</div>
          <div style={{ height: 10 }} />
          {goals.length === 0 ? (
            <div className="muted2" style={{ fontSize: 12 }}>
              No goals. Your dashboard uses income-tier planning rules.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {goals.map((g) => (
                <div key={g.id} className="surface" style={{ padding: 12, background: 'rgba(255,255,255,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 10 }}>
                    <div style={{ display: 'grid', gap: 4 }}>
                      <div style={{ fontWeight: 900, letterSpacing: '-0.01em' }}>{g.name || g.type}</div>
                      <div className="muted2" style={{ fontSize: 12 }}>
                        Cost: <b>{formatINR(g.cost)}</b> • Target: <b>{g.targetYear}</b>
                      </div>
                      {Number.isFinite(g.requiredMonthlySavings) ? (
                        <div className="muted2" style={{ fontSize: 12 }}>
                          Required monthly savings: <b>{formatINR(g.requiredMonthlySavings)}</b>
                        </div>
                      ) : (
                        <div className="muted2" style={{ fontSize: 12 }}>
                          Required monthly savings: <b>—</b>
                        </div>
                      )}
                    </div>
                    <GoalBadge g={g} />
                  </div>

                  <div style={{ height: 10 }} />
                  <div style={{ height: 10, borderRadius: 999, border: '1px solid rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.round((g.progress || 0) * 100)}%`,
                        background: 'linear-gradient(90deg, rgba(124,92,255,0.9), rgba(34,197,94,0.8))',
                      }}
                    />
                  </div>
                  <div className="muted2" style={{ fontSize: 12, marginTop: 6 }}>
                    Current progress: <b>{Math.round((g.progress || 0) * 100)}%</b>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Affordable purchase suggestions</div>
          <div style={{ height: 10 }} />

          <div className="grid two">
            <div className="surface" style={{ padding: 12, background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ fontWeight: 900 }}>Car affordability</div>
              <div className="muted2" style={{ fontSize: 12, marginTop: 4 }}>
                Rule: Affordable car price = 12 × maximum safe EMI
              </div>
              <div style={{ height: 8 }} />
              <div style={{ fontSize: 20, fontWeight: 900 }}>{formatINR(plan.affordability.affordableCarPrice)}</div>
            </div>

            <div className="surface" style={{ padding: 12, background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ fontWeight: 900 }}>Phone affordability</div>
              <div className="muted2" style={{ fontSize: 12, marginTop: 4 }}>
                Rule: Phone budget = 1× to 1.5× monthly income
              </div>
              <div style={{ height: 8 }} />
              <div style={{ fontSize: 16, fontWeight: 900 }}>
                {formatINR(plan.affordability.phoneBudgetMin)} – {formatINR(plan.affordability.phoneBudgetMax)}
              </div>
            </div>
          </div>

          {plan.input.emi > plan.affordability.safeEmiMax ? (
            <>
              <div style={{ height: 12 }} />
              <div className="badge red">
                Financial risk: EMI is above safe limit. Consider lower price range / down payment / longer tenure.
              </div>
            </>
          ) : null}
        </div>
      </div>

      {compare ? (
        <>
          <div style={{ height: 16 }} />
          <div className="surface" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <div className="sectionTitle">Optimized plan feature</div>
                <div style={{ fontSize: 14, fontWeight: 900, marginTop: 6 }}>Current vs Optimized comparison</div>
                <div className="muted2" style={{ fontSize: 12, marginTop: 4 }}>
                  Optimization rule: reduce Wants by 5% and redirect to Savings.
                </div>
              </div>
              <span className="badge">
                Improvement focus: <b>higher savings</b> & faster goal timelines
              </span>
            </div>

            <div style={{ height: 12 }} />
            {comparisonBar ? (
              <Bar
                data={comparisonBar}
                options={{
                  responsive: true,
                  plugins: { legend: { labels: { color: 'rgba(255,255,255,0.85)' } } },
                  scales: {
                    x: { ticks: { color: 'rgba(255,255,255,0.6)' } },
                    y: { ticks: { color: 'rgba(255,255,255,0.6)' } },
                  },
                }}
              />
            ) : null}

            {compare.goalImprovements?.length ? (
              <>
                <div style={{ height: 12 }} />
                <div className="grid two">
                  {compare.goalImprovements.slice(0, 4).map((gi) => (
                    <div key={gi.id} className="surface" style={{ padding: 12, background: 'rgba(255,255,255,0.04)' }}>
                      <div style={{ fontWeight: 900 }}>{gi.name}</div>
                      <div className="muted2" style={{ fontSize: 12, marginTop: 4 }}>
                        Time to save remaining amount (est.)
                      </div>
                      <div style={{ height: 8 }} />
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span className="badge">
                          Current: <b>{Number.isFinite(gi.baseMonths) ? `${gi.baseMonths} months` : '—'}</b>
                        </span>
                        <span className="badge green">
                          Optimized: <b>{Number.isFinite(gi.optMonths) ? `${gi.optMonths} months` : '—'}</b>
                        </span>
                        {gi.improvementMonths > 0 ? (
                          <span className="badge green">
                            Faster by <b>{gi.improvementMonths} months</b>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}

