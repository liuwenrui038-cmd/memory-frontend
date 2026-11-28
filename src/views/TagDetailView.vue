<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import request from '../api/request'
import MemoryCollection from '../components/MemoryCollection.vue'
import { memoryTypes } from '../memoryTypes'
import { useMemoryDeletion } from '../useMemoryDeletion'
import { useMemoryWorkspace } from '../memoryWorkspace'

const route = useRoute()
const { openEditor, revision } = useMemoryWorkspace()
const { deletingId, handleDelete } = useMemoryDeletion()
const tag = ref(null)
const works = ref([])
const loading = ref(true)
const loadFailed = ref(false)
const selectedType = ref('')
const mode = ref('covers')
let activeRequest

const visibleWorks = computed(() => {
  const matching = works.value.filter(work => !selectedType.value || work.type === selectedType.value)
  return matching.sort((a, b) => (b.discoverDate ?? '').localeCompare(a.discoverDate ?? '') || b.id - a.id)
})

async function loadTag() {
  activeRequest?.abort()
  const controller = new AbortController()
  activeRequest = controller
  const id = route.params.id
  loading.value = true
  loadFailed.value = false
  tag.value = null
  works.value = []

  try {
    if (typeof id !== 'string' || !/^\d+$/.test(id)) return
    const { data: labels } = await request.get('/tags', { signal: controller.signal })
    if (controller.signal.aborted) return

    const label = labels.find(item => String(item.id) === id)
    if (!label) return

    const { data } = await request.get('/memories/searchbytag', {
      params: { name: label.name },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return

    tag.value = label
    works.value = data
  } catch {
    if (!controller.signal.aborted) loadFailed.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

watch(() => route.params.id, () => { selectedType.value = '' })
watch([() => route.params.id, revision], loadTag, { immediate: true })
onBeforeUnmount(() => activeRequest?.abort())
</script>

<template>
  <section class="tag-detail" aria-labelledby="tag-detail-heading">
    <RouterLink class="back-link" to="/tags">← 返回标签档案室</RouterLink>

    <header class="detail-heading">
      <h1 id="tag-detail-heading">{{ tag?.name ?? '主题合集' }}</h1>
      <p v-if="tag">{{ works.length }} 件作品<span v-if="selectedType"> · {{ visibleWorks.length }} 件符合条件</span></p>
    </header>

    <p v-if="loading" class="detail-state" role="status">正在加载合集…</p>
    <div v-else-if="loadFailed" class="detail-state" role="alert">
      <p>合集加载失败。</p>
      <el-button @click="loadTag">重新加载</el-button>
    </div>
    <p v-else-if="!tag" class="detail-state">这个标签不存在，可能已被删除。</p>
    <template v-else>
      <div class="detail-tools">
        <el-select v-model="selectedType" aria-label="作品类型" placeholder="全部类型" class="type-select">
          <el-option label="全部类型" value="" />
          <el-option v-for="(type, code) in memoryTypes" :key="code" :label="type.label" :value="code" />
        </el-select>
        <div class="view-switch" role="group" aria-label="作品视图">
          <button type="button" :aria-pressed="mode === 'covers'" @click="mode = 'covers'">封面</button>
          <button type="button" :aria-pressed="mode === 'list'" @click="mode = 'list'">列表</button>
        </div>
      </div>
      <p v-if="!visibleWorks.length" class="detail-state">
        {{ works.length ? '这个类型还没有作品。' : '这个标签还没有关联作品。' }}
      </p>
      <MemoryCollection
        v-else
        :items="visibleWorks"
        :mode="mode"
        :deleting-id="deletingId"
        @edit="openEditor"
        @delete="handleDelete"
      />
    </template>
  </section>
</template>

<style scoped>
.tag-detail {
  max-width: 1200px;
  margin-inline: auto;
}

.back-link { color: var(--color-text-secondary); font-size: 14px; }
.back-link:hover { text-decoration: underline; color: var(--color-text); }
.detail-heading { margin-block: var(--space-4); }

.detail-heading h1 {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.1rem);
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.detail-heading p {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.detail-tools {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
  margin-bottom: var(--space-6);
}

.type-select { width: min(152px, 100%); }

.view-switch {
  display: inline-flex;
  gap: var(--space-1);
  padding: 2px;
  border-radius: var(--radius-md);
  background: var(--color-sidebar);
}

.view-switch button {
  padding: 3px var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  color: inherit;
  background: transparent;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.view-switch button:hover,
.view-switch button[aria-pressed="true"] {
  background: var(--color-interactive);
}

.view-switch button[aria-pressed="true"] { font-weight: 600; }

.detail-state {
  padding-block: var(--space-6);
  color: var(--color-text-secondary);
  text-align: center;
}
</style>
