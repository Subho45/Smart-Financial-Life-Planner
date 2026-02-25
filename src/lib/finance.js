import { asNumber, clamp } from './format.js'

export const AGE_GROUPS = ['15–20', '20–30', '30–40', '40–50', '50–60', '60+']

export const JOB_CATEGORIES = [
  'Student',
  'Government employee',
  'Private employee',
  'Business owner',
  'Freelancer',
  'Lawyer/Doctor',
  'Teacher',
  'Influencer',
  'Celebrity',
]

export const GOAL_TYPES = ['Target savings amount', 'Marriage', 'Car', 'Phone', 'House', 'Travel', 'Custom goal']

export function getDefaultInput() {
  return {
    ageGroup: '20–30',
    family: { earners: 1, dependents: 0 },
    jobCategory: 'Private employee',
    monthlyIncome: 30000,
    monthlyNeedsExpense: 15000,
    hasEmergencyFund: false,
    currentEmergencyFund: 0,
    currentSavings: 0,
    monthlyEMI: 0,
    noGoals: false,
    goals: [],
    customAllocationEnabled: false,
    customAllocation: { needsPct: 0.5, wantsPct: 0.3, savingsPct: 0.2 },
  }
}

function isValidPct(p) {
  return Number.isFinite(p) && p >= 0 && p <= 1
}

function normalizeAllocation(allocation) {
  const needsPct = asNumber(allocation?.needsPct, NaN)
  const wantsPct = asNumber(allocation?.wantsPct, NaN)
  const savingsPct = asNumber(allocation?.savingsPct, NaN)
  if (![needsPct, wantsPct, savingsPct].every(isValidPct)) return null
  const sum = needsPct + wantsPct + savingsPct
  if (Math.abs(sum - 1) > 0.001) return null
  return { needsPct, wantsPct, savingsPct }
}

function baseAllocationByDependents(dependents) {
  const d = asNumber(dependents, 0)
  if (d <= 1) return { needsPct: 0.5, wantsPct: 0.3, savingsPct: 0.2 }
  if (d >= 3 && d <= 4) return { needsPct: 0.6, wantsPct: 0.2, savingsPct: 0.2 }
  if (d >= 5) return { needsPct: 0.7, wantsPct: 0.15, savingsPct: 0.15 }
  // 2 dependents (not explicitly specified): use balanced default
  return { needsPct: 0.5, wantsPct: 0.3, savingsPct: 0.2 }
}

function allocationForNoGoals(income) {
  const inc = asNumber(income, 0)
  if (inc >= 5000 && inc < 20000) return { needsPct: 0.7, wantsPct: 0.1, savingsPct: 0.2 }
  if (inc >= 20000 && inc < 100000) return { needsPct: 0.5, wantsPct: 0.3, savingsPct: 0.2 }
  if (inc >= 100000) return { needsPct: 0.4, wantsPct: 0.2, savingsPct: 0.4 }
  return { needsPct: 0.7, wantsPct: 0.1, savingsPct: 0.2 }
}

function yearNow(date = new Date()) {
  return date.getFullYear()
}

export function computeFinancialPlan(input, { now = new Date() } = {}) {
  const income = Math.max(0, asNumber(input?.monthlyIncome, 0))
  const emi = Math.max(0, asNumber(input?.monthlyEMI, 0))
  const netIncome = Math.max(0, income - emi)

  const monthlyNeedsExpense = Math.max(0, asNumber(input?.monthlyNeedsExpense, 0))
  const currentSavings = Math.max(0, asNumber(input?.currentSavings, 0))
  const dependents = Math.max(0, asNumber(input?.family?.dependents, 0))

  const emergencyRequired = 6 * monthlyNeedsExpense
  const emergencyCurrent = input?.hasEmergencyFund ? Math.max(0, asNumber(input?.currentEmergencyFund, 0)) : 0
  const emergencyGap = Math.max(0, emergencyRequired - emergencyCurrent)

  let allocation = null
  if (input?.customAllocationEnabled) allocation = normalizeAllocation(input?.customAllocation)
  if (!allocation) {
    allocation = input?.noGoals ? allocationForNoGoals(income) : baseAllocationByDependents(dependents)
  }

  const needsPlanned = netIncome * allocation.needsPct
  const wantsPlanned = netIncome * allocation.wantsPct
  const savingsPlannedTotal = netIncome * allocation.savingsPct

  const emergencyContributionRecommended = emergencyGap > 0 ? Math.min(savingsPlannedTotal, income * 0.1) : 0
  const otherSavingsPlanned = Math.max(0, savingsPlannedTotal - emergencyContributionRecommended)

  const safeEmiMax = income * 0.2
  const emiRisk = emi > safeEmiMax + 1e-6

  const goals = Array.isArray(input?.goals) ? input.goals : []
  const currentYear = yearNow(now)
  const goalResults = goals.map((g) => {
    const cost = Math.max(0, asNumber(g?.cost, 0))
    const targetYear = asNumber(g?.targetYear, currentYear)
    const monthsLeft = Math.max(0, Math.round((targetYear - currentYear) * 12))
    const leftAmount = cost - currentSavings

    const progress = cost > 0 ? clamp(currentSavings / cost, 0, 1) : 0

    if (leftAmount <= 0) {
      return {
        ...g,
        cost,
        targetYear,
        monthsLeft,
        leftAmount,
        progress,
        status: 'achievable_now',
        requiredMonthlySavings: 0,
        unrealistic: false,
      }
    }

    if (monthsLeft <= 0) {
      return {
        ...g,
        cost,
        targetYear,
        monthsLeft,
        leftAmount,
        progress,
        status: 'past_due',
        requiredMonthlySavings: Number.POSITIVE_INFINITY,
        unrealistic: true,
      }
    }

    const requiredMonthlySavings = leftAmount / monthsLeft
    const unrealistic = requiredMonthlySavings > income * 0.4
    return {
      ...g,
      cost,
      targetYear,
      monthsLeft,
      leftAmount,
      progress,
      status: unrealistic ? 'unrealistic' : 'on_track',
      requiredMonthlySavings,
      unrealistic,
    }
  })

  const realisticCount = goalResults.filter((g) => !g.unrealistic).length

  const savingsRate = income > 0 ? savingsPlannedTotal / income : 0
  const savingsPoints = clamp(savingsRate / 0.2, 0, 1) * 30

  const emergencyPoints = emergencyRequired > 0 ? clamp(emergencyCurrent / emergencyRequired, 0, 1) * 25 : 25

  const debtRatio = income > 0 ? emi / income : 0
  const debtPoints = debtRatio <= 0.2 ? 20 : clamp(1 - (debtRatio - 0.2) / 0.3, 0, 1) * 20

  const goalPoints = goalResults.length === 0 ? 25 : (realisticCount / goalResults.length) * 25

  const healthScore = Math.round(savingsPoints + emergencyPoints + debtPoints + goalPoints)
  const healthColor = healthScore >= 75 ? 'green' : healthScore >= 50 ? 'yellow' : 'red'

  const alerts = []
  if (emergencyGap > 0) alerts.push('Emergency fund is not ready (need 6× monthly needs expense).')
  if (emiRisk) alerts.push('EMI exceeds safe limit (20% of monthly income).')
  if (goalResults.some((g) => g.unrealistic)) alerts.push('One or more goals look unrealistic with current timeline/savings.')
  if (savingsRate < 0.1) alerts.push('Savings rate is low. Consider increasing savings by 5–10%.')

  const suggestions = []
  if (emergencyGap > 0) {
    suggestions.push('Build emergency fund first: allocate ~10% of income monthly until you reach 6× needs expense.')
  }
  if (goalResults.some((g) => g.unrealistic)) {
    suggestions.push('Reduce wants spending and increase savings by 5–10% to improve goal feasibility.')
    suggestions.push('If timelines are tight, consider delaying large goals or increasing income sources.')
  }
  if (emiRisk) {
    suggestions.push('EMI is risky. Consider a lower loan amount/tenure or reduce EMI below 20% of income.')
  }
  if (allocation.wantsPct > 0.25) {
    suggestions.push('Trim wants by a small amount and redirect it to savings for faster goal completion.')
  }

  // Affordable purchase suggestions
  const affordableCarPrice = 12 * safeEmiMax
  const phoneBudgetMin = income * 1.0
  const phoneBudgetMax = income * 1.5

  const salarySplit = {
    needs: needsPlanned,
    wants: wantsPlanned,
    savings: otherSavingsPlanned,
    emergencyFund: emergencyContributionRecommended,
    emi,
  }

  return {
    meta: {
      currentYear,
    },
    input: {
      income,
      emi,
      netIncome,
      allocation,
      dependents,
    },
    emergency: {
      required: emergencyRequired,
      current: emergencyCurrent,
      gap: emergencyGap,
      recommendedMonthlyContribution: emergencyContributionRecommended,
    },
    salarySplit,
    goals: goalResults,
    affordability: {
      safeEmiMax,
      affordableCarPrice,
      phoneBudgetMin,
      phoneBudgetMax,
    },
    health: {
      score: healthScore,
      color: healthColor,
      breakdown: {
        savingsPoints: Math.round(savingsPoints),
        emergencyPoints: Math.round(emergencyPoints),
        debtPoints: Math.round(debtPoints),
        goalPoints: Math.round(goalPoints),
      },
    },
    alerts,
    suggestions,
  }
}

export function computeOptimizedPlan(input, { now = new Date() } = {}) {
  const base = computeFinancialPlan(input, { now })
  const a = base.input.allocation

  // Reduce wants by 5 percentage points (min 10%), add to savings.
  const wantsPct2 = Math.max(0.1, a.wantsPct - 0.05)
  const savingsPct2 = a.savingsPct + (a.wantsPct - wantsPct2)
  const allocation2 = { needsPct: a.needsPct, wantsPct: wantsPct2, savingsPct: savingsPct2 }

  const optimizedInput = {
    ...input,
    customAllocationEnabled: true,
    customAllocation: allocation2,
  }

  const optimized = computeFinancialPlan(optimizedInput, { now })

  const goalSavingsBase = base.salarySplit.savings // savings excluding emergency contribution
  const goalSavingsOpt = optimized.salarySplit.savings

  const goalImprovements = optimized.goals.map((g) => {
    const left = Math.max(0, asNumber(g.leftAmount, 0))
    const baseMonths = goalSavingsBase > 0 ? Math.ceil(left / goalSavingsBase) : Number.POSITIVE_INFINITY
    const optMonths = goalSavingsOpt > 0 ? Math.ceil(left / goalSavingsOpt) : Number.POSITIVE_INFINITY
    const improvement = Number.isFinite(baseMonths) && Number.isFinite(optMonths) ? baseMonths - optMonths : 0
    return {
      id: g.id,
      name: g.name || g.type,
      baseMonths,
      optMonths,
      improvementMonths: improvement,
    }
  })

  return { base, optimized, goalImprovements }
}

