# orbit-impact-lab

**引力场 · 天体撞击模拟器 / Orbit Impact Lab**

[中文](#关于我) · [English](#english) · [Issues](https://github.com/usercat-a/orbit-impact-lab/issues) · [Pull requests](https://github.com/usercat-a/orbit-impact-lab/pulls)

[直接打开模拟器](https://orbit-lab-52.a1016756845.chatgpt.site) · [下载源码和离线版](https://github.com/usercat-a/orbit-impact-lab/archive/refs/heads/main.zip) · [MIT 许可证](LICENSE)

用鼠标或触摸屏搭建一个星系。给一颗月球设定初速，观察它掠过、坠入或撞碎另一颗星球。程序在浏览器本地运行，Rust 负责物理计算，TypeScript 负责交互、Canvas 绘制和 Web Audio 音效。

![两颗木星在相互引力作用下发生潮汐形变](preview.png)

## 关于我

大家好！我是一名来自中国的 10 岁小学生，也是一名 AI 游戏创作者。我平时喜欢编程，喜欢研究星球和其他天体，也喜欢探索天文学里的各种问题。

## 我是怎么做出《引力场》的

### 先给我一片空白的宇宙

我一开始只想试一件事：如果我可以随便放一颗星球，再朝它发射一艘飞船，引力会把飞船带到哪里？

第一版打开时，地球、月球和卫星都已经在动了。我想，第一颗星球应该让玩家自己选。于是我把开场改成一片空白的星空，又把「放置」和「发射」分成两个按钮。后来我发现，用手拖两次，很难让月球飞得一样快。所以我又加了初速输入框。现在我能让月球从同一个地方出发，一次用 8 km/s，一次用 12 km/s，看看它们走的路线有什么不同。

### 撞出来的碎片，能不能也变成星球？

最早的碰撞会溅出火花，过一会儿就消失了。我舍不得那些碎片。我想让它们继续飞，互相吸引，甚至再撞到别的星球上。

于是，游戏里有了「碎星」。它们有自己的质量和速度。第一次看到月球撞击火星只产生了 3 颗碎星，我觉得太少了，就提出让碎星的数量跟撞击动能有关。改完以后，在一次速度为 10.46 km/s 的测试里，同样是月球撞火星，这次飞出了 75 颗碎星。

### 撞完以后，星球怎么还是圆的？

我想让人一眼就能看出一颗星球被撞过哪里。我们先加了会发光的岩浆裂缝，等岩浆冷下来，地表还留着黑色的裂纹。接着，我又想让星球的边缘真的凹进去。要是一直往同一个地方撞，能不能把它打成两半？

后来的一次测试里，地球被连续撞了 6 次，分成了两块。再撞其中一块 5 次，画面里就有了 3 个独立的天体。这是那次实验的结果。换一种星球、速度或方向，结果也会变。

### 还没撞上，也会变形吗？

这个问题让我想到了引力。现在，打开「双木星」演示，你会看到两颗木星一边绕着彼此运动，一边朝对方的方向伸长。你还可以把「潮汐形变倍率」调到 0，观察它们怎样慢慢变圆。

我也给想象力留了一个地方。在「虚构天体」里，你可以放一个会吞噬星球的微型黑洞，再放一个会把东西推开的白洞，看看夹在中间的小行星往哪儿飞。

### 我和 AI 怎么合作

我负责提出问题、决定玩法，也会看着做出来的效果说出哪里还不够。AI 帮我把想法写成代码，再用模拟场景检查结果。比如，我先说「碎屑太少了」，后来又想到了更具体的规则——撞击动能越大，飞出来的碎星就应该越多。这个游戏就是这样，一边问，一边试，一点点长出来的。

## 第一次体验

1. 在空场景中打开「模拟设置与操作说明」，点「双木星」。观察两颗行星的长轴如何随轨道方向转动。
2. 点「清空」，切换到「放置」，在画面中心放一颗地球。
3. 切换到「发射」，选月球，输入初速 `8` km/s。从地球外侧朝地球中心拖动后松开。撞击后可暂停查看碎星、冲击坑和熔岩裂缝。
4. 沿同一直径反复撞击。断裂进度达到 100% 后，两块残体会独立运动，还能再次断裂。

| 操作 | 效果 |
| --- | --- |
| 放置 | 在目标位置创建零初速度物体 |
| 发射 | 拖动决定方向。初速留空时由拖动长度和物体倍率决定，填入数值时按 km/s 发射 |
| 空格、时间下拉框 | 暂停或继续，调节模拟时间倍率 |
| 右键拖动、滚轮 | 平移和缩放。触屏可用双指操作 |
| ◎ | 将全部物体纳入视野 |
| 模拟设置 | 调节引力、碎星引力和潮汐形变，开关轨迹、名称与自动发射 |

物体库包括 52 种预设，覆盖太阳系、系外行星、恒星、黑洞、虚构天体和人造物体。天体质量用地球质量表示，半径用千米表示。人造物体分别使用千克和米。可自定义颜色、质量和半径。刷新页面会清空场景。

## 离线运行与开发

下载项目并解压，在现代浏览器中打开 [index.html](index.html)。这个单文件已包含 WebAssembly、界面和程序生成的素材，无需本地服务器。

重新构建需要稳定版 Rust、Cargo、rustup 和 Node.js 24。请在项目根目录执行以下命令。

```sh
rustup target add wasm32-unknown-unknown
node build.mjs
node --test physics.mjs
```

构建脚本调用 Cargo，再用 Node.js 去除可擦除的 TypeScript 类型，生成 `index.html`。构建与运行都不需要第三方运行库。可用以下命令单独检查类型和 Rust 代码。

```sh
npx --yes --package typescript@5.9.3 tsc --noEmit
cargo check --locked --target wasm32-unknown-unknown
```

测试直接加载成品中内嵌的 Wasm，覆盖匀速运动、碰撞守恒、连续断裂、潮汐恢复、黑洞吞噬和自动发射。部署时可将 `index.html` 放到静态站点根目录。

## 代码结构

| 文件 | 职责 |
| --- | --- |
| `lib.rs`、`bridge.rs` | 世界状态、单位换算和 Wasm 接口 |
| `dynamics.rs` | 多体引力、时间步长、潮汐与轨迹预览 |
| `collision.rs`、`fracture.rs` | 碰撞、碎星、极坐标轮廓和断裂 |
| `devices.rs` | 特殊人造天体的模拟行为 |
| `engine.ts` | 读取 Wasm 状态和事件，连接渲染器 |
| `app.ts`、`page.html` | 物体库、绘制、交互、音效和布局 |

## 穿过气层还是撞到核心？

空场景下，在「模拟设置与操作说明」选「穿过气层」或「撞击核心」。两个演示都用 1 倍引力、300 倍时间。金色虚线标出固态核。木星、土星、天王星、海王星和 GJ 1214 b 的气层只保留引力，没有阻力。核心半径统一设为外半径的 25%，这是游戏设定。

普通天体先接触、挤压、聚合，约 2.4 秒后才结算合并或断裂。暂停会冻结进度。挤压时双方沿撞击方向变扁，岩石表面出现凹痕。普通天体在进度达到 21%、42%、63% 时向两侧喷射碎星，数量随动能变化。三波喷射与最终撞击共用每次 32 颗、全场 64 颗的上限。断裂残体不会继续喷出新碎星。第三颗天体撞上挤压中的天体时会反弹并传递动量。碎星、飞行器、弹体和黑洞等仍按原有规则立即结算。

## 模型与限制

- 引力采用二维牛顿模型，按物体对计算。虚线预测暂时固定其他天体的位置，实际轨道会随系统演化改变。
- 潮汐用引力梯度估算，表面用 256 个方向采样。断裂质量按断面两侧的面积分配。为方便观察，分离速度设有下限，因此系统不保证机械能守恒。
- 碎星数量随相对撞击动能变化，每次最多新增 32 颗，最多同时模拟 64 颗碎星、24 块断裂残体和 48 枚微型弹体。火花不参与引力。物体较多时每帧计算量受限，实际时间倍率可能低于设置值。
- 星环、吸积盘和岩浆是视觉效果。小物体可能放大绘制。黑洞采用接触吞噬规则。虚构天体及特殊装置使用游戏规则。模拟器适合互动演示，不适用于真实天体轨道或撞击风险预测。

主要参数参考 [JPL 行星资料](https://ssd.jpl.nasa.gov/planets/phys_par.html)、[JPL 卫星资料](https://ssd.jpl.nasa.gov/sats/phys_par/) 和 [NASA 系外行星目录](https://science.nasa.gov/exoplanet-catalog/)。部分参数为取整值或示例值，外观为程序生成。

欢迎提交可复现的场景、问题报告和改进。修改物理逻辑后，请重新构建并运行测试，同时更新单文件版本。

## 参与开发

发现问题时，请[提交 Issue](https://github.com/usercat-a/orbit-impact-lab/issues/new)，说明浏览器、物体组合、初速度、时间倍率、重现步骤和预期结果。请勿上传含个人信息的截图。

欢迎 Fork 本仓库，在独立分支修改源码。构建并运行测试后，向 `main` [发起 Pull Request](https://github.com/usercat-a/orbit-impact-lab/compare)。请描述改动和验证方法。若修改了界面，可附上效果图。

---

## English

**Orbit Impact Lab** is a browser sandbox for building a small universe. Launch a moon, watch its path bend and see whether it flies past, falls into orbit or breaks another world apart.

[Play now](https://orbit-lab-52.a1016756845.chatgpt.site) · [Report an issue](https://github.com/usercat-a/orbit-impact-lab/issues/new) · [Open a pull request](https://github.com/usercat-a/orbit-impact-lab/compare) · [MIT license](LICENSE)

### About me

I'm a 10-year-old elementary school student from China. I love programming, studying planets and exploring astronomy. I also make games with AI.

### How I made the game

**Start with an empty sky.** My first question was simple. If I put a planet anywhere I wanted and launched a spacecraft, where would gravity take it? The first version opened with Earth, the Moon and a satellite already in motion. I wanted players to choose the first planet themselves. That led to an empty sky and two separate buttons for placing and launching objects. Later I added a speed field because it was hard to repeat the same drag twice. Now I can try 8 km/s and 12 km/s from the same place and compare the paths.

**What happens to the pieces?** The first collisions made sparks that quickly disappeared. I wanted those pieces to keep flying, attract each other and crash into other planets. When one early Moon–Mars collision left just three pieces, I asked for the number of fragments to depend on the impact energy. In a later test, the Moon hit Mars at 10.46 km/s and produced 75 fragments.

**Why is the planet still round?** First we added glowing lava cracks that cool into dark scars. Then I wanted the edge of the planet to cave in. Could I hit the same spot until the planet broke in two? In one test, Earth split after six impacts. Five more hits on one half gave us three independent bodies. Different masses, speeds and angles change the outcome.

**What if they never touch?** In the twin Jupiter demo, the two planets stretch toward each other as they orbit. Try setting the tidal multiplier to zero to watch them round out again. I also made room for imaginary worlds. Try placing a tiny black hole and a repulsive white hole on opposite sides of an asteroid.

I came up with questions and decided how the game should feel. AI helped me write code and test the results. Sometimes I only knew that something felt off, like seeing too few pieces after a crash. Trying it out helped me turn that feeling into a rule we could test.

### Quick start

The controls are in Chinese. Start with an empty scene and choose **模拟设置与操作说明 → 双木星** for the twin Jupiter demo. Choose **清空** to start over. Place Earth, switch to launch mode, select the Moon, enter 8 km/s and drag toward Earth from outside its surface.

| Control | Action |
| --- | --- |
| 放置 / 发射 | Place at rest or drag to launch. Leave speed blank for drag-based speed. |
| 平移 / 删除 | Pan or remove an object. Right-drag to pan, scroll to zoom, or use two fingers. |
| Space / ◎ | Pause or resume / fit all objects in view. |
| 模拟设置与操作说明 | Adjust gravity and tides, toggle names, tracks and automatic fire. |

The library has 52 presets. Natural objects use Earth masses and kilometres. Artificial objects use kilograms and metres. Reloading resets the scene.

### Build, test and contribute

Open [index.html](index.html) locally after downloading the repository. Everything needed to run is embedded. To rebuild, install stable Rust with rustup and Node.js 24, then run these commands from the repository root.

```sh
rustup target add wasm32-unknown-unknown
node build.mjs
node --test physics.mjs
npx --yes --package typescript@5.9.3 tsc --noEmit
```

Rust owns the simulation. See `dynamics.rs` for gravity and tides, `collision.rs` and `fracture.rs` for impacts and splitting, and `devices.rs` for fictional machines. The WebAssembly interface connects `bridge.rs` with `engine.ts`. The interface, graphics and sound live in `app.ts` and `page.html`. The tests load the compiled WebAssembly directly from the built page.

To report a bug, include the browser, objects, speeds, time scale, steps and expected result. To contribute, fork this project, create a branch, change the source, rebuild, run the tests and open a pull request against `main`. Include the updated standalone page and explain how you tested the change.

### Model limits

From an empty scene, choose **穿过气层** (flyby) or **撞击核心** (core impact) under **模拟设置与操作说明**. Both demos set gravity to 1× and time to 300×. Jupiter, Saturn, Uranus, Neptune and GJ 1214 b have a permeable envelope with gravity and no drag. The gold dashed circle marks a fictional solid core at 25% of the outer radius.

Ordinary bodies make contact, compress and converge over about 2.4 seconds of play before merging or splitting. Both bodies flatten along the impact axis. Rocky surfaces dent. At 21%, 42% and 63% of the sequence, ordinary bodies eject fragments in opposite directions. These waves and the final impact share a limit of 32 fragments per collision and 64 live fragments. Split remnants do not trigger new waves. Incoming bodies rebound and transfer momentum during compression. Debris, spacecraft, projectiles and black holes still resolve immediately on impact.

This is a two-dimensional Newtonian sandbox. The dotted preview freezes the other bodies. Tides use a gravity-gradient approximation. Fracture uses 256 radial samples and area-weighted mass shares. A minimum separation speed helps make splits visible, so mechanical energy is not guaranteed to be conserved. The simulation limits ejecta to 32 per impact, 64 live debris bodies and 24 split remnants and projectiles to 48. Crowded scenes can run below the requested time scale. Rings and accretion disks are visual effects. Black holes absorb on contact. Some objects follow fictional rules. Do not use the results for real-world orbit or impact predictions.

Approximate data comes from [JPL planets](https://ssd.jpl.nasa.gov/planets/phys_par.html), [JPL satellites](https://ssd.jpl.nasa.gov/sats/phys_par/) and the [NASA Exoplanet Catalog](https://science.nasa.gov/exoplanet-catalog/). Some presets use illustrative values. Textures are generated procedurally.
