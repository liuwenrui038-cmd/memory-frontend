# Memory 前端

Memory 是个人作品档案，支持书籍、电影、电视剧、音乐、播客、视频、文章、脱口秀和辩论。前端以 Vue 3、Vite、Vue Router、Element Plus 和 Axios 实现。

## 页面与交互

- **全部作品**支持封面与列表视图、标题搜索、九种类型导航、喜欢与标签筛选、日期范围、排序和分页。
- **全局录入抽屉**用于新增和编辑，支持封面上传、网络地址、预览、替换和移除。保存后当前页面会重新获取相关数据。
- **时间线和月历**按发现日期浏览记录。月历支持年月跳转、封面叠放及每日作品详情，按可用宽度切换滚动布局。
- **标签档案室**提供主题封面预览、标签搜索和管理。主题使用稳定的 `/tags/:id` 链接，可按作品类型筛选并切换视图。
- **作品详情**展示封面、类型、发现日期、喜欢状态、标签和个人感想。

## 本地运行

使用项目要求的 Node.js 版本（`^22.18.0` 或 `>=24.12.0`）。在前端目录安装依赖并启动：

```powershell
npm.cmd ci
npm.cmd run dev
```

页面默认使用 `http://localhost:5173`，请求指向 `http://localhost:8080/api`。先在后端以默认 Profile 启动个人环境。

## 切换至测试环境

先启动后端的 `test-data` Profile，确认 `8081` 使用的是独立的 `memory_test` 库。在前端目录重新启动 Vite：

```powershell
$env:VITE_MEMORY_API_BASE_URL = 'http://localhost:8081/api'
npm.cmd run dev
```

已有测试集包含 150 条作品、25 个标签和 135 张本地模拟封面。验收月历时，可查看 **2026 年 11 月 12 日**的 10 条记录和 **2026 年 10 月**的空月份。返回个人环境时，移除 `VITE_MEMORY_API_BASE_URL` 并重启 Vite。前端环境变量只需配置 API 地址，数据库密码由后端配置。

## 构建与检查

```powershell
npm.cmd run build
npm.cmd exec -- eslint src
```

项目原有的 `npm run lint` 会自动修复文件。只检查时可使用上面的 ESLint 命令。
