# 联盟对局助手 4.1.2

海克斯大乱斗与云顶之弈 S19 的静态双模式站点。网页免费访问，无需登录。源码和构建说明留在私有仓库，只有 `dist/` 用于公开托管。发布前请核对下方的权益说明。

## 构建和验证

使用 Node.js `22.22.0` 和随附的 npm。首次安装从 npm 公共注册表按锁文件安装依赖。之后的构建和测试不需要联网、游戏客户端、额外下载或密钥。

```sh
npm ci
npm run build
npm run preview
```

根构建先运行 `npm test`，再分别编译 `aram/` 和 `tft/`，检查发布文件、图片引用、模型摘要、WASM 与 Pages 体积限制。预览只监听临时回环端口，模拟本项目使用的目录重定向和响应头。请用它输出的 HTTP 地址打开。退出用 Ctrl+C。

## Cloudflare Pages

通过 [GitHub 原生集成](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/) 连接本仓库。维持仓库私有，只给集成所需的仓库访问权。无需另建 Actions、Functions、数据库或部署密钥。

| 设置 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 框架预设 | None |
| 根目录 | 留空（仓库根） |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| 构建环境 | v3，保留自动安装依赖，由 `.node-version` 指定 Node.js 22.22.0 |

挂载在 HTTPS 域名的根路径。两套应用分别使用根目录与 `/tft/` 下的入口，站内路径保留在 hash。Pages 会把 `/tft/index.html` 规范化到 `/tft/`，不要增加全站回退或反向重定向。根 `404.html` 避免资源缺失时误返回首页。带内容哈希的脚本和样式长期缓存，入口、统计和模型重新验证。保持 `_headers` 生效，避免另加整站缓存或脚本注入。

更新时替换两端 `public/` 内对应的已脱敏 JSON 与引用图片，复核署名、日期、版本和测试断言。运行构建，检查暂存清单，再将通过验收的提交推送到生产分支。接入后，生产分支推送会触发部署。上线后核对提交号，实际打开下列链接并刷新，检查控制台和资源响应。

- `/#/heroes` 与 `/#/hero/157` 可选卡、查出装、切换模式及返回最近英雄。
- `/tft/#/comps`、`/tft/#/comps/21` 与旧链接 `/tft/index.html#/comps/21` 应进入相应列表或详情。当前有 49 套可用阵容、261 个阶段和 224 组配装。
- 在安全上下文用合成窗口和自制测试图核验截图识别、拒绝授权、停止共享及切换模式。模型由同源模块 Worker 执行。WASM 应为 `application/wasm`，模块应为 JavaScript 类型。

## 数据、隐私与权益

- 页面只读取本站静态资源。关闭共享后不再处理视频。选择窗口时能看到整个获准共享的窗口，请避开私人信息。音频、账号和客户端接口不参与识别。截图和视频帧在浏览器内存处理，不上传。托管服务仍可见访问 IP 和所请求的静态资源路径。站点收藏、最近记录和选卡存放在该浏览器内，本机与线上按协议、域名、端口隔离，不互相同步。分享链接可包含你选中的构筑。
- 英雄、强化与出装样本来自 [czgreat / AramHex](https://github.com/czgreat/aramhex-data)，按 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 作非商业使用。本站换算比例、分拆样本、关联图标并计算差值和规则分。分轮、双卡与装备关联另据 [Veyra Assist 公开聚合数字](https://veyra-assist.com/#/heroes)，仅含整理后的数值与编号，未确认单独的再分发许可。
- 云顶资料按 19.1C 快照展示。资料参考 Data Dragon、国服游戏资料、LUM.GG、OP.GG 和 DataTFT。攻略与配图权利归各自作者。版本、地区、评级口径与样本限制见页面「数据说明」。保留作者权益，公开前由站点负责人核对相关再使用权限。
- 游戏资料与美术经 [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) 与 [CommunityDragon](https://www.communitydragon.org/) 等整理，归 Riot Games 等权利人所有。本项目为非商业玩家作品，未获 Riot Games 或腾讯背书。请按 [Riot 开发者政策](https://developer.riotgames.com/policies/general) 核实产品登记、审核及适用范围，并遵守[玩家作品政策](https://www.riotgames.com/en/legal)。
- [本地识别资源说明](aram/public/recognition/NOTICE.txt) 包含 PaddleOCR、RapidOCR、ONNX Runtime Web 的归属、许可证、模型摘要及核对链接。前端开源依赖许可随构建输出到 `/licenses.txt`。
