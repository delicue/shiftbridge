<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatDayName, weekDates } from './engine'
import { formatLocalDateTime } from './format'
import { useShiftBridge } from './composables/useShiftBridge'

type ViewId = 'schedule' | 'callout' | 'swaps' | 'fairness' | 'data'

const views: { id: ViewId; label: string }[] = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'callout', label: 'Call-out' },
  { id: 'swaps', label: 'Swaps' },
  { id: 'fairness', label: 'Fairness' },
  { id: 'data', label: 'Data' },
]

const view = ref<ViewId>('schedule')
const message = ref("Maria can't make Tuesday 7-3")
const selectedShiftId = ref('')
const selectedAbsentId = ref('')
const analysis = ref<ReturnType<ReturnType<typeof useShiftBridge>['analyzeCallOut']> | null>(null)
const parseErrors = ref<string[]>([])
const status = ref('')
const csvText = ref('')
const csvErrors = ref<string[]>([])
const swapForm = ref({
  fromStaffId: '',
  fromShiftId: '',
  toStaffId: '',
  toShiftId: '',
  note: '',
})

const {
  state,
  teamStaff,
  teamShifts,
  teamSwaps,
  teamAudit,
  fairness,
  staffName,
  setTeam,
  resetDemo,
  importCsv,
  analyzeCallOut,
  parseMessage,
  assignCoverage,
  applyChain,
  offerSwap,
  decideSwap,
} = useShiftBridge()

const days = computed(() => weekDates(state.weekStart))
const teamLabel = computed(() =>
  state.activeTeamId === 'clinic' ? 'Harbor Street Clinic' : 'Nightjar Kitchen',
)

function shiftsOn(date: string) {
  return teamShifts.value.filter((shift) => shift.date === date)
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

function coverWith(staffId: string) {
  if (!selectedShiftId.value) return
  assignCoverage(selectedShiftId.value, staffId, selectedAbsentId.value || null)
  status.value = `${staffName(staffId)} is now covering the open shift.`
  analysis.value = analyzeCallOut(selectedShiftId.value, selectedAbsentId.value || null)
}

function applySelectedChain(index: number) {
  const chain = analysis.value?.chains[index]
  if (!chain) return
  applyChain(chain, selectedAbsentId.value || null)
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

function submitCsv() {
  const result = importCsv(csvText.value)
  csvErrors.value = result.errors
  status.value = result.ok ? 'Schedule imported.' : ''
}

function submitSwap() {
  if (!swapForm.value.fromStaffId || !swapForm.value.fromShiftId || !swapForm.value.toStaffId) return
  offerSwap({
    fromStaffId: swapForm.value.fromStaffId,
    fromShiftId: swapForm.value.fromShiftId,
    toStaffId: swapForm.value.toStaffId,
    toShiftId: swapForm.value.toShiftId || null,
    note: swapForm.value.note,
  })
  status.value = 'Swap offer sent to the manager.'
}

function hoursWidth(hours: number, max: number) {
  return `${Math.min(100, (hours / Math.max(max, 1)) * 100)}%`
}

function decideSwapOffer(swapId: string, decision: 'approved' | 'declined') {
  decideSwap(swapId, decision)
  status.value = decision === 'approved' ? 'Swap approved and the schedule was updated.' : 'Swap declined.'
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
        <label>
          Demo team
          <select :value="state.activeTeamId" @change="setTeam(($event.target as HTMLSelectElement).value as 'clinic' | 'restaurant')">
            <option value="clinic">Harbor Street Clinic</option>
            <option value="restaurant">Nightjar Kitchen</option>
          </select>
        </label>
        <button class="btn-secondary" type="button" @click="resetDemo(); status = 'Demo data restored.'; analysis = null">
          Reset demo data
        </button>
      </div>
    </header>

    <nav class="nav" aria-label="Primary">
      <button
        v-for="item in views"
        :key="item.id"
        type="button"
        :aria-current="view === item.id ? 'page' : undefined"
        @click="view = item.id; status = ''"
      >
        {{ item.label }}
      </button>
    </nav>

    <main id="main">
      <p v-if="status" class="banner success" role="status">{{ status }}</p>

      <section v-if="view === 'schedule'" class="stack" aria-labelledby="schedule-heading">
        <div class="panel">
          <p class="kicker">{{ teamLabel }}</p>
          <h1 id="schedule-heading">Week of {{ state.weekStart }}</h1>
          <p class="muted">
            {{ teamStaff.length }} staff · availability, max hours, and rest rules are enforced when coverage is planned.
            Open a shift to start a call-out.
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
              @click="runAnalysis(shift.id, shift.assignedStaffId)"
            >
              <span class="role-pill">{{ shift.role }}</span>
              <strong>{{ shift.start }}–{{ shift.end }}</strong>
              <span>{{ staffName(shift.assignedStaffId) }}</span>
            </button>
          </article>
        </div>
        <div class="panel">
          <h2>Staff rules</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Max hours</th>
                  <th>Min rest</th>
                  <th>Recent extras</th>
                </tr>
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
          <p class="muted">Pick a shift, or paste the kind of message managers already get in the group chat.</p>
        </div>
        <div class="grid-2">
          <form class="panel form-grid" @submit.prevent="parseAndAnalyze">
            <h2>Plain-language call-out</h2>
            <label class="field">
              Message
              <textarea v-model="message" rows="3" />
            </label>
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

        <div v-if="analysis" class="stack">
          <div class="panel">
            <h2>
              {{ analysis.ranking.shift.date }} {{ analysis.ranking.shift.start }}–{{ analysis.ranking.shift.end }}
              · {{ analysis.ranking.shift.role }}
            </h2>
            <p v-if="analysis.ranking.eligible.length" class="banner success">
              {{ analysis.ranking.eligible.length }} eligible replacement{{ analysis.ranking.eligible.length === 1 ? '' : 's' }}, ranked by role, rest, hours, overtime risk, and fairness.
            </p>
            <p v-else class="banner">
              No single person can take this shift. ShiftBridge searched 2- and 3-person swap chains.
            </p>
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
              </article>
              <p v-if="!analysis.ranking.eligible.length" class="muted">No eligible direct replacements.</p>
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
          <label class="field">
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
                v-for="shift in teamShifts.filter((item) => item.assignedStaffId === swapForm.fromStaffId)"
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
          <label class="field">
            Note
            <input v-model="swapForm.note" />
          </label>
          <button class="btn" type="submit">Send offer</button>
        </form>
        <article v-for="swap in teamSwaps" :key="swap.id" class="swap">
          <strong>{{ staffName(swap.fromStaffId) }} → {{ staffName(swap.toStaffId) }}</strong>
          <p class="muted">{{ swap.note || 'No note' }} · {{ swap.status }}</p>
          <div v-if="swap.status === 'pending'" class="topbar-controls">
            <button class="btn btn-ok" type="button" @click="decideSwapOffer(swap.id, 'approved')">Approve</button>
            <button class="btn btn-danger" type="button" @click="decideSwapOffer(swap.id, 'declined')">Decline</button>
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

      <section v-else-if="view === 'fairness'" class="stack" aria-labelledby="fairness-heading">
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
          <p class="muted">Each bar is hours worked versus that person's weekly cap.</p>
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
        <div class="panel">
          <h2>Recent extra shifts</h2>
          <div class="bars">
            <div v-for="row in fairness.rows" :key="row.staff.id + '-x'" class="bar-row">
              <span>{{ row.staff.name }}</span>
              <div class="bar-track">
                <div class="bar-fill" :style="{ width: hoursWidth(row.extraShifts, 4) }" />
              </div>
              <span>{{ row.extraShifts }}</span>
            </div>
          </div>
        </div>
      </section>

      <section v-else class="stack" aria-labelledby="data-heading">
        <div class="panel">
          <p class="kicker">Bring last week's spreadsheet</p>
          <h1 id="data-heading">Import a weekly schedule</h1>
          <p>
            CSV columns: <code>date,start,end,role,staff_name</code>.
            <a href="/sample-schedule.csv" download>Download sample CSV</a>
          </p>
        </div>
        <form class="panel form-grid" @submit.prevent="submitCsv">
          <label class="field">
            Upload CSV
            <input type="file" accept=".csv,text/csv" @change="onCsvFile" />
          </label>
          <label class="field">
            Or paste CSV
            <textarea v-model="csvText" rows="8" />
          </label>
          <button class="btn" type="submit">Import schedule</button>
          <p v-if="csvErrors.length" class="banner error" role="alert">{{ csvErrors.join(' ') }}</p>
        </form>
      </section>
    </main>
  </div>
</template>
