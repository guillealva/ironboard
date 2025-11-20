# 🎲 Firebase Studio

<p align="center">
  <img src="https://github.com/guillealva/studio/raw/master/public/logo.png" height="100" alt="Firebase Studio Logo" />
</p>

<p align="center">
  <b>AI-powered Tabletop Companion: Chronicle battles, play games, manage warbands, and more!</b><br>
  <i>Built with Next.js, Firebase, and plenty of magic.</i>
</p>

<p align="center">
  <a href="https://nextjs.org/"><img alt="NextJS" src="https://img.shields.io/badge/built%20with-Next.js-000?logo=next.js"></a>
  <a href="https://firebase.google.com/"><img alt="Firebase" src="https://img.shields.io/badge/backed%20by-Firebase-FFCA28?logo=firebase"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-96%25-blue?logo=typescript">
  <img alt="MIT License" src="https://img.shields.io/github/license/guillealva/studio">
</p>

---

## 🌟 Features At a Glance

| Feature                           | Description                                                                              | Demo/GIF                                  |
|------------------------------------|------------------------------------------------------------------------------------------|-------------------------------------------|
| **📷 AI Battlefield Analysis**     | Upload a photo + description, get instant miniature counts by race.                      | ![](docs/gifs/analysis.gif)               |
| **📜 Epic Battle Tale**            | Auto-generate and share a dramatic story of your battle, in multiple languages.          | ![](docs/gifs/tale.gif)                   |
| **⚔️ Miniature Combat Simulator**  | Pick any two minis, roll dice, and resolve their duel with live combat logs.             | ![](docs/gifs/combat.gif)                 |
| **🏃‍♂️ Warrior Run (Mini-Game)**   | Play a fun quick reflex game with your favorite warrior—compete for the leaderboard!     | ![](docs/gifs/warrior-run.gif)            |
| **🏪 Warband Shop**                | Buy and manage warbands, miniatures, and upgrades for your tabletop adventures.          | ![](docs/gifs/shop.gif)                   |
| **📝 Register Your Warband**       | Create your own warband, track coins, manage your collection, and show off your roster.  | ![](docs/gifs/register.gif)               |
| **🪙 Coin & Miniature Manager**    | Track your in-game coins, earned rewards, and owned miniatures—keep your progress synced.| ![](docs/gifs/coins.gif)                  |

> **Tip:** Add your own GIFs by screen recording your app and saving in `/docs/gifs/`.

---

## 🚀 Get Started

### 1. Clone & Install

```bash
git clone https://github.com/guillealva/studio.git
cd studio
npm install
```
2. Setup Firebase
-----------------

*   Create a Firebase project.
    
*   Add your Firebase config to .env.local.
    

3. Run the App
--------------

bash

Plain textANTLR4BashCC#CSSCoffeeScriptCMakeDartDjangoDockerEJSErlangGitGoGraphQLGroovyHTMLJavaJavaScriptJSONJSXKotlinLaTeXLessLuaMakefileMarkdownMATLABMarkupObjective-CPerlPHPPowerShell.propertiesProtocol BuffersPythonRRubySass (Sass)Sass (Scss)SchemeSQLShellSwiftSVGTSXTypeScriptWebAssemblyYAMLXML`   npm run dev   `

Go to [http://localhost:3000](http://localhost:3000/) and start your adventure!

🕹️ How to Play & Explore
-------------------------

### Chronicle a Battle

1.  **Upload** a battlefield picture.
    
2.  **Describe** the scene.
    
3.  **Analyze** to see how many warriors of each race are present.
    
4.  **Generate** an epic story, and share with friends!
    

### Warrior Run Mini-Game

*   Head to the **Warrior Run** section.
    
*   Tap/click to dodge obstacles and collect coins.
    
*   Compete on the leaderboard!
    
*   GIF demo:
    

### Use the Shop

*   Go to **Shop** to buy warbands, miniatures, gear, and upgrades.
    
*   Spend your earned coins or rewards!
    

### Register & Manage Your Warband

*   Register your warband.
    
*   Track coins, miniatures, and stats.
    
*   Show off your collection and progress.
    

### Simulate Combat

*   Pick any two miniatures.
    
*   Roll dice, resolve combat, and see results with combat logs!
    

🖼️ Gallery
-----------

🛠️ Tech Stack
--------------

*   **Frontend:** Next.js, React, TypeScript
    
*   **Backend:** Firebase
    
*   **AI:** Custom flows for image analysis & story generation
    
*   **UI:** Custom components, Lucide icons, CSS
    

📂 Project Structure
--------------------

*   /src/app/page.tsx — Main UI: analysis, tale, combat, games, shop, registration
    
*   /src/components/ — Reusable UI
    
*   /src/ai/flows/ — AI logic for analysis and generation
    
*   /src/games/warrior-run — Warrior Run mini-game
    
*   /public/ — Static assets, icons, and logos
    
*   /docs/gifs/ — Demo GIFs (add yours!)
    

👏 Credits
----------

Made with ❤️ by [guillealva](https://github.com/guillealva) and all contributors.

📄 License
----------

MIT

🎬 How to Make GIFs for Your README
-----------------------------------

1.  **Record** your screen using a tool like [ScreenToGif](https://www.screentogif.com/) (Windows), [LICEcap](https://www.cockos.com/licecap/) (macOS/Windows), or QuickTime + [Gifox](https://gifox.io/) (Mac).
    
2.  **Trim** the GIF to focus on the action.
    
3.  **Optimize** the GIF (optional, but makes your README load faster) using [ezgif.com/optimize](https://ezgif.com/optimize).
    
4.  **Save** your GIFs to docs/gifs/ in your repo.
    
5.  **Update** the README image links accordingly.
