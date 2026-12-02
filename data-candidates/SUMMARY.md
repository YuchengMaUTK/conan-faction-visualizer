# 验收摘要：黑衣组织主线数据（第一期）

- 来源：`Black_Organization_timeline` revid 394350，处理了前 20 个带编号小节（§4, §5, §8, §9, §10, §11, §12, §13, §14, §15, §16, §17, §18, §19, §20, §21, §22, §23, §24, §26）。
- 合计新增事件 **40** 条（不含纠错），新增关系连线 **43** 条，新增关系状态事件 0 条（前 20 节没有恋爱关系的状态变化）。
- 完整 diff：`data-candidates/DIFF.md`，各小节候选：`data-candidates/section-<index>.json`。

## 各小节新增

| 小节 | 标题 | 事件 | 关系 | 纠错 | 非 high 条目 |
|---|---|---|---|---|---|
| §4 | Gin, Vodka, and the Shrinking of Shinichi Kudo (Manga: 1, Anime: 1) | 3 | 2 | 0 | 0 |
| §5 | Akemi Miyano's Robbery (Manga: 13-16, Anime: 128) | 2 | 3 | 1 | 2 |
| §8 | The Bullet Train Bomb (Manga: 33, Anime: 5) | 1 | 1 | 0 | 1 |
| §9 | Tequila at the Mantendo Convention (Manga: 114-116, Anime: 54) | 2 | 0 | 0 | 1 |
| §10 | Ai Haibara, AKA Sherry (Manga: 176-181, Anime: 129) | 3 | 3 | 1 | 2 |
| §11 | Osaka Serial Killer Case (Manga: 185-188, Anime: 118) | 1 | 1 | 0 | 1 |
| §12 | Pisco, Vermouth, and the return of Shiho Miyano (Manga: 238-242, Anime: 176-178) | 4 | 5 | 1 | 1 |
| §13 | The Desperate Revival (Manga: 251-260, Anime: 188-193) | 2 | 1 | 0 | 2 |
| §14 | Busjacking and Akai's introduction (Manga: 287-289, Anime: 230-231) | 2 | 1 | 1 | 1 |
| §15 | Mermaid's Curse Case (Manga: 281, Anime: 222-224) | 1 | 0 | 0 | 1 |
| §16 | Sato's Marriage Arrangement (Manga: 328-330, Anime: 253-254) | 1 | 0 | 0 | 1 |
| §17 | Time To Pick The Apple (Manga: 340, Anime: 272) | 1 | 2 | 0 | 0 |
| §18 | Vermouth in New York City (Manga: 350-354, Anime: 286-288) | 2 | 4 | 0 | 4 |
| §19 | The Haunted House Mystery (Manga: 355, Anime: 274) | 1 | 0 | 0 | 0 |
| §20 | Numabuchi and Mitsuhiko (Manga: 358-360, Anime: 289-290) | 1 | 2 | 0 | 0 |
| §21 | Footsteps of Darkness (Manga: 377-383, Anime: 309-311) | 2 | 1 | 1 | 3 |
| §22 | Four Porsches (Manga: 420-422, Anime 338-339) | 2 | 1 | 0 | 1 |
| §23 | Hidden Bathroom Secret (Manga: 423-425, Anime: 340-341) | 2 | 5 | 0 | 2 |
| §24 | Showdown with Vermouth and the FBI (Manga: 429-434, Anime: 345) | 4 | 6 | 0 | 5 |
| §26 | Assassination plot with Chianti, Korn, and Kir (Manga: 499-504, Anime: 425) | 2 | 5 | 1 | 1 |

## 低置信度条目（2）

- `evt-bo-s13-01`：PLOT e_vermouth（p_vermouth） ep188/ch251：贝尔摩德冒充帝丹的校医新出智明（真正的新出医生另有其人），借机接近柯南和灰原。原因：wiki 把这件事放在本节，但冒充具体从哪一话开始并不明确，是后来回溯得知的。
- `evt-bo-s15-01`：PLOT e_miyano_shiho（p_miyano_shiho） ep222/ch281：叛逃之前，志保曾到人鱼岛一游，推测与APTX4869的研究有关。原因：原文本身只是推测（"likely"），这次出行发生在正篇之前。

## 需要验收人留意的 medium 条目（结构性修复 / 纠错 / 推断）

- `fix-merge-sharon`：合并 e_sharon_vineyard → e_vermouth：移入 persona p_sharon_vineyard；改挂事件 1 条。原因：合并本身已获验收人同意。但原 persona 标的是 RED/DETECTIVE，日文名和中文名也错了（ベルモット / 温亚德克莉丝）。这里改成 OTHER（贝尔摩德的表面身份），名字也一并更正，阵营归属请确认。
- `fix-persona-zh`：补中文名 13 个：p_ethan_hondou=本堂伊森，p_kanenori_wakita=胁田兼则，p_kate_lauren=凯特·劳伦，p_man_in_bar_black_organization=酒吧里的男人（黑衣组织），p_pisco=皮斯科，p_riesling=雷司令，p_tsuyoshi_shikatsuno=鹿角刚士，p_andre_camel=安德烈·卡迈尔，p_amanda_hughes=阿曼达·休斯，p_yoko_okino=冲野洋子，p_mary_sera=世良玛丽，p_elena_miyano=宫野艾莲娜，p_kaitou_corbeau=怪盗科尔波。原因：大部分是通行译名；鹿角刚士（来自 wiki 的日文汉字 鹿角 剛士）和怪盗科尔波（音译）没有找到通行的中文译名。
- `fix-metadata-totals`：totalEpisodes/totalChapters 1150/1130 → 1184/1144。原因：只是按现有数据里的最大值调高，并没有核对最新的集数和话数，请验收人确认或给出准确数字。
- `fix-bo-s21-01`：entities/e_suguru_itakura: {"status":"alive"} → {"status":"dead"}：板仓卓在本案中遇害，状态应为 dead。原因：这一条不在验收人已同意的纠错范围内，需要确认。
- 其余 medium 条目多是因为本节横跨多话、只能估计具体话数，或者事件是回忆、发生在正篇之前，详见 DIFF.md。

## 无编号 / 跳过的小节

- §1 "Timeline of events"：container / no chapter-episode numbers
- §2 "History prior to Conan shrinking"：container / no chapter-episode numbers
- §3 "Current timeline"：container / no chapter-episode numbers
- §6 "Manga version"：subsection (merged into parent section)
- §7 "Anime version"：subsection (merged into parent section)
- §25 "Boss's phone number"：no chapter/episode numbers in heading — skipped

## 可能的新角色（只列出，没有自动新建）

- Night Baron（出现在 §10；wiki 分类：Black Organization / Characters / Culture / Entertainment / Fictional characters）
- 说明：Night Baron（夜之男爵）本是工藤优作小说里的虚构人物，这一节指的是以它命名的组织电脑病毒，不是实际出场的人物，建议不建 entity。Conan Edogawa、Ai Haibara 已按 persona 名对应到 p_conan、p_haibara。

## 新事件类型（已获验收人同意并实现）

- `PLOT`：剧情节点，只做时间轴标注，不改变角色状态；只有 PLOT 事件的角色不会提前出现在图中。
- `FAKE_DEATH`：假死。表世界模式下按已死亡处理（不在关系图中显示），上帝视角下按存活显示。前 20 节里没有用到（赤井在来叶山的假死在 §29）。
- `CharacterEvent.persona_id`（可选）：必须属于同一个 entity，由校验脚本和 data-store 检查。
- 待定：莎朗·温亚德的"死亡"是 e_vermouth 某一个 persona 的假死。按现在的规则（假死作用于整个 entity），如果给它加 FAKE_DEATH，贝尔摩德整个人都会在表世界里被隐藏，所以本期没有加。以后如果需要，可以考虑让带 persona_id 的 FAKE_DEATH 只作用于那一个 persona。

## 其他需要知道的

- 动画播出顺序和漫画顺序不一致（§5 ep128↔ch13、§11 ep118↔ch185、§15 ep222↔ch281、§19 ep274↔ch355），所以新加的集话映射不是单调递增的。时间轴的"最近映射"换算在这些点附近会跳动，原有的 ep128↔ch176 也和 wiki 不一致。本期按任务要求照加，是否需要剔除请定。
- §21 板仓卓：补了 DEATH 事件，并把 status 改成 dead（不在已同意的纠错范围内，需要确认）。
