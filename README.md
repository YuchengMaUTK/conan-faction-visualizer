# 名侦探柯南 — 红黑阵营可视化工具

> 真相只有一个

A comprehensive visualization tool for tracking character factions, relationships, and story arcs in Detective Conan (Case Closed).

## 🎯 Features

- **赤と黒 red/black first screen**: Justice on the left, the Black Organization on the right (force layout with per-faction x anchoring), moles and double agents in a gold middle band
- **"Who is the mole?" opening**: in surface mode the BLACK personas of Akai, Furuya, Miyano Shiho and Hondou Hidemi are masked `?` cards; click to flip them, flip all to enter god view
- **APTX-4869 capsule timeline**: pinned to the bottom of the screen, with a play button that steps through key events (adjustable speed), event captions and anime-episode / manga-chapter modes
- **Spoiler guard**: "I've seen up to anime episode N / manga chapter M" (localStorage); later events, identity reveals (`Persona.revealedAt`) and links (`Link.revealedAt`) stay hidden
- **大事记 (events) panel**: a collapsible panel on the right of the graph listing key events by story arc; it follows the APTX pill (scrolls to the current point, later events greyed out), clicking an event moves the pill, and it can be narrowed to one person or one kind of event
- **Everyone is on the map**: main characters as full nodes in their red/black zone, every other character as a small node on the outer ring of their zone
- **Group chips**: 赤井一家, 警校组, 工藤家, 毛利家, 服部家·远山家, 黑羽家·怪盗基德, 少年侦探团, FBI, 公安, 黑衣组织核心 — one click highlights the group and pulls it together
- **Relations encyclopedia**: ~300 relations (family, classmates, mentors, lovers, rivals …) sourced from the wiki with revision ids; clicking a person lists their family and friends and highlights every related line
- **Search** by Chinese name, Japanese name, English / romaji, codename (Rum / 朗姆) or alias; spoiler-safe (an identity that is not revealed yet is never lit up)
- **Movie-only (剧场版) and Magic Kaito-only (魔术快斗) characters** are always shown and badged; they are not gated by the main-series spoiler progress
- **Character card**: flip between identities, key events, first appearance (episode and chapter); bottom sheet on mobile
- **Co-appearance lines**: faint weighted lines computed in the browser from `public/appearances.json`, counted only up to the current point
- **Shareable URLs**: view, mode, time point, filters, flips and selected person live in the query string
- **Filters in a side drawer** (faction and every sub-faction, one shared label table), hover to spotlight neighbours and link labels

## 🚀 Live Demo

Visit the live application: [https://yuchengmautk.github.io/conan-faction-visualizer/](https://yuchengmautk.github.io/conan-faction-visualizer/)

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ (required for wiki scraper scripts)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/YuchengMaUTK/conan-faction-visualizer.git
cd conan-faction-visualizer

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173/conan-faction-visualizer/](http://localhost:5173/conan-faction-visualizer/) to view the application.

### Building for Production

```bash
npm run build
npm run preview
```

## 🌟 Special Features

### APTX-4869 Timeline Slider
Navigate through the Detective Conan timeline using an interactive capsule-shaped slider that mimics the iconic APTX-4869 poison from the series. The red and white capsule design provides an immersive way to explore different time periods in the story.

### Multi-mode Timeline
- **Episode Mode**: Navigate by anime episode numbers
- **Chapter Mode**: Navigate by manga chapter numbers  
- **Date Mode**: Navigate by publication dates

### Interactive Relationship Visualization
- Same-faction relationships displayed within faction panels
- Cross-faction relationships shown in a dedicated section
- Dynamic relationship lines with hover effects and status indicators

## 📊 Data Structure

The visualization is powered by a comprehensive JSON dataset that includes:

- **Characters**: Faction affiliations, codenames, appearance counts
- **Character Events**: Join/leave events, deaths, identity exposures
- **Relationships**: Romantic connections between characters
- **Episode Mappings**: Anime-to-manga chapter correlations
- **Story Arcs**: Major plot developments and timelines

See `public/conan-data-schema.json` for the complete data schema.

剧情数据来源于 Detective Conan World wiki，经整理改写。

### 头像版权说明 / Image credits

角色图片来自 Detective Conan World wiki，版权归青山刚昌 / 小学馆 / TMS 所有，本项目为非官方粉丝作品，非商业用途。

Character images come from the Detective Conan World wiki; copyright belongs to Gosho Aoyama / Shogakukan / TMS. This is an unofficial, non-commercial fan project.

### Black Organization timeline pipeline (`scripts/bo-timeline/`)

Re-runnable steps that turn the wiki's [Black Organization timeline](https://www.detectiveconanworld.com/wiki/Black_Organization_timeline) into reviewed candidate data:

```bash
npx tsx scripts/bo-timeline/fetch.ts            # 1. MediaWiki API → scripts/cache/ (git-ignored, ≤1 req/s)
npx tsx scripts/bo-timeline/prepare.ts          # 2. parse sections (wtf_wikipedia), match people, write prompts + data-candidates/parse-report.json
npx tsx scripts/bo-timeline/extract.ts run --cmd "claude -p"   # 3a. ask any stdin→stdout LLM CLI per section
npx tsx scripts/bo-timeline/extract.ts ingest   # 3b. or just re-validate data-candidates/llm-output/*.json
npx tsx scripts/bo-timeline/merge.ts diff [--base <data.json>]  # 4. DIFF.md + SUMMARY.md (after a merge, pass the main-branch data as base)
npx tsx scripts/bo-timeline/merge.ts check      #    dry-run validation of the merged result
npx tsx scripts/bo-timeline/merge.ts apply      # 5. after review: write public/conan-data.json and validate
node scripts/validate-data.cjs                  # schema + reference + consistency checks
```

Raw wikitext is never committed; `data-candidates/` only holds structured candidates with Chinese descriptions written for this project. No API keys live in this repository — the LLM CLI uses its own configuration.

## 🛠️ Development

### Appearances (`scripts/appearances/`)

```bash
npx tsx scripts/appearances/fetch.ts [--refresh]   # "<Name> Appearances" pages → public/appearances.json
```

Same MediaWiki client as the timeline pipeline (project User-Agent, ≤1 request/s, cache in `scripts/cache/`). Only the main Manga and Anime lists count; background cameos are skipped, flashbacks count, and `option=inverse` lists (Conan, Ran, Kogoro) are expanded. Pairwise counts are not stored — the frontend counts shared issues up to the current point.

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npx tsx scripts/scrape-wiki-entities.ts` - Auto-discover characters from wiki, scrape details (i18n names, avatars, appearances), and merge into dataset
- `npx tsx scripts/download-avatars.ts` - Re-download character avatars from wiki
- `npx tsx scripts/scrape-avatars.ts` - Update avatar URLs from wiki
- `npx tsx scripts/scrape-appearances.ts` - Update appearance counts from wiki

### Tech Stack

- **Frontend**: React 18 + TypeScript
- **Visualization**: d3-force + SVG (custom red/black layout)
- **Build Tool**: Vite
- **State Management**: Zustand
- **Testing**: Vitest + Testing Library + fast-check
- **Validation**: AJV (JSON Schema)
- **Web Scraping**: Cheerio + p-limit (concurrent rate-limited wiki scraping)

### Project Structure

```
src/
├── components/          # React components
│   ├── RedBlackApp.tsx  # Shell: header, URL state, playback, spoiler guard
│   ├── RedBlackGraph.tsx # d3-force + SVG red/black graph (zones, masks, flips)
│   ├── CapsuleTimeline.tsx # APTX-4869 capsule timeline with play button
│   ├── EventsPanel.tsx   # 大事记: key events by arc, synced with the pill
│   ├── PersonCard.tsx   # Character card (identities, key events)
│   ├── FilterDrawer.tsx / SpoilerDialog.tsx
│   └── ...
├── engines/             # Core logic engines
│   ├── data-store.ts    # Data loading & validation
│   ├── event-engine.ts  # Snapshots at a time point
│   ├── scene.ts         # Zones, middle band, masking, merging for the first screen
│   ├── spoiler.ts       # Spoiler progress, Persona/Link revealedAt
│   ├── labels.ts        # Faction / sub-faction / canon / relation labels (one table)
│   ├── co-appearance.ts # Co-appearance counts up to a point
│   ├── url-state.ts     # Shareable query-string state
│   └── ...
├── store/               # Zustand state management
├── types/               # TypeScript definitions
└── __tests__/           # Test files
scripts/
├── download-avatars.ts  # Download & localize character avatars
└── ...
```

## 📝 Data Sources

This project aggregates information from:
- Detective Conan manga chapters
- Anime episode adaptations
- Character relationship analysis
- Story arc categorization

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

### Adding New Data

1. Update the JSON data files in `public/`
2. Ensure data follows the schema in `conan-data-schema.json`
3. Test the visualization with new data
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Detective Conan series by Gosho Aoyama
- Community contributors for character and relationship data
- Open source libraries that made this project possible

---

**Note**: This is a fan-made visualization tool created for educational and entertainment purposes. All Detective Conan characters and story elements are the property of Gosho Aoyama and respective publishers.