# 在 DSH 工具卡片中接入官方「查看」按钮

适用于已在 `tool.call.toolview` 注册自定义卡片的插件。以下接入方式基于 DSH Desktop `0.3.0-rc.1` 的 Web 客户端，采用官方「搜索文件内容」卡片下方的按钮布局。

**最小改动只有三处**。从 DSH 客户端模块取出 `InspectButton`，在卡片根节点加 `data-inspect-scope`，在展开内容末尾将当前卡片的 `inspect` 传给按钮。工具的参数、返回值、`presentationMeta`、Host 路由都可以保持原样。

## 给其他 Agent 的任务说明

下面这段可以连同本文一起发给负责另一个插件的 Agent。

> 找到项目里注册到 `tool.call.toolview` 的自定义卡片和它们共用的外壳。按本指南复用 DSH 官方 `InspectButton`，中文「查看」、英文「Inspect」。保留现有标题、内容、折叠行为和业务按钮。把 `data-inspect-scope` 放到每张卡片自己的根元素上。只在展开且宿主提供 `inspect` 时，在结果区下方左对齐显示一个按钮。点击应定位到当前这次调用，不能折叠卡片、重跑工具或打开文件。删除原有重复入口。兼容旧宿主，补充中英文、缺少回调、键盘操作和多调用定位测试。完成后报告实际验证环境和未覆盖项。

## 官方接口

| 名称 | 来源与用途 |
| --- | --- |
| `InspectButton` | `@deepseek-ai/dsh-client-ui-primitives/client` 的具名导出。组件自带代码图标、圆角边框、主题和显示规则。 |
| `props.inspect?: () => void` | DSH 传给本次工具视图的回调。宿主已经把它绑定到当前 `callId`，调用后定位到对应的执行记录。 |
| `label` | 按钮文案。官方工具行使用 `row.inspect`，自定义插件应使用自己的语言字典。 |
| `onClick` | 直接传入 `inspect` 函数引用。渲染时写成 `inspect()` 会立即触发跳转。 |
| `className?` | 可选布局类。按官方搜索卡片的布局接入时可以省略。 |
| `data-inspect-scope` | 官方 CSS 依赖的祖先属性。放在单张卡片的最外层，让标题、正文、按钮都在同一悬停区域内。 |

## 接入已有的 client.js

以下示例可以粘贴到 `window.__ModuleLoader__.load({ factory: require => { … } })` 的 **factory 内部**。如果已有 `React` 和 `h` 就沿用已有声明。这里的 `require` 由 DSH 客户端提供，不能放进 Node 端的 `index.js`。

```js
const React = require('react');
const h = React.createElement;

let InspectButton;
try {
  InspectButton = require('@deepseek-ai/dsh-client-ui-primitives/client').InspectButton;
} catch {
  // 允许没有这个客户端模块的旧版 DSH 继续渲染。
}

function InspectFallback({ label, onClick }) {
  return h('button', {
    type: 'button', className: 'mytool-inspect-fallback', onClick
  }, h('svg', {
    width: 12, height: 12, viewBox: '0 0 16 16',
    fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true
  }, h('path', {
    d: 'M5 4.5 1.5 8 5 11.5 M11 4.5 14.5 8 11 11.5 M9.4 3.5 6.6 12.5'
  })), label);
}
InspectButton ??= InspectFallback;

// row 是已有的折叠标题，body 是已有的结果内容。
// open 沿用卡片现有的展开条件，inspect 来自当前工具的 props。
function ToolFrame({ row, body, open, inspect, label }) {
  return h('div', { className: 'mytool-card', 'data-inspect-scope': '' },
    row,
    open && h('div', { className: 'mytool-body' },
      body,
      typeof inspect === 'function' && h(InspectButton, {
        label,
        onClick: inspect
      })
    )
  );
}
```

如果项目已有共享外壳，只合并 `ToolFrame` 中的根属性和按钮位置，避免多包一层卡片。保留原有根节点的 `className`、事件和其他属性。官方组件和折叠标题分处两个分支，点击「查看」不会经过标题的 `onClick`。

在现有视图的返回位置使用下面的调用方式。将 `row`、`body`、`open` 替换为项目中的对应变量。若卡片已经调用了 `useDisclosure()`，直接复用其状态。

```js
return h(ToolFrame, {
  row,
  body,
  open,
  inspect: props.inspect,
  label: t('inspect')
});
```

为插件已有的 `zh` 和 `en` 字典各追加一个键。示例中的 `t` 是绑定到插件自身命名空间的翻译函数。

```json
{
  "zh": { "inspect": "查看" },
  "en": { "inspect": "Inspect" }
}
```

把以下 CSS 合入插件已有的样式表。将 `mytool-` 换成插件自己的前缀。官方按钮只需要外层纵向布局，其余规则仅用于旧客户端缺少组件时的备用按钮。

```css
.mytool-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.mytool-inspect-fallback {
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 4px;
  margin: 4px 0 2px 4px;
  padding: 2px 8px;
  border: .5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l1));
  border-radius: 999px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-base);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  transition: opacity 100ms ease;
}
@media (hover: hover) {
  .mytool-card[data-inspect-scope]:not(:hover) .mytool-inspect-fallback:not(:focus-visible) {
    opacity: 0;
  }
  .mytool-inspect-fallback:hover {
    background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-bg-layer-2));
    color: var(--dsw-alias-label-primary);
  }
}
.mytool-inspect-fallback:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .mytool-inspect-fallback { transition: none; }
}
```

## 使用 JSX 的项目

已能从 DSH 宿主解析客户端模块且目标版本提供此组件时，可以直接使用具名导入。保留宿主提供的 React 和 UI 组件，避免打包第二份 React。需要兼容缺少导出的旧客户端时，沿用上面的可选加载方案。

```jsx
import { InspectButton } from '@deepseek-ai/dsh-client-ui-primitives/client';

export function ToolFrame({ row, body, open, inspect, t }) {
  return (
    <div className="mytool-card" data-inspect-scope="">
      {row}
      {open && (
        <div className="mytool-body">
          {body}
          {typeof inspect === 'function' && (
            <InspectButton label={t('inspect')} onClick={inspect} />
          )}
        </div>
      )}
    </div>
  );
}
```

## 验收与排查

| 操作 | 预期结果 | 异常时优先检查 |
| --- | --- | --- |
| 展开后把鼠标移到标题或结果上 | 左下方显示带代码图标的「查看」 | 根节点是否带 `data-inspect-scope`，外壳是否漏传 `inspect` |
| 从正文移动到按钮，再移出整张卡 | 按钮可点击，移出后淡出，正文高度不跳动 | 按钮是否在根节点内，是否被滚动容器裁切，是否错误使用 `display:none` |
| 两次调用同一个工具，依次查看 | 每次都定位到各自的调用，只触发一次 | 是否复用了上一次调用的闭包，或按工具名缓存了回调 |
| 使用 Tab 聚焦，按 Enter 或空格 | 按钮可见并触发查看，卡片保持展开 | 有没有把按钮嵌进另一个按钮，或者在卡片根节点监听折叠事件 |
| 触屏或无悬停设备 | 展开后按钮直接可见 | 插件是否添加了覆盖官方样式的全局按钮规则 |
| 折叠卡片，或传入 `inspect: undefined` | 无按钮、无空白操作栏 | 是否用无操作函数代替了缺失回调 |
| 只有原生按钮没有图标或样式 | 检查宿主图标资源和客户端样式加载 | 不依赖构建产生的 CSS 哈希类名，不复制宿主的 SVG sprite ID |

**检查范围**　Headless 会话只能证明工具执行成功。要验收查看跳转，需要在 DSH Web 或 Desktop 的会话中实际点击。对本项目执行 `npm test` 会覆盖两张卡片的原生组件接入、标签、回调和旧版降级。跨项目复用时可参照 [渲染测试](../scripts/render-smoke.mjs) 中对 `host-inspect` 的断言。

## 核对源码的位置

以下路径相对于 DSH 安装包内对应的 `@deepseek-ai` 模块。宿主升级后可以用这些文件检查接口变化。

- `dsh-client-ui-tool/src/client/tool/ToolCallTree.tsx` 将当前调用 ID 绑定到 `inspect`。
- `dsh-client-ui-tool/src/client/tool/components/ToolRow.tsx` 定义悬停范围、按钮位置和显示条件。
- `dsh-client-ui-primitives/src/client/InspectButton.tsx` 及同目录 `InspectButton.module.css` 定义组件与交互样式。
- 本插件的 [client.js](../client.js) 中，`CardShell` 是搜索卡和状态卡共用的接入位置，`InspectFallback` 仅在缺少官方组件时使用。
