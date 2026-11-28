<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../api/request'
import { memoryTypes } from '../memoryTypes'

const emit = defineEmits(['saved'])
const showForm = ref(false)
const form = ref(createEmptyForm())
const isEdit = computed(() => form.value.id != null)
const saving = ref(false)
const confirmingClose = ref(false)
const tags = ref([])
const baseline = ref('')
let tagsRequest
let coverRequest
const coverInput = ref(null)
const uploadingCover = ref(false)
const coverFeedback = ref(null)
const failedCoverPreview = ref('')
const coverPreview = computed(() => form.value.coverUrl.trim())
const coverMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxCoverBytes = 5 * 1024 * 1024

async function open(record) {
    if (showForm.value || saving.value || confirmingClose.value) return
    resetCoverUpload()
    form.value = record ? {
        id: record.id,
        title: record.title ?? '',
        feeling: record.feeling ?? '',
        type: record.type ?? '',
        favorite: record.favorite ?? false,
        discoverDate: record.discoverDate ?? '',
        coverUrl: record.coverUrl ?? '',
        tags: (record.tags ?? []).map(tag => tag.name),
    } : createEmptyForm()
    baseline.value = JSON.stringify(form.value)
    tags.value = []
    showForm.value = true

    tagsRequest?.abort()
    const controller = new AbortController()
    tagsRequest = controller
    try {
        const { data } = await request.get('/tags', { signal: controller.signal })
        if (tagsRequest === controller && !controller.signal.aborted) tags.value = data
    } catch {
        if (!controller.signal.aborted) ElMessage.error('标签加载失败，仍可手动输入标签')
    } finally {
        if (tagsRequest === controller) tagsRequest = undefined
    }
}

function closeDrawer(done) {
    resetCoverUpload()
    tagsRequest?.abort()
    if (done) done()
    else showForm.value = false
}

async function requestClose(done) {
    if (saving.value || confirmingClose.value) return
    if (!uploadingCover.value && JSON.stringify(form.value) === baseline.value) {
        closeDrawer(done)
        return
    }

    confirmingClose.value = true
    try {
        await ElMessageBox.confirm('放弃未保存的修改并关闭抽屉？', '未保存的记录', {
            confirmButtonText: '放弃修改',
            cancelButtonText: '继续编辑',
            type: 'warning',
        })
        closeDrawer(done)
    } catch {
        // Keep editing with the current draft.
    } finally {
        confirmingClose.value = false
    }
}

onBeforeUnmount(() => {
    resetCoverUpload()
    tagsRequest?.abort()
})


function createEmptyForm() {
    return {
        title: '',
        feeling: '',
        type: '',
        favorite: false,
        discoverDate: '',
        coverUrl: '',
        tags: []
    }
}
function resetCoverUpload() {
    coverRequest?.abort()
    coverRequest = undefined
    uploadingCover.value = false
    coverFeedback.value = null
    failedCoverPreview.value = ''
}

function setCoverUrl(value) {
    resetCoverUpload()
    form.value.coverUrl = value
}

function selectCover(event) {
    const input = event.target
    const files = Array.from(input.files)
    input.value = ''
    if (files.length) uploadCover(files)
}

async function uploadCover(files) {
    if (!showForm.value || saving.value || confirmingClose.value) return
    resetCoverUpload()

    if (files.length !== 1) {
        coverFeedback.value = { error: true, message: '请选择一张图片' }
        return
    }

    const [file] = files
    const knownExtension = /\.(jpe?g|png|webp)$/i.test(file.name)
    const unspecifiedType = !file.type || file.type === 'application/octet-stream'
    if (!coverMimeTypes.has(file.type) && !(unspecifiedType && knownExtension)) {
        coverFeedback.value = { error: true, message: '请选择 JPEG、PNG 或 WebP 图片' }
        return
    }
    if (file.size === 0 || file.size > maxCoverBytes) {
        coverFeedback.value = { error: true, message: file.size ? '图片不能超过 5 MB' : '图片文件为空' }
        return
    }

    const controller = new AbortController()
    coverRequest = controller
    uploadingCover.value = true
    const body = new FormData()
    body.append('file', file)

    try {
        const { data } = await request.post('/uploads/cover', body, {
            signal: controller.signal,
            timeout: 30000,
        })
        if (coverRequest !== controller || controller.signal.aborted) return
        if (typeof data?.coverUrl !== 'string' || !data.coverUrl.trim()) {
            throw new Error('Missing coverUrl')
        }
        form.value.coverUrl = data.coverUrl.trim()
        failedCoverPreview.value = ''
        coverFeedback.value = { error: false, message: '封面已上传' }
    } catch (error) {
        if (coverRequest !== controller || controller.signal.aborted) return
        const status = error.response?.status
        const message = status === 413 ? '图片超出上传限制' :
            status === 415 ? '服务器无法识别该图片，请换一张试试' :
            '封面上传失败，请重新选择图片或输入网络地址'
        coverFeedback.value = { error: true, message }
    } finally {
        if (coverRequest === controller) {
            coverRequest = undefined
            uploadingCover.value = false
        }
    }
}

async function handleSubmit() {
    if (!showForm.value || saving.value || uploadingCover.value || confirmingClose.value) return
    if (!form.value.title.trim()) {
        ElMessage.warning('请输入记录标题')
        return
    }

    if (!form.value.type) {
        ElMessage.warning('请选择记录类型')
        return
    }

    const submitData = {
        ...form.value,
        title: form.value.title.trim(),
        discoverDate: form.value.discoverDate || null,
        coverUrl: form.value.coverUrl.trim(),
        tags: [...new Set(form.value.tags.map(tag => tag.trim()).filter(Boolean))]
            .map(name => ({ name })),
    }

    saving.value = true
    try {
        if (isEdit.value) {
            const { data } = await request.put(`/memories/${form.value.id}`, submitData)
            if (!data?.id) {
                ElMessage.error('该记录已不存在')
                return
            }
        } else {
            await request.post('/memories', submitData)
        }

        ElMessage.success(isEdit.value ? '记录更新成功' : '记录添加成功')
        closeDrawer()
        emit('saved')
    } catch {
        ElMessage.error('保存失败，请检查后端服务或输入内容')
    } finally {
        saving.value = false
    }
}


defineExpose({ open })
</script>

<template>
  <el-drawer
    v-model="showForm"
    direction="rtl"
    append-to-body
    class="memory-drawer"
    size="min(100vw, 540px)"
    :title="isEdit ? '编辑记录' : '新增记录'"
    :show-close="!saving"
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    :before-close="requestClose"
  >
    <el-form label-position="top" class="memory-form" :disabled="saving || confirmingClose" @submit.prevent="handleSubmit">
        <el-form-item label="标题" required>
            <el-input
                v-model="form.title"
                placeholder="请输入标题"
                clearable
            />
        </el-form-item>

        <el-form-item label="类型" required>
            <el-select
                v-model="form.type"
                placeholder="请选择类型"
                style="width: 100%"
            >
                <el-option v-for="(type, code) in memoryTypes" :key="code" :label="type.label" :value="code" />
            </el-select>
        </el-form-item>

        <el-form-item label="接触日期">
            <el-date-picker
                v-model="form.discoverDate"
                type="date"
                placeholder="请选择接触日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
            />
        </el-form-item>


        <el-form-item label="封面">
            <div class="cover-editor">
                <div v-if="coverPreview" class="cover-preview">
                    <img
                        v-if="failedCoverPreview !== coverPreview"
                        :key="coverPreview"
                        :src="coverPreview"
                        alt="作品封面预览"
                        @error="failedCoverPreview = $event.target.getAttribute('src')"
                    />
                    <span v-else>封面暂时无法预览</span>
                </div>
                <div class="cover-drop-area" @dragover.prevent @drop.prevent="uploadCover($event.dataTransfer.files)">
                    <input ref="coverInput" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" hidden @change="selectCover" />
                    <el-button :disabled="saving" @click="coverInput?.click()">
                        {{ coverPreview || uploadingCover ? '更换图片' : '选择本地图片' }}
                    </el-button>
                    <span class="cover-hint">也可拖入一张 JPEG、PNG 或 WebP（最多 5 MB）</span>
                </div>
                <p v-if="uploadingCover" class="cover-status" role="status">正在上传封面…</p>
                <p
                    v-else-if="coverFeedback"
                    class="cover-status"
                    :class="{ 'cover-status-error': coverFeedback.error }"
                    :role="coverFeedback.error ? 'alert' : 'status'"
                >{{ coverFeedback.message }}</p>
                <div class="cover-url">
                    <el-input
                        :model-value="form.coverUrl"
                        :disabled="saving"
                        aria-label="封面图片地址"
                        placeholder="或输入图片 URL（可选）"
                        clearable
                        @update:model-value="setCoverUrl"
                    />
                    <el-button v-if="coverPreview || uploadingCover" :disabled="saving" @click="setCoverUrl('')">
                        {{ coverPreview ? '移除封面' : '取消上传' }}
                    </el-button>
                </div>
            </div>
        </el-form-item>


        <el-form-item label="喜欢这条记录吗？">
            <el-switch v-model="form.favorite" />
        </el-form-item>

        <el-form-item label="感受与想法">
            <el-input
                v-model="form.feeling"
                type="textarea"
                :rows="4"
                placeholder="记录值得再次回味的原因……"
                maxlength="1000"
                show-word-limit
            />
        </el-form-item>
        <el-form-item label="标签">
            <el-select
                v-model="form.tags"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入标签"
                style="width: 100%"
            >
                <el-option
                v-for="tag in tags"
                :key="tag.id"
                :label="tag.name"
                :value="tag.name"
                />
            </el-select>
        </el-form-item>
        </el-form>

        <template #footer>
            <el-button :disabled="saving || confirmingClose" @click="requestClose()">取消</el-button>
            <el-button type="primary" :loading="saving" :disabled="uploadingCover || confirmingClose" @click="handleSubmit">保存</el-button>
        </template>
  </el-drawer>
</template>

<style scoped>
:global(.memory-drawer .el-drawer__header) {
  margin-bottom: 0;
  border-bottom: 1px solid var(--color-divider);
  padding-block: var(--space-4);
}

:global(.memory-drawer .el-drawer__body) {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

:global(.memory-drawer .el-drawer__footer) {
  flex-shrink: 0;
  border-top: 1px solid var(--color-divider);
  padding-block: var(--space-3);
  padding-bottom: max(var(--space-3), env(safe-area-inset-bottom));
}

.cover-editor {
  display: grid;
  width: 100%;
  gap: 8px;
}

.cover-preview {
  display: grid;
  place-items: center;
  min-height: 84px;
  padding: 8px;
  border-radius: 6px;
  background: var(--color-sidebar);
  color: var(--color-text-secondary);
}

.cover-preview img {
  max-width: 100%;
  max-height: 120px;
  object-fit: contain;
}

.cover-drop-area {
  display: grid;
  justify-items: center;
  padding: 10px;
  border: 1px dashed var(--color-divider);
  border-radius: 6px;
  background: var(--color-sidebar);
}

.cover-hint,
.cover-status {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.cover-hint { margin-top: 6px; }
.cover-status-error { color: var(--color-error); }

.cover-url {
  display: flex;
  gap: 8px;
}
</style>
