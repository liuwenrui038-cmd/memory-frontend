# Memory 前端

Memory 是一个个人作品档案。集中收藏书籍、电影、电视剧、音乐、播客、视频、文章、脱口秀和辩论，并通过发现日期和标签回看。

[后端仓库、架构与 API](https://github.com/liuwenrui038-cmd/memory-project)

## 界面预览

以下截图来自独立的 `test-data` 环境。作品、标签和感想均为演示数据，封面由脚本生成。

![全部作品的封面视图、搜索与类型导航](docs/screenshots/collection.webp)

| 新增记录 | 月历与每日详情 | 标签档案室 |
| --- | --- | --- |
| ![录入抽屉的封面和标签字段](docs/screenshots/editor.webp) | ![2026 年 11 月 12 日的月历与 10 条记录](docs/screenshots/calendar.webp) | ![标签主题的封面预览与作品计数](docs/screenshots/tags.webp) |

## 功能状态

| 状态 | 功能 |
| --- | --- |
| 已实现 | 全部作品的封面与列表视图，标题搜索、类型、喜欢和标签筛选，日期范围、排序和前端分页 |
| 已实现 | 全局抽屉新增与编辑，封面上传、外链、预览与移除，作品详情和删除 |
| 已实现 | 按发现日期查看时间线和月历，使用标签管理与主题合集组织作品 |
| 部分实现 | Open Library 书籍候选检索目前仅有后端 API，录入抽屉尚未接入 |
| 候选规划 | 在录入抽屉中评估书籍候选填充，按实际数据量评估列表查询与加载方式 |

## 本地演示

1. 按[后端快速开始](https://github.com/liuwenrui038-cmd/memory-project#快速开始)启动 `test-data` Profile，准备演示数据。默认演示 API 是 `http://localhost:8081/api`。
2. 准备 Node.js `^22.18.0` 或 `>=24.12.0`。在前端仓库根目录执行：

   ```powershell
   npm.cmd ci
   Copy-Item .env.example .env.local
   npm.cmd run dev -- --host localhost --port 5173 --strictPort
   ```

3. 打开 `http://localhost:5173`。如果端口被占用，先确认占用进程，使用空闲的 `5173` 启动本项目。后端开发跨域来源允许 `http://localhost:5173`。

macOS/Linux 使用 `npm` 和 `cp .env.example .env.local`。切回个人环境时，将本地 API 地址设为 `http://localhost:8080/api`，启动普通后端并重启 Vite。前端只配置 API 地址。

## 展示路径

1. 在「全部作品」切换封面和列表视图，按类型或标签筛选。
2. 打开「新增记录」抽屉，选择封面和标签，录入一条演示作品。
3. 在「月历」跳转至 2026 年 11 月，选择 12 日查看同日的 10 条种子记录。进入「时间线」查看按发现日期组织的记录。
4. 在「标签档案室」打开主题合集，再进入作品详情。需要测试编辑、删除和标签管理时，使用本次新增的演示作品和标签。

## 技术栈与检查

Vue 3、Vue Router、Vite、Element Plus、Axios。页面位于 `src/views/`，共享录入和列表组件位于 `src/components/`，API 地址集中在 `src/api/request.js`。

```powershell
npm.cmd run build
npm.cmd exec -- eslint src
npm.cmd exec -- oxlint .
```

项目的 `npm run lint` 会自动修复文件。上面的检查命令适合在演示验收前使用。浏览器冒烟检查覆盖全部作品、录入抽屉、月历、时间线、标签档案室和作品详情。上传与作品、标签写入通过真实 API 另行验证。
