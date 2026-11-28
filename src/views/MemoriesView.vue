<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import request from '../api/request'
import MemoryCollection from '../components/MemoryCollection.vue'
import { memoryTypes } from '../memoryTypes'
import { useMemoryWorkspace } from '../memoryWorkspace'
import { useMemoryDeletion } from '../useMemoryDeletion'

const { openEditor, revision } = useMemoryWorkspace()
const { deletingId, handleDelete } = useMemoryDeletion()
const route = useRoute()
const router = useRouter()
const pageSize = 24
const preferenceKey = 'memory.collection.view'
const memories = ref([])
const tags = ref([])
const loading = ref(true)
const loadFailed = ref(false)
const tagsFailed = ref(false)
const keyword = ref('')
const selectedType = ref('')
const selectedFavorite = ref('')
const selectedTag = ref('')
const startDate = ref('')
const endDate = ref('')
const sortOrder = ref('desc')
const showFilters = ref(false)
const page = ref(1)
const mode = ref(readViewPreference())
let listRequest

function readViewPreference() {
  try {
    return localStorage.getItem(preferenceKey) === 'list' ? 'list' : 'covers'
  } catch {
    return 'covers'
  }
}

watch(mode, value => {
  try {
    localStorage.setItem(preferenceKey, value)
  } catch {
    // The current view still works if browser storage is unavailable.
  }
})

watch(() => route.query.tag, value => {
  selectedTag.value = typeof value === 'string' ? value : ''
}, { immediate: true })

function setTagFilter(value) {
  selectedTag.value = value || ''
  const query = { ...route.query }
  if (selectedTag.value) query.tag = selectedTag.value
  else delete query.tag
  router.replace({ query })
}

const invalidDate = computed(() => Boolean(startDate.value && endDate.value && startDate.value > endDate.value))
const activeFilters = computed(() => {
  const filters = []
  if (keyword.value.trim()) filters.push({ key: 'keyword', label: '关键词：' + keyword.value.trim(), clear: () => { keyword.value = '' } })
  if (selectedType.value) filters.push({ key: 'type', label: memoryTypes[selectedType.value].label, clear: () => { selectedType.value = '' } })
  if (selectedFavorite.value) filters.push({ key: 'favorite', label: selectedFavorite.value === 'true' ? '喜欢' : '未标记喜欢', clear: () => { selectedFavorite.value = '' } })
  if (selectedTag.value) filters.push({ key: 'tag', label: '标签：' + selectedTag.value, clear: () => setTagFilter('') })
  if (startDate.value) filters.push({ key: 'from', label: '起始：' + startDate.value, clear: () => { startDate.value = '' } })
  if (endDate.value) filters.push({ key: 'to', label: '截止：' + endDate.value, clear: () => { endDate.value = '' } })
  return filters
})

function clearFilters() {
  for (const filter of activeFilters.value) filter.clear()
}

const filteredMemories = computed(() => {
  if (invalidDate.value) return []
  const query = keyword.value.trim().toLowerCase()
  return memories.value.filter(item => {
    const date = item.discoverDate
    return (!query || (item.title ?? '').toLowerCase().includes(query))
      && (!selectedType.value || item.type === selectedType.value)
      && (!selectedFavorite.value || Boolean(item.favorite) === (selectedFavorite.value === 'true'))
      && (!selectedTag.value || item.tags?.some(tag => tag.name === selectedTag.value))
      && (!startDate.value || (date && date >= startDate.value))
      && (!endDate.value || (date && date <= endDate.value))
  }).sort((a, b) => {
    if (!a.discoverDate && b.discoverDate) return 1
    if (a.discoverDate && !b.discoverDate) return -1
    const order = (a.discoverDate ?? '').localeCompare(b.discoverDate ?? '')
    return (sortOrder.value === 'asc' ? order : -order) || b.id - a.id
  })
})

const visibleMemories = computed(() => {
  const offset = (page.value - 1) * pageSize
  return filteredMemories.value.slice(offset, offset + pageSize)
})

watch([keyword, selectedType, selectedFavorite, selectedTag, startDate, endDate, sortOrder], () => {
  page.value = 1
})
watch(() => filteredMemories.value.length, count => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize)))
})

async function loadCollection() {
  listRequest?.abort()
  const controller = new AbortController()
  listRequest = controller
  loading.value = true
  loadFailed.value = false
  tagsFailed.value = false

  const options = { signal: controller.signal }
  const [works, labels] = await Promise.allSettled([
    request.get('/memories', options),
    request.get('/tags', options),
  ])
  if (controller.signal.aborted) return

  if (works.status === 'fulfilled') memories.value = works.value.data
  else loadFailed.value = true

  if (labels.status === 'fulfilled') tags.value = labels.value.data
  else tagsFailed.value = true

  loading.value = false
}

watch(revision, loadCollection, { immediate: true })
onBeforeUnmount(() => listRequest?.abort())

</script>

<template>
  <section class="collection-page" aria-labelledby="collection-heading">
    <header class="collection-heading">
      <h1 id="collection-heading">全部作品</h1>
      <p v-if="!loading && !loadFailed" aria-live="polite">
        {{ memories.length }} 件作品<span v-if="activeFilters.length"> · {{ filteredMemories.length }} 件符合条件</span>
      </p>
    </header>

    <div class="collection-tools">
      <el-input v-model="keyword" class="search-input" aria-label="搜索作品标题" placeholder="搜索作品标题" clearable />
      <button
        type="button"
        class="tool-button"
        aria-controls="work-filters"
        :aria-expanded="showFilters"
        @click="showFilters = !showFilters"
      >筛选</button>
      <el-select v-model="sortOrder" class="sort-control" aria-label="作品排序">
        <el-option label="日期：最新优先" value="desc" />
        <el-option label="日期：最早优先" value="asc" />
      </el-select>
      <div class="view-switch" role="group" aria-label="作品视图">
        <button type="button" :aria-pressed="mode === 'covers'" @click="mode = 'covers'">封面</button>
        <button type="button" :aria-pressed="mode === 'list'" @click="mode = 'list'">列表</button>
      </div>
    </div>

    <div v-show="showFilters" id="work-filters" class="filter-panel">
      <el-form label-position="top">
        <el-form-item label="喜欢状态">
          <el-select v-model="selectedFavorite" placeholder="全部状态" clearable>
            <el-option label="喜欢" value="true" />
            <el-option label="未标记喜欢" value="false" />
          </el-select>
        </el-form-item>
        <el-form-item label="标签">
          <el-select :model-value="selectedTag" placeholder="全部标签" filterable clearable @update:model-value="setTagFilter">
            <el-option
              v-for="tag in tags"
              :key="tag.id"
              :label="tag.name + '（' + tag.count + '）'"
              :value="tag.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="起始日期">
          <el-date-picker v-model="startDate" type="date" value-format="YYYY-MM-DD" placeholder="不限" />
        </el-form-item>
        <el-form-item label="截止日期">
          <el-date-picker v-model="endDate" type="date" value-format="YYYY-MM-DD" placeholder="不限" />
        </el-form-item>
      </el-form>
      <p v-if="tagsFailed" role="status">标签选项加载失败。<button class="text-button" type="button" @click="loadCollection()">重试</button></p>
      <p v-if="invalidDate" class="filter-error" role="alert">截止日期不能早于起始日期。</p>
    </div>

    <nav class="type-navigation" aria-label="作品类型">
      <button type="button" :aria-pressed="selectedType === ''" @click="selectedType = ''">全部</button>
      <button
        v-for="(type, code) in memoryTypes"
        :key="code"
        type="button"
        :aria-pressed="selectedType === code"
        @click="selectedType = code"
      >{{ type.label }}</button>
    </nav>

    <div v-if="activeFilters.length" class="active-filters" aria-label="已生效的筛选条件">
      <button
        v-for="filter in activeFilters"
        :key="filter.key"
        type="button"
        :aria-label="'移除筛选：' + filter.label"
        @click="filter.clear"
      >{{ filter.label }} <span aria-hidden="true">×</span></button>
      <button type="button" class="text-button" @click="clearFilters">清除全部</button>
    </div>

    <p v-if="loading" class="collection-state" role="status">正在加载作品…</p>
    <div v-else-if="loadFailed" class="collection-state" role="alert">
      <p>作品加载失败。</p>
      <el-button @click="loadCollection()">重新加载</el-button>
    </div>
    <p v-else-if="!filteredMemories.length" class="collection-state">
      {{ memories.length ? '没有符合当前筛选条件的作品。' : '还没有作品记录。' }}
    </p>
    <MemoryCollection
      v-else
      :items="visibleMemories"
      :mode="mode"
      :deleting-id="deletingId"
      @edit="openEditor"
      @delete="handleDelete"
    />

    <el-pagination
      v-if="!loading && !loadFailed && filteredMemories.length > pageSize"
      v-model:current-page="page"
      class="collection-pagination"
      :page-size="pageSize"
      :total="filteredMemories.length"
      :pager-count="5"
      layout="prev, pager, next"
    />
  </section>
</template>

<style scoped>
.collection-page {
  max-width: 1400px;
  margin-inline: auto;
  color: var(--color-text);
}

.collection-heading { margin-bottom: var(--space-4); }

.collection-heading h1 {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.1rem);
  line-height: 1.25;
}

.collection-heading p {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.collection-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.search-input { flex: 1 1 210px; max-width: 360px; min-width: 0; }
.sort-control { width: min(152px, 100%); }

.tool-button,
.view-switch button,
.type-navigation button,
.active-filters button,
.text-button {
  border: 0;
  border-radius: var(--radius-sm);
  color: inherit;
  background: transparent;
  font: inherit;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
}

.tool-button {
  height: 32px;
  padding-inline: var(--space-3);
  box-shadow: inset 0 0 0 1px var(--color-divider);
}

.view-switch {
  display: inline-flex;
  gap: var(--space-1);
  padding: 2px;
  border-radius: var(--radius-md);
  background: var(--color-sidebar);
}

.view-switch button { padding: 3px var(--space-2); }

:is(.tool-button, .view-switch button, .type-navigation button, .active-filters button, .text-button):hover,
.tool-button[aria-expanded="true"],
:is(.view-switch, .type-navigation) button[aria-pressed="true"] {
  background: var(--color-interactive);
  color: var(--color-text);
}

:is(.view-switch, .type-navigation) button[aria-pressed="true"] { font-weight: 600; }

.filter-panel {
  padding: var(--space-3);
  margin-block-end: var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-sidebar);
}

.filter-panel .el-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
  gap: var(--space-2) var(--space-3);
}

.filter-panel :is(.el-form-item, p) { margin: 0; }
.filter-panel :deep(.el-date-editor) { width: 100%; }
.filter-error { color: var(--color-error); }

.type-navigation {
  display: flex;
  overflow-x: auto;
  gap: var(--space-1);
  padding: var(--space-1);
  border-bottom: 1px solid var(--color-divider);
  margin-bottom: var(--space-4);
  scrollbar-width: thin;
}

.type-navigation button { flex: none; padding: var(--space-1) var(--space-3); }

.active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.active-filters button {
  max-width: 100%;
  padding: 2px var(--space-2);
  white-space: normal;
  overflow-wrap: anywhere;
  background: var(--color-sidebar);
}

.active-filters .text-button { color: var(--color-text-secondary); background: transparent; text-decoration: underline; }

.collection-state {
  padding-block: var(--space-6);
  color: var(--color-text-secondary);
  text-align: center;
}

.collection-pagination {
  flex-wrap: wrap;
  justify-content: center;
  margin-top: var(--space-6);
}
</style>
