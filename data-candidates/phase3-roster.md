# 第三期 · 关口 1：主要人物名单

- 分支：`data/relations-phase3`（基于 main `6f988d4`）
- 共 **85** 人：关口 1 的 80 人（75 人已在数据里，5 人新增）+ 验收时补的 5 人（4 人已在数据里，娜塔莉新增）。关口 1 时其中 53 人**没有任何关系**；关口 2 候选合并后 85/85 人都至少有一条（见 `data-candidates/phase3/DIFF.md` 末尾）。
- 日文名、页面 revid 全部由 `scripts/relations/roster-check.ts` 经第一期 MediaWiki 客户端（`scripts/bo-timeline/mw-client.ts`：同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存）读取各角色页 infobox 得到。
- 新增 5 人的中文名为通行译名，关口 2 按 wiki「In other languages」再核对。
- 「其他身份」列只列中文名不同的 persona 或有代号的 persona。
- 苏格兰（`e_scotch` / `p_scotch`）、怪盗基德（`e_kaitou_kid` / `p_kaitou_kid`）**不单列**：关口 2 分别并入诸伏景光、黑羽快斗（见文末问题）。

### 赤井一家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 1 | `e_akai` | 赤井秀一 | 赤井 秀一 | p_akai_bo(Rye), p_akai_okiya | 是 | 9 | Shuichi Akai (410681) |
| 2 | `e_masumi_sera` | 世良真纯 | 世良 真純 | — | 是 | 0 | Masumi Sera (414580) |
| 3 | `e_shukichi_haneda` | 羽田秀𠮷 | 羽田 秀𠮷 | — | 是 | 0 | Shukichi Haneda (411977) |
| 4 | `e_mary_sera` | 世良玛丽 | メアリー 世良 | — | 是 | 0 | Mary Sera (413225) |
| 5 | `e_tsutomu_akai` | 赤井务武 | 赤井 務武 | — | 是 | 0 | Tsutomu Akai (407643) |

### 警校组

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 6 | `e_furuya` | 降谷零 | 降谷 零 | p_furuya_amuro, p_furuya_bourbon(Bourbon) | 是 | 3 | Rei Furuya (416084) |
| 7 | `e_hiromitsu_morofushi` | 诸伏景光 | 諸伏 景光 | — | 是 | 0 | Hiromitsu Morofushi (407629) |
| 8 | `e_jinpei_matsuda` | 松田阵平 | 松田 陣平 | — | 是 | 0 | Jinpei Matsuda (416113) |
| 9 | `e_kenji_hagiwara` | 萩原研二 | 萩原 研二 | — | 是 | 0 | Kenji Hagiwara (409622) |
| 10 | `e_wataru_date` | 伊达航 | 伊達 航 | — | 是 | 0 | Wataru Date (407683) |

### 工藤家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 11 | `e_yusaku_kudo` | 工藤优作 | 工藤 優作 | — | 是 | 0 | Yusaku Kudo (411125) |
| 12 | `e_shinichi` | 工藤新一 | 工藤 新一 | p_conan | 是 | 11 | Shinichi Kudo (411085) |
| 13 | `e_yukiko_kudo` | 工藤有希子 | 工藤 有希子 | — | 是 | 2 | Yukiko Kudo (407606) |

### 毛利家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 14 | `e_kogoro` | 毛利小五郎 | 毛利 小五郎 | — | 是 | 1 | Kogoro Mouri (411206) |
| 15 | `e_eri_kisaki` | 妃英理 | 妃 英理 | — | 是 | 0 | Eri Kisaki (413163) |
| 16 | `e_ran` | 毛利兰 | 毛利 蘭 | — | 是 | 3 | Ran Mouri (414062) |

### 服部家 / 远山家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 17 | `e_heiji` | 服部平次 | 服部 平次 | — | 是 | 1 | Heiji Hattori (414231) |
| 18 | `e_heizo_hattori` | 服部平蔵 | 服部 平蔵 | — | 是 | 0 | Heizo Hattori (414232) |
| 19 | `e_shizuka_hattori` | 服部静华 | 服部 静華 | — | 是 | 0 | Shizuka Hattori (407651) |
| 20 | `e_kazuha_toyama` | 远山和叶 | 遠山 和葉 | — | 是 | 0 | Kazuha Toyama (415773) |
| 21 | `e_ginshiro_toyama` | 远山银司郎 | 遠山 銀司郎 | — | 是 | 0 | Ginshiro Toyama (415894) |

### 铃木家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 22 | `e_sonoko_suzuki` | 铃木园子 | 鈴木 園子 | — | 是 | 0 | Sonoko Suzuki (407617) |
| 23 | `e_jirokichi_suzuki` | 鈴木次郎吉 | 鈴木 次郎吉 | — | 是 | 0 | Jirokichi Suzuki (410505) |
| 24 | `e_shiro_suzuki` | 铃木史郎 | 鈴木 史郎 | — | **否（新增）** | 0 | Shiro Suzuki (413169) |
| 25 | `e_tomoko_suzuki` | 铃木朋子 | 鈴木 朋子 | — | **否（新增）** | 0 | Tomoko Suzuki (407656) |
| 26 | `e_ayako_suzuki` | 铃木绫子 | 鈴木 綾子 | — | **否（新增）** | 0 | Ayako Suzuki (407681) |
| 27 | `e_makoto_kyogoku` | 京极真 | 京極 真 | — | 是 | 0 | Makoto Kyogoku (407618) |

### 黑羽家 / 怪盗基德

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 28 | `e_kaito_kuroba` | 黑羽快斗 | 黒羽 快斗 | — | 是 | 0 | Kaito Kuroba (415748) |
| 29 | `e_toichi_kuroba` | 黒羽盗一 | 黒羽 盗一 | — | 是 | 2 | Toichi Kuroba (402378) |
| 30 | `e_chikage_kuroba` | 黒羽千影 | 黒羽 千影 | — | 是 | 0 | Chikage Kuroba (402027) |
| 31 | `e_konosuke_jii` | 寺井黄之助 | 寺井 黄之助 | — | 是 | 0 | Konosuke Jii (407600) |
| 32 | `e_aoko_nakamori` | 中森青子 | 中森 青子 | — | 是 | 0 | Aoko Nakamori (408800) |
| 33 | `e_ginzo_nakamori` | 中森银三 | 中森 銀三 | — | 是 | 0 | Ginzo Nakamori (407657) |

### 宫野家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 34 | `e_atsushi_miyano` | 宫野厚司 | 宮野 厚司 | — | 是 | 2 | Atsushi Miyano (407691) |
| 35 | `e_elena_miyano` | 宫野艾莲娜 | 宮野 エレーナ | — | 是 | 3 | Elena Miyano (411943) |
| 36 | `e_akemi` | 宫野明美 | 宮野 明美 | — | 是 | 5 | Akemi Miyano (407671) |
| 37 | `e_miyano_shiho` | 宫野志保 | 宮野 志保 | p_miyano_shiho(Sherry), p_haibara | 是 | 12 | Shiho Miyano (411482) |

### FBI

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 38 | `e_jodie` | 朱蒂·斯泰琳 | ジョディ・スターリング | — | 是 | 3 | Jodie Starling (410696) |
| 39 | `e_james_black` | 布莱克詹姆斯 | ジェイムズ・ブラック | — | 是 | 0 | James Black (407632) |
| 40 | `e_andre_camel` | 安德烈·卡迈尔 | アンドレ・キャメル | — | 是 | 0 | Andre Camel (407634) |

### 公安

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 41 | `e_yuya_kazami` | 风見裕也 | 風見 裕也 | — | 是 | 0 | Yuya Kazami (412557) |
| 42 | `e_hyoue_kuroda` | 黒田兵卫 | 黒田 兵衛 | — | 是 | 0 | Hyoue Kuroda (407625) |

### CIA / 本堂家

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 43 | `e_hondou` | 本堂瑛海 | 本堂 瑛海 | p_kir(Kir) | 是 | 2 | Hidemi Hondou (407635) |
| 44 | `e_ethan_hondou` | 本堂伊森 | イーサン・本堂 | — | 是 | 0 | Ethan Hondou (407637) |
| 45 | `e_eisuke_hondou` | 本堂瑛祐 | 本堂 瑛祐 | — | 是 | 0 | Eisuke Hondou (415141) |

### 警视厅

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 46 | `e_juzo_megure` | 目暮十三 | 目暮 十三 | — | 是 | 0 | Juzo Megure (409034) |
| 47 | `e_takagi` | 高木涉 | 高木 渉 | — | 是 | 1 | Wataru Takagi (413812) |
| 48 | `e_sato` | 佐藤美和子 | 佐藤 美和子 | — | 是 | 1 | Miwako Sato (413975) |
| 49 | `e_ninzaburo_shiratori` | 白鸟任三郎 | 白鳥 任三郎 | — | 是 | 0 | Ninzaburo Shiratori (412561) |
| 50 | `e_kazunobu_chiba` | 千叶和伸 | 千葉 和伸 | — | 是 | 0 | Kazunobu Chiba (412555) |
| 51 | `e_naeko_miike` | 三池苗子 | 三池 苗子 | — | 是 | 0 | Naeko Miike (407622) |
| 52 | `e_yumi_miyamoto` | 宫本由美 | 宮本 由美 | — | 是 | 0 | Yumi Miyamoto (409036) |
| 53 | `e_kiyonaga_matsumoto` | 松本清长 | 松本 清長 | — | 是 | 0 | Kiyonaga Matsumoto (412586) |

### 少年侦探团 / 阿笠

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 54 | `e_ayumi_yoshida` | 吉田步美 | 吉田 歩美 | — | 是 | 1 | Ayumi Yoshida (412503) |
| 55 | `e_mitsuhiko_tsuburaya` | 圆谷光彦 | 円谷 光彦 | — | 是 | 1 | Mitsuhiko Tsuburaya (407611) |
| 56 | `e_genta_kojima` | 小岛元太 | 小嶋 元太 | — | 是 | 0 | Genta Kojima (407612) |
| 57 | `e_hiroshi_agasa` | 阿笠博士 | 阿笠 博士 | — | 是 | 1 | Hiroshi Agasa (413998) |

### 黑衣组织

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 58 | `e_gin` | 琴酒 | ジン | p_gin(Gin) | 是 | 11 | Gin (410493) |
| 59 | `e_vodka` | 伏特加 | ウォッカ | p_vodka(Vodka) | 是 | 2 | Vodka (407668) |
| 60 | `e_vermouth` | 贝尔摩德 | ベルモット | p_vermouth(Vermouth), p_sharon_vineyard | 是 | 13 | Vermouth (413125) |
| 61 | `e_chianti` | 基安蒂 | キャンティ | p_chianti(Chianti) | 是 | 2 | Chianti (407672) |
| 62 | `e_korn` | 科恩 | コルン | p_korn(Korn) | 是 | 2 | Korn (407673) |
| 63 | `e_calvados` | 卡尔瓦多斯 | カルバドス | p_calvados(Calvados) | 是 | 2 | Calvados (407674) |
| 64 | `e_tequila` | 龙舌兰 | テキーラ | p_tequila(Tequila) | 是 | 0 | Tequila (410359) |
| 65 | `e_pisco` | 皮斯科 | ピスコ | — | 是 | 4 | Pisco (407669) |
| 66 | `e_irish` | 爱尔兰 | アイリッシュ | — | **否（新增）** | 0 | Irish (415327) |
| 67 | `e_curacao` | 库拉索 | キュラソー | — | **否（新增）** | 0 | Curaçao (410647) |
| 68 | `e_renya_karasuma` | 乌丸莲耶 | 烏丸 蓮耶 | — | 是 | 2 | Renya Karasuma (412826) |

### 朗姆相关

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 69 | `e_kanenori_wakita` | 胁田兼则 | ラム | — | 是 | 0 | Kanenori Wakita (415419) |
| 70 | `e_rumi_wakasa` | 若狭留美 | 若狭 留美 | — | 是 | 0 | Rumi Wakasa (410486) |
| 71 | `e_kohji_haneda` | 羽田浩司 | 羽田 浩司 | — | 是 | 0 | Kohji Haneda (407688) |
| 72 | `e_amanda_hughes` | 阿曼达·休斯 | アマンダ・ヒューズ | — | 是 | 0 | Amanda Hughes (407689) |

### 长野县警 / 其他亲属

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 73 | `e_taka_aki_morofushi` | 诸伏高明 | 諸伏 高明 | — | 是 | 0 | Taka'aki Morofushi (407628) |
| 74 | `e_chihaya_hagiwara` | 萩原千速 | 萩原 千速 | — | 是 | 0 | Chihaya Hagiwara (414975) |
| 75 | `e_kansuke_yamato` | 大和敢助 | 大和 敢助 | — | 是 | 0 | Kansuke Yamato (407626) |
| 76 | `e_yui_uehara` | 上原由衣 | 上原 由衣 | — | 是 | 0 | Yui Uehara (413999) |

### 其他常驻

| # | entity id | 中文名 | 日文名 (wiki) | 其他身份 / 代号 | 已在数据里 | 现有关系数 | wiki 页面 (revid) |
|---|---|---|---|---|---|---|---|
| 77 | `e_tomoaki_araide` | 新出智明 | 新出 智明 | — | 是 | 0 | Tomoaki Araide (407666) |
| 78 | `e_azusa_enomoto` | 榎本梓 | 榎本 梓 | — | 是 | 0 | Azusa Enomoto (415142) |
| 79 | `e_momiji_ooka` | 大岡红叶 | 大岡 紅葉 | — | 是 | 0 | Momiji Ooka (414457) |
| 80 | `e_saguru_hakuba` | 白马探 | 白馬 探 | — | 是 | 0 | Saguru Hakuba (407660) |

### 关口 1 验收时补充的 5 人

| # | entity id | 中文名 | 日文名 (wiki) | 所属群组 | 已在数据里 | 说明 |
|---|---|---|---|---|---|---|
| 81 | `e_hachizo_onizuka` | 鬼冢八藏（原「鬼冢八蔵」） | 鬼塚 八蔵 | 警校组 | 是 | 警校组教官，和五人是师生关系 |
| 82 | `e_natalie_kuruma` | 娜塔莉·来间 | ナタリー・来間 | 警校组 | **否（新增）** | 伊达航的女友；wiki 没有独立页面，`Natalie_Kuruma` 重定向到 List of notable case characters（revid 414477） |
| 83 | `e_akako_koizumi` | 小泉红子 | 小泉 紅子 | 黑羽家 / 怪盗基德 | 是 | wiki 状态为 Non-existing (Detective Conan)，只在《魔术快斗》出场 |
| 84 | `e_muga_iori` | 伊织无我（原「伊織無我」） | 伊織 無我 | 其他常驻 | 是 | 大冈红叶的管家 |
| 85 | `e_sumiko_kobayashi` | 小林澄子 | 小林 澄子 | 少年侦探团 / 阿笠 | 是 | 少年侦探团的班主任 |

## 不在名单、但仍会保留在数据里的人

现有 147 个 entity 中另有约 70 个次要角色（例如各位刑警「小林」「横山」、`e_riesling`、`e_kate_lauren`、`e_man_in_bar_black_organization` 等）。它们不进主要名单，但关口 3 会按要求以小节点放在各自阵营外圈；关口 2 的 validate-data 检查同样覆盖它们（每个 entity 至少一条关系，或有事件之外的展示入口）。

## wiki 读取时顺带发现的问题（关口 2 一起修）

| 问题 | 例子 | 处理建议 |
|---|---|---|
| 重复人物 | `e_hiromitsu_morofushi` + `e_scotch`；`e_kaito_kuroba` + `e_kaitou_kid` | 合并为同一 entity 的多个 persona，事件和关系改挂 |
| 朗姆缺身份 | `e_kanenori_wakita` 的 `true_name.ja` 是「ラム」，只有一个 persona | true_name.ja 改为「脇田 兼則」，补 persona「朗姆」（代号 Rum），揭晓话数查 wiki |
| 中文名残留日文字形 | 黒羽盗一、黒羽千影、风見裕也、黒田兵卫、服部平蔵、布莱克詹姆斯、鷹を持つ老人；另有 綾小路文麿、横溝重悟、鈴木次郎吉、鑑識員、伊織無我、米原桜子、桃井恵子、真田貴大、大河原倫徳、松代為吉、諸星登志夫、鬼冢八蔵、岡倉政明、弓长警部の副 等 | 统一为简体通行译名，validate-data 加检查 |
| 日文名格式脏 | `e_riesling`「リースリング (Rīsuringu)  レオナ・ブッフホルツ」、`e_ginshiro_toyama`「…(Tōyama Ginshirō)[1]」、`e_tsuyoshi_shikatsuno` 为 `undefined` | 按 wiki infobox 重写 |
| 阵营/子阵营与 wiki 不符 | 诸伏景光、风见裕也标成 TOKYO_MPD（wiki：公安）；本堂伊森标成 DETECTIVE（wiki：CIA）；黑羽快斗标成 DETECTIVE | 关口 2 在 DIFF.md 里列出修正建议，你确认后再动 |
| 双胞胎设定 | wiki 两页一致：黑羽盗一是工藤优作的**双胞胎哥哥**（Toichi 页「Yusaku Kudo (younger twin brother)」，Yusaku 页「Toichi Kuroba (older twin brother)」） | 作为 family 关系加入，revealedAt 关口 2 查实 |

## 需要你确认的问题

1. **黑羽盗一是否加「第一代怪盗基德」身份？**
   建议：**加**。wiki `Toichi Kuroba`（revid 402378）首段写明他是 "the original [[Kaitou Kid]]"，infobox aliases 也列了 Kaitou Kid / Phantom Thief Kid 1412。
   具体做法：现有 `p_kaitou_kid` 并入黑羽快斗（第二代基德）；为黑羽盗一新建 persona `p_toichi_kid`（初代怪盗基德），揭晓时间按 wiki 查实。现有指向 `p_kaitou_kid` 的事件/关系，逐条看语义：八年前的旧事挂到 `p_toichi_kid`，其余挂到快斗的基德身份。
2. **名单范围**：剧场版独有的黑衣组织成员爱尔兰、库拉索（wiki 标注 non-canon）是否保留？建议保留（任务要求「黑衣组织全员」），但在 UI 上标「剧场版」。
3. **阵营修正**（上表倒数第二行）是否在关口 2 一并提出？建议是，只写进 DIFF.md 供验收，不直接改。
