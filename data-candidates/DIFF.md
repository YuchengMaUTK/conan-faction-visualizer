# 黑衣组织时间线候选数据 — 合并 diff（第一期）

来源：Detective Conan World wiki 页面 `Black_Organization_timeline`，revid 394350（2025-08-29T22:50:19Z），前 20 个带编号小节。

合计：新增事件 40 条，新增关系 43 条，新增关系事件 0 条，纠错 6 条，新增集话映射 15 条，结构性修复 5 项。

由 `npx tsx scripts/bo-timeline/merge.ts diff` 生成，请勿手改。置信度不是 high 的条目已加粗并写明原因。

## 低置信度条目（2）

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **low** | PLOT e_vermouth（p_vermouth） ep188/ch251：贝尔摩德冒充帝丹的校医新出智明（真正的新出医生另有其人），借机接近柯南和灰原。<br>*原因：wiki 把这件事放在本节，但冒充具体从哪一话开始并不明确，是后来回溯得知的。* | `evt-bo-s13-01` |
| add | 事件 | **low** | PLOT e_miyano_shiho（p_miyano_shiho） ep222/ch281：叛逃之前，志保曾到人鱼岛一游，推测与APTX4869的研究有关。<br>*原因：原文本身只是推测（"likely"），这次出行发生在正篇之前。* | `evt-bo-s15-01` |

## 结构性修复（manual-fixes.json；合并苏格兰、莎朗的处理已获同意，其余见各条原因）

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| op | 合并实体 | **medium** | 合并 e_sharon_vineyard → e_vermouth：移入 persona p_sharon_vineyard；改挂事件 1 条<br>*原因：合并本身已获验收人同意。但原 persona 标的是 RED/DETECTIVE，日文名和中文名也错了（ベルモット / 温亚德克莉丝）。这里改成 OTHER（贝尔摩德的表面身份），名字也一并更正，阵营归属请确认。* | `fix-merge-sharon` |
| add | 事件 | **medium** | e_scotch DEATH ep836/ch937：苏格兰（诸伏景光）卧底身份暴露后自尽。死亡发生在正篇之前，在回忆中揭示。<br>*原因：死亡发生在正篇之前，时间点取他在作品中首次出场（回忆中揭示）的那一集/话。* | `fix-scotch-death` |
| patch | 中文名 | **medium** | 补中文名 13 个：p_ethan_hondou=本堂伊森，p_kanenori_wakita=胁田兼则，p_kate_lauren=凯特·劳伦，p_man_in_bar_black_organization=酒吧里的男人（黑衣组织），p_pisco=皮斯科，p_riesling=雷司令，p_tsuyoshi_shikatsuno=鹿角刚士，p_andre_camel=安德烈·卡迈尔，p_amanda_hughes=阿曼达·休斯，p_yoko_okino=冲野洋子，p_mary_sera=世良玛丽，p_elena_miyano=宫野艾莲娜，p_kaitou_corbeau=怪盗科尔波<br>*原因：大部分是通行译名；鹿角刚士（来自 wiki 的日文汉字 鹿角 剛士）和怪盗科尔波（音译）没有找到通行的中文译名。* | `fix-persona-zh` |
| patch | 元数据 | **medium** | totalEpisodes/totalChapters 1150/1130 → 1184/1144<br>*原因：只是按现有数据里的最大值调高，并没有核对最新的集数和话数，请验收人确认或给出准确数字。* | `fix-metadata-totals` |
| patch | 篇章排序 | high | storyArcs 重新排序：arc-001,arc-002,arc-003,arc-004,arc-005,arc-008,arc-006,arc-007,arc-010,arc-009,arc-011,arc-012,arc-013 | `fix-sort-arcs` |

- 待补：Chris Vineyard（克丽丝·温亚德）作为 e_vermouth 的 persona。仓库里没有现成的头像（public/avatars 下只有 p_vermouth.jpg 和 p_sharon_vineyard.jpg），按验收人意见本期不加。

## §4 Gin, Vodka, and the Shrinking of Shinichi Kudo (Manga: 1, Anime: 1)

新增事件 3，新增关系 2

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | high | PLOT e_shinichi（p_shinichi） ep1/ch1：新一在热带乐园撞见琴酒与伏特加的勒索交易，被打晕后灌下APTX4869。 | `evt-bo-s4-01` |
| add | 事件 | high | JOIN e_shinichi（p_conan） ep1/ch1：新一服药后身体缩小，开始以江户川柯南的身份生活，并立誓揪出黑衣人。 | `evt-bo-s4-02` |
| add | 事件 | high | PLOT e_gin（p_gin） ep1/ch1：琴酒为避开警方耳目，没有开枪，而是用组织的新毒药处理新一，并以为他已经死亡。 | `evt-bo-s4-03` |
| add | 关系 | high | p_gin → p_vodka [superior_subordinate] 搭档兼下属：伏特加一直跟随琴酒行动，听从其指挥。 | `lnk-bo-s4-01` |
| add | 关系 | high | p_conan → p_gin [rivalry] 宿敌：琴酒是把新一变小的元凶，柯南一心要将其绳之以法。 | `lnk-bo-s4-02` |

## §5 Akemi Miyano's Robbery (Manga: 13-16, Anime: 128)

新增事件 2，新增关系 3

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_akemi（p_akemi） ep128/ch13：明美为让自己和妹妹脱离组织，接下抢劫十亿日元的任务，并化名"广田雅美"委托毛利小五郎。<br>*原因：动画第128集是重制版，漫画在第13话开始；化名委托的情节仅在漫画版里完整出现。* | `evt-bo-s5-01` |
| add | 关系 | **medium** | p_akemi → p_conan [friendship] 临终托付：明美临死前把找回十亿日元的事托付给柯南。<br>*原因：两人只在明美临终时有短暂交流，用"友情"类型表示托付关系较勉强。* | `lnk-bo-s5-03` |
| add | 集话映射 | **medium** | ep128 ↔ ch13（1994-06，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s5` |
| patch | 纠错 | high | characterEvents/evt-008: {"chapterIndex":176} → {"chapterIndex":16}：宫野明美的死亡发生在漫画第16话（动画第128集），原数据误写为第176话。 | `fix-bo-s5-01` |
| add | 事件 | high | PLOT e_shinichi（p_conan） ep128/ch16：柯南赶到时明美已中枪垂死，从她口中第一次得知黑衣组织是幕后黑手。 | `evt-bo-s5-02` |
| add | 关系 | high | p_gin → p_akemi [rivalry] 杀害者：琴酒假意交易，最终背叛并枪杀了明美。 | `lnk-bo-s5-01` |
| add | 关系 | high | p_akemi → p_miyano_shiho [family] 姐妹：明美与志保是亲姐妹，明美冒险行动正是为了让妹妹脱离组织。 | `lnk-bo-s5-02` |

## §8 The Bullet Train Bomb (Manga: 33, Anime: 5)

新增事件 1，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_shinichi（p_conan） ep5/ch33：柯南在新干线上偷听琴酒与伏特加，第一次得知两人的代号，并及时把炸弹踢出列车。<br>*原因：动画第5集把两名黑衣人改成了长相相似的路人，只有漫画版是琴酒和伏特加本人。* | `evt-bo-s8-01` |
| add | 集话映射 | **medium** | ep5 ↔ ch33（1995-01，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s8` |
| add | 关系 | high | p_conan → p_vodka [rivalry] 对手：柯南多次窃听并破坏伏特加参与的交易。 | `lnk-bo-s8-01` |

## §9 Tequila at the Mantendo Convention (Manga: 114-116, Anime: 54)

新增事件 2，新增关系 0

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | DEATH e_tequila（p_tequila） ep54/ch114：龙舌兰在游戏公司展会上交易程序员名单，打开被调包的公文包时被炸身亡。<br>*原因：本节横跨第114–116话，爆炸发生的具体话数按案件开头一话估计。* | `evt-bo-s9-01` |
| add | 集话映射 | **medium** | ep54 ↔ ch114（1997-03，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s9` |
| add | 事件 | high | PLOT e_shinichi（p_conan） ep54/ch116：柯南顺着线索赶往米花的"黑色大楼"，但酒吧在他到达前被炸毁，线索中断。 | `evt-bo-s9-02` |

## §10 Ai Haibara, AKA Sherry (Manga: 176-181, Anime: 129)

新增事件 3，新增关系 3

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | DEFECT e_miyano_shiho（p_miyano_shiho） ep129/ch178：雪莉因姐姐被杀而拒绝继续研究，被关进毒气室后服下APTX4869变小，逃离组织。<br>*原因：叛逃发生在正篇之前、在本节回顾中揭示；话数取灰原向柯南坦白身份的一话。* | `evt-bo-s10-01` |
| add | 事件 | **medium** | PLOT e_miyano_shiho（p_haibara） ep129/ch181：灰原取回明美留下的软盘，却发现数据受"夜之男爵"病毒保护，一读取就会被删除。<br>*原因：动画第129集只有一集，软盘情节在漫画结尾一话，集数按本节唯一一集记录。* | `evt-bo-s10-02` |
| patch | 纠错 | high | characterEvents/evt-009: {} → {"persona_id":"p_haibara"}：灰原哀的首次登场事件补上身份 p_haibara（以灰原哀的身份转入帝丹小学）。 | `fix-bo-s10-01` |
| add | 事件 | high | PLOT e_gin（p_gin） ep129/ch181：琴酒与伏特加确认雪莉下落不明，决心找出她以及帮她逃跑的人。 | `evt-bo-s10-03` |
| add | 关系 | high | p_haibara → p_hiroshi_agasa [family] 监护人：阿笠博士收留了倒在门口的灰原，成为她的监护人。 | `lnk-bo-s10-01` |
| add | 关系 | high | p_haibara → p_conan [friendship] 同为APTX受害者：两人都因APTX4869变小，从互相猜疑变成共同对抗组织的伙伴。 | `lnk-bo-s10-02` |
| add | 关系 | high | p_gin → p_miyano_shiho [rivalry] 追杀者：琴酒执意要找到并处决叛逃的雪莉。 | `lnk-bo-s10-03` |

## §11 Osaka Serial Killer Case (Manga: 185-188, Anime: 118)

新增事件 1，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_ki_ichiro_numabuchi（p_ki_ichiro_numabuchi） ep118/ch188：越狱的连环杀手沼渊己一郎在箕面山被捕，逃跑时刺伤柯南。<br>*原因：本节正文没有提到黑衣组织；沼渊与组织的关系要到第358话才揭示。* | `evt-bo-s11-01` |
| add | 集话映射 | **medium** | ep118 ↔ ch185（1998-09，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s11` |
| add | 关系 | high | p_heiji → p_conan [friendship] 侦探搭档：服部平次和柯南在大阪联手破案，平次的护身符还救了柯南一命。 | `lnk-bo-s11-01` |

## §12 Pisco, Vermouth, and the return of Shiho Miyano (Manga: 238-242, Anime: 176-178)

新增事件 4，新增关系 5

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_vermouth（p_vermouth） ep178/ch242：贝尔摩德协助琴酒等人脱身，并决定暂时留在日本。<br>*原因：原文只是一句带过，她在日本的目的要到后续章节才逐步揭示。* | `evt-bo-s12-04` |
| add | 事件 | high | PLOT e_gin（p_gin） ep176/ch238：琴酒在保时捷上发现雪莉的头发，在杯户城市饭店设伏等她现身。 | `evt-bo-s12-01` |
| add | 事件 | high | PLOT e_miyano_shiho（p_miyano_shiho） ep178/ch241：灰原喝下白干暂时恢复成宫野志保，在屋顶被琴酒枪伤，在柯南掩护下逃脱。 | `evt-bo-s12-02` |
| add | 事件 | high | DEATH e_pisco（p_pisco） ep178/ch242：皮斯科因作案时被拍到，被琴酒当场处决。 | `evt-bo-s12-03` |
| patch | 纠错 | high | entities/e_pisco: {"status":"alive"} → {"status":"dead"}：皮斯科在本节被琴酒处决，状态应为 dead。 | `fix-bo-s12-01` |
| add | 关系 | high | p_pisco → p_gin [colleague] 同伙（被琴酒处决）：皮斯科按琴酒的命令行动，事后却被琴酒灭口。 | `lnk-bo-s12-01` |
| add | 关系 | high | p_pisco → p_miyano_shiho [rivalry] 绑架者：皮斯科认出变小的雪莉并把她绑走，奉命要杀她。 | `lnk-bo-s12-02` |
| add | 关系 | high | p_vermouth → p_gin [colleague] 同伙：贝尔摩德与琴酒同为组织核心成员，经常合作。 | `lnk-bo-s12-03` |
| add | 关系 | high | p_vermouth → p_pisco [colleague] 协助者：皮斯科被警方盘问时，靠贝尔摩德帮忙脱身。 | `lnk-bo-s12-04` |
| add | 关系 | high | p_conan → p_pisco [rivalry] 对手：柯南识破皮斯科的罪行，并从他手里救出灰原。 | `lnk-bo-s12-05` |

## §13 The Desperate Revival (Manga: 251-260, Anime: 188-193)

新增事件 2，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **low** | PLOT e_vermouth（p_vermouth） ep188/ch251：贝尔摩德冒充帝丹的校医新出智明（真正的新出医生另有其人），借机接近柯南和灰原。<br>*原因：wiki 把这件事放在本节，但冒充具体从哪一话开始并不明确，是后来回溯得知的。* | `evt-bo-s13-01` |
| add | 事件 | **medium** | PLOT e_shinichi（p_shinichi） ep193/ch260：新一借助解药暂时恢复原貌，在学园剧的舞台上破解了命案。<br>*原因：原文没有写具体话数，取本节最后一话/最后一集。* | `evt-bo-s13-02` |
| add | 集话映射 | **medium** | ep188 ↔ ch251（2000-05，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s13` |
| add | 关系 | high | p_vermouth → p_conan [rivalry] 监视对象：贝尔摩德潜伏在柯南身边，暗中调查他和他身边的人。 | `lnk-bo-s13-01` |

## §14 Busjacking and Akai's introduction (Manga: 287-289, Anime: 230-231)

新增事件 2，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 关系 | **medium** | p_jodie → p_conan [friendship] 盟友：FBI的朱蒂与柯南同在巴士上，后来成为对抗组织的盟友。<br>*原因：本节里两人还没有公开合作，"盟友"关系要到后续章节才明确。* | `lnk-bo-s14-01` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep230/ch287：贝尔摩德化装成酒保接近琴酒与伏特加，伏特加没认出来，琴酒一眼就看穿了她。 | `evt-bo-s14-01` |
| add | 事件 | high | PLOT e_miyano_shiho（p_haibara） ep230/ch287：灰原向柯南透露，她能感觉到组织成员身上特有的"气味"。 | `evt-bo-s14-02` |
| patch | 纠错 | high | characterEvents/evt-014: {} → {"persona_id":"p_akai_fbi"}：赤井的首次登场（巴士上戴毛线帽的男子）补上身份 p_akai_fbi。 | `fix-bo-s14-01` |

## §15 Mermaid's Curse Case (Manga: 281, Anime: 222-224)

新增事件 1，新增关系 0

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **low** | PLOT e_miyano_shiho（p_miyano_shiho） ep222/ch281：叛逃之前，志保曾到人鱼岛一游，推测与APTX4869的研究有关。<br>*原因：原文本身只是推测（"likely"），这次出行发生在正篇之前。* | `evt-bo-s15-01` |
| add | 集话映射 | **medium** | ep222 ↔ ch281（2001-01，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s15` |

## §16 Sato's Marriage Arrangement (Manga: 328-330, Anime: 253-254)

新增事件 1，新增关系 0

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_vermouth（p_vermouth） ep254/ch330：以新出医生身份出现的贝尔摩德，看到柯南用变声领结冒充高木，还帮他圆了场。<br>*原因：原文没有写具体话数，取本节最后一话/最后一集。* | `evt-bo-s16-01` |
| add | 集话映射 | **medium** | ep253 ↔ ch328（2001-12，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s16` |

## §17 Time To Pick The Apple (Manga: 340, Anime: 272)

新增事件 1，新增关系 2

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 集话映射 | **medium** | ep272 ↔ ch340（2002-03，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s17` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep272/ch340：贝尔摩德给琴酒写了一封带挑逗意味的信，又把飞镖射向雪莉的照片。 | `evt-bo-s17-01` |
| add | 关系 | high | p_vermouth → p_ran [friendship] "天使"：贝尔摩德把兰称作"天使"，对她怀有特殊感情。 | `lnk-bo-s17-01` |
| add | 关系 | high | p_vermouth → p_miyano_shiho [rivalry] 欲除之而后快：雪莉的照片钉在贝尔摩德的飞镖靶上，她一心想杀掉雪莉。 | `lnk-bo-s17-02` |

## §18 Vermouth in New York City (Manga: 350-354, Anime: 286-288)

新增事件 2，新增关系 4

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_vermouth（p_sharon_vineyard） ep286/ch350：回忆一年前的纽约：莎朗·温亚德以有希子老友的身份，结识了新一和兰。<br>*原因：这一段是回忆，事件实际发生在一年前，时间点取它在作品中出现的那一话。* | `evt-bo-s18-01` |
| add | 事件 | **medium** | PLOT e_vermouth（p_vermouth） ep288/ch354：贝尔摩德扮成银发连环杀手时险些坠楼，被新一和兰救下。<br>*原因：这一段是回忆，事件实际发生在一年前，时间点取它在作品中出现的那一话。* | `evt-bo-s18-02` |
| add | 关系 | **medium** | p_sharon_vineyard → p_toichi_kuroba [master_apprentice] 易容术师父：莎朗和有希子都跟一位著名魔术师学过易容术。<br>*原因：原文只说"一位著名的日本魔术师"，是根据链接对应到黑羽盗一的。* | `lnk-bo-s18-02` |
| add | 关系 | **medium** | p_yukiko_kudo → p_toichi_kuroba [master_apprentice] 易容术师父：有希子年轻时向黑羽盗一学习易容术。<br>*原因：原文只说"一位著名的日本魔术师"，是根据链接对应到黑羽盗一的。* | `lnk-bo-s18-03` |
| add | 集话映射 | **medium** | ep286 ↔ ch350（2002-05，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s18` |
| add | 关系 | high | p_sharon_vineyard → p_yukiko_kudo [friendship] 老友：莎朗与工藤有希子是多年好友，也都是女演员。 | `lnk-bo-s18-01` |
| add | 关系 | high | p_shinichi → p_vermouth [rivalry] 誓要将其逮捕：新一救了贝尔摩德一命，同时发誓总有一天要把她送进监狱。 | `lnk-bo-s18-04` |

## §19 The Haunted House Mystery (Manga: 355, Anime: 274)

新增事件 1，新增关系 0

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 集话映射 | **medium** | ep274 ↔ ch355（2002-06，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s19` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep274/ch355：贝尔摩德以新出医生的身份给兰看病，扮演开始露出破绽，被病人说"像换了个人"。 | `evt-bo-s19-01` |

## §20 Numabuchi and Mitsuhiko (Manga: 358-360, Anime: 289-290)

新增事件 1，新增关系 2

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 集话映射 | **medium** | ep289 ↔ ch358（2002-07，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s20` |
| add | 事件 | high | PLOT e_ki_ichiro_numabuchi（p_ki_ichiro_numabuchi） ep289/ch358：揭示沼渊曾被组织看中培养成杀手，后来又被定为APTX4869的人体实验对象，因此出逃。 | `evt-bo-s20-01` |
| add | 关系 | high | p_haibara → p_mitsuhiko_tsuburaya [friendship] 少年侦探团伙伴：光彦想抓萤火虫送给灰原，两人同为少年侦探团成员。 | `lnk-bo-s20-01` |
| add | 关系 | high | p_haibara → p_ayumi_yoshida [friendship] 少年侦探团伙伴：步美与灰原同为少年侦探团成员，是亲近的朋友。 | `lnk-bo-s20-02` |

## §21 Footsteps of Darkness (Manga: 377-383, Anime: 309-311)

新增事件 2，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | DEATH e_suguru_itakura（p_suguru_itakura） ep309/ch377：被组织胁迫编写程序的软件工程师板仓卓遇害身亡。<br>*原因：原文没写他的死，只提到他与组织的往来；他遇害是本案的主线，依据的是角色页面。* | `evt-bo-s21-01` |
| patch | 纠错 | **medium** | entities/e_suguru_itakura: {"status":"alive"} → {"status":"dead"}：板仓卓在本案中遇害，状态应为 dead。<br>*原因：这一条不在验收人已同意的纠错范围内，需要确认。* | `fix-bo-s21-01` |
| add | 关系 | **medium** | p_vermouth → p_suguru_itakura [superior_subordinate] 胁迫委托：贝尔摩德用长期跟踪胁迫板仓，逼他为组织编写程序。<br>*原因：板仓并非组织成员，只是被胁迫的外包人员，用"上下级"类型只是近似。* | `lnk-bo-s21-01` |
| add | 集话映射 | **medium** | ep309 ↔ ch377（2002-11，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s21` |
| add | 事件 | high | PLOT e_gin（p_gin） ep311/ch383：琴酒识破柯南设下的交易圈套，带走软盘，并察觉到有人在调查组织。 | `evt-bo-s21-02` |

## §22 Four Porsches (Manga: 420-422, Anime 338-339)

新增事件 2，新增关系 1

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 关系 | **medium** | p_akai_fbi → p_haibara [friendship] 暗中保护：赤井一直暗中关注灰原，担心组织会找上她。<br>*原因：原文只写赤井跟着灰原去了咖啡店，保护的意图是推断出来的。* | `lnk-bo-s22-01` |
| add | 集话映射 | **medium** | ep338 ↔ ch420（2003-09，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s22` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep338/ch420：贝尔摩德以新出医生的身份上门给灰原看病，趁机在阿笠家装了窃听器。 | `evt-bo-s22-01` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep339/ch422：贝尔摩德烧掉雪莉的照片，宣称要亲自来找她。 | `evt-bo-s22-02` |

## §23 Hidden Bathroom Secret (Manga: 423-425, Anime: 340-341)

新增事件 2，新增关系 5

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 关系 | **medium** | p_atsushi_miyano → p_elena_miyano [family] 夫妻：宫野厚司与艾莲娜是夫妻，曾带着年幼的明美回到旧宅。<br>*原因：宫野厚司在正文中只以"Professor Miyano"出现，没有链接，是按姓名对应的。* | `lnk-bo-s23-03` |
| add | 关系 | **medium** | p_atsushi_miyano → p_miyano_shiho [family] 父女：宫野厚司是志保的父亲。<br>*原因：宫野厚司在正文中只以"Professor Miyano"出现，没有链接，是按姓名对应的。* | `lnk-bo-s23-04` |
| add | 集话映射 | **medium** | ep340 ↔ ch423（2003-10，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s23` |
| add | 事件 | high | PLOT e_miyano_shiho（p_haibara） ep341/ch425：柯南找到明美藏在旧宅浴室里的录音带，是母亲艾莲娜留给志保的生日寄语。 | `evt-bo-s23-01` |
| add | 事件 | high | PLOT e_vermouth（p_vermouth） ep341/ch425：贝尔摩德打电话给卡尔瓦多斯，商量要除掉"她"（雪莉或朱蒂）。 | `evt-bo-s23-02` |
| add | 关系 | high | p_elena_miyano → p_miyano_shiho [family] 母女：宫野艾莲娜为女儿志保录下每年的生日录音带。 | `lnk-bo-s23-01` |
| add | 关系 | high | p_elena_miyano → p_akemi [family] 母女：艾莲娜是明美的母亲，明美替她保管了留给妹妹的录音带。 | `lnk-bo-s23-02` |
| add | 关系 | high | p_vermouth → p_calvados [colleague] 同伙：贝尔摩德拉卡尔瓦多斯一起策划暗杀。 | `lnk-bo-s23-05` |

## §24 Showdown with Vermouth and the FBI (Manga: 429-434, Anime: 345)

新增事件 4，新增关系 6

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | EXPOSED e_vermouth（p_vermouth） ep345/ch433：贝尔摩德的多重身份被揭穿：新出医生、克丽丝·温亚德、莎朗·温亚德，也是杀害朱蒂父亲的凶手。<br>*原因：本节横跨第429–434话，身份被揭穿的具体话数是估计的。* | `evt-bo-s24-01` |
| add | 事件 | **medium** | DEATH e_calvados（p_calvados） ep345/ch434：卡尔瓦多斯被赤井打伤，又被贝尔摩德抛下，在码头开枪自杀。<br>*原因：原文只写他被赤井制服；他自杀身亡依据的是角色页面。* | `evt-bo-s24-02` |
| add | 事件 | **medium** | PLOT e_heiji（p_heiji） ep345/ch430：服部平次在化装舞会上假扮工藤新一，扰乱组织的判断。<br>*原因：具体话数是估计的。* | `evt-bo-s24-04` |
| add | 关系 | **medium** | p_vermouth → p_renya_karasuma [superior_subordinate] 直属老板：贝尔摩德直接联系组织老板，老板命她回到自己身边。<br>*原因：老板就是乌丸莲耶，这一点是后来才揭示的。* | `lnk-bo-s24-05` |
| add | 关系 | **medium** | p_akai_fbi → p_renya_karasuma [rivalry] "银色子弹"：包括老板在内的很多组织成员把赤井视为可能毁掉组织的银色子弹。<br>*原因：老板就是乌丸莲耶，这一点是后来才揭示的。* | `lnk-bo-s24-06` |
| add | 集话映射 | **medium** | ep345 ↔ ch429（2003-11，估算）<br>*原因：publicationDate 是根据已有映射按话数线性插值估算的。* | `map-s24` |
| add | 事件 | high | PLOT e_shinichi（p_conan） ep345/ch434：柯南录下了贝尔摩德拨打老板电话的按键音，以此逼她带自己去见老板。 | `evt-bo-s24-03` |
| add | 关系 | high | p_calvados → p_akai_fbi [rivalry] 被赤井击败：卡尔瓦多斯埋伏狙击，被赤井反制。 | `lnk-bo-s24-01` |
| add | 关系 | high | p_vermouth → p_akai_fbi [rivalry] 欲除掉"银色子弹"：贝尔摩德认为银色子弹有一颗就够了，毫不犹豫地想除掉赤井。 | `lnk-bo-s24-02` |
| add | 关系 | high | p_ran → p_haibara [friendship] 以身相护：兰挺身挡在灰原身前，不让任何人开枪。 | `lnk-bo-s24-03` |
| add | 关系 | high | p_jodie → p_vermouth [rivalry] 杀父仇人：贝尔摩德在20年前杀害了朱蒂身为FBI探员的父亲。 | `lnk-bo-s24-04` |

## §26 Assassination plot with Chianti, Korn, and Kir (Manga: 499-504, Anime: 425)

新增事件 2，新增关系 5

| 操作 | 类型 | 置信度 | 内容 | ID |
|---|---|---|---|---|
| add | 事件 | **medium** | PLOT e_gin（p_gin） ep425/ch499：琴酒召集基安蒂、科恩和基尔，策划一次暗杀行动。<br>*原因：动画第425集把漫画中多话的内容压缩成了一集。* | `evt-bo-s26-01` |
| patch | 纠错 | high | characterEvents/evt-015: {} → {"persona_id":"p_kir"}：本堂瑛海首次登场时用的是组织身份基尔（水无怜奈），补上 persona_id。 | `fix-bo-s26-01` |
| add | 事件 | high | PLOT e_hondou（p_kir） ep425/ch504：基尔执行任务时遭遇FBI，逃跑时撞车昏迷，被FBI带走。 | `evt-bo-s26-02` |
| add | 关系 | high | p_gin → p_chianti [superior_subordinate] 琴酒麾下狙击手：琴酒看中基安蒂的狙击本领，把她纳入行动小组。 | `lnk-bo-s26-01` |
| add | 关系 | high | p_gin → p_korn [superior_subordinate] 琴酒麾下狙击手：科恩同样是琴酒手下的狙击手。 | `lnk-bo-s26-02` |
| add | 关系 | high | p_chianti → p_korn [colleague] 狙击搭档：基安蒂与科恩经常搭档执行狙击任务。 | `lnk-bo-s26-03` |
| add | 关系 | high | p_kir → p_gin [colleague] 同伙：基尔以组织成员的身份参与琴酒的行动。 | `lnk-bo-s26-04` |
| add | 关系 | high | p_kir → p_yoko_okino [friendship] 朋友：水无怜奈以新闻主播的身份出场，是冲野洋子的朋友。 | `lnk-bo-s26-05` |
