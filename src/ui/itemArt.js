const ITEM_GLYPHS = {
scroll_of_dawn: `
<circle cx="16" cy="16" r="5" fill="#ffd978" stroke="#6d3a08" stroke-width="1.3"/>
<path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M24.5 7.5l-2.8 2.8M10.3 21.7l-2.8 2.8" stroke="#ffe79e" stroke-width="2" stroke-linecap="round"/>
<circle cx="16" cy="16" r="2.2" fill="#fff7d8"/>
`,
alchemists_wax: `
<rect x="13" y="4.5" width="6" height="3.2" rx="1" fill="#c99352" stroke="#47260b" stroke-width="1.2"/>
<path d="M13.5 7.8v3.2L8.5 18a6.8 6.8 0 0 0 5.8 10h3.4a6.8 6.8 0 0 0 5.8-10l-5-7V7.8Z" fill="#231618" stroke="#f0c86e" stroke-width="1.5"/>
<path d="M16 12v14.8h-1.8a5.6 5.6 0 0 1-4.8-8.3l3.6-5Z" fill="#c72b30"/>
<path d="M16 12v14.8h1.8a5.6 5.6 0 0 0 4.8-8.3l-3.6-5Z" fill="#1e2228"/>
<path d="M11 20.5h10" stroke="#ffe29a" stroke-width="1" opacity="0.7"/>
`,
artisans_leaf: `
<path d="M16 4 27 16 16 28 5 16Z" fill="#1e5c82" stroke="#f4d078" stroke-width="1.8"/>
<path d="M16 4v24M5 16h22" stroke="#f4d078" stroke-width="1.3"/>
<path d="M16 4 27 16 16 16Z" fill="#46a8d6" opacity="0.85"/>
<path d="M5 16 16 16 16 28Z" fill="#76d2f4" opacity="0.65"/>
<path d="M16 11 21 16 16 21 11 16Z" fill="#fff2c2" stroke="#5b340e" stroke-width="1"/>
`,
scroll_of_midas: `
<circle cx="16" cy="16" r="10.5" fill="#d99f2c" stroke="#fff0b4" stroke-width="1.7"/>
<circle cx="16" cy="16" r="7.5" fill="none" stroke="#6e3f08" stroke-width="1.2" stroke-dasharray="2 1.5"/>
<path d="M10.5 19.5 12 12.5l4 3 4-3 1.5 7Z" fill="#fff3c2" stroke="#5b3207" stroke-width="1.2" stroke-linejoin="round"/>
`,
royal_pardon: `
<path d="M16 4.5c2.8 3.2 3.2 6.2 0 8.5-3.2-2.3-2.8-5.3 0-8.5Z" fill="#ffae34" stroke="#fff4c4" stroke-width="1"/>
<rect x="12.5" y="13.5" width="7" height="11.5" rx="1.6" fill="#f6e3bc" stroke="#5c3614" stroke-width="1.3"/>
<path d="M9 25.5h14" stroke="#f0c45e" stroke-width="2.4" stroke-linecap="round"/>
<path d="M13 15.5c.8 1.5 1.8 1.8 2 3.4" stroke="#fff9e2" stroke-width="1.2" stroke-linecap="round"/>
`,
sands_of_return: `
<path d="M9 5.5h14M9 26.5h14" stroke="#f2c45e" stroke-width="2.4" stroke-linecap="round"/>
<path d="M10.8 6.5c0 4.6 3.5 7.4 5.2 9.5 1.7-2.1 5.2-4.9 5.2-9.5Z" fill="#2c1d10" stroke="#e4b554" stroke-width="1.3"/>
<path d="M10.8 25.5c0-4.6 3.5-7.4 5.2-9.5 1.7 2.1 5.2 4.9 5.2 9.5Z" fill="#2c1d10" stroke="#e4b554" stroke-width="1.3"/>
<path d="M12.5 10.5h7l-3.5 4.2Z" fill="#ffd86e"/>
<path d="M12.2 24.5h7.6l-3.8-4.5Z" fill="#f0b63e"/>
`,
scroll_of_fortune: `
<rect x="6.5" y="6.5" width="19" height="19" rx="3.8" fill="#f4e4be" stroke="#6c3e12" stroke-width="1.7"/>
<circle cx="11.5" cy="11.5" r="1.8" fill="#3a1f0b"/>
<circle cx="20.5" cy="11.5" r="1.8" fill="#3a1f0b"/>
<circle cx="16" cy="16" r="2" fill="#a82024"/>
<circle cx="11.5" cy="20.5" r="1.8" fill="#3a1f0b"/>
<circle cx="20.5" cy="20.5" r="1.8" fill="#3a1f0b"/>
`,
scroll_of_anarchy: `
<path d="M6 21c1.2-6 4.5-10 10-12 5.5 2 8.8 6 10 12-3.5-1.5-6.5-1-10 2-3.5-3-6.5-3.5-10-2Z" fill="#c43b68" stroke="#ffe094" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M16 9c-5.5 2-8.8 6-10 12 3.5-1.5 6.5-1 10 2Z" fill="#dfa538"/>
<circle cx="6.2" cy="22" r="2.2" fill="#ffe28c" stroke="#5b340c" stroke-width="1"/>
<circle cx="25.8" cy="22" r="2.2" fill="#ffe28c" stroke="#5b340c" stroke-width="1"/>
<circle cx="16" cy="8.2" r="2.2" fill="#ffe28c" stroke="#5b340c" stroke-width="1"/>
`,
scroll_of_pendulum: `
<path d="M8 6.5h16" stroke="#f0c45e" stroke-width="2.2" stroke-linecap="round"/>
<path d="M16 6.5v13.5" stroke="#f0c45e" stroke-width="1.7"/>
<circle cx="16" cy="22" r="5" fill="#2d9e70" stroke="#ffe59c" stroke-width="1.6"/>
<path d="M16 11l-3 3m3-3 3 3M16 25l-2.2-2.2m2.2 2.2 2.2-2.2" stroke="#fff6d4" stroke-width="1.4" stroke-linecap="round"/>
`,
scroll_of_keystone: `
<path d="M7.5 7.5h17L21.5 25h-11Z" fill="#7c4cc4" stroke="#f5d27a" stroke-width="1.7" stroke-linejoin="round"/>
<path d="M16 10.5v11M12.5 14h7" stroke="#fff2c8" stroke-width="1.8" stroke-linecap="round"/>
<path d="M12.5 19.5c1.2 1.8 5.8 1.8 7 0" fill="none" stroke="#fff2c8" stroke-width="1.5" stroke-linecap="round"/>
`,
smugglers_dish: `
<ellipse cx="16" cy="20" rx="11.5" ry="5.5" fill="#c98e2e" stroke="#fff0b6" stroke-width="1.5"/>
<ellipse cx="16" cy="18.8" rx="8.5" ry="3.4" fill="#6b3e10"/>
<rect x="12.5" y="9" width="7" height="10" rx="1.4" fill="#faf0d4" stroke="#5c3612" stroke-width="1.2"/>
<path d="M16 12.2 18 14.2 16 16.2 14 14.2Z" fill="#a82024"/>
`,
smugglers_satchel: `
<rect x="4.5" y="10" width="10.5" height="13" rx="2" fill="#c98e2e" stroke="#fff0b6" stroke-width="1.4"/>
<rect x="17" y="10" width="10.5" height="13" rx="2" fill="#c98e2e" stroke="#fff0b6" stroke-width="1.4"/>
<rect x="6.5" y="12" width="6.5" height="9" rx="1" fill="#5e3610"/>
<rect x="19" y="12" width="6.5" height="9" rx="1" fill="#5e3610"/>
`,
scout_lantern: `
<path d="M13 6.5a3 3 0 0 1 6 0" fill="none" stroke="#f0c45e" stroke-width="1.6"/>
<path d="M10 10.5h12l-1.5 14h-9Z" fill="#3a210c" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M16 13c2.4 2.6 2.5 5.4 0 7.4-2.5-2-2.4-4.8 0-7.4Z" fill="#ffcb4e"/>
<path d="M9 25.5h14" stroke="#f0c45e" stroke-width="2" stroke-linecap="round"/>
`,
jesters_ribbon: `
<path d="M6 12c4-5 8-2 10 3 2-5 6-8 10-3-2 6-5 10-10 13-5-3-8-7-10-13Z" fill="#c43b68" stroke="#ffe196" stroke-width="1.5"/>
<path d="M16 15c-2-5-6-8-10-3 2 6 5 10 10 13Z" fill="#dfa538"/>
<circle cx="16" cy="14" r="2.6" fill="#fff0be" stroke="#5b320b" stroke-width="1.2"/>
`,
ouroboros_signet: `
<circle cx="16" cy="16" r="9.5" fill="none" stroke="#45b584" stroke-width="3.6"/>
<circle cx="16" cy="16" r="9.5" fill="none" stroke="#ffe599" stroke-width="1" stroke-dasharray="3 2"/>
<path d="M18.5 6.8 23 8.5 19.8 12" fill="#ffe599"/>
<circle cx="16" cy="16" r="3.2" fill="#d9a030" stroke="#fff3c4" stroke-width="1.2"/>
`,
kings_decree: `
<path d="M6.5 22.5 8 11.5l5 4.2 3-6.2 3 6.2 5-4.2 1.5 11Z" fill="#e5b03c" stroke="#fff3c2" stroke-width="1.5" stroke-linejoin="round"/>
<circle cx="16" cy="8.2" r="1.8" fill="#c72c30"/>
<circle cx="8" cy="10.2" r="1.4" fill="#ffe9a6"/>
<circle cx="24" cy="10.2" r="1.4" fill="#ffe9a6"/>
`,
midas_inkwell: `
<path d="M18 6.5c4.5 1.2 5.5 6.5 1 11.5l-4 1 1-4.5c2.2-3.5 1.5-6.2 2-8Z" fill="#fff2cc" stroke="#633a0e" stroke-width="1.2"/>
<path d="M10 17h10l1.5 8.5H8.5Z" fill="#d49b28" stroke="#fff0b6" stroke-width="1.5" stroke-linejoin="round"/>
<rect x="11.5" y="14.5" width="7" height="2.8" rx="1" fill="#70400c"/>
`,
crimson_chalice: `
<path d="M9 7.5h14c0 6.5-3.2 10.5-7 10.5S9 14 9 7.5Z" fill="#c2292e" stroke="#f5d076" stroke-width="1.6"/>
<path d="M16 18v6.5M11 25h10" stroke="#f5d076" stroke-width="2.2" stroke-linecap="round"/>
<path d="M12 10.5h8" stroke="#ff9d98" stroke-width="1.2" opacity="0.7"/>
`,
iron_gauntlet: `
<path d="M10 14V9.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V13m0-4a1.5 1.5 0 0 1 3 0V13m0-3a1.5 1.5 0 0 1 3 0v8.5c0 4-2.5 7-6 7h-2c-3.5 0-6-2.8-6-6.5v-4.5a1.5 1.5 0 0 1 2-1.4Z" fill="#7c8e9c" stroke="#e8eff5" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M10 18.5h12" stroke="#2c3842" stroke-width="1.5"/>
`,
chroniclers_quill: `
<path d="M23.5 6.5C15 8.5 10.5 14 9 23.5c6-1.2 12-5.5 15.5-14.5l-1-2.5Z" fill="#f7ebd0" stroke="#5d3812" stroke-width="1.3"/>
<path d="M7.5 25.5 22 9" stroke="#d9a134" stroke-width="1.6" stroke-linecap="round"/>
`,
chronomancers_glass: `
<path d="M9 5.5h14M9 26.5h14" stroke="#9ec4f0" stroke-width="2.2" stroke-linecap="round"/>
<path d="M11 6.5c0 4.5 3.3 7.5 5 9.5 1.7-2 5-5 5-9.5Z" fill="#274060" stroke="#d8ecff" stroke-width="1.3"/>
<path d="M11 25.5c0-4.5 3.3-7.5 5-9.5 1.7 2 5 5 5 9.5Z" fill="#274060" stroke="#d8ecff" stroke-width="1.3"/>
<path d="M12.6 24.2h6.8L16 20Z" fill="#ffd970"/>
`,
tavern_bell: `
<path d="M16 6.5c-4.8 0-7.5 3.8-7.5 9.5 0 2.6-1.2 4.5-2.5 5.5h20c-1.3-1-2.5-2.9-2.5-5.5 0-5.7-2.7-9.5-7.5-9.5Z" fill="#dfa534" stroke="#fff2c2" stroke-width="1.5" stroke-linejoin="round"/>
<circle cx="16" cy="24" r="2.4" fill="#6b3a08" stroke="#ffe8a6" stroke-width="1.1"/>
`,
royal_exchequer: `
<circle cx="12.5" cy="18.5" r="6.2" fill="#d99f2c" stroke="#fff0b6" stroke-width="1.4"/>
<circle cx="19.5" cy="13.5" r="6.2" fill="#f0bd48" stroke="#fff5cc" stroke-width="1.5"/>
<path d="M19.5 10.5v6M17 13.5h5" stroke="#6d3c06" stroke-width="1.4" stroke-linecap="round"/>
`,
glassblowers_loupe: `
<circle cx="14.5" cy="14.5" r="7.5" fill="#2d8ec0" fill-opacity="0.55" stroke="#f2c864" stroke-width="2.2"/>
<path d="M20 20l6 6" stroke="#d49c36" stroke-width="3" stroke-linecap="round"/>
<path d="M11.5 12c1-1.5 2.8-2 4.5-1.5" stroke="#d4f4ff" stroke-width="1.4" stroke-linecap="round"/>
`,
architects_compass: `
<path d="M16 6.5 8.5 25M16 6.5 23.5 25" stroke="#f0c45e" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="16" cy="8.5" r="2.6" fill="#d99e30" stroke="#fff3c6" stroke-width="1.3"/>
<path d="M10.8 19.5a8.5 8.5 0 0 0 10.4 0" fill="none" stroke="#ffe599" stroke-width="1.4"/>
`,
alchemists_alembic: `
<circle cx="14" cy="20" r="6.5" fill="#9c48a8" stroke="#f2c868" stroke-width="1.5"/>
<path d="M14 13.5V9.5c0-2 3.5-2.5 6.5-1l4 2.5" fill="none" stroke="#e4c8f0" stroke-width="1.8" stroke-linecap="round"/>
<circle cx="24.5" cy="15" r="1.8" fill="#ffe188"/>
`,
tallow_hoarder: `
<rect x="8" y="14" width="5" height="11" rx="1.2" fill="#f4e0b2" stroke="#5b340e" stroke-width="1.2"/>
<rect x="13.5" y="11.5" width="5" height="13.5" rx="1.2" fill="#fff0c8" stroke="#5b340e" stroke-width="1.2"/>
<rect x="19" y="14" width="5" height="11" rx="1.2" fill="#f4e0b2" stroke="#5b340e" stroke-width="1.2"/>
<path d="M10.5 9c1.5 1.8 1.5 3.4 0 4.5-1.5-1.1-1.5-2.7 0-4.5ZM16 6c1.8 2 1.8 3.8 0 5-1.8-1.2-1.8-3 0-5ZM21.5 9c1.5 1.8 1.5 3.4 0 4.5-1.5-1.1-1.5-2.7 0-4.5Z" fill="#ffad2e"/>
`,
double_tide_seal: `
<circle cx="16" cy="16" r="10" fill="#a82026" stroke="#f4c49c" stroke-width="1.8"/>
<circle cx="16" cy="16" r="7" fill="none" stroke="#ffd8b8" stroke-width="1.1"/>
<path d="M13 11.5v9M19 11.5v9M11.5 11.5h9M11.5 20.5h9" stroke="#fff0d4" stroke-width="1.5" stroke-linecap="round"/>
`,
bountiful_ledger: `
<rect x="7" y="6.5" width="18" height="19" rx="2.2" fill="#6b3d1a" stroke="#e8ba58" stroke-width="1.6"/>
<path d="M11 6.5v19" stroke="#e8ba58" stroke-width="1.4"/>
<path d="M14.5 12h7M14.5 16h7M14.5 20h5" stroke="#faebd0" stroke-width="1.4" stroke-linecap="round"/>
`,
royal_menagerie: `
<path d="M7.5 9h17v8.5c0 4.8-3.8 7.8-8.5 9.2-4.7-1.4-8.5-4.4-8.5-9.2Z" fill="#9c2328" stroke="#f2c45e" stroke-width="1.7"/>
<path d="M11.5 14.5 13 11l3 2 3-2 1.5 3.5-4.5 6.5Z" fill="#ffd974" stroke="#5b3207" stroke-width="1.1" stroke-linejoin="round"/>
`,
smugglers_compass: `
<circle cx="16" cy="16" r="10" fill="#234c3e" stroke="#f0c45e" stroke-width="1.8"/>
<path d="M16 8.5 18.8 16 16 23.5 13.2 16Z" fill="#e8ba4c"/>
<path d="M16 8.5 18.8 16 13.2 16Z" fill="#d94238"/>
<circle cx="16" cy="16" r="2" fill="#fff4d0"/>
`,
heralds_trumpet: `
<path d="M7 22.5 21 10.5l4.5-3.2c1.2 2.4 1.6 4.4.8 6.8l-5.5-1L8.5 24Z" fill="#e5b03e" stroke="#fff2c2" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M15 16.5 20.5 18l-2 6.5-5-1.8Z" fill="#a82026" stroke="#f2c45e" stroke-width="1.2"/>
`,
phoenix_taper: `
<path d="M16 4.5c4.5 4.2 6.5 8 5.2 12.2-1 3.4-3.2 4.8-5.2 4.8s-4.2-1.4-5.2-4.8C9.5 12.5 11.5 8.7 16 4.5Z" fill="#e65824" stroke="#ffe28e" stroke-width="1.4"/>
<path d="M16 10.5c2.2 2.4 2.8 5 0 8.5-2.8-3.5-2.2-6.1 0-8.5Z" fill="#fff09c"/>
<path d="M11 25.5h10" stroke="#f0c45e" stroke-width="2.2" stroke-linecap="round"/>
`,
minstrels_lute: `
<ellipse cx="13.5" cy="20" rx="6.2" ry="6.8" transform="rotate(-24 13.5 20)" fill="#b86e2b" stroke="#ffe49e" stroke-width="1.5"/>
<path d="M17.5 14.5 24 7.5" stroke="#e4b452" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="13.2" cy="19.8" r="2.2" fill="#3a1c0a" stroke="#f2c45e" stroke-width="1"/>
`,
cartographers_astrolabe: `
<circle cx="16" cy="16" r="9.5" fill="none" stroke="#f0c45e" stroke-width="1.9"/>
<circle cx="16" cy="16" r="5.5" fill="none" stroke="#78c4e8" stroke-width="1.3"/>
<path d="M16 5v22M5 16h22M10 10l12 12" stroke="#f0c45e" stroke-width="1.2"/>
<circle cx="16" cy="16" r="2.4" fill="#fff2c4"/>
`,
sovereigns_signet: `
<circle cx="16" cy="18" r="8" fill="none" stroke="#f2c45e" stroke-width="2.6"/>
<path d="M11 11.5 13 7l3 2.5L19 7l2 4.5Z" fill="#ffe28a" stroke="#6c3c06" stroke-width="1.1" stroke-linejoin="round"/>
<circle cx="16" cy="18" r="3.4" fill="#a82026" stroke="#ffe599" stroke-width="1.2"/>
`,
fools_bells: `
<path d="M6.5 19c1.5-5.5 4.8-9 9.5-10.5 4.7 1.5 8 5 9.5 10.5-3.2-1-6.2-.5-9.5 2-3.3-2.5-6.3-3-9.5-2Z" fill="#c94a7a" stroke="#ffe096" stroke-width="1.4"/>
<circle cx="7" cy="21" r="2.4" fill="#ffd970" stroke="#5b3208" stroke-width="1"/>
<circle cx="16" cy="23.2" r="2.4" fill="#ffd970" stroke="#5b3208" stroke-width="1"/>
<circle cx="25" cy="21" r="2.4" fill="#ffd970" stroke="#5b3208" stroke-width="1"/>
`,
prismatic_prism: `
<path d="M16 5 26 24H6Z" fill="#462858" stroke="#f5d27a" stroke-width="1.7" stroke-linejoin="round"/>
<path d="M16 5 26 24H16Z" fill="#c4385c" opacity="0.72"/>
<path d="M16 5 16 24H6Z" fill="#3288b8" opacity="0.72"/>
<circle cx="16" cy="17" r="2.6" fill="#fff5cc"/>
`,
empty_throne: `
<path d="M9.5 6.5h13v11h-13Z" fill="#7c211d" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M7.5 17.5h17v4h-17Z" fill="#d99f2c" stroke="#fff2c4" stroke-width="1.4"/>
<path d="M9.5 21.5v4.5M22.5 21.5v4.5M12.5 11.5h7" stroke="#f2c45e" stroke-width="2" stroke-linecap="round"/>
`,
bridge_of_two: `
<path d="M5.5 21.5c3-9 18-9 21 0" fill="none" stroke="#f2c45e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M8.5 21.5v-5M16 14.8v6.7M23.5 21.5v-5M5.5 22.5h21" stroke="#e89a5a" stroke-width="1.6" stroke-linecap="round"/>
`,
scouting: `
<path d="M10 10.5h12l-1.5 14h-9Z" fill="#3a210c" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M16 13c2.4 2.6 2.5 5.4 0 7.4-2.5-2-2.4-4.8 0-7.4Z" fill="#ffcb4e"/>
`,
masonry: `
<rect x="6.5" y="8" width="19" height="5" rx="1" fill="#c68f42" stroke="#fff0c0" stroke-width="1.2"/>
<rect x="6.5" y="14.5" width="9" height="5" rx="1" fill="#a8702c" stroke="#fff0c0" stroke-width="1.2"/>
<rect x="16.5" y="14.5" width="9" height="5" rx="1" fill="#a8702c" stroke="#fff0c0" stroke-width="1.2"/>
<rect x="6.5" y="21" width="19" height="4.5" rx="1" fill="#c68f42" stroke="#fff0c0" stroke-width="1.2"/>
`,
crown: `
<path d="M6.5 22.5 8 11.5l5 4.2 3-6.2 3 6.2 5-4.2 1.5 11Z" fill="#e5b03c" stroke="#fff3c2" stroke-width="1.5" stroke-linejoin="round"/>
`,
vanguard: `
<path d="M8 8.5h16v8.5c0 4.5-3.6 7.5-8 8.8-4.4-1.3-8-4.3-8-8.8Z" fill="#5e3a20" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M16 11v10M12 15h8" stroke="#ffe599" stroke-width="1.8" stroke-linecap="round"/>
`,
guildsmith_anvil: `
<path d="M6.5 13h19l-2 4.5h-4.5l1.5 6.5h-9l1.5-6.5H8.5Z" fill="#6d7b88" stroke="#f0d284" stroke-width="1.5" stroke-linejoin="round"/>
`,
reliquary_expansion: `
<path d="M16 5 25.5 10.5v11L16 27 6.5 21.5v-11Z" fill="#7c4c1c" stroke="#f4ca62" stroke-width="1.8"/>
<path d="M16 11v10M11 16h10" stroke="#fff2c4" stroke-width="2" stroke-linecap="round"/>
`,
tallow_shrine: `
<path d="M16 5c2.8 3.2 3 6 0 8.2-3-2.2-2.8-5 0-8.2Z" fill="#ffae32"/>
<rect x="12.5" y="13.5" width="7" height="11.5" rx="1.4" fill="#f6e3bc" stroke="#5b340e" stroke-width="1.3"/>
<path d="M8.5 25.5h15" stroke="#f2c45e" stroke-width="2.4" stroke-linecap="round"/>
`,
royal_mint: `
<circle cx="12" cy="19" r="6" fill="#d99f2c" stroke="#fff0b6" stroke-width="1.4"/>
<circle cx="19.5" cy="13.5" r="6.5" fill="#f0bd48" stroke="#fff5cc" stroke-width="1.5"/>
`,
alchemist_blessing: `
<circle cx="16" cy="19.5" r="6.8" fill="#8e44ad" stroke="#f4ca68" stroke-width="1.5"/>
<rect x="13.5" y="7" width="5" height="6" rx="1" fill="#c99352" stroke="#47260b" stroke-width="1.2"/>
`,
scroll_satchel: `
<rect x="6.5" y="10" width="19" height="14.5" rx="3" fill="#74421e" stroke="#e8ba58" stroke-width="1.6"/>
<path d="M6.5 14.5h19" stroke="#e8ba58" stroke-width="1.4"/>
<rect x="14" y="12.8" width="4" height="4.2" rx="1" fill="#f2c45e"/>
`,
jesters_charter: `
<path d="M6.5 20c1.5-5.5 4.8-9 9.5-10.5 4.7 1.5 8 5 9.5 10.5-3.2-1-6.2-.5-9.5 2-3.3-2.5-6.3-3-9.5-2Z" fill="#c94a7a" stroke="#ffe096" stroke-width="1.4"/>
`,
smugglers_vault: `
<rect x="6" y="10" width="20" height="14" rx="2.2" fill="#8f5a22" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M6 16h20M14.5 14.5h3v4h-3Z" fill="#f2c45e" stroke="#4d2a0a" stroke-width="1"/>
`,
wild_ink_vial: `
<rect x="13" y="4.5" width="6" height="3.2" rx="1" fill="#c99352" stroke="#47260b" stroke-width="1.2"/>
<path d="M13.5 7.8v3.2L8.5 18a6.8 6.8 0 0 0 5.8 10h3.4a6.8 6.8 0 0 0 5.8-10l-5-7V7.8Z" fill="#c72b30" stroke="#f4ca68" stroke-width="1.5"/>
<path d="M16 12v14.8h1.8a5.6 5.6 0 0 0 4.8-8.3l-3.6-5Z" fill="#1e2228"/>
`,
casket: `
<rect x="6" y="11" width="20" height="13" rx="2" fill="#6b3b18" stroke="#f2c45e" stroke-width="1.6"/>
<path d="M6 15.5h20" stroke="#f2c45e" stroke-width="1.5"/>
<circle cx="16" cy="17.5" r="2.4" fill="#a82026" stroke="#ffe599" stroke-width="1.2"/>
`,
};
const ITEM_BACKDROPS = {
scroll_of_dawn: './assets/item-scroll-dawn.webp',
alchemists_wax: './assets/item-vial-wild.webp',
artisans_leaf: './assets/item-vial-wild.webp',
scroll_of_midas: './assets/item-scroll-dawn.webp',
royal_pardon: './assets/ornament-candelabra.webp',
sands_of_return: './assets/item-hourglass-sands.webp',
scroll_of_fortune: './assets/item-scroll-dawn.webp',
scroll_of_anarchy: './assets/item-scroll-dawn.webp',
scroll_of_pendulum: './assets/item-hourglass-sands.webp',
scroll_of_keystone: './assets/item-wax-casket.webp',
wild_ink_vial: './assets/item-vial-wild.webp',
casket: './assets/item-wax-casket.webp',
scouting: './assets/item-guild-charter.webp',
masonry: './assets/item-guild-charter.webp',
crown: './assets/item-relic-chalice.webp',
vanguard: './assets/item-guild-charter.webp',
chronomancers_glass: './assets/item-hourglass-sands.webp',
tallow_hoarder: './assets/ornament-candelabra.webp',
phoenix_taper: './assets/ornament-hearth.webp',
minstrels_lute: './assets/ornament-lute.webp',
alchemists_alembic: './assets/item-vial-wild.webp',
glassblowers_loupe: './assets/item-vial-wild.webp',
prismatic_prism: './assets/item-vial-wild.webp',
double_tide_seal: './assets/item-wax-casket.webp',
bountiful_ledger: './assets/item-guild-charter.webp',
chroniclers_quill: './assets/item-guild-charter.webp',
midas_inkwell: './assets/item-guild-charter.webp',
kings_decree: './assets/item-scroll-dawn.webp',
empty_throne: './assets/item-scroll-dawn.webp',
jesters_ribbon: './assets/ornament-tapestry.webp',
fools_bells: './assets/ornament-tapestry.webp',
tallow_shrine: './assets/ornament-candelabra.webp',
scroll_satchel: './assets/belt-pouch.webp',
alchemist_blessing: './assets/item-wax-casket.webp',
royal_mint: './assets/item-relic-chalice.webp',
};
export function getItemArtBackdrop(itemId) {
return ITEM_BACKDROPS[itemId] || './assets/item-relic-chalice.webp';
}
export function renderItemGlyphSvg(itemId, className = 'item-glyph-svg') {
const inner =
ITEM_GLYPHS[itemId] ||
`<circle cx="16" cy="16" r="8" fill="#d9a030" stroke="#fff0b6" stroke-width="1.6"/>
<path d="M16 10l2.2 4 4.3.7-3.1 3 .8 4.3-4.2-2.2-4.2 2.2.8-4.3-3.1-3 4.3-.7Z" fill="#fff4cc"/>`;
return `<svg class="${className}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${inner}</svg>`;
}
export function renderItemArtHtml(itemId, accentColor = '#d4a13c', sizeClass = '') {
const bg = getItemArtBackdrop(itemId);
return `
<span class="medieval-item-art ${sizeClass}" style="--item-accent:${accentColor}">
<img class="medieval-item-bg" src="${bg}" alt="" loading="lazy" />
<span class="medieval-item-vignette" aria-hidden="true"></span>
${renderItemGlyphSvg(itemId, 'medieval-item-emblem')}
</span>
`;
}
