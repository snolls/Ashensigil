(() => {
  'use strict';

  const REPO = 'snolls/Sanctuary-Codex';
  const LATEST_API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;

  // ==================== BILINGUAL DICTIONARY (ES / EN) ====================
  const I18N = {
    es: {
      'brand.sub': 'DIABLO IV · WINDOWS & ANDROID',
      'nav.home': 'Inicio',
      'nav.grimoire': 'Grimorio',
      'nav.scanner': 'Escáner OCR',
      'nav.gallery': 'Galería',
      'nav.platforms': 'PC & Android',
      'nav.trust': 'Seguridad',
      'nav.download': 'Descargar',
      'metric.ocr': 'Velocidad OCR offline',
      'metric.vt': 'Detecciones VirusTotal',
      'metric.wp': 'Árboles Planes de Guerra',
      'metric.safe': 'Libre de lectura de memoria',
      'gallery.title': 'Cada detalle de tu build, sin abrir el navegador',
      'gallery.desc': 'Desplázate para recorrer las pantallas reales de Ashensigil. Pulsa cualquier captura para inspeccionarla a resolución completa.',
      'gallery.prio': 'Aspectos & Stats',
      'gallery.news': 'Noticias y Recursos',
      'hero.kicker': 'DIABLO IV · v1.3.0 OBSIDIAN CRAFT · GRATUITO Y OPEN SOURCE',
      'hero.lead': 'El grimorio nativo que sustituye tus diez pestañas del navegador. Builds interactivas con árboles originales, tableros de Paragón, Planes de Guerra, Target Farming y escáner OCR en vivo para Windows, PS5 y Xbox.',
      'dl.winBtn': 'Descargar para Windows',
      'dl.apkBtn': 'Descargar APK Android',
      'hero.oath1': 'Sin lectura de memoria (100% seguro)',
      'hero.oath2': 'VirusTotal 0/63 limpio',
      'hero.oath3': 'Bilingüe ES / EN oficial',
      'hero.oath4': 'Auto-actualizable sin reinstalar',
      'hero.scroll': 'DESCENDER AL GRIMORIO',
      'grimoire.title': 'Todo el meta de Diablo IV en un solo altar',
      'grimoire.desc': 'Cada panel reproduce la fidelidad visual del juego: árboles de habilidades con arte oficial de clase, tableros de Paragón girados al detalle, Planes de Guerra de temporada y listas de farmeo sincronizadas.',
      'tab.tierlist': 'Tier Lists',
      'tab.skills': 'Árbol y Leveo',
      'tab.gear': 'Equipo y Filtro D4',
      'tab.paragon': 'Paragón',
      'tab.warplans': 'Planes de Guerra',
      'tab.mercenary': 'Mercenarios',
      'tab.bosses': 'Jefes y Farmeo',
      'tab.checklist': 'Lista de Farmeo',
      'ui.zoom': 'Ampliar captura',
      'scanner.title': 'Escanea cualquier objeto. Decide en dos segundos.',
      'scanner.desc': 'Apunta al objeto en tu inventario o baúl y pulsa tu tecla o botón del ratón (o haz una foto con el móvil si juegas en PS5 o Xbox). El motor OCR offline lee afijos base, afijos mayores ★, templados, afijos horádricos y poder legendario, y te dice exactamente qué hacer.',
      'scanner.f1t': 'Comparador justo Equipado vs Bolsa / Baúl',
      'scanner.f1d': 'Evalúa el techo real sobre estadísticas base omitiendo maximización, templados o aspectos que puedes imbuir al objeto nuevo.',
      'scanner.f2t': 'Plan de acción paso a paso',
      'scanner.f2d': 'Indica qué afijo reencantar en el Ocultista, qué templado aplicar en el Herrero, qué estadística priorizar al Maximizar y qué gema o runa engarzar.',
      'scanner.f3t': '100% legal y offline',
      'scanner.f3d': 'Jamás toca archivos ni memoria de Diablo IV. Solo lee una captura de pantalla local (Windows OCR) o una foto de cámara (ML Kit offline en Android).',
      'scanner.cap1': 'Comparador Equipado vs Bolsa + Plan de crafteo',
      'scanner.cap2': 'Árbol original con Camino de Leveo paso a paso',
      'plat.title': 'Diseñada para PC y forjada para consola en Android',
      'plat.desc': 'Misma base de datos oficial, mismos árboles interactivos y actualizaciones independientes para que ninguna plataforma moleste a la otra.',
      'plat.winTitle': 'Ashensigil Desktop',
      'plat.winLead': 'Interfaz Obsidian Craft pensada para segundo monitor o Alt+Tab instantáneo mientras farmeas en PC.',
      'plat.w1': 'Captura global con cualquier tecla, combinación o botón del ratón (ej. botón central)',
      'plat.w2': 'OCR nativo de Windows ultrarrápido (~400 ms) con recorte manual ajustable',
      'plat.w3': 'Barra de Progresión fija unificada, Paragón, Planes de Guerra y nodos modificadores 1/1 precisos',
      'plat.w4': 'Actualización silenciosa automática que respeta tu pantalla y accesos directos',
      'plat.w5': 'Filtro de Botín nativo de Diablo IV en 1 clic por ranura + consumo mínimo de RAM/CPU',
      'plat.apkTitle': 'Ashensigil Android',
      'plat.apkLead': 'Experiencia móvil nativa EdgeToEdge para llevar el escáner y tus builds al sofá en consola y tablet.',
      'plat.a1': 'Escáner por cámara o galería con Google ML Kit OCR 100% offline en tu dispositivo',
      'plat.a2': 'Soporte de 1 foto (lado a lado en TV) y 2 fotos separadas para comparar objetos',
      'plat.a3': 'Zoom táctil con pellizco en Paragón, Árbol de Habilidades y Planes de Guerra',
      'plat.a4': 'Interfaz EdgeToEdge nativa, auto-actualizador con barra de progreso y firma persistente',
      'plat.a5': 'Generador de Filtro de Botín D4 en 1 clic y caché local IndexedDB para carga instantánea',
      'trust.title': 'Ligera, auditable y 100% libre de telemetría',
      'trust.desc': 'Código abierto bajo licencia MIT, compilación pública en GitHub Actions y cero rastreo. Puedes revisar el código o verificar cada ejecutable en VirusTotal.',
      'trust.vtTitle': 'VirusTotal 0 / 63 limpio',
      'trust.vtDesc': 'Instalador verificado sin falsos positivos ni código ofuscado.',
      'trust.perfTitle': 'Impacto mínimo en FPS',
      'trust.perfDesc': 'CPU en reposo cercana al 0% y memoria optimizada mientras juegas.',
      'cta.title': 'Forja tu temporada sin distracciones',
      'cta.desc': 'Descarga directamente desde GitHub Releases la última versión compilada para tu plataforma. Sin cuentas, sin anuncios y sin costes ocultos.',
      'cta.repo': 'Repositorio GitHub',
      'cta.bugs': 'Reportar bug / Incidencias',
      'cta.releases': 'Historial de versiones',
      'cta.privacy': 'Política de Privacidad',
      'cta.license': 'Licencia MIT',
      'footer.copy': '© 2026 snolls — Ashensigil (antes Sanctuary Codex). Todos los derechos reservados bajo licencia MIT.',
      'footer.legal': 'Diablo IV es una marca registrada de Blizzard Entertainment, Inc. Ashensigil es una herramienta independiente de fans no afiliada ni respaldada por Blizzard Entertainment ni Maxroll.gg.',
      'faq.title': 'Dudas frecuentes sobre Ashensigil',
      'faq.q1': '¿Es legal y seguro usar Ashensigil en Diablo IV?',
      'faq.a1': 'Sí. Ashensigil jamás lee la memoria ni toca archivos del cliente de Diablo IV, ni inyecta overlays ni automatiza acciones. El escáner solo analiza una captura de pantalla local o una foto desde Android mediante OCR offline, con 0/63 detecciones en VirusTotal y código abierto bajo licencia MIT.',
      'faq.q2': '¿Cómo funciona el Generador de Filtro de Botín de Diablo IV en 1 clic?',
      'faq.a2': 'Dentro de cualquier build en la pestaña Equipo, pulsa Filtro de Botín D4 para generar automáticamente el código oficial importable en Diablo IV usando las prioridades de afijos base por ranura, con 2 reglas por hueco (4/4 en rojo #FF0000 y 3+ en magenta #FF00CA) más 2 filtros opcionales de ocultado.',
      'faq.q3': '¿Puedo usar Ashensigil si juego a Diablo IV en PS5 o Xbox?',
      'faq.a3': 'Sí. La app oficial de Android incluye las mismas builds, árboles interactivos, filtro de botín y un escáner con cámara offline (ML Kit) para fotografiar la pantalla de tu TV o monitor y saber al instante si un objeto mejora tu equipo.',
      'faq.q4': '¿Ashensigil es gratuito y tiene anuncios o telemetría?',
      'faq.a4': 'Es 100% gratuito, de código abierto (MIT), sin anuncios, sin cuentas obligatorias y sin rastreo ni telemetría. Las actualizaciones se descargan directamente desde GitHub Releases.',
      'meta.title': 'Ashensigil — Builds, Filtro de Botín y Escáner OCR para Diablo IV (Windows & Android)',
      'meta.desc': 'Descarga gratis Ashensigil para Diablo IV en Windows y Android. Interfaz Obsidian Craft, Tier Lists en vivo, Builds interactivas, Generador de Filtro de Botín en 1 clic, Paragón, Planes de Guerra, Target Farming y Escáner OCR 100% seguro.',
    },
    en: {
      'brand.sub': 'DIABLO IV · WINDOWS & ANDROID',
      'nav.home': 'Home',
      'nav.grimoire': 'Grimoire',
      'nav.scanner': 'OCR Scanner',
      'nav.gallery': 'Gallery',
      'nav.platforms': 'PC & Android',
      'nav.trust': 'Security',
      'nav.download': 'Download',
      'metric.ocr': 'Offline OCR speed',
      'metric.vt': 'VirusTotal detections',
      'metric.wp': 'War Plan skill trees',
      'metric.safe': 'Zero memory reading',
      'gallery.title': 'Every detail of your build, without a browser',
      'gallery.desc': 'Scroll to glide through real Ashensigil screens. Click any capture to inspect it at full resolution.',
      'gallery.prio': 'Aspects & Stats',
      'gallery.news': 'News & Resources',
      'hero.kicker': 'DIABLO IV · v1.3.0 OBSIDIAN CRAFT · FREE & OPEN SOURCE',
      'hero.lead': 'The native dark-fantasy companion that replaces ten browser tabs. Interactive builds with original skill trees, Paragon boards, War Plans, Boss Target Farming, and live offline OCR item scanning for Windows, PS5 & Xbox.',
      'dl.winBtn': 'Download for Windows',
      'dl.apkBtn': 'Download Android APK',
      'hero.oath1': 'Zero memory reading (100% ToS-safe)',
      'hero.oath2': 'VirusTotal 0/63 clean',
      'hero.oath3': 'Official EN / ES game strings',
      'hero.oath4': 'Silent in-place auto-updates',
      'hero.scroll': 'DESCEND INTO THE GRIMOIRE',
      'grimoire.title': 'The entire Diablo IV meta on a single altar',
      'grimoire.desc': 'Every view mirrors the in-game aesthetic: official class skill trees with Leveling Path, rotated Paragon boards, seasonal War Plans, and synced farming checklists.',
      'tab.tierlist': 'Tier Lists',
      'tab.skills': 'Skill Tree & Path',
      'tab.gear': 'Gear & D4 Filter',
      'tab.paragon': 'Paragon',
      'tab.warplans': 'War Plans',
      'tab.mercenary': 'Mercenaries',
      'tab.bosses': 'Lair Bosses',
      'tab.checklist': 'Farm Checklist',
      'ui.zoom': 'Enlarge capture',
      'scanner.title': 'Scan any item. Decide in two seconds.',
      'scanner.desc': 'Hover an item in your bag or stash and press your custom key or mouse button (or snap a photo on Android for PS5 & Xbox). Offline OCR reads base affixes, Greater Affixes ★, Tempers, Horadric affixes and aspects, telling you exactly what to craft.',
      'scanner.f1t': 'Fair Equipped vs Bag / Stash Comparator',
      'scanner.f1d': 'Evaluates true base-stat potential while ignoring Masterworking, Tempers, and replaceable Legendary Aspects so you never salvage an upgrade.',
      'scanner.f2t': 'Step-by-step crafting plan',
      'scanner.f2d': 'Shows which affix to reroll at the Occultist, which Temper to apply, which stat to Masterwork, and which Gem or Rune to socket.',
      'scanner.f3t': '100% legal and offline',
      'scanner.f3d': 'Never reads Diablo IV files or memory. Only analyzes a local screenshot (Windows OCR) or camera photo (offline ML Kit on Android).',
      'scanner.cap1': 'Equipped vs Bag Comparator + Crafting Plan',
      'scanner.cap2': 'Original Skill Tree with step-by-step Leveling Path',
      'plat.title': 'Built for PC, forged for console on Android',
      'plat.desc': 'Same official game database, same interactive trees, and independent release versions so PC updates never nag Android users.',
      'plat.winTitle': 'Ashensigil Desktop',
      'plat.winLead': 'Obsidian Craft interface crafted for a second monitor or instant Alt+Tab while farming on PC.',
      'plat.w1': 'Global capture via any key, combo, or mouse button (e.g. middle click)',
      'plat.w2': 'Fast native Windows OCR (~400 ms) with adjustable manual crop',
      'plat.w3': 'Unified fixed Progression bar, Paragon boards, War Plans, and accurate 1/1 modifier nodes',
      'plat.w4': 'Silent background auto-updates preserving window screen and shortcuts',
      'plat.w5': '1-click native Diablo IV Loot Filter generator by slot + minimal RAM/CPU footprint',
      'plat.apkTitle': 'Ashensigil Android',
      'plat.apkLead': 'Native EdgeToEdge mobile experience for the couch — built for PS5, Xbox & tablets.',
      'plat.a1': 'Camera & gallery scanner powered by 100% offline Google ML Kit OCR',
      'plat.a2': 'Supports 1-photo side-by-side TV captures and 2-photo separate comparisons',
      'plat.a3': 'Pinch-to-zoom on Paragon boards, Skill Trees, and War Plans',
      'plat.a4': 'Native EdgeToEdge UI, in-app APK updater with progress bar, and persistent signing key',
      'plat.a5': '1-click D4 Loot Filter generator plus local IndexedDB cache for instant loading',
      'trust.title': 'Lightweight, auditable, and zero telemetry',
      'trust.desc': 'Open source under the MIT license, publicly built on GitHub Actions with zero tracking. Inspect the source or check every binary on VirusTotal.',
      'trust.vtTitle': 'VirusTotal 0 / 63 clean',
      'trust.vtDesc': 'Verified installer with zero false positives and no obfuscated code.',
      'trust.perfTitle': 'Negligible FPS impact',
      'trust.perfDesc': 'Near-0% idle CPU and lean memory footprint while you play.',
      'cta.title': 'Forge your season without distractions',
      'cta.desc': 'Download the latest compiled build directly from GitHub Releases. No accounts, no ads, no hidden fees.',
      'cta.repo': 'GitHub Repository',
      'cta.bugs': 'Report a Bug / Issues',
      'cta.releases': 'Release History',
      'cta.privacy': 'Privacy Policy',
      'cta.license': 'MIT License',
      'footer.copy': '© 2026 snolls — Ashensigil (formerly Sanctuary Codex). All rights reserved under the MIT License.',
      'footer.legal': 'Diablo IV is a registered trademark of Blizzard Entertainment, Inc. Ashensigil is an independent fan tool not affiliated with or endorsed by Blizzard Entertainment or Maxroll.gg.',
      'faq.title': 'Frequently Asked Questions',
      'faq.q1': 'Is Ashensigil safe and legal to use with Diablo IV?',
      'faq.a1': 'Yes. Ashensigil never reads memory, touches Diablo IV game files, injects overlays, or automates gameplay. The scanner only inspects a local screenshot or Android camera photo via offline OCR, with 0/63 VirusTotal detections and open-source MIT code.',
      'faq.q2': 'How does the 1-Click Diablo IV Loot Filter Generator work?',
      'faq.a2': 'Inside any build under the Gear tab, click D4 Loot Filter to generate an official Diablo IV import code based on slot base-affix priorities: 2 rules per slot (4/4 in red #FF0000 and 3+ in magenta #FF00CA) plus 2 optional hide filters.',
      'faq.q3': 'Can I use Ashensigil on PS5 or Xbox?',
      'faq.a3': 'Yes. The official Android APK includes the same builds, interactive trees, loot filter generator, and an offline camera OCR scanner (Google ML Kit) to snap your TV or monitor and instantly check if an item is an upgrade.',
      'faq.q4': 'Is Ashensigil free and free of ads or telemetry?',
      'faq.a4': 'It is 100% free, open source (MIT), with zero ads, no required accounts, and zero telemetry. Updates come directly from GitHub Releases.',
      'meta.title': 'Ashensigil — Diablo IV Builds, Loot Filter & OCR Scanner (Windows & Android)',
      'meta.desc': 'Free open-source Diablo IV companion for Windows & Android. Obsidian Craft UI, live Tier Lists, interactive Skill Trees, 1-click Loot Filter generator, Paragon boards, War Plans, Boss Target Farming & offline OCR Scanner.',
    },
  };

  // ==================== GRIMOIRE TABS DATA ====================
  const GRIMOIRE_DATA = {
    tierlist: {
      img: 'images/screenshot-tierlist.png',
      es: {
        tag: 'META EN TIEMPO REAL',
        title: 'Tier Lists vivas con soporte S+',
        desc: 'Endgame, Leveling, Pit Push, Speedfarming y Bossing sincronizados al instante. Filtra por clase, guarda builds favoritas y detecta subidas o bajadas de tier.',
        points: ['Soporte automático para S+, S, A, B, C y D', 'Variantes completas (Inicial, Juego medio, Endgame, Mítico)', 'Traducción oficial del juego en ES / EN al instante'],
      },
      en: {
        tag: 'LIVE SEASON META',
        title: 'Live Tier Lists with S+ support',
        desc: 'Endgame, Leveling, Pit Push, Speedfarming, and Bossing synced automatically. Filter by class, star favorite builds, and track tier movements.',
        points: ['Automatic S+, S, A, B, C & D tier support', 'Full variants (Starter, Midgame, Endgame, Mythic)', 'Official in-game EN / ES localization'],
      },
    },
    skills: {
      img: 'images/screenshot-build-skills.png',
      es: {
        tag: 'ARTE OFICIAL DE CLASE',
        title: 'Árbol de Habilidades + Camino de Leveo',
        desc: 'Grafo interactivo con la columna vertebral completa, zoom suave, pantalla completa y botón Mostrar / Ocultar Camino de Leveo con insignias #1, #2-3 y enfoque al pulsar.',
        points: ['Camino completo desde Básica hasta Definitiva', 'Toggle interactivo de Camino de Leveo paso a paso', 'Contadores 1/1 precisos en nodos modificadores y tooltips oficiales'],
      },
      en: {
        tag: 'OFFICIAL CLASS ARTWORK',
        title: 'Skill Tree + Interactive Leveling Path',
        desc: 'Interactive graph with full cluster spine, smooth pan & zoom, fullscreen mode, and Show / Hide Leveling Path toggle with #1, #2-3 badges and click-to-focus.',
        points: ['Full illuminated path from Basic to Ultimate', 'Interactive step-by-step Leveling Path strip', 'Accurate 1/1 modifier node counters & official tooltips'],
      },
    },
    gear: {
      img: 'images/screenshot-build-gear.png',
      es: {
        tag: 'EQUIPO Y FILTRO DE BOTÍN D4',
        title: 'Equipo, Prioridades y Filtro de Botín en 1 clic',
        desc: 'Visualiza cada ranura con Maximización, Templados y Afijos Horádricos resueltos, y genera con 1 botón el código de Filtro de Botín oficial de Diablo IV usando solo estadísticas base (4/4 en rojo, 3+ en fucsia, más reglas opcionales de ocultado y solo ancestrales).',
        points: ['Botón Filtro de Botín D4 en 1 clic (4/4 stats #FF0000 y 3+ #FF00CA)', 'Marca piezas como Obtenidas o Maxeadas sincronizadas entre variantes', 'Afijos Horádricos y de conjunto con descripción oficial'],
      },
      en: {
        tag: 'GEAR & D4 LOOT FILTER',
        title: 'Gear, Stat Priorities & 1-Click D4 Loot Filter',
        desc: 'Inspect every slot with Masterworking, Tempers and Horadric affixes, and generate an official Diablo IV Loot Filter code in 1 click using base stats only (4/4 in red, 3+ in magenta, plus optional hide-trash and ancestrals-only rules).',
        points: ['1-click D4 Loot Filter code (4/4 stats #FF0000 & 3+ #FF00CA)', 'Obtained / Maxed tracking auto-synced across variants', 'Official resolved Horadric & Set affix descriptions'],
      },
    },
    paragon: {
      img: 'images/screenshot-build-paragon.png',
      es: {
        tag: 'TABLEROS ORIGINALES',
        title: 'Tableros de Paragón rotados con Glifos',
        desc: 'Navega por todos los tableros en su orientación real con glifos, nodos legendarios y raros, selector de paso de progresión y vista a pantalla completa.',
        points: ['Rotación exacta y zoom fluido sin arrastrar la ventana', 'Tooltips detallados de cada nodo y glifo', 'Recuerda el último paso consultado en cada build'],
      },
      en: {
        tag: 'ORIGINAL BOARDS',
        title: 'Rotated Paragon Boards & Glyphs',
        desc: 'Explore every board in its exact rotation with Glyphs, Legendary and Rare nodes, progression step selector, and fullscreen viewer.',
        points: ['Exact board rotation with smooth isolated zoom', 'Detailed tooltips on every Paragon node and Glyph', 'Remembers your last selected progression step'],
      },
    },
    warplans: {
      img: 'images/screenshot-build-warplans.png',
      es: {
        tag: 'MECÁNICAS DE TEMPORADA',
        title: 'Planes de Guerra completos (9 árboles)',
        desc: 'Todas las pestañas y árboles de Planes de Guerra —incluyendo Tácticas de plan de guerra y Favores de Tyrael— con vista interactiva y modo lista.',
        points: ['9 pestañas sincronizadas con el parche actual', 'Auto-actualización de base de datos ante nuevos parches', 'Vista en grafo interactivo o lista compacta'],
      },
      en: {
        tag: 'SEASONAL MECHANICS',
        title: 'Complete War Plans (9 Trees)',
        desc: 'All 9 War Plan tabs and trees — including War Plan Tactics and Tyrael’s Boons — with both interactive node graph and clean list mode.',
        points: ['All 9 tabs synced with the latest live patch', 'Auto-refreshing game database on future patches', 'Interactive node graph or compact list view'],
      },
    },
    mercenary: {
      img: 'images/screenshot-build-mercenary.png',
      es: {
        tag: 'COMPAÑEROS DE COMBATE',
        title: 'Mercenarios: Contratado y Refuerzo',
        desc: 'Árbol completo del mercenario principal y habilidad de refuerzo con activador recomendado y descripciones al pasar el cursor.',
        points: ['Árbol interactivo del mercenario contratado', 'Refuerzo y condición de disparo de un vistazo', 'Tooltips en español e inglés'],
      },
      en: {
        tag: 'COMBAT COMPANIONS',
        title: 'Mercenaries: Hired & Reinforcement',
        desc: 'Complete Hired mercenary skill tree and Reinforcement skill + trigger pairing with instant hover tooltips.',
        points: ['Interactive Hired mercenary skill tree', 'Reinforcement skill and trigger condition at a glance', 'Bilingual EN / ES descriptions'],
      },
    },
    bosses: {
      img: 'images/screenshot-boss-farming.png',
      es: {
        tag: 'TARGET FARMING',
        title: 'Jefes de Guarida y Tablas de Botín',
        desc: 'Consulta al instante qué jefe suelta cada Único o Mítico, materiales de invocación y accede directo desde cualquier pieza de tu build.',
        points: ['Tablas de botín filtrables por jefe, clase u objeto', 'Indicador directo de jefe en cada tarjeta de equipo', 'Añade objetivos a tu Lista de Farmeo en un clic'],
      },
      en: {
        tag: 'TARGET FARMING',
        title: 'Lair Bosses & Loot Tables',
        desc: 'Instantly check which Lair Boss drops every Unique or Mythic, summoning materials required, and jump directly from any build item.',
        points: ['Filterable loot tables by boss, class, or item', 'Direct boss drop tag on every gear card', 'Add targets to your Farm Checklist in one click'],
      },
    },
    checklist: {
      img: 'images/screenshot-farming-checklist.png',
      es: {
        tag: 'PROGRESO SINCRONIZADO',
        title: 'Lista de Farmeo personal sincronizada',
        desc: 'Organiza qué objetos, jefes o mejoras quieres farmear hoy. Al marcar un objeto como Obtenido o Maxeado se refleja automáticamente en todas las variantes.',
        points: ['Estados visuales claros: Pendiente, Obtenido y Maxeado', 'Sincronización instantánea entre builds y variantes', 'Guardado local persistente sin cuentas externas'],
      },
      en: {
        tag: 'SYNCED PROGRESS',
        title: 'Personal Synced Farming Checklist',
        desc: 'Track the items, bosses, and upgrades you are farming today. Marking an item Obtained or Maxed automatically syncs across all build variants.',
        points: ['Clear visual badges: Pending, Obtained & Maxed', 'Instant cross-variant synchronization', 'Persistent local storage with no account needed'],
      },
    },
  };

  const urlLang = new URLSearchParams(window.location.search).get('lang');
  let currentLang =
    urlLang === 'en' || urlLang === 'es'
      ? urlLang
      : localStorage.getItem('sc_site_lang') === 'en'
        ? 'en'
        : 'es';
  let currentTab = 'tierlist';
  let releaseInfo = {
    winVer: 'v1.3.0',
    winSize: '',
    winUrl: FALLBACK_URL,
    apkVer: 'v1.3.0',
    apkSize: '',
    apkUrl: FALLBACK_URL,
  };

  // ==================== APPLY LANGUAGE ====================
  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'es';
    localStorage.setItem('sc_site_lang', currentLang);
    document.documentElement.lang = currentLang;

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });

    const dict = I18N[currentLang];
    if (dict['meta.title']) document.title = dict['meta.title'];
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && dict['meta.desc']) metaDesc.setAttribute('content', dict['meta.desc']);
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    renderGrimoireTab(currentTab, false);
    renderReleaseButtons();
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyLang(btn.dataset.lang));
  });

  // ==================== GRIMOIRE TAB SWITCHER ====================
  const gFrame = document.getElementById('grimoireFrame');
  const gImg = document.getElementById('grimoireImg');
  const gTag = document.getElementById('grimoireTag');
  const gTitle = document.getElementById('grimoireTitle');
  const gDesc = document.getElementById('grimoireDesc');
  const gPoints = document.getElementById('grimoirePoints');

  function renderGrimoireTab(tabKey, animate = true) {
    const item = GRIMOIRE_DATA[tabKey] || GRIMOIRE_DATA.tierlist;
    currentTab = tabKey;
    const copy = item[currentLang];

    document.querySelectorAll('.g-tab').forEach((b) => {
      const isAct = b.dataset.tab === tabKey;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });

    const updateDom = () => {
      gImg.src = item.img;
      gImg.alt = `Ashensigil — ${copy.title}`;
      gFrame.dataset.lightboxSrc = item.img;
      gFrame.dataset.lightboxCaption = copy.title;
      gTag.textContent = copy.tag;
      gTitle.textContent = copy.title;
      gDesc.textContent = copy.desc;
      gPoints.innerHTML = copy.points.map((p) => `<li>${p}</li>`).join('');
    };

    if (animate && gFrame) {
      gFrame.classList.add('switching');
      setTimeout(() => {
        updateDom();
        gFrame.classList.remove('switching');
      }, 150);
    } else {
      updateDom();
    }
  }

  document.querySelectorAll('.g-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderGrimoireTab(btn.dataset.tab, true));
  });

  // ==================== LIVE GITHUB RELEASES HYDRATION ====================
  function renderReleaseButtons() {
    const isEn = currentLang === 'en';
    const winSub = `Windows x64 · ${releaseInfo.winVer}${releaseInfo.winSize ? ` · ${releaseInfo.winSize}` : ''}`;
    const apkSub = `${isEn ? 'Mobile / Console' : 'Móvil / Consola'} · ${releaseInfo.apkVer}${releaseInfo.apkSize ? ` · ${releaseInfo.apkSize}` : ''}`;

    const setLink = (id, href) => {
      const el = document.getElementById(id);
      if (el) el.href = href;
    };
    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setLink('heroWinBtn', releaseInfo.winUrl);
    setLink('cardWinBtn', releaseInfo.winUrl);
    setLink('footerWinBtn', releaseInfo.winUrl);

    setLink('heroApkBtn', releaseInfo.apkUrl);
    setLink('cardApkBtn', releaseInfo.apkUrl);
    setLink('footerApkBtn', releaseInfo.apkUrl);

    setText('heroWinMeta', winSub);
    setText('cardWinMeta', winSub);
    setText('footerWinMeta', winSub);
    setText('cardWinVer', releaseInfo.winVer);

    setText('heroApkMeta', apkSub);
    setText('cardApkMeta', apkSub);
    setText('footerApkMeta', apkSub);
    setText('cardApkVer', releaseInfo.apkVer);
  }

  async function hydrateLiveReleases() {
    try {
      const res = await fetch(LATEST_API, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) return;
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];

      const exe = assets.find((a) => /\.exe$/i.test(a.name || ''));
      const apk = assets.find((a) => /\.apk$/i.test(a.name || ''));

      if (rel.tag_name) releaseInfo.winVer = rel.tag_name;
      if (exe?.browser_download_url) {
        releaseInfo.winUrl = exe.browser_download_url;
        if (exe.size) releaseInfo.winSize = `${(exe.size / 1048576).toFixed(1)} MB`;
      }
      if (apk?.browser_download_url) {
        releaseInfo.apkUrl = apk.browser_download_url;
        const m = String(apk.name || '').match(/(\d+\.\d+\.\d+)/);
        if (m) releaseInfo.apkVer = `v${m[1]}`;
        if (apk.size) releaseInfo.apkSize = `${(apk.size / 1048576).toFixed(1)} MB`;
      }
      renderReleaseButtons();
    } catch {
      // Keep graceful fallback links to releases/latest
    }
  }

  // ==================== MULTI-LAYER PARALLAX + SCROLL SPY ====================
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('emberProgress');
  const parallaxBgNodes = [...document.querySelectorAll('[data-parallax-speed]')];
  const parallaxOffsetNodes = [...document.querySelectorAll('[data-parallax-offset]')];
  const scrollXNodes = [...document.querySelectorAll('[data-scroll-x]')];
  const scroll3dNodes = [...document.querySelectorAll('[data-scroll-3d]')];
  const scrollRotateNodes = [...document.querySelectorAll('[data-scroll-rotate]')];
  const sections = [...document.querySelectorAll('main > section[id]')];
  const navLinks = [...document.querySelectorAll('.nav-link[data-section], .rail-dot[data-section]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoveredCards = new WeakSet();

  let lastScrollY = window.scrollY || 0;
  let scrollVelocity = 0;

  let ticking = false;
  function onScrollFrame() {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset;
    scrollVelocity = Math.min(28, Math.abs(scrollY - lastScrollY));
    lastScrollY = scrollY;
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    if (progressBar) {
      progressBar.style.width = `${Math.min(100, (scrollY / docH) * 100)}%`;
    }
    if (header) {
      header.classList.toggle('scrolled', scrollY > 40);
    }

    if (!reducedMotion) {
      const vh = window.innerHeight;
      for (const el of parallaxBgNodes) {
        const speed = parseFloat(el.dataset.parallaxSpeed || '0.2');
        const parent = el.parentElement;
        if (!parent) continue;
        const rect = parent.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const offset = (rect.top / vh) * -150 * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.07)`;
      }
      for (const el of parallaxOffsetNodes) {
        const amp = parseFloat(el.dataset.parallaxOffset || '30');
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const centerNorm = (rect.top + rect.height / 2 - vh / 2) / vh;
        el.style.transform = `translate3d(0, ${(centerNorm * amp).toFixed(1)}px, 0)`;
      }
      for (const el of scrollXNodes) {
        const travel = parseFloat(el.dataset.scrollX || '140');
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -150 || rect.top > vh + 150) continue;
        const progress = Math.max(-0.5, Math.min(1.5, (vh - rect.top) / (vh + rect.height)));
        const shift = (progress - 0.5) * travel;
        el.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
      }
      for (const el of scroll3dNodes) {
        if (hoveredCards.has(el)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const distFromCenter = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - vh / 2) / (vh * 0.65)));
        const tiltX = distFromCenter * 8.5;
        const sc = 1 - Math.abs(distFromCenter) * 0.045;
        el.style.transform = `perspective(1200px) rotateX(${tiltX.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      }
      for (const el of scrollRotateNodes) {
        const factor = parseFloat(el.dataset.scrollRotate || '0.05');
        el.style.transform = `rotate(${(scrollY * factor).toFixed(1)}deg)`;
      }
    }

    // Active section scroll-spy
    let activeId = sections[0]?.id || 'inicio';
    const probe = scrollY + window.innerHeight * 0.36;
    for (const sec of sections) {
      if (sec.offsetTop <= probe) activeId = sec.id;
    }
    for (const link of navLinks) {
      link.classList.toggle('active', link.dataset.section === activeId);
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScrollFrame);
      }
    },
    { passive: true }
  );

  // ==================== INTERSECTION REVEAL & STAT COUNT-UP ====================
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
  );
  const revealNodes = [...document.querySelectorAll('.reveal-up, .reveal-curtain')];
  revealNodes.forEach((el) => revealObserver.observe(el));

  // Failsafe reveal check on scroll so no element can ever stay hidden
  const checkRevealFallback = () => {
    const vh = window.innerHeight;
    for (const el of revealNodes) {
      if (el.classList.contains('in-view')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh + 60 && r.bottom > -60) el.classList.add('in-view');
    }
  };
  window.addEventListener('scroll', checkRevealFallback, { passive: true });
  setTimeout(checkRevealFallback, 120);

  const countObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        countObserver.unobserve(el);
        const target = parseInt(el.dataset.countTo || '0', 10);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        if (reducedMotion || target === 0) {
          el.textContent = `${prefix}${target}${suffix}`;
          continue;
        }
        const dur = 1100;
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.4 }
  );
  document.querySelectorAll('.metric-num[data-count-to]').forEach((el) => countObserver.observe(el));

  // ==================== 3D PERSPECTIVE TILT & MOLTEN SPOTLIGHT ====================
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });

    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('mouseenter', () => hoveredCards.add(card));
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1100px) rotateX(${(-ny * 5.2).toFixed(2)}deg) rotateY(${(nx * 5.8).toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener('mouseleave', () => {
        hoveredCards.delete(card);
        card.style.transform = '';
      });
    });
  }

  // ==================== LIGHTBOX MODAL ====================
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbCap = document.getElementById('lightboxCaption');
  const lbClose = document.getElementById('lightboxClose');

  function openLightbox(src, caption) {
    if (!src) return;
    lbImg.src = src;
    lbImg.alt = caption || 'Ashensigil';
    lbCap.textContent = caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox-src]').forEach((el) => {
    el.addEventListener('click', () => {
      openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxCaption);
    });
  });
  lbClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
  });

  // ==================== MOBILE DRAWER ====================
  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('mobileDrawer');
  menuBtn?.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    drawer.setAttribute('aria-hidden', String(!open));
  });
  drawer?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    });
  });

  // ==================== FLOATING HELLFIRE EMBERS CANVAS ====================
  const canvas = document.getElementById('embersCanvas');
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    const count = window.innerWidth < 768 ? 34 : 74;
    const embers = [];

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawn = (randomY = false) => ({
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + Math.random() * 80,
      r: 0.9 + Math.random() * 2.1,
      vy: 0.32 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.45,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.008 + Math.random() * 0.018,
      alpha: 0.25 + Math.random() * 0.65,
      hue: Math.random() > 0.35 ? 18 + Math.random() * 24 : 4 + Math.random() * 12,
    });

    for (let i = 0; i < count; i++) embers.push(spawn(true));

    let animId = 0;
    const loop = () => {
      if (document.hidden) {
        animId = 0;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      scrollVelocity *= 0.9;
      const boost = 1 + scrollVelocity * 0.14;
      for (const e of embers) {
        e.sway += e.swaySpeed;
        e.x += e.vx + Math.sin(e.sway) * 0.4;
        e.y -= e.vy * boost;
        const lifeFade = Math.min(1, e.y / (h * 0.28));
        const a = e.alpha * lifeFade;
        if (e.y < -20 || e.x < -30 || e.x > w + 30) {
          Object.assign(e, spawn(false));
          continue;
        }
        const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3.2);
        grad.addColorStop(0, `hsla(${e.hue}, 100%, 72%, ${a})`);
        grad.addColorStop(0.45, `hsla(${e.hue}, 95%, 52%, ${a * 0.55})`);
        grad.addColorStop(1, `hsla(${e.hue}, 90%, 35%, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(loop);
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !animId) loop();
    });
    loop();
  }

  // ==================== INIT ====================
  applyLang(currentLang);
  onScrollFrame();
  void hydrateLiveReleases();
})();
