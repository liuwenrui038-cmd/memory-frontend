<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import request from '../api/request'
import { memoryTypes } from '../memoryTypes'
import { useMemoryWorkspace } from '../memoryWorkspace'

const { revision } = useMemoryWorkspace()

const memories = ref([])
const loading = ref(true)
const loadFailed = ref(false)
let activeRequest

const timelineGroups = computed(() => {
  const sorted = [...memories.value].sort((a, b) =>
    (b.discoverDate || '').localeCompare(a.discoverDate || '') || b.id - a.id,
  )
  const years = []

  for (const item of sorted) {
    const date = item.discoverDate || null
    const year = date?.slice(0, 4) ?? null
    const month = date?.slice(5, 7) ?? null

    if (!years.length || years.at(-1).year !== year) {
      years.push({ year, months: [] })
    }
    const { months } = years.at(-1)
    if (!months.length || months.at(-1).month !== month) {
      months.push({ month, days: [] })
    }
    const { days } = months.at(-1)
    if (!days.length || days.at(-1).date !== date) {
      days.push({ date, items: [] })
    }
    days.at(-1).items.push(item)
  }

  return years
})

async function loadTimeline() {
  activeRequest?.abort()
  const controller = new AbortController()
  activeRequest = controller
  loading.value = true
  loadFailed.value = false

  try {
    const { data } = await request.get('/memories', { signal: controller.signal })
    if (!controller.signal.aborted) memories.value = data
  } catch {
    if (!controller.signal.aborted) loadFailed.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
    if (activeRequest === controller) activeRequest = undefined
  }
}

watch(revision, loadTimeline, { immediate: true })
onBeforeUnmount(() => activeRequest?.abort())
</script>

<template>
  <div class="timeline-page">
    <header class="timeline-header">
      <h1>时间线</h1>
      <p>按发现日期回顾你的作品收藏。</p>
    </header>

    <p v-if="loading" class="timeline-state" role="status">正在加载记录…</p>
    <div v-else-if="loadFailed" class="timeline-state">
      <p role="alert">时间线加载失败。</p>
      <button type="button" class="retry-button" @click="loadTimeline">重新加载</button>
    </div>
    <p v-else-if="!timelineGroups.length" class="timeline-state">还没有收藏记录。</p>

    <template v-else>
      <section v-for="year in timelineGroups" :key="year.year ?? 'undated'" class="timeline-year">
        <h2 class="year-heading" :class="{ 'year-heading-undated': !year.year }">
          {{ year.year ?? '未记录日期' }}
        </h2>

        <div v-for="month in year.months" :key="month.month ?? 'undated'" class="timeline-month">
          <h3 v-if="month.month" class="month-heading">{{ Number(month.month) }} 月</h3>

          <div v-for="day in month.days" :key="day.date ?? 'undated'" class="timeline-day">
            <time v-if="day.date" class="day-label" :datetime="day.date">{{ day.date }}</time>

            <div class="timeline-cards">
              <RouterLink
                v-for="item in day.items"
                :key="item.id"
                :to="`/memories/${item.id}`"
                class="timeline-card"
              >
                <div class="timeline-cover" :class="`cover-${item.type}`" aria-hidden="true">
                  <span>{{ memoryTypes[item.type]?.symbol || '✳' }}</span>
                  <img
                    v-if="item.coverUrl"
                    :key="item.coverUrl"
                    :src="item.coverUrl"
                    alt=""
                    loading="lazy"
                    @error="$event.target.hidden = true"
                  />
                </div>
                <div class="card-copy">
                  <span class="card-type">{{ memoryTypes[item.type]?.label || '其他' }}</span>
                  <p class="card-title">{{ item.title }}</p>
                  <p v-if="item.feeling" class="card-feeling">{{ item.feeling }}</p>
                </div>
              </RouterLink>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.timeline-page {
  max-width: 1080px;
  margin: 0 auto;
  color: var(--color-text);
}

.timeline-header {
  padding: 4px 0 24px;
  border-bottom: 1px solid var(--color-divider);
}

.timeline-header h1,
.year-heading,
.card-title {
  font-family: Georgia, "Songti SC", "SimSun", serif;
}

.timeline-header h1 {
  margin: 0 0 8px;
  font-size: 32px;
  font-weight: 500;
}

.timeline-header p {
  margin: 0;
  color: var(--color-text-secondary);
}

.timeline-state {
  margin: 28px 0;
  padding: 22px;
  border: 1px solid var(--color-divider);
  border-radius: 8px;
  background: var(--color-surface);
}

.timeline-state p {
  margin: 0 0 12px;
}

.retry-button {
  padding: 7px 12px;
  border: 1px solid var(--color-divider);
  border-radius: 5px;
  background: var(--color-sidebar);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.timeline-year {
  padding: 28px 0 32px;
}

.timeline-year + .timeline-year {
  border-top: 1px solid var(--color-divider);
}

.year-heading {
  margin: 0 0 20px;
  color: var(--color-text);
  font-size: clamp(2.9rem, 7vw, 5.4rem);
  font-weight: 400;
  line-height: 1;
}

.year-heading-undated {
  font-size: 1.65rem;
}

.timeline-month + .timeline-month {
  margin-top: 28px;
}

.month-heading {
  margin: 0 0 14px;
  color: var(--color-text);
  font-size: 1.15rem;
}

.timeline-day {
  position: relative;
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: 18px;
  margin-left: 5px;
  padding: 0 0 18px 18px;
  border-left: 1px solid var(--color-divider);
}

.timeline-day:last-child {
  padding-bottom: 0;
}

.timeline-day::before {
  position: absolute;
  top: 12px;
  left: -5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--color-control-hover);
  content: "";
}

.day-label {
  padding-top: 8px;
  color: var(--color-text-secondary);
  font-size: 0.83rem;
  font-variant-numeric: tabular-nums;
}

.timeline-cards {
  display: grid;
  grid-column: 2;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 285px), 1fr));
  gap: 12px;
}

.timeline-card {
  display: grid;
  grid-template-columns: clamp(76px, 12vw, 112px) minmax(0, 1fr);
  gap: 14px;
  align-items: center;
  padding: 11px;
  border: 1px solid var(--color-divider);
  border-radius: 8px;
  background: var(--color-surface);
  color: inherit;
  text-decoration: none;
}

.timeline-card:hover,
.timeline-card:focus-visible {
  border-color: var(--color-control-hover);
  background: var(--color-interactive);
}

.timeline-card:focus-visible,
.retry-button:focus-visible {
  outline: 2px solid var(--color-control-hover);
  outline-offset: 3px;
}

.timeline-cover {
  position: relative;
  display: grid;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  place-items: center;
  border-radius: 3px 7px 7px 3px;
  background: var(--color-sidebar);
  color: var(--color-text-secondary);
  font-family: Georgia, serif;
  font-size: 2rem;
}





.timeline-cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-copy {
  overflow-wrap: anywhere;
}

.card-type {
  color: var(--color-text-secondary);
  font-size: 0.78rem;
}

.card-title {
  margin: 5px 0 0;
  font-size: 1.2rem;
  line-height: 1.4;
}

.card-feeling {
  display: -webkit-box;
  overflow: hidden;
  margin: 6px 0 0;
  color: var(--color-text-secondary);
  font-size: 0.85rem;
  line-height: 1.55;
  white-space: pre-line;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

@media (max-width: 700px) {
  .timeline-day {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    padding-left: 13px;
  }

  .timeline-cards {
    grid-column: 1;
  }
}
</style>
