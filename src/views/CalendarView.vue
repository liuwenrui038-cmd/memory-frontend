<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import request from '../api/request'
import { memoryTypes } from '../memoryTypes'
import { useMemoryWorkspace } from '../memoryWorkspace'

const { revision } = useMemoryWorkspace()

const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const lastYear = 9998 // Every selectable month needs a four-digit year for its exclusive end date.
const monthNames = new Intl.DateTimeFormat('en', { month: 'long' })
const monthOptions = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(2024, index, 15)),
)
const month = ref(currentMonth())
const memories = ref([])
const selectedDate = ref(dateKey(month.value))
const loading = ref(true)
const loadFailed = ref(false)
const calendarPage = ref(null)
const dayPanel = ref(null)
const monthPicker = ref(null)
const yearField = ref(null)
const draftYear = ref('')
const draftMonth = ref(0)
const pickerError = ref('')
let activeRequest

function localDate(year, monthIndex, day) {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setFullYear(year, monthIndex, day)
  return date
}

function dateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const monthNumber = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${monthNumber}-${day}`
}

function currentMonth() {
  const now = new Date()
  return localDate(now.getFullYear(), now.getMonth(), 1)
}

const memoriesByDate = computed(() => {
  const groups = new Map()
  for (const item of memories.value) {
    if (!groups.has(item.discoverDate)) groups.set(item.discoverDate, [])
    groups.get(item.discoverDate).push(item)
  }
  return groups
})

const days = computed(() => {
  const year = month.value.getFullYear()
  const monthIndex = month.value.getMonth()
  const leadingDays = (month.value.getDay() + 6) % 7
  const monthDays = localDate(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((leadingDays + monthDays) / 7) * 7

  return Array.from({ length: cellCount }, (_, index) => {
    const date = localDate(year, monthIndex, index - leadingDays + 1)
    const key = dateKey(date)
    return {
      key,
      number: date.getDate(),
      inMonth: date.getMonth() === monthIndex,
      items: memoriesByDate.value.get(key) ?? [],
    }
  })
})

const selectedMemories = computed(() => memoriesByDate.value.get(selectedDate.value) ?? [])
const selectedDay = computed(() => selectedDate.value.slice(-2))
const monthTitle = computed(() => monthNames.format(month.value))

function setMonth(target) {
  const year = target.getFullYear()
  if (year < 1 || year > lastYear) return
  if (dateKey(target) !== dateKey(month.value)) month.value = target
  const pageScroller = calendarPage.value?.closest('.page-content')
  if (pageScroller) pageScroller.scrollTop = 0
}

function changeMonth(offset) {
  setMonth(localDate(month.value.getFullYear(), month.value.getMonth() + offset, 1))
}

async function openMonthPicker() {
  draftYear.value = String(month.value.getFullYear())
  draftMonth.value = month.value.getMonth()
  pickerError.value = ''
  monthPicker.value.showModal()
  await nextTick()
  yearField.value?.focus()
  yearField.value?.select()
}

function stepPickerYear(offset) {
  const year = Number(draftYear.value) || month.value.getFullYear()
  draftYear.value = String(Math.min(lastYear, Math.max(1, year + offset)))
  pickerError.value = ''
}

function confirmMonth() {
  const year = Number(draftYear.value)
  if (!/^\d{1,4}$/.test(draftYear.value) || year < 1 || year > lastYear) {
    pickerError.value = `请输入 1–${lastYear} 之间的年份。`
    yearField.value?.focus()
    return
  }
  setMonth(localDate(year, draftMonth.value, 1))
  monthPicker.value.close()
}

async function loadMonth({ preserveSelection = false } = {}) {
  activeRequest?.abort()
  const controller = new AbortController()
  activeRequest = controller
  const start = dateKey(month.value)
  const endExclusive = dateKey(localDate(month.value.getFullYear(), month.value.getMonth() + 1, 1))

  memories.value = []
  if (!preserveSelection) selectedDate.value = start
  loading.value = true
  loadFailed.value = false

  try {
    const { data } = await request.get('/memories/range', {
      params: { start, endExclusive },
      signal: controller.signal,
    })
    if (activeRequest !== controller || controller.signal.aborted) return

    memories.value = data
    const today = dateKey(new Date())
    // 接口按发现日期降序返回，第一条所在日期是当月最近有记录的一天。
    if (!preserveSelection) {
      selectedDate.value = memoriesByDate.value.has(today) ? today : (data[0]?.discoverDate ?? start)
    }
  } catch {
    if (activeRequest === controller && !controller.signal.aborted) loadFailed.value = true
  } finally {
    if (activeRequest === controller) {
      loading.value = false
      activeRequest = undefined
    }
  }
}

watch(month, () => loadMonth(), { immediate: true, flush: 'sync' })
watch(revision, () => loadMonth({ preserveSelection: !loading.value }))
watch([month, selectedDate], () => {
  if (dayPanel.value) dayPanel.value.scrollTop = 0
}, { flush: 'post' })
onBeforeUnmount(() => activeRequest?.abort())
</script>

<template>
  <div ref="calendarPage" class="calendar-page">
    <div class="calendar-frame">
      <header class="calendar-header">
        <h1 class="calendar-title">
          <button type="button" aria-haspopup="dialog" @click="openMonthPicker">
            <span class="month-name" lang="en">{{ monthTitle }}</span>
            <span class="calendar-year">{{ month.getFullYear() }} <span aria-hidden="true">⌄</span></span>
          </button>
        </h1>
        <nav class="month-controls" aria-label="切换月份">
          <button type="button" aria-label="上个月" :disabled="month.getFullYear() === 1 && month.getMonth() === 0" @click="changeMonth(-1)">←</button>
          <button type="button" lang="en" @click="setMonth(currentMonth())">Today</button>
          <button type="button" aria-label="下个月" :disabled="month.getFullYear() === lastYear && month.getMonth() === 11" @click="changeMonth(1)">→</button>
        </nav>
      </header>

      <dialog ref="monthPicker" class="month-picker" aria-labelledby="month-picker-heading" @click.self="monthPicker.close()">
        <form class="picker-form" @submit.prevent="confirmMonth">
          <div class="picker-heading">
            <h2 id="month-picker-heading">跳转年月</h2>
            <button type="button" aria-label="关闭年月选择" @click="monthPicker.close()">×</button>
          </div>
          <label for="calendar-picker-year">年份</label>
          <div class="picker-year">
            <button type="button" aria-label="上一年" @click="stepPickerYear(-1)">−</button>
            <input id="calendar-picker-year" ref="yearField" v-model.trim="draftYear" type="text" inputmode="numeric" maxlength="4" :aria-invalid="Boolean(pickerError)" :aria-describedby="pickerError ? 'picker-error' : undefined" @input="pickerError = ''" />
            <button type="button" aria-label="下一年" @click="stepPickerYear(1)">+</button>
          </div>
          <div class="picker-months" role="group" aria-label="月份">
            <button
              v-for="(name, index) in monthOptions"
              :key="name"
              type="button"
              lang="en"
              :aria-label="`${index + 1} 月`"
              :aria-pressed="draftMonth === index"
              @click="draftMonth = index"
            >{{ name }}</button>
          </div>
          <p v-if="pickerError" id="picker-error" role="alert">{{ pickerError }}</p>
          <button type="submit" class="picker-confirm">前往该月</button>
        </form>
      </dialog>

      <div class="calendar-layout">
        <section class="month-panel" :aria-busy="loading" aria-label="日期">
          <div class="weekdays" aria-hidden="true">
            <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
          </div>
          <div class="calendar-days">
            <template v-for="day in days" :key="day.key">
              <button
                v-if="day.inMonth"
                type="button"
                class="day-cell"
                :class="{ 'day-selected': selectedDate === day.key }"
                :aria-label="`${day.key}，${day.items.length} 件作品`"
                :aria-pressed="selectedDate === day.key"
                :disabled="loading || loadFailed"
                @click="selectedDate = day.key"
              >
                <span class="day-number">{{ day.number }}</span>
                <span v-if="day.items.length > 3" class="day-count" aria-hidden="true">+{{ day.items.length - 3 }}</span>
                <span v-if="day.items.length" class="cover-stack" aria-hidden="true">
                  <span
                    v-for="item in day.items.slice(0, 3).reverse()"
                    :key="item.id"
                    class="cover-frame stack-cover"
                  >
                    <span>{{ memoryTypes[item.type]?.symbol || '✳' }}</span>
                    <img
                      v-if="item.coverUrl"
                      :key="item.coverUrl"
                      :src="item.coverUrl"
                      alt=""
                      loading="lazy"
                      @error="$event.target.hidden = true"
                    />
                  </span>
                </span>
              </button>
              <div v-else class="day-cell outside-month" aria-hidden="true"></div>
            </template>
          </div>
        </section>

        <aside ref="dayPanel" class="day-panel" aria-labelledby="selected-day-heading" tabindex="0">
          <h2 id="selected-day-heading">
            <time :datetime="selectedDate">
              <span class="selected-day">{{ selectedDay }}</span>
              <span class="selected-month" lang="en">{{ monthTitle }} · {{ month.getFullYear() }}</span>
            </time>
          </h2>
          <p v-if="!loading && !loadFailed" class="work-count">{{ selectedMemories.length }} 件作品</p>
          <p v-if="loading" class="panel-state" role="status">正在加载本月作品…</p>
          <div v-else-if="loadFailed" class="panel-state">
            <p role="alert">本月作品加载失败。</p>
            <button type="button" class="retry-button" @click="loadMonth">重新加载</button>
          </div>
          <p v-else-if="!selectedMemories.length" class="panel-state">
            {{ memories.length ? '这一天还没有作品记录。' : '这个月还没有作品记录。' }}
          </p>
          <ul v-else class="day-works">
            <li v-for="item in selectedMemories" :key="item.id">
              <RouterLink class="work-link" :to="`/memories/${item.id}`">
                <span class="cover-frame work-cover" aria-hidden="true">
                  <span>{{ memoryTypes[item.type]?.symbol || '✳' }}</span>
                  <img
                    v-if="item.coverUrl"
                    :key="item.coverUrl"
                    :src="item.coverUrl"
                    alt=""
                    loading="lazy"
                    @error="$event.target.hidden = true"
                  />
                </span>
                <span class="work-text">
                  <strong>{{ item.title }}</strong>
                  <span class="work-type">{{ memoryTypes[item.type]?.label || '其他' }}</span>
                  <span v-if="item.feeling?.trim()" class="work-feeling">{{ item.feeling }}</span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.calendar-page {
  --ink: var(--color-text);
  --quiet: var(--color-text-secondary);
  --serif: Georgia, "Times New Roman", "Songti SC", serif;
  position: relative;
  isolation: isolate;
  container: calendar / inline-size;
  max-width: 1420px;
  margin: 0 auto;
  color: var(--ink);
  background: var(--color-surface);
}

.calendar-frame {
  padding-inline: clamp(0px, 2cqi, 28px);
}

.calendar-header,
.month-controls,
.picker-heading,
.picker-year {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.calendar-header {
  position: sticky;
  z-index: 2;
  inset-block-start: calc(-1 * var(--page-gutter));
  flex-wrap: wrap;
  align-items: flex-end;
  margin-bottom: var(--space-3);
  padding-block: var(--space-2);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-divider);
}

.calendar-page button {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.calendar-page button:disabled { cursor: default; }

.calendar-title { margin: 0; }

.calendar-title button {
  display: grid;
  justify-items: start;
  padding: 0 4px 4px;
  text-align: left;
}

.month-name {
  font-family: var(--serif);
  font-size: clamp(2rem, 7cqi, 3.5rem);
  font-weight: 400;
  letter-spacing: -0.075em;
  line-height: 0.95;
}

.calendar-year {
  margin-top: var(--space-1);
  color: var(--quiet);
  font-size: 0.9rem;
  letter-spacing: 0.18em;
}

.calendar-title button:hover .calendar-year { text-decoration: underline; }

.month-controls { gap: 2px; }

.month-controls button,
.retry-button {
  min-height: 42px;
  min-width: 42px;
  padding: 6px 10px;
  font-size: 0.9rem;
}

.month-controls button:hover:not(:disabled),
.calendar-page .retry-button:hover { background: var(--color-interactive); }

.calendar-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.weekdays,
.calendar-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.weekdays {
  margin-bottom: 10px;
  color: var(--quiet);
  font-size: clamp(0.65rem, 1.2vw, 0.8rem);
  text-align: center;
}

.day-cell {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  justify-items: center;
  height: clamp(62px, 7.5vw, 112px);
  min-width: 0;
  padding: 4px 1px;
}

.day-number {
  z-index: 1;
  font-family: var(--serif);
  font-size: clamp(0.85rem, 1.25vw, 1.1rem);
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}

.day-selected .day-number { text-decoration-line: underline; }

.day-count {
  position: absolute;
  z-index: 1;
  right: 3px;
  bottom: 4px;
  padding: 0 2px;
  background: var(--color-sidebar);
  color: var(--quiet);
  font-size: 0.64rem;
}

.cover-stack {
  position: relative;
  align-self: center;
  width: 60%;
  max-width: 64px;
  height: 88%;
  transition: transform 210ms ease;
}

.day-cell:not(:disabled):hover .cover-stack,
.day-cell:focus-visible .cover-stack { transform: translateY(-4px); }

.cover-frame {
  position: relative;
  display: grid;
  place-items: center;
}

.cover-frame:has(img:not([hidden])) > span { display: none; }

.cover-frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 16%));
}

.cover-frame > span {
  display: grid;
  width: 76%;
  height: 88%;
  place-items: center;
  background: var(--color-sidebar);
  color: var(--color-text-secondary);
  font-family: var(--serif);
}

.stack-cover {
  position: absolute;
  inset: 0;
  transform: translateX(13%) rotate(10deg);
}

.stack-cover:nth-last-child(2) { transform: translateX(-14%) rotate(-9deg); }
.stack-cover:last-child { transform: none; }
.stack-cover img { position: absolute; inset: 0; }

.day-panel {
  min-width: 0;
  padding: var(--space-4) 0 var(--space-2);
  border-top: 1px solid var(--color-divider);
}

.day-panel h2 { margin: 0; }

.day-panel time { display: grid; gap: 4px; }

.selected-day {
  font-family: var(--serif);
  font-size: clamp(3.3rem, 7vw, 6.6rem);
  font-weight: 400;
  letter-spacing: -0.075em;
  line-height: 0.9;
}

.selected-month,
.work-count {
  color: var(--quiet);
  font-size: 0.82rem;
  font-weight: 400;
}

.work-count { margin: 12px 0 22px; }

.panel-state {
  margin: 18px 0 0;
  color: var(--quiet);
  font-size: 0.9rem;
}

.panel-state p { margin: 0 0 10px; }

.day-works {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 22px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.day-works li:only-child { grid-column: 1 / -1; }
.day-works li:nth-child(even) { margin-top: 23px; }

.work-link {
  display: grid;
  gap: 10px;
  padding: 3px;
  color: inherit;
}

.work-link:hover { background: var(--color-interactive); }

.work-cover {
  width: 100%;
  height: clamp(108px, 13vw, 218px);
  transition: transform 210ms ease;
}

.work-link:hover .work-cover { transform: translateY(-3px); }

.work-cover img { position: absolute; inset: 0; }
.work-cover > span { font-size: 1.9rem; }

.work-text {
  display: grid;
  gap: 4px;
  overflow-wrap: anywhere;
}

.work-text strong {
  font-family: var(--serif);
  font-size: 1.04rem;
  line-height: 1.35;
}

.work-type,
.work-feeling {
  color: var(--quiet);
  font-size: 0.78rem;
}

.work-feeling { white-space: pre-wrap; }

.calendar-page :is(button, a, input):focus-visible {
  outline: 2px solid var(--color-control-hover);
  outline-offset: 3px;
}

.month-picker {
  width: min(410px, calc(100% - 28px));
  max-height: calc(100% - 24px);
  padding: 0;
  border: 1px solid var(--color-divider);
  background: var(--color-surface);
  color: var(--ink);
  box-shadow: var(--el-box-shadow-light);
}

.month-picker::backdrop { background: var(--color-overlay); }

.picker-form { padding: 22px; }

.picker-heading { margin-bottom: 14px; }

.picker-heading h2 {
  margin: 0;
  font-family: var(--serif);
  font-weight: 400;
}

.picker-year { margin: 6px 0 14px; }

.picker-year input {
  width: 100%;
  min-height: 38px;
  border: 1px solid var(--color-divider);
  background: var(--color-surface);
  color: inherit;
  font: inherit;
  text-align: center;
}

.picker-form button { min-height: 38px; min-width: 36px; }

.picker-months {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.picker-form button:hover,
.picker-months button[aria-pressed="true"] { background: var(--color-interactive); }
.picker-months button[aria-pressed="true"] { text-decoration: underline; }

.picker-form .picker-confirm {
  width: 100%;
  margin-top: 14px;
  border-bottom: 1px solid var(--color-divider);
}

@media (min-height: 520px) {
  @container calendar (min-width: 760px) {
    .calendar-frame {
      display: grid;
      block-size: calc(100dvh - var(--topbar-height) - 2 * var(--page-gutter));
      grid-template-rows: auto minmax(0, 1fr);
    }

    .month-name { font-size: clamp(3.5rem, 7cqi, 6rem); }

    .calendar-layout {
      grid-template-columns: minmax(0, 1.78fr) minmax(220px, 1fr);
      gap: clamp(18px, 4cqi, 56px);
    }

    .month-panel {
      display: grid;
      min-block-size: 0;
      grid-template-rows: auto minmax(0, 1fr);
    }

    .calendar-days { grid-auto-rows: minmax(0, 1fr); }
    .day-cell { height: auto; min-height: 0; }

    .day-panel {
      min-block-size: 0;
      overflow-y: auto;
      overscroll-behavior-y: contain;
      scrollbar-gutter: stable;
      padding: 0 var(--space-3) var(--space-4);
      border-top: 0;
      border-inline-start: 1px solid var(--color-divider);
    }
  }
}

@container calendar (max-width: 480px) {
  .day-count { bottom: 2px; right: 1px; }
}

@media (prefers-reduced-motion: reduce) {
  .cover-stack,
  .work-cover { transition: none; }
}
</style>
