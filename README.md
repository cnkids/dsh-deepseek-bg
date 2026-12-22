# @cnkids/dsh-deepseek-bg

DeepSeek Harness（DSH）官网风格皮肤插件：**极光背景 + 粒子鲸鱼 + 星座网格**，以及**侧边栏 / 输入框 / 消息气泡 / 代码块**的玻璃拟态材质。纯客户端插件，不需要修改 DSH 构建文件。

## 效果

- **深色主题**：深蓝流体极光 + 白色加色粒子鲸鱼/星座 + 深色半透明玻璃（官方 ds-glass 令牌）。
- **浅色主题**：浅蓝粒子极光 + 柔化的蓝色透明粒子鲸鱼/星座 + 浅色半透明玻璃；鲸鱼透明度压到约三分之一并调浅为背景，对话区叠一层淡白幕布，正文和工具输出保持清晰可读；文字、图标与控件沿用官方浅色令牌。
- 主题切换实时生效，鲸鱼配色与混合方式随主题一起切换。
- 🐋 中央粒子化鲸鱼：光线跟随鼠标、粒子随光点亮、入场组装动画；深色为白色加色粒子，浅色为蓝色透明粒子。
- 🧊 侧边栏、底部输入框、消息气泡、代码块：半透明磨砂玻璃（blur 12px）。
- 支持 `prefers-reduced-motion`（单帧静态）；无 WebGL2 时自动跳过鲸鱼，其余背景与玻璃仍正常显示。

## 安装

环境要求：Node.js ≥ 20，已安装可用的 DeepSeek Harness（DSH 桌面端或 `dsh --profile web`）。

### 从 npm 安装（推荐）

```bash
dsh plugin --profile web add @cnkids/dsh-deepseek-bg
```

如果当前 npm 镜像还没同步该包，可临时指定官方源：

```bash
dsh plugin --profile web add @cnkids/dsh-deepseek-bg --registry=https://registry.npmjs.org/
```

### 从 GitHub 或本地源码安装

```bash
dsh plugin --profile web add github:cnkids/dsh-deepseek-bg
# 或本地路径
dsh plugin --profile web add link:/path/to/dsh-deepseek-bg
```

`dsh plugin` 会自动把包装进 profile 依赖并登记到 `dsh.profile.bundles`。安装完成后重启 `dsh --profile web` 或桌面端即可看到效果；之后切换主题实时生效。

### 手动配置（可选）

如果不是通过 `dsh plugin add` 安装，编辑 `~/.dsh/profiles/web/package.json`：

```json
{
  "dependencies": {
    "@cnkids/dsh-deepseek-bg": "0.1.0"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "@cnkids/dsh-deepseek-bg"
      ]
    }
  }
}
```

然后在 profile 目录执行 `npm install`（或 `pnpm install`），重启 DSH。

## 卸载

```bash
dsh plugin --profile web remove @cnkids/dsh-deepseek-bg
```

重启 DSH 后皮肤即移除。

## 验证与排查

- 在浏览器控制台执行：

  ```js
  document.getElementById('dsh-ds-bg')?.dataset.version
  ```

  返回值应与 `package.json` 的 `version` 一致（当前为 `0.1.0`）；返回 `undefined` 说明插件未加载。
- 调试参数：页面 URL 加 `?dshtest=1` 可显示诊断面板，`?nowhale` 可临时关闭鲸鱼。
- 玻璃材质选择器基于当前 DSH Web 构建中的语义属性与 CSS Module 后缀；如果未来 DSH 大改 DOM，可能出现背景生效但玻璃未生效，需要更新 `lib/client.js` 中的选择器。
- 主题切换后如仍有旧的样式残留，刷新一次页面即可。

## 开发

```bash
npm test          # 运行单元测试（零运行时依赖，不需要安装依赖）
npm run check     # 语法检查
npm pack --dry-run  # 查看将要发布的文件
```

目录结构：

```
lib/index.js       宿主入口（空实现，纯客户端插件）
lib/client.js      浏览器端入口：CSS、WebGL/2D 引擎、主题检测与切换
cordis.patch.yml   DSH bundle patch：注册插件行
test/*.test.mjs    包结构、契约与主题运行时冒烟测试
```

修改 `lib/client.js` 后请同步更新 `package.json` 的版本与 `container.dataset.version`，测试会校验两者一致。

## 许可

[MIT](./LICENSE)
