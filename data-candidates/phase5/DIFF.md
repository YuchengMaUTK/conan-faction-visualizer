# 第五期 B：关系随剧情变化 — 关口 1 候选 diff

由 `npx tsx scripts/relation-events/build.ts` 从 `scripts/relation-events/candidates.ts` 生成，请勿手改。没有改 `public/`、schema、engine、界面。

读取方式同第一期：`scripts/bo-timeline/mw-client.ts`（同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存不提交）。`scripts/relation-events/fetch.ts` 读第三期名单（`conan-data.json` 的 `roster`，85 人）的人物页，`fetch-extra.ts` 读人物页 Relationships 里 `{{main|…}}` 指向的双人关系页和 Category:Relationships 里双方都在名单上的页面，以及人物 timeline 页。所有页面的 revid 在 `pages.json`。description 是自己写的中文概括。

话数/集数按现有约定：`chapterIndex` = 漫画 File 号，`episodeIndex` = 动画集号（日本播出编号）；发生在正篇之前、在回忆中揭示的变化，取 wiki 记载的第一次讲出这段往事的一话/集（同第四期 `revt-bo-s29-01`）。relationshipId 按 `src/engines/cp.ts` 的约定 `rel-<a>-<b>`（persona id 去掉 `p_`），a/b 取现有 link 的 source/target 顺序。

## 总览

- 候选 relationshipEvents **29** 条（现有 4 条不动）：high 12 / medium 12 / low 5
- 涉及关系 **22** 条（共 304 条 link）
- 对不上现有 link 的变化点 **3** 条（单列在下面和 `unmatched.json`，不进候选）
- 带 ⚠ 的候选 **4** 条（早于 link/身份揭晓点，或同一话/集有多条）
- 文件：`relationship-events.json`（候选，格式同第一期/第四期：id / kind / data / description / confidence / confidence_reason / source{page, section?, revid, also[]}，同一话/集有多条时另有 `order`）、`unmatched.json`、`pages.json`、`test-points.json`

## 一、测试点

用"现有 4 条 + 本期候选"、按 CP 面板同样的规则（`relationshipEventsUpTo`：取该点之前、按本模式下的序号排序的最后一条；link 和两端身份都要已揭晓才画）算出来的状态：

| 关系 | 时间点 | 关系线 | 状态 | 截至该点的事件 |
|---|---|---|---|---|
| 赤井 ↔ 明美 | 第 100 集 | **不显示**（关系或身份未揭晓） | （数据里是 `SEPARATED`） | — |
| 赤井 ↔ 明美 | 第 128 集 | **不显示**（关系或身份未揭晓） | （数据里是 `SEPARATED`） | — |
| 赤井 ↔ 明美 | 第 500 集 | 显示 | `ENDED_BY_DEATH` | SEPARATED@ch599 / ep497 → ENDED_BY_DEATH@ch599 / ep497 |
| 新一 ↔ 兰 | 第 600 集 | 显示 | `（无事件，显示 link 原 label）` | — |
| 新一 ↔ 兰 | 第 928 集 | 显示 | `DATING` | CONFESSED@ch752 / ep621 → DATING@ch1005 / ep928 |
| 降谷 ↔ 赤井 | 第 850 话 | **不显示**（关系或身份未揭晓） | （数据里是 `（无事件，显示 link 原 label）`） | — |
| 降谷 ↔ 赤井 | 第 900 话 | **不显示**（关系或身份未揭晓） | （数据里是 `ESTRANGED`） | ESTRANGED@ch898 / ep783 |

说明：
- **赤井 ↔ 明美 第 100 / 128 集**：这条 link（p_akai_bo ↔ p_akemi）和诸星大身份的 revealedAt 都是 ch599 / ep497，所以第 100、128 集画面上没有这条线（明美第 128 集被杀时，观众还不知道她和赤井的关系）；第 500 集显示 `ENDED_BY_DEATH`（淡灰），历史是 SEPARATED → ENDED_BY_DEATH，两条都在第 497 集讲出，先后靠数组顺序。如果希望第 128 集起就画出"恋人 → 已故"，需要把 link revealedAt 提前，但那会剧透赤井的卧底身份，不建议。
- **新一 ↔ 兰**：第 600 集还在伦敦告白（第 621 集）之前，没有事件，显示 link 原 label「青梅竹马」（相当于 UNCONFESSED）；第 928 集是清水寺回应，`DATING`。两条都是现有数据，本期没有改。
- **降谷 ↔ 赤井 第 850 / 900 话**：第 850 话时降谷零（p_furuya_psb，revealedAt ch897）还没揭晓，这条线不画；第 900 话降谷已揭晓，但 link revealedAt 是 ch938，所以仍不画——尽管候选里已有 ch898 的 `ESTRANGED`（绯色篇电话，wiki 说两人的敌意来自那个让赤井后悔的人）。建议关口 2 把这条 link 的 revealedAt 提前到 ch898 / ep783，那样第 900 话显示 `ESTRANGED`。wiki 至今没有"真相大白"：降谷仍不知道苏格兰是因他的脚步声自尽的，所以没有对应事件；目前最新的状态是 ch1012 的 `ALLIED`（低置信度，休战合作）。

## 二、低置信度候选（5）

| ID | 关系 | 话 / 集 | newStatus | 描述 | 置信度 | 说明 | 来源 |
|---|---|---|---|---|---|---|---|
| `revt5-furuya-akai-truce` | 降谷零 ↔ 赤井秀一<br>`rel-furuya_psb-akai_fbi`<br>「因苏格兰之死结怨（降谷认定是赤井害死了景光）」 | ch1012 / ep954 | `ALLIED` | 黑兔俱乐部案后，降谷潜入工藤宅与赤井持枪对峙，被工藤夫妇请坐下喝茶谈话；此后降谷情绪平稳，看起来暂时放下旧怨，与赤井、柯南一同对付组织。 | low | 谈话内容没有公开；wiki 用的是"perhaps he agreed to put his grudge aside"和"For now, Rei is temporarily lowering his hatred"，属于推断，放低置信度。 | [Shuichi Akai and Rei Furuya](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_and_Rei_Furuya?oldid=414252) 414252 §Timeline › Current<br>[Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 |
| `revt5-amuro-conan-allied` | 安室透 ↔ 江户川柯南<br>`rel-furuya_amuro-conan`<br>「亦敌亦友，互相试探又互相保护」 | ch1017 / ep974 | `ALLIED` | 工藤宅会面之后，安室在交通部女警连续杀人案里主动把嫌疑人的情报交给柯南，并对梓说柯南是个了不起的侦探——他已知道那次会面是柯南一手安排的。 | low | Rei Furuya timeline（Policewomen Serial Murder Case 1015–1017 / 972–974）。"合作"是我们的概括，wiki 没有直接用 ally 一词。 | [Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 §Policewomen Serial Murder Case (1015-1017 / 972-974) |
| `revt5-kir-gin-mole` | 水无怜奈 ↔ 琴酒<br>`rel-kir-gin`<br>「同伙」 | ch604 / ep500 | `BETRAYED` | 基尔的真实身份是 CIA 卧底本堂瑛海，表面上仍是琴酒的同伙，实际在为 CIA 和 FBI 做事。 | low | 琴酒并不知道，所以"背叛"是从观众视角说的；要不要给这种"暗中背叛"单独一个状态，等验收决定。 | [Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 §Clash of Red and Black (595-609 / 495-504) |
| `revt5-chiba-miike-recognized` | 千叶和伸 ↔ 三池苗子<br>`rel-kazunobu_chiba-naeko_miike`<br>「儿时互相喜欢的同学」 | ch1017 / ep974 | `CONFESSED` | 交通部女警连续杀人案：苗子用十三年前千叶说过的话拦住闯红灯的他，千叶终于认出她就是儿时的苗子，苗子抱住他说"太慢了"。 | low | Kazunobu Chiba and Naeko Miike 页 1013–1017 / 971–974。是相认和拥抱，不是明确的告白；用 CONFESSED（互明心意）还是 CONFIRMED，请验收判断。 | [Kazunobu Chiba and Naeko Miike](https://www.detectiveconanworld.com/wiki/Kazunobu_Chiba_and_Naeko_Miike?oldid=413031) 413031 §Volume 95-96: Files 1013-1017 / Episode 971-974<br>[Naeko Miike](https://www.detectiveconanworld.com/wiki/Naeko_Miike?oldid=407622) 407622 |
| `revt5-heiji-kazuha-dating` | 服部平次 ↔ 远山和叶<br>`rel-heiji-kazuha_toyama`<br>「青梅竹马」 | ch1133 | `DATING` | 表白之后，兰和和叶的母亲看到两人手牵手走出电梯。 | low | 同一页同一案。wiki 只写了牵手，没写"开始交往"，所以低置信度；也可以只保留上面的 CONFESSED。<br>⚠ 与 revt5-heiji-kazuha-confessed 同一话/集，先后靠数组顺序（order 字段） | [Heiji Hattori and Kazuha Toyama](https://www.detectiveconanworld.com/wiki/Heiji_Hattori_and_Kazuha_Toyama?oldid=411958) 411958 §Volume 106: File 1129-1133 |

## 三、其余候选（24）

按置信度（medium 在前）、再按关系分组。

| ID | 关系 | 话 / 集 | newStatus | 描述 | 置信度 | 说明 | 来源 |
|---|---|---|---|---|---|---|---|
| `revt5-furuya-akai-scarlet` | 降谷零 ↔ 赤井秀一<br>`rel-furuya_psb-akai_fbi`<br>「因苏格兰之死结怨（降谷认定是赤井害死了景光）」 | ch898 / ep783 | `ESTRANGED` | 绯色篇：降谷想抓住赤井、借此在组织里往上爬；赤井在电话里叫出降谷零的本名，说两人目标相同、不想与他为敌，并为"那件事"道歉——两人的旧怨第一次摆上台面。 | medium | Rei Furuya timeline 写明"Shuichi's and Rei's hostility come from an incident involving an unspecified man, about whom Shuichi says he regrets"。这比现有 link 的 revealedAt（ch938 / ep837）早，按现有规则这条在第 938 话前看不到；建议关口 2 把 link revealedAt 提前到 ch898 / ep783。<br>⚠ 早于这条关系的 revealedAt（ch938 / ep837），按现有过滤规则在揭晓前看不到 | [Rei Furuya timeline](https://www.detectiveconanworld.com/wiki/Rei_Furuya_timeline?oldid=399786) 399786 §Scarlet Showdown (894-898 / 781-783)<br>[Shuichi Akai and Rei Furuya](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_and_Rei_Furuya?oldid=414252) 414252<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 |
| `revt5-furuya-akai-truth-reader` | 降谷零 ↔ 赤井秀一<br>`rel-furuya_psb-akai_fbi`<br>「因苏格兰之死结怨（降谷认定是赤井害死了景光）」 | ch954 / ep866 | `ESTRANGED` | 背叛的舞台回忆：苏格兰身份暴露后是自己开枪自尽的，赤井本想劝住他，却因为降谷上楼的脚步声功亏一篑；赤井揽下了"处决叛徒"的罪名——读者知道了真相，降谷仍被蒙在鼓里。 | medium | 状态不变（仍是误会），只作为关系大事记里的一条；wiki 明确写到目前为止降谷没有得知真相（"maybe one day the author will let everything be cleared"），所以没有"真相大白"事件。 | [Shuichi Akai and Rei Furuya](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_and_Rei_Furuya?oldid=414252) 414252 §Timeline › Past<br>[Rei Furuya](https://www.detectiveconanworld.com/wiki/Rei_Furuya?oldid=416084) 416084<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 |
| `revt5-kir-fbi-captured` | 赤井秀一 ↔ 水无怜奈<br>`rel-akai_fbi-kir`<br>「与 FBI 秘密合作的卧底」 | ch504 / ep425 | `CAPTURED` | 黑色冲击：水无怜奈骑摩托追杀目标时出了车祸、陷入昏迷，被 FBI 秘密收押在杯户中央医院。 | medium | Hidemi Hondou 页 Black Impact（499–504 / 425）。现有 link「与 FBI 秘密合作的卧底」revealedAt 是 ch604 / ep500（本堂瑛海身份揭晓），这一条早于它，按现有规则揭晓前看不到；可以接受（揭晓后历史里补出这一步），或关口 2 另议。<br>⚠ 早于这条关系的 revealedAt（ch604 / ep500），按现有过滤规则在揭晓前看不到；早于 水无怜奈（p_kir）的 revealedAt | [Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 §Black Impact (499-504 / 425)<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 |
| `revt5-akai-conan-allied` | 赤井秀一 ↔ 江户川柯南<br>`rel-akai_fbi-conan`<br>「搭档」 | ch604 / ep500 | `ALLIED` | 红与黑的冲击：赤井和柯南在医院天台交换计划，一起说服基尔回组织，又合谋了来叶山的假死。 | medium | Shuichi Akai timeline：Akai was introduced to Conan, and the two worked on a plan…；两人第一次明确合作在 599–605，取基尔答应合作的 ch604 / ep500。现有 link「搭档」没有 revealedAt。 | [Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 §Red vs. Black (595-609 / 495-504) |
| `revt5-shiho-vodka-defect` | 伏特加 ↔ 宫野志保<br>`rel-vodka-miyano_shiho`<br>「组织里相识」 | ch178 / ep129 | `BETRAYED` | 雪莉叛逃，原本的组织同伴伏特加奉琴酒之命追捕她。 | medium | Shiho Miyano 页 Relationships › Gin：ordering Vodka to bring her back dead or alive。 | [Shiho Miyano](https://www.detectiveconanworld.com/wiki/Shiho_Miyano?oldid=411482) 411482 §Relationships analysis › Gin |
| `revt5-rye-gin-exposed` | 诸星大 ↔ 琴酒<br>`rel-akai_bo-gin`<br>「宿敌」 | ch599 / ep497 | `BETRAYED` | FBI 埋伏琴酒的行动因卡迈尔失误败露，组织发现"莱伊"诸星大是 FBI 卧底，琴酒没有现身。 | medium | Gin and Shuichi Akai 页 Background（File 599 pg 9–10）；与现有 evt-bo-s29-03（EXPOSED）同一点。 | [Gin and Shuichi Akai](https://www.detectiveconanworld.com/wiki/Gin_and_Shuichi_Akai?oldid=309701) 309701 §Background<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 |
| `revt5-takagi-shiratori-reconciled` | 高木涉 ↔ 白鸟任三郎<br>`rel-takagi-ninzaburo_shiratori`<br>「曾经的情敌，后来是同事」 | ch705 / ep583 | `RECONCILED` | 白鸟认定小林才是自己的初恋，辞去"佐藤美和子防卫线"总指挥，让其他警官别再妨碍高木和佐藤——两个情敌从此成了普通同事。 | medium | Ninzaburo Shiratori 页引 File 705 "Kobayashi-sensei's Love"；Wataru Takagi 页：after Takagi and Sato became a couple and Shiratori was in a relationship with Kobayashi, Shiratori and Takagi became cordial colleagues。动画取 Kobayashi-sensei's Love 第一集 583。 | [Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 §Relationships › Sumiko Kobayashi<br>[Wataru Takagi](https://www.detectiveconanworld.com/wiki/Wataru_Takagi?oldid=413812) 413812 |
| `revt5-takagi-sato-kiss` | 佐藤美和子 ↔ 高木涉<br>`rel-sato-takagi`<br>「恋人」 | ch673 / ep535 | `CONFIRMED` | 高木为保护他人中枪后保住性命，佐藤在病房里主动吻了他——两人关系正式确定。 | medium | Wataru Takagi and Miwako Sato 页 Volume 64 Files 667–673 / Episodes 534–535（Sato thus kisses Takagi on the spot）；Miwako Sato 页把这一案（Whistling Killer Case）记为 670–673 / 534–535，取最后一话 673。用 CONFIRMED（现有值，确定关系）表示第一次接吻；这一步算不算"确定关系"请验收判断。 | [Wataru Takagi and Miwako Sato](https://www.detectiveconanworld.com/wiki/Wataru_Takagi_and_Miwako_Sato?oldid=414978) 414978 §Volume 64: Files 667-673 / Episodes 534-535<br>[Miwako Sato](https://www.detectiveconanworld.com/wiki/Miwako_Sato?oldid=413975) 413975 |
| `revt5-yumi-shukichi-together` | 宫本由美 ↔ 羽田秀吉<br>`rel-yumi_miyamoto-shukichi_haneda`<br>「大学时代的男友（分手后复合）」 | ch1043 / ep1033 | `DATING` | 两人已经复合并开始同居；由美怀疑秀吉行踪可疑而跟踪他，结果他只是在和棋士们练棋。 | medium | Shukichi Haneda and Yumi Miyamoto 页 Volume 98 Files 1043–1046 / Episodes 1033–1035（because they had started living together）。File 902 的吻之后 wiki 写明"still have not gotten back together"（928–930），所以复合点取第一次写到同居的这一案的开头。 | [Shukichi Haneda and Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda_and_Yumi_Miyamoto?oldid=371432) 371432 §Volume 98: Files 1043-1046 / Episodes 1033-1035 |
| `revt5-chiba-miike-dating` | 千叶和伸 ↔ 三池苗子<br>`rel-kazunobu_chiba-naeko_miike`<br>「儿时互相喜欢的同学」 | ch1043 / ep1033 | `DATING` | 两人已是情侣（wiki 说目前同居），会为奶油炖菜要不要浇在饭上这种小事吵架。 | medium | Kazunobu Chiba and Naeko Miike 页 Relationship analysis（After recognizing each other, their relationship develops quickly, and currently they are living together）和 Volume 98 Files 1043–1046 / Episodes 1033–1035；取第一次明确以情侣身份出现的这一案。 | [Kazunobu Chiba and Naeko Miike](https://www.detectiveconanworld.com/wiki/Kazunobu_Chiba_and_Naeko_Miike?oldid=413031) 413031 §Volume 98: Files 1043-1046 / Episode 1033-1035 |
| `revt5-kogoro-eri-separated` | 毛利小五郎 ↔ 妃英理<br>`rel-kogoro-eri_kisaki`<br>「夫妻（分居十年）」 | ch105 / ep32 | `SEPARATED` | 妃英理第一次登场：她和小五郎是从小的恋人、结婚多年，但十年前因性格冲突分居，兰一直想让父母复合。 | medium | Kogoro Mouri and Eri Kisaki 页 Relationship analysis（married… with the last ten spent separately）；Eri Kisaki 页引 Volume 11 File 107。时间点取现有 link revealedAt（ch105 / ep32）。家人关系用 SEPARATED（分居）是否合适请验收判断；至今没有复合，不加后续事件。 | [Kogoro Mouri and Eri Kisaki](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri_and_Eri_Kisaki?oldid=351155) 351155 §Relationship analysis<br>[Eri Kisaki](https://www.detectiveconanworld.com/wiki/Eri_Kisaki?oldid=413163) 413163 |
| `revt5-wakasa-kuroda-grudge` | 若狭留美 ↔ 黑田兵卫<br>`rel-rumi_wakasa-hyoue_kuroda`<br>「彼此提防」 | ch1109 / ep1167 | `ESTRANGED` | 十七年前的回忆：浅香醒来时看到黑田在羽田浩司的房间里，误以为他就是凶手，扑上去和他搏斗直到被打晕——这就是两人之间敌意的来源。 | medium | Rumi Wakasa 页 Chess Tournament Murder Case（1103–1109 / 1164–1167）回忆；Hyoue Kuroda 小节：Kuroda suspects… she thinks him as the murderer。现有 link「彼此提防」revealedAt ch989 / ep910 已经画出关系，这一条只补原因；wiki 没写误会是否解开。 | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 §Chess Tournament Murder Case (1103-1109 / 1164-1167)<br>[Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 |
| `revt5-akai-akemi-death` | 诸星大 ↔ 宫野明美<br>`rel-akai_bo-akemi`<br>「恋人（已分离）」 | ch599 / ep497 | `ENDED_BY_DEATH` | 詹姆斯讲出赤井的过去：分开两年后，明美在十亿日元抢劫案后被琴酒杀害，赤井一直留着她死前发来的最后一封短信。 | high | 明美死于正篇开头（漫画 File 16 / 动画第 128 集），但她和诸星大的恋人关系到 File 599 / 第 497 集才讲出来（link 和 p_akai_bo 的 revealedAt 都在这里），所以取揭晓点；排在现有 revt-bo-s29-01（SEPARATED，同一话）之后。 | [Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 §The Black Organization's counterattack (599-605 / 498-503)<br>[Shuichi Akai and Akemi Miyano](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_and_Akemi_Miyano?oldid=361535) 361535<br>[Akemi Miyano](https://www.detectiveconanworld.com/wiki/Akemi_Miyano?oldid=407671) 407671 |
| `revt5-akai-jodie-ex` | 赤井秀一 ↔ 朱蒂·斯泰琳<br>`rel-akai_fbi-jodie`<br>「前恋人」 | ch677 / ep563 | `SEPARATED` | 朱蒂和赤井五年前交往过；赤井为卧底接近明美、又真的爱上了她，于是和朱蒂分手。 | high | Shuichi Akai 页引 File 677 "The Fated Individual"；Jodie 页把 677–679 对到动画 563–564。现有 link「前恋人」没有 revealedAt，等于从第 1 集就剧透了这段过去（只列出，没有改）。 | [Shuichi Akai](https://www.detectiveconanworld.com/wiki/Shuichi_Akai?oldid=410681) 410681 §Relationships analysis › Jodie Starling<br>[Jodie Starling](https://www.detectiveconanworld.com/wiki/Jodie_Starling?oldid=410696) 410696 |
| `revt5-furuya-akai-scotch` | 降谷零 ↔ 赤井秀一<br>`rel-furuya_psb-akai_fbi`<br>「因苏格兰之死结怨（降谷认定是赤井害死了景光）」 | ch938 / ep837 | `ESTRANGED` | 少女乐队案：世良说出哥哥是赤井秀一时，降谷心里认定正是她哥哥杀了苏格兰——结怨的原因第一次点明。 | high | Rei Furuya 页：When she announces aloud that her brother's name is Shuichi Akai, Rei inwardly comments that her brother had killed Scotch（Girls Band 936–938 / 836–837）。与现有 link revealedAt 一致。 | [Rei Furuya](https://www.detectiveconanworld.com/wiki/Rei_Furuya?oldid=416084) 416084 §Relationships › Masumi Sera<br>[Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068<br>[Shuichi Akai and Rei Furuya](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_and_Rei_Furuya?oldid=414252) 414252 |
| `revt5-kir-fbi-allied` | 赤井秀一 ↔ 水无怜奈<br>`rel-akai_fbi-kir`<br>「与 FBI 秘密合作的卧底」 | ch604 / ep500 | `ALLIED` | 赤井和柯南识破她是 CIA 卧底；基尔答应配合计划回到组织，并继续向 FBI 传递情报。 | high | Shuichi Akai timeline（599–605 / 498–503）：Kir agrees to their plan… and promises to funnel information back to the FBI；时间点取现有 evt-bo-s29-04（ch604 / ep500）。 | [Shuichi Akai timeline](https://www.detectiveconanworld.com/wiki/Shuichi_Akai_timeline?oldid=413068) 413068 §The Black Organization's counterattack (599-605 / 498-503)<br>[Hidemi Hondou](https://www.detectiveconanworld.com/wiki/Hidemi_Hondou?oldid=407635) 407635 |
| `revt5-shiho-gin-defect` | 琴酒 ↔ 宫野志保<br>`rel-gin-miyano_shiho`<br>「追杀者」 | ch178 / ep129 | `BETRAYED` | 姐姐被琴酒杀害后，雪莉拒绝继续研究，被关押时服下 APTX4869 变小逃出组织；琴酒下令把她找回来，死活不论。 | high | Shiho Miyano 页 Escape from the Black Organization；时间点取现有 evt-bo-s10-01（DEFECT，ch178 / ep129），也是 p_miyano_shiho 的 revealedAt。 | [Shiho Miyano](https://www.detectiveconanworld.com/wiki/Shiho_Miyano?oldid=411482) 411482 §Plot overview › Escape from the Black Organization<br>[Gin and Sherry](https://www.detectiveconanworld.com/wiki/Gin_and_Sherry?oldid=291868) 291868 |
| `revt5-date-natalie-death` | 伊达航 ↔ 娜塔莉·来间<br>`rel-wataru_date-natalie_kuruma`<br>「恋人（伊达殉职后她轻生）」 | ch808 / ep683 | `ENDED_BY_DEATH` | 伊达航在车祸中殉职，娜塔莉得知后绝望轻生（在「拼命的爱之广播」篇中揭晓）。 | high | Wataru Date 页 Relationships › Natalie Kuruma；Overnight Deadline 804–808 / 681–683，与现有 link revealedAt 和 evt-p3-natalie-death 一致。 | [Wataru Date](https://www.detectiveconanworld.com/wiki/Wataru_Date?oldid=407683) 407683 §Relationships › Natalie Kuruma |
| `revt5-matsuda-sato-death` | 松田阵平 ↔ 佐藤美和子<br>`rel-jinpei_matsuda-sato`<br>「互有好感（松田殉职前留言）」 | ch373 / ep304 | `ENDED_BY_DEATH` | 三年前松田在摩天轮上拆弹时殉职，最后一条短信告诉佐藤下一个爆炸地点，也说出了对她的心意。 | high | Wataru Takagi and Miwako Sato 页 369–373 / 304（Sato deletes her last message from Matsuda, the one where he… confessed his love）；Ninzaburo Shiratori 页同案回忆。与现有 link revealedAt 一致。 | [Wataru Takagi and Miwako Sato](https://www.detectiveconanworld.com/wiki/Wataru_Takagi_and_Miwako_Sato?oldid=414978) 414978 §Volume 36: File 369-373 / Episode 304<br>[Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 |
| `revt5-calvados-vermouth-death` | 卡尔瓦多斯 ↔ 贝尔摩德<br>`rel-vermouth-calvados`<br>「同伙」 | ch434 / ep345 | `ENDED_BY_DEATH` | 满月之夜，卡尔瓦多斯双腿被赤井打伤、又被贝尔摩德丢下，在码头开枪自尽。 | high | Calvados 页（"was dead by the end of the mission"）、Vermouth timeline Halloween Party Case；时间点取现有 evt-bo-s24-02（ch434 / ep345）。 | [Calvados](https://www.detectiveconanworld.com/wiki/Calvados?oldid=407674) 407674<br>[Vermouth timeline](https://www.detectiveconanworld.com/wiki/Vermouth_timeline?oldid=393731) 393731 |
| `revt5-sonoko-makoto-dating` | 铃木园子 ↔ 京极真<br>`rel-sonoko_suzuki-makoto_kyogoku`<br>「恋人（异地恋）」 | ch221 / ep154 | `DATING` | 伊豆度假：京极真救下园子后说出"世界上最爱你的人"这句告白，两人从此开始交往（随后京极出国比赛，变成异地恋）。 | high | Sonoko Suzuki and Makoto Kyogoku 页 219–221 / 153–154：Makoto confessing…；In the omake, Ran reveals that Makoto and Sonoko has begun dating。告白和交往在同一话，只记一条 DATING。 | [Sonoko Suzuki and Makoto Kyogoku](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki_and_Makoto_Kyogoku?oldid=352192) 352192 §Volume 22: Files 219-221 / Episodes 153-154<br>[Sonoko Suzuki](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki?oldid=407617) 407617 |
| `revt5-shiratori-kobayashi-dating` | 白鸟任三郎 ↔ 小林澄子<br>`rel-ninzaburo_shiratori-sumiko_kobayashi`<br>「白鸟的初恋」 | ch708 / ep585 | `DATING` | 小林老师因为自己长得像佐藤而误会白鸟，冷淡了一阵；白鸟当着她的面重复了当年在书店说过的那段法条，小林终于认出他就是那个男孩，白鸟表白，两人开始交往。 | high | Ninzaburo Shiratori 页 Relationships › Sumiko Kobayashi（File 706–708）；Ninzaburo Shiratori and Sumiko Kobayashi 页 Volume 68 File 708 / Episode 585。 | [Ninzaburo Shiratori and Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori_and_Sumiko_Kobayashi?oldid=399432) 399432 §Volume 68: File 708 / Episode 585<br>[Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 |
| `revt5-yumi-shukichi-ex` | 宫本由美 ↔ 羽田秀吉<br>`rel-yumi_miyamoto-shukichi_haneda`<br>「大学时代的男友（分手后复合）」 | ch847 / ep731 | `SEPARATED` | 由美在案发现场隔壁重遇大学时代的男友秀吉；她当年提出分手、又一直等不到联络，坚持称他是"前男友"，秀吉却以为两人还在交往。 | high | Shukichi Haneda and Yumi Miyamoto 页 Volume 80 Files 847–849 / Episodes 731–732。与现有 link revealedAt 一致。 | [Shukichi Haneda and Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda_and_Yumi_Miyamoto?oldid=371432) 371432 §Volume 80: File 847-849 / Episodes 731-732<br>[Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Yumi_Miyamoto?oldid=409036) 409036 |
| `revt5-heiji-kazuha-confessed` | 服部平次 ↔ 远山和叶<br>`rel-heiji-kazuha_toyama`<br>「青梅竹马」 | ch1133 | `CONFESSED` | 大阪 Harukas 展望台：平次又一次错过表白时机，懊恼地说出"只是想告诉和叶我喜欢她"，被赶来的和叶听见；和叶追问，平次承认是真的。 | high | Heiji Hattori and Kazuha Toyama 页 Volume 106 Files 1129–1133（Detective Play Murder Case）。动画尚未播出，只填 chapterIndex（动画模式下不显示）。此前多次表白被打断（931–935、958–962、1018–1021、1039–1042、1067–1069…）都没有改变状态，不单列。<br>⚠ 与 revt5-heiji-kazuha-dating 同一话/集，先后靠数组顺序（order 字段） | [Heiji Hattori and Kazuha Toyama](https://www.detectiveconanworld.com/wiki/Heiji_Hattori_and_Kazuha_Toyama?oldid=411958) 411958 §Volume 106: File 1129-1133<br>[Heiji Hattori](https://www.detectiveconanworld.com/wiki/Heiji_Hattori?oldid=414231) 414231 |

## 四、对不上现有关系的变化点（3）

| 双方 | 话 / 集 | 变化 | 为什么对不上 | 来源 |
|---|---|---|---|---|
| 赤井秀一（FBI） ↔ 琴酒 | ch504 / ep425 | 黑色冲击：赤井从 700 码外狙击琴酒，叫他"亲爱的恋人（宿敌）"，两人在正篇第一次正面交锋。 | 现有只有 p_akai_bo ↔ p_gin「宿敌」（revealedAt ch599 / ep497），没有 p_akai_fbi ↔ p_gin；ch504 时诸星大身份还没揭晓。可新增 link 或把这条挂到 p_akai_bo 上（会早于其 revealedAt）。 | Gin and Shuichi Akai 309701 |
| 宫野志保 ↔ 黑衣组织（整体） | ch178 / ep129 | 叛逃。 | 组织不是一个 persona，没有对应的 link；已用 p_gin / p_vodka ↔ p_miyano_shiho 两条 BETRAYED 代替，角色本身的 DEFECT 事件已有 evt-bo-s10-01。 | Shiho Miyano 411482 |
| 降谷零 ↔ 苏格兰（诸星大视角） | ch954 / ep866 | 赤井在天台劝苏格兰别自尽，苏格兰听到脚步声后自尽，赤井揽下罪名。 | 现有 p_akai_bo ↔ p_scotch「组织时期一同执行狙击任务」可以挂一条 ENDED_BY_DEATH，但苏格兰的死已有 DEATH 事件（evt-bo-scotch-death），建议按下面"由死亡事件自动变灰"的方案统一处理，不单独写。 | Shuichi Akai and Rei Furuya 414252 |

## 五、新增 newStatus 的提案

### 现有的值（schema `RelationshipEvent.newStatus` enum）

| 值 | 含义 | 现在怎么显示 | 关口 2 打算怎么画 | 现有事件 | 本期候选 |
|---|---|---|---|---|---|
| `UNCONFESSED` | 互有好感但没表白 | CP 面板文字"未表白"；关系线不变 | 恋爱线默认样式（粉色细虚线），标签"未表白" | 0 | 0 |
| `CONFESSED` | 至少一方已经表白 | CP 面板文字"已表白"；关系线不变 | 粉色实线，标签"已表白" | 1 | 2 |
| `DATING` | 交往中（含复合） | CP 面板文字"交往中"；关系线不变 | 玫红实线加粗，标签"交往中" | 2 | 5 |
| `CONFIRMED` | 确定关系（本期用于第一次接吻/明确在一起） | CP 面板文字"确定关系"；关系线不变 | 同 DATING，标签前加小心形"确定关系" | 0 | 1 |
| `SEPARATED` | 分开/分手/分居 | CP 面板文字"已分离"；关系线不变 | 原颜色降饱和的虚线，标签"已分开"（家人用"分居"） | 1 | 3 |

### 准备新增的值

| 值 | 含义 | 界面上打算怎么画 | 本期候选 |
|---|---|---|---|
| `ESTRANGED` | 反目/结怨（含一方误会对方） | 橙红色虚线，标签"结怨" | 4 |
| `RECONCILED` | 和解，回到正常关系 | 恢复该关系类型的原颜色实线，变化时闪一下"和解"标签 | 1 |
| `ALLIED` | 合作/结盟（包括暂时休战一起对付共同的敌人） | 青绿色实线，标签"合作" | 4 |
| `BETRAYED` | 一方背叛另一方（叛逃、卧底暴露、暗中为对立阵营做事） | 深红色实线带折线（闪电）记号，标签"背叛" | 4 |
| `CAPTURED` | 一方被另一方抓获/控制 | 深灰实线，被控制一端画锁形记号，标签"被捕" | 1 |
| `ENDED_BY_DEATH` | 因一方死亡而结束 | 淡灰色细实线（约 35% 不透明），标签"（已故）"；点到线上仍显示原 label 和历史 | 4 |

其他说明：
- UNCONFESSED 本期没有用到（它就是恋爱线没有事件时的默认状态），保留。
- 没有事件的关系线照旧按关系类型画；有事件的线在时间轴拖到事件点时做一次过渡动画（颜色/线型渐变 + 标签淡入），这属于关口 2。
- 建议 ENDED_BY_DEATH 之外，再由 characterEvents 的 DEATH（以及揭晓前的 FAKE_DEATH）自动把一端已死的线画成同样的淡灰，这样不用为每条关系写事件。
- 同一关系在同一话/集有多条事件时（本期 2 处：赤井↔明美 ch599 / ep497 与现有 revt-bo-s29-01 同点，平次↔和叶 ch1133），候选里带 `order`；schema 的 RelationshipEvent 不允许额外字段，关口 2 要么加一个可选的 `order`，要么约定按数组顺序（JS 排序是稳定的）。

## 六、看过但没有做成候选的（9）

| 关系 | 为什么没做 |
|---|---|
| 工藤新一 ↔ 毛利兰 | 现有 revt-001（CONFESSED ch752 / ep621，伦敦）和 revt-003（DATING ch1005 / ep928，清水寺）与 Shinichi Kudo and Ran Mouri 页一致（Holmes' Revelation 743–752 / 617–621；Scarlet School Trip 1000–1005 / 927–928），不重复。 |
| 高木 ↔ 佐藤（现有 revt-002） | ⚠ 现有 DATING 的 chapterIndex 是 422，但 Wataru Takagi and Miwako Sato 页把第一次约会（Metropolitan Police Detective Love Story 5）记为 Files 404–406 / Episodes 358–359；episodeIndex 358 对，chapterIndex 应是 404 左右。只列出，没有改。 |
| 白鸟 ↔ 佐藤 | 白鸟在 File 705 放弃追求佐藤；现有状态值里没有"放弃/单恋结束"，为一条单恋新增状态不划算。可在关口 2 用 SEPARATED 或不处理。 |
| 平次 ↔ 和叶（多次表白未遂） | File 912 平次意识到自己的心意、931–935 / 958–962 / 1018–1021 / 1039–1042 / 1067–1069 / 1116–1118 多次表白被打断：状态都还是未表白，不单列。 |
| 由美 ↔ 秀吉（File 902 之吻） | wiki 在 928–930 写明之后"still have not gotten back together"，不算复合。 |
| 柯南 ↔ 灰原 | Conan Edogawa and Ai Haibara 页：从互不信任到同伴是渐进的，没有可以落到某一话的转折点。 |
| 黑羽快斗 ↔ 中森青子、工藤优作 ↔ 有希子、大和 ↔ 上原、萩原千速 ↔ 横沟 | 正篇里没有状态变化（快斗和青子的"成为一对"只在《YAIBA》后日谈；上原只是后悔当年没表白）。 |
| 若狭 ↔ 灰原 | File 1163–1166 灰原拉住若狭是情感描写，不是关系状态的变化。 |
| 其他一方死亡的关系（皮斯科、爱尔兰、苏格兰、明美与琴酒、本堂伊森、羽田浩司、阿曼达…） | 建议关口 2 由 characterEvents 的 DEATH 自动把这类线画成淡灰色，不逐条写 ENDED_BY_DEATH；只在死亡本身就是这段关系的剧情点时（恋人/爱慕对象）写成事件。 |
