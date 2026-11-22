import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);
const THEME_STORAGE_KEY = 'taskflow_theme_preset';
const WALLPAPER_STORAGE_KEY = 'taskflow_custom_wallpaper';

const makeArtwork = (background, artwork) => (
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"><rect width="1440" height="900" fill="${background}"/>${artwork}</svg>`
  )}`
);

const bowArt = makeArtwork('#FFF0F5', `
  <g fill="#F9A8D4" fill-opacity=".26" stroke="#DB2777" stroke-opacity=".22" stroke-width="4">
    <path d="M130 160 65 105 45 185 120 205 130 160 140 205 215 185 195 105Z"/>
    <circle cx="130" cy="170" r="14" fill="#F472B6"/>
    <path d="M1280 700 1215 645 1195 725 1270 745 1280 700 1290 745 1365 725 1345 645Z"/>
    <circle cx="1280" cy="710" r="14" fill="#F472B6"/>
  </g>
  <g fill="#EC4899" fill-opacity=".22"><path d="m420 120 10 24 24 10-24 10-10 24-10-24-24-10 24-10z"/><path d="m1050 370 10 24 24 10-24 10-10 24-10-24-24-10 24-10z"/></g>
  <circle cx="1190" cy="180" r="105" fill="#FBCFE8" fill-opacity=".28"/>
`);

const skyArt = makeArtwork('#E0F2FE', `
  <g fill="#fff" fill-opacity=".82"><path d="M80 215c0-32 26-58 58-58 18-42 78-45 100-5 38-5 66 23 66 56 0 31-25 56-56 56H138c-32 0-58-22-58-49Z"/><path d="M980 150c0-28 22-50 50-50 17-36 67-39 87-4 32-4 56 20 56 48 0 27-21 48-48 48h-96c-28 0-49-18-49-42Z"/></g>
  <g fill="none" stroke="#38BDF8" stroke-opacity=".3" stroke-width="10"><circle cx="1190" cy="620" r="120"/><path d="M1190 450v-56m0 452v-56m170-170h56m-452 0h56m290-120 40-40m-320 320 40-40m240 0 40 40m-320-320 40 40"/></g>
  <g transform="translate(1010 270)" fill="#7DD3FC" fill-opacity=".34" stroke="#0284C7" stroke-opacity=".3" stroke-width="5"><rect x="0" y="0" width="145" height="132" rx="38"/><circle cx="46" cy="55" r="8" fill="#0369A1"/><circle cx="99" cy="55" r="8" fill="#0369A1"/><path d="M48 91q25 22 50 0" fill="none"/><path d="M72 0v-38m-18 0h36" fill="none"/></g>
`);

const crayonArt = makeArtwork('#FFFBEB', `
  <g fill="none" stroke-linecap="round" stroke-width="20" opacity=".22"><path d="M-20 130q150-100 280 10t250 0" stroke="#EF4444"/><path d="M1050 60q110 120 250 20t190 50" stroke="#F59E0B"/><path d="M80 830q180-140 350 0t300-10" stroke="#F97316"/><path d="M950 800q150-80 250 5t280-15" stroke="#EAB308"/></g>
  <g transform="rotate(-18 1100 500)" opacity=".2"><rect x="1020" y="360" width="56" height="270" rx="14" fill="#EF4444"/><path d="m1020 360 28-68 28 68" fill="#FCA5A5"/><rect x="1110" y="330" width="56" height="300" rx="14" fill="#EAB308"/><path d="m1110 330 28-68 28 68" fill="#FDE68A"/></g>
`);

const mosqueArt = makeArtwork('#ECFDF5', `
  <defs><pattern id="geo" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M50 0 100 50 50 100 0 50Z M50 20 80 50 50 80 20 50Z" fill="none" stroke="#059669" stroke-opacity=".12" stroke-width="3"/></pattern></defs>
  <rect width="1440" height="900" fill="url(#geo)"/>
  <path d="M1140 115a82 82 0 1 0 83 126 67 67 0 1 1-83-126Z" fill="#D6A84F" fill-opacity=".65"/>
  <g fill="#047857" fill-opacity=".22"><path d="M250 680v-90q0-110 110-150 110 40 110 150v90Z"/><path d="M210 680h300v35H210z"/><path d="M215 490v-180h26v180zm264 0V310h26v180z"/><path d="m208 310 20-42 20 42zm264 0 20-42 20 42z"/><path d="M325 680V575a35 35 0 0 1 70 0v105z"/></g>
`);

const arabesqueArt = makeArtwork('#FFFBF0', `
  <defs><pattern id="arabesque" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M60 4 76 44 116 60 76 76 60 116 44 76 4 60 44 44Z M60 28a32 32 0 1 0 0 64 32 32 0 1 0 0-64Z" fill="none" stroke="#C49A45" stroke-opacity=".2" stroke-width="3"/></pattern></defs>
  <rect width="1440" height="900" fill="url(#arabesque)"/>
  <path d="M720 180c-140 120-140 320 0 440 140-120 140-320 0-440Zm0 72c-77 94-77 202 0 296 77-94 77-202 0-296Z" fill="#D4AF5E" fill-opacity=".12" stroke="#B88A2B" stroke-opacity=".26" stroke-width="5"/>
`);

const sunflowerArt = makeArtwork('#FEFCE8', `
  <g opacity=".24" stroke="#CA8A04" stroke-width="6">
    ${[180, 400, 640, 890, 1160, 1360].map((x, index) => {
    const y = index % 2 ? 520 : 650;
    return `<g transform="translate(${x} ${y})"><path d="M0 5v215m0-115q-75-45-100-12m100 42q72-55 105-18" fill="none"/><g fill="#FACC15"><ellipse cy="-44" ry="38" rx="15"/><ellipse cy="44" ry="38" rx="15"/><ellipse cx="-44" ry="15" rx="38"/><ellipse cx="44" ry="15" rx="38"/></g><circle r="23" fill="#92400E"/></g>`;
  }).join('')}
  </g>
`);

const lilyArt = makeArtwork('#FDF4FF', `
  <g fill="#F0ABFC" fill-opacity=".16" stroke="#C084FC" stroke-opacity=".25" stroke-width="4">
    <g transform="translate(260 250)"><ellipse cy="-45" rx="35" ry="92"/><ellipse cx="44" cy="-10" rx="35" ry="92" transform="rotate(58 44 -10)"/><ellipse cx="28" cy="42" rx="35" ry="92" transform="rotate(125 28 42)"/><ellipse cx="-30" cy="40" rx="35" ry="92" transform="rotate(235 -30 40)"/><ellipse cx="-44" cy="-12" rx="35" ry="92" transform="rotate(300 -44 -12)"/><circle r="22" fill="#FDE68A"/></g>
    <g transform="translate(1160 680) scale(1.25)"><ellipse cy="-45" rx="35" ry="92"/><ellipse cx="44" cy="-10" rx="35" ry="92" transform="rotate(58 44 -10)"/><ellipse cx="28" cy="42" rx="35" ry="92" transform="rotate(125 28 42)"/><ellipse cx="-30" cy="40" rx="35" ry="92" transform="rotate(235 -30 40)"/><ellipse cx="-44" cy="-12" rx="35" ry="92" transform="rotate(300 -44 -12)"/><circle r="22" fill="#FDE68A"/></g>
  </g>
`);

export const THEME_PRESETS = [
  { id: 'pastel-bow', name: '🎀 Pastel Bow Pink', group: 'Cartoon & Anime', background: '#FFF0F5', artwork: bowArt },
  { id: 'sky-gadget', name: '🤖 Sky Gadget', group: 'Cartoon & Anime', background: '#E0F2FE', artwork: skyArt },
  { id: 'playful-crayon', name: '🖍️ Playful Crayon', group: 'Cartoon & Anime', background: '#FFFBEB', artwork: crayonArt },
  { id: 'islamic-serenity', name: '🕌 Islamic Serenity', group: 'Islamic Aesthetic', background: '#ECFDF5', artwork: mosqueArt },
  { id: 'golden-arabesque', name: '✨ Golden Arabesque', group: 'Islamic Aesthetic', background: '#FFFBF0', artwork: arabesqueArt },
  { id: 'sunflower', name: '🌻 Sunflower Sunshine', group: 'Floral Aesthetic', background: '#FEFCE8', artwork: sunflowerArt },
  { id: 'blooming-lily', name: '🌸 Blooming Lily', group: 'Floral Aesthetic', background: '#FDF4FF', artwork: lilyArt },
  { id: 'clean-light', name: '☀️ Clean Light', group: 'Solid & Minimalist', background: '#F9FAFB' },
  { id: 'midnight-dark', name: '🌙 Midnight Dark', group: 'Solid & Minimalist', background: '#0F172A' },
  { id: 'ocean-blue', name: '🌊 Ocean Blue Solid', group: 'Solid & Minimalist', background: '#EFF6FF' },
  { id: 'sage-green', name: '🌿 Sage Green Solid', group: 'Solid & Minimalist', background: '#F0FDF4' },
];

const getStoredValue = (key) => {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(`Unable to read ${key}:`, error);
    return null;
  }
};

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => {
    const savedTheme = getStoredValue(THEME_STORAGE_KEY);
    return THEME_PRESETS.some(({ id }) => id === savedTheme) ? savedTheme : 'clean-light';
  });
  const [customWallpaper, setCustomWallpaper] = useState(() => getStoredValue(WALLPAPER_STORAGE_KEY));

  const theme = useMemo(() => {
    if (customWallpaper) {
      return { id: 'custom-wallpaper', background: '#F8FAFC', artwork: null, customWallpaper };
    }
    return THEME_PRESETS.find(({ id }) => id === themeId) ||
      THEME_PRESETS.find(({ id }) => id === 'clean-light');
  }, [customWallpaper, themeId]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.dataset.themeStyle = theme.artwork || theme.customWallpaper ? 'illustrated' : 'solid';
    document.body.style.backgroundColor = theme.background;
    document.body.style.backgroundImage = theme.customWallpaper
      ? `linear-gradient(rgba(248, 250, 252, 0.18), rgba(248, 250, 252, 0.18)), url("${theme.customWallpaper}")`
      : theme.artwork
        ? `url("${theme.artwork}")`
        : 'none';
    document.body.style.backgroundPosition = 'center';
    document.body.style.backgroundSize = 'cover';
    document.body.style.backgroundAttachment = 'fixed';
    document.body.style.backgroundRepeat = 'no-repeat';
  }, [theme]);

  const applyTheme = (nextThemeId) => {
    if (!THEME_PRESETS.some(({ id }) => id === nextThemeId)) {
      throw new Error('Unknown theme preset.');
    }
    setThemeId(nextThemeId);
    setCustomWallpaper(null);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextThemeId);
      localStorage.removeItem(WALLPAPER_STORAGE_KEY);
    } catch (error) {
      console.error('Unable to save selected theme:', error);
      throw error;
    }
  };

  const applyCustomWallpaper = (dataUrl) => {
    setCustomWallpaper(dataUrl);
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, dataUrl);
      localStorage.setItem(THEME_STORAGE_KEY, 'custom-wallpaper');
    } catch (error) {
      console.error('Unable to save custom wallpaper:', error);
      throw error;
    }
  };

  const resetTheme = () => applyTheme('clean-light');

  return (
    <ThemeContext.Provider value={{ theme, themeId, applyTheme, applyCustomWallpaper, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
