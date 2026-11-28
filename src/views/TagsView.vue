<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../api/request'
import { useMemoryWorkspace } from '../memoryWorkspace'

const { revision, notifyMemoryChange } = useMemoryWorkspace()
const tags = ref([])
const works = ref([])
const failedCovers = ref(new Set())
const search = ref('')
const manageOpen = ref(false)
const loading = ref(true)
const loadFailed = ref(false)
const coversFailed = ref(false)
const saving = ref(false)
let activeRequest

const visibleTags = computed(() => {
  const query = search.value.trim().toLowerCase()
  return tags.value.filter(tag => tag.name.toLowerCase().includes(query))
})

const previews = computed(() => {
  const result = new Map()
  const candidates = works.value.filter(item => item.coverUrl && !failedCovers.value.has(item.coverUrl))
    .sort((a, b) => (b.discoverDate ?? '').localeCompare(a.discoverDate ?? '') || b.id - a.id)

  for (const item of candidates) {
    for (const tag of item.tags ?? []) {
      if (!result.has(tag.id)) result.set(tag.id, [])
      const covers = result.get(tag.id)
      if (covers.length < 3 && !covers.includes(item.coverUrl)) covers.push(item.coverUrl)
    }
  }
  return result
})

async function loadArchive() {
  activeRequest?.abort()
  const controller = new AbortController()
  activeRequest = controller
  loading.value = true
  loadFailed.value = false
  coversFailed.value = false

  const options = { signal: controller.signal }
  const [labels, collection] = await Promise.allSettled([
    request.get('/tags', options),
    request.get('/memories', options),
  ])
  if (controller.signal.aborted) return

  if (labels.status === 'fulfilled') tags.value = labels.value.data
  else loadFailed.value = true

  if (collection.status === 'fulfilled') {
    works.value = collection.value.data
    failedCovers.value = new Set()
  } else coversFailed.value = true

  loading.value = false
}

async function saveTag(tag) {
  if (saving.value) return
  saving.value = true
  try {
    const { value } = await ElMessageBox.prompt(
      tag ? '请输入新的标签名称' : '请输入标签名称',
      tag ? '重命名标签' : '新增标签',
      {
        inputValue: tag?.name ?? '',
        inputValidator: (value) => Boolean(value?.trim()) || '标签名称不能为空',
        confirmButtonText: '保存',
        cancelButtonText: '取消',
      },
    )

    const name = value.trim()
    if (name === tag?.name) return
    if (tags.value.some(existing => existing.name === name && existing.id !== tag?.id)) {
      ElMessage.warning('这个标签名称已存在')
      return
    }

    if (tag) {
      const { data } = await request.put(`/tags/${tag.id}`, { name })
      if (!data?.id) {
        ElMessage.error('该标签已不存在')
        notifyMemoryChange()
        return
      }
    } else {
      await request.post('/tags', { name })
    }

    ElMessage.success(tag ? '标签已重命名' : '标签已创建')
    notifyMemoryChange()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error.response?.data?.message || '保存标签失败，请检查名称或后端服务')
    }
  } finally {
    saving.value = false
  }
}

async function deleteTag(tag) {
  if (saving.value) return
  saving.value = true
  try {
    await ElMessageBox.confirm(
      `确定删除标签「${tag.name}」吗？相关记录会移除这个标签，记录本身会保留。`,
      '删除标签',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
    await request.delete(`/tags/${tag.id}`)
    ElMessage.success('标签已删除')
    notifyMemoryChange()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error.response?.data?.message || '删除标签失败')
    }
  } finally {
    saving.value = false
  }
}

watch(revision, loadArchive, { immediate: true })
onBeforeUnmount(() => activeRequest?.abort())
</script>

<template>
  <section class="tags-page" aria-labelledby="archive-heading">
    <header class="archive-heading">
      <h1 id="archive-heading">标签档案室</h1>
      <p v-if="!loading && !loadFailed">{{ tags.length }} 个主题</p>
    </header>
    <div class="archive-tools">
      <el-input v-model="search" class="tag-search" aria-label="搜索标签" placeholder="搜索标签" clearable />
      <el-button :disabled="loading || loadFailed" @click="manageOpen = true">管理标签</el-button>
    </div>

    <p v-if="loading" class="archive-state" role="status">正在加载主题合集…</p>
    <div v-else-if="loadFailed" class="archive-state" role="alert">
      <p>标签加载失败。</p>
      <el-button @click="loadArchive">重新加载</el-button>
    </div>
    <template v-else>
      <div v-if="coversFailed" class="cover-notice" role="status">
        封面预览暂时无法加载。<el-button link @click="loadArchive">重试</el-button>
      </div>
      <ul v-if="visibleTags.length" class="tag-grid">
        <li v-for="tag in visibleTags" :key="tag.id">
          <RouterLink class="theme-link" :to="{ name: 'tag-detail', params: { id: tag.id } }">
            <span class="theme-previews" aria-hidden="true">
              <template v-if="previews.get(tag.id)?.length">
                <img
                  v-for="cover in previews.get(tag.id)"
                  :key="cover"
                  :src="cover"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  @error="failedCovers.add(cover)"
                />
              </template>
              <span v-else class="theme-placeholder">◇</span>
            </span>
            <span class="theme-copy">
              <span class="theme-name">{{ tag.name }}</span>
              <span class="theme-count">{{ tag.count }} 件作品</span>
            </span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="archive-state">{{ tags.length ? '没有匹配的标签。' : '还没有标签。' }}</p>
    </template>

    <el-drawer
      v-model="manageOpen"
      title="管理标签"
      size="min(100vw, 480px)"
      append-to-body
      :close-on-click-modal="!saving"
      :close-on-press-escape="!saving"
      :show-close="!saving"
    >
      <div class="manage-toolbar">
        <el-button type="primary" :disabled="saving || loading" @click="saveTag()">新增标签</el-button>
      </div>
      <ul v-if="tags.length" class="manage-list">
        <li v-for="tag in tags" :key="tag.id">
          <div class="manage-label"><strong>{{ tag.name }}</strong><span>{{ tag.count }} 件作品</span></div>
          <div class="tag-actions">
            <el-button size="small" :disabled="saving || loading" @click="saveTag(tag)">重命名</el-button>
            <el-button size="small" type="danger" plain :disabled="saving || loading" @click="deleteTag(tag)">删除</el-button>
          </div>
        </li>
      </ul>
      <p v-else class="archive-state">还没有标签。</p>
    </el-drawer>
  </section>
</template>

<style scoped>
.tags-page {
  max-width: 1200px;
  margin-inline: auto;
}

.archive-heading h1 {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.1rem);
  line-height: 1.25;
}

.archive-heading p {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: 14px;
}

.archive-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-block: var(--space-4) var(--space-6);
}

.tag-search { flex: 1 1 170px; min-width: 0; max-width: 300px; }

.tag-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 185px), 1fr));
  gap: var(--space-6) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.theme-link {
  display: grid;
  gap: var(--space-2);
  border-radius: var(--radius-md);
}

.theme-previews {
  display: flex;
  aspect-ratio: 1.6;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-sidebar);
}

.theme-previews img {
  width: 37%;
  height: 94%;
  flex: none;
  object-fit: contain;
}

.theme-previews img + img { margin-inline-start: -8%; }
.theme-previews img:last-child:not(:only-child) { align-self: flex-end; }
.theme-previews img:only-child { width: 68%; }
.theme-link:hover .theme-previews { background: var(--color-interactive); }

.theme-placeholder {
  color: var(--color-text-secondary);
  font: 2rem Georgia, serif;
}

.theme-copy,
.manage-label {
  display: grid;
  min-width: 0;
  overflow-wrap: anywhere;
}

.theme-name { font-weight: 600; }
.theme-link:hover .theme-name { text-decoration: underline; }
.theme-count, .manage-label span, .cover-notice { color: var(--color-text-secondary); font-size: 13px; }

.archive-state {
  padding-block: var(--space-6);
  color: var(--color-text-secondary);
  text-align: center;
}

.cover-notice { margin-bottom: var(--space-3); }
.manage-toolbar { margin-bottom: var(--space-3); }
.manage-list { list-style: none; padding: 0; margin: 0; }

.manage-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-block: var(--space-3);
  border-bottom: 1px solid var(--color-divider);
}

.tag-actions { display: flex; flex: none; gap: var(--space-1); }
.tag-actions :deep(.el-button + .el-button) { margin-left: 0; }

@media (max-width: 560px) {
  .tag-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
