(function applyAppearance(modes                               )       {
  const keys = { mode: "ds-appearance", contrast: "ds-contrast", motion: "ds-motion" };
  const root = document.documentElement;
  const read = (key        ) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const media = (q        ) => window.matchMedia(q).matches;
  const savedMode = read(keys.mode) ?? "system";
  const preferred = savedMode === "system" ? (media("(prefers-color-scheme: dark)") ? "dark" : "light") : savedMode;
  root.dataset.mode = modes.includes(preferred                    ) ? preferred : modes[0];
  const savedContrast = read(keys.contrast) ?? "system";
  root.dataset.contrast = savedContrast === "system" ? (media("(prefers-contrast: more)") ? "more" : "standard") : savedContrast;
  const savedMotion = read(keys.motion) ?? "system";
  if (savedMotion === "system") delete root.dataset.motion;
  else root.dataset.motion = savedMotion;
})(["light","dark"]);["(prefers-color-scheme: dark)","(prefers-contrast: more)"].forEach(function(q){window.matchMedia(q).addEventListener("change",function(){(function applyAppearance(modes                               )       {
  const keys = { mode: "ds-appearance", contrast: "ds-contrast", motion: "ds-motion" };
  const root = document.documentElement;
  const read = (key        ) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const media = (q        ) => window.matchMedia(q).matches;
  const savedMode = read(keys.mode) ?? "system";
  const preferred = savedMode === "system" ? (media("(prefers-color-scheme: dark)") ? "dark" : "light") : savedMode;
  root.dataset.mode = modes.includes(preferred                    ) ? preferred : modes[0];
  const savedContrast = read(keys.contrast) ?? "system";
  root.dataset.contrast = savedContrast === "system" ? (media("(prefers-contrast: more)") ? "more" : "standard") : savedContrast;
  const savedMotion = read(keys.motion) ?? "system";
  if (savedMotion === "system") delete root.dataset.motion;
  else root.dataset.motion = savedMotion;
})(["light","dark"])})});
