const HVAC_META = {
  off: { icon: "mdi:power", color: "#757575" },
  heat: { icon: "mdi:fire", color: "#ff7043" },
  cool: { icon: "mdi:snowflake", color: "#2196f3" },
  fan_only: { icon: "mdi:fan", color: "#00c896" },
  dry: { icon: "mdi:water-percent", color: "#eef073" },
  auto: { icon: "mdi:thermostat-auto", color: "#43a047" },
  heat_cool: { icon: "mdi:thermostat-auto", color: "#43a047" },
};

const FAN_META = {
  auto: { icon: "mdi:fan-auto" },
  low: { icon: "mdi:fan-speed-1" },
  "medium low": { icon: "mdi:fan-speed-1" },
  medium_low: { icon: "mdi:fan-speed-1" },
  medium: { icon: "mdi:fan-speed-2" },
  "medium high": { icon: "mdi:fan-speed-2" },
  medium_high: { icon: "mdi:fan-speed-2" },
  high: { icon: "mdi:fan-speed-3" },
  quiet: { icon: "mdi:volume-off" },
  silent: { icon: "mdi:volume-off" },
  turbo: { icon: "mdi:fan-chevron-up" },
};

const I18N = {
  hu: {
    defaultTitle: "Klímák",
    cardDescription: "Kompakt, tetszőleges számú klímaentitást kezelő kártya.",
    missingEntities: "Add meg a 'entities' listát legalább egy climate entitással.",
    unavailable: "Nem elérhető",
    decrease: "Csökkentés",
    increase: "Növelés",
    fanTitle: "Ventilátor fokozat",
    bulkAllPrefix: "Összes",
    hvac: {
      off: "Ki",
      heat: "Fűtés",
      cool: "Hűtés",
      fan_only: "Ventilátor",
      dry: "Párátlanítás",
      auto: "Auto",
      heat_cool: "Auto",
    },
    fan: {
      auto: { label: "Automata", short: "Auto" },
      low: { label: "Alacsony", short: "Alacsony" },
      "medium low": { label: "Közepes-alacsony", short: "Köz.-alacsony" },
      medium_low: { label: "Közepes-alacsony", short: "Köz.-alacsony" },
      medium: { label: "Közepes", short: "Közepes" },
      "medium high": { label: "Közepes-magas", short: "Köz.-magas" },
      medium_high: { label: "Közepes-magas", short: "Köz.-magas" },
      high: { label: "Magas", short: "Magas" },
      quiet: { label: "Csendes", short: "Csendes" },
      silent: { label: "Néma", short: "Néma" },
      turbo: { label: "Turbó", short: "Turbó" },
    },
  },
  en: {
    defaultTitle: "Climate",
    cardDescription: "Compact card for displaying and controlling multiple climate entities.",
    missingEntities: "Provide an 'entities' list with at least one climate entity.",
    unavailable: "Unavailable",
    decrease: "Decrease",
    increase: "Increase",
    fanTitle: "Fan mode",
    bulkAllPrefix: "All",
    hvac: {
      off: "Off",
      heat: "Heat",
      cool: "Cool",
      fan_only: "Fan only",
      dry: "Dry",
      auto: "Auto",
      heat_cool: "Auto",
    },
    fan: {
      auto: { label: "Auto", short: "Auto" },
      low: { label: "Low", short: "Low" },
      "medium low": { label: "Medium-low", short: "Med-low" },
      medium_low: { label: "Medium-low", short: "Med-low" },
      medium: { label: "Medium", short: "Medium" },
      "medium high": { label: "Medium-high", short: "Med-high" },
      medium_high: { label: "Medium-high", short: "Med-high" },
      high: { label: "High", short: "High" },
      quiet: { label: "Quiet", short: "Quiet" },
      silent: { label: "Silent", short: "Silent" },
      turbo: { label: "Turbo", short: "Turbo" },
    },
  },
};

const MODE_ORDER = ["heat", "fan_only", "dry", "cool", "off", "auto", "heat_cool"];

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const getStepDecimals = (step) => {
  const num = Number(step);
  if (!Number.isFinite(num) || num <= 0) return 1;
  const s = String(num);
  if (s.includes("e-")) {
    return clamp(parseInt(s.split("e-")[1], 10) || 1, 0, 2);
  }
  const parts = s.split(".");
  return parts[1] ? clamp(parts[1].length, 0, 2) : 0;
};

const roundToStepPrecision = (val, step = 0.1) => {
  const decimals = Math.max(1, getStepDecimals(step));
  const factor = Math.pow(10, decimals);
  return Math.round(Number(val) * factor) / factor;
};

const resolveLang = (hass) => {
  const raw =
    hass?.language ||
    hass?.locale?.language ||
    (typeof navigator !== "undefined" ? navigator.language : "") ||
    "en";
  const code = String(raw).toLowerCase().split(/[-_]/)[0];
  return code === "hu" ? "hu" : "en";
};

const normalizeTempUnit = (unit) => {
  if (!unit || typeof unit !== "string") return null;
  const clean = unit.trim().toUpperCase().replace(/^°/, "");
  if (clean === "C" || clean === "F") return clean;
  return null;
};

const convertTempValue = (val, fromUnit, toUnit) => {
  const num = Number(val);
  if (val === null || val === undefined || val === "" || !Number.isFinite(num)) return null;
  const from = normalizeTempUnit(fromUnit) || "C";
  const to = normalizeTempUnit(toUnit) || from;
  if (from === to) return num;
  if (from === "C" && to === "F") return (num * 9) / 5 + 32;
  if (from === "F" && to === "C") return ((num - 32) * 5) / 9;
  return num;
};

const hexToRgb = (hex) => {
  if (typeof hex !== "string") return null;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
};

const parseRgbString = (str) => {
  if (!str || typeof str !== "string") return null;
  const parts = str.split(",").map((p) => Number(p.trim()));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return { r: clamp(parts[0], 0, 255), g: clamp(parts[1], 0, 255), b: clamp(parts[2], 0, 255) };
};

const parseCssColorLuminance = (cssColor) => {
  if (!cssColor || typeof cssColor !== "string") return null;
  const s = cssColor.trim().toLowerCase();
  if (s === "transparent" || s === "initial" || s === "inherit") return null;
  const m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.%]+))?\s*\)/);
  if (!m) return null;
  let alpha = 1;
  if (m[4] !== undefined) {
    alpha = m[4].endsWith("%") ? Number(m[4].slice(0, -1)) / 100 : Number(m[4]);
  }
  if (!Number.isFinite(alpha) || alpha < 0.15) return null;
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  if ([r, g, b].some((v) => !Number.isFinite(v))) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

class ClimateListCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._rawConfig = null;
    this._hass = null;
    this._lang = resolveLang(null);
    this._pendingTemps = new Map();
    this._pendingTimers = new Map();
    this._themeObserver = null;
    this._rafThemeId = null;
  }

  connectedCallback() {
    this._startThemeObservers();
    this._scheduleThemeSync();
  }

  disconnectedCallback() {
    if (this._themeObserver) {
      this._themeObserver.disconnect();
      this._themeObserver = null;
    }
    if (this._rafThemeId !== null) {
      cancelAnimationFrame(this._rafThemeId);
      this._rafThemeId = null;
    }
  }

  _startThemeObservers() {
    if (this._themeObserver || typeof MutationObserver === "undefined") return;
    this._themeObserver = new MutationObserver(() => this._scheduleThemeSync());
    const targets = [document.documentElement, document.body].filter(Boolean);
    targets.forEach((el) => {
      this._themeObserver.observe(el, {
        attributes: true,
        attributeFilter: ["style", "class", "data-theme"],
      });
    });
  }

  _scheduleThemeSync() {
    if (this._rafThemeId !== null) return;
    this._rafThemeId = requestAnimationFrame(() => {
      this._rafThemeId = null;
      this._syncThemeState();
    });
  }

  _t() {
    return I18N[this._lang] || I18N.en;
  }

  _buildConfig(config, lang) {
    const t = I18N[lang] || I18N.en;

    const rawScale = Number(config.scale ?? 1);
    const scale = Number.isFinite(rawScale) ? clamp(rawScale, 0.7, 3.0) : 1;

    const rawFontScale = Number(config.font_scale ?? scale);
    const fontScale = Number.isFinite(rawFontScale) ? clamp(rawFontScale, 0.7, 3.0) : scale;

    const rawIconScale = Number(config.icon_scale ?? scale);
    const iconScale = Number.isFinite(rawIconScale) ? clamp(rawIconScale, 0.7, 3.0) : scale;

    const rawGlow = Number(config.glow_intensity ?? 1);
    const glowIntensity = Number.isFinite(rawGlow) ? clamp(rawGlow, 0.2, 2.5) : 1;

    const rowHeight =
      config.row_height !== undefined && config.row_height !== null && config.row_height !== ""
        ? clamp(Number(config.row_height), 28, 200)
        : null;

    const hiddenModes = new Set(
      [
        ...(Array.isArray(config.hidden_modes) ? config.hidden_modes : []),
        ...(Array.isArray(config.exclude_modes) ? config.exclude_modes : []),
      ].map((m) => String(m).toLowerCase())
    );

    const glowIgnoreTempModes = new Set(
      (Array.isArray(config.glow_ignore_temp_modes) ? config.glow_ignore_temp_modes : []).map((m) =>
        String(m).toLowerCase()
      )
    );

    const bulkExcludeEntities = new Set(
      (Array.isArray(config.bulk_exclude_entities) ? config.bulk_exclude_entities : []).map((e) =>
        String(e).trim()
      )
    );

    const rowsOffset =
      config.rows_offset !== undefined && Number.isFinite(Number(config.rows_offset))
        ? Number(config.rows_offset)
        : 0;

    const customModesRaw =
      (config.hvac_modes && typeof config.hvac_modes === "object" && !Array.isArray(config.hvac_modes)
        ? config.hvac_modes
        : null) ||
      (config.modes && typeof config.modes === "object" && !Array.isArray(config.modes)
        ? config.modes
        : {});

    const modeMeta = {};
    const allModeKeys = new Set([...Object.keys(HVAC_META), ...Object.keys(t.hvac)]);
    for (const key of allModeKeys) {
      const base = HVAC_META[key] || { icon: "mdi:thermostat", color: "#9e9e9e" };
      modeMeta[key] = {
        label: t.hvac[key] ?? key,
        icon: base.icon,
        color: base.color,
        glow_color: base.color,
      };
    }
    for (const [rawKey, override] of Object.entries(customModesRaw)) {
      const key = String(rawKey).toLowerCase();
      if (!override || typeof override !== "object") continue;
      modeMeta[key] = {
        label: override.label ?? modeMeta[key]?.label ?? t.hvac[key] ?? key,
        icon: override.icon ?? modeMeta[key]?.icon ?? "mdi:thermostat",
        color: override.color ?? modeMeta[key]?.color ?? "#9e9e9e",
        glow_color: override.glow_color ?? override.color ?? modeMeta[key]?.color ?? "#9e9e9e",
      };
    }

    const customFanRaw =
      config.fan_modes && typeof config.fan_modes === "object" && !Array.isArray(config.fan_modes)
        ? config.fan_modes
        : {};

    const fanMeta = {};
    const allFanKeys = new Set([...Object.keys(FAN_META), ...Object.keys(t.fan)]);
    for (const key of allFanKeys) {
      const base = FAN_META[key] || { icon: "mdi:fan" };
      const loc = t.fan[key] || { label: key, short: key };
      fanMeta[key] = {
        label: loc.label,
        short: loc.short,
        icon: base.icon,
      };
    }
    for (const [rawKey, override] of Object.entries(customFanRaw)) {
      const key = String(rawKey).toLowerCase();
      if (!override || typeof override !== "object") continue;
      fanMeta[key] = {
        label: override.label ?? fanMeta[key]?.label ?? rawKey,
        short: override.short ?? override.label ?? fanMeta[key]?.short ?? rawKey,
        icon: override.icon ?? fanMeta[key]?.icon ?? "mdi:fan",
      };
    }

    const fanModesFor = new Set(
      (Array.isArray(config.fan_modes_for)
        ? config.fan_modes_for
        : ["cool", "dry", "fan_only"]
      ).map((m) => String(m).toLowerCase())
    );

    let layoutMode = "auto";
    if (config.layout_mode === "row" || config.force_row === true) layoutMode = "row";
    else if (config.layout_mode === "stacked" || config.force_row === false) layoutMode = "stacked";

    const themeOverride = ["auto", "dark", "light"].includes(String(config.theme || "").toLowerCase())
      ? String(config.theme).toLowerCase()
      : "auto";

    const tempUnitOverride = normalizeTempUnit(config.temp_unit ?? config.unit_of_measurement);

    const parsedStep =
      config.step !== undefined && config.step !== null && config.step !== ""
        ? Number(config.step)
        : null;
    const step = parsedStep !== null && Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : null;

    return {
      title: config.title !== undefined ? config.title : t.defaultTitle,
      entities: config.entities.map((item) =>
        typeof item === "string" ? { entity: item } : item
      ),
      show_current_temp: config.show_current_temp ?? true,
      show_temp_control: config.show_temp_control ?? true,
      stacked_temp_inline: Boolean(config.stacked_temp_inline ?? false),
      temp_unit: tempUnitOverride,
      compact: config.compact ?? true,
      active_glow: config.active_glow ?? true,
      glow_intensity: glowIntensity,
      glow_ignore_temp_modes: glowIgnoreTempModes,
      bulk_exclude_entities: bulkExcludeEntities,
      dim_inactive_temp: config.dim_inactive_temp ?? true,
      show_bulk_actions: config.show_bulk_actions ?? true,
      mode_control: config.mode_control ?? "select",
      layout_mode: layoutMode,
      theme: themeOverride,
      hidden_modes: hiddenModes,
      mode_meta: modeMeta,
      show_fan_mode: config.show_fan_mode ?? true,
      fan_modes_for: fanModesFor,
      fan_meta: fanMeta,
      step,
      respect_entity_step: config.respect_entity_step ?? true,
      rows_offset: rowsOffset,
      scale,
      font_scale: fontScale,
      icon_scale: iconScale,
      row_height: rowHeight,
    };
  }

  setConfig(config) {
    const lang = resolveLang(this._hass);
    this._lang = lang;
    const t = I18N[lang] || I18N.en;

    if (!config || !Array.isArray(config.entities) || config.entities.length === 0) {
      throw new Error(t.missingEntities);
    }

    this._rawConfig = config;
    this._config = this._buildConfig(config, lang);

    this._applyHostScale();
    this._render();
  }

  _detectDisplayedDarkTheme() {
    if (this._config?.theme === "dark") return true;
    if (this._config?.theme === "light") return false;

    const cardEl = this.shadowRoot?.querySelector("ha-card");
    const probeTargets = [cardEl, this, document.body, document.documentElement].filter(Boolean);

    for (const el of probeTargets) {
      const cs = getComputedStyle(el);
      const fgLum = parseCssColorLuminance(cs.color);
      if (fgLum !== null) {
        return fgLum > 0.55;
      }
    }

    for (const el of probeTargets) {
      const cs = getComputedStyle(el);
      const bgLum = parseCssColorLuminance(cs.backgroundColor);
      if (bgLum !== null) {
        return bgLum < 0.5;
      }
    }

    if (typeof this._hass?.themes?.darkMode === "boolean") {
      return this._hass.themes.darkMode;
    }

    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? true;
  }

  _syncThemeState() {
    const cardEl = this.shadowRoot?.querySelector("ha-card");
    if (!cardEl) return;
    const isDark = this._detectDisplayedDarkTheme();
    const nextTheme = isDark ? "dark" : "light";
    if (cardEl.dataset.theme !== nextTheme) {
      cardEl.dataset.theme = nextTheme;
    }
  }

  _modeMeta(mode) {
    const key = String(mode || "").toLowerCase();
    const base = HVAC_META[key] || { icon: "mdi:thermostat", color: "#9e9e9e" };
    return (
      this._config?.mode_meta?.[key] || {
        label: this._t().hvac[key] ?? mode,
        icon: base.icon,
        color: base.color,
        glow_color: base.color,
      }
    );
  }

  _fanMeta(fanMode) {
    const key = String(fanMode || "").toLowerCase();
    const base = FAN_META[key] || { icon: "mdi:fan" };
    const loc = this._t().fan[key];
    return (
      this._config?.fan_meta?.[key] || {
        label: loc?.label ?? fanMode,
        short: loc?.short ?? fanMode,
        icon: base.icon,
      }
    );
  }

  _applyHostScale() {
    if (!this._config) return;
    const cfg = this._config;
    const rowMinHeight = cfg.row_height
      ? `${cfg.row_height}px`
      : `${Math.round((cfg.compact ? 34 : 40) * cfg.scale)}px`;

    this.style.setProperty("--clc-scale", String(cfg.scale));
    this.style.setProperty("--clc-font-scale", String(cfg.font_scale));
    this.style.setProperty("--clc-icon-scale", String(cfg.icon_scale));
    this.style.setProperty("--clc-row-min-h", rowMinHeight);
    this.style.setProperty("--clc-glow-intensity", String(cfg.glow_intensity));
  }

  set hass(hass) {
    const prevLang = this._lang;
    this._hass = hass;
    const nextLang = resolveLang(hass);

    if (nextLang !== prevLang && this._rawConfig) {
      this._lang = nextLang;
      this._config = this._buildConfig(this._rawConfig, nextLang);
      this._applyHostScale();
      this._render();
      return;
    }

    this._syncThemeState();
    this._updateValues();
    this._scheduleThemeSync();
  }

  getCardSize() {
    const count = this._config?.entities?.length ?? 1;
    const scale = this._config?.scale ?? 1;
    const baseRow = this._config?.compact ? 0.85 : 1.1;
    return Math.max(1, Math.ceil((count * baseRow + 0.6) * scale));
  }

  getGridOptions() {
    const count = this._config?.entities?.length ?? 1;
    const hasTitle = Boolean(this._config?.title) || Boolean(this._config?.show_bulk_actions);
    const offset = Number(this._config?.rows_offset ?? 0);
    const mult = this._config?.layout_mode === "stacked" ? 2 : 1;
    const rows = Math.max(1, count * mult + (hasTitle ? 1 : 0) + (Number.isFinite(offset) ? offset : 0));

    return {
      columns: "full",
      rows,
      min_rows: 1,
    };
  }

  _entityConfig(item) {
    return typeof item === "string" ? { entity: item } : item;
  }

  _showTempControl(itemCfg) {
    if (itemCfg?.hide_temp_control === true) return false;
    if (itemCfg?.show_temp_control !== undefined) return Boolean(itemCfg.show_temp_control);
    return Boolean(this._config?.show_temp_control ?? true);
  }

  _isTempInlineStacked(itemCfg) {
    if (itemCfg?.temp_inline !== undefined) return Boolean(itemCfg.temp_inline);
    return Boolean(this._config?.stacked_temp_inline ?? false);
  }

  _resolveTempUnit(stateObj, itemCfg) {
    const itemUnit = normalizeTempUnit(itemCfg?.temp_unit ?? itemCfg?.unit_of_measurement);
    if (itemUnit) return itemUnit;
    if (this._config?.temp_unit) return this._config.temp_unit;

    const entityUnit = normalizeTempUnit(stateObj?.attributes?.temperature_unit);
    if (entityUnit) return entityUnit;

    const hassUnit = normalizeTempUnit(this._hass?.config?.unit_system?.temperature);
    if (hassUnit) return hassUnit;

    return "C";
  }

  _getStep(stateObj, itemCfg) {
    const rawItemStep =
      itemCfg?.step !== undefined && itemCfg?.step !== null && itemCfg?.step !== ""
        ? Number(itemCfg.step)
        : null;
    const configuredStep =
      rawItemStep !== null && Number.isFinite(rawItemStep) && rawItemStep > 0
        ? rawItemStep
        : this._config?.step;

    const rawEntityStep = Number(stateObj?.attributes?.target_temp_step);
    const entityStep =
      Number.isFinite(rawEntityStep) && rawEntityStep > 0 ? rawEntityStep : null;

    const respectEntityStep =
      itemCfg?.respect_entity_step !== undefined
        ? Boolean(itemCfg.respect_entity_step)
        : Boolean(this._config?.respect_entity_step ?? true);

    if (configuredStep === null) {
      return entityStep ?? 1;
    }

    if (respectEntityStep && entityStep !== null && configuredStep < entityStep) {
      return entityStep;
    }

    return configuredStep;
  }

  _formatTempWithUnit(val, unit) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    const num = Number(val);
    const formatted = Number.isInteger(num) ? `${num}` : `${num.toFixed(1)}`;
    return `${formatted} °${unit}`;
  }

  _adjustTemp(entityId, delta, itemCfg) {
    if (!this._hass) return;
    const stateObj = this._hass.states[entityId];
    if (!stateObj) return;

    const entityUnit =
      normalizeTempUnit(stateObj.attributes.temperature_unit) ||
      normalizeTempUnit(this._hass?.config?.unit_system?.temperature) ||
      "C";
    const displayUnit = this._resolveTempUnit(stateObj, itemCfg);

    const step = this._getStep(stateObj, itemCfg);
    const rawMin = stateObj.attributes.min_temp ?? (entityUnit === "F" ? 50 : 10);
    const rawMax = stateObj.attributes.max_temp ?? (entityUnit === "F" ? 95 : 35);
    const minTemp = convertTempValue(rawMin, entityUnit, displayUnit) ?? rawMin;
    const maxTemp = convertTempValue(rawMax, entityUnit, displayUnit) ?? rawMax;

    const rawBase =
      stateObj.attributes.temperature ??
      stateObj.attributes.target_temp_high ??
      (entityUnit === "F" ? 70 : 21);
    const baseTemp =
      this._pendingTemps.get(entityId) ??
      convertTempValue(rawBase, entityUnit, displayUnit) ??
      rawBase;

    const nextTemp = Math.min(
      maxTemp,
      Math.max(minTemp, roundToStepPrecision(Number(baseTemp) + delta * step, step))
    );

    this._pendingTemps.set(entityId, nextTemp);
    this._updateRow(entityId);

    if (this._pendingTimers.has(entityId)) {
      clearTimeout(this._pendingTimers.get(entityId));
    }

    const timer = setTimeout(() => {
      this._pendingTimers.delete(entityId);
      const targetDisplay = this._pendingTemps.get(entityId);
      this._pendingTemps.delete(entityId);
      if (targetDisplay === undefined) return;

      const converted = convertTempValue(targetDisplay, displayUnit, entityUnit) ?? targetDisplay;
      const targetEntityUnit = roundToStepPrecision(converted, step);

      this._hass.callService("climate", "set_temperature", {
        entity_id: entityId,
        temperature: targetEntityUnit,
      });
    }, 350);

    this._pendingTimers.set(entityId, timer);
  }

  _setHvacMode(entityId, mode) {
    if (!this._hass || !mode) return;
    this._hass.callService("climate", "set_hvac_mode", {
      entity_id: entityId,
      hvac_mode: mode,
    });
  }

  _setFanMode(entityId, fanMode) {
    if (!this._hass || !fanMode) return;
    this._hass.callService("climate", "set_fan_mode", {
      entity_id: entityId,
      fan_mode: fanMode,
    });
  }

  _isExcludedFromBulk(itemCfg, mode) {
    if (itemCfg?.exclude_from_bulk === true || itemCfg?.bulk_ignore === true) {
      return true;
    }
    if (this._config?.bulk_exclude_entities?.has(String(itemCfg?.entity || "").trim())) {
      return true;
    }
    const rawExcluded = itemCfg?.bulk_exclude_modes ?? itemCfg?.exclude_bulk_modes;
    if (Array.isArray(rawExcluded)) {
      const excludedSet = new Set(rawExcluded.map((m) => String(m).toLowerCase()));
      if (excludedSet.has(String(mode || "").toLowerCase())) {
        return true;
      }
    }
    return false;
  }

  _bulkSetMode(mode) {
    if (!this._hass || !this._config) return;
    this._config.entities.forEach((rawItem) => {
      const item = this._entityConfig(rawItem);
      if (this._isExcludedFromBulk(item, mode)) return;
      const stateObj = this._hass.states[item.entity];
      if (!stateObj) return;
      const modes = stateObj.attributes.hvac_modes || [];
      if (modes.includes(mode)) {
        this._setHvacMode(item.entity, mode);
      }
    });
  }

  _sortModes(modes) {
    const rank = (m) => {
      const idx = MODE_ORDER.indexOf(String(m).toLowerCase());
      return idx === -1 ? MODE_ORDER.length : idx;
    };
    return [...modes].sort((a, b) => rank(a) - rank(b));
  }

  _getVisibleModes(modes, currentMode) {
    const hidden = this._config?.hidden_modes;
    const filtered = !hidden || hidden.size === 0
      ? modes
      : modes.filter((m) => {
          const norm = String(m).toLowerCase();
          if (norm === String(currentMode).toLowerCase()) return true;
          return !hidden.has(norm);
        });
    return this._sortModes(filtered);
  }

  _ignoresTempForGlow(mode, itemCfg) {
    const normMode = String(mode || "").toLowerCase();
    if (!normMode || normMode === "off") return false;

    if (Array.isArray(itemCfg?.glow_ignore_temp_modes)) {
      const itemSet = new Set(itemCfg.glow_ignore_temp_modes.map((m) => String(m).toLowerCase()));
      if (itemSet.has(normMode)) return true;
    }

    if (itemCfg?.glow_ignore_temp === true || itemCfg?.always_glow === true) {
      return normMode === "cool" || normMode === "dry";
    }

    return this._config?.glow_ignore_temp_modes?.has(normMode) ?? false;
  }

  _getGlowMode(mode, currentTemp, targetTemp, itemCfg) {
    if (!this._config?.active_glow) return null;
    const normMode = String(mode || "").toLowerCase();
    if (!normMode || normMode === "off") return null;

    if (this._ignoresTempForGlow(normMode, itemCfg)) {
      return normMode;
    }

    const cur = Number(currentTemp);
    const tgt = Number(targetTemp);
    if (!Number.isFinite(cur) || !Number.isFinite(tgt)) return null;

    if (normMode === "heat" && cur < tgt) return "heat";
    if (normMode === "cool" && cur > tgt) return "cool";
    if (normMode === "dry" && cur >= tgt) return "dry";
    return null;
  }

  _applyRowGlow(row, glowMode) {
    row.classList.remove("glow-heat", "glow-cool", "glow-dry", "glow-active");
    row.style.removeProperty("--glow-rgb");
    if (!glowMode) return;

    const meta = this._modeMeta(glowMode);
    const rgb = hexToRgb(meta.glow_color || meta.color) || parseRgbString(meta.glow_color || meta.color);
    if (rgb) {
      row.style.setProperty("--glow-rgb", `${rgb.r}, ${rgb.g}, ${rgb.b}`);
      row.classList.add("glow-active");
    } else if (glowMode === "heat" || glowMode === "cool" || glowMode === "dry") {
      row.classList.add(`glow-${glowMode}`);
    }
  }

  _applyModeCssVars(container) {
    const metaMap = this._config?.mode_meta || HVAC_META;
    for (const [mode, meta] of Object.entries(metaMap)) {
      if (!meta?.color) continue;
      container.style.setProperty(`--clc-color-${mode}`, meta.color);
    }
  }

  _render() {
    if (!this._config) return;
    const cfg = this._config;
    const t = this._t();
    const classes = [
      cfg.compact ? "compact" : "",
      cfg.layout_mode === "row" ? "force-row" : "",
      cfg.layout_mode === "stacked" ? "force-stacked" : "",
    ]
      .filter(Boolean)
      .join(" ");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          container-type: inline-size;
          --clc-scale: 1;
          --clc-font-scale: var(--clc-scale);
          --clc-icon-scale: var(--clc-scale);
          --clc-row-min-h: 34px;
          --clc-glow-intensity: 1;
        }
        ha-card {
          padding: calc(10px * var(--clc-scale)) calc(12px * var(--clc-scale));
          overflow: visible;
          box-sizing: border-box;
          color: var(--primary-text-color);
        }

        /* Dark theme */
        ha-card[data-theme="dark"] {
          --clc-ink: #f3f4f6;
          --clc-muted: #cbd5e1;
          --clc-surface: #1b2028;
          --clc-row-bg: rgba(18, 22, 28, 0.72);
          --clc-row-bg-glow: rgba(18, 22, 28, 0.82);
          --clc-row-border: rgba(255, 255, 255, 0.18);
          --clc-row-accent-off: rgba(158, 158, 158, 0.45);
          --clc-surface-tint: rgba(255, 255, 255, 0.10);
          --clc-temp-bg: rgba(0, 0, 0, 0.45);
          --clc-temp-border: rgba(255, 255, 255, 0.16);
          --clc-fan-bg: rgba(0, 0, 0, 0.45);
          --clc-fan-border: rgba(255, 255, 255, 0.22);
          --clc-bulk-bg: rgba(255, 255, 255, 0.08);
          --clc-bulk-border: rgba(255, 255, 255, 0.18);
          --clc-btn-fg-mix: #ffffff;
          --clc-btn-bg-mix: rgba(18, 22, 28, 0.55);
        }

        /* Light theme */
        ha-card[data-theme="light"] {
          --clc-ink: #0f172a;
          --clc-muted: #334155;
          --clc-surface: #f8fafc;
          --clc-row-bg: rgba(255, 255, 255, 0.76);
          --clc-row-bg-glow: rgba(255, 255, 255, 0.88);
          --clc-row-border: rgba(15, 23, 42, 0.16);
          --clc-row-accent-off: rgba(100, 116, 139, 0.48);
          --clc-surface-tint: rgba(15, 23, 42, 0.08);
          --clc-temp-bg: rgba(255, 255, 255, 0.72);
          --clc-temp-border: rgba(15, 23, 42, 0.16);
          --clc-fan-bg: rgba(255, 255, 255, 0.86);
          --clc-fan-border: rgba(15, 23, 42, 0.22);
          --clc-bulk-bg: rgba(255, 255, 255, 0.68);
          --clc-bulk-border: rgba(15, 23, 42, 0.18);
          --clc-btn-fg-mix: #0f172a;
          --clc-btn-bg-mix: rgba(255, 255, 255, 0.78);
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: calc(6px * var(--clc-scale));
          font-size: calc(1rem * var(--clc-font-scale));
          font-weight: 600;
          padding: 0 2px calc(8px * var(--clc-scale)) 2px;
          color: var(--clc-ink);
        }
        .title-text {
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .bulk-actions {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: calc(4px * var(--clc-scale));
          flex-shrink: 0;
        }
        .bulk-btn {
          height: calc(26px * var(--clc-scale));
          min-width: calc(26px * var(--clc-scale));
          padding: 0 calc(6px * var(--clc-scale));
          border-radius: calc(7px * var(--clc-scale));
          border: 1px solid var(--clc-bulk-border);
          background: var(--clc-bulk-bg);
          color: var(--clc-ink);
          font-size: calc(0.76rem * var(--clc-font-scale));
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
          transition: background-color 0.15s ease, transform 0.1s ease;
        }
        .bulk-btn:hover {
          background: var(--clc-surface-tint);
        }
        .bulk-btn:active {
          transform: scale(0.95);
        }
        .bulk-btn[data-bulk="heat"] {
          border-color: color-mix(in srgb, var(--clc-color-heat, #ff7043) 55%, transparent);
          color: var(--clc-color-heat, #ff7043);
        }
        .bulk-btn[data-bulk="fan_only"] {
          border-color: color-mix(in srgb, var(--clc-color-fan_only, #00c896) 55%, transparent);
          color: var(--clc-color-fan_only, #00c896);
        }
        .bulk-btn[data-bulk="dry"] {
          border-color: color-mix(in srgb, var(--clc-color-dry, #eef073) 55%, transparent);
          color: var(--clc-color-dry, #eef073);
        }
        .bulk-btn[data-bulk="cool"] {
          border-color: color-mix(in srgb, var(--clc-color-cool, #2196f3) 55%, transparent);
          color: var(--clc-color-cool, #2196f3);
        }
        .bulk-btn[data-bulk="off"] {
          border-color: color-mix(in srgb, var(--clc-color-off, #757575) 55%, transparent);
          color: var(--clc-color-off, #757575);
        }
        .bulk-btn ha-icon {
          --mdc-icon-size: calc(14px * var(--clc-icon-scale));
        }
        .rows {
          display: flex;
          flex-direction: column;
          gap: calc(9px * var(--clc-scale));
        }

        /* Default / wide single-row layout */
        .row {
          position: relative;
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(110px, 1fr) auto auto;
          grid-template-areas: "info temp mode";
          align-items: center;
          gap: calc(8px * var(--clc-scale));
          padding: calc(7px * var(--clc-scale)) calc(10px * var(--clc-scale));
          border-radius: calc(12px * var(--clc-scale));
          border: 1px solid var(--clc-row-border);
          background: var(--clc-row-bg);
          box-shadow:
            inset 3px 0 0 var(--row-accent, var(--clc-row-accent-off)),
            0 2px 6px rgba(0, 0, 0, 0.14);
          min-height: var(--clc-row-min-h);
          transition: box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
        }
        .row.no-temp {
          grid-template-columns: minmax(110px, 1fr) auto;
          grid-template-areas: "info mode";
        }
        .compact .row {
          padding: calc(6px * var(--clc-scale)) calc(8px * var(--clc-scale));
          gap: calc(6px * var(--clc-scale));
        }
        .info { grid-area: info; align-self: center; }
        .temp-ctrl { grid-area: temp; justify-self: end; align-self: center; }
        .mode-wrap { grid-area: mode; justify-self: end; align-self: center; }

        /* Stacked (container query <= 519px, unless force-row) */
        @container (max-width: 519px) {
          ha-card:not(.force-row) .row {
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows: auto auto;
            grid-template-areas:
              "info temp"
              "info mode";
            row-gap: calc(6px * var(--clc-scale));
          }
          ha-card:not(.force-row) .row.no-temp {
            grid-template-rows: auto;
            grid-template-areas: "info mode";
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) {
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows: auto auto;
            grid-template-areas:
              "info temp"
              "mode mode";
            row-gap: calc(7px * var(--clc-scale));
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .temp-ctrl {
            gap: calc(1px * var(--clc-scale));
            padding: calc(1px * var(--clc-scale));
            justify-self: end;
            justify-content: flex-end;
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .temp-btn {
            width: calc(22px * var(--clc-scale));
            height: calc(24px * var(--clc-scale));
            font-size: calc(0.95rem * var(--clc-font-scale));
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .target-temp {
            min-width: calc(44px * var(--clc-scale));
            padding: 0 calc(2px * var(--clc-scale));
            font-size: calc(0.78rem * var(--clc-font-scale));
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .mode-wrap {
            justify-self: stretch;
            min-width: 0;
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .mode-buttons {
            display: grid;
            grid-template-columns: repeat(var(--mode-count, 5), minmax(0, 1fr));
            gap: calc(6px * var(--clc-scale));
            width: 100%;
            flex-wrap: nowrap;
          }
          ha-card:not(.force-row) .row.temp-inline:not(.no-temp) .mode-btn {
            width: 100%;
            min-width: 0;
            flex: none;
            height: calc(34px * var(--clc-scale));
            border-radius: calc(9px * var(--clc-scale));
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .mode-wrap {
            justify-self: end;
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .mode-buttons {
            flex-wrap: wrap;
            justify-content: flex-end;
          }
          ha-card:not(.force-row) .fan-select {
            max-width: none;
          }
        }

        /* Very narrow mobile (<= 379px, unless force-row) */
        @container (max-width: 379px) {
          ha-card:not(.force-row) .row:not(.temp-inline) {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto auto auto;
            grid-template-areas:
              "info"
              "temp"
              "mode";
            row-gap: calc(6px * var(--clc-scale));
            padding: calc(7px * var(--clc-scale)) calc(10px * var(--clc-scale));
          }
          ha-card:not(.force-row) .row.no-temp {
            grid-template-rows: auto auto;
            grid-template-areas:
              "info"
              "mode";
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .temp-ctrl {
            justify-self: stretch;
            justify-content: space-between;
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .mode-wrap {
            justify-self: stretch;
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .mode-buttons {
            width: 100%;
            justify-content: space-between;
          }
          ha-card:not(.force-row) .row:not(.temp-inline) .mode-btn {
            flex: 1 1 calc(30px * var(--clc-scale));
          }
        }

        /* Forced stacked */
        ha-card.force-stacked .row {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-rows: auto auto;
          grid-template-areas:
            "info temp"
            "info mode";
          row-gap: calc(6px * var(--clc-scale));
        }
        ha-card.force-stacked .row.no-temp {
          grid-template-rows: auto;
          grid-template-areas: "info mode";
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) {
          grid-template-columns: minmax(0, 1fr) auto;
          grid-template-rows: auto auto;
          grid-template-areas:
            "info temp"
            "mode mode";
          row-gap: calc(7px * var(--clc-scale));
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .temp-ctrl {
          gap: calc(1px * var(--clc-scale));
          padding: calc(1px * var(--clc-scale));
          justify-self: end;
          justify-content: flex-end;
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .temp-btn {
          width: calc(22px * var(--clc-scale));
          height: calc(24px * var(--clc-scale));
          font-size: calc(0.95rem * var(--clc-font-scale));
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .target-temp {
          min-width: calc(44px * var(--clc-scale));
          padding: 0 calc(2px * var(--clc-scale));
          font-size: calc(0.78rem * var(--clc-font-scale));
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .mode-wrap {
          justify-self: stretch;
          min-width: 0;
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .mode-buttons {
          display: grid;
          grid-template-columns: repeat(var(--mode-count, 5), minmax(0, 1fr));
          gap: calc(6px * var(--clc-scale));
          width: 100%;
          flex-wrap: nowrap;
        }
        ha-card.force-stacked .row.temp-inline:not(.no-temp) .mode-btn {
          width: 100%;
          min-width: 0;
          flex: none;
          height: calc(34px * var(--clc-scale));
          border-radius: calc(9px * var(--clc-scale));
        }
        ha-card.force-stacked .info {
          align-self: center;
        }
        ha-card.force-stacked .row:not(.temp-inline) .mode-wrap {
          justify-self: end;
        }
        ha-card.force-stacked .row:not(.temp-inline) .mode-buttons {
          flex-wrap: wrap;
          justify-content: flex-end;
        }
        ha-card.force-stacked .fan-select {
          max-width: none;
        }

        .row.glow-active {
          border-color: rgba(var(--glow-rgb), 0.78);
          background:
            linear-gradient(
              90deg,
              rgba(var(--glow-rgb), calc(0.28 * var(--clc-glow-intensity))) 0%,
              rgba(var(--glow-rgb), calc(0.11 * var(--clc-glow-intensity))) 55%,
              rgba(var(--glow-rgb), calc(0.18 * var(--clc-glow-intensity))) 100%
            ),
            var(--clc-row-bg-glow);
          box-shadow:
            inset 3px 0 0 rgb(var(--glow-rgb)),
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(var(--glow-rgb), 0.30),
            inset 0 0 calc(14px * var(--clc-glow-intensity)) rgba(var(--glow-rgb), 0.20);
        }
        .row.glow-heat {
          border-color: rgba(255, 112, 67, 0.78);
          background:
            linear-gradient(
              90deg,
              rgba(255, 112, 67, calc(0.28 * var(--clc-glow-intensity))) 0%,
              rgba(255, 112, 67, calc(0.11 * var(--clc-glow-intensity))) 55%,
              rgba(255, 112, 67, calc(0.18 * var(--clc-glow-intensity))) 100%
            ),
            var(--clc-row-bg-glow);
          box-shadow:
            inset 3px 0 0 rgb(255, 112, 67),
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(255, 112, 67, 0.30),
            inset 0 0 calc(14px * var(--clc-glow-intensity)) rgba(255, 112, 67, 0.20);
        }
        .row.glow-cool {
          border-color: rgba(33, 150, 243, 0.78);
          background:
            linear-gradient(
              90deg,
              rgba(33, 150, 243, calc(0.28 * var(--clc-glow-intensity))) 0%,
              rgba(33, 150, 243, calc(0.11 * var(--clc-glow-intensity))) 55%,
              rgba(33, 150, 243, calc(0.18 * var(--clc-glow-intensity))) 100%
            ),
            var(--clc-row-bg-glow);
          box-shadow:
            inset 3px 0 0 rgb(33, 150, 243),
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(33, 150, 243, 0.30),
            inset 0 0 calc(14px * var(--clc-glow-intensity)) rgba(33, 150, 243, 0.20);
        }
        .row.glow-dry {
          border-color: rgba(251, 192, 45, 0.78);
          background:
            linear-gradient(
              90deg,
              rgba(251, 192, 45, calc(0.26 * var(--clc-glow-intensity))) 0%,
              rgba(251, 192, 45, calc(0.10 * var(--clc-glow-intensity))) 55%,
              rgba(251, 192, 45, calc(0.17 * var(--clc-glow-intensity))) 100%
            ),
            var(--clc-row-bg-glow);
          box-shadow:
            inset 3px 0 0 rgb(251, 192, 45),
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(251, 192, 45, 0.28),
            inset 0 0 calc(14px * var(--clc-glow-intensity)) rgba(251, 192, 45, 0.20);
        }

        .info {
          display: flex;
          align-items: center;
          align-self: center;
          gap: calc(8px * var(--clc-scale));
          min-width: 0;
          cursor: pointer;
        }
        .icon-wrap {
          width: calc(28px * var(--clc-scale));
          height: calc(28px * var(--clc-scale));
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--clc-surface-tint);
          flex-shrink: 0;
        }
        .icon-wrap ha-icon,
        .mode-btn ha-icon {
          --mdc-icon-size: calc(16px * var(--clc-icon-scale));
        }
        .text {
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-width: 0;
          line-height: 1.15;
        }
        .name {
          font-size: calc(0.9rem * var(--clc-font-scale));
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--clc-ink);
        }
        .sub-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: calc(4px * var(--clc-scale)) calc(6px * var(--clc-scale));
          min-width: 0;
          margin-top: calc(2px * var(--clc-scale));
        }
        .sub {
          font-size: calc(0.74rem * var(--clc-font-scale));
          color: var(--clc-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fan-select {
          height: calc(22px * var(--clc-scale));
          min-width: calc(108px * var(--clc-scale));
          max-width: calc(165px * var(--clc-scale));
          border-radius: calc(6px * var(--clc-scale));
          border: 1px solid var(--clc-fan-border);
          background: var(--clc-fan-bg);
          color: var(--clc-ink);
          font-size: calc(0.72rem * var(--clc-font-scale));
          padding: 0 calc(6px * var(--clc-scale));
          cursor: pointer;
          flex-shrink: 0;
        }
        .temp-ctrl {
          display: inline-flex;
          align-items: center;
          gap: calc(2px * var(--clc-scale));
          background: var(--clc-temp-bg);
          border: 1px solid var(--clc-temp-border);
          border-radius: calc(9px * var(--clc-scale));
          padding: calc(2px * var(--clc-scale));
          transition: opacity 0.2s ease;
        }
        .temp-ctrl.dimmed {
          opacity: 0.62;
        }
        .temp-ctrl.dimmed:hover {
          opacity: 0.95;
        }
        .temp-btn {
          width: calc(28px * var(--clc-scale));
          height: calc(28px * var(--clc-scale));
          border: 0;
          border-radius: calc(6px * var(--clc-scale));
          background: transparent;
          color: var(--clc-ink);
          font-size: calc(1.05rem * var(--clc-font-scale));
          line-height: 1;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .compact .temp-btn {
          width: calc(26px * var(--clc-scale));
          height: calc(26px * var(--clc-scale));
        }
        .temp-btn:hover {
          background: var(--clc-surface-tint);
        }
        .temp-btn:active {
          transform: scale(0.95);
        }
        .target-temp {
          min-width: calc(62px * var(--clc-scale));
          padding: 0 calc(4px * var(--clc-scale));
          text-align: center;
          font-size: calc(0.86rem * var(--clc-font-scale));
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          color: var(--clc-ink);
        }
        .mode-select {
          height: calc(30px * var(--clc-scale));
          border-radius: calc(8px * var(--clc-scale));
          border: 1px solid var(--clc-row-border);
          background: var(--clc-surface);
          color: var(--clc-ink);
          font-size: calc(0.78rem * var(--clc-font-scale));
          padding: 0 calc(6px * var(--clc-scale));
          cursor: pointer;
        }
        .mode-buttons {
          display: inline-flex;
          gap: calc(4px * var(--clc-scale));
        }
        .mode-btn {
          --mode-color: var(--accent-color, #03a9f4);
          width: calc(30px * var(--clc-scale));
          height: calc(30px * var(--clc-scale));
          border-radius: calc(8px * var(--clc-scale));
          border: 1px solid color-mix(in srgb, var(--mode-color) 40%, transparent);
          background: color-mix(in srgb, var(--mode-color) 18%, var(--clc-btn-bg-mix));
          color: color-mix(in srgb, var(--mode-color) 82%, var(--clc-btn-fg-mix));
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.15s ease, transform 0.1s ease;
        }
        .mode-btn:hover {
          background: color-mix(in srgb, var(--mode-color) 30%, var(--clc-btn-bg-mix));
        }
        .mode-btn:active {
          transform: scale(0.95);
        }
        .mode-btn.active {
          background: var(--mode-color);
          border-color: var(--mode-color);
          color: #ffffff;
          box-shadow: 0 0 0 1px color-mix(in srgb, var(--mode-color) 40%, transparent);
        }
        .mode-btn[data-mode="off"] { --mode-color: var(--clc-color-off, #757575); }
        .mode-btn[data-mode="heat"] { --mode-color: var(--clc-color-heat, #ff7043); }
        .mode-btn[data-mode="cool"] { --mode-color: var(--clc-color-cool, #2196f3); }
        .mode-btn[data-mode="fan_only"] { --mode-color: var(--clc-color-fan_only, #00c896); }
        .mode-btn[data-mode="dry"] { --mode-color: var(--clc-color-dry, #eef073); }
        .mode-btn[data-mode="auto"],
        .mode-btn[data-mode="heat_cool"] { --mode-color: var(--clc-color-auto, #43a047); }
      </style>
      <ha-card class="${classes}">
        ${
          cfg.title || cfg.show_bulk_actions
            ? `
          <div class="header">
            <span class="title-text"></span>
            ${
              cfg.show_bulk_actions
                ? `
              <div class="bulk-actions">
                <button type="button" class="bulk-btn" data-bulk="heat"><ha-icon></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="fan_only"><ha-icon></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="dry"><ha-icon></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="cool"><ha-icon></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="off"><ha-icon></ha-icon></button>
              </div>
            `
                : ""
            }
          </div>
        `
            : ""
        }
        <div class="rows"></div>
      </ha-card>
    `;

    this._syncThemeState();

    const cardEl = this.shadowRoot.querySelector("ha-card");
    if (cardEl) this._applyModeCssVars(cardEl);

    if (cfg.title) {
      const titleEl = this.shadowRoot.querySelector(".title-text");
      if (titleEl) titleEl.textContent = cfg.title;
    }

    if (cfg.show_bulk_actions) {
      this.shadowRoot.querySelectorAll(".bulk-btn[data-bulk]").forEach((btn) => {
        const mode = btn.dataset.bulk;
        const meta = this._modeMeta(mode);
        const label =
          this._lang === "hu"
            ? `${t.bulkAllPrefix} ${String(meta.label).toLowerCase()}`
            : `${t.bulkAllPrefix} ${meta.label}`;
        btn.title = label;
        const iconEl = btn.querySelector("ha-icon");
        if (iconEl) iconEl.setAttribute("icon", meta.icon);
        btn.style.setProperty("--mode-color", meta.color);
        btn.addEventListener("click", () => this._bulkSetMode(mode));
      });
    }

    const rowsEl = this.shadowRoot.querySelector(".rows");
    cfg.entities.forEach((rawItem, idx) => {
      const item = this._entityConfig(rawItem);
      const showTemp = this._showTempControl(item);
      const tempInline = showTemp && this._isTempInlineStacked(item);

      const row = document.createElement("div");
      row.className = [
        "row",
        showTemp ? "" : "no-temp",
        tempInline ? "temp-inline" : "",
      ]
        .filter(Boolean)
        .join(" ");
      row.dataset.entity = item.entity;
      row.dataset.index = String(idx);

      row.innerHTML = `
        <div class="info">
          <div class="icon-wrap"><ha-icon></ha-icon></div>
          <div class="text">
            <div class="name"></div>
            <div class="sub-row">
              <div class="sub"></div>
              <div class="fan-wrap"></div>
            </div>
          </div>
        </div>
        ${
          showTemp
            ? `
          <div class="temp-ctrl">
            <button type="button" class="temp-btn dec" aria-label="${t.decrease}">−</button>
            <span class="target-temp">—</span>
            <button type="button" class="temp-btn inc" aria-label="${t.increase}">+</button>
          </div>
        `
            : ""
        }
        <div class="mode-wrap"></div>
      `;

      if (showTemp) {
        row.querySelector(".dec").addEventListener("click", () => this._adjustTemp(item.entity, -1, item));
        row.querySelector(".inc").addEventListener("click", () => this._adjustTemp(item.entity, 1, item));
      }

      row.querySelector(".info").addEventListener("click", () => {
        const ev = new CustomEvent("hass-more-info", {
          bubbles: true,
          composed: true,
          detail: { entityId: item.entity },
        });
        this.dispatchEvent(ev);
      });

      rowsEl.appendChild(row);
    });

    this._updateValues();
    this._scheduleThemeSync();
  }

  _updateValues() {
    if (!this._config || !this._hass) return;
    const rows = this.shadowRoot.querySelectorAll(".row");
    rows.forEach((row) => {
      const entityId = row.dataset.entity;
      const idx = Number(row.dataset.index);
      const itemCfg = this._entityConfig(this._config.entities[idx]);
      this._updateRow(entityId, row, itemCfg);
    });
  }

  _updateRow(entityId, rowEl = null, itemCfg = null) {
    const row =
      rowEl || this.shadowRoot.querySelector(`.row[data-entity="${CSS.escape(entityId)}"]`);
    if (!row || !this._hass) return;

    if (!itemCfg) {
      const idx = Number(row.dataset.index);
      itemCfg = this._entityConfig(this._config.entities[idx]);
    }

    const showTemp = this._showTempControl(itemCfg);
    row.classList.toggle("temp-inline", showTemp && this._isTempInlineStacked(itemCfg));

    const t = this._t();
    const stateObj = this._hass.states[entityId];
    const nameEl = row.querySelector(".name");
    const subEl = row.querySelector(".sub");
    const fanWrapEl = row.querySelector(".fan-wrap");
    const iconEl = row.querySelector(".icon-wrap ha-icon");
    const iconWrapEl = row.querySelector(".icon-wrap");
    const tempCtrlEl = row.querySelector(".temp-ctrl");
    const targetEl = row.querySelector(".target-temp");
    const modeWrapEl = row.querySelector(".mode-wrap");

    if (!stateObj) {
      nameEl.textContent = itemCfg.name || entityId;
      subEl.textContent = t.unavailable;
      if (fanWrapEl) {
        fanWrapEl.dataset.sig = "";
        fanWrapEl.replaceChildren();
      }
      if (targetEl) targetEl.textContent = "—";
      tempCtrlEl?.classList.remove("dimmed");
      row.style.setProperty("--row-accent", "var(--clc-row-accent-off)");
      this._applyRowGlow(row, null);
      return;
    }

    const mode = stateObj.state;
    const meta = this._modeMeta(mode);
    const entityUnit =
      normalizeTempUnit(stateObj.attributes.temperature_unit) ||
      normalizeTempUnit(this._hass?.config?.unit_system?.temperature) ||
      "C";
    const displayUnit = this._resolveTempUnit(stateObj, itemCfg);

    const rawCurrentTemp = stateObj.attributes.current_temperature;
    const currentTemp =
      rawCurrentTemp !== undefined && rawCurrentTemp !== null
        ? convertTempValue(rawCurrentTemp, entityUnit, displayUnit)
        : null;

    const rawTargetTemp =
      stateObj.attributes.temperature ?? stateObj.attributes.target_temp_high;
    const targetTemp =
      this._pendingTemps.get(entityId) ??
      (rawTargetTemp !== undefined && rawTargetTemp !== null
        ? convertTempValue(rawTargetTemp, entityUnit, displayUnit)
        : null);

    const allModes = stateObj.attributes.hvac_modes || [];
    const modes = this._getVisibleModes(allModes, mode);

    nameEl.textContent = itemCfg.name || stateObj.attributes.friendly_name || entityId;
    const parts = [meta.label];
    if (this._config.show_current_temp && currentTemp !== null && Number.isFinite(Number(currentTemp))) {
      const curNum = Number(currentTemp);
      const curFormatted = Number.isInteger(curNum) ? `${curNum}` : `${curNum.toFixed(1)}`;
      parts.push(`${curFormatted} °${displayUnit}`);
    }
    subEl.textContent = parts.join(" · ");

    iconEl.setAttribute("icon", itemCfg.icon || meta.icon);
    iconWrapEl.style.color = mode === "off" ? "var(--clc-muted)" : meta.color;
    if (targetEl) targetEl.textContent = this._formatTempWithUnit(targetTemp, displayUnit);

    row.style.setProperty(
      "--row-accent",
      mode === "off" ? "var(--clc-row-accent-off)" : meta.color
    );

    const shouldDimTemp = this._config.dim_inactive_temp && mode === "off";
    tempCtrlEl?.classList.toggle("dimmed", shouldDimTemp);

    const glowMode = this._getGlowMode(mode, currentTemp, targetTemp, itemCfg);
    this._applyRowGlow(row, glowMode);

    if (fanWrapEl) {
      const fanModes = Array.isArray(stateObj.attributes.fan_modes)
        ? stateObj.attributes.fan_modes
        : [];
      const currentFan = stateObj.attributes.fan_mode;
      const showFan =
        this._config.show_fan_mode &&
        this._config.fan_modes_for.has(String(mode).toLowerCase()) &&
        fanModes.length > 0;

      if (!showFan) {
        if (fanWrapEl.dataset.sig !== "") {
          fanWrapEl.dataset.sig = "";
          fanWrapEl.replaceChildren();
        }
      } else {
        const fanSig = `${this._lang}|${currentFan ?? ""}|${fanModes.join(",")}`;
        if (fanWrapEl.dataset.sig !== fanSig) {
          fanWrapEl.dataset.sig = fanSig;
          const select = document.createElement("select");
          select.className = "fan-select";
          select.title = t.fanTitle;
          fanModes.forEach((fm) => {
            const fMeta = this._fanMeta(fm);
            const opt = document.createElement("option");
            opt.value = fm;
            opt.textContent = fMeta.label || fMeta.short || fm;
            if (fm === currentFan) opt.selected = true;
            select.appendChild(opt);
          });
          select.addEventListener("click", (e) => e.stopPropagation());
          select.addEventListener("change", (e) => {
            e.stopPropagation();
            this._setFanMode(entityId, e.target.value);
          });
          fanWrapEl.replaceChildren(select);
        }
      }
    }

    const signature = `${this._lang}|${this._config.mode_control}|${mode}|${modes.join(",")}`;
    if (modeWrapEl.dataset.sig === signature) return;
    modeWrapEl.dataset.sig = signature;

    if (this._config.mode_control === "buttons") {
      const box = document.createElement("div");
      box.className = "mode-buttons";
      box.style.setProperty("--mode-count", String(Math.max(1, modes.length)));
      modes.forEach((m) => {
        const mMeta = this._modeMeta(m);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.mode = m;
        btn.className = `mode-btn ${m === mode ? "active" : ""}`;
        btn.title = mMeta.label;
        btn.style.setProperty("--mode-color", mMeta.color);
        const icon = document.createElement("ha-icon");
        icon.setAttribute("icon", mMeta.icon);
        btn.appendChild(icon);
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this._setHvacMode(entityId, m);
        });
        box.appendChild(btn);
      });
      modeWrapEl.replaceChildren(box);
    } else {
      const select = document.createElement("select");
      select.className = "mode-select";
      modes.forEach((m) => {
        const mMeta = this._modeMeta(m);
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = mMeta.label;
        if (m === mode) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("click", (e) => e.stopPropagation());
      select.addEventListener("change", (e) => this._setHvacMode(entityId, e.target.value));
      modeWrapEl.replaceChildren(select);
    }
  }
}

customElements.define("climate-list-card", ClimateListCard);

window.customCards = window.customCards || [];
const initialLang = resolveLang(null);
window.customCards.push({
  type: "climate-list-card",
  name: "Climate List Card",
  description: I18N[initialLang].cardDescription,
});