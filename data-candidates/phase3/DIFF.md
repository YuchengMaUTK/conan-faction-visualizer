# 第三期 · 关口 2：人物关系候选数据 diff

由 `npx tsx scripts/relations/merge.ts diff` 生成，请勿手改。关口 2 验收通过后已用 `merge.ts apply` 合进 `public/conan-data.json`（diff 以合并前的 main 为基准：`--base`）。

来源：Detective Conan World wiki，经第一期 MediaWiki 客户端（`scripts/bo-timeline/mw-client.ts`：同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存）读取。每条关系都附页面和 revid；label 是自己写的中文概括，不是 wiki 原文。

## 总览

- 关系：现有 52 条 + 新增 252 条 = **304 条**（high 208 / medium 42 / low 2）
- 新增关系按类型：family 63，superior_subordinate 24，colleague 20，friendship 78，master_apprentice 15，classmate 10，romantic 20，rivalry 21，other 1（classmate 为本期新增类型）
- 主要人物 85 人，至少一条关系：**85 / 85**
- 实体：147 → 151（合并 2，新增 6）；结构性修复 81 项
- 预览校验（`node scripts/validate-data.cjs scripts/cache/phase3-preview.json`）：**通过**

```
Entities: 151
CharacterEvents: 192
Links: 304
RelationshipEvents: 3
StoryArcs: 13
Total Personas: 163
All checks passed!
```

## 低置信度条目（3）

| 置信度 | 操作 | 内容 | ID |
|---|---|---|---|
| **low** | appearances | appearances.json：e_kaitou_kid 的出场列表并入 e_kaito_kuroba（并集）<br>*e_kaitou_kid 的出场列表来自 wiki「Kaitou Kid Appearances」，可能含初代基德（盗一）在回忆里的出场（例如动画 472–473），无法逐集区分，全部并入快斗；会让快斗的共同出场线略多。* | `fix-merge-kid:appearances` |

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **low** | 诸伏景光 ↔ 风见裕也<br>`p_hiromitsu_morofushi` ↔ `p_yuya_kazami` | colleague | 公安同僚 | ch1021<br>*两人中较晚的首次登场（wiki infobox）；不早于 p_hiromitsu_morofushi 的揭晓点* | [Yuya Kazami](https://www.detectiveconanworld.com/wiki/Yuya_Kazami?oldid=412557) 412557 | wiki 只写"Yuya Kazami was his comrade"，没有写在哪一话揭晓；暂取两人中较晚的首次登场，实际可能更晚。 | `psa-20` |
| **low** | 黑田兵卫 ↔ 羽田浩司<br>`p_hyoue_kuroda` ↔ `p_kohji_haneda` | other | 十七年前的案件：没能救下他 | ep910 / ch989<br>*wiki 正文写明的揭晓篇* | [Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688 | wiki 说黑田本应与阿曼达见面、没能救下两人；揭晓话数没写明，取 wiki 记载黑田翻阅17年前案卷的「燃烧帐篷」篇。类型按验收意见改为通用的 other。 | `rum-08` |

## 结构性修复（fixes.json）

| 置信度 | 操作 | 内容 | ID |
|---|---|---|---|
| high | moveEvent | 事件 evt-auto-e_scotch（JOIN ep836/ch937「苏格兰威士忌首次登场，公安卧底」）改挂 e_hiromitsu_morofushi / p_scotch<br>*苏格兰的首次登场，归到代号身份。* | `fix-merge-scotch:evt-auto-e_scotch` |
| high | moveEvent | 事件 evt-bo-scotch-death（DEATH ep836/ch937「苏格兰（诸伏景光）卧底身份暴露后自尽。死亡发生在正篇之前，在回忆中揭示。」）改挂 e_hiromitsu_morofushi / p_scotch<br>*死亡事件原本就挂在 p_scotch。* | `fix-merge-scotch:evt-bo-scotch-death` |
| high | appearances | appearances.json：e_scotch 的出场列表并入 e_hiromitsu_morofushi（并集） | `fix-merge-scotch:appearances` |
| high | mergeEntity | 合并 e_scotch → e_hiromitsu_morofushi：p_scotch 成为诸伏景光的代号身份；诸伏景光本名身份在「基德与妖精之唇」篇揭晓前完全不显示（同降谷零的公安身份做法）；改挂事件 2 条，指向 e_scotch 的关系 0 条（原数据里没有） | `fix-merge-scotch` |
| **medium** | patchEvent | 原「诸伏景光首次登场」事件（ep836/ch937）与苏格兰首次登场重复，而且会在本名揭晓前泄露本名：改为 PLOT「苏格兰的本名揭晓」，时间移到 ep984/ch1021（原：JOIN ep836/ch937「诸伏景光首次登场」）<br>*wiki 只写揭晓在 Manga 1018–1021 / Anime 983–984 这一篇，取最后一话/集。* | `fix-hiromitsu-join` |
| high | moveEvent | 事件 evt-auto-e_kaitou_kid（JOIN ep76/ch156「怪盗基德首次登场」）改挂 e_kaito_kuroba / p_kaitou_kid<br>*正篇 File 156 / 动画 76 的基德是快斗（初代基德八年前已失踪），归到第二代基德。* | `fix-merge-kid:evt-auto-e_kaitou_kid` |
| **low** | appearances | appearances.json：e_kaitou_kid 的出场列表并入 e_kaito_kuroba（并集）<br>*e_kaitou_kid 的出场列表来自 wiki「Kaitou Kid Appearances」，可能含初代基德（盗一）在回忆里的出场（例如动画 472–473），无法逐集区分，全部并入快斗；会让快斗的共同出场线略多。* | `fix-merge-kid:appearances` |
| high | mergeEntity | 合并 e_kaitou_kid → e_kaito_kuroba：p_kaitou_kid 成为黑羽快斗的身份（第二代怪盗基德）；快斗本人身份在正篇首次露面（File 159 / 动画 76）前不显示；改挂事件 1 条，指向 e_kaitou_kid 的关系 0 条（原数据里没有） | `fix-merge-kid` |
| high | addPersona | 黑羽盗一新增身份 p_toichi_kid「怪盗基德（初代）」，揭晓点：「新一的童年冒险」篇（Manga 570–573，动画 472–473）<br>*头像用 wiki 已有的怪盗基德形象（p_kaitou_kid.png，同一身白衣）：不能用盗一本人的脸，否则在「新一的童年冒险」篇之前单独显示的初代基德节点会泄露他是谁。不新画。* | `fix-toichi-kid` |
| high | addPersona | 胁田兼则新增身份 p_rum「朗姆」（代号 Rum），揭晓点：FBI 连续杀人事件（Manga 1061–1066，动画 1077–1079）；true_name.ja 由「ラム」改为「脇田 兼則」<br>*wiki infobox 的 japanese-name 写的是「ラム」，「脇田 兼則」取自正文。朗姆没有不泄露身份的 wiki 图（Rum 页面是指向胁田的剧透软重定向），头像用通用剪影：用胁田的脸会在 File 1066 前泄露身份。* | `fix-rum` |
| high | addEntity | 新增 e_irish 爱尔兰（剧场版第13部，canon: movie）<br>*status=dead 需要 DEATH 事件：剧场版事件不设集数/话数（默认显示）。头像按现有脚本从 wiki 取 Irish Profile.jpg，取不到则用剪影。* | `fix-irish` |
| high | addEntity | 新增 e_curacao 库拉索（剧场版第20部，canon: movie）<br>*同上。* | `fix-curacao` |
| high | addEntities | 新增铃木家三人：e_shiro_suzuki 铃木史郎、e_tomoko_suzuki 铃木朋子、e_ayako_suzuki 铃木绫子<br>*首次登场、日文名取自各自 wiki infobox。sub_faction 沿用现有平民角色的 DETECTIVE 写法。* | `fix-suzuki` |
| high | addEntities | 新增 e_natalie_kuruma 娜塔莉·来间（伊达航的女友）<br>*她没有独立 wiki 页面；首次登场取所在案件 Manga 804–808 / 动画 681–683。死亡发生在正篇之前，事件时间取揭晓篇的最后一话/集。* | `fix-natalie` |
| high | patchLink | 已有关系 p_furuya_psb ↔ p_akai_fbi [rivalry]「对手」：label 改为「因苏格兰之死结怨」，补 revealedAt ch938/ep837<br>*wiki 在「不和的少女乐队」篇首次写明降谷认为赤井杀了苏格兰；真相（景光自尽）在「波本的任务」篇（954–957 / 866–867）。* | `fix-link-furuya-akai` |
| high | patchLink | 已有关系 p_akai_bo ↔ p_gin [rivalry] 补 revealedAt ep497/ch599（= 诸星大身份的揭晓点）<br>*p_akai_bo 是 hiddenUntilRevealed 身份，UI 本来就不会提前显示；补上是为了通过新增的「关系不能早于隐藏身份揭晓」检查。* | `fix-link-rye-gin` |
| high | patchLink | 已有关系 p_akai_bo ↔ p_akemi [romantic] 补 revealedAt ep497/ch599（= 诸星大身份的揭晓点）<br>*p_akai_bo 是 hiddenUntilRevealed 身份，UI 本来就不会提前显示；补上是为了通过新增的「关系不能早于隐藏身份揭晓」检查。* | `fix-link-rye-akemi` |
| high | note | 爱尔兰、库拉索的 entity 带 canon: "movie"（类型定义、schema、validate-data 同步）；它们的关系不设 revealedAt | `fix-canon-irish-curacao` |
| high | groups | 新增 groups 19 个（快捷入口 10 个）：赤井一家(5)、警校组(6)、工藤家(3)、毛利家(3)、服部家·远山家(5)、黑羽家·怪盗基德(11)、少年侦探团(8)、FBI(4)、公安(4)、黑衣组织核心(11)、铃木家(6)、宫野家(4)、CIA·本堂家(3)、朗姆相关·17年前的案件(7)、黑衣组织全员(27)、警视厅(52)、各地警察(12)、身份未明的神秘人物(4)、亲友与其他(11) | `groups` |

## 阵营 / canon 修正（fixes.json）

| 置信度 | 操作 | 内容 | ID |
|---|---|---|---|
| high | faction | p_hiromitsu_morofushi（诸伏景光）：RED / DETECTIVE → RED / PSB | `fix-factions:p_hiromitsu_morofushi` |
| high | faction | p_yuya_kazami（风见裕也）：RED / TOKYO_MPD → RED / PSB | `fix-factions:p_yuya_kazami` |
| high | faction | p_ethan_hondou（本堂伊森）：RED / DETECTIVE → RED / CIA | `fix-factions:p_ethan_hondou` |
| high | faction | p_tsutomu_akai（赤井务武）：RED / FBI → RED / MI6 | `fix-factions:p_tsutomu_akai` |
| high | faction | p_mary_sera（世良玛丽）：RED / DETECTIVE → RED / MI6 | `fix-factions:p_mary_sera` |
| high | faction | p_amanda_hughes（阿曼达·休斯）：RED / FBI → OTHER | `fix-factions:p_amanda_hughes` |
| high | faction | p_kaito_kuroba（黑羽快斗）：RED / DETECTIVE → OTHER / MAGIC_KAITO | `fix-factions:p_kaito_kuroba` |
| high | faction | p_toichi_kuroba（黑羽盗一）：OTHER / KAITOU_KID → OTHER | `fix-factions:p_toichi_kuroba` |
| high | faction | p_kanenori_wakita（胁田兼则）：BLACK / BO_CORE → OTHER | `fix-factions:p_kanenori_wakita` |
| high | faction | p_atsushi_miyano（宫野厚司）：RED / DETECTIVE → OTHER / BO_RESEARCHER | `fix-factions:p_atsushi_miyano` |
| high | faction | p_elena_miyano（宫野艾莲娜）：RED / DETECTIVE → OTHER / BO_RESEARCHER | `fix-factions:p_elena_miyano` |
| high | faction | p_heizo_hattori（服部平藏）：RED / TOKYO_MPD → RED / OSAKA_PD | `fix-factions:p_heizo_hattori` |
| high | faction | p_ginshiro_toyama（远山银司郎）：RED / TOKYO_MPD → RED / OSAKA_PD | `fix-factions:p_ginshiro_toyama` |
| high | faction | p_goro_otaki（大泷悟郎）：RED / TOKYO_MPD → RED / OSAKA_PD | `fix-factions:p_goro_otaki` |
| high | faction | p_kansuke_yamato（大和敢助）：RED / TOKYO_MPD → RED / NAGANO_PD | `fix-factions:p_kansuke_yamato` |
| high | faction | p_yui_uehara（上原由衣）：RED / TOKYO_MPD → RED / NAGANO_PD | `fix-factions:p_yui_uehara` |
| high | faction | p_taka_aki_morofushi（诸伏高明）：RED / TOKYO_MPD → RED / NAGANO_PD | `fix-factions:p_taka_aki_morofushi` |
| high | faction | p_jugo_yokomizo（横沟重悟）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_jugo_yokomizo` |
| high | faction | p_chihaya_hagiwara（萩原千速）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_chihaya_hagiwara` |
| high | faction | p_sango_yokomizo（横沟参悟）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_sango_yokomizo` |
| high | faction | p_misao_yamamura（山村操）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_misao_yamamura` |
| high | faction | p_tsuyoshi_shikatsuno（鹿角刚士）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_tsuyoshi_shikatsuno` |
| high | faction | p_fumimaro_ayanokoji（绫小路文麿）：RED / TOKYO_MPD → RED / OTHER_PD | `fix-factions:p_fumimaro_ayanokoji` |
| high | faction | p_scotch（苏格兰威士忌）：BLACK / BO_INFILTRATOR → BLACK / BO_OUTER | `fix-factions:p_scotch` |
| high | canon | e_riesling（雷司令）：{"canon":"movie"} | `fix-canon:e_riesling` |
| high | canon | e_masaaki_okakura（冈仓政明）：{"canon":"movie"} | `fix-canon:e_masaaki_okakura` |
| high | canon | e_yoshiaki_hara（原佳明）：{"canon":"movie"} | `fix-canon:e_yoshiaki_hara` |
| high | canon | e_tsuyoshi_shikatsuno（鹿角刚士）：{"canon":"movie"} | `fix-canon:e_tsuyoshi_shikatsuno` |
| high | canon | e_tadayoshi_uno（宇野忠义）：{"canon":"movie"} | `fix-canon:e_tadayoshi_uno` |
| high | canon | e_toshio_moroboshi（诸星登志夫）：{"canon":"movie"} | `fix-canon:e_toshio_moroboshi` |
| high | canon | e_akako_koizumi（小泉红子）：{"canon":"magic_kaito"} | `fix-canon:e_akako_koizumi` |

## 中文名 / 日文名修正

| 置信度 | 操作 | 内容 | ID |
|---|---|---|---|
| high | renameZh | e_toichi_kuroba：黒羽盗一 → 黑羽盗一<br>*任务点名* | `fix-zh-names:e_toichi_kuroba` |
| high | renameZh | e_chikage_kuroba：黒羽千影 → 黑羽千影<br>*任务点名* | `fix-zh-names:e_chikage_kuroba` |
| high | renameZh | e_yuya_kazami：风見裕也 → 风见裕也<br>*任务点名* | `fix-zh-names:e_yuya_kazami` |
| high | renameZh | e_hyoue_kuroda：黒田兵卫 → 黑田兵卫<br>*任务点名* | `fix-zh-names:e_hyoue_kuroda` |
| high | renameZh | e_heizo_hattori：服部平蔵 → 服部平藏<br>*任务点名* | `fix-zh-names:e_heizo_hattori` |
| high | renameZh | e_james_black：布莱克詹姆斯 → 詹姆斯·布莱克<br>*任务点名：原文把姓放在前面* | `fix-zh-names:e_james_black` |
| high | renameZh | e_mysterious_old_man_with_bird：鷹を持つ老人 → 带鹰的神秘老人<br>*任务点名：原文是日文「鷹を持つ老人」，按 wiki 英文名 Mysterious Old Man with Bird 意译* | `fix-zh-names:e_mysterious_old_man_with_bird` |
| high | renameZh | e_hachizo_onizuka：鬼冢八蔵 → 鬼冢八藏<br>*验收人点名* | `fix-zh-names:e_hachizo_onizuka` |
| high | renameZh | e_muga_iori：伊織無我 → 伊织无我<br>*验收人点名* | `fix-zh-names:e_muga_iori` |
| high | renameZh | e_masaaki_okakura：岡倉政明 → 冈仓政明<br>*岡/倉 为日文字形* | `fix-zh-names:e_masaaki_okakura` |
| high | renameZh | e_suguru_itakura：板倉卓 → 板仓卓<br>*倉 为日文字形* | `fix-zh-names:e_suguru_itakura` |
| high | renameZh | e_manabu_fujimaki：藤巻学 → 藤卷学<br>*巻 为日文字形* | `fix-zh-names:e_manabu_fujimaki` |
| high | renameZh | e_female_forensics_member：女性鑑識員 → 女性鉴识员<br>*鑑識員 为日文字形* | `fix-zh-names:e_female_forensics_member` |
| high | renameZh | e_toshio_moroboshi：諸星登志夫 → 诸星登志夫<br>*諸 为繁体/日文字形* | `fix-zh-names:e_toshio_moroboshi` |
| high | renameZh | e_detective_takikawa：滝川 → 泷川<br>*滝 为日文字形* | `fix-zh-names:e_detective_takikawa` |
| high | renameZh | e_detective_saitoh：斉藤 → 齐藤<br>*斉 为日文字形* | `fix-zh-names:e_detective_saitoh` |
| high | renameZh | e_detective_hirota：広田 → 广田<br>*広 为日文字形* | `fix-zh-names:e_detective_hirota` |
| high | renameZh | e_jugo_yokomizo：横溝重悟 → 横沟重悟<br>*溝 为日文字形* | `fix-zh-names:e_jugo_yokomizo` |
| high | renameZh | e_fumimaro_ayanokoji：綾小路文麿 → 绫小路文麿<br>*綾 为日文字形（麿 在简体中沿用）* | `fix-zh-names:e_fumimaro_ayanokoji` |
| high | renameZh | e_tomonori_ogawara：大河原倫徳 → 大河原伦德<br>*倫徳 为日文字形* | `fix-zh-names:e_tomonori_ogawara` |
| high | renameZh | e_tamekichi_matsushiro：松代為吉 → 松代为吉<br>*為 为日文字形* | `fix-zh-names:e_tamekichi_matsushiro` |
| high | renameZh | e_jirokichi_suzuki：鈴木次郎吉 → 铃木次郎吉<br>*鈴 为日文字形* | `fix-zh-names:e_jirokichi_suzuki` |
| high | renameZh | e_shukichi_haneda：羽田秀𠮷 → 羽田秀吉<br>*𠮷（土口）是日文原作用字，简体通行译名写「秀吉」；日文名保留 𠮷* | `fix-zh-names:e_shukichi_haneda` |
| high | renameZh | e_momiji_ooka：大岡红叶 → 大冈红叶<br>*岡 为日文字形* | `fix-zh-names:e_momiji_ooka` |
| high | renameZh | e_sakurako_yonehara：米原桜子 → 米原樱子<br>*桜 为日文字形* | `fix-zh-names:e_sakurako_yonehara` |
| high | renameZh | e_keiko_momoi：桃井恵子 → 桃井惠子<br>*恵 为日文字形* | `fix-zh-names:e_keiko_momoi` |
| high | renameZh | e_takahiro_sanada：真田貴大 → 真田贵大<br>*貴 为日文字形* | `fix-zh-names:e_takahiro_sanada` |
| high | renameZh | e_inspector_yuminaga_s_assistant：弓长警部の副 → 弓长警部的助手<br>*原文混入假名「の」，按 wiki 英文名意译* | `fix-zh-names:e_inspector_yuminaga_s_assistant` |
| high | patchNames | e_riesling name.ja："リースリング (Rīsuringu)  レオナ・ブッフホルツ" → 「リースリング」<br>*原值混入罗马字和别名「(Rīsuringu)  レオナ・ブッフホルツ」；别名 レオナ・ブッフホルツ 来自小说版，保留到 nicknames* | `fix-ja-names:e_riesling` |
| high | patchNames | e_ginshiro_toyama name.ja："遠山 銀司郎  (Tōyama Ginshirō)[1]" → 「遠山 銀司郎」<br>*原值混入罗马字和脚注「[1]」* | `fix-ja-names:e_ginshiro_toyama` |
| high | patchNames | e_tsuyoshi_shikatsuno name.ja：null → 「鹿角 剛士」<br>*原值缺失（显示为 undefined）；wiki infobox english-name 栏写着 鹿角 剛士* | `fix-ja-names:e_tsuyoshi_shikatsuno` |

validate-data 新增检查：中文名里不能有假名或日文/繁体字形（附对照表）；日文名不能残留 undefined、括号罗马字或脚注；关系不能早于两端被隐藏身份的揭晓点；每个 entity 至少一条关系或属于一个 group（UI 可找到）。

## 修正建议（proposals.json；关口 2 验收已全部批准，由 fix-factions / fix-canon 应用）

| 对象 | 现状 | 建议 | wiki 依据 |
|---|---|---|---|
| `p_hiromitsu_morofushi` 诸伏景光 | RED / DETECTIVE | RED / PSB | Hiromitsu Morofushi: investigator from the Tokyo MPD Public Security Bureau |
| `p_scotch` 苏格兰 | BLACK / BO_INFILTRATOR | 保持不变（与 p_furuya_bourbon 的 BO_OUTER 写法不一致，可统一为 BO_OUTER） | — |
| `p_yuya_kazami` 风见裕也 | RED / TOKYO_MPD | RED / PSB | Yuya Kazami: Tokyo MPD Public Security Bureau Assistant Inspector |
| `p_hyoue_kuroda` 黑田兵卫 | RED / TOKYO_MPD | 保持 TOKYO_MPD（警视厅管理官），另在 g_psb 群组里 | Rei Furuya: revealed in Movie 22 that Kuroda is Zero's superior in the PSB |
| `p_ethan_hondou` 本堂伊森 | RED / DETECTIVE | RED / CIA | Ethan Hondou: CIA agent |
| `p_tsutomu_akai` 赤井务武 | RED / FBI | RED / MI6 | Tsutomu Akai: MI6 agent |
| `p_mary_sera` 世良玛丽 | RED / DETECTIVE | RED / MI6 | Mary Sera: MI6 agent / Housewife |
| `p_amanda_hughes` 阿曼达·休斯 | RED / FBI | OTHER（无子阵营） | Amanda Hughes: Politician |
| `p_kaito_kuroba` 黑羽快斗 | RED / DETECTIVE | OTHER / MAGIC_KAITO（平民身份）；基德身份 p_kaitou_kid 保持 OTHER / KAITOU_KID | Kaito Kuroba: Ekoda High School Student / Magician / Phantom Thief (secretly) |
| `p_toichi_kuroba` 黑羽盗一 | OTHER / KAITOU_KID | OTHER（无子阵营，魔术师）；KAITOU_KID 只留给新身份 p_toichi_kid | Toichi Kuroba: Magician / Phantom Thief (secretly) |
| `p_kanenori_wakita` 胁田兼则 | BLACK / BO_CORE | OTHER（寿司店厨师的表面身份）；BLACK 只留给新身份 p_rum。否则朗姆揭晓前胁田就被画在黑区，等于剧透 | Kanenori Wakita: revealed to be Rum in the FBI Serial Murder Case (File 1066) |
| `p_atsushi_miyano, p_elena_miyano` 宫野厚司、宫野艾莲娜 | RED / DETECTIVE | BLACK / BO_OUTER（组织的研究员）或 OTHER | 两人在组织里研究 APTX（wiki: Silver Bullet project）；具体归属请验收人定 |
| `p_heizo_hattori, p_ginshiro_toyama, p_goro_otaki` 服部平藏、远山银司郎、大泷悟郎 | RED / TOKYO_MPD | RED / OSAKA_PD | Director General / Chief Superintendent / Chief Inspector of the Osaka Prefectural Police |
| `p_kansuke_yamato, p_yui_uehara, p_taka_aki_morofushi` 大和敢助、上原由衣、诸伏高明 | RED / TOKYO_MPD | RED / NAGANO_PD | Nagano Prefectural Police |
| `p_jugo_yokomizo, p_chihaya_hagiwara, p_sango_yokomizo, p_misao_yamamura, p_tsuyoshi_shikatsuno, p_fumimaro_ayanokoji` 横沟重悟、萩原千速、横沟参悟、山村操、鹿角刚士、绫小路文麿 | RED / TOKYO_MPD | RED / OTHER_PD | Kanagawa / Shizuoka / Gunma / Nara / Kyoto prefectural police |
| `p_hachizo_onizuka` 鬼冢八藏 | RED / TOKYO_MPD | 保持（警视厅警察学校教官） | Tokyo Metropolitan Police Academy instructor |
| `e_riesling, e_masaaki_okakura, e_yoshiaki_hara` 雷司令、冈仓政明、原佳明 | 无 canon 字段 | canon: "movie"（同爱尔兰、库拉索） | wiki first-appearance 只有剧场版（Movie 20 / Movie 13 / Movie 5）；Riesling 页面写明 non-canon |
| `e_tsuyoshi_shikatsuno, e_tadayoshi_uno, e_toshio_moroboshi` 鹿角刚士、宇野忠义、诸星登志夫 | 无 canon 字段 | canon: "movie" | wiki first-appearance 只有剧场版（Movie 14 / Movie 14 / Movie 6） |
| `e_akako_koizumi` 小泉红子 | RED / DETECTIVE，无 canon 字段 | OTHER / MAGIC_KAITO；正篇不存在（wiki 状态：Non-existing (Detective Conan)），是否需要新的 canon 值（如 magic_kaito）请定 | Akako Koizumi: first appearance Magic Kaito Chapter 6 / OVA 1 |

## 首次登场取值说明

`fa` 型 revealedAt 取两人在 wiki infobox「first-appearance」里最早的 File / Episode 编号中较晚的那个；某一栏只有一方有编号时，那一栏不设（该模式按集话映射换算）；两栏都凑不齐时（一方只在《魔术快斗》出场），取另一方的首次登场。以下 infobox 写法不规整，手工取值：

- `e_takagi`：ep66 / ch171 — infobox: Episode 21 (prototype) / Episode 66 (official)
- `e_miyano_shiho`：ep129 / ch178 — 灰原哀/雪莉身份在 File 178 / 动画 129 揭晓（同 p_miyano_shiho.revealedAt）
- `e_akemi`：ep128 / ch13 — infobox: 动画第13集的登场被后来的第128集取代
- `e_toichi_kuroba`：ep219 / ch573 — 正篇漫画首次（回忆）出场取「新一的童年冒险」篇 File 573；动画取 infobox Episode 219
- `e_chihaya_hagiwara`：ep1098 / ch1073 — infobox: Episode 1038 是动画原创的童年形象
- `e_hachizo_onizuka`：ep1029 / ch1135 — infobox: File 1135 / Episode 1029
- `e_muga_iori`：ch983 — infobox: File 981 化名出场，File 983 以本人身份出现；动画只有剧场版
- `e_natalie_kuruma`：ep681 / ch804 — 没有独立页面，取所在案件 Manga 804–808 / Anime 681–683
- `e_kohji_haneda`：ep861 / ch948 — infobox: File 947 只有剪影，File 948 / Episode 861 露脸

## 新增关系 · 赤井一家（30）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 诸星大 ↔ 波本<br>`p_akai_bo` ↔ `p_furuya_bourbon` | colleague | 组织时期的同僚（莱伊、波本、苏格兰同组） | ep837 / ch938<br>*wiki 正文写明的揭晓篇* | [Rei Furuya](https://www.detectiveconanworld.com/wiki/Rei_Furuya?oldid=416084) 416084 | 同上一篇揭示三人曾在同一站台；三人同组执行任务是 wiki 的推测（"it's possible they were on a mission together"）。 | `akai-30` |
| high | 赤井秀一 ↔ 世良真纯<br>`p_akai_fbi` ↔ `p_masumi_sera` | family | 兄妹（秀一是长兄） | ep704 / ch821<br>*wiki 正文写明的揭晓篇* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 | wiki：世良在神秘列车篇对质假赤井、说梦话时揭晓是赤井的妹妹（Manga File 821，动画 700–704，取该篇最后一集）。 | `akai-01` |
| high | 赤井秀一 ↔ 羽田秀吉<br>`p_akai_fbi` ↔ `p_shukichi_haneda` | family | 兄弟（秀吉是二哥） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Shukichi Haneda](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda?oldid=411977) 411977 | wiki：「海边的偶遇」篇（Manga 972–974，动画 881–882）回忆十年前赤井家一家四口，秀吉以二哥身份出现；取该篇最后一话/集。 | `akai-02` |
| high | 世良真纯 ↔ 羽田秀吉<br>`p_masumi_sera` ↔ `p_shukichi_haneda` | family | 兄妹（秀吉是二哥） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 | 世良此前只提到"二哥"，身份在「海边的偶遇」篇（972–974 / 881–882）随回忆揭晓。 | `akai-03` |
| high | 世良玛丽 ↔ 赤井秀一<br>`p_mary_sera` ↔ `p_akai_fbi` | family | 母子（长子） | ep882 / ch972<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | wiki Mary Sera：「In file 972, Mary is revealed to be the Akai family's mother」。动画取该篇最后一集 882。 | `akai-04` |
| high | 世良玛丽 ↔ 羽田秀吉<br>`p_mary_sera` ↔ `p_shukichi_haneda` | family | 母子（次子） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | 同上，「海边的偶遇」篇。 | `akai-05` |
| high | 世良玛丽 ↔ 世良真纯<br>`p_mary_sera` ↔ `p_masumi_sera` | family | 母女 | ep882 / ch972<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | File 972 揭晓玛丽是赤井家的母亲（此前只以"领域外的妹妹"身份出现）。 | `akai-06` |
| high | 赤井务武 ↔ 世良玛丽<br>`p_tsutomu_akai` ↔ `p_mary_sera` | family | 夫妻 | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | 务武首次登场即 File 974 / 动画 881（「海边的偶遇」篇回忆）。 | `akai-07` |
| high | 赤井务武 ↔ 赤井秀一<br>`p_tsutomu_akai` ↔ `p_akai_fbi` | family | 父子（长子，父亲失踪成为他加入FBI的动机） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | 同上。 | `akai-08` |
| high | 赤井务武 ↔ 羽田秀吉<br>`p_tsutomu_akai` ↔ `p_shukichi_haneda` | family | 父子（次子） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | 同上。 | `akai-09` |
| high | 赤井务武 ↔ 世良真纯<br>`p_tsutomu_akai` ↔ `p_masumi_sera` | family | 父女（真纯出生前父亲已失踪） | ep882 / ch974<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | 同上。 | `akai-10` |
| high | 世良玛丽 ↔ 宫野艾莲娜<br>`p_mary_sera` ↔ `p_elena_miyano` | family | 姐妹（玛丽是姐姐） | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | wiki：File 1049 回忆里贝尔摩德对玛丽说"你妹妹造的毒药"，正式确认两人是姐妹（「姐妹的生日派对」篇 1047–1050 / 1045–1046）。 | `akai-11` |
| high | 赤井秀一 ↔ 宫野志保<br>`p_akai_fbi` ↔ `p_miyano_shiho` | family | 表兄妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Shuichi Akai](https://www.detectiveconanworld.com/wiki/Shuichi_Akai?oldid=410681) 410681 | 由玛丽与艾莲娜是姐妹推出，wiki 两人页面 relatives 均列为 cousin；揭晓时间同 akai-11。 | `akai-12` |
| high | 赤井秀一 ↔ 宫野明美<br>`p_akai_fbi` ↔ `p_akemi` | family | 表兄妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Shuichi Akai](https://www.detectiveconanworld.com/wiki/Shuichi_Akai?oldid=410681) 410681 | 同上（两人另有已存在的恋人关系）。 | `akai-13` |
| high | 世良真纯 ↔ 宫野志保<br>`p_masumi_sera` ↔ `p_miyano_shiho` | family | 表姐妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 | 同上。 | `akai-14` |
| high | 世良真纯 ↔ 宫野明美<br>`p_masumi_sera` ↔ `p_akemi` | family | 表姐妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 | 同上。 | `akai-15` |
| high | 羽田秀吉 ↔ 宫野志保<br>`p_shukichi_haneda` ↔ `p_miyano_shiho` | family | 表兄妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Shukichi Haneda](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda?oldid=411977) 411977 | 同上。 | `akai-16` |
| high | 羽田秀吉 ↔ 宫野明美<br>`p_shukichi_haneda` ↔ `p_akemi` | family | 表兄妹 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Shukichi Haneda](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda?oldid=411977) 411977 | 同上。 | `akai-17` |
| high | 世良玛丽 ↔ 宫野志保<br>`p_mary_sera` ↔ `p_miyano_shiho` | family | 姨妈与外甥女 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | 同上。 | `akai-18` |
| high | 世良玛丽 ↔ 宫野明美<br>`p_mary_sera` ↔ `p_akemi` | family | 姨妈与外甥女 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Mary Sera](https://www.detectiveconanworld.com/wiki/Mary_Sera?oldid=413225) 413225 | 同上。 | `akai-19` |
| high | 宫野艾莲娜 ↔ 赤井秀一<br>`p_elena_miyano` ↔ `p_akai_fbi` | family | 姨妈与外甥 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | 同上。 | `akai-20` |
| high | 宫野艾莲娜 ↔ 世良真纯<br>`p_elena_miyano` ↔ `p_masumi_sera` | family | 姨妈与外甥女 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | 同上。 | `akai-21` |
| high | 宫野艾莲娜 ↔ 羽田秀吉<br>`p_elena_miyano` ↔ `p_shukichi_haneda` | family | 姨妈与外甥 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | 同上。 | `akai-22` |
| high | 羽田秀吉 ↔ 羽田浩司<br>`p_shukichi_haneda` ↔ `p_kohji_haneda` | family | 没有血缘的兄弟（秀吉敬重的棋士） | ep850 / ch947<br>*wiki 正文写明的揭晓篇* | [Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688 | wiki：「秀吉的信封」篇（Manga 947，动画 850）秀吉在电话里提到浩司。 | `akai-23` |
| high | 赤井秀一 ↔ 詹姆斯·布莱克<br>`p_akai_fbi` ↔ `p_james_black` | superior_subordinate | FBI 上司与部下 | ep258 / ch325<br>*两人中较晚的首次登场（wiki infobox）* | [James Black](https://www.detectiveconanworld.com/wiki/James_Black?oldid=407632) 407632 | 两人同为 FBI 的关系自詹姆斯登场起即交代。 | `akai-24` |
| high | 赤井秀一 ↔ 安德烈·卡迈尔<br>`p_akai_fbi` ↔ `p_andre_camel` | colleague | FBI 同事（卡迈尔因当年失误对赤井心怀愧疚） | ep497 / ch599<br>*两人中较晚的首次登场（wiki infobox）* | [Andre Camel](https://www.detectiveconanworld.com/wiki/Andre_Camel?oldid=407634) 407634 |  | `akai-25` |
| high | 赤井秀一 ↔ 水无怜奈<br>`p_akai_fbi` ↔ `p_kir` | colleague | 与 FBI 秘密合作的卧底 | ep500 / ch604<br>*wiki 正文写明的揭晓篇* | [Shuichi Akai](https://www.detectiveconanworld.com/wiki/Shuichi_Akai?oldid=410681) 410681 | 水无怜奈的 CIA 身份及与 FBI 的合作在 Kir 押送篇揭晓（与 p_hondou 身份揭晓时间一致）。 | `akai-26` |
| high | 冲矢昴 ↔ 阿笠博士<br>`p_akai_okiya` ↔ `p_hiroshi_agasa` | friendship | 邻居兼协助者（博士帮他变装成冲矢昴） | ep783 / ch897<br>*wiki 正文写明的揭晓篇* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 | 冲矢昴=赤井在绯色篇（Manga 894–898，动画 781–783）揭晓，阿笠协助变装同时交代。 | `akai-27` |
| high | 工藤有希子 ↔ 冲矢昴<br>`p_yukiko_kudo` ↔ `p_akai_okiya` | master_apprentice | 教他易容和做菜 | ep783 / ch897<br>*wiki 正文写明的揭晓篇* | [Yukiko Kudo](https://www.detectiveconanworld.com/wiki/Yukiko_Kudo?oldid=407606) 407606 | 同上。 | `akai-28` |
| high | 诸星大 ↔ 苏格兰威士忌<br>`p_akai_bo` ↔ `p_scotch` | colleague | 组织时期一同执行狙击任务 | ep837 / ch938<br>*wiki 正文写明的揭晓篇* | [Hiromitsu Morofushi](https://www.detectiveconanworld.com/wiki/Hiromitsu_Morofushi?oldid=407629) 407629 | wiki：「不和的少女乐队」篇（Manga 936–938，动画 836–837）世良回忆四年前在车站见到赤井与苏格兰背着贝斯包同行。 | `akai-29` |

## 新增关系 · 警校组（33）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **low** | 诸伏景光 ↔ 风见裕也<br>`p_hiromitsu_morofushi` ↔ `p_yuya_kazami` | colleague | 公安同僚 | ch1021<br>*两人中较晚的首次登场（wiki infobox）；不早于 p_hiromitsu_morofushi 的揭晓点* | [Yuya Kazami](https://www.detectiveconanworld.com/wiki/Yuya_Kazami?oldid=412557) 412557 | wiki 只写"Yuya Kazami was his comrade"，没有写在哪一话揭晓；暂取两人中较晚的首次登场，实际可能更晚。 | `psa-20` |
| **medium** | 鬼冢八藏 ↔ 降谷零<br>`p_hachizo_onizuka` ↔ `p_furuya_psb` | master_apprentice | 警校教官与学员 | ep1029 / ch1135<br>*wiki 正文写明的揭晓篇* | [Hachizo Onizuka](https://www.detectiveconanworld.com/wiki/Hachizo_Onizuka?oldid=404402) 404402 | 鬼冢在正篇 File 1135 首次登场（萩原称他"鬼冢教官"）；动画取 wiki infobox 的首次登场 Episode 1029，wiki 未写明该集是否交代师生关系。 | `psa-13` |
| **medium** | 鬼冢八藏 ↔ 诸伏景光<br>`p_hachizo_onizuka` ↔ `p_hiromitsu_morofushi` | master_apprentice | 警校教官与学员 | ep1029 / ch1135<br>*wiki 正文写明的揭晓篇* | [Hachizo Onizuka](https://www.detectiveconanworld.com/wiki/Hachizo_Onizuka?oldid=404402) 404402 | 同上。 | `psa-14` |
| **medium** | 鬼冢八藏 ↔ 松田阵平<br>`p_hachizo_onizuka` ↔ `p_jinpei_matsuda` | master_apprentice | 警校教官与学员（松田叫他"鬼公"） | ep1029 / ch1135<br>*wiki 正文写明的揭晓篇* | [Hachizo Onizuka](https://www.detectiveconanworld.com/wiki/Hachizo_Onizuka?oldid=404402) 404402 | 同上。 | `psa-15` |
| **medium** | 鬼冢八藏 ↔ 萩原研二<br>`p_hachizo_onizuka` ↔ `p_kenji_hagiwara` | master_apprentice | 警校教官与学员 | ep1029 / ch1135<br>*wiki 正文写明的揭晓篇* | [Hachizo Onizuka](https://www.detectiveconanworld.com/wiki/Hachizo_Onizuka?oldid=404402) 404402 | 同上。 | `psa-16` |
| **medium** | 鬼冢八藏 ↔ 伊达航<br>`p_hachizo_onizuka` ↔ `p_wataru_date` | master_apprentice | 警校教官与学员 | ep1029 / ch1135<br>*wiki 正文写明的揭晓篇* | [Hachizo Onizuka](https://www.detectiveconanworld.com/wiki/Hachizo_Onizuka?oldid=404402) 404402 | 同上。 | `psa-17` |
| high | 降谷零 ↔ 诸伏景光<br>`p_furuya_psb` ↔ `p_hiromitsu_morofushi` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Kenji Hagiwara](https://www.detectiveconanworld.com/wiki/Kenji_Hagiwara?oldid=409622) 409622 | wiki：「基德与妖精之唇」篇 File 1021 / 动画 984 的回忆里警校五人同框。 | `psa-01` |
| high | 降谷零 ↔ 松田阵平<br>`p_furuya_psb` ↔ `p_jinpei_matsuda` | classmate | 警校同期（松田教过他拆弹） | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Jinpei Matsuda](https://www.detectiveconanworld.com/wiki/Jinpei_Matsuda?oldid=416113) 416113 | 同上。 | `psa-02` |
| high | 降谷零 ↔ 萩原研二<br>`p_furuya_psb` ↔ `p_kenji_hagiwara` | classmate | 警校同期（萩原教过他开车） | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Kenji Hagiwara](https://www.detectiveconanworld.com/wiki/Kenji_Hagiwara?oldid=409622) 409622 | 同上。 | `psa-03` |
| high | 降谷零 ↔ 伊达航<br>`p_furuya_psb` ↔ `p_wataru_date` | classmate | 警校同期（降谷第一，伊达第二） | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Wataru Date](https://www.detectiveconanworld.com/wiki/Wataru_Date?oldid=407683) 407683 | 同上。 | `psa-04` |
| high | 诸伏景光 ↔ 松田阵平<br>`p_hiromitsu_morofushi` ↔ `p_jinpei_matsuda` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Hiromitsu Morofushi](https://www.detectiveconanworld.com/wiki/Hiromitsu_Morofushi?oldid=407629) 407629 | 同上。 | `psa-05` |
| high | 诸伏景光 ↔ 萩原研二<br>`p_hiromitsu_morofushi` ↔ `p_kenji_hagiwara` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Hiromitsu Morofushi](https://www.detectiveconanworld.com/wiki/Hiromitsu_Morofushi?oldid=407629) 407629 | 同上。 | `psa-06` |
| high | 诸伏景光 ↔ 伊达航<br>`p_hiromitsu_morofushi` ↔ `p_wataru_date` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Hiromitsu Morofushi](https://www.detectiveconanworld.com/wiki/Hiromitsu_Morofushi?oldid=407629) 407629 | 同上。 | `psa-07` |
| high | 松田阵平 ↔ 萩原研二<br>`p_jinpei_matsuda` ↔ `p_kenji_hagiwara` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Jinpei Matsuda](https://www.detectiveconanworld.com/wiki/Jinpei_Matsuda?oldid=416113) 416113 | 同上。 | `psa-08` |
| high | 松田阵平 ↔ 伊达航<br>`p_jinpei_matsuda` ↔ `p_wataru_date` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Jinpei Matsuda](https://www.detectiveconanworld.com/wiki/Jinpei_Matsuda?oldid=416113) 416113 | 同上。 | `psa-09` |
| high | 萩原研二 ↔ 伊达航<br>`p_kenji_hagiwara` ↔ `p_wataru_date` | classmate | 警校同期 | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Kenji Hagiwara](https://www.detectiveconanworld.com/wiki/Kenji_Hagiwara?oldid=409622) 409622 | 同上。 | `psa-10` |
| high | 降谷零 ↔ 诸伏景光<br>`p_furuya_psb` ↔ `p_hiromitsu_morofushi` | friendship | 发小，"Zero"与"Hiro" | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Taka'aki Morofushi](https://www.detectiveconanworld.com/wiki/Taka'aki_Morofushi?oldid=407628) 407628 | wiki：同一篇里高明想起弟弟说在东京交了个叫"Zero"的朋友。 | `psa-11` |
| high | 松田阵平 ↔ 萩原研二<br>`p_jinpei_matsuda` ↔ `p_kenji_hagiwara` | friendship | 拆弹组搭档、挚友（萩原殉职） | ep304 / ch373<br>*wiki 正文写明的揭晓篇* | [Jinpei Matsuda](https://www.detectiveconanworld.com/wiki/Jinpei_Matsuda?oldid=416113) 416113 | wiki：连续爆炸犯篇（Manga 369–373，动画 304）交代松田的挚友四年前死于爆炸。 | `psa-12` |
| high | 诸伏高明 ↔ 诸伏景光<br>`p_taka_aki_morofushi` ↔ `p_hiromitsu_morofushi` | family | 兄弟（高明是哥哥） | ep984 / ch1021<br>*wiki 正文写明的揭晓篇* | [Taka'aki Morofushi](https://www.detectiveconanworld.com/wiki/Taka'aki_Morofushi?oldid=407628) 407628 | wiki：「基德与妖精之唇」篇（1018–1021 / 983–984）揭晓苏格兰就是高明的弟弟诸伏景光。 | `psa-18` |
| high | 苏格兰威士忌 ↔ 世良真纯<br>`p_scotch` ↔ `p_masumi_sera` | friendship | 四年前在车站教她弹贝斯 | ep837 / ch938<br>*wiki 正文写明的揭晓篇* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 | wiki：「不和的少女乐队」篇世良回忆。 | `psa-19` |
| high | 诸伏景光 ↔ 山村操<br>`p_hiromitsu_morofushi` ↔ `p_misao_yamamura` | friendship | 儿时玩伴（叫他"Hiro酱"） | ep1124 / ch1084<br>*wiki 正文写明的揭晓篇* | [Hiromitsu Morofushi](https://www.detectiveconanworld.com/wiki/Hiromitsu_Morofushi?oldid=407629) 407629 | wiki：长野群马县境杀人事件（Manga 1082–1084，动画 1123–1124）。 | `psa-21` |
| high | 伊达航 ↔ 娜塔莉·来间<br>`p_wataru_date` ↔ `p_natalie_kuruma` | romantic | 恋人（伊达殉职后她轻生） | ep683 / ch808<br>*wiki 正文写明的揭晓篇* | [Wataru Date](https://www.detectiveconanworld.com/wiki/Wataru_Date?oldid=407683) 407683 | wiki：「拼命的爱之广播」篇（Manga 804–808，动画 681–683），取该篇最后一话/集。 | `psa-22` |
| high | 伊达航 ↔ 高木涉<br>`p_wataru_date` ↔ `p_takagi` | master_apprentice | 带教前辈与后辈（"渉兄弟"） | ep681 / ch804<br>*两人中较晚的首次登场（wiki infobox）* | [Wataru Date](https://www.detectiveconanworld.com/wiki/Wataru_Date?oldid=407683) 407683 | 伊达首次登场的同一案件即交代他是高木的前辈。 | `psa-23` |
| high | 松田阵平 ↔ 佐藤美和子<br>`p_jinpei_matsuda` ↔ `p_sato` | romantic | 互有好感（松田殉职前留言） | ep304 / ch373<br>*wiki 正文写明的揭晓篇* | [Miwako Sato](https://www.detectiveconanworld.com/wiki/Miwako_Sato?oldid=413975) 413975 | wiki：连续爆炸犯篇松田在摩天轮爆炸前给佐藤发短信。 | `psa-24` |
| high | 松田阵平 ↔ 萩原千速<br>`p_jinpei_matsuda` ↔ `p_chihaya_hagiwara` | romantic | 松田的初恋（单恋） | ep1116 / ch1085<br>*wiki 正文写明的揭晓篇* | [Chihaya Hagiwara](https://www.detectiveconanworld.com/wiki/Chihaya_Hagiwara?oldid=414975) 414975 | wiki：File 1085 提到松田喜欢千速（相亲派对杀人事件 1085–1087 / 1115–1116）。 | `psa-25` |
| high | 萩原研二 ↔ 萩原千速<br>`p_kenji_hagiwara` ↔ `p_chihaya_hagiwara` | family | 姐弟（千速是姐姐） | ep1098 / ch1073<br>*wiki 正文写明的揭晓篇* | [Chihaya Hagiwara](https://www.detectiveconanworld.com/wiki/Chihaya_Hagiwara?oldid=414975) 414975 | 千速正篇首次登场 File 1073 / 动画 1098（wiki 另列 1038 为动画原创的童年形象，不采用）。 | `psa-26` |
| high | 宫野厚司 ↔ 世良玛丽<br>`p_atsushi_miyano` ↔ `p_mary_sera` | family | 姻亲（厚司是玛丽的妹夫） | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Atsushi Miyano](https://www.detectiveconanworld.com/wiki/Atsushi_Miyano?oldid=407691) 407691 | 由玛丽与艾莲娜是姐妹推出（File 1049），wiki relatives 列 sister-in-law。 | `akai-31` |
| high | 赤井务武 ↔ 宫野艾莲娜<br>`p_tsutomu_akai` ↔ `p_elena_miyano` | family | 姻亲（务武是艾莲娜的姐夫） | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | 同上。 | `akai-32` |
| high | 宫野厚司 ↔ 赤井秀一<br>`p_atsushi_miyano` ↔ `p_akai_fbi` | family | 姨父与外甥 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Atsushi Miyano](https://www.detectiveconanworld.com/wiki/Atsushi_Miyano?oldid=407691) 407691 | 同上。 | `akai-33` |
| high | 宫野厚司 ↔ 世良真纯<br>`p_atsushi_miyano` ↔ `p_masumi_sera` | family | 姨父与外甥女 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Atsushi Miyano](https://www.detectiveconanworld.com/wiki/Atsushi_Miyano?oldid=407691) 407691 | 同上。 | `akai-34` |
| high | 宫野厚司 ↔ 羽田秀吉<br>`p_atsushi_miyano` ↔ `p_shukichi_haneda` | family | 姨父与外甥 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Atsushi Miyano](https://www.detectiveconanworld.com/wiki/Atsushi_Miyano?oldid=407691) 407691 | 同上。 | `akai-35` |
| high | 世良真纯 ↔ 江户川柯南<br>`p_masumi_sera` ↔ `p_conan` | friendship | 认定柯南就是新一，暗中留意他 | ep646 / ch768<br>*两人中较晚的首次登场（wiki infobox）* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 |  | `akai-36` |
| high | 羽田秀吉 ↔ 江户川柯南<br>`p_shukichi_haneda` ↔ `p_conan` | friendship | 初次见面就信任柯南的推理 | ep731 / ch847<br>*两人中较晚的首次登场（wiki infobox）* | [Shukichi Haneda](https://www.detectiveconanworld.com/wiki/Shukichi_Haneda?oldid=411977) 411977 |  | `akai-37` |

## 新增关系 · 降谷零（9）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 波本 ↔ 世良真纯<br>`p_furuya_bourbon` ↔ `p_masumi_sera` | friendship | 四年前在车站见过她，后来重逢 | ep837 / ch938<br>*wiki 正文写明的揭晓篇* | [Rei Furuya](https://www.detectiveconanworld.com/wiki/Rei_Furuya?oldid=416084) 416084 | wiki：「不和的少女乐队」篇世良回忆四年前的车站；两人关系谈不上友情，类型较勉强。 | `rei-09` |
| **medium** | 降谷零 ↔ 风见裕也<br>`p_furuya_psb` ↔ `p_yuya_kazami` | superior_subordinate | 公安上司与直属部下 | ch998<br>*两人中较晚的首次登场（wiki infobox）* | [Yuya Kazami](https://www.detectiveconanworld.com/wiki/Yuya_Kazami?oldid=412557) 412557 | 风见首次登场是剧场版第20部，正篇 File 998；动画首次登场 wiki 只写剧场版，揭晓点只给漫画话数，动画模式按映射换算。 | `rei-03` |
| **medium** | 安室透 ↔ 江户川柯南<br>`p_furuya_amuro` ↔ `p_conan` | friendship | 亦敌亦友，互相试探又互相保护 | ep667 / ch793<br>*两人中较晚的首次登场（wiki infobox）* | [Rei Furuya](https://www.detectiveconanworld.com/wiki/Rei_Furuya?oldid=416084) 416084 | wiki 描述关系逐渐变化，没有单一揭晓点；取安室首次登场。 | `rei-07` |
| high | 安室透 ↔ 宫野艾莲娜<br>`p_furuya_amuro` ↔ `p_elena_miyano` | friendship | 童年时常替他包扎伤口的"艾莲娜老师" | ep704 / ch824<br>*wiki 正文写明的揭晓篇* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | wiki Elena Miyano：神秘列车篇（Manga 821/823–824，动画 702/704）安室的回忆里艾莲娜叫他"零君"；取 824/704。 | `rei-01` |
| high | 降谷零 ↔ 宫野明美<br>`p_furuya_psb` ↔ `p_akemi` | friendship | 儿时相识（明美带他去母亲的诊所） | ep953 / ch1011<br>*wiki 正文写明的揭晓篇* | [Akemi Miyano](https://www.detectiveconanworld.com/wiki/Akemi_Miyano?oldid=407671) 407671 | wiki：黑兔俱乐部篇（Manga 1011，动画 953「未解决的鸡尾酒」）回忆。 | `rei-02` |
| high | 黑田兵卫 ↔ 降谷零<br>`p_hyoue_kuroda` ↔ `p_furuya_psb` | superior_subordinate | 公安上司（叫他"波本"） | ep974 / ch1017<br>*wiki 正文写明的揭晓篇* | [Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 | wiki：女警连续杀人事件结尾（Manga 1014–1017，动画 972–974）黑田与安室通电话。剧场版第22部更早，但按正篇计。 | `rei-04` |
| high | 安室透 ↔ 榎本梓<br>`p_furuya_amuro` ↔ `p_azusa_enomoto` | colleague | 波洛咖啡店同事 | ep667 / ch793<br>*两人中较晚的首次登场（wiki infobox）* | [Azusa Enomoto](https://www.detectiveconanworld.com/wiki/Azusa_Enomoto?oldid=415142) 415142 |  | `rei-05` |
| high | 波本 ↔ 贝尔摩德<br>`p_furuya_bourbon` ↔ `p_vermouth` | colleague | 情报搭档（贝尔摩德替他做赤井面具） | ep704 / ch824<br>*wiki 正文写明的揭晓篇* | [Vermouth](https://www.detectiveconanworld.com/wiki/Vermouth?oldid=413125) 413125 | 神秘列车篇两人合作追捕雪莉；与 p_furuya_bourbon 身份揭晓同篇。 | `rei-06` |
| high | 波本 ↔ 乌丸莲耶<br>`p_furuya_bourbon` ↔ `p_renya_karasuma` | superior_subordinate | 受 BOSS 之命搜寻雪莉 | ep942 / ch1008<br>*wiki 正文写明的揭晓篇* | [Renya Karasuma](https://www.detectiveconanworld.com/wiki/Renya_Karasuma?oldid=412826) 412826 | BOSS 身份揭晓点同已有 p_renya_karasuma（File 1008 / 动画 942）。 | `rei-08` |

## 新增关系 · 工藤家与黑羽家（36）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 黑羽盗一 ↔ 工藤优作<br>`p_toichi_kuroba` ↔ `p_yusaku_kudo` | family | 双胞胎兄弟（盗一是哥哥） | ep1120 / ch1126<br>*wiki 正文写明的揭晓篇* | [Toichi Kuroba](https://www.detectiveconanworld.com/wiki/Toichi_Kuroba?oldid=402378) 402378 | 来源是剧场版第27部，不是正篇。wiki Toichi Kuroba：「It is later revealed in movie 27 that Toichi and Yusaku are indeed twin brothers」。**来自剧场版第27部（2024-04-12 上映），不是正篇**；revealedAt 取上映后正篇的第一话/集：File 1126（2024-06-12）、Episode 1120（2024-04-13）。注意：wiki 引用的 2019 年长崎采访（Q39）挂在盗一"仍然活着"那一条上，不是双胞胎这条。 | `kudo-04` |
| **medium** | 工藤新一 ↔ 黑羽快斗<br>`p_shinichi` ↔ `p_kaito_kuroba` | family | 堂兄弟 | ep1120 / ch1126<br>*wiki 正文写明的揭晓篇* | [Shinichi Kudo](https://www.detectiveconanworld.com/wiki/Shinichi_Kudo?oldid=411085) 411085 | 由 kudo-04 推出，wiki 两人页面 relatives 均列 cousin；来源与揭晓点同 kudo-04（剧场版第27部，不是正篇）。 | `kudo-05` |
| **medium** | 黑羽盗一 ↔ 黑羽快斗<br>`p_toichi_kuroba` ↔ `p_kaito_kuroba` | family | 父子 | ep473 / ch573<br>*wiki 正文写明的揭晓篇* | [Toichi Kuroba](https://www.detectiveconanworld.com/wiki/Toichi_Kuroba?oldid=402378) 402378 | 正篇里盗一的身份在「新一的童年冒险」篇交代（动画472–473有盗一与幼年快斗的回忆）；父子关系出自《魔术快斗》，正篇没有更早的明确揭晓点。 | `kudo-08` |
| **medium** | 怪盗基德（初代） ↔ 怪盗基德<br>`p_toichi_kid` ↔ `p_kaitou_kid` | master_apprentice | 父亲与继承者（初代与第二代基德） | ep473 / ch573<br>*wiki 正文写明的揭晓篇* | [Kaitou Kid](https://www.detectiveconanworld.com/wiki/Kaitou_Kid?oldid=416129) 416129 | wiki Kaitou Kid：盗一是 original Kaitou Kid，快斗是第二代。正篇里"基德有前后两代"的揭晓点取 kudo-06 同篇。 | `kudo-09` |
| **medium** | 黑羽盗一 ↔ 黑羽千影<br>`p_toichi_kuroba` ↔ `p_chikage_kuroba` | family | 夫妻 | ep627<br>*两人中较晚的首次登场（wiki infobox）* | [Toichi Kuroba](https://www.detectiveconanworld.com/wiki/Toichi_Kuroba?oldid=402378) 402378 | 千影只在动画 Episode 627 出场（《魔术快斗》角色），正篇漫画没有出场，章节模式按映射换算。 | `kudo-10` |
| **medium** | 黑羽千影 ↔ 黑羽快斗<br>`p_chikage_kuroba` ↔ `p_kaito_kuroba` | family | 母子 | ep627<br>*两人中较晚的首次登场（wiki infobox）* | [Chikage Kuroba](https://www.detectiveconanworld.com/wiki/Chikage_Kuroba?oldid=402027) 402027 | 同上。 | `kudo-11` |
| **medium** | 中森银三 ↔ 黑羽快斗<br>`p_ginzo_nakamori` ↔ `p_kaito_kuroba` | friendship | 看着长大的邻家孩子 | ep76 / ch159<br>*两人中较晚的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 | 该关系主要出自《魔术快斗》；取两人在正篇的较晚首次登场。 | `kudo-17` |
| **medium** | 小泉红子 ↔ 怪盗基德<br>`p_akako_koizumi` ↔ `p_kaitou_kid` | romantic | 想让基德拜倒的魔女（一厢情愿） | —<br>*不设（默认显示）* | [Akako Koizumi](https://www.detectiveconanworld.com/wiki/Akako_Koizumi?oldid=408798) 408798 | wiki Akako Koizumi：状态写着"Non-existing (Detective Conan)"，只在《魔术快斗》出场 → entity 标 canon: magic_kaito，默认显示，不设 revealedAt（验收意见）。连到基德身份而不是快斗本人：快斗本人身份在 File 159 前隐藏，而红子的执念本来就源于基德（wiki：stems from Kaitou Kid）。 | `kudo-21` |
| **medium** | 小泉红子 ↔ 中森青子<br>`p_akako_koizumi` ↔ `p_aoko_nakamori` | rivalry | 情敌 | —<br>*不设（默认显示）* | [Akako Koizumi](https://www.detectiveconanworld.com/wiki/Akako_Koizumi?oldid=408798) 408798 | canon: magic_kaito，不设 revealedAt（验收意见）。 | `kudo-22` |
| **medium** | 白马探 ↔ 中森青子<br>`p_saguru_hakuba` ↔ `p_aoko_nakamori` | friendship | 同班同学（曾以她为赌注与快斗打赌） | ep219 / ch299<br>*两人中较晚的首次登场（wiki infobox）* | [Saguru Hakuba](https://www.detectiveconanworld.com/wiki/Saguru_Hakuba?oldid=407660) 407660 | 主要出自《魔术快斗》。 | `kudo-23` |
| **medium** | 白马探 ↔ 中森银三<br>`p_saguru_hakuba` ↔ `p_ginzo_nakamori` | colleague | 互不服气的搜查搭档 | ep219 / ch299<br>*两人中较晚的首次登场（wiki infobox）* | [Saguru Hakuba](https://www.detectiveconanworld.com/wiki/Saguru_Hakuba?oldid=407660) 407660 | 主要出自《魔术快斗》。 | `kudo-24` |
| **medium** | 白马 ↔ 白马探<br>`p_superintendent_general_hakuba` ↔ `p_saguru_hakuba` | family | 父子（警视总监与儿子） | ep219 / ch299<br>*只有一方在正篇有首次登场记录，取该方的首次登场（wiki infobox）* | [Saguru Hakuba](https://www.detectiveconanworld.com/wiki/Saguru_Hakuba?oldid=407660) 407660 | 白马总监只在《魔术快斗》有首次登场记录，取白马探在正篇的首次登场。 | `kudo-25` |
| **medium** | 中森银三 ↔ 中森碧子<br>`p_ginzo_nakamori` ↔ `p_midoriko_nakamori` | family | 夫妻 | ep76 / ch156<br>*只有一方在正篇有首次登场记录，取该方的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 | 碧子是《魔术快斗》角色，正篇无出场记录，取中森在正篇的首次登场。 | `kudo-26` |
| **medium** | 中森碧子 ↔ 中森青子<br>`p_midoriko_nakamori` ↔ `p_aoko_nakamori` | family | 母女 | ep76 / ch159<br>*只有一方在正篇有首次登场记录，取该方的首次登场（wiki infobox）* | [Aoko Nakamori](https://www.detectiveconanworld.com/wiki/Aoko_Nakamori?oldid=408800) 408800 | 同上。 | `kudo-27` |
| high | 工藤优作 ↔ 工藤有希子<br>`p_yusaku_kudo` ↔ `p_yukiko_kudo` | family | 夫妻 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yusaku Kudo](https://www.detectiveconanworld.com/wiki/Yusaku_Kudo?oldid=411125) 411125 |  | `kudo-01` |
| high | 工藤优作 ↔ 工藤新一<br>`p_yusaku_kudo` ↔ `p_shinichi` | family | 父子 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yusaku Kudo](https://www.detectiveconanworld.com/wiki/Yusaku_Kudo?oldid=411125) 411125 |  | `kudo-02` |
| high | 工藤有希子 ↔ 工藤新一<br>`p_yukiko_kudo` ↔ `p_shinichi` | family | 母子 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yukiko Kudo](https://www.detectiveconanworld.com/wiki/Yukiko_Kudo?oldid=407606) 407606 |  | `kudo-03` |
| high | 工藤优作 ↔ 怪盗基德（初代）<br>`p_yusaku_kudo` ↔ `p_toichi_kid` | rivalry | 亦敌亦友，"怪盗基德"之名由优作所起 | ep473 / ch573<br>*wiki 正文写明的揭晓篇* | [Yusaku Kudo](https://www.detectiveconanworld.com/wiki/Yusaku_Kudo?oldid=411125) 411125 | wiki：「新一的童年冒险」篇（Manga 570–573，动画 472–473）柯南解开初代基德（黑羽盗一）留给父亲的暗号。 | `kudo-06` |
| high | 工藤新一 ↔ 怪盗基德（初代）<br>`p_shinichi` ↔ `p_toichi_kid` | friendship | 儿时被他邀去寻宝（自称"弟弟"） | ep473 / ch573<br>*wiki 正文写明的揭晓篇* | [Toichi Kuroba](https://www.detectiveconanworld.com/wiki/Toichi_Kuroba?oldid=402378) 402378 | 同上。 | `kudo-07` |
| high | 黑羽盗一 ↔ 寺井黄之助<br>`p_toichi_kuroba` ↔ `p_konosuke_jii` | friendship | 忠实的助手兼老友 | ep219 / ch573<br>*两人中较晚的首次登场（wiki infobox）* | [Toichi Kuroba](https://www.detectiveconanworld.com/wiki/Toichi_Kuroba?oldid=402378) 402378 |  | `kudo-12` |
| high | 寺井黄之助 ↔ 怪盗基德<br>`p_konosuke_jii` ↔ `p_kaitou_kid` | colleague | 基德的幕后助手 | ep219 / ch456<br>*两人中较晚的首次登场（wiki infobox）* | [Kaitou Kid](https://www.detectiveconanworld.com/wiki/Kaitou_Kid?oldid=416129) 416129 |  | `kudo-13` |
| high | 黑羽快斗 ↔ 中森青子<br>`p_kaito_kuroba` ↔ `p_aoko_nakamori` | romantic | 青梅竹马 | ep76 / ch159<br>*两人中较晚的首次登场（wiki infobox）* | [Kaito Kuroba](https://www.detectiveconanworld.com/wiki/Kaito_Kuroba?oldid=415748) 415748 |  | `kudo-14` |
| high | 中森银三 ↔ 中森青子<br>`p_ginzo_nakamori` ↔ `p_aoko_nakamori` | family | 父女 | ep76 / ch159<br>*两人中较晚的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 |  | `kudo-15` |
| high | 中森银三 ↔ 怪盗基德<br>`p_ginzo_nakamori` ↔ `p_kaitou_kid` | rivalry | 专门追捕基德的警部 | ep76 / ch159<br>*两人中较晚的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 |  | `kudo-16` |
| high | 怪盗基德 ↔ 江户川柯南<br>`p_kaitou_kid` ↔ `p_conan` | rivalry | 宿敌（侦探与怪盗） | ep76 / ch159<br>*两人中较晚的首次登场（wiki infobox）* | [Kaito Kuroba](https://www.detectiveconanworld.com/wiki/Kaito_Kuroba?oldid=415748) 415748 |  | `kudo-18` |
| high | 铃木次郎吉 ↔ 怪盗基德<br>`p_jirokichi_suzuki` ↔ `p_kaitou_kid` | rivalry | 一心要抓住基德的财阀顾问 | ep356 / ch453<br>*两人中较晚的首次登场（wiki infobox）* | [Jirokichi Suzuki](https://www.detectiveconanworld.com/wiki/Jirokichi_Suzuki?oldid=410505) 410505 |  | `kudo-19` |
| high | 白马探 ↔ 黑羽快斗<br>`p_saguru_hakuba` ↔ `p_kaito_kuroba` | rivalry | 怀疑他就是基德的同班侦探 | ep219 / ch299<br>*两人中较晚的首次登场（wiki infobox）* | [Saguru Hakuba](https://www.detectiveconanworld.com/wiki/Saguru_Hakuba?oldid=407660) 407660 |  | `kudo-20` |
| high | 中森银三 ↔ 茶木神太郎<br>`p_ginzo_nakamori` ↔ `p_shintaro_chaki` | superior_subordinate | 上司与部下 | ep76 / ch156<br>*两人中较晚的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 |  | `kudo-28` |
| high | 工藤优作 ↔ 阿笠博士<br>`p_yusaku_kudo` ↔ `p_hiroshi_agasa` | friendship | 老友兼邻居 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 |  | `kudo-29` |
| high | 工藤有希子 ↔ 阿笠博士<br>`p_yukiko_kudo` ↔ `p_hiroshi_agasa` | friendship | 邻居，托他照看柯南 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yukiko Kudo](https://www.detectiveconanworld.com/wiki/Yukiko_Kudo?oldid=407606) 407606 |  | `kudo-30` |
| high | 工藤新一 ↔ 阿笠博士<br>`p_shinichi` ↔ `p_hiroshi_agasa` | friendship | 情同叔侄，最早知道他变小的人 | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 |  | `kudo-31` |
| high | 工藤有希子 ↔ 妃英理<br>`p_yukiko_kudo` ↔ `p_eri_kisaki` | friendship | 多年好友兼"帝丹小姐"选美对手 | ep43 / ch105<br>*两人中较晚的首次登场（wiki infobox）* | [Eri Kisaki](https://www.detectiveconanworld.com/wiki/Eri_Kisaki?oldid=413163) 413163 |  | `kudo-32` |
| high | 工藤有希子 ↔ 毛利兰<br>`p_yukiko_kudo` ↔ `p_ran` | friendship | 把兰当成未来儿媳 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yukiko Kudo](https://www.detectiveconanworld.com/wiki/Yukiko_Kudo?oldid=407606) 407606 |  | `kudo-33` |
| high | 目暮十三 ↔ 工藤优作<br>`p_juzo_megure` ↔ `p_yusaku_kudo` | friendship | 遇到难案会请教他的老朋友 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Juzo Megure](https://www.detectiveconanworld.com/wiki/Juzo_Megure?oldid=409034) 409034 |  | `kudo-34` |
| high | 目暮十三 ↔ 工藤新一<br>`p_juzo_megure` ↔ `p_shinichi` | friendship | 信赖的高中生侦探 | ep1 / ch1<br>*两人中较晚的首次登场（wiki infobox）* | [Juzo Megure](https://www.detectiveconanworld.com/wiki/Juzo_Megure?oldid=409034) 409034 |  | `kudo-35` |
| high | 贝尔摩德 ↔ 工藤优作<br>`p_vermouth` ↔ `p_yusaku_kudo` | rivalry | 受朗姆之命调查优作 | ep1072 / ch1060<br>*wiki 正文写明的揭晓篇* | [Vermouth](https://www.detectiveconanworld.com/wiki/Vermouth?oldid=413125) 413125 | wiki：「工藤优作的电视节目」篇（Manga 1058–1060，动画 1071–1072）结尾柯南发现假优作是贝尔摩德。"朗姆下令"的出处是 Vermouth 页面（revid 413125）Relationships › Yusaku Kudo：「Vermouth once investigated him after being tasked by Rum to monitor the individual, considering him a threat to the Black Organization.」Yusaku Kudo 页面本身没有写朗姆。 | `kudo-36` |

## 新增关系 · 毛利家（20）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 毛利兰 ↔ 大冈红叶<br>`p_ran` ↔ `p_momiji_ooka` | friendship | 互留联系方式、客客气气的熟人 | ch962<br>*两人中较晚的首次登场（wiki infobox）* | [Momiji Ooka](https://www.detectiveconanworld.com/wiki/Momiji_Ooka?oldid=414457) 414457 | wiki："acquainted but not close"，类型用 friendship 偏强。 | `mouri-19` |
| high | 妃英理 ↔ 江户川柯南<br>`p_eri_kisaki` ↔ `p_conan` | friendship | 觉得柯南在案件里帮了大忙 | ep32 / ch105<br>*两人中较晚的首次登场（wiki infobox）* | [Eri Kisaki](https://www.detectiveconanworld.com/wiki/Eri_Kisaki?oldid=413163) 413163 |  | `mouri-17` |
| high | 工藤有希子 ↔ 毛利小五郎<br>`p_yukiko_kudo` ↔ `p_kogoro` | friendship | 帝丹高中的老同学 | ep43 / ch51<br>*两人中较晚的首次登场（wiki infobox）* | [Yukiko Kudo](https://www.detectiveconanworld.com/wiki/Yukiko_Kudo?oldid=407606) 407606 |  | `mouri-18` |
| high | 目暮十三 ↔ 铃木园子<br>`p_juzo_megure` ↔ `p_sonoko_suzuki` | friendship | 曾以身挡下凶手救了园子 | ep6 / ch40<br>*两人中较晚的首次登场（wiki infobox）* | [Juzo Megure](https://www.detectiveconanworld.com/wiki/Juzo_Megure?oldid=409034) 409034 |  | `mouri-20` |
| high | 毛利小五郎 ↔ 妃英理<br>`p_kogoro` ↔ `p_eri_kisaki` | family | 夫妻（分居十年） | ep32 / ch105<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-01` |
| high | 毛利小五郎 ↔ 毛利兰<br>`p_kogoro` ↔ `p_ran` | family | 父女 | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-02` |
| high | 妃英理 ↔ 毛利兰<br>`p_eri_kisaki` ↔ `p_ran` | family | 母女 | ep32 / ch105<br>*两人中较晚的首次登场（wiki infobox）* | [Eri Kisaki](https://www.detectiveconanworld.com/wiki/Eri_Kisaki?oldid=413163) 413163 |  | `mouri-03` |
| high | 毛利小五郎 ↔ 江户川柯南<br>`p_kogoro` ↔ `p_conan` | friendship | 收留柯南的"监护人" | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-04` |
| high | 毛利小五郎 ↔ 目暮十三<br>`p_kogoro` ↔ `p_juzo_megure` | colleague | 当年在搜查一课的前辈与部下 | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-05` |
| high | 毛利小五郎 ↔ 弓长<br>`p_kogoro` ↔ `p_inspector_yuminaga` | superior_subordinate | 曾在火灾调查科当他的部下 | ep325 / ch394<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-06` |
| high | 毛利小五郎 ↔ 冲野洋子<br>`p_kogoro` ↔ `p_yoko_okino` | friendship | 小五郎追捧的偶像 | ep3 / ch6<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-07` |
| high | 毛利小五郎 ↔ 工藤新一<br>`p_kogoro` ↔ `p_shinichi` | rivalry | 看不惯的"侦探小子" | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Kogoro Mouri](https://www.detectiveconanworld.com/wiki/Kogoro_Mouri?oldid=411206) 411206 |  | `mouri-08` |
| high | 毛利兰 ↔ 铃木园子<br>`p_ran` ↔ `p_sonoko_suzuki` | friendship | 从小一起长大的挚友 | ep6 / ch40<br>*两人中较晚的首次登场（wiki infobox）* | [Ran Mouri](https://www.detectiveconanworld.com/wiki/Ran_Mouri?oldid=414062) 414062 |  | `mouri-09` |
| high | 毛利兰 ↔ 远山和叶<br>`p_ran` ↔ `p_kazuha_toyama` | friendship | 好友（起初误会她喜欢平次） | ep118 / ch185<br>*两人中较晚的首次登场（wiki infobox）* | [Ran Mouri](https://www.detectiveconanworld.com/wiki/Ran_Mouri?oldid=414062) 414062 |  | `mouri-10` |
| high | 毛利兰 ↔ 服部平次<br>`p_ran` ↔ `p_heiji` | friendship | 好朋友 | ep48 / ch92<br>*两人中较晚的首次登场（wiki infobox）* | [Ran Mouri](https://www.detectiveconanworld.com/wiki/Ran_Mouri?oldid=414062) 414062 |  | `mouri-11` |
| high | 毛利兰 ↔ 世良真纯<br>`p_ran` ↔ `p_masumi_sera` | friendship | 同班好友（似乎小时候见过） | ep646 / ch768<br>*两人中较晚的首次登场（wiki infobox）* | [Masumi Sera](https://www.detectiveconanworld.com/wiki/Masumi_Sera?oldid=414580) 414580 |  | `mouri-12` |
| high | 毛利兰 ↔ 朱蒂·斯泰琳<br>`p_ran` ↔ `p_jodie` | friendship | 英语老师（后来很喜欢她） | ep226 / ch270<br>*两人中较晚的首次登场（wiki infobox）* | [Jodie Starling](https://www.detectiveconanworld.com/wiki/Jodie_Starling?oldid=410696) 410696 |  | `mouri-13` |
| high | 本堂瑛祐 ↔ 毛利兰<br>`p_eisuke_hondou` ↔ `p_ran` | romantic | 单恋兰 | ep429 / ch508<br>*两人中较晚的首次登场（wiki infobox）* | [Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 |  | `mouri-14` |
| high | 毛利兰 ↔ 新出智明<br>`p_ran` ↔ `p_tomoaki_araide` | friendship | 篮球部临时教练，关系友好 | ep170 / ch234<br>*两人中较晚的首次登场（wiki infobox）* | [Tomoaki Araide](https://www.detectiveconanworld.com/wiki/Tomoaki_Araide?oldid=407666) 407666 |  | `mouri-15` |
| high | 毛利兰 ↔ 阿笠博士<br>`p_ran` ↔ `p_hiroshi_agasa` | friendship | 从小常去玩的博士家 | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 |  | `mouri-16` |

## 新增关系 · 服部家 / 远山家（14）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 服部平藏 ↔ 大泷悟郎<br>`p_heizo_hattori` ↔ `p_goro_otaki` | superior_subordinate | 大阪府警本部长与部下 | ep118 / ch187<br>*两人中较晚的首次登场（wiki infobox）* | [Goro Otaki](https://www.detectiveconanworld.com/wiki/Goro_Otaki?oldid=414230) 414230 | wiki 没有单独写这层上下级，按两人职务推出。 | `hat-09` |
| high | 目暮十三 ↔ 服部平次<br>`p_juzo_megure` ↔ `p_heiji` | friendship | 嫌他插手，又认可他的推理 | ep48 / ch92<br>*两人中较晚的首次登场（wiki infobox）* | [Juzo Megure](https://www.detectiveconanworld.com/wiki/Juzo_Megure?oldid=409034) 409034 |  | `hat-13` |
| high | 铃木园子 ↔ 远山和叶<br>`p_sonoko_suzuki` ↔ `p_kazuha_toyama` | friendship | 见面不多但很友好 | ep118 / ch185<br>*两人中较晚的首次登场（wiki infobox）* | [Sonoko Suzuki](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki?oldid=407617) 407617 |  | `hat-14` |
| high | 服部平藏 ↔ 服部平次<br>`p_heizo_hattori` ↔ `p_heiji` | family | 父子 | ep48 / ch93<br>*两人中较晚的首次登场（wiki infobox）* | [Heizo Hattori](https://www.detectiveconanworld.com/wiki/Heizo_Hattori?oldid=414232) 414232 |  | `hat-01` |
| high | 服部静华 ↔ 服部平次<br>`p_shizuka_hattori` ↔ `p_heiji` | family | 母子 | ep220 / ch276<br>*两人中较晚的首次登场（wiki infobox）* | [Shizuka Hattori](https://www.detectiveconanworld.com/wiki/Shizuka_Hattori?oldid=407651) 407651 |  | `hat-02` |
| high | 服部平藏 ↔ 服部静华<br>`p_heizo_hattori` ↔ `p_shizuka_hattori` | family | 夫妻 | ep220 / ch276<br>*两人中较晚的首次登场（wiki infobox）* | [Shizuka Hattori](https://www.detectiveconanworld.com/wiki/Shizuka_Hattori?oldid=407651) 407651 |  | `hat-03` |
| high | 服部平次 ↔ 远山和叶<br>`p_heiji` ↔ `p_kazuha_toyama` | romantic | 青梅竹马 | ep118 / ch185<br>*两人中较晚的首次登场（wiki infobox）* | [Heiji Hattori](https://www.detectiveconanworld.com/wiki/Heiji_Hattori?oldid=414231) 414231 |  | `hat-04` |
| high | 远山银司郎 ↔ 远山和叶<br>`p_ginshiro_toyama` ↔ `p_kazuha_toyama` | family | 父女 | ep118 / ch185<br>*两人中较晚的首次登场（wiki infobox）* | [Ginshiro Toyama](https://www.detectiveconanworld.com/wiki/Ginshiro_Toyama?oldid=415894) 415894 |  | `hat-05` |
| high | 远山银司郎 ↔ 服部平藏<br>`p_ginshiro_toyama` ↔ `p_heizo_hattori` | friendship | 多年挚友 | ep118 / ch185<br>*两人中较晚的首次登场（wiki infobox）* | [Ginshiro Toyama](https://www.detectiveconanworld.com/wiki/Ginshiro_Toyama?oldid=415894) 415894 |  | `hat-06` |
| high | 服部静华 ↔ 远山和叶<br>`p_shizuka_hattori` ↔ `p_kazuha_toyama` | friendship | 常通电话的准婆媳 | ep220 / ch276<br>*两人中较晚的首次登场（wiki infobox）* | [Shizuka Hattori](https://www.detectiveconanworld.com/wiki/Shizuka_Hattori?oldid=407651) 407651 |  | `hat-07` |
| high | 服部平次 ↔ 大泷悟郎<br>`p_heiji` ↔ `p_goro_otaki` | friendship | 很要好的大阪警官 | ep118 / ch187<br>*两人中较晚的首次登场（wiki infobox）* | [Heiji Hattori](https://www.detectiveconanworld.com/wiki/Heiji_Hattori?oldid=414231) 414231 |  | `hat-08` |
| high | 大冈红叶 ↔ 服部平次<br>`p_momiji_ooka` ↔ `p_heiji` | romantic | 自称他的"未婚妻"（一厢情愿） | ch962<br>*两人中较晚的首次登场（wiki infobox）* | [Momiji Ooka](https://www.detectiveconanworld.com/wiki/Momiji_Ooka?oldid=414457) 414457 | 红叶动画首次登场只有剧场版第21部，取漫画 File 962；动画模式按映射换算。 | `hat-10` |
| high | 大冈红叶 ↔ 远山和叶<br>`p_momiji_ooka` ↔ `p_kazuha_toyama` | rivalry | 情敌 | ch962<br>*两人中较晚的首次登场（wiki infobox）* | [Momiji Ooka](https://www.detectiveconanworld.com/wiki/Momiji_Ooka?oldid=414457) 414457 | 同上。 | `hat-11` |
| high | 伊织无我 ↔ 大冈红叶<br>`p_muga_iori` ↔ `p_momiji_ooka` | superior_subordinate | 大冈家管家，对红叶忠心耿耿 | ch983<br>*wiki 正文写明的揭晓篇* | [Momiji Ooka](https://www.detectiveconanworld.com/wiki/Momiji_Ooka?oldid=414457) 414457 | wiki：伊织在 File 981 化名出场，File 983 以本人身份出现；动画首次登场为剧场版第21部，动画模式按映射换算。 | `hat-12` |

## 新增关系 · 铃木家（13）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| high | 铃木史郎 ↔ 铃木朋子<br>`p_shiro_suzuki` ↔ `p_tomoko_suzuki` | family | 夫妻 | ep76 / ch157<br>*两人中较晚的首次登场（wiki infobox）* | [Shiro Suzuki](https://www.detectiveconanworld.com/wiki/Shiro_Suzuki?oldid=413169) 413169 |  | `suz-01` |
| high | 铃木史郎 ↔ 铃木园子<br>`p_shiro_suzuki` ↔ `p_sonoko_suzuki` | family | 父女 | ep76 / ch156<br>*两人中较晚的首次登场（wiki infobox）* | [Shiro Suzuki](https://www.detectiveconanworld.com/wiki/Shiro_Suzuki?oldid=413169) 413169 |  | `suz-02` |
| high | 铃木朋子 ↔ 铃木园子<br>`p_tomoko_suzuki` ↔ `p_sonoko_suzuki` | family | 母女 | ep76 / ch157<br>*两人中较晚的首次登场（wiki infobox）* | [Tomoko Suzuki](https://www.detectiveconanworld.com/wiki/Tomoko_Suzuki?oldid=407656) 407656 |  | `suz-03` |
| high | 铃木史郎 ↔ 铃木绫子<br>`p_shiro_suzuki` ↔ `p_ayako_suzuki` | family | 父女 | ep76 / ch156<br>*两人中较晚的首次登场（wiki infobox）* | [Ayako Suzuki](https://www.detectiveconanworld.com/wiki/Ayako_Suzuki?oldid=407681) 407681 |  | `suz-04` |
| high | 铃木朋子 ↔ 铃木绫子<br>`p_tomoko_suzuki` ↔ `p_ayako_suzuki` | family | 母女 | ep76 / ch157<br>*两人中较晚的首次登场（wiki infobox）* | [Ayako Suzuki](https://www.detectiveconanworld.com/wiki/Ayako_Suzuki?oldid=407681) 407681 |  | `suz-05` |
| high | 铃木绫子 ↔ 铃木园子<br>`p_ayako_suzuki` ↔ `p_sonoko_suzuki` | family | 姐妹（绫子是姐姐） | ep34 / ch40<br>*两人中较晚的首次登场（wiki infobox）* | [Ayako Suzuki](https://www.detectiveconanworld.com/wiki/Ayako_Suzuki?oldid=407681) 407681 |  | `suz-06` |
| high | 铃木次郎吉 ↔ 铃木园子<br>`p_jirokichi_suzuki` ↔ `p_sonoko_suzuki` | family | 亲戚（次郎吉是父亲的堂兄） | ep356 / ch453<br>*两人中较晚的首次登场（wiki infobox）* | [Jirokichi Suzuki](https://www.detectiveconanworld.com/wiki/Jirokichi_Suzuki?oldid=410505) 410505 |  | `suz-07` |
| high | 铃木次郎吉 ↔ 铃木史郎<br>`p_jirokichi_suzuki` ↔ `p_shiro_suzuki` | family | 堂兄弟 | ep356 / ch453<br>*两人中较晚的首次登场（wiki infobox）* | [Shiro Suzuki](https://www.detectiveconanworld.com/wiki/Shiro_Suzuki?oldid=413169) 413169 |  | `suz-08` |
| high | 铃木园子 ↔ 京极真<br>`p_sonoko_suzuki` ↔ `p_makoto_kyogoku` | romantic | 恋人（异地恋） | ep153 / ch219<br>*两人中较晚的首次登场（wiki infobox）* | [Sonoko Suzuki](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki?oldid=407617) 407617 |  | `suz-09` |
| high | 铃木朋子 ↔ 京极真<br>`p_tomoko_suzuki` ↔ `p_makoto_kyogoku` | friendship | 起初反对，后来认可这个"女婿" | ep153 / ch219<br>*两人中较晚的首次登场（wiki infobox）* | [Tomoko Suzuki](https://www.detectiveconanworld.com/wiki/Tomoko_Suzuki?oldid=407656) 407656 |  | `suz-10` |
| high | 铃木园子 ↔ 工藤新一<br>`p_sonoko_suzuki` ↔ `p_shinichi` | friendship | 儿时玩伴，爱拿他和兰开玩笑 | ep6 / ch40<br>*两人中较晚的首次登场（wiki infobox）* | [Sonoko Suzuki](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki?oldid=407617) 407617 |  | `suz-11` |
| high | 铃木园子 ↔ 世良真纯<br>`p_sonoko_suzuki` ↔ `p_masumi_sera` | friendship | 同班好友 | ep646 / ch768<br>*两人中较晚的首次登场（wiki infobox）* | [Sonoko Suzuki](https://www.detectiveconanworld.com/wiki/Sonoko_Suzuki?oldid=407617) 407617 |  | `suz-12` |
| high | 铃木次郎吉 ↔ 中森银三<br>`p_jirokichi_suzuki` ↔ `p_ginzo_nakamori` | colleague | 联手抓基德（彼此看不顺眼） | ep356 / ch453<br>*两人中较晚的首次登场（wiki infobox）* | [Jirokichi Suzuki](https://www.detectiveconanworld.com/wiki/Jirokichi_Suzuki?oldid=410505) 410505 |  | `suz-13` |

## 新增关系 · 宫野家（3）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 贝尔摩德 ↔ 宫野艾莲娜<br>`p_vermouth` ↔ `p_elena_miyano` | rivalry | 怨恨宫野夫妇的研究 | ep329 / ch398<br>*两人中较晚的首次登场（wiki infobox）* | [Elena Miyano](https://www.detectiveconanworld.com/wiki/Elena_Miyano?oldid=411943) 411943 | wiki 只说贝尔摩德把处境归咎于宫野夫妇，没有写揭晓话数；取较晚的首次登场。 | `miy-03` |
| high | 宫野厚司 ↔ 宫野明美<br>`p_atsushi_miyano` ↔ `p_akemi` | family | 父女 | ep340 / ch1011<br>*两人中较晚的首次登场（wiki infobox）* | [Atsushi Miyano](https://www.detectiveconanworld.com/wiki/Atsushi_Miyano?oldid=407691) 407691 |  | `miy-01` |
| high | 贝尔摩德 ↔ 世良玛丽<br>`p_vermouth` ↔ `p_mary_sera` | rivalry | 逼她服下 APTX4869 | ep1046 / ch1049<br>*wiki 正文写明的揭晓篇* | [Vermouth](https://www.detectiveconanworld.com/wiki/Vermouth?oldid=413125) 413125 | wiki：File 1049 回忆。 | `miy-02` |

## 新增关系 · FBI（8）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 朱蒂·斯泰琳 ↔ 灰原哀<br>`p_jodie` ↔ `p_haibara` | friendship | 想把她纳入证人保护 | ep226 / ch270<br>*两人中较晚的首次登场（wiki infobox）* | [Jodie Starling](https://www.detectiveconanworld.com/wiki/Jodie_Starling?oldid=410696) 410696 | 朱蒂与灰原的保护关系在与贝尔摩德对决后（Calvados 篇）交代，此处取较晚的首次登场，可能偏早。 | `fbi-05` |
| high | 朱蒂·斯泰琳 ↔ 服部平次<br>`p_jodie` ↔ `p_heiji` | friendship | "英语老师对西部侦探"后互相欣赏 | ep226 / ch270<br>*两人中较晚的首次登场（wiki infobox）* | [Jodie Starling](https://www.detectiveconanworld.com/wiki/Jodie_Starling?oldid=410696) 410696 |  | `fbi-08` |
| high | 詹姆斯·布莱克 ↔ 朱蒂·斯泰琳<br>`p_james_black` ↔ `p_jodie` | superior_subordinate | 在日 FBI 小组的上司与部下 | ep258 / ch325<br>*两人中较晚的首次登场（wiki infobox）* | [James Black](https://www.detectiveconanworld.com/wiki/James_Black?oldid=407632) 407632 |  | `fbi-01` |
| high | 詹姆斯·布莱克 ↔ 安德烈·卡迈尔<br>`p_james_black` ↔ `p_andre_camel` | superior_subordinate | 上司与部下 | ep497 / ch599<br>*两人中较晚的首次登场（wiki infobox）* | [Andre Camel](https://www.detectiveconanworld.com/wiki/Andre_Camel?oldid=407634) 407634 |  | `fbi-02` |
| high | 朱蒂·斯泰琳 ↔ 安德烈·卡迈尔<br>`p_jodie` ↔ `p_andre_camel` | colleague | FBI 同事（曾假扮情侣脱身） | ep497 / ch599<br>*两人中较晚的首次登场（wiki infobox）* | [Andre Camel](https://www.detectiveconanworld.com/wiki/Andre_Camel?oldid=407634) 407634 |  | `fbi-03` |
| high | 詹姆斯·布莱克 ↔ 江户川柯南<br>`p_james_black` ↔ `p_conan` | friendship | 视他为平等的伙伴，叫他"酷小子" | ep258 / ch325<br>*两人中较晚的首次登场（wiki infobox）* | [James Black](https://www.detectiveconanworld.com/wiki/James_Black?oldid=407632) 407632 |  | `fbi-04` |
| high | 朱蒂·斯泰琳 ↔ 新出智明<br>`p_jodie` ↔ `p_tomoaki_araide` | friendship | FBI 保护对象 | ep345 / ch434<br>*wiki 正文写明的揭晓篇* | [Jodie Starling](https://www.detectiveconanworld.com/wiki/Jodie_Starling?oldid=410696) 410696 | wiki：贝尔摩德冒充新出的真相在「贝尔摩德揭面」（Manga 429/434，动画 345）揭晓。 | `fbi-06` |
| high | 贝尔摩德 ↔ 新出智明<br>`p_vermouth` ↔ `p_tomoaki_araide` | rivalry | 冒充他的身份接近柯南和灰原 | ep345 / ch434<br>*wiki 正文写明的揭晓篇* | [Vermouth](https://www.detectiveconanworld.com/wiki/Vermouth?oldid=413125) 413125 | 同上。 | `fbi-07` |

## 新增关系 · CIA / 本堂家（4）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 本堂伊森 ↔ 本堂瑛祐<br>`p_ethan_hondou` ↔ `p_eisuke_hondou` | family | 父子 | ep500 / ch604<br>*wiki 正文写明的揭晓篇* | [Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 | 与 cia-02 同篇；wiki 未单独写出瑛祐与伊森父子关系的揭晓话数。 | `cia-03` |
| high | 本堂瑛海 ↔ 本堂瑛祐<br>`p_hondou` ↔ `p_eisuke_hondou` | family | 姐弟（瑛海是姐姐） | ep500 / ch604<br>*wiki 正文写明的揭晓篇* | [Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 | 瑛祐一直在找的姐姐就是水无怜奈；她的本名与 CIA 身份在 Kir 押送篇揭晓（同 p_hondou.revealedAt）。 | `cia-01` |
| high | 本堂伊森 ↔ 本堂瑛海<br>`p_ethan_hondou` ↔ `p_hondou` | family | 父女（同为 CIA 卧底，父亲为保护她而死） | ep500 / ch604<br>*wiki 正文写明的揭晓篇* | [Ethan Hondou](https://www.detectiveconanworld.com/wiki/Ethan_Hondou?oldid=407637) 407637 | 同上，伊森的回忆在同一篇。 | `cia-02` |
| high | 本堂瑛祐 ↔ 江户川柯南<br>`p_eisuke_hondou` ↔ `p_conan` | friendship | 看穿柯南身份后道别 | ep429 / ch508<br>*两人中较晚的首次登场（wiki infobox）* | [Eisuke Hondou](https://www.detectiveconanworld.com/wiki/Eisuke_Hondou?oldid=415141) 415141 |  | `cia-04` |

## 新增关系 · 警视厅（21）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 萩原千速 ↔ 横沟重悟<br>`p_chihaya_hagiwara` ↔ `p_jugo_yokomizo` | romantic | 互有好感 | ep1098 / ch1073<br>*两人中较晚的首次登场（wiki infobox）* | [Chihaya Hagiwara](https://www.detectiveconanworld.com/wiki/Chihaya_Hagiwara?oldid=414975) 414975 | wiki 写"Both seem to have romantic feelings"，属于暧昧阶段。 | `mpd-20` |
| high | 目暮十三 ↔ 高木涉<br>`p_juzo_megure` ↔ `p_takagi` | superior_subordinate | 上司与部下 | ep66 / ch171<br>*两人中较晚的首次登场（wiki infobox）* | [Wataru Takagi](https://www.detectiveconanworld.com/wiki/Wataru_Takagi?oldid=413812) 413812 |  | `mpd-01` |
| high | 目暮十三 ↔ 佐藤美和子<br>`p_juzo_megure` ↔ `p_sato` | superior_subordinate | 上司与部下（佐藤视他如父） | ep130 / ch190<br>*两人中较晚的首次登场（wiki infobox）* | [Miwako Sato](https://www.detectiveconanworld.com/wiki/Miwako_Sato?oldid=413975) 413975 |  | `mpd-02` |
| high | 目暮十三 ↔ 白鸟任三郎<br>`p_juzo_megure` ↔ `p_ninzaburo_shiratori` | superior_subordinate | 常一起办案的上司与部下 | ch209<br>*两人中较晚的首次登场（wiki infobox）* | [Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 |  | `mpd-03` |
| high | 目暮十三 ↔ 千叶和伸<br>`p_juzo_megure` ↔ `p_kazunobu_chiba` | superior_subordinate | 上司与部下 | ep138 / ch269<br>*两人中较晚的首次登场（wiki infobox）* | [Kazunobu Chiba](https://www.detectiveconanworld.com/wiki/Kazunobu_Chiba?oldid=412555) 412555 |  | `mpd-04` |
| high | 松本清长 ↔ 目暮十三<br>`p_kiyonaga_matsumoto` ↔ `p_juzo_megure` | superior_subordinate | 管理官与部下 | ep18 / ch78<br>*两人中较晚的首次登场（wiki infobox）* | [Juzo Megure](https://www.detectiveconanworld.com/wiki/Juzo_Megure?oldid=409034) 409034 |  | `mpd-05` |
| high | 高木涉 ↔ 千叶和伸<br>`p_takagi` ↔ `p_kazunobu_chiba` | friendship | 搭档兼好友 | ep138 / ch269<br>*两人中较晚的首次登场（wiki infobox）* | [Kazunobu Chiba](https://www.detectiveconanworld.com/wiki/Kazunobu_Chiba?oldid=412555) 412555 |  | `mpd-06` |
| high | 高木涉 ↔ 白鸟任三郎<br>`p_takagi` ↔ `p_ninzaburo_shiratori` | rivalry | 曾经的情敌，后来是同事 | ch209<br>*两人中较晚的首次登场（wiki infobox）* | [Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 |  | `mpd-07` |
| high | 佐藤美和子 ↔ 宫本由美<br>`p_sato` ↔ `p_yumi_miyamoto` | friendship | 十多年的闺蜜 | ep146 / ch208<br>*两人中较晚的首次登场（wiki infobox）* | [Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Yumi_Miyamoto?oldid=409036) 409036 |  | `mpd-08` |
| high | 高木涉 ↔ 宫本由美<br>`p_takagi` ↔ `p_yumi_miyamoto` | friendship | 朋友（常被她调侃） | ep146 / ch208<br>*两人中较晚的首次登场（wiki infobox）* | [Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Yumi_Miyamoto?oldid=409036) 409036 |  | `mpd-09` |
| high | 千叶和伸 ↔ 三池苗子<br>`p_kazunobu_chiba` ↔ `p_naeko_miike` | romantic | 儿时互相喜欢的同学 | ep624 / ch741<br>*两人中较晚的首次登场（wiki infobox）* | [Naeko Miike](https://www.detectiveconanworld.com/wiki/Naeko_Miike?oldid=407622) 407622 |  | `mpd-10` |
| high | 宫本由美 ↔ 三池苗子<br>`p_yumi_miyamoto` ↔ `p_naeko_miike` | superior_subordinate | 交通课的前辈与后辈 | ep624 / ch741<br>*两人中较晚的首次登场（wiki infobox）* | [Naeko Miike](https://www.detectiveconanworld.com/wiki/Naeko_Miike?oldid=407622) 407622 |  | `mpd-11` |
| high | 三池苗子 ↔ 米原樱子<br>`p_naeko_miike` ↔ `p_sakurako_yonehara` | friendship | 儿时的邻居和好友 | ep652 / ch781<br>*两人中较晚的首次登场（wiki infobox）* | [Naeko Miike](https://www.detectiveconanworld.com/wiki/Naeko_Miike?oldid=407622) 407622 |  | `mpd-12` |
| high | 白鸟任三郎 ↔ 小林澄子<br>`p_ninzaburo_shiratori` ↔ `p_sumiko_kobayashi` | romantic | 白鸟的初恋 | ep359 / ch406<br>*wiki 正文写明的揭晓篇* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 | wiki：「遗失的戒指」篇（Manga 406，动画 359）白鸟得知小林就是初恋。 | `mpd-13` |
| high | 白鸟任三郎 ↔ 佐藤美和子<br>`p_ninzaburo_shiratori` ↔ `p_sato` | romantic | 白鸟曾追求佐藤（佐藤只当他是朋友） | ch209<br>*两人中较晚的首次登场（wiki infobox）* | [Ninzaburo Shiratori](https://www.detectiveconanworld.com/wiki/Ninzaburo_Shiratori?oldid=412561) 412561 |  | `mpd-14` |
| high | 佐藤正义 ↔ 佐藤美和子<br>`p_masayoshi_sato` ↔ `p_sato` | family | 父女（父亲殉职） | ep205 / ch267<br>*两人中较晚的首次登场（wiki infobox）* | [Masayoshi Sato](https://www.detectiveconanworld.com/wiki/Masayoshi_Sato?oldid=381258) 381258 |  | `mpd-15` |
| high | 宫本由美 ↔ 羽田秀吉<br>`p_yumi_miyamoto` ↔ `p_shukichi_haneda` | romantic | 大学时代的男友（分手后复合） | ep731 / ch847<br>*两人中较晚的首次登场（wiki infobox）* | [Yumi Miyamoto](https://www.detectiveconanworld.com/wiki/Yumi_Miyamoto?oldid=409036) 409036 |  | `mpd-16` |
| high | 佐藤美和子 ↔ 江户川柯南<br>`p_sato` ↔ `p_conan` | friendship | 把他当平等的伙伴 | ep130 / ch190<br>*两人中较晚的首次登场（wiki infobox）* | [Miwako Sato](https://www.detectiveconanworld.com/wiki/Miwako_Sato?oldid=413975) 413975 |  | `mpd-17` |
| high | 高木涉 ↔ 江户川柯南<br>`p_takagi` ↔ `p_conan` | friendship | 最接近看穿柯南身份的警察 | ep66 / ch171<br>*两人中较晚的首次登场（wiki infobox）* | [Wataru Takagi](https://www.detectiveconanworld.com/wiki/Wataru_Takagi?oldid=413812) 413812 |  | `mpd-18` |
| high | 黑田兵卫 ↔ 江户川柯南<br>`p_hyoue_kuroda` ↔ `p_conan` | friendship | 看重"沉睡的小五郎"背后的大脑 | ep810 / ch913<br>*两人中较晚的首次登场（wiki infobox）* | [Hyoue Kuroda](https://www.detectiveconanworld.com/wiki/Hyoue_Kuroda?oldid=407625) 407625 |  | `mpd-19` |
| high | 萩原千速 ↔ 江户川柯南<br>`p_chihaya_hagiwara` ↔ `p_conan` | friendship | 把柯南看作和弟弟一样不服输的孩子 | ep1098 / ch1073<br>*两人中较晚的首次登场（wiki infobox）* | [Chihaya Hagiwara](https://www.detectiveconanworld.com/wiki/Chihaya_Hagiwara?oldid=414975) 414975 |  | `mpd-21` |

## 新增关系 · 少年侦探团（24）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 阿笠博士 ↔ 吉田步美<br>`p_hiroshi_agasa` ↔ `p_ayumi_yoshida` | friendship | 常带侦探团出游的博士 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 | wiki 只写阿笠常带侦探团出游，没有逐人描写。 | `db-10` |
| **medium** | 阿笠博士 ↔ 小岛元太<br>`p_hiroshi_agasa` ↔ `p_genta_kojima` | friendship | 常带侦探团出游的博士 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 | 同上。 | `db-11` |
| **medium** | 阿笠博士 ↔ 圆谷光彦<br>`p_hiroshi_agasa` ↔ `p_mitsuhiko_tsuburaya` | friendship | 常带侦探团出游的博士 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 | 同上。 | `db-12` |
| high | 阿笠博士 ↔ 高木涉<br>`p_hiroshi_agasa` ↔ `p_takagi` | friendship | 常在案发现场碰面，关系不错 | ep66 / ch171<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 |  | `db-22` |
| high | 阿笠博士 ↔ 目暮十三<br>`p_hiroshi_agasa` ↔ `p_juzo_megure` | friendship | 常在案发现场碰面，警部信任他的推理 | ep1 / ch2<br>*两人中较晚的首次登场（wiki infobox）* | [Hiroshi Agasa](https://www.detectiveconanworld.com/wiki/Hiroshi_Agasa?oldid=413998) 413998 |  | `db-23` |
| high | 中森银三 ↔ 江户川柯南<br>`p_ginzo_nakamori` ↔ `p_conan` | friendship | 欣赏这个总能坏基德好事的小孩 | ep76 / ch156<br>*两人中较晚的首次登场（wiki infobox）* | [Ginzo Nakamori](https://www.detectiveconanworld.com/wiki/Ginzo_Nakamori?oldid=407657) 407657 |  | `db-24` |
| high | 吉田步美 ↔ 江户川柯南<br>`p_ayumi_yoshida` ↔ `p_conan` | romantic | 喜欢柯南 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Ayumi Yoshida](https://www.detectiveconanworld.com/wiki/Ayumi_Yoshida?oldid=412503) 412503 |  | `db-01` |
| high | 圆谷光彦 ↔ 吉田步美<br>`p_mitsuhiko_tsuburaya` ↔ `p_ayumi_yoshida` | romantic | 暗恋步美 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Mitsuhiko Tsuburaya](https://www.detectiveconanworld.com/wiki/Mitsuhiko_Tsuburaya?oldid=407611) 407611 |  | `db-02` |
| high | 小岛元太 ↔ 吉田步美<br>`p_genta_kojima` ↔ `p_ayumi_yoshida` | romantic | 暗恋步美 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Genta Kojima](https://www.detectiveconanworld.com/wiki/Genta_Kojima?oldid=407612) 407612 |  | `db-03` |
| high | 圆谷光彦 ↔ 小岛元太<br>`p_mitsuhiko_tsuburaya` ↔ `p_genta_kojima` | friendship | 少年侦探团伙伴 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Genta Kojima](https://www.detectiveconanworld.com/wiki/Genta_Kojima?oldid=407612) 407612 |  | `db-04` |
| high | 小岛元太 ↔ 江户川柯南<br>`p_genta_kojima` ↔ `p_conan` | friendship | 少年侦探团伙伴（总想当团长） | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Genta Kojima](https://www.detectiveconanworld.com/wiki/Genta_Kojima?oldid=407612) 407612 |  | `db-05` |
| high | 圆谷光彦 ↔ 江户川柯南<br>`p_mitsuhiko_tsuburaya` ↔ `p_conan` | friendship | 少年侦探团伙伴 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Mitsuhiko Tsuburaya](https://www.detectiveconanworld.com/wiki/Mitsuhiko_Tsuburaya?oldid=407611) 407611 |  | `db-06` |
| high | 吉田步美 ↔ 江户川柯南<br>`p_ayumi_yoshida` ↔ `p_conan` | friendship | 少年侦探团伙伴 | ep1 / ch17<br>*两人中较晚的首次登场（wiki infobox）* | [Ayumi Yoshida](https://www.detectiveconanworld.com/wiki/Ayumi_Yoshida?oldid=412503) 412503 |  | `db-07` |
| high | 小岛元太 ↔ 灰原哀<br>`p_genta_kojima` ↔ `p_haibara` | friendship | 少年侦探团伙伴 | ep129 / ch178<br>*两人中较晚的首次登场（wiki infobox）* | [Genta Kojima](https://www.detectiveconanworld.com/wiki/Genta_Kojima?oldid=407612) 407612 |  | `db-08` |
| high | 圆谷光彦 ↔ 灰原哀<br>`p_mitsuhiko_tsuburaya` ↔ `p_haibara` | romantic | 暗恋灰原 | ep129 / ch178<br>*两人中较晚的首次登场（wiki infobox）* | [Mitsuhiko Tsuburaya](https://www.detectiveconanworld.com/wiki/Mitsuhiko_Tsuburaya?oldid=407611) 407611 |  | `db-09` |
| high | 小林澄子 ↔ 江户川柯南<br>`p_sumiko_kobayashi` ↔ `p_conan` | master_apprentice | 1年B班班主任与学生 | ep112 / ch154<br>*两人中较晚的首次登场（wiki infobox）* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 |  | `db-13` |
| high | 小林澄子 ↔ 灰原哀<br>`p_sumiko_kobayashi` ↔ `p_haibara` | master_apprentice | 1年B班班主任与学生 | ep129 / ch178<br>*两人中较晚的首次登场（wiki infobox）* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 |  | `db-14` |
| high | 小林澄子 ↔ 吉田步美<br>`p_sumiko_kobayashi` ↔ `p_ayumi_yoshida` | master_apprentice | 1年B班班主任与学生 | ep112 / ch154<br>*两人中较晚的首次登场（wiki infobox）* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 |  | `db-15` |
| high | 小林澄子 ↔ 圆谷光彦<br>`p_sumiko_kobayashi` ↔ `p_mitsuhiko_tsuburaya` | master_apprentice | 1年B班班主任与学生 | ep112 / ch154<br>*两人中较晚的首次登场（wiki infobox）* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 |  | `db-16` |
| high | 小林澄子 ↔ 小岛元太<br>`p_sumiko_kobayashi` ↔ `p_genta_kojima` | master_apprentice | 1年B班班主任与学生 | ep112 / ch154<br>*两人中较晚的首次登场（wiki infobox）* | [Sumiko Kobayashi](https://www.detectiveconanworld.com/wiki/Sumiko_Kobayashi?oldid=410502) 410502 |  | `db-17` |
| high | 若狭留美 ↔ 小林澄子<br>`p_rumi_wakasa` ↔ `p_sumiko_kobayashi` | colleague | 副班主任与班主任 | ep889 / ch966<br>*两人中较晚的首次登场（wiki infobox）* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 |  | `db-18` |
| high | 若狭留美 ↔ 江户川柯南<br>`p_rumi_wakasa` ↔ `p_conan` | master_apprentice | 副班主任，对柯南格外留意 | ep889 / ch966<br>*两人中较晚的首次登场（wiki infobox）* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 |  | `db-19` |
| high | 若狭留美 ↔ 灰原哀<br>`p_rumi_wakasa` ↔ `p_haibara` | friendship | 灰原起初警惕，后来喜欢她 | ep889 / ch966<br>*两人中较晚的首次登场（wiki infobox）* | [Shiho Miyano](https://www.detectiveconanworld.com/wiki/Shiho_Miyano?oldid=411482) 411482 |  | `db-20` |
| high | 吉田步美 ↔ 赤木英雄<br>`p_ayumi_yoshida` ↔ `p_hideo_akagi` | friendship | 步美是他的球迷 | ep10 / ch68<br>*两人中较晚的首次登场（wiki infobox）* | [Ayumi Yoshida](https://www.detectiveconanworld.com/wiki/Ayumi_Yoshida?oldid=412503) 412503 |  | `db-21` |

## 新增关系 · 黑衣组织（23）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 琴酒 ↔ 龙舌兰<br>`p_gin` ↔ `p_tequila` | superior_subordinate | 琴酒手下（不用敬称） | ep54 / ch114<br>*两人中较晚的首次登场（wiki infobox）* | [Tequila](https://www.detectiveconanworld.com/wiki/Tequila?oldid=410359) 410359 | wiki：龙舌兰是琴酒的部下，但不用敬称，"看起来像平级"。 | `bo-01` |
| **medium** | 朗姆 ↔ 琴酒<br>`p_rum` ↔ `p_gin` | superior_subordinate | 琴酒对朗姆的命令照办 | ep502 / ch607<br>*两人中较晚的首次登场（wiki infobox）* | [Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | wiki 没有写这层上下级在哪一话揭晓；朗姆的名字在胁田首次登场前已被提及，取较晚首次登场。 | `bo-17` |
| **medium** | 朗姆 ↔ 阿曼达·休斯<br>`p_rum` ↔ `p_amanda_hughes` | rivalry | 十七年前害死她 | ep864 / ch953<br>*wiki 正文写明的揭晓篇* | [Amanda Hughes](https://www.detectiveconanworld.com/wiki/Amanda_Hughes?oldid=407689) 407689 | 与 bo-18 同一案件，wiki 说两人同日遇害、证据指向朗姆；朗姆对阿曼达下手的细节在更晚的回忆里，取 bo-18 的揭晓点。 | `bo-19` |
| **medium** | 伏特加 ↔ 宫野志保<br>`p_vodka` ↔ `p_miyano_shiho` | colleague | 组织里相识 | ep129 / ch178<br>*两人中较晚的首次登场（wiki infobox）* | [Shiho Miyano](https://www.detectiveconanworld.com/wiki/Shiho_Miyano?oldid=411482) 411482 | wiki 只写"have met and are acquaintances"。 | `bo-21` |
| **medium** | 朗姆 ↔ 贝尔摩德<br>`p_rum` ↔ `p_vermouth` | colleague | 信任她的判断 | ep502 / ch607<br>*两人中较晚的首次登场（wiki infobox）* | [Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | wiki 只有一句"Rum suggested a level of trust in Vermouth's judgement"，未写话数。 | `bo-23` |
| high | 伏特加 ↔ 龙舌兰<br>`p_vodka` ↔ `p_tequila` | colleague | 同为琴酒手下 | ep54 / ch114<br>*两人中较晚的首次登场（wiki infobox）* | [Vodka](https://www.detectiveconanworld.com/wiki/Vodka?oldid=407668) 407668 |  | `bo-02` |
| high | 伏特加 ↔ 基安蒂<br>`p_vodka` ↔ `p_chianti` | colleague | 同为琴酒手下 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Vodka](https://www.detectiveconanworld.com/wiki/Vodka?oldid=407668) 407668 |  | `bo-03` |
| high | 伏特加 ↔ 科恩<br>`p_vodka` ↔ `p_korn` | colleague | 同为琴酒手下 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Vodka](https://www.detectiveconanworld.com/wiki/Vodka?oldid=407668) 407668 |  | `bo-04` |
| high | 伏特加 ↔ 贝尔摩德<br>`p_vodka` ↔ `p_vermouth` | colleague | 偶尔同行任务 | ep176 / ch239<br>*两人中较晚的首次登场（wiki infobox）* | [Vodka](https://www.detectiveconanworld.com/wiki/Vodka?oldid=407668) 407668 |  | `bo-05` |
| high | 基安蒂 ↔ 贝尔摩德<br>`p_chianti` ↔ `p_vermouth` | rivalry | 认定她害死卡尔瓦多斯，扬言要杀她 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Chianti](https://www.detectiveconanworld.com/wiki/Chianti?oldid=407672) 407672 |  | `bo-06` |
| high | 科恩 ↔ 贝尔摩德<br>`p_korn` ↔ `p_vermouth` | rivalry | 同样记恨她害死卡尔瓦多斯 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Korn](https://www.detectiveconanworld.com/wiki/Korn?oldid=407673) 407673 |  | `bo-07` |
| high | 基安蒂 ↔ 卡尔瓦多斯<br>`p_chianti` ↔ `p_calvados` | friendship | 狙击手同伴，为他的死记恨贝尔摩德 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Chianti](https://www.detectiveconanworld.com/wiki/Chianti?oldid=407672) 407672 |  | `bo-08` |
| high | 科恩 ↔ 卡尔瓦多斯<br>`p_korn` ↔ `p_calvados` | friendship | 狙击手同伴 | ep425 / ch500<br>*两人中较晚的首次登场（wiki infobox）* | [Korn](https://www.detectiveconanworld.com/wiki/Korn?oldid=407673) 407673 |  | `bo-09` |
| high | 卡尔瓦多斯 ↔ 贝尔摩德<br>`p_calvados` ↔ `p_vermouth` | romantic | 单恋贝尔摩德，被她利用 | ep345 / ch433<br>*两人中较晚的首次登场（wiki infobox）* | [Calvados](https://www.detectiveconanworld.com/wiki/Calvados?oldid=407674) 407674 |  | `bo-10` |
| high | 皮斯科 ↔ 爱尔兰<br>`p_pisco` ↔ `p_irish` | master_apprentice | 提携他、像父亲一样的前辈 | —<br>*不设（默认显示）* | [Pisco](https://www.detectiveconanworld.com/wiki/Pisco?oldid=407669) 407669 | 爱尔兰是剧场版第13部人物（canon: movie），默认显示，不设 revealedAt。 | `bo-11` |
| high | 琴酒 ↔ 爱尔兰<br>`p_gin` ↔ `p_irish` | rivalry | 琴酒对他的死毫不在意 | —<br>*不设（默认显示）* | [Gin](https://www.detectiveconanworld.com/wiki/Gin?oldid=410493) 410493 | 同上。 | `bo-12` |
| high | 朗姆 ↔ 库拉索<br>`p_rum` ↔ `p_curacao` | superior_subordinate | 朗姆的心腹 | —<br>*不设（默认显示）* | [Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | 库拉索是剧场版第20部人物（canon: movie），默认显示。连到 p_rum（代号身份），胁田=朗姆仍按 p_rum.revealedAt 处理。 | `bo-13` |
| high | 乌丸莲耶 ↔ 琴酒<br>`p_renya_karasuma` ↔ `p_gin` | superior_subordinate | BOSS 最信任的执行者 | ep942 / ch1008<br>*wiki 正文写明的揭晓篇* | [Renya Karasuma](https://www.detectiveconanworld.com/wiki/Renya_Karasuma?oldid=412826) 412826 | BOSS 身份揭晓点（同已有 p_renya_karasuma.revealedAt）。 | `bo-14` |
| high | 乌丸莲耶 ↔ 皮斯科<br>`p_renya_karasuma` ↔ `p_pisco` | superior_subordinate | 追随 BOSS 多年的老干部 | ep942 / ch1008<br>*wiki 正文写明的揭晓篇* | [Renya Karasuma](https://www.detectiveconanworld.com/wiki/Renya_Karasuma?oldid=412826) 412826 | 同上。 | `bo-15` |
| high | 乌丸莲耶 ↔ 朗姆<br>`p_renya_karasuma` ↔ `p_rum` | superior_subordinate | BOSS 的左右手 | ep942 / ch1008<br>*wiki 正文写明的揭晓篇* | [Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 | 同上；朗姆是 BOSS 心腹早于 BOSS 身份揭晓，取较晚者。 | `bo-16` |
| high | 朗姆 ↔ 羽田浩司<br>`p_rum` ↔ `p_kohji_haneda` | rivalry | 十七年前杀害他的凶手 | ep864 / ch953<br>*wiki 正文写明的揭晓篇* | [Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688 | wiki：「灵魂侦探杀人事件」（Manga 951–953，动画 863–864）琴酒提到17年前那件事是朗姆搞砸的任务。 | `bo-18` |
| high | 胁田兼则 ↔ 毛利小五郎<br>`p_kanenori_wakita` ↔ `p_kogoro` | friendship | 自称毛利的"弟子"，在波洛隔壁的寿司店打工 | ep502 / ch607<br>*两人中较晚的首次登场（wiki infobox）* | [Kanenori Wakita](https://www.detectiveconanworld.com/wiki/Kanenori_Wakita?oldid=415419) 415419 |  | `bo-20` |
| high | 乌丸莲耶 ↔ 基安蒂<br>`p_renya_karasuma` ↔ `p_chianti` | superior_subordinate | 基安蒂比怕琴酒更怕 BOSS | ep942 / ch1008<br>*wiki 正文写明的揭晓篇* | [Renya Karasuma](https://www.detectiveconanworld.com/wiki/Renya_Karasuma?oldid=412826) 412826 | BOSS 身份揭晓点。 | `bo-22` |

## 新增关系 · 朗姆相关（8）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **low** | 黑田兵卫 ↔ 羽田浩司<br>`p_hyoue_kuroda` ↔ `p_kohji_haneda` | other | 十七年前的案件：没能救下他 | ep910 / ch989<br>*wiki 正文写明的揭晓篇* | [Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688 | wiki 说黑田本应与阿曼达见面、没能救下两人；揭晓话数没写明，取 wiki 记载黑田翻阅17年前案卷的「燃烧帐篷」篇。类型按验收意见改为通用的 other。 | `rum-08` |
| **medium** | 若狭留美 ↔ 朗姆<br>`p_rumi_wakasa` ↔ `p_rum` | rivalry | 复仇对象 | ep1167 / ch1109<br>*wiki 正文写明的揭晓篇* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | 若狭对朗姆的敌意随浅香身份一起揭晓；连到 p_rum，胁田=朗姆仍按 p_rum.revealedAt 处理。 | `rum-03` |
| **medium** | 若狭留美 ↔ 黑田兵卫<br>`p_rumi_wakasa` ↔ `p_hyoue_kuroda` | rivalry | 彼此提防 | ep910 / ch989<br>*wiki 正文写明的揭晓篇* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | wiki：「燃烧帐篷杀人事件」（Manga 987–989，动画 909–910）黑田察觉她眼中的敌意；wiki 自己也说关系不明。 | `rum-04` |
| **medium** | 赤井务武 ↔ 若狭留美<br>`p_tsutomu_akai` ↔ `p_rumi_wakasa` | friendship | 十七年前曾挺身保护她 | ep1149 / ch1099<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | wiki：海边小屋杀人事件（Manga 1097–1099，动画 1148–1149）若狭的回忆；wiki 写"关系仍不明"。 | `rum-05` |
| high | 若狭留美 ↔ 阿曼达·休斯<br>`p_rumi_wakasa` ↔ `p_amanda_hughes` | family | 养母与养女（若狭本名浅香） | ep1167 / ch1109<br>*wiki 正文写明的揭晓篇* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | wiki：「国际象棋大赛杀人事件」（Manga 1103–1109，动画 1164–1167）回忆揭晓若狭就是阿曼达的保镖浅香；取该篇最后一话/集。 | `rum-01` |
| high | 若狭留美 ↔ 羽田浩司<br>`p_rumi_wakasa` ↔ `p_kohji_haneda` | friendship | 十七年前把她藏在书柜里救了她 | ep1167 / ch1109<br>*wiki 正文写明的揭晓篇* | [Rumi Wakasa](https://www.detectiveconanworld.com/wiki/Rumi_Wakasa?oldid=410486) 410486 | 同上。 | `rum-02` |
| high | 赤井务武 ↔ 羽田浩司<br>`p_tsutomu_akai` ↔ `p_kohji_haneda` | friendship | 受羽田之父所托调查他的死 | ep1020 / ch1038<br>*wiki 正文写明的揭晓篇* | [Tsutomu Akai](https://www.detectiveconanworld.com/wiki/Tsutomu_Akai?oldid=407643) 407643 | wiki：「古董切面」篇（Manga 1037–1038，动画 1019–1020）赤井的回忆。 | `rum-06` |
| high | 羽田浩司 ↔ 阿曼达·休斯<br>`p_kohji_haneda` ↔ `p_amanda_hughes` | friendship | 棋迷与棋士，同日遇害 | ep862 / ch950<br>*wiki 正文写明的揭晓篇* | [Kohji Haneda](https://www.detectiveconanworld.com/wiki/Kohji_Haneda?oldid=407688) 407688 | wiki：「羽田浩司之死」篇（Manga 948–950，动画 861–862）。 | `rum-07` |

## 新增关系 · 长野（6）

| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |
|---|---|---|---|---|---|---|---|
| **medium** | 大和敢助 ↔ 上原由衣<br>`p_kansuke_yamato` ↔ `p_yui_uehara` | romantic | 青梅竹马，互有好感 | ep516 / ch613<br>*两人中较晚的首次登场（wiki infobox）* | [Kansuke Yamato](https://www.detectiveconanworld.com/wiki/Kansuke_Yamato?oldid=407626) 407626 | wiki：两人互相在意，但没有确认交往。 | `nag-02` |
| **medium** | 诸伏高明 ↔ 上原由衣<br>`p_taka_aki_morofushi` ↔ `p_yui_uehara` | colleague | 长野县警同僚 | ep558 / ch682<br>*两人中较晚的首次登场（wiki infobox）* | [Taka'aki Morofushi](https://www.detectiveconanworld.com/wiki/Taka'aki_Morofushi?oldid=407628) 407628 | 按两人职务推出。 | `nag-04` |
| high | 大和敢助 ↔ 江户川柯南<br>`p_kansuke_yamato` ↔ `p_conan` | friendship | 一眼看出案件背后是柯南在主导 | ep516 / ch613<br>*两人中较晚的首次登场（wiki infobox）* | [Kansuke Yamato](https://www.detectiveconanworld.com/wiki/Kansuke_Yamato?oldid=407626) 407626 |  | `nag-06` |
| high | 诸伏高明 ↔ 大和敢助<br>`p_taka_aki_morofushi` ↔ `p_kansuke_yamato` | rivalry | 发小兼较劲的搭档 | ep558 / ch682<br>*两人中较晚的首次登场（wiki infobox）* | [Taka'aki Morofushi](https://www.detectiveconanworld.com/wiki/Taka'aki_Morofushi?oldid=407628) 407628 |  | `nag-01` |
| high | 大和敢助 ↔ 上原由衣<br>`p_kansuke_yamato` ↔ `p_yui_uehara` | superior_subordinate | 上司与部下 | ep516 / ch613<br>*两人中较晚的首次登场（wiki infobox）* | [Yui Uehara](https://www.detectiveconanworld.com/wiki/Yui_Uehara?oldid=413999) 413999 |  | `nag-03` |
| high | 诸伏高明 ↔ 山村操<br>`p_taka_aki_morofushi` ↔ `p_misao_yamamura` | friendship | 相识后得知他是弟弟的儿时玩伴 | ep1124 / ch1084<br>*wiki 正文写明的揭晓篇* | [Taka'aki Morofushi](https://www.detectiveconanworld.com/wiki/Taka'aki_Morofushi?oldid=407628) 407628 | wiki：长野群马县境杀人事件。 | `nag-05` |

## 主要人物关系数

| 群组 | 人物 | 关系数 |
|---|---|---|
| 赤井一家 | 赤井秀一 `e_akai` | 24 |
| 赤井一家 | 世良真纯 `e_masumi_sera` | 13 |
| 赤井一家 | 羽田秀吉 `e_shukichi_haneda` | 11 |
| 赤井一家 | 世良玛丽 `e_mary_sera` | 9 |
| 赤井一家 | 赤井务武 `e_tsutomu_akai` | 7 |
| 警校组 | 降谷零 `e_furuya` | 19 |
| 警校组 | 诸伏景光 `e_hiromitsu_morofushi` | 11 |
| 警校组 | 松田阵平 `e_jinpei_matsuda` | 8 |
| 警校组 | 萩原研二 `e_kenji_hagiwara` | 7 |
| 警校组 | 伊达航 `e_wataru_date` | 7 |
| 工藤家 | 工藤优作 `e_yusaku_kudo` | 7 |
| 工藤家 | 工藤新一 `e_shinichi` | 39 |
| 工藤家 | 工藤有希子 `e_yukiko_kudo` | 9 |
| 毛利家 | 毛利小五郎 `e_kogoro` | 10 |
| 毛利家 | 妃英理 `e_eri_kisaki` | 4 |
| 毛利家 | 毛利兰 `e_ran` | 15 |
| 服部家 / 远山家 | 服部平次 `e_heiji` | 9 |
| 服部家 / 远山家 | 服部平藏 `e_heizo_hattori` | 4 |
| 服部家 / 远山家 | 服部静华 `e_shizuka_hattori` | 3 |
| 服部家 / 远山家 | 远山和叶 `e_kazuha_toyama` | 6 |
| 服部家 / 远山家 | 远山银司郎 `e_ginshiro_toyama` | 2 |
| 铃木家 | 铃木园子 `e_sonoko_suzuki` | 10 |
| 铃木家 | 铃木次郎吉 `e_jirokichi_suzuki` | 4 |
| 铃木家 | 铃木史郎 `e_shiro_suzuki` | 4 |
| 铃木家 | 铃木朋子 `e_tomoko_suzuki` | 4 |
| 铃木家 | 铃木绫子 `e_ayako_suzuki` | 3 |
| 铃木家 | 京极真 `e_makoto_kyogoku` | 2 |
| 黑羽家 / 怪盗基德 | 黑羽快斗 `e_kaito_kuroba` | 12 |
| 黑羽家 / 怪盗基德 | 黑羽盗一 `e_toichi_kuroba` | 9 |
| 黑羽家 / 怪盗基德 | 黑羽千影 `e_chikage_kuroba` | 2 |
| 黑羽家 / 怪盗基德 | 寺井黄之助 `e_konosuke_jii` | 2 |
| 黑羽家 / 怪盗基德 | 中森青子 `e_aoko_nakamori` | 5 |
| 黑羽家 / 怪盗基德 | 中森银三 `e_ginzo_nakamori` | 8 |
| 宫野家 | 宫野厚司 `e_atsushi_miyano` | 7 |
| 宫野家 | 宫野艾莲娜 `e_elena_miyano` | 10 |
| 宫野家 | 宫野明美 `e_akemi` | 11 |
| 宫野家 | 宫野志保 `e_miyano_shiho` | 22 |
| FBI | 朱蒂·斯泰琳 `e_jodie` | 9 |
| FBI | 詹姆斯·布莱克 `e_james_black` | 4 |
| FBI | 安德烈·卡迈尔 `e_andre_camel` | 3 |
| 公安 | 风见裕也 `e_yuya_kazami` | 2 |
| 公安 | 黑田兵卫 `e_hyoue_kuroda` | 4 |
| CIA / 本堂家 | 本堂瑛海 `e_hondou` | 5 |
| CIA / 本堂家 | 本堂伊森 `e_ethan_hondou` | 2 |
| CIA / 本堂家 | 本堂瑛祐 `e_eisuke_hondou` | 4 |
| 警视厅 | 目暮十三 `e_juzo_megure` | 11 |
| 警视厅 | 高木涉 `e_takagi` | 8 |
| 警视厅 | 佐藤美和子 `e_sato` | 7 |
| 警视厅 | 白鸟任三郎 `e_ninzaburo_shiratori` | 4 |
| 警视厅 | 千叶和伸 `e_kazunobu_chiba` | 3 |
| 警视厅 | 三池苗子 `e_naeko_miike` | 3 |
| 警视厅 | 宫本由美 `e_yumi_miyamoto` | 4 |
| 警视厅 | 松本清长 `e_kiyonaga_matsumoto` | 1 |
| 少年侦探团 / 阿笠 | 吉田步美 `e_ayumi_yoshida` | 8 |
| 少年侦探团 / 阿笠 | 圆谷光彦 `e_mitsuhiko_tsuburaya` | 7 |
| 少年侦探团 / 阿笠 | 小岛元太 `e_genta_kojima` | 6 |
| 少年侦探团 / 阿笠 | 阿笠博士 `e_hiroshi_agasa` | 11 |
| 黑衣组织 | 琴酒 `e_gin` | 15 |
| 黑衣组织 | 伏特加 `e_vodka` | 7 |
| 黑衣组织 | 贝尔摩德 `e_vermouth` | 23 |
| 黑衣组织 | 基安蒂 `e_chianti` | 6 |
| 黑衣组织 | 科恩 `e_korn` | 5 |
| 黑衣组织 | 卡尔瓦多斯 `e_calvados` | 5 |
| 黑衣组织 | 龙舌兰 `e_tequila` | 2 |
| 黑衣组织 | 皮斯科 `e_pisco` | 6 |
| 黑衣组织 | 爱尔兰 `e_irish` | 2 |
| 黑衣组织 | 库拉索 `e_curacao` | 1 |
| 黑衣组织 | 乌丸莲耶 `e_renya_karasuma` | 7 |
| 朗姆相关 | 胁田兼则 `e_kanenori_wakita` | 8 |
| 朗姆相关 | 若狭留美 `e_rumi_wakasa` | 8 |
| 朗姆相关 | 羽田浩司 `e_kohji_haneda` | 6 |
| 朗姆相关 | 阿曼达·休斯 `e_amanda_hughes` | 3 |
| 长野县警 / 其他亲属 | 诸伏高明 `e_taka_aki_morofushi` | 4 |
| 长野县警 / 其他亲属 | 萩原千速 `e_chihaya_hagiwara` | 4 |
| 长野县警 / 其他亲属 | 大和敢助 `e_kansuke_yamato` | 4 |
| 长野县警 / 其他亲属 | 上原由衣 `e_yui_uehara` | 3 |
| 其他常驻 | 新出智明 `e_tomoaki_araide` | 3 |
| 其他常驻 | 榎本梓 `e_azusa_enomoto` | 1 |
| 其他常驻 | 大冈红叶 `e_momiji_ooka` | 4 |
| 其他常驻 | 白马探 `e_saguru_hakuba` | 4 |
| 警校组 | 鬼冢八藏 `e_hachizo_onizuka` | 5 |
| 警校组 | 娜塔莉·来间 `e_natalie_kuruma` | 1 |
| 黑羽家 / 怪盗基德 | 小泉红子 `e_akako_koizumi` | 2 |
| 其他常驻 | 伊织无我 `e_muga_iori` | 1 |
| 少年侦探团 / 阿笠 | 小林澄子 `e_sumiko_kobayashi` | 7 |
