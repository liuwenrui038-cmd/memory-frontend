<script setup>
import { useId } from 'vue'
import { memoryTypes } from '../memoryTypes'

defineProps({
  items: { type: Array, required: true },
  mode: { type: String, default: 'covers' },
  deletingId: { type: Number, default: null },
})

const emit = defineEmits(['edit', 'delete'])
const menuPrefix = useId()
const menus = new Map()

function setMenu(id, menu) {
  if (menu) menus.set(id, menu)
  else menus.delete(id)
}

function closeMenu(id) {
  menus.get(id)?.handleClose()
  document.getElementById(`${menuPrefix}-work-${id}`)?.focus()
}

function selectAction(action, item) {
  if (action === 'edit') emit('edit', item)
  if (action === 'delete') emit('delete', item)
}
</script>

<template>
  <ul class="collection" :class="{ 'collection-list': mode === 'list' }" aria-label="作品">
    <li v-for="item in items" :key="item.id" class="collection-item">
      <RouterLink class="work-link" :to="`/memories/${item.id}`">
        <span class="work-cover" aria-hidden="true">
          <img
            v-if="item.coverUrl"
            :key="item.coverUrl"
            :src="item.coverUrl"
            alt=""
            loading="lazy"
            decoding="async"
            @error="$event.target.hidden = true"
          />
          <span class="cover-placeholder">{{ memoryTypes[item.type]?.symbol || '◇' }}</span>
        </span>
        <span class="work-copy">
          <span class="work-title">{{ item.title }}</span>
          <span class="work-meta">
            <span>{{ memoryTypes[item.type]?.label || '其他' }}</span>
            <time v-if="mode === 'list' && item.discoverDate" :datetime="item.discoverDate">{{ item.discoverDate }}</time>
            <span v-if="item.favorite" class="work-favorite" role="img" aria-label="已标记喜欢" title="已标记喜欢">♥</span>
          </span>
        </span>
      </RouterLink>
      <el-dropdown :ref="menu => setMenu(item.id, menu)" trigger="click" placement="bottom-end" @command="selectAction($event, item)">
        <button
          :id="`${menuPrefix}-work-${item.id}`"
          type="button"
          class="work-action"
          :aria-label="`更多操作：${item.title}`"
          :disabled="deletingId === item.id"
          @keydown.esc.stop.prevent="closeMenu(item.id)"
        >
          <span aria-hidden="true">⋯</span>
        </button>
        <template #dropdown>
          <el-dropdown-menu @keydown.esc.stop.prevent="closeMenu(item.id)">
            <el-dropdown-item command="edit">编辑</el-dropdown-item>
            <el-dropdown-item command="delete" :disabled="deletingId !== null" class="delete-action">删除</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </li>
  </ul>
</template>

<style scoped>
.collection {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 128px), 1fr));
  gap: var(--space-6) var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.collection-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 32px;
  min-width: 0;
  position: relative;
}

.work-link {
  display: grid;
  grid-column: 1 / -1;
  min-width: 0;
  align-content: start;
  gap: var(--space-2);
  border-radius: var(--radius-sm);
}

.work-cover {
  display: grid;
  aspect-ratio: 3 / 4;
  min-width: 0;
  min-height: 0;
  place-items: center;
}

.work-cover > * { grid-area: 1 / 1; }

.work-cover img {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
}

.cover-placeholder {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  background: var(--color-sidebar);
  font: 2rem Georgia, serif;
}

.work-cover img:not([hidden]) + .cover-placeholder { display: none; }

.work-copy {
  display: grid;
  min-width: 0;
  align-content: center;
  padding-inline-end: 34px;
}

.work-title {
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.work-link:hover .work-title { text-decoration: underline; }

.work-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-2);
  align-items: center;
  color: var(--color-text-secondary);
  font-size: 12px;
}

.work-favorite { font-size: 11px; }

.collection-item > .el-dropdown {
  position: absolute;
  right: 0;
  bottom: 0;
}

.work-action {
  display: grid;
  width: 32px;
  height: 32px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font: 20px/1 sans-serif;
  cursor: pointer;
}

.work-action:hover { background: var(--color-interactive); }
.delete-action { color: var(--color-error); }

.collection-list {
  grid-template-columns: 1fr;
  gap: 0;
}

.collection-list .collection-item {
  align-items: center;
  border-bottom: 1px solid var(--color-divider);
}

.collection-list .work-link {
  grid-template-columns: 44px minmax(0, 1fr);
  align-items: center;
  gap: var(--space-3);
  padding-block: var(--space-2);
}

.collection-list .work-cover { height: 55px; aspect-ratio: auto; }
.collection-list .cover-placeholder { font-size: 1.3rem; }
.collection-list .el-dropdown { top: 50%; bottom: auto; transform: translateY(-50%); }
</style>
