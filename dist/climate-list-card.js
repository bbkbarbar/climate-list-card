const HVAC_META = {
  off: { label: "Ki", icon: "mdi:power", color: "#757575" },
  heat: { label: "Fűtés", icon: "mdi:fire", color: "#ff7043" },
  cool: { label: "Hűtés", icon: "mdi:snowflake", color: "#29b6f6" },
  fan_only: { label: "Ventilátor", icon: "mdi:fan", color: "#00acc1" },
  dry: { label: "Párátlanítás", icon: "mdi:water-percent", color: "#d4a373" },
  auto: { label: "Auto", icon: "mdi:thermostat-auto", color: "#43a047" },
  heat_cool: { label: "Auto", icon: "mdi:thermostat-auto", color: "#43a047" },
};

const MODE_ORDER = ["heat", "fan_only", "dry", "cool", "off", "auto", "heat_cool"];

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

class ClimateListCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._pendingTemps = new Map();
    this._pendingTimers = new Map();
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.entities) || config.entities.length === 0) {
      throw new Error("Add meg a 'entities' listát legalább egy climate entitással.");
    }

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

    const rowsOffset =
      config.rows_offset !== undefined && Number.isFinite(Number(config.rows_offset))
        ? Number(config.rows_offset)
        : 0;

    this._config = {
      title: config.title ?? "Klímák",
      entities: config.entities.map((item) =>
        typeof item === "string" ? { entity: item } : item
      ),
      show_current_temp: config.show_current_temp ?? true,
      compact: config.compact ?? true,
      active_glow: config.active_glow ?? true,
      glow_intensity: glowIntensity,
      dim_inactive_temp: config.dim_inactive_temp ?? true,
      show_bulk_actions: config.show_bulk_actions ?? true,
      mode_control: config.mode_control ?? "select", // "select" | "buttons"
      hidden_modes: hiddenModes,
      step: config.step !== undefined ? Number(config.step) : 1,
      rows_offset: rowsOffset,
      scale,
      font_scale: fontScale,
      icon_scale: iconScale,
      row_height: rowHeight,
    };

    this._applyHostScale();
    this._render();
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
    this._hass = hass;
    this._updateValues();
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
    const rows = Math.max(1, count + (hasTitle ? 1 : 0) + (Number.isFinite(offset) ? offset : 0));

    return {
      columns: "full",
      rows,
      min_rows: 1,
    };
  }

  _entityConfig(item) {
    return typeof item === "string" ? { entity: item } : item;
  }

  _getStep(stateObj, itemCfg) {
    const rawStep = itemCfg.step ?? this._config.step ?? 1;
    const numStep = Number(rawStep);
    return Number.isFinite(numStep) && numStep > 0 ? numStep : 1;
  }

  _formatTemp(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    const num = Number(val);
    return Number.isInteger(num) ? `${num}°` : `${num.toFixed(1)}°`;
  }

  _adjustTemp(entityId, delta, itemCfg) {
    if (!this._hass) return;
    const stateObj = this._hass.states[entityId];
    if (!stateObj) return;

    const step = this._getStep(stateObj, itemCfg);
    const minTemp = Number(stateObj.attributes.min_temp ?? 10);
    const maxTemp = Number(stateObj.attributes.max_temp ?? 35);
    const baseTemp =
      this._pendingTemps.get(entityId) ??
      stateObj.attributes.temperature ??
      stateObj.attributes.target_temp_high ??
      21;

    const nextTemp = Math.min(
      maxTemp,
      Math.max(minTemp, Math.round((Number(baseTemp) + delta * step) * 10) / 10)
    );

    this._pendingTemps.set(entityId, nextTemp);
    this._updateRow(entityId);

    if (this._pendingTimers.has(entityId)) {
      clearTimeout(this._pendingTimers.get(entityId));
    }

    const timer = setTimeout(() => {
      this._pendingTimers.delete(entityId);
      const targetToSend = this._pendingTemps.get(entityId);
      this._pendingTemps.delete(entityId);
      if (targetToSend === undefined) return;

      this._hass.callService("climate", "set_temperature", {
        entity_id: entityId,
        temperature: targetToSend,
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

  _bulkSetMode(mode) {
    if (!this._hass || !this._config) return;
    this._config.entities.forEach((rawItem) => {
      const item = this._entityConfig(rawItem);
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

  _getGlowMode(mode, currentTemp, targetTemp) {
    if (!this._config?.active_glow) return null;
    const cur = Number(currentTemp);
    const tgt = Number(targetTemp);
    if (!Number.isFinite(cur) || !Number.isFinite(tgt)) return null;

    if (mode === "heat" && cur < tgt) return "heat";
    if (mode === "cool" && cur > tgt) return "cool";
    if (mode === "dry" && cur >= tgt) return "dry";
    return null;
  }

  _render() {
    if (!this._config) return;
    const cfg = this._config;
    const compactClass = cfg.compact ? "compact" : "";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --clc-scale: 1;
          --clc-font-scale: var(--clc-scale);
          --clc-icon-scale: var(--clc-scale);
          --clc-row-min-h: 34px;
          --clc-glow-intensity: 1;
        }
        ha-card {
          padding: calc(10px * var(--clc-scale)) calc(12px * var(--clc-scale));
          overflow: visible;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: calc(8px * var(--clc-scale));
          font-size: calc(1rem * var(--clc-font-scale));
          font-weight: 600;
          padding: 0 2px calc(8px * var(--clc-scale)) 2px;
          color: var(--primary-text-color);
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
          gap: calc(4px * var(--clc-scale));
          flex-shrink: 0;
        }
        .bulk-btn {
          height: calc(26px * var(--clc-scale));
          min-width: calc(26px * var(--clc-scale));
          padding: 0 calc(6px * var(--clc-scale));
          border-radius: calc(7px * var(--clc-scale));
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(255, 255, 255, 0.06);
          color: var(--primary-text-color);
          font-size: calc(0.76rem * var(--clc-font-scale));
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 2px;
          transition: background-color 0.15s ease, transform 0.1s ease;
        }
        .bulk-btn:hover {
          background: rgba(255, 255, 255, 0.14);
        }
        .bulk-btn:active {
          transform: scale(0.95);
        }
        .bulk-btn[data-bulk="heat"] {
          border-color: rgba(255, 112, 67, 0.45);
          color: #ff9e80;
        }
        .bulk-btn[data-bulk="fan_only"] {
          border-color: rgba(0, 172, 193, 0.48);
          color: #80deea;
        }
        .bulk-btn[data-bulk="dry"] {
          border-color: rgba(212, 163, 115, 0.5);
          color: #ebd0b0;
        }
        .bulk-btn[data-bulk="cool"] {
          border-color: rgba(41, 182, 246, 0.45);
          color: #81d4fa;
        }
        .bulk-btn[data-bulk="off"] {
          border-color: rgba(158, 158, 158, 0.4);
          color: #cfd8dc;
        }
        .bulk-btn ha-icon {
          --mdc-icon-size: calc(14px * var(--clc-icon-scale));
        }
        .rows {
          display: flex;
          flex-direction: column;
          gap: calc(6px * var(--clc-scale));
        }
        .row {
          position: relative;
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(110px, 1fr) auto auto;
          align-items: center;
          gap: calc(8px * var(--clc-scale));
          padding: calc(5px * var(--clc-scale)) calc(8px * var(--clc-scale));
          border-radius: calc(10px * var(--clc-scale));
          border: 1px solid transparent;
          background: rgba(255, 255, 255, 0.04);
          min-height: var(--clc-row-min-h);
          transition: box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
        }
        .compact .row {
          padding: calc(3px * var(--clc-scale)) calc(6px * var(--clc-scale));
          gap: calc(6px * var(--clc-scale));
        }
        .row.glow-heat {
          border-color: rgba(255, 112, 67, 0.65);
          background:
            linear-gradient(
              90deg,
              rgba(255, 112, 67, calc(0.26 * var(--clc-glow-intensity))) 0%,
              rgba(255, 112, 67, calc(0.11 * var(--clc-glow-intensity))) 55%,
              rgba(255, 112, 67, calc(0.18 * var(--clc-glow-intensity))) 100%
            ),
            rgba(255, 112, 67, 0.08);
          box-shadow:
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(255, 112, 67, 0.35),
            inset 0 0 calc(16px * var(--clc-glow-intensity)) rgba(255, 112, 67, 0.28),
            inset 0 1px 0 rgba(255, 160, 122, 0.35);
        }
        .row.glow-cool {
          border-color: rgba(41, 182, 246, 0.65);
          background:
            linear-gradient(
              90deg,
              rgba(41, 182, 246, calc(0.26 * var(--clc-glow-intensity))) 0%,
              rgba(41, 182, 246, calc(0.11 * var(--clc-glow-intensity))) 55%,
              rgba(41, 182, 246, calc(0.18 * var(--clc-glow-intensity))) 100%
            ),
            rgba(41, 182, 246, 0.08);
          box-shadow:
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(41, 182, 246, 0.35),
            inset 0 0 calc(16px * var(--clc-glow-intensity)) rgba(41, 182, 246, 0.28),
            inset 0 1px 0 rgba(130, 215, 255, 0.35);
        }
        .row.glow-dry {
          border-color: rgba(251, 192, 45, 0.65);
          background:
            linear-gradient(
              90deg,
              rgba(251, 192, 45, calc(0.25 * var(--clc-glow-intensity))) 0%,
              rgba(251, 192, 45, calc(0.10 * var(--clc-glow-intensity))) 55%,
              rgba(251, 192, 45, calc(0.17 * var(--clc-glow-intensity))) 100%
            ),
            rgba(251, 192, 45, 0.08);
          box-shadow:
            0 0 calc(12px * var(--clc-glow-intensity)) rgba(251, 192, 45, 0.34),
            inset 0 0 calc(16px * var(--clc-glow-intensity)) rgba(251, 192, 45, 0.26),
            inset 0 1px 0 rgba(255, 236, 153, 0.35);
        }
        .info {
          display: flex;
          align-items: center;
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
          background: rgba(255, 255, 255, 0.08);
          flex-shrink: 0;
        }
        .icon-wrap ha-icon,
        .mode-btn ha-icon {
          --mdc-icon-size: calc(16px * var(--clc-icon-scale));
        }
        .text {
          min-width: 0;
          line-height: 1.15;
        }
        .name {
          font-size: calc(0.9rem * var(--clc-font-scale));
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--primary-text-color);
        }
        .sub {
          font-size: calc(0.74rem * var(--clc-font-scale));
          color: var(--secondary-text-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .temp-ctrl {
          display: inline-flex;
          align-items: center;
          gap: calc(2px * var(--clc-scale));
          background: rgba(0, 0, 0, 0.22);
          border-radius: calc(8px * var(--clc-scale));
          padding: calc(2px * var(--clc-scale));
          transition: opacity 0.2s ease;
        }
        .temp-ctrl.dimmed {
          opacity: 0.45;
        }
        .temp-ctrl.dimmed:hover {
          opacity: 0.85;
        }
        .temp-btn {
          width: calc(28px * var(--clc-scale));
          height: calc(28px * var(--clc-scale));
          border: 0;
          border-radius: calc(6px * var(--clc-scale));
          background: transparent;
          color: var(--primary-text-color);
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
          background: rgba(255, 255, 255, 0.12);
        }
        .temp-btn:active {
          transform: scale(0.95);
        }
        .target-temp {
          min-width: calc(42px * var(--clc-scale));
          text-align: center;
          font-size: calc(0.88rem * var(--clc-font-scale));
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          color: var(--primary-text-color);
        }
        .mode-select {
          height: calc(30px * var(--clc-scale));
          border-radius: calc(8px * var(--clc-scale));
          border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.16));
          background: var(--card-background-color, #1c1c1c);
          color: var(--primary-text-color);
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
          border: 1px solid color-mix(in srgb, var(--mode-color) 35%, transparent);
          background: color-mix(in srgb, var(--mode-color) 16%, transparent);
          color: color-mix(in srgb, var(--mode-color) 85%, #ffffff);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background-color 0.15s ease, transform 0.1s ease;
        }
        .mode-btn:hover {
          background: color-mix(in srgb, var(--mode-color) 28%, transparent);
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
        .mode-btn[data-mode="off"] { --mode-color: #757575; }
        .mode-btn[data-mode="heat"] { --mode-color: #ff7043; }
        .mode-btn[data-mode="cool"] { --mode-color: #29b6f6; }
        .mode-btn[data-mode="fan_only"] { --mode-color: #00acc1; }
        .mode-btn[data-mode="dry"] { --mode-color: #d4a373; }
        .mode-btn[data-mode="auto"],
        .mode-btn[data-mode="heat_cool"] { --mode-color: #43a047; }
      </style>
      <ha-card class="${compactClass}">
        ${
          cfg.title || cfg.show_bulk_actions
            ? `
          <div class="header">
            <span class="title-text"></span>
            ${
              cfg.show_bulk_actions
                ? `
              <div class="bulk-actions">
                <button type="button" class="bulk-btn" data-bulk="heat" title="Összes fűtés"><ha-icon icon="mdi:fire"></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="fan_only" title="Összes ventilátor"><ha-icon icon="mdi:fan"></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="dry" title="Összes párátlanítás"><ha-icon icon="mdi:water-percent"></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="cool" title="Összes hűtés"><ha-icon icon="mdi:snowflake"></ha-icon></button>
                <button type="button" class="bulk-btn" data-bulk="off" title="Összes kikapcsolása"><ha-icon icon="mdi:power"></ha-icon></button>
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

    if (cfg.title) {
      const titleEl = this.shadowRoot.querySelector(".title-text");
      if (titleEl) titleEl.textContent = cfg.title;
    }

    if (cfg.show_bulk_actions) {
      this.shadowRoot.querySelectorAll(".bulk-btn[data-bulk]").forEach((btn) => {
        btn.addEventListener("click", () => this._bulkSetMode(btn.dataset.bulk));
      });
    }

    const rowsEl = this.shadowRoot.querySelector(".rows");
    cfg.entities.forEach((rawItem, idx) => {
      const item = this._entityConfig(rawItem);
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.entity = item.entity;
      row.dataset.index = String(idx);

      row.innerHTML = `
        <div class="info">
          <div class="icon-wrap"><ha-icon></ha-icon></div>
          <div class="text">
            <div class="name"></div>
            <div class="sub"></div>
          </div>
        </div>
        <div class="temp-ctrl">
          <button type="button" class="temp-btn dec" aria-label="Csökkentés">−</button>
          <span class="target-temp">—</span>
          <button type="button" class="temp-btn inc" aria-label="Növelés">+</button>
        </div>
        <div class="mode-wrap"></div>
      `;

      row.querySelector(".dec").addEventListener("click", () => this._adjustTemp(item.entity, -1, item));
      row.querySelector(".inc").addEventListener("click", () => this._adjustTemp(item.entity, 1, item));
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

    const stateObj = this._hass.states[entityId];
    const nameEl = row.querySelector(".name");
    const subEl = row.querySelector(".sub");
    const iconEl = row.querySelector(".icon-wrap ha-icon");
    const iconWrapEl = row.querySelector(".icon-wrap");
    const tempCtrlEl = row.querySelector(".temp-ctrl");
    const targetEl = row.querySelector(".target-temp");
    const modeWrapEl = row.querySelector(".mode-wrap");

    if (!stateObj) {
      nameEl.textContent = itemCfg.name || entityId;
      subEl.textContent = "Nem elérhető";
      targetEl.textContent = "—";
      tempCtrlEl?.classList.remove("dimmed");
      row.classList.remove("glow-heat", "glow-cool", "glow-dry");
      return;
    }

    const mode = stateObj.state;
    const meta = HVAC_META[mode] || { label: mode, icon: "mdi:thermostat", color: "#9e9e9e" };
    const currentTemp = stateObj.attributes.current_temperature;
    const targetTemp =
      this._pendingTemps.get(entityId) ??
      stateObj.attributes.temperature ??
      stateObj.attributes.target_temp_high;
    const allModes = stateObj.attributes.hvac_modes || [];
    const modes = this._getVisibleModes(allModes, mode);

    nameEl.textContent = itemCfg.name || stateObj.attributes.friendly_name || entityId;
    const parts = [meta.label];
    if (this._config.show_current_temp && currentTemp !== undefined && currentTemp !== null) {
      parts.push(`${currentTemp} °C`);
    }
    subEl.textContent = parts.join(" · ");

    iconEl.setAttribute("icon", itemCfg.icon || meta.icon);
    iconWrapEl.style.color = mode === "off" ? "var(--secondary-text-color)" : meta.color;
    targetEl.textContent = this._formatTemp(targetTemp);

    const shouldDimTemp = this._config.dim_inactive_temp && mode === "off";
    tempCtrlEl?.classList.toggle("dimmed", shouldDimTemp);

    const glowMode = this._getGlowMode(mode, currentTemp, targetTemp);
    row.classList.toggle("glow-heat", glowMode === "heat");
    row.classList.toggle("glow-cool", glowMode === "cool");
    row.classList.toggle("glow-dry", glowMode === "dry");

    const signature = `${this._config.mode_control}|${mode}|${modes.join(",")}`;
    if (modeWrapEl.dataset.sig === signature) return;
    modeWrapEl.dataset.sig = signature;

    if (this._config.mode_control === "buttons") {
      const box = document.createElement("div");
      box.className = "mode-buttons";
      modes.forEach((m) => {
        const mMeta = HVAC_META[m] || { label: m, icon: "mdi:thermostat" };
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.mode = m;
        btn.className = `mode-btn ${m === mode ? "active" : ""}`;
        btn.title = mMeta.label;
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
        const mMeta = HVAC_META[m] || { label: m };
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
window.customCards.push({
  type: "climate-list-card",
  name: "Climate List Card",
  description: "Kompakt, tetszőleges számú klíma-entitást kezelő kártya.",
});