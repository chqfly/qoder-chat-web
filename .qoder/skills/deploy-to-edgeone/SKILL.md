---
name: deploy-to-edgeone
description: 将当前项目构建产物部署到 TencentEdgeOne Pages。当用户提到"部署项目"、"deploy"、"发布到 EdgeOne"、"上线"时使用此 skill。调用 mcp_TencentEdgeOneedgeon_deploy_folder_or_zip 工具完成部署，并返回部署 URL 和控制台链接。
---

# Deploy to EdgeOne Pages

## 部署流程

1. 每次部署前必须先执行构建：`npm run build`，确保部署的是最新版本
2. 调用 `mcp_TencentEdgeOneedgeon_deploy_folder_or_zip` 工具，传入 `dist` 目录的**绝对路径**
3. 部署成功后，向用户展示：
   - 访问链接（url）
   - 控制台链接（consoleUrl）
   - 项目名称（projectName）

## 示例

```
mcp_TencentEdgeOneedgeon_deploy_folder_or_zip({
  builtFolderPath: "/absolute/path/to/project/dist"
})
```

## 注意事项

- `builtFolderPath` 必须是绝对路径，不能使用相对路径
- 部署成功后返回的 url 可能是临时链接，提示用户在控制台查看永久域名
