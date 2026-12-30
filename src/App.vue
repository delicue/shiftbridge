<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatDayName, weekDates } from './engine'
import { formatLocalDateTime } from './format'
import { useShiftBridge } from './composables/useShiftBridge'
import { ApiError, api } from './api'
import LegalView from './views/LegalView.vue'

type ViewId = 'schedule' | 'callout' | 'swaps' | 'fairness' | 'data' | 'account'

const path = ref(window.location.pathname)
const views = computed(() => {
  const items: { id: ViewId; label: string }[] = [
    { id: 'schedule', label: 'Schedule' },
    { id: 'callout', label: 'Call-out' },
    { id: 'swaps', label: 'Swaps' },
  ]
  if (membership.isManager) {
    items.push({ id: 'fairness', label: 'Fairness' }, { id: 'data', label: 'Data' })
  }
  items.push({ id: 'account', label: 'Account' })
  return items
})

const view = ref<ViewId>('schedule')
const message = ref("Maria can't make Tuesday 7-3")
const selectedShiftId = ref('')
const selectedAbsentId = ref('')
const analysis = ref<ReturnType<ReturnType<typeof useShiftBridge>['analyzeCallOut']> | null>(null)
const parseErrors = ref<string[]>([])
const status = ref('')
const csvText = ref('')
const csvErrors = ref<string[]>([])
const authMode = ref<'login' | 'register' | 'forgot' | 'reset'>('login')
const authError = ref('')
const loginForm = ref({ email: '', password: '' })
const registerForm = ref({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  organization_name: '',
  industry: 'clinic',
})
const resetForm = ref({ email: '', token: '', password: '', password_confirmation: '' })
const deletePassword = ref('')
const swapForm = ref({
  fromStaffId: '',
  fromShiftId: '',
  toStaffId: '',
  toShiftId: '',
  note: '',
})

const {
  user,
  loading,
  error,
  state,
  membership,
  orgName,
  pendingImport,
  callOuts,
  coverOffers,
  teamStaff,
  teamShifts,
  visibleShifts,
  teamSwaps,
  teamAudit,
  fairness,
  staffName,
  refreshUser,
  loadOrganization,
  login,
  register,
  logout,
  importCsv,
  analyzeCallOut,
  parseMessage,
  assignCoverage,
  applyChain,
  reportCallOut,
  offerCover,
  decideCover,
  offerSwap,
  decideSwap,
  importLocalState,
} = useShiftBridge()

const days = computed(() => weekDates(state.weekStart))
const legalKind = computed(() => {
  if (path.value === '/privacy') return 'privacy'
  if (path.value === '/terms') return 'terms'
  if (path.value === '/cookies') return 'cookies'
  return null
})

onMounted(async () => {
  const params = new URLSearchParams(window.location.search)
  if (path.value === '/reset-password') {
    authMode.value = 'reset'
    resetForm.value.email = params.get('email') ?? ''
    resetForm.value.token = params.get('token') ?? ''
  }
  try {
    const session = await refreshUser()
    if (session) await loadOrganization()
  } catch {
    authError.value = 'Could not reach the ShiftBridge API.'
  }
})

function shiftsOn(date: string) {
  return visibleShifts.value.filter((shift) => shift.date === date)
}

function runAnalysis(shiftId: string, absentId: string | null) {
  selectedShiftId.value = shiftId
  selectedAbsentId.value = absentId ?? ''
  analysis.value = analyzeCallOut(shiftId, absentId)
  view.value = 'callout'
  status.value = ''
}

function parseAndAnalyze() {
  parseErrors.value = []
  const parsed = parseMessage(message.value)
  if (!parsed.ok || !parsed.shiftId) {
    parseErrors.value = parsed.errors
    analysis.value = null
    return
  }
  runAnalysis(parsed.shiftId, parsed.staffId)
}

async function coverWith(staffId: string) {
  if (!selectedShiftId.value) return
  try {
    await assignCoverage(selectedShiftId.value, staffId, selectedAbsentId.value || null)
    status.value = `${staffName(staffId)} is now covering the open shift.`
    analysis.value = analyzeCallOut(selectedShiftId.value, selectedAbsentId.value || null)
  } catch (err) {
    status.value = err instanceof ApiError ? err.errors.join(' ') || err.message : 'Could not assign coverage.'
  }
}

async function applySelectedChain(index: number) {
  const chain = analysis.value?.chains[index]
  if (!chain) return
  await applyChain(chain)
  status.value = chain.summary
  analysis.value = analyzeCallOut(selectedShiftId.value, selectedAbsentId.value || null)
}

async function onCsvFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (file.size > 200_000) {
    csvErrors.value = ['CSV is too large. Use a file under 200 KB.']
    csvText.value = ''
    return
  }
  csvText.value = await file.text()
}

async function submitCsv() {
  const result = await importCsv(csvText.value)
  csvErrors.value = result.errors
  status.value = result.ok ? 'Schedule imported.' : ''
}

async function submitSwap() {
  const fromStaffId = membership.isManager ? swapForm.value.fromStaffId : membership.staffMemberId
  if (!fromStaffId || !swapForm.value.fromShiftId || !swapForm.value.toStaffId) return
  await offerSwap({
    fromStaffId,
    fromShiftId: swapForm.value.fromShiftId,
    toStaffId: swapForm.value.toStaffId,
    toShiftId: swapForm.value.toShiftId || null,
    note: swapForm.value.note,
  })
  status.value = 'Swap offer sent.'
}

function hoursWidth(hours: number, max: number) {
  return `${Math.min(100, (hours / Math.max(max, 1)) * 100)}%`
}

async function submitLogin() {
  authError.value = ''
  try {
    await login(loginForm.value.email, loginForm.value.password)
  } catch (err) {
    authError.value = err instanceof ApiError ? err.errors.join(' ') || err.message : 'Could not sign in.'
  }
}

async function submitRegister() {
  authError.value = ''
  try {
    await register(registerForm.value)
  } catch (err) {
    authError.value = err instanceof ApiError ? err.errors.join(' ') || err.message : 'Could not create the account.'
  }
}

async function submitForgot() {
  authError.value = ''
  try {
    await api('/api/forgot-password', { method: 'POST', body: JSON.stringify({ email: loginForm.value.email }) })
    status.value = 'If that email is registered, a reset link is on its way.'
  } catch (err) {
    authError.value = err instanceof ApiError ? err.message : 'Could not send a reset email.'
  }
}

async function submitReset() {
  authError.value = ''
  try {
    await api('/api/reset-password', { method: 'POST', body: JSON.stringify(resetForm.value) })
    authMode.value = 'login'
    status.value = 'Password updated. You can sign in now.'
  } catch (err) {
    authError.value = err instanceof ApiError ? err.errors.join(' ') || err.message : 'Could not reset the password.'
  }
}

async function exportAccount() {
  const data = await api<Record<string, unknown>>('/api/account/export')
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'shiftbridge-account.json'
  link.click()
  URL.revokeObjectURL(url)
}

async function deleteAccount() {
  await api('/api/account', { method: 'DELETE', body: JSON.stringify({ password: deletePassword.value }) })
  window.location.href = '/'
}

async function sendCover(callOutId: string, staffId: string) {
  await offerCover(callOutId, staffId)
  status.value = 'Cover offer sent.'
}
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="topbar">
      <div>
        <div class="brand">Shift<span>Bridge</span></div>
        <p class="tagline">Fair, explainable coverage when someone calls out.</p>
      </div>
      <div class="topbar-controls">
        <label v-if="user && user.organizations.length > 1">
          Organization
          <select :value="state.activeTeamId" @change="loadOrganization(($event.target as HTMLSelectElement).value)">
            <option v-for="org in user.organizations" :key="org.slug" :value="org.slug">{{ org.name }}</option>
          </select>
        </label>
        <button v-if="user" class="btn-secondary" type="button" @click="logout">Sign out</button>
      </div>
    </header>

    <nav class="nav" aria-label="Primary">
      <template v-if="user && !legalKind">
        <button
          v-for="item in views"
          :key="item.id"
          type="button"
          :aria-current="view === item.id ? 'page' : undefined"
          @click="view = item.id; status = ''"
        >
          {{ item.label }}
        </button>
      </template>
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
      <a href="/cookies">Cookies</a>
    </nav>

    <main id="main">
      <p v-if="status" class="banner success" role="status">{{ status }}</p>
      <p v-if="error" class="banner error" role="alert">{{ error }}</p>
      <LegalView v-if="legalKind" :kind="legalKind" />

      <section v-else-if="!user" class="stack">
        <div class="panel">
          <p class="kicker">Shared team schedule</p>
          <h1>Sign in to ShiftBridge</h1>
          <p class="muted">Managers and staff see the same roster. Demo accounts are listed in the README.</p>
        </div>
        <form v-if="authMode === 'login'" class="panel form-grid" @submit.prevent="submitLogin">
          <h2>Email and password</h2>
          <label class="field">Email <input v-model="loginForm.email" type="email" autocomplete="username" required /></label>
          <label class="field">Password <input v-model="loginForm.password" type="password" autocomplete="current-password" required /></label>
          <button class="btn" type="submit">Sign in</button>
          <button class="btn-secondary" type="button" @click="authMode = 'register'">Create an organization</button>
          <button class="btn-secondary" type="button" @click="authMode = 'forgot'">Forgot password</button>
          <p v-if="authError" class="banner error" role="alert">{{ authError }}</p>
        </form>
        <form v-else-if="authMode === 'register'" class="panel form-grid" @submit.prevent="submitRegister">
          <h2>Create an organization</h2>
          <label class="field">Your name <input v-model="registerForm.name" required maxlength="80" /></label>
          <label class="field">Email <input v-model="registerForm.email" type="email" required /></label>
          <label class="field">Password <input v-model="registerForm.password" type="password" required minlength="10" /></label>
          <label class="field">Confirm password <input v-model="registerForm.password_confirmation" type="password" required /></label>
          <label class="field">Organization <input v-model="registerForm.organization_name" required maxlength="80" /></label>
          <button class="btn" type="submit">Create account</button>
          <button class="btn-secondary" type="button" @click="authMode = 'login'">Back to sign in</button>
          <p v-if="authError" class="banner error" role="alert">{{ authError }}</p>
        </form>
        <form v-else-if="authMode === 'forgot'" class="panel form-grid" @submit.prevent="submitForgot">
          <h2>Reset password</h2>
          <label class="field">Email <input v-model="loginForm.email" type="email" required /></label>
          <button class="btn" type="submit">Send reset link</button>
          <button class="btn-secondary" type="button" @click="authMode = 'login'">Back to sign in</button>
        </form>
        <form v-else class="panel form-grid" @submit.prevent="submitReset">
          <h2>Choose a new password</h2>
          <label class="field">Email <input v-model="resetForm.email" type="email" required /></label>
          <label class="field">New password <input v-model="resetForm.password" type="password" required minlength="10" /></label>
          <label class="field">Confirm password <input v-model="resetForm.password_confirmation" type="password" required /></label>
          <button class="btn" type="submit">Update password</button>
        </form>
      </section>

      <p v-else-if="loading" class="panel">Loading the shared schedule…</p>

      <section v-else-if="view === 'schedule'" class="stack" aria-labelledby="schedule-heading">
        <div v-if="pendingImport" class="panel">
          <h2>Import browser demo data</h2>
          <p>This browser still has a ShiftBridge local snapshot. Import it once into {{ orgName }}.</p>
          <button class="btn" type="button" @click="importLocalState(); status = 'Local data imported.'">Import local data</button>
        </div>
        <div class="panel">
          <p class="kicker">{{ orgName }} · {{ membership.role }}</p>
          <h1 id="schedule-heading">Week of {{ state.weekStart }}</h1>
          <p class="muted">
            {{ teamStaff.length }} staff · availability, max hours, and rest rules are enforced when coverage is planned.
          </p>
        </div>
        <div class="week-grid" role="list">
          <article v-for="date in days" :key="date" class="day-col" role="listitem">
            <h3>{{ formatDayName(date) }}<br /><span class="muted">{{ date }}</span></h3>
            <button
              v-for="shift in shiftsOn(date)"
              :key="shift.id"
              class="shift-card"
              :class="{ open: !shift.assignedStaffId }"
              type="button"
              @click="membership.isManager ? runAnalysis(shift.id, shift.assignedStaffId) : reportCallOut(shift.id, membership.staffMemberId, 'Staff reported a call-out').then(() => status = 'Call-out reported.')"
            >
              <span class="role-pill">{{ shift.role }}</span>
              <strong>{{ shift.start }}–{{ shift.end }}</strong>
              <span>{{ staffName(shift.assignedStaffId) }}</span>
            </button>
          </article>
        </div>
        <div v-if="membership.isManager" class="panel">
          <h2>Staff rules</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Role</th><th>Max hours</th><th>Min rest</th><th>Recent extras</th></tr>
              </thead>
              <tbody>
                <tr v-for="person in teamStaff" :key="person.id">
                  <td>{{ person.name }}</td>
                  <td>{{ person.role }}</td>
                  <td>{{ person.maxHours }}h</td>
                  <td>{{ person.minRestHours }}h</td>
                  <td>{{ person.recentExtraShifts }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section v-else-if="view === 'callout'" class="stack" aria-labelledby="callout-heading">
        <div class="panel">
          <p class="kicker">Coverage engine</p>
          <h1 id="callout-heading">Find a fair replacement</h1>
        </div>
        <div v-if="membership.isManager" class="grid-2">
          <form class="panel form-grid" @submit.prevent="parseAndAnalyze">
            <h2>Plain-language call-out</h2>
            <label class="field">Message <textarea v-model="message" rows="3" maxlength="280" /></label>
            <button class="btn btn-gold" type="submit">Parse message</button>
            <p v-if="parseErrors.length" class="banner error" role="alert">{{ parseErrors.join(' ') }}</p>
          </form>
          <form class="panel form-grid" @submit.prevent="selectedShiftId && runAnalysis(selectedShiftId, selectedAbsentId || null)">
            <h2>Pick shift and absent person</h2>
            <label class="field">
              Shift
              <select v-model="selectedShiftId">
                <option value="">Select a shift</option>
                <option v-for="shift in teamShifts" :key="shift.id" :value="shift.id">
                  {{ shift.date }} {{ shift.start }}–{{ shift.end }} · {{ shift.role }} · {{ staffName(shift.assignedStaffId) }}
                </option>
              </select>
            </label>
            <label class="field">
              Absent person
              <select v-model="selectedAbsentId">
                <option value="">Unassigned / open</option>
                <option v-for="person in teamStaff" :key="person.id" :value="person.id">{{ person.name }}</option>
              </select>
            </label>
            <button class="btn" type="submit">Rank replacements</button>
          </form>
        </div>
        <div v-else class="panel">
          <p>Open one of your shifts on the Schedule page to report a call-out. A manager will rank replacements.</p>
        </div>

        <article v-for="callOut in callOuts" :key="callOut.id" class="swap">
          <strong>Call-out · {{ callOut.status }}</strong>
          <p class="muted">{{ callOut.message || 'No message' }}</p>
          <button v-if="membership.isManager" class="btn" type="button" @click="runAnalysis(callOut.shiftId, callOut.staffMemberId)">Rank replacements</button>
        </article>

        <article v-for="offer in coverOffers.filter((item) => item.status === 'pending')" :key="offer.id" class="swap">
          <strong>Cover request for {{ staffName(offer.staffMemberId) }}</strong>
          <div v-if="membership.staffMemberId === offer.staffMemberId || membership.isManager" class="topbar-controls">
            <button class="btn btn-ok" type="button" @click="decideCover(offer.id, 'accept')">Accept cover</button>
            <button class="btn btn-danger" type="button" @click="decideCover(offer.id, 'decline')">Decline</button>
          </div>
        </article>

        <div v-if="analysis && membership.isManager" class="stack">
          <div class="panel">
            <h2>
              {{ analysis.ranking.shift.date }} {{ analysis.ranking.shift.start }}–{{ analysis.ranking.shift.end }}
              · {{ analysis.ranking.shift.role }}
            </h2>
            <p v-if="analysis.ranking.eligible.length" class="banner success">
              {{ analysis.ranking.eligible.length }} eligible replacement{{ analysis.ranking.eligible.length === 1 ? '' : 's' }}, ranked by role, rest, hours, overtime risk, and fairness.
            </p>
            <p v-else class="banner">No single person can take this shift. ShiftBridge searched 2- and 3-person swap chains.</p>
          </div>
          <div class="grid-2">
            <div class="stack">
              <h2>Eligible replacements</h2>
              <article v-for="candidate in analysis.ranking.eligible" :key="candidate.staff.id" class="candidate eligible">
                <strong>{{ candidate.staff.name }}</strong>
                <div class="score">Score {{ candidate.score }}</div>
                <ul class="why">
                  <li v-for="reason in candidate.reasons" :key="reason">{{ reason }}</li>
                </ul>
                <button class="btn btn-ok" type="button" @click="coverWith(candidate.staff.id)">Assign coverage</button>
                <button
                  v-if="callOuts[0]"
                  class="btn"
                  type="button"
                  @click="sendCover(callOuts[0].id, candidate.staff.id)"
                >
                  Send cover offer
                </button>
              </article>
            </div>
            <div class="stack">
              <h2>Disqualified</h2>
              <article v-for="candidate in analysis.ranking.disqualified" :key="candidate.staff.id" class="candidate blocked">
                <strong>{{ candidate.staff.name }} · {{ candidate.staff.role }}</strong>
                <ul class="why">
                  <li v-for="reason in candidate.disqualifyReasons" :key="reason">{{ reason }}</li>
                </ul>
              </article>
            </div>
          </div>
          <div v-if="analysis.chains.length" class="stack">
            <h2>Swap chains</h2>
            <article v-for="(chain, index) in analysis.chains" :key="chain.id" class="chain">
              <p class="kicker">{{ chain.length }}-person chain</p>
              <h3>{{ chain.summary }}</h3>
              <ol class="why">
                <li v-for="step in chain.steps" :key="step.staffId + step.toShiftId">{{ step.explanation }}</li>
              </ol>
              <button class="btn btn-gold" type="button" @click="applySelectedChain(index)">Apply this chain</button>
            </article>
          </div>
        </div>
      </section>

      <section v-else-if="view === 'swaps'" class="stack" aria-labelledby="swaps-heading">
        <div class="panel">
          <p class="kicker">Staff offers, manager decision</p>
          <h1 id="swaps-heading">Swap desk</h1>
        </div>
        <form class="panel form-grid" @submit.prevent="submitSwap">
          <h2>Offer a swap</h2>
          <label v-if="membership.isManager" class="field">
            From staff
            <select v-model="swapForm.fromStaffId">
              <option value="">Select</option>
              <option v-for="person in teamStaff" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <label class="field">
            Their shift
            <select v-model="swapForm.fromShiftId">
              <option value="">Select</option>
              <option
                v-for="shift in teamShifts.filter((item) => item.assignedStaffId === (membership.isManager ? swapForm.fromStaffId : membership.staffMemberId))"
                :key="shift.id"
                :value="shift.id"
              >
                {{ shift.date }} {{ shift.start }}–{{ shift.end }}
              </option>
            </select>
          </label>
          <label class="field">
            Offered to
            <select v-model="swapForm.toStaffId">
              <option value="">Select</option>
              <option v-for="person in teamStaff" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <label class="field">
            Shift in return (optional)
            <select v-model="swapForm.toShiftId">
              <option value="">Cover only, no return shift</option>
              <option
                v-for="shift in teamShifts.filter((item) => item.assignedStaffId === swapForm.toStaffId)"
                :key="shift.id"
                :value="shift.id"
              >
                {{ shift.date }} {{ shift.start }}–{{ shift.end }}
              </option>
            </select>
          </label>
          <label class="field">Note <input v-model="swapForm.note" maxlength="280" /></label>
          <button class="btn" type="submit">Send offer</button>
        </form>
        <article v-for="swap in teamSwaps" :key="swap.id" class="swap">
          <strong>{{ staffName(swap.fromStaffId) }} → {{ staffName(swap.toStaffId) }}</strong>
          <p class="muted">{{ swap.note || 'No note' }} · {{ swap.status }}</p>
          <div v-if="swap.status === 'pending' && (membership.staffMemberId === swap.toStaffId || membership.isManager)" class="topbar-controls">
            <button class="btn btn-ok" type="button" @click="decideSwap(swap.id, 'accept')">Accept</button>
            <button class="btn btn-danger" type="button" @click="decideSwap(swap.id, 'decline')">Decline</button>
          </div>
          <div v-if="membership.isManager && (swap.status === 'pending' || swap.status === 'accepted')" class="topbar-controls">
            <button class="btn btn-ok" type="button" @click="decideSwap(swap.id, 'approve')">Approve</button>
            <button class="btn btn-danger" type="button" @click="decideSwap(swap.id, 'reject')">Reject</button>
          </div>
        </article>
        <div class="panel">
          <h2>Audit log</h2>
          <article v-for="entry in teamAudit" :key="entry.id" class="audit-item">
            <strong>{{ entry.action }}</strong>
            <p class="muted">{{ formatLocalDateTime(entry.timestamp) }} · {{ entry.actor }}</p>
            <p>{{ entry.details }}</p>
          </article>
        </div>
      </section>

      <section v-else-if="view === 'fairness' && membership.isManager" class="stack" aria-labelledby="fairness-heading">
        <div class="panel">
          <p class="kicker">Who is carrying the extra load</p>
          <h1 id="fairness-heading">Fairness dashboard</h1>
        </div>
        <div class="stats">
          <div class="stat"><span class="muted">Team hours</span><strong>{{ fairness.totalHours.toFixed(0) }}</strong></div>
          <div class="stat"><span class="muted">Hours spread</span><strong>{{ fairness.hoursSpread.toFixed(0) }}h</strong></div>
          <div class="stat"><span class="muted">Overtime risk</span><strong>{{ fairness.overtimeCount }}</strong></div>
          <div class="stat"><span class="muted">Extra shifts</span><strong>{{ fairness.extraShiftTotal }}</strong></div>
        </div>
        <div class="panel">
          <h2>Hours this week</h2>
          <div class="bars">
            <div v-for="row in fairness.rows" :key="row.staff.id" class="bar-row">
              <span>{{ row.staff.name }}</span>
              <div class="bar-track" :aria-label="`${row.staff.name} ${row.hours} hours`">
                <div class="bar-fill" :class="{ risk: row.overtimeRisk }" :style="{ width: hoursWidth(row.hours, row.maxHours) }" />
              </div>
              <span>{{ row.hours }}h</span>
            </div>
          </div>
        </div>
      </section>

      <section v-else-if="view === 'data' && membership.isManager" class="stack" aria-labelledby="data-heading">
        <div class="panel">
          <p class="kicker">Bring last week's spreadsheet</p>
          <h1 id="data-heading">Import a weekly schedule</h1>
          <p>
            CSV columns: <code>date,start,end,role,staff_name</code>.
            <a href="/sample-schedule.csv" download>Download sample CSV</a>
          </p>
        </div>
        <form class="panel form-grid" @submit.prevent="submitCsv">
          <label class="field">Upload CSV <input type="file" accept=".csv,text/csv" @change="onCsvFile" /></label>
          <label class="field">Or paste CSV <textarea v-model="csvText" rows="8" /></label>
          <button class="btn" type="submit">Import schedule</button>
          <p v-if="csvErrors.length" class="banner error" role="alert">{{ csvErrors.join(' ') }}</p>
        </form>
      </section>

      <section v-else-if="view === 'account'" class="stack">
        <div class="panel">
          <h1>Account</h1>
          <p>{{ user?.name }} · {{ user?.email }}</p>
          <p class="muted">Role: {{ membership.role }}</p>
        </div>
        <div class="panel form-grid">
          <h2>Export your data</h2>
          <button class="btn" type="button" @click="exportAccount">Download export</button>
        </div>
        <form class="panel form-grid" @submit.prevent="deleteAccount">
          <h2>Delete account</h2>
          <label class="field">Confirm password <input v-model="deletePassword" type="password" required /></label>
          <button class="btn btn-danger" type="submit">Delete my account</button>
        </form>
      </section>
    </main>
  </div>
</template>
