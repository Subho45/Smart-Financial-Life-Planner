import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AGE_GROUPS, GOAL_TYPES, JOB_CATEGORIES, getDefaultInput } from '../lib/finance.js'
import { clamp } from '../lib/format.js'
import { clearAll, loadInput, loadUser, saveInput } from '../lib/storage.js'

function uid() {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`
  }
}

function intOptions(min, max) {
  const arr = []
  for (let i = min; i <= max; i++) arr.push(i)
  return arr
}

export default function InputPage() {
  const nav = useNavigate()
  const user = useMemo(() => loadUser(), [])
  const existing = useMemo(() => loadInput(), [])

  const [data, setData] = useState(existing || getDefaultInput())
  const [error, setError] = useState('')

  function update(path, value) {
    setData((prev) => {
      const next = structuredClone(prev)
      let obj = next
      for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]]
      obj[path[path.length - 1]] = value
      return next
    })
  }

  function addGoal() {
    setData((prev) => ({
      ...prev,
      noGoals: false,
      goals: [
        ...prev.goals,
        { id: uid(), type: 'Target savings amount', name: '', cost: 0, targetYear: new Date().getFullYear() + 1 },
      ],
    }))
  }

  function removeGoal(id) {
    setData((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }))
  }

  function validateAndSave() {
    setError('')
    if (!user?.name || !user?.phone) {
      setError('Please login first.')
      nav('/login')
      return
    }

    const income = Number(data.monthlyIncome || 0)
    if (!Number.isFinite(income) || income <= 0) return setError('Monthly income must be a positive number.')

    const needs = Number(data.monthlyNeedsExpense || 0)
    if (!Number.isFinite(needs) || needs < 0) return setError('Monthly needs expense must be a valid number.')

    if (data.customAllocationEnabled) {
      const n = Math.round((Number(data.customAllocation.needsPct) || 0) * 100)
      const w = Math.round((Number(data.customAllocation.wantsPct) || 0) * 100)
      const s = Math.round((Number(data.customAllocation.savingsPct) || 0) * 100)
      if (n + w + s !== 100) return setError('Custom allocation must add up to 100%.')
    }

    if (!data.noGoals) {
      for (const g of data.goals) {
        if (!g.type) return setError('Each goal must have a type.')
        if (g.type === 'Custom goal' && !String(g.name || '').trim()) return setError('Custom goal needs a name.')
        const cost = Number(g.cost || 0)
        if (!Number.isFinite(cost) || cost < 0) return setError('Each goal cost must be a valid number.')
        const year = Number(g.targetYear || 0)
        if (!Number.isFinite(year) || year < 2000 || year > 2100) return setError('Target year must be a valid year.')
      }
    }

    const cleaned = {
      ...data,
      goals: data.noGoals ? [] : data.goals,
      currentEmergencyFund: data.hasEmergencyFund ? Number(data.currentEmergencyFund || 0) : 0,
      monthlyEMI: Number(data.monthlyEMI || 0),
    }
    saveInput(cleaned)
    nav('/dashboard')
  }

  return (
    <div className="fadeIn">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <div>
          <div className="sectionTitle">User input module</div>
          <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.02em', marginTop: 4 }}>
            Financial details
          </div>
          <div className="muted" style={{ marginTop: 6 }}>
            Fill the form and generate your personalized dashboard.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => nav('/login')}>
            Back to login
          </button>
          <button className="btn danger" onClick={() => { clearAll(); nav('/login'); }}>
            Reset all
          </button>
          <button className="btn primary" onClick={validateAndSave}>
            Save & Generate dashboard
          </button>
        </div>
      </div>

      {error ? (
        <>
          <div style={{ height: 12 }} />
          <div className="badge red">{error}</div>
        </>
      ) : null}

      <div style={{ height: 16 }} />

      <div className="grid two">
        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Basics</div>
          <div style={{ height: 12 }} />

          <div className="grid two">
            <div className="field">
              <div className="label">Age group</div>
              <select className="control" value={data.ageGroup} onChange={(e) => update(['ageGroup'], e.target.value)}>
                {AGE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <div className="label">Job category</div>
              <select className="control" value={data.jobCategory} onChange={(e) => update(['jobCategory'], e.target.value)}>
                {JOB_CATEGORIES.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <div className="label">Family responsibility (incoming people)</div>
              <select
                className="control"
                value={data.family.earners}
                onChange={(e) => update(['family', 'earners'], Number(e.target.value))}
              >
                {intOptions(1, 10).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <div className="label">Family responsibility (depending people)</div>
              <select
                className="control"
                value={data.family.dependents}
                onChange={(e) => update(['family', 'dependents'], Number(e.target.value))}
              >
                {intOptions(0, 12).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Income / Expense</div>
          <div style={{ height: 12 }} />

          <div className="grid two">
            <div className="field">
              <div className="label">Monthly income (₹)</div>
              <input
                className="control"
                type="number"
                min="0"
                value={data.monthlyIncome}
                onChange={(e) => update(['monthlyIncome'], Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="label">Monthly expense (needs only) (₹)</div>
              <input
                className="control"
                type="number"
                min="0"
                value={data.monthlyNeedsExpense}
                onChange={(e) => update(['monthlyNeedsExpense'], Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="label">Monthly EMI (optional) (₹)</div>
              <input
                className="control"
                type="number"
                min="0"
                value={data.monthlyEMI}
                onChange={(e) => update(['monthlyEMI'], Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="label">Current savings (₹)</div>
              <input
                className="control"
                type="number"
                min="0"
                value={data.currentSavings}
                onChange={(e) => update(['currentSavings'], Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ height: 16 }} />

      <div className="grid two">
        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Emergency fund</div>
          <div style={{ height: 12 }} />

          <div className="grid two">
            <div className="field">
              <div className="label">Emergency fund (at least 6× needs expense)</div>
              <select
                className="control"
                value={data.hasEmergencyFund ? 'have' : 'have_not'}
                onChange={(e) => update(['hasEmergencyFund'], e.target.value === 'have')}
              >
                <option value="have">Have</option>
                <option value="have_not">Have not</option>
              </select>
            </div>

            <div className="field">
              <div className="label">Current emergency fund (₹)</div>
              <input
                className="control"
                type="number"
                min="0"
                disabled={!data.hasEmergencyFund}
                value={data.hasEmergencyFund ? data.currentEmergencyFund : 0}
                onChange={(e) => update(['currentEmergencyFund'], Number(e.target.value))}
              />
            </div>
          </div>

          <div style={{ height: 12 }} />

          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={data.customAllocationEnabled}
              onChange={(e) => update(['customAllocationEnabled'], e.target.checked)}
            />
            <span className="muted">I want to set my own Needs/Wants/Savings percentages</span>
          </label>

          {data.customAllocationEnabled ? (
            <>
              <div style={{ height: 12 }} />
              <div className="grid three">
                <div className="field">
                  <div className="label">Needs %</div>
                  <input
                    className="control"
                    type="number"
                    min="0"
                    max="100"
                    value={Math.round(data.customAllocation.needsPct * 100)}
                    onChange={(e) => update(['customAllocation', 'needsPct'], clamp(Number(e.target.value) / 100, 0, 1))}
                  />
                </div>
                <div className="field">
                  <div className="label">Wants %</div>
                  <input
                    className="control"
                    type="number"
                    min="0"
                    max="100"
                    value={Math.round(data.customAllocation.wantsPct * 100)}
                    onChange={(e) => update(['customAllocation', 'wantsPct'], clamp(Number(e.target.value) / 100, 0, 1))}
                  />
                </div>
                <div className="field">
                  <div className="label">Savings %</div>
                  <input
                    className="control"
                    type="number"
                    min="0"
                    max="100"
                    value={Math.round(data.customAllocation.savingsPct * 100)}
                    onChange={(e) => update(['customAllocation', 'savingsPct'], clamp(Number(e.target.value) / 100, 0, 1))}
                  />
                </div>
              </div>
              <div className="muted2" style={{ fontSize: 12, marginTop: 8 }}>
                Note: percentages must add up to 100%.
              </div>
            </>
          ) : (
            <div className="muted2" style={{ fontSize: 12, marginTop: 8 }}>
              If you don’t set percentages, the system applies rule-based defaults (based on dependents / income tier).
            </div>
          )}
        </div>

        <div className="surface" style={{ padding: 16 }}>
          <div className="sectionTitle">Goals planner</div>
          <div style={{ height: 12 }} />

          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={data.noGoals}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  noGoals: e.target.checked,
                  goals: e.target.checked ? [] : prev.goals,
                }))
              }
            />
            <span className="muted">No goal (skip goals section)</span>
          </label>

          <div style={{ height: 10 }} />

          {!data.noGoals ? (
            <>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn" type="button" onClick={addGoal}>
                  + Add goal
                </button>
                <span className="badge">You can add multiple goals</span>
              </div>

              <div style={{ height: 12 }} />

              {data.goals.length === 0 ? (
                <div className="muted2" style={{ fontSize: 12 }}>
                  Add at least one goal to see feasibility and progress tracking on the dashboard.
                </div>
              ) : null}

              <div style={{ display: 'grid', gap: 12, marginTop: 10 }}>
                {data.goals.map((g) => (
                  <div key={g.id} className="surface" style={{ padding: 12, background: 'rgba(255,255,255,0.04)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                      <div style={{ fontWeight: 800 }}>Goal</div>
                      <button className="btn danger" type="button" onClick={() => removeGoal(g.id)}>
                        Remove
                      </button>
                    </div>

                    <div style={{ height: 10 }} />
                    <div className="grid two">
                      <div className="field">
                        <div className="label">Goal type</div>
                        <select
                          className="control"
                          value={g.type}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) => (x.id === g.id ? { ...x, type: e.target.value } : x)),
                            }))
                          }
                        >
                          {GOAL_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field">
                        <div className="label">Approx amount for goal (₹)</div>
                        <input
                          className="control"
                          type="number"
                          min="0"
                          value={g.cost}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) => (x.id === g.id ? { ...x, cost: Number(e.target.value) } : x)),
                            }))
                          }
                        />
                      </div>

                      <div className="field">
                        <div className="label">Target year</div>
                        <input
                          className="control"
                          type="number"
                          min="2020"
                          max="2100"
                          value={g.targetYear}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) => (x.id === g.id ? { ...x, targetYear: Number(e.target.value) } : x)),
                            }))
                          }
                        />
                      </div>

                      <div className="field">
                        <div className="label">Custom goal name (only if Custom)</div>
                        <input
                          className="control"
                          disabled={g.type !== 'Custom goal'}
                          value={g.type === 'Custom goal' ? g.name : ''}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              goals: prev.goals.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)),
                            }))
                          }
                          placeholder="e.g., Higher studies"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="muted2" style={{ fontSize: 12 }}>
              With no goals, the dashboard will use income-tier planning rules and focus on stability + savings.
            </div>
          )}
        </div>
      </div>

      <div style={{ height: 16 }} />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn primary" onClick={validateAndSave}>
          Save & Generate dashboard
        </button>
      </div>
    </div>
  )
}

