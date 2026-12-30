# PrimJS compatibility tests

用同一批 JavaScript 文件对照运行 Lynx 配置的 PrimJS 和 Bellard 官方 QuickJS。优先复现 QuickJS 已修复、当前 PrimJS 仍有差异的行为。每个文件在独立进程里运行，单个脚本超时为 10 秒。

## 运行

需要 Git、Make、CMake 3.16+、Clang/C++17 和 Python 3。已在 macOS arm64 验证。在仓库根目录运行以下命令，首次执行会初始化两个子模块并编译引擎。

```sh
make compare
```

| 命令 | 用途 | 报告 |
| --- | --- | --- |
| `make compare` | 运行 `cases/*.js` 和 QuickJS 的 5 个原版脚本 | `out/compare.json` |
| `make test` | 同上，PrimJS 有差异时也返回非零 | `out/compare.json` |
| `make test262` | 运行与回归用例相关的 Test262 子集，首次需 curl 下载 | `out/test262.json` |
| `make library` | 用 npm 和 esbuild 打包一次 [change-case 5.4.4](libraries/change-case/check.mjs)，两边运行同一产物 | `out/selection.json` |

报告保存引擎提交、每次运行的状态、退出码和输出。普通对照命令允许 PrimJS 断言失败，方便持续排查。QuickJS 基准失败、进程异常退出或超时都会让命令失败。可用 `python3 compare.py --test262 --strict` 对 Test262 也要求全通过。

单独复现一个问题时，可以在构建后直接运行任一引擎。新增独立用例时，在失败处抛出异常，成功时打印 `PASS 文件名`，文件名省略 `.js`。

```sh
make build
python3 compare.py cases/promise-all-settled.js
out/primjs cases/promise-all-settled.js
vendor/quickjs/qjs cases/promise-all-settled.js
```

## 本次对照结果

2026-12-30，macOS arm64。测试的是 [PrimJS develop 的 f8539b9](https://github.com/lynx-family/primjs/commit/f8539b91af90ca6b5250e0efd8a483862281089c) 和 [QuickJS master 的 f0fd61a](https://github.com/bellard/quickjs/commit/f0fd61a8dcbd85ab6cacd6fb48bef919c0bb6930)。

| 测试集 | QuickJS 通过 | PrimJS 通过 |
| --- | ---: | ---: |
| 独立回归用例 | 13/13 | 2/13 |
| QuickJS 原版脚本 | 5/5 | 1/5 |
| Test262 定向子集，按运行模式计数 | 802/802 | 764/802 |
| change-case | 1/1 | 0/1 |

用例专门挑选了可能有差异的行为，部分原版脚本与独立用例覆盖同一个问题。通过率只反映这批输入，不能推算整体 ECMAScript 兼容率。

### QuickJS 已修复、PrimJS 仍可复现

| 独立用例 | PrimJS 实测表现 | QuickJS 修复 |
| --- | --- | --- |
| [promise-all-settled](cases/promise-all-settled.js) | 同一个 thenable 依次触发成功和失败回调，后一次覆盖前一次的结果。 | [7cef0c6](https://github.com/bellard/quickjs/commit/7cef0c6870a1806c0898e76563012afba776d2d8) |
| [iterator-close](cases/iterator-close.js) | `next()` 抛错时，数组展开、调用展开、`Object.fromEntries` 和 `AggregateError` 都额外调用一次 `return()`。 | [585a4ab](https://github.com/bellard/quickjs/commit/585a4ab45fbff84e62bbcd3fed3cee625d675dd9)、[3ec3803](https://github.com/bellard/quickjs/commit/3ec3803c2cb366942c911601562b5e84b61d6b7c) |
| [typed-array-set](cases/typed-array-set.js) | `Uint8Array.set` 接受空的 `BigInt64Array`，应抛出 `TypeError`。 | [8509f00](https://github.com/bellard/quickjs/commit/8509f00e2378d3f6bc293cb7d080cbf787d45b3d) |
| [date-set-year](cases/date-set-year.js) | `setYear` 使用了参数 `valueOf()` 修改后的月份，二月变为六月。 | [53d79c2](https://github.com/bellard/quickjs/commit/53d79c29159a0906b7fa63bd13ccbf3c9f6b7979) |
| [regexp-source](cases/regexp-source.js) | 反斜线后接换行符时，`RegExp.source` 保留了原始换行符。 | [4bae74b](https://github.com/bellard/quickjs/commit/4bae74bd73e58a097e5146137729e80dc6a6ad25) |
| [bigint-string-compare](cases/bigint-string-compare.js) | 40 万位正整数转 BigInt 失败，和 `1n` 比较大小时却直接返回 `false`。 | [05ea3cc](https://github.com/bellard/quickjs/commit/05ea3cca30c3219fa6fa279ddddad37bb1b6c40f) |
| [class-static-name](cases/class-static-name.js) | 实例方法名 `static()` 被解析为修饰符，抛出语法错误。 | [0c8feca](https://github.com/bellard/quickjs/commit/0c8fecab2392387d76a46e556b5b8e5989b4b1c1) |
| [for-in-proxy](cases/for-in-proxy.js) | `for…in` 漏掉 Proxy 通过属性描述符声明的可枚举键。 | [df3781d](https://github.com/bellard/quickjs/commit/df3781d08265c1a295aef9136c249b408d3a7c95) |
| [array-from-iterator](cases/array-from-iterator.js) | `Array.from` 和 `Uint8Array.from` 拒绝 null 迭代器、重复读取 getter、在 `next()` 抛错后关闭迭代器。 | [e7264d6](https://github.com/bellard/quickjs/commit/e7264d6f94c75d49bea85dbdccb541671acda04a) |
| [locale-compare](cases/locale-compare.js) | Café 和 각 与各自规范等价的分解形式比较不相等。 | [07ff474](https://github.com/bellard/quickjs/commit/07ff4749926ee71d69f3e196264d9f192f1e308f) |

建议先查看 PrimJS 的 [Promise 回调状态](vendor/primjs/src/interpreter/quickjs/source/quickjs.cc#L49621) 和 [两个处理函数的构造](vendor/primjs/src/interpreter/quickjs/source/quickjs.cc#L49743)。成功与失败处理函数各自保存布尔值，导致同一元素被处理两次。另一个容易漏测的地方是 [Object.fromEntries 的失败路径](vendor/primjs/src/interpreter/quickjs/source/quickjs.cc#L36668)。原异常会掩盖 `return()` 抛出的异常，因此独立用例直接统计它的调用次数。

### 已通过的旧用例和配置差异

- [match-all-global](cases/match-all-global.js) 和 [string-padding](cases/string-padding.js) 已通过。对应的 PrimJS 修复见 [9661e0a](https://github.com/lynx-family/primjs/commit/9661e0a9a88b4cc2d00e0c0ce14092656696738d) 和 [f83f3fc](https://github.com/lynx-family/primjs/commit/f83f3fc03b9bf99da80da1f2e595d21dda9aebb5)。
- [unicode-letter](cases/unicode-letter.js) 和 change-case 都在解析 Unicode 属性转义时抛出 `SyntaxError`。当前配置关闭了 [完整 Unicode 表](vendor/primjs/src/interpreter/quickjs/include/libunicode.h#L39)，尚未执行到检查 𰻞 是否丢失的断言。旧版 PrimJS CLI 在另一套配置下曾把“西安 𰻞𰻞面”转换为“西安-面”，本次不能据此判断那个问题是否已修复。

### 测试范围

- 从 [QuickJS 的 test 目标](vendor/quickjs/Makefile#L469) 选取可直接执行的原版脚本。`test_closure.js` 通过，`test_language.js` 和 `test_builtin.js` 在 PrimJS 解析阶段失败，`test_loop.js` 和 `test_bigint.js` 断言失败。整文件按一次计数。未纳入依赖模块加载器、worker、原生扩展或实验性 Intl 的脚本。
- [Test262 适配脚本](test262.py) 从 QuickJS Makefile 读取 [Test262 版本](https://github.com/tc39/test262/tree/3bdf15a6e251c469fea90cc613486b84272785a7)。从 13 个目录选取 418 个文件，跳过需要额外 Realm 或分离 ArrayBuffer 的 15 个文件。其余 403 个文件按元数据生成默认和严格模式，共 802 次。生成的脚本保存在 `out/test262/`，两边读取同一文件。
- 同步 Test262 用例允许有意留下的未处理拒绝，异步用例要求 `$DONE` 恰好成功一次。38 次差异涉及 19 个文件，其中 15 个涉及可调整大小或不可变的 ArrayBuffer，2 个涉及 `setYear`，另 2 个分别涉及 `localeCompare` 和 `matchAll` 中的 Unicode 属性转义。

## 编译配置和更新

[CMakeLists.txt](CMakeLists.txt) 对齐 [Lynx 75164e2 的源码构建配置](https://github.com/lynx-family/lynx/blob/75164e2871b5fb763e8309749cdfd68ba7594534/third_party/quickjs/BUILD.gn#L14-L60) 和 [默认开关](https://github.com/lynx-family/lynx/blob/75164e2871b5fb763e8309749cdfd68ba7594534/config.gni)。启用 `ENABLE_LEPUSNG`、`ENABLE_QUICKJS_DEBUGGER`、`LYNX_DEV`，设置 `LYNX_SIMPLIFY=0`、`CONFIG_VERSION="2019-09-10"`，关闭 LepusNG 字节码优化。macOS 使用 `-Oz`，Linux Release 使用 `-O2`。

这里运行引用计数版本，未启用移动端 snapshot 和 tracing GC。[执行器](runner.cc) 提供文件读取、日志、`std.gc()` 和 Promise 任务处理。QuickJS 用自己的 Makefile 构建。无需本机已有的 Lynx、PrimJS 或 QuickJS 源码目录。

子模块固定到上表的提交，普通构建保留已经检出的版本。要重新取两个官方分支的最新提交并验证，运行以下命令。更新后请核对 `git diff --submodule`，确认版本后再提交指针。

```sh
git submodule update --init --remote vendor/primjs vendor/quickjs
make compare
make test262
```
