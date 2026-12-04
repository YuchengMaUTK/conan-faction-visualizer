# 第四期：黑衣组织主线后半段数据 diff（关口 1 候选 + 关口 2 验收决定）

由 `npx tsx scripts/bo-timeline/phase4/build.ts` 从 `data-candidates/phase4/raw/items.json` 和 `scripts/bo-timeline/phase4/fixes.ts` 生成，请勿手改。关口 1 已通过验收；关口 2 按验收决定修改后，用 `build.ts --apply` 合进了 `public/conan-data.json`（diff 以合并前的 main 为基准）。

主来源：`Black_Organization_timeline` revid 394350，§25–§51（§26 之前第一期已处理）。补充来源：Volume_N 页、各话页面、动画篇章页、人物页和人物 timeline 页，revid 见 `data-candidates/phase4/pages.json`。读取方式同第一期：`scripts/bo-timeline/mw-client.ts`（同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存不提交）。description 是自己写的中文概括。

## 总览

- 事件 **62** 条：PLOT 46，DEATH 4，FAKE_DEATH 3，EXPOSED 7，DEFECT 0，JOIN 2（身份启用，均带 persona_id）
- relationshipEvents **1** 条
- 置信度：high 44 / medium 19 / low 0
- 与已有 revealedAt 冲突：**3** 处（只列出，没有改）
- 与已有揭晓点合并成一行的 EXPOSED：7 条（`evt-bo-s29-03`、`evt-bo-s29-04`、`evt-bo-s33-02`、`evt-bo-s33-04`、`evt-bo-s45-02`、`evt-bo-s50-03`、`evt-bo-s51-05`）
- 候选新篇章 **11** 个（不写进数据）；1110 话以后的事件 **7** 条，清单见 `POST-1110.md`
- 文件：`events.json`（事件）、`relationship-events.json`、`story-arcs.json`（候选篇章），格式同第一期 `section-*.json`（id / kind / data / persona_id / description / confidence / confidence_reason / source{page, section, revid, also[]}）

合并预演（`scripts/cache/phase4-preview.json`，用第一期 `applyCandidates` 合并后跑 `node scripts/validate-data.cjs`）：

```
Entities: 151
CharacterEvents: 257
Links: 304
RelationshipEvents: 4
StoryArcs: 24
Total Personas: 164
All checks passed!
```

## 一、与已有 revealedAt 冲突（3）

wiki 写的揭晓话数和我们记的不一样。每处后面是验收人的决定。

### §33 · `p_akai_okiya.revealedAt` — 我们：ep704 / ch824

| wiki 页面 | 位置 | 写的是 |
|---|---|---|
| [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | §33 | In chapter 823, … Okiya [is confirmed] to be Shuichi Akai → ch823 |
| [Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | Bell Tree Express Mystery (820–824 / 701–704) | At the end of chapter 824 Subaru opens his eyes, identical to Akai's → ch824（与我们一致，但只是暗示） |
| [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | §35 | Subaru Okiya is confirmed to be Akai in disguise（893–898 / 779–783） |
| [Volume 85](https://www.detectiveconanworld.com/wiki/Volume_85?oldid=415838) 415838 | File 897 剧透框 | Subaru Okiya is really Shuichi Akai in disguise → ch897 / ep783 |

wiki 三种说法：823、824（暗示）、897（正式揭开）。现有数据取 824 的暗示点；没有改。

**验收决定：** 保持 ch824 / ep704（防剧透取观众最早得知的时间点）；File 897 作为"正式确认"写进 evt-bo-s33-04 的 note。

### §29 · `p_akai_bo.revealedAt` — 我们：ep497 / ch599

| wiki 页面 | 位置 | 写的是 |
|---|---|---|
| [Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886 | File 599 "Akai's Past" | 漫画 599 与我们一致 |
| [Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | The Black Organization's counterattack (Manga: 599-605, Anime: 498-503) | 詹姆斯讲述赤井往事的一段被归在动画 498–503 → 动画集数可能是 498 而不是 497 |
| [Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891 | Awakening (Manga: 598-599, Anime: 497) | 动画 497 对应 598–599 → 支持 497 |

动画集数 497 / 498 两种归法，漫画 599 一致；没有改。

**验收决定：** 保持 ep497（Clash of Red and Black 页把 598–599 话明确对到第 497 集）。

### §29 · `link p_akai_fbi ↔ p_andre_camel「FBI 同事（卡迈尔因当年失误对赤井心怀愧疚）」.revealedAt` — 我们：ep497 / ch599

| wiki 页面 | 位置 | 写的是 |
|---|---|---|
| [Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886 | File 607 "Camel's Past" | 卡迈尔坦白当年的失误在 File 607 |
| [Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891 | Innocence (Manga: 605-608, Anime: 502) | 动画 502 |

label 里"因当年失误心怀愧疚"这部分要到 ch607 / ep502 才揭晓，比现有 revealedAt 晚；可以把 revealedAt 改到 ch607 / ep502，或者把 label 改成不含失误的说法。没有改。

**验收决定：** label 不动，revealedAt 改为 ch607 / ep502（fix4-link-akai-camel）。

## 关口 2：按验收决定应用的修改（15）

| ID | 类型 | 内容 |
|---|---|---|
| `fix4-link-akai-camel` | patchLink | 关系 p_akai_fbi ↔ p_andre_camel「FBI 同事（卡迈尔因当年失误对赤井心怀愧疚）」revealedAt {"episodeIndex":497,"chapterIndex":599} → ch607 / ep502（卡迈尔坦白当年失误的一话，Volume 58 File 607 / Clash of Red and Black ep502）；label 不动 |
| `fix4-okiya-keep` | note | p_akai_okiya.revealedAt 保持 ch824 / ep704（读者在列车结尾看到那双眼睛就等于揭晓）；File 897 是正式确认，写进 evt-bo-s33-04 的 note |
| `fix4-moroboshi-keep` | note | p_akai_bo.revealedAt 保持 ep497（Clash of Red and Black 页把 598–599 话对到第 497 集） |
| `fix4-asaka` | addPersona | 若狭留美新增身份 p_asaka「浅香」（hiddenUntilRevealed，revealedAt ch1109 / ep1167）；头像沿用若狭本人（揭晓前不显示）<br>*说明：The Queen's Gambit（File 1109）里柯南和赤井确认若狭就是浅香。* |
| `fix4-asaka-links` | patchLink | 17 年前以浅香身份成立的关系改挂到 p_asaka：p_amanda_hughes「养母与养女（浅香是她的保镖）」、p_kohji_haneda「十七年前把她藏在书柜里救了她」（revealedAt 都是 ch1109 / ep1167，不变）<br>*说明：保留在 p_rumi_wakasa 上：与赤井务武「十七年前曾挺身保护她」（revealedAt ch1099 / ep1149，是若狭在海滨案里自己的回忆，早于浅香揭晓，挂到隐藏身份会违反"关系不能早于隐藏身份揭晓"）；与朗姆「复仇对象」、黑田、小林、柯南、灰原（都是现在的若狭）。* |
| `fix4-scotch-death` | patchEvent | evt-bo-scotch-death（DEATH ch937 / ep836）去掉 persona_id，作用于整个 e_hiromitsu_morofushi<br>*说明：带 persona_id 的 DEATH 现在只作用于那个身份；苏格兰的死就是诸伏景光本人的死，挂在 p_scotch 上会让 File 1021 合并后的诸伏景光显示为存活。* |
| `fix4-map-1077` | episodeChapterMapping | 集话映射 ep1077 ↔ ch1105 → ep1077 ↔ ch1061（FBI 连续杀害事件：动画 1077–1079 = 漫画 1061–1066，Volume 100 / Kanenori Wakita 页）<br>*说明：publicationDate 保留 2023-04（第 1077 集的播出月）。* |
| `fix4-arc-011` | storyArc | arc-011 警察学校篇 {"ep":[1027,1031],"ch":[1061,1066]} → 动画 ep1029–1061，无漫画话数<br>*说明：警察学校篇是外传漫画《Wild Police Story》，不在正篇漫画里（所以漫画模式下没有这个标签）；动画分五集播出：CASE.松田阵平 ep1029、伊达航 ep1038、萩原研二 ep1042、诸伏景光 ep1061，降谷零是 R133（重制版编号，不计）。来源：Police Academy Arc Wild Police Story CASE.* 各页。* |
| `fix4-arc-012` | storyArc | arc-012 FBI连续杀害事件 startChapterIndex 1062 → 1061 |
| `fix4-arc-013` | storyArc | arc-013 混沌篇 去掉 startEpisodeIndex（原来照抄了 1144）：File 1144 还没有动画化，动画模式下不显示这个标签<br>*说明：Volume 108 各话页面的 anime 栏为空。* |
| `fix4-status-e_rikumichi_kusuda` | entityStatus | e_rikumichi_kusuda status alive → dead（DEATH 事件用本期的 evt-bo-s29-02） |
| `fix4-status-e_ethan_hondou` | entityStatus | e_ethan_hondou status alive → dead（DEATH 事件用本期的 evt-bo-s29-05） |
| `fix4-bourbon-silhouette` | patchPersona | p_furuya_bourbon 加 silhouetteUntilRevealed：revealedAt（File 823 / ep704）之前一律画成"波本 ?"剪影，揭晓合并后才用安室的头像<br>*说明：验收意见：File 793–823（动画 667–704）之间用安室的脸就是剧透。* |
| `fix4-akemi-anime` | firstAppearance | 宫野明美 动画首次登场 ep13 → ep128（漫画保持 File 13），JOIN evt-006 同步改为 ep128 / ch13<br>*说明：Akemi Miyano 页 revid 407671 的 infobox：动画第 13 集的登场在第 128 集重新改编时被忽略（"She is reintroduced in 128, though her previous appearance is ignored"）；first_appearance.note 写明了原因。* |
| `fix4-arc-levels` | storyArc | storyArcs 加 level：现有 13 个为 level 1；新增 level 2 子篇章 11 个（arc-201 黑色冲击、arc-202 本堂瑛祐篇、arc-203 疤痕赤井篇、arc-204 神秘列车篇、arc-205 朗姆的三种传闻、arc-206 羽田浩司案（17 年前）、arc-207 老板身份揭晓、arc-208 玛丽变小之谜、arc-209 猎捕浅香（17 年前的真相）、arc-210 混沌：朗姆与若狭正面交锋、arc-211 恐吓记者杀人事件（玛丽暴露）） |

代码侧（同一个 PR）：CharacterEvent.revealedAt（FAKE_DEATH 揭晓前按死亡显示）、带 persona_id 的 JOIN / DEATH / FAKE_DEATH 只作用于该身份、动画模式下只有话数且超出最后一条集话映射的事件不显示、StoryArc.level（level 2 只作气泡副标题和大事记小节标题）、带代号的黑方身份 JOIN 可以早于 first_appearance（File 793 之前波本画成剪影）。

## 二、低置信度条目（low 0 / medium 19，按小节）

### §25 Boss's phone number

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 工藤新一<br>`p_conan`（江户川柯南） | ep394 / ch475 | 柯南根据之前录下的按键音推出了组织老板的联络号码，灰原警告他那是不能打开的"潘多拉魔盒"，托高木去查只会害死高木。<br>*原因：wiki 只写"动画第394集"，漫画话数取该集所在案件的第一话（475），具体哪一话未写明。* | §25 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Big Adventure in the Eccentric Mansion](https://www.detectiveconanworld.com/wiki/Big_Adventure_in_the_Eccentric_Mansion?oldid=407717) 407717 | `evt-bo-s25-01` |

### §27 The Shadow of the Black Organization (Manga: 550-555, Anime: 462-465)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 本堂瑛祐<br>`p_eisuke_hondou`（本堂瑛祐） | ep462 / ch550 | 柯南发现转学生本堂瑛祐总把话题引到水无怜奈身上，还和她用同样的测谎手法，开始怀疑他与组织有关。<br>*原因：这一节横跨 550–555 / 462–465，原文没有写是哪一话，取本节第一话/集。* | §27 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 | `evt-bo-s27-02` |

### §28 Whereabouts of the Black Photograph (Manga: 582-584, Anime: 484-485)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 本堂瑛祐<br>`p_eisuke_hondou`（本堂瑛祐） | ep485 / ch584 | 柯南继续追查本堂瑛祐和他的父亲，怀疑这对父子与水无怜奈、与组织都有牵连。<br>*原因：原文只概括了这一节的调查方向，没有具体情节；取本节最后一话/集。* | §28 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | `evt-bo-s28-01` |

### §29 The Clash of Red and Black (Manga: 595-609, Anime: 491-504)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 楠田陆道<br>`p_rikumichi_kusuda`（楠田陆道） | ep496 / ch597 | 楠田陆道假装颈椎扭伤住进杯户中央医院，暗中搜寻被 FBI 藏起来的基尔；柯南和赤井从三名可疑病人里锁定了他。<br>*原因：「冒牌病人」一段是 595–597 / 495–496，锁定楠田的具体一话未写明，取 597 / 496。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Rikumichi Kusuda](https://www.detectiveconanworld.com/wiki/Rikumichi_Kusuda?oldid=415332) 415332 | `evt-bo-s29-01` |
| **medium** | SEPARATED<br>关系状态 | `rel-akai_bo-akemi` | ep497 / ch599 | 赤井暴露离开组织后与明美分开；明美死前发给他的最后一封短信问：如果她脱离组织，能不能真正和她交往。<br>*原因：两人分开发生在正篇之前，时间点取 wiki 首次讲出这段往事的一话/集；对应已有关系 p_akai_bo ↔ p_akemi（status 已是 SEPARATED）。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `revt-bo-s29-01` |
| **medium** | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep501 / ch605 | 琴酒觉得 FBI 这次出手太消极，怀疑赤井另有图谋；BOSS 据此要求基尔亲手杀掉赤井，证明自己的忠诚。<br>*原因：「十三号星期五」一段是 605–608 / 501，具体哪一话未写明，取第一话。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s29-06` |

### §31 Ambush for Scar Akai (Manga: 700-704, Anime: 578-581)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep578 / ch700 | 新闻画面里拍到一个长得像赤井、脸上有烧伤疤的男人出现在米花百货，琴酒带着伏特加、基安蒂和科恩在外面埋伏这个"伤疤赤井"。<br>*原因：Volume 67 只在 File 700 写了组织在调查赤井之死，埋伏的具体一话未写明；取本节第一话/集。* | §31 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 67](https://www.detectiveconanworld.com/wiki/Volume_67?oldid=409916) 409916<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s31-01` |
| **medium** | PLOT<br>剧情 | 本堂瑛海<br>`p_kir`（水无怜奈） | ep581 / ch704 | 琴酒因"伤疤赤井"再次怀疑基尔，基尔反问：叫她爆头、约在来叶山的都是琴酒自己，她哪有机会做手脚？加上贝尔摩德出面，琴酒才作罢。<br>*原因：人物页只写在这一案中，具体一话未写明，取本节最后一话/集。* | §31 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 | `evt-bo-s31-02` |

### §33 Bourbon and Vermouth aboard the Mystery Train (Manga: 818-824, Anime: 701-704)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep703 / ch822 | 贝尔摩德扮成"伤疤赤井"引开世良，又瞒着波本改动计划，打算让雪莉和货车厢一起被炸掉。<br>*原因：原文没有写是哪一话，按列车上的情节顺序估在 822 / 703。* | §33 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s33-01` |

### §35 Akai's Return and Bourbon's True Identity (Manga: 893-898, Anime 779-783)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep780 / ch893 | 贝尔摩德扮成朱蒂向卡迈尔套话，得知楠田陆道当年是在车里开枪自尽的。<br>*原因：发生在本节第一话（893 / 780，教师坠楼案结尾），揭晓她扮的是朱蒂要到下一集 781。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 | `evt-bo-s35-01` |
| **medium** | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep783 / ch898 | 波本对贝尔摩德谎称已经确认赤井死了，替赤井和基尔守住了秘密；他还暗示自己知道贝尔摩德与 BOSS 的关系。<br>*原因：Vermouth timeline 写在动画第783集，漫画话数未写明，取本节最后一话（898）。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731<br>[Volume 85](https://www.detectiveconanworld.com/wiki/Volume_85?oldid=415838) 415838 | `evt-bo-s35-05` |
| **medium** | PLOT<br>剧情 | 本堂瑛海<br>`p_kir`（水无怜奈） | ep783 / ch898 | 基尔发邮件提醒赤井：组织里一个代号"朗姆"、接近 BOSS 的人物开始行动了；赤井告诫 FBI 同伴，此人比琴酒更可怕。<br>*原因：原文列在本节最后一条，没有写是哪一话，取本节最后一话/集。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Ai Haibara timeline](https://www.detectiveconanworld.com/wiki/Ai_Haibara_timeline?oldid=410503) 410503 | `evt-bo-s35-06` |

### §38 Hyoue Kuroda

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 黑田兵卫<br>`p_hyoue_kuroda`（黑田兵卫） | ep815 / ch920 | 长野县警的黑田兵卫调任警视厅，接替松本清长；他身材魁梧、头发花白、一只眼受过伤，成了柯南心中朗姆的第一个嫌疑人，但灰原说没在他身上感到组织的气息。<br>*原因：嫌疑人的说法来自 wiki 归纳，不是某一话的情节；时间点取他调任警视厅的那一话（920 / 815），灰原的判断在稍后的 925–927。* | §38 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 | `evt-bo-s38-01` |

### §42 Rumi Wakasa and Kanenori Wakita

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 胁田兼则<br>`p_kanenori_wakita`（胁田兼则） | ep895 / ch977 | 毛利事务所隔壁伊吕波寿司的新师傅胁田兼则戴着眼罩，推理也有一手，案后拜小五郎为师；他身材高大、上了年纪、左眼受伤，被柯南列为朗姆的第三个嫌疑人。<br>*原因："第三个嫌疑人"是 wiki 的归纳；时间点取他拜师的那一案最后一话/集（977 / 895）。* | §42 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | `evt-bo-s42-01` |
| **medium** | PLOT<br>剧情 | 若狭留美<br>`p_rumi_wakasa`（若狭留美） | ep910 / ch989 | 露营焚烧帐篷案中，若狭留美听到"义眼"时神色大变，见到黑田也愣住；灰原发现她右眼看不见，柯南还瞥见她口袋里有个像将棋棋子的东西——她成了朗姆的第二个嫌疑人。<br>*原因："第二个嫌疑人"是 wiki 的归纳；时间点取该案最后一话/集（989 / 910）。* | §42 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | `evt-bo-s42-02` |

### §50 Eliminating FBI (Manga: 1061-1066, Anime: 1077-1079)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | FAKE_DEATH<br>假死 | 安德烈·卡迈尔<br>`p_andre_camel`（安德烈·卡迈尔） | ep1079 / ch1065 | 卡迈尔在海猿岛被组织围捕，靠赤井和柯南事先藏在针织帽里的血包和纸堆演了一出"被琴酒击毙"，组织以为已经除掉了他。<br>*原因：假死发生在「猎人与猎物」（File 1065），手法在 File 1066 揭开；动画第 1077–1079 集对应 1061–1066，取最后一集 1079。*<br>*说明：revealedAt = ch1066 / ep1079：手法在 File 1066 揭开（Volume 100 剧透框），取这一篇的最后一话 / 最后一集。* | §50 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Andre Camel](https://www.detectiveconanworld.com/wiki/Andre_Camel?oldid=407634) 407634<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068<br>[Volume 100](https://www.detectiveconanworld.com/wiki/Volume_100?oldid=414092) 414092 | `evt-bo-s50-02` |

### §51 Hunting Asaka (Manga: 1103-1109, Anime: 1164-1167)

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 羽田浩司<br>`p_kohji_haneda`（羽田浩司） | ep1166 / ch1107 | 回忆 17 年前：朗姆为逼阿曼达为组织效力而搜捕她的保镖浅香，阿曼达吞下毒药拒绝；羽田浩司把浅香藏进书架、把"角行"护身符交给她，自己被朗姆杀害，临死前用碎镜留下"CARASUMA"。<br>*原因：回忆分布在 File 1106–1108（动画 1165–1167），取 Rum 闯入羽田房间的「看守楼角」（File 1107 / 动画 1166）。* | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486<br>[Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688<br>[The Watchtower Bishop](https://www.detectiveconanworld.com/wiki/The_Watchtower_Bishop?oldid=389452) 389452 | `evt-bo-s51-02` |

### 1110 话以后（时间线页没有覆盖）

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 安德烈·卡迈尔<br>`p_andre_camel`（安德烈·卡迈尔） | — / ch1147 | 卡迈尔在命案现场与胁田兼则相遇，两人都认出了对方就是两年前仓库里的那个人。<br>*原因：这一话的 wiki 页面没有剧情概要，只在"Referencing"一栏写了这一点；未动画化，不填 episodeIndex（动画模式下不显示）。* | [The Crucial Moment of Chaos](https://www.detectiveconanworld.com/wiki/The_Crucial_Moment_of_Chaos?oldid=404606) 404606 | `evt-bo-p1110-04` |
| **medium** | PLOT<br>剧情 | 若狭留美<br>`p_rumi_wakasa`（若狭留美） | — / ch1149 | 若狭凭声音认出胁田兼则就是朗姆，在案发现场一直盯着他、不让他离开；案子一破她就当面拦人，朗姆用牙齿敲出摩斯电码召来手下开车撞进公寓制造混乱，趁乱脱身。<br>*原因：话页没有剧情概要；内容取自 Rumi Wakasa 页和 Volume 108 的剧透框，具体一话取摩斯电码那一话（File 1149）。未动画化，不填 episodeIndex（动画模式下不显示）。* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486<br>[Volume 108](https://www.detectiveconanworld.com/wiki/Volume_108?oldid=416083) 416083 | `evt-bo-p1110-05` |

## 三、按小节的完整清单

### §25 Boss's phone number（无编号小节）

范围：漫画 466–478，动画 374–396。小节标题没有话数；范围取正文列出的两个案件（466–474 / 374–387）和正文提到的动画第394集所在案件「怪人宅邸的大冒险」（475–478 / 394–396）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 工藤新一<br>`p_conan`（江户川柯南） | ep394 / ch475 | 柯南根据之前录下的按键音推出了组织老板的联络号码，灰原警告他那是不能打开的"潘多拉魔盒"，托高木去查只会害死高木。<br>*原因：wiki 只写"动画第394集"，漫画话数取该集所在案件的第一话（475），具体哪一话未写明。* | §25 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Big Adventure in the Eccentric Mansion](https://www.detectiveconanworld.com/wiki/Big_Adventure_in_the_Eccentric_Mansion?oldid=407717) 407717 | `evt-bo-s25-01` |

### §27 The Shadow of the Black Organization (Manga: 550-555, Anime: 462-465)

范围：漫画 550–555，动画 462–465（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 赤井秀一<br>`p_akai_fbi`（赤井秀一） | ep462 / ch550 | FBI 商量如何处置昏迷中的水无怜奈，赤井主张把她当作引组织上钩的诱饵。 | §27 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s27-01` |
| **medium** | PLOT<br>剧情 | 本堂瑛祐<br>`p_eisuke_hondou`（本堂瑛祐） | ep462 / ch550 | 柯南发现转学生本堂瑛祐总把话题引到水无怜奈身上，还和她用同样的测谎手法，开始怀疑他与组织有关。<br>*原因：这一节横跨 550–555 / 462–465，原文没有写是哪一话，取本节第一话/集。* | §27 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 | `evt-bo-s27-02` |

### §28 Whereabouts of the Black Photograph (Manga: 582-584, Anime: 484-485)

范围：漫画 582–584，动画 484–485（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 本堂瑛祐<br>`p_eisuke_hondou`（本堂瑛祐） | ep485 / ch584 | 柯南继续追查本堂瑛祐和他的父亲，怀疑这对父子与水无怜奈、与组织都有牵连。<br>*原因：原文只概括了这一节的调查方向，没有具体情节；取本节最后一话/集。* | §28 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | `evt-bo-s28-01` |

### §29 The Clash of Red and Black (Manga: 595-609, Anime: 491-504)

范围：漫画 595–609，动画 491–504（取自小节标题）。

*这一节在 wiki 上只有标题、正文为空，全部事件取自补充来源（动画篇章页 Clash of Red and Black、Volume 57–59、相关人物页）。*

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 楠田陆道<br>`p_rikumichi_kusuda`（楠田陆道） | ep496 / ch597 | 楠田陆道假装颈椎扭伤住进杯户中央医院，暗中搜寻被 FBI 藏起来的基尔；柯南和赤井从三名可疑病人里锁定了他。<br>*原因：「冒牌病人」一段是 595–597 / 495–496，锁定楠田的具体一话未写明，取 597 / 496。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Rikumichi Kusuda](https://www.detectiveconanworld.com/wiki/Rikumichi_Kusuda?oldid=415332) 415332 | `evt-bo-s29-01` |
| high | DEATH<br>死亡 | 楠田陆道<br>`p_rikumichi_kusuda`（楠田陆道） | ep497 / ch598 | 楠田被 FBI 识破后驾车逃走，被赤井追上时开枪自尽；他的死只有 FBI 和柯南知道。<br>*说明：楠田的 entity 现在 status=alive，合并后由这条 DEATH 决定状态。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886<br>[Rikumichi Kusuda](https://www.detectiveconanworld.com/wiki/Rikumichi_Kusuda?oldid=415332) 415332 | `evt-bo-s29-02` |
| high | EXPOSED<br>暴露/揭晓 | 赤井秀一<br>`p_akai_bo`（诸星大） | ep497 / ch599 | 詹姆斯向柯南讲出赤井的过去：他曾化名诸星大、借宫野明美接近组织，拿到代号"莱伊"后因 FBI 抓捕琴酒的行动失误而暴露，被迫离开组织。<br>*合并：与 p_akai_bo 的 revealedAt 同一点，大事记显示为一行*<br>*说明：与 p_akai_bo.revealedAt（ep497 / ch599）同一点，大事记合并成一行。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068<br>[Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886 | `evt-bo-s29-03` |
| **medium** | SEPARATED<br>关系状态 | `rel-akai_bo-akemi` | ep497 / ch599 | 赤井暴露离开组织后与明美分开；明美死前发给他的最后一封短信问：如果她脱离组织，能不能真正和她交往。<br>*原因：两人分开发生在正篇之前，时间点取 wiki 首次讲出这段往事的一话/集；对应已有关系 p_akai_bo ↔ p_akemi（status 已是 SEPARATED）。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `revt-bo-s29-01` |
| high | EXPOSED<br>暴露/揭晓 | 本堂瑛海<br>`p_hondou`（本堂瑛海） | ep500 / ch604 | 水无怜奈的真实身份揭开：她是潜入组织的 CIA 探员本堂瑛海，瑛祐是她的亲弟弟；她答应与 FBI 合作，重新回到组织卧底。<br>*合并：与 p_hondou, p_kir 的 revealedAt 同一点，大事记显示为一行*<br>*说明：与 p_hondou / p_kir 的 revealedAt（ep500 / ch604）同一点，大事记合并成一行。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886<br>[Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891 | `evt-bo-s29-04` |
| high | DEATH<br>死亡 | 本堂伊森<br>`p_ethan_hondou`（本堂伊森） | ep500 / ch604 | 回忆揭示：CIA 卧底本堂伊森为保住女儿瑛海的身份，让组织以为是她亲手杀了自己，随后自尽。死亡发生在正篇之前。<br>*说明：按第一、三期做法，正篇之前的死亡记在揭晓的那一话/集（同苏格兰）。本堂伊森的 entity 现在 status=alive。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886<br>[Ethan Hondou](https://www.detectiveconanworld.com/wiki/Ethan_Hondou?oldid=407637) 407637 | `evt-bo-s29-05` |
| **medium** | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep501 / ch605 | 琴酒觉得 FBI 这次出手太消极，怀疑赤井另有图谋；BOSS 据此要求基尔亲手杀掉赤井，证明自己的忠诚。<br>*原因：「十三号星期五」一段是 605–608 / 501，具体哪一话未写明，取第一话。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s29-06` |
| high | PLOT<br>剧情 | 安德烈·卡迈尔<br>`p_andre_camel`（安德烈·卡迈尔） | ep502 / ch607 | 卡迈尔向朱蒂坦白：两年前 FBI 在仓库设伏抓琴酒时，他被一个可疑的老人套出了行动，害得赤井在组织里暴露、明美因此被杀。<br>*说明：那个老人后来（File 1066）揭晓是朗姆，这里不写，免得剧透。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 58](https://www.detectiveconanworld.com/wiki/Volume_58?oldid=402886) 402886<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891 | `evt-bo-s29-07` |
| high | FAKE_DEATH<br>假死 | 赤井秀一<br>`p_akai_fbi`（赤井秀一） | ep504 / ch609 | 来叶山上，基尔在琴酒的监视下枪击赤井的胸口和头部，再把他的卡车连同"尸体"一起炸毁，以此重新取得组织的信任。<br>*说明：描述按揭晓前的视角写。revealedAt = ch824 / ep704（与冲矢昴 = 赤井的揭晓点相同，验收决定）：之前按死亡显示，之后按存活显示，档案卡保留"假死（已揭晓）"。* | §29 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 59](https://www.detectiveconanworld.com/wiki/Volume_59?oldid=403848) 403848<br>[Clash of Red and Black](https://www.detectiveconanworld.com/wiki/Clash_of_Red_and_Black?oldid=412891) 412891<br>[Akai's fake death technique](https://www.detectiveconanworld.com/wiki/Akai's_fake_death_technique?oldid=408598) 408598 | `evt-bo-s29-08` |

### §30 Bourbon, Subaru Okiya, and Scar Akai（无编号小节）

范围：漫画 622–624，动画 509–510。小节标题没有话数；正文是「红白黄纵火案」（622–624 / 509–510），话数取自 Rei Furuya timeline 和 Shuichi Akai timeline。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 本堂瑛海<br>`p_kir`（水无怜奈） | ep509 / ch622 | 基尔向 FBI 通风报信：组织启用了擅长推理和情报收集的新成员"波本"，专门负责搜寻雪莉。 | §30 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786<br>[Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 | `evt-bo-s30-01` |
| high | PLOT<br>剧情 | 赤井秀一<br>`p_akai_okiya`（冲矢昴） | ep510 / ch624 | 公寓被烧掉的研究生冲矢昴经柯南牵线住进了工藤宅；灰原第一次见到他时就感到了组织成员的气息。 | §30 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s30-02` |
| high | JOIN<br>身份启用 | 降谷零<br>`p_furuya_bourbon`（波本） | ep509 / ch622 | 组织启用新成员"波本"：代号第一次被提到，本人还没有露面。<br>*说明：验收决定：带代号的黑方身份可以早于 entity 的 first_appearance（validate-data 已放开这一种）。File 793 之前画成"波本 ?"剪影，不显示安室的脸。* | §30 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s30-03` |

### §31 Ambush for Scar Akai (Manga: 700-704, Anime: 578-581)

范围：漫画 700–704，动画 578–581（取自小节标题）。

*这一节在 wiki 上只有标题、正文为空，事件取自补充来源（Volume 67、Shuichi Akai timeline、Hidemi Hondou）。*

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep578 / ch700 | 新闻画面里拍到一个长得像赤井、脸上有烧伤疤的男人出现在米花百货，琴酒带着伏特加、基安蒂和科恩在外面埋伏这个"伤疤赤井"。<br>*原因：Volume 67 只在 File 700 写了组织在调查赤井之死，埋伏的具体一话未写明；取本节第一话/集。* | §31 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 67](https://www.detectiveconanworld.com/wiki/Volume_67?oldid=409916) 409916<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s31-01` |
| **medium** | PLOT<br>剧情 | 本堂瑛海<br>`p_kir`（水无怜奈） | ep581 / ch704 | 琴酒因"伤疤赤井"再次怀疑基尔，基尔反问：叫她爆头、约在来叶山的都是琴酒自己，她哪有机会做手脚？加上贝尔摩德出面，琴酒才作罢。<br>*原因：人物页只写在这一案中，具体一话未写明，取本节最后一话/集。* | §31 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 | `evt-bo-s31-02` |

### §32 Masumi Sera and Tooru Amuro（无编号小节）

范围：漫画 768–793，动画 646–667。正文只有一行「ANIME 646-647」。世良真纯（ep646 / ch768）和安室透（ep667 / ch793）的首次登场已有 JOIN，没有新事件。

（无新事件）

### §33 Bourbon and Vermouth aboard the Mystery Train (Manga: 818-824, Anime: 701-704)

范围：漫画 818–824，动画 701–704（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep703 / ch822 | 贝尔摩德扮成"伤疤赤井"引开世良，又瞒着波本改动计划，打算让雪莉和货车厢一起被炸掉。<br>*原因：原文没有写是哪一话，按列车上的情节顺序估在 822 / 703。* | §33 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s33-01` |
| high | EXPOSED<br>暴露/揭晓 | 降谷零<br>`p_furuya_bourbon`（波本） | ep704 / ch823 | 神秘列车上，安室透在"雪莉"面前自报代号波本，还承认之前在朱蒂和卡迈尔面前出现的"伤疤赤井"是他扮的，用来试探赤井是不是真的死了。<br>*合并：与 p_furuya_amuro, p_furuya_bourbon 的 revealedAt 同一点，大事记显示为一行*<br>*说明：与 p_furuya_bourbon / p_furuya_amuro 的 revealedAt（ep704 / ch823）同一点，大事记合并成一行；wiki §33 也写的是 chapter 823。* | §33 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s33-02` |
| high | FAKE_DEATH<br>假死 | 宫野志保<br>`p_miyano_shiho`（宫野志保） | ep704 / ch824 | 货车厢被炸毁，组织以为雪莉已经死了；其实那是柯南请怪盗基德假扮的雪莉，基德乘滑翔翼脱身。<br>*说明：revealedAt = ch824 / ep704：同一话里就揭开了被炸的是基德（Volume 78 File 824 剧透框）。只作用于 p_miyano_shiho（雪莉），灰原哀不受影响。* | §33 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Ai Haibara timeline](https://www.detectiveconanworld.com/wiki/Ai_Haibara_timeline?oldid=410503) 410503<br>[Volume 78](https://www.detectiveconanworld.com/wiki/Volume_78?oldid=412850) 412850 | `evt-bo-s33-03` |
| high | EXPOSED<br>暴露/揭晓 | 赤井秀一<br>`p_akai_okiya`（冲矢昴） | ep704 / ch824 | 列车一案的最后，冲矢昴睁开眼睛看着贝尔摩德和波本——那双眼睛和赤井秀一一模一样。<br>*合并：与 p_akai_okiya 的 revealedAt 同一点，大事记显示为一行*<br>*说明：按验收决定保持 p_akai_okiya.revealedAt（ch824 / ep704）：读者看到这双眼睛就等于揭晓；File 897（Volume 85）是正式确认。* | §33 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s33-04` |

### §34 Bourbon Returns（无编号小节）

范围：漫画 825–827，动画 705–706。小节标题没有话数；正文对应「网球聚会」一案的结尾（827 / 706），话数取自 Vermouth timeline。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep706 / ch827 | 贝尔摩德遵守对有希子的承诺，对波本谎称已经"把雪莉送进了坟墓"。 | §34 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 | `evt-bo-s34-01` |
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep706 / ch827 | 波本决定继续留在毛利小五郎身边——他对"沉睡的小五郎"和那个叫柯南的孩子产生了兴趣。 | §34 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 | `evt-bo-s34-02` |

### §35 Akai's Return and Bourbon's True Identity (Manga: 893-898, Anime 779-783)

范围：漫画 893–898，动画 779–783（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep780 / ch893 | 贝尔摩德扮成朱蒂向卡迈尔套话，得知楠田陆道当年是在车里开枪自尽的。<br>*原因：发生在本节第一话（893 / 780，教师坠楼案结尾），揭晓她扮的是朱蒂要到下一集 781。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 | `evt-bo-s35-01` |
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep781 / ch894 | 波本推断出赤井假死的手法，亲自登门工藤宅与冲矢昴对质，同时派同伴在来叶山围堵朱蒂和卡迈尔。 | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s35-02` |
| high | PLOT<br>剧情 | 赤井秀一<br>`p_akai_fbi`（赤井秀一） | ep783 / ch897 | 赤井秀一在来叶山现身截住公安的人，在电话里叫出波本的本名降谷零，并为"那个人"的事向他致歉；真相揭开：来叶山的死是他与柯南、基尔联手设计的假死，烧焦的尸体是楠田陆道，冲矢昴就是他的变装。 | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 85](https://www.detectiveconanworld.com/wiki/Volume_85?oldid=415838) 415838<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068<br>[Akai's fake death technique](https://www.detectiveconanworld.com/wiki/Akai's_fake_death_technique?oldid=408598) 408598 | `evt-bo-s35-03` |
| high | PLOT<br>剧情 | 工藤优作<br>`p_yusaku_kudo`（工藤优作） | ep783 / ch897 | 在工藤宅与波本对质的"冲矢昴"其实是工藤优作的变装，为的是洗清冲矢昴是赤井的嫌疑。 | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s35-04` |
| **medium** | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep783 / ch898 | 波本对贝尔摩德谎称已经确认赤井死了，替赤井和基尔守住了秘密；他还暗示自己知道贝尔摩德与 BOSS 的关系。<br>*原因：Vermouth timeline 写在动画第783集，漫画话数未写明，取本节最后一话（898）。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731<br>[Volume 85](https://www.detectiveconanworld.com/wiki/Volume_85?oldid=415838) 415838 | `evt-bo-s35-05` |
| **medium** | PLOT<br>剧情 | 本堂瑛海<br>`p_kir`（水无怜奈） | ep783 / ch898 | 基尔发邮件提醒赤井：组织里一个代号"朗姆"、接近 BOSS 的人物开始行动了；赤井告诫 FBI 同伴，此人比琴酒更可怕。<br>*原因：原文列在本节最后一条，没有写是哪一话，取本节最后一话/集。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Ai Haibara timeline](https://www.detectiveconanworld.com/wiki/Ai_Haibara_timeline?oldid=410503) 410503 | `evt-bo-s35-06` |
| high | JOIN<br>身份启用 | 胁田兼则<br>`p_rum`（朗姆） | ep783 / ch898 | 组织二号人物"朗姆"的代号第一次出现（本人还没有露面）。<br>*说明：验收决定保留：从这一话起 p_rum 作为黑区的"朗姆 ?"剪影节点出现，File 1066 再和胁田合并。* | §35 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Ai Haibara timeline](https://www.detectiveconanworld.com/wiki/Ai_Haibara_timeline?oldid=410503) 410503 | `evt-bo-s35-07` |

### §36 Rum（无编号小节）

空标题（没有正文），实际是 §37–§42 这组小节的总标题。

（无新事件）

### §37 The 3 Descriptions of Rum (Manga: File 906-908 ; Anime: 792-793)

范围：漫画 906–908，动画 792–793（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 宫野志保<br>`p_haibara`（灰原哀） | ep793 / ch908 | 灰原告诉柯南：朗姆是组织的二号人物，传闻里有魁梧大汉、女人气的男人、老人三种样子；案子结束后她又想起，朗姆在一次事故中失去了一只眼睛，装的是义眼。 | §37 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Ai Haibara timeline](https://www.detectiveconanworld.com/wiki/Ai_Haibara_timeline?oldid=410503) 410503 | `evt-bo-s37-01` |

### §38 Hyoue Kuroda（无编号小节）

范围：漫画 913–927，动画 810–823。小节标题没有话数；话数取自 Hyoue Kuroda 页（初登场 913–917、调任警视厅 918–920、灰原的判断 925–927）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 黑田兵卫<br>`p_hyoue_kuroda`（黑田兵卫） | ep815 / ch920 | 长野县警的黑田兵卫调任警视厅，接替松本清长；他身材魁梧、头发花白、一只眼受过伤，成了柯南心中朗姆的第一个嫌疑人，但灰原说没在他身上感到组织的气息。<br>*原因：嫌疑人的说法来自 wiki 归纳，不是某一话的情节；时间点取他调任警视厅的那一话（920 / 815），灰原的判断在稍后的 925–927。* | §38 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 | `evt-bo-s38-01` |

### §39 Kohji Haneda's Murder Case from 17 years Ago (Manga: 948-950, Anime: 861-862)

范围：漫画 948–950，动画 861–862（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | DEATH<br>死亡 | 羽田浩司<br>`p_kohji_haneda`（羽田浩司） | ep861 / ch948 | 回忆：17 年前，棋士羽田浩司在美国参赛期间离奇死亡，他的名字也出现在 APTX4869 的受害者名单上。死亡发生在正篇之前。 | §39 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | `evt-bo-s39-01` |
| high | DEATH<br>死亡 | 阿曼达·休斯<br>`p_amanda_hughes`（阿曼达·休斯） | ep861 / ch948 | 同一时期，美国投资家阿曼达·休斯死在酒店房间，她的保镖浅香下落不明，被当成了凶手。死亡发生在正篇之前。 | §39 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | `evt-bo-s39-02` |
| high | PLOT<br>剧情 | 赤井秀一<br>`p_akai_okiya`（冲矢昴） | ep862 / ch950 | 冲矢昴和柯南解开羽田浩司的死前讯息：从"PUT ON MASCARA"去掉碎镜上的字母，剩下的拼成"ASACA RUM"，指向朗姆是幕后主使；冲矢还透露，自己的父亲也和这起案子有关。 | §39 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 | `evt-bo-s39-03` |

### §40 Soul Detective Murder Case (Manga: 951-953, Anime: 863-864)

范围：漫画 951–953，动画 863–864（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep864 / ch953 | 琴酒和伏特加谈起羽田浩司一案，说那是朗姆搞砸的工作；琴酒更在意总往组织的事里插手的毛利小五郎，主张趁早除掉他。 | §40 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350 | `evt-bo-s40-01` |

### §41 A Song named ASACA (Manga: 954-957, Anime: 866-867)

范围：漫画 954–957，动画 866–867（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep867 / ch957 | 波本和贝尔摩德奉命调查名为"ASACA"的新歌，结果只是巧合；波本在案中发现冲矢昴是左撇子，再次怀疑他就是赤井。 | §41 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s41-01` |

### §42 Rumi Wakasa and Kanenori Wakita（无编号小节）

范围：漫画 966–989，动画 889–910。小节标题没有话数；话数取自 Rumi Wakasa、Kanenori Wakita 页（若狭初登场 966–968、胁田 975–977、焚烧帐篷案 987–989）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| **medium** | PLOT<br>剧情 | 胁田兼则<br>`p_kanenori_wakita`（胁田兼则） | ep895 / ch977 | 毛利事务所隔壁伊吕波寿司的新师傅胁田兼则戴着眼罩，推理也有一手，案后拜小五郎为师；他身材高大、上了年纪、左眼受伤，被柯南列为朗姆的第三个嫌疑人。<br>*原因："第三个嫌疑人"是 wiki 的归纳；时间点取他拜师的那一案最后一话/集（977 / 895）。* | §42 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | `evt-bo-s42-01` |
| **medium** | PLOT<br>剧情 | 若狭留美<br>`p_rumi_wakasa`（若狭留美） | ep910 / ch989 | 露营焚烧帐篷案中，若狭留美听到"义眼"时神色大变，见到黑田也愣住；灰原发现她右眼看不见，柯南还瞥见她口袋里有个像将棋棋子的东西——她成了朗姆的第二个嫌疑人。<br>*原因："第二个嫌疑人"是 wiki 的归纳；时间点取该案最后一话/集（989 / 910）。* | §42 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | `evt-bo-s42-02` |

### §43 The Shadow Approaching Shinichi Kudo and the True Identity of the Boss（无编号小节）

空标题（没有正文），实际是 §44–§46 这组小节的总标题。

（无新事件）

### §44 Kyoto School Trip Case (Manga: 1005, Anime: 928)

范围：漫画 1005–1005，动画 928–928（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 若狭留美<br>`p_rumi_wakasa`（若狭留美） | ep928 / ch1005 | 新一在京都破案的消息在网上传开，黑田和胁田都看到了；若狭则在暗处翻看 APTX 受害者名单，工藤新一和羽田浩司的名字被标了出来，她的背上满是伤疤。 | §44 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | `evt-bo-s44-01` |

### §45 Missing Maria Higashio Case (Manga: 1006-1008, Anime: 941-942)

范围：漫画 1006–1008，动画 941–942（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_bourbon`（波本） | ep942 / ch1008 | 组织没有被"冲田总司"的说法骗过，朗姆发邮件催促波本收集工藤新一的情报（"时间就是金钱"）。 | §45 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786<br>[Volume 95](https://www.detectiveconanworld.com/wiki/Volume_95?oldid=413307) 413307 | `evt-bo-s45-01` |
| high | EXPOSED<br>暴露/揭晓 | 乌丸莲耶<br>`p_renya_karasuma`（乌丸莲耶） | ep942 / ch1008 | 优作和冲矢昴推断，羽田浩司的死前讯息"ASACA RUM"其实是一个词"CARASUMA"，指向本应早已去世的日本首富乌丸莲耶——组织的 BOSS；工藤夫妇决定留在日本应战。<br>*合并：与 p_renya_karasuma 的 revealedAt 同一点，大事记显示为一行*<br>*说明：与 p_renya_karasuma.revealedAt（ep942 / ch1008）同一点，大事记合并成一行。* | §45 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 95](https://www.detectiveconanworld.com/wiki/Volume_95?oldid=413307) 413307 | `evt-bo-s45-02` |

### §46 Infiltrates the Kudo Resisdence (Manga: 1012, Anime: 954)

范围：漫画 1012–1012，动画 954–954（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_amuro`（安室透） | ep954 / ch1012 | 安室用从兰的钱包里偷配的钥匙潜入工藤宅找新一的线索，与卸下伪装的赤井持枪对峙，随后被突然现身的工藤优作夫妇请去喝茶。 | §46 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786<br>[Volume 95](https://www.detectiveconanworld.com/wiki/Volume_95?oldid=413307) 413307 | `evt-bo-s46-01` |

### §47 Rum's Personality (Manga: 1029, Anime: 1004)

范围：漫画 1029–1029，动画 1004–1004（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_amuro`（安室透） | ep1004 / ch1029 | 长野雪山一案中，柯南悄悄问安室认不认识朗姆；安室没有正面回答，只说朗姆是个"非常急性子"的人。 | §47 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 | `evt-bo-s47-01` |

### §48 Vermouth in London (Manga: 1048-1049, Anime: 1045-1046)

范围：漫画 1048–1049，动画 1045–1046（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 世良玛丽<br>`p_mary_sera`（世良玛丽） | ep1046 / ch1049 | 回忆：数月前在伦敦，贝尔摩德扮成赤井务武把玛丽约到沃克斯豪尔桥，被识破后强行喂她 APTX4869；玛丽跳进河里，身体缩小活了下来，贝尔摩德没能确认她的生死。 | §48 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731<br>[Volume 99](https://www.detectiveconanworld.com/wiki/Volume_99?oldid=409816) 409816 | `evt-bo-s48-01` |

### §49 Investigate Yusaku Kudo (Manga: 1060, Anime: 1072)

范围：漫画 1060–1060，动画 1072–1072（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 贝尔摩德<br>`p_vermouth`（贝尔摩德） | ep1072 / ch1060 | 贝尔摩德奉朗姆之命试探工藤优作，优作看穿圈套、将计就计；她对琴酒说这次调查令人失望，没有动手，但随时可以除掉他。 | §49 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Gin](https://www.detectiveconanworld.com/wiki/Gin?oldid=410493) 410493<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 | `evt-bo-s49-01` |

### §50 Eliminating FBI (Manga: 1061-1066, Anime: 1077-1079)

范围：漫画 1061–1066，动画 1077–1079（取自小节标题）。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 琴酒<br>`p_gin`（琴酒） | ep1077 / ch1061 | 组织破解了 FBI 的通讯密码，接连杀害多名 FBI 探员；FBI 想用假密码反设圈套，却被朗姆识破。 | §50 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Gin](https://www.detectiveconanworld.com/wiki/Gin?oldid=410493) 410493<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419<br>[Volume 100](https://www.detectiveconanworld.com/wiki/Volume_100?oldid=414092) 414092 | `evt-bo-s50-01` |
| **medium** | FAKE_DEATH<br>假死 | 安德烈·卡迈尔<br>`p_andre_camel`（安德烈·卡迈尔） | ep1079 / ch1065 | 卡迈尔在海猿岛被组织围捕，靠赤井和柯南事先藏在针织帽里的血包和纸堆演了一出"被琴酒击毙"，组织以为已经除掉了他。<br>*原因：假死发生在「猎人与猎物」（File 1065），手法在 File 1066 揭开；动画第 1077–1079 集对应 1061–1066，取最后一集 1079。*<br>*说明：revealedAt = ch1066 / ep1079：手法在 File 1066 揭开（Volume 100 剧透框），取这一篇的最后一话 / 最后一集。* | §50 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Andre Camel](https://www.detectiveconanworld.com/wiki/Andre_Camel?oldid=407634) 407634<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068<br>[Volume 100](https://www.detectiveconanworld.com/wiki/Volume_100?oldid=414092) 414092 | `evt-bo-s50-02` |
| high | EXPOSED<br>暴露/揭晓 | 胁田兼则<br>`p_rum`（朗姆） | ep1079 / ch1066 | 朗姆卸下伪装、化身胁田兼则回到伊吕波寿司——他也是两年前在仓库里识破赤井身份的那个老人，当年还把赤井和卡迈尔的照片发给科恩，下令见到就杀。<br>*合并：与 p_rum 的 revealedAt 同一点，大事记显示为一行*<br>*说明：与 p_rum.revealedAt（ep1079 / ch1066）同一点，大事记合并成一行。* | §50 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 100](https://www.detectiveconanworld.com/wiki/Volume_100?oldid=414092) 414092<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419<br>[Korn](https://www.detectiveconanworld.com/wiki/Korn?oldid=407673) 407673 | `evt-bo-s50-03` |

### §51 Hunting Asaka (Manga: 1103-1109, Anime: 1164-1167)

范围：漫画 1103–1109，动画 1164–1167（取自小节标题）。

*这一节在 wiki 上只有标题、正文为空，事件取自补充来源（Volume 104、各话页面、Rumi Wakasa 等人物页）。*

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 胁田兼则<br>`p_rum`（朗姆） | ep1165 / ch1105 | 象棋大赛一案后，朗姆察觉了若狭留美的存在，打算让基安蒂和科恩除掉她。 | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Volume 104](https://www.detectiveconanworld.com/wiki/Volume_104?oldid=409797) 409797<br>[Tears of Surrender](https://www.detectiveconanworld.com/wiki/Tears_of_Surrender?oldid=389454) 389454<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | `evt-bo-s51-01` |
| **medium** | PLOT<br>剧情 | 羽田浩司<br>`p_kohji_haneda`（羽田浩司） | ep1166 / ch1107 | 回忆 17 年前：朗姆为逼阿曼达为组织效力而搜捕她的保镖浅香，阿曼达吞下毒药拒绝；羽田浩司把浅香藏进书架、把"角行"护身符交给她，自己被朗姆杀害，临死前用碎镜留下"CARASUMA"。<br>*原因：回忆分布在 File 1106–1108（动画 1165–1167），取 Rum 闯入羽田房间的「看守楼角」（File 1107 / 动画 1166）。* | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486<br>[Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688<br>[The Watchtower Bishop](https://www.detectiveconanworld.com/wiki/The_Watchtower_Bishop?oldid=389452) 389452 | `evt-bo-s51-02` |
| high | PLOT<br>剧情 | 基安蒂<br>`p_chianti`（基安蒂） | ep1167 / ch1109 | 基安蒂和科恩把撑着若狭雨伞的小林老师错当成目标，开枪失手；若狭早已在楼顶埋伏，反狙击打中了基安蒂的肩膀，朗姆只得撤退。 | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[The Queen's Gambit](https://www.detectiveconanworld.com/wiki/The_Queen's_Gambit?oldid=389450) 389450<br>[Volume 104](https://www.detectiveconanworld.com/wiki/Volume_104?oldid=409797) 409797 | `evt-bo-s51-03` |
| high | PLOT<br>剧情 | 黑田兵卫<br>`p_hyoue_kuroda`（黑田兵卫） | ep1167 / ch1109 | 柯南解读出阿曼达的死前讯息是"小心眼睛"，黑田随即想起：17 年前与他擦身而过的那个男人，有一只像蛇一样的眼睛。 | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[The Queen's Gambit](https://www.detectiveconanworld.com/wiki/The_Queen's_Gambit?oldid=389450) 389450<br>[Volume 104](https://www.detectiveconanworld.com/wiki/Volume_104?oldid=409797) 409797 | `evt-bo-s51-04` |
| high | EXPOSED<br>暴露/揭晓 | 若狭留美<br>`p_asaka`（浅香） | ep1167 / ch1109 | 若狭留美就是浅香：柯南和赤井确认，她就是 17 年前阿曼达的保镖浅香（Rachel Asaka），不肯下水是为了遮住当年逃出燃烧的车子时留下的伤疤。<br>*合并：与 p_asaka 的 revealedAt 同一点，大事记显示为一行*<br>*说明：挂在新身份 p_asaka（hiddenUntilRevealed，revealedAt ch1109 / ep1167）上，与揭晓行合并成一行。* | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[The Queen's Gambit](https://www.detectiveconanworld.com/wiki/The_Queen's_Gambit?oldid=389450) 389450<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | `evt-bo-s51-05` |
| high | PLOT<br>剧情 | 赤井务武<br>`p_tsutomu_akai`（赤井务武） | ep1167 / ch1109 | 赤井回忆：17 年前羽田浩司的父亲打电话请身为 MI6 特工的赤井务武赴美调查儿子的死，务武答应在玛丽生下孩子前回来——那是秀一最后一次听到父亲的声音。 | §51 [Black_Organization_timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline?oldid=394350) 394350<br>[The Queen's Gambit](https://www.detectiveconanworld.com/wiki/The_Queen's_Gambit?oldid=389450) 389450<br>[Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | `evt-bo-s51-06` |

### 1110 话以后（时间线页没有覆盖）（无编号小节）

范围：漫画 1110–1169，动画 1169–1221。Black_Organization_timeline 最晚只写到 File 1109。File 1144 以后还没有动画化：这些事件不填 episodeIndex，动画模式下（超出最后一条集话映射的话数）不显示，以后动画化了补上 episodeIndex 即可。

| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |
|---|---|---|---|---|---|---|
| high | PLOT<br>剧情 | 胁田兼则<br>`p_rum`（朗姆） | ep1170 / ch1112 | 朗姆想不通若狭为什么还留在帝丹小学；另一边优作推测，若狭一直在网上定期发布羽田案的消息，借此顺藤摸瓜找到了阿笠家的电脑和柯南。 | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486<br>[Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419<br>[Unsettling Parents' Visit Day](https://www.detectiveconanworld.com/wiki/Unsettling_Parents'_Visit_Day?oldid=392795) 392795 | `evt-bo-p1110-01` |
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_psb`（降谷零） | ep1172 / ch1115 | 带鹰的神秘老人从对面列车上打来电话，命令降谷零彻底调查柯南；降谷接下任务，却没有告诉打来电话的上司黑田。<br>*说明：神秘老人的身份还没揭晓，事件挂在降谷零身上；e_mysterious_old_man_with_bird 已有首次登场 JOIN（ep1151 / ch1102）。* | [The Butler and the Detective](https://www.detectiveconanworld.com/wiki/The_Butler_and_the_Detective?oldid=392491) 392491<br>[Mysterious Old Man with Bird](https://www.detectiveconanworld.com/wiki/Mysterious_Old_Man_with_Bird?oldid=394551) 394551<br>[Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 | `evt-bo-p1110-02` |
| high | PLOT<br>剧情 | 降谷零<br>`p_furuya_amuro`（安室透） | ep1185 / ch1125 | 柯南发现光彦别在围巾上的徽章重得反常，拆开一看里面藏着窃听器，当场毁掉；窃听的人正是安室透。 | [Two-Front Strategy](https://www.detectiveconanworld.com/wiki/Two-Front_Strategy?oldid=399203) 399203<br>[Volume 106](https://www.detectiveconanworld.com/wiki/Volume_106?oldid=408562) 408562 | `evt-bo-p1110-03` |
| **medium** | PLOT<br>剧情 | 安德烈·卡迈尔<br>`p_andre_camel`（安德烈·卡迈尔） | — / ch1147 | 卡迈尔在命案现场与胁田兼则相遇，两人都认出了对方就是两年前仓库里的那个人。<br>*原因：这一话的 wiki 页面没有剧情概要，只在"Referencing"一栏写了这一点；未动画化，不填 episodeIndex（动画模式下不显示）。* | [The Crucial Moment of Chaos](https://www.detectiveconanworld.com/wiki/The_Crucial_Moment_of_Chaos?oldid=404606) 404606 | `evt-bo-p1110-04` |
| **medium** | PLOT<br>剧情 | 若狭留美<br>`p_rumi_wakasa`（若狭留美） | — / ch1149 | 若狭凭声音认出胁田兼则就是朗姆，在案发现场一直盯着他、不让他离开；案子一破她就当面拦人，朗姆用牙齿敲出摩斯电码召来手下开车撞进公寓制造混乱，趁乱脱身。<br>*原因：话页没有剧情概要；内容取自 Rumi Wakasa 页和 Volume 108 的剧透框，具体一话取摩斯电码那一话（File 1149）。未动画化，不填 episodeIndex（动画模式下不显示）。* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486<br>[Volume 108](https://www.detectiveconanworld.com/wiki/Volume_108?oldid=416083) 416083 | `evt-bo-p1110-05` |
| high | PLOT<br>剧情 | 胁田兼则<br>`p_rum`（朗姆） | — / ch1150 | 朗姆看到冲矢昴睁开的眼睛，开始怀疑他是赤井务武；冲矢则提醒柯南，同样想打倒组织的降谷零和若狭留美也未必能完全信任。 | [Volume 108](https://www.detectiveconanworld.com/wiki/Volume_108?oldid=416083) 416083<br>[Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | `evt-bo-p1110-06` |
| high | PLOT<br>剧情 | 世良玛丽<br>`p_mary_sera`（世良玛丽） | — / ch1153 | 记者偷拍的照片在网上公开，朗姆从中认出世良玛丽，看穿她服下 APTX4869 后变小了，开始琢磨为什么同一种药有人死、有人变小。<br>*说明：验收决定改为 PLOT：读者早就知道玛丽变小了，这里是朗姆在剧情里看穿。* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225<br>[Volume 108](https://www.detectiveconanworld.com/wiki/Volume_108?oldid=416083) 416083 | `evt-bo-p1110-07` |

### 集话映射（合并时按第一期做法自动加：每个带编号小节的起始集 ↔ 起始话）

| 映射 | 小节 |
|---|---|
| ep462 ↔ ch550（2006-11，估算） | §27 |
| ep484 ↔ ch582（2007-07，估算） | §28 |
| ep578 ↔ ch700（2010-04，估算） | §31 |
| ep701 ↔ ch818（2013-05，估算） | §33 |
| ep779 ↔ ch893（2015-03，估算） | §35 |
| ep792 ↔ ch906（2015-08，估算） | §37 |
| ep861 ↔ ch948（2016-11，估算） | §39 |
| ep863 ↔ ch951（2016-12，估算） | §40 |
| ep866 ↔ ch954（2017-01，估算） | §41 |
| ep928 ↔ ch1005（2018-10，估算） | §44 |
| ep941 ↔ ch1006（2018-11，估算） | §45 |
| ep954 ↔ ch1012（2019-05，估算） | §46 |
| ep1004 ↔ ch1029（2020-09，估算） | §47 |
| ep1045 ↔ ch1048（2022-03，估算） | §48 |
| ep1072 ↔ ch1060（2023-03，估算） | §49 |
| ep1164 ↔ ch1103（2023-04，估算） | §51 |

## 四、候选新篇章（11，只列出，不写进 storyArcs）

现有 storyArcs 13 个。下面按 wiki 的主线小节 / 案件名补缺；"时间轴标签" 一栏是这一段在现有时间轴篇章标签里的位置。

| ID | 名称 | 动画 | 漫画 | wiki 名称 | 来源 (revid) | 与时间轴标签的对应 |
|---|---|---|---|---|---|---|
| `arc-c01` | 黑色冲击<br>*基尔（水无怜奈）登场，组织暗杀议员的计划被柯南和 FBI 搅乱* | 425–425 | 499–504 | Black Impact / Assassination plot with Chianti, Korn, and Kir | §26 Black_Organization_timeline 394350 | 落在 arc-201「黑色冲击」（ch499–504）内 |
| `arc-c02` | 本堂瑛祐篇<br>*本堂瑛祐转学到帝丹高中寻找姐姐，柯南追查他与水无怜奈的关系* | 462–494 | 550–590 | The Shadow of the Black Organization + Whereabouts of the Black Photograph（§27–28） | §27 Black_Organization_timeline 394350<br>Eisuke Hondou 415141 | 落在 arc-202「本堂瑛祐篇」（ch550–590）内 |
| `arc-c03` | 疤痕赤井篇<br>*百货公司炸弹案中出现脸上有伤疤的"赤井"，组织在外埋伏* | 578–581 | 700–704 | Ambush for Scar Akai / The Crisis Beckoned by the Red Omen | §31 Black_Organization_timeline 394350<br>The Crisis Beckoned by the Red Omen 416013 | 落在 arc-203「疤痕赤井篇」（ch700–704）内 |
| `arc-c04` | 神秘列车篇<br>*波本与贝尔摩德在贝尔树特快上围捕雪莉，安室透就是波本* | 701–704 | 818–824 | Bourbon and Vermouth aboard the Mystery Train / The Jet-Black Mystery Train | §33 Black_Organization_timeline 394350<br>The Jet-Black Mystery Train 408746 | 落在 arc-006「波本篇」（ch793–898）内；落在 arc-204「神秘列车篇」（ch818–824）内 |
| `arc-c05` | 朗姆的三种传闻<br>*灰原透露朗姆是二号人物、一只眼是义眼* | 792–793 | 906–908 | The 3 Descriptions of Rum | §37 Black_Organization_timeline 394350 | 落在 arc-205「朗姆的三种传闻」（ch906–908）内 |
| `arc-c06` | 羽田浩司案（17 年前）<br>*十七年前羽田浩司与阿曼达之死，死前讯息"ASACA RUM"* | 861–867 | 948–957 | Kohji Haneda's Murder Case from 17 years Ago + Soul Detective + A Song named ASACA（§39–41） | §39 Black_Organization_timeline 394350<br>§40 Black_Organization_timeline 394350<br>§41 Black_Organization_timeline 394350 | 落在 arc-206「羽田浩司案（17 年前）」（ch948–957）内 |
| `arc-c07` | 老板身份揭晓<br>*新一在京都现身引起组织注意，优作解出"CARASUMA"，BOSS 是乌丸莲耶* | 928–954 | 1005–1012 | The Shadow Approaching Shinichi Kudo and the True Identity of the Boss（§43–46） | §43 Black_Organization_timeline 394350<br>§44 Black_Organization_timeline 394350<br>§45 Black_Organization_timeline 394350<br>§46 Black_Organization_timeline 394350 | 落在 arc-010「朗姆篇」（ch975–…）内；落在 arc-009「修学旅行篇」（ch1000–1005）内；落在 arc-207「老板身份揭晓」（ch1005–1012）内 |
| `arc-c08` | 玛丽变小之谜<br>*回忆伦敦沃克斯豪尔桥：贝尔摩德给玛丽喂下 APTX4869* | 1045–1046 | 1048–1049 | Vermouth in London | §48 Black_Organization_timeline 394350 | 落在 arc-010「朗姆篇」（ch975–…）内；落在 arc-208「玛丽变小之谜」（ch1048–1049）内 |
| `arc-c09` | 猎捕浅香（17 年前的真相）<br>*象棋大赛杀人事件：若狭留美就是浅香，基安蒂被反狙击* | 1164–1167 | 1103–1109 | Hunting Asaka / Chess Tournament Murder Case / The 17-Year-Old Truth | §51 Black_Organization_timeline 394350<br>Volume 104 409797 | 落在 arc-010「朗姆篇」（ch975–…）内；落在 arc-209「猎捕浅香（17 年前的真相）」（ch1103–1109）内 |
| `arc-c10` | 混沌：朗姆与若狭正面交锋<br>*游戏主播密室杀人事件：若狭认出胁田就是朗姆，朗姆怀疑冲矢昴是赤井务武* | 未动画化 | 1147–1150 | Video Gamer Locked Room Murder Case（File 1147–1150，未动画化） | Volume 108 416083 | 落在 arc-010「朗姆篇」（ch975–…）内；落在 arc-013「混沌篇」（ch1144–…）内；落在 arc-210「混沌：朗姆与若狭正面交锋」（ch1147–1150）内 |
| `arc-c11` | 恐吓记者杀人事件（玛丽暴露）<br>*偷拍照片公开，朗姆看穿玛丽变小* | 未动画化 | 1151–1153 | Blackmail Journalist Murder Case（File 1151–1153，未动画化） | Volume 108 416083 | 落在 arc-010「朗姆篇」（ch975–…）内；落在 arc-013「混沌篇」（ch1144–…）内；落在 arc-211「恐吓记者杀人事件（玛丽暴露）」（ch1151–1153）内 |

已有篇章与 wiki 的对照：

- §29 赤与黑的碰撞（491–504 / 595–609）对应已有 arc-005，范围一致，不新增。
- §35 绯色系列（779–783 / 893–898）对应已有 arc-007 绯色篇，漫画起点我们是 894、wiki 标题是 893（893 是「教师坠楼案」的最后一话，贝尔摩德在这一话扮朱蒂套话）；不新增。
- §44 红之修学旅行对应已有 arc-009（927–928 / 1000–1005），不新增。
- §50 FBI 连续杀害事件对应已有 arc-012：wiki 是 1061–1066，arc-012 的 startChapterIndex 是 1062，差一话（没有改）。
- 已有 arc-011 警察学校篇写的是 ep1027–1031 / ch1061–1066，但 ch1061–1066 是 FBI 连续杀害事件，警校篇的话数对不上（不在本期范围，只提醒）。
- 已有 arc-010 朗姆篇（ep894 / ch975 起，无终点）和 arc-013 混沌篇（ep1144 / ch1144 起）：混沌篇的动画起点 ep1144 与漫画 File 1144 同号，看起来是照抄的，File 1144 还没有动画化（不在本期范围，只提醒）。

## 五、无编号小节与第一期遗漏

Black_Organization_timeline 的这些小节和带编号小节同级（level 3），标题里没有话数，不属于任何父小节，没有可并入的父小节（第一期 §6、§7 那种 level 4 子小节在 §26 之后没有出现）。处理方式：

| 小节 | 标题 | 正文 | 处理 |
|---|---|---|---|
| §25 | Boss's phone number | 有 | 按补充来源定话数，补 1 条（小节标题没有话数；范围取正文列出的两个案件（466–474 / 374–387）和正文提到的动画第394集所在案件「怪人宅邸的大冒险」（475–478 / 394–396）。） **第一期遗漏** |
| §30 | Bourbon, Subaru Okiya, and Scar Akai | 有 | 按补充来源定话数，补 3 条（小节标题没有话数；正文是「红白黄纵火案」（622–624 / 509–510），话数取自 Rei Furuya timeline 和 Shuichi Akai timeline。） |
| §32 | Masumi Sera and Tooru Amuro | 一行 | 正文只有一行「ANIME 646-647」。世良真纯（ep646 / ch768）和安室透（ep667 / ch793）的首次登场已有 JOIN，没有新事件。 |
| §34 | Bourbon Returns | 有 | 按补充来源定话数，补 2 条（小节标题没有话数；正文对应「网球聚会」一案的结尾（827 / 706），话数取自 Vermouth timeline。） |
| §36 | Rum | 空 | 空标题（没有正文），实际是 §37–§42 这组小节的总标题。 |
| §38 | Hyoue Kuroda | 有 | 按补充来源定话数，补 1 条（小节标题没有话数；话数取自 Hyoue Kuroda 页（初登场 913–917、调任警视厅 918–920、灰原的判断 925–927）。） |
| §42 | Rumi Wakasa and Kanenori Wakita | 有 | 按补充来源定话数，补 2 条（小节标题没有话数；话数取自 Rumi Wakasa、Kanenori Wakita 页（若狭初登场 966–968、胁田 975–977、焚烧帐篷案 987–989）。） |
| §43 | The Shadow Approaching Shinichi Kudo and the True Identity of the Boss | 空 | 空标题（没有正文），实际是 §44–§46 这组小节的总标题。 |

**第一期实际处理到 §26**（前 20 个带编号小节：§4、§5、§8–§24、§26），§20 到 §26 之间的带编号小节没有遗漏。唯一跳过的是 §25「Boss's phone number」（无话数，第一期按"无编号"跳过），它讲的是柯南破解老板号码，属于主线，本期补了 1 条（`evt-bo-s25-01`）。

另外，§29、§31、§51 在 wiki 上只有标题没有正文，事件全部取自补充来源（已在各条 source.also 里列出）。

## 六、需要验收人决定的问题

- 关口 1 的问题已全部由验收人决定，见 DIFF「关口 2：按验收决定应用的修改」。
