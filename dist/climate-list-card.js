const HVAC_META = {
  heat: { label: "Fűtés", icon: "mdi:fire", color: "#ff7043" },
  cool: { label: "Hűtés", icon: "mdi:snowflake", color: "#29b6f6" },
  heat_cool: { label: "Auto", icon: "mdi:thermostat-auto", color: "#ab47bc" },
  auto: { label: "Auto", icon: "mdi:thermostat-auto", color: "#ab47bc" },
  dry: { label: "Párátlanítás", icon: "mdi:water-percent", color: "#26a69a" },
  fan_only: { label: "Ventilátor", icon: "mdi:fan", color: "#78909c" },
  off: { label: "Ki", icon: "mdi:power", color: "#757575" },
};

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

    this._config = {
      title: config.title ?? "Klímák",
      entities: config.entities.map((item) =>
        typeof item === "string" ? { entity: item } : item
      ),
      show_current_temp: config.show_current_temp ?? true,
      compact: config.compact ?? true,
      mode_control: config.mode_control ?? "select", // "select" | "buttons"
      step: config.step,
    };

    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateValues();
  }

  getCardSize() {
    const count = this._config?.entities?.length ?? 1;
    const rowHeight = this._config?.compact ? 0.85 : 1.1;
    return Math.max(1, Math.ceil(count * rowHeight + 0.6));
  }

  getGridOptions() {
    const count = this._config?.entities?.length ?? 1;
    const rows = Math.max(2, count + (this._config?.title ? 1 : 0));
    return {
      rows,
      min_rows: rows,
      columns: "full",
      min_columns: 6,
    };
  }

  _entityConfig(item) {
    return typeof item === "string" ? { entity: item } : item;
  }

  _getStep(stateObj, itemCfg) {
    return (
      itemCfg.step ??
      this._config.step ??
      stateObj?.attributes?.target_temp_step ??
      0.5
    );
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
    const minTemp = stateObj.attributes.min_temp ?? 10;
    const maxTemp = stateObj.attributes.max_temp ?? 35;
    const currentTarget =
      this._pendingTemps.get(entityId) ??
      stateObj.attributes.temperature ??
      stateObj.attributes.target_temp_high ??
      21;

    const nextTemp = Math.min(
      maxTemp,
      Math.max(minTemp, Math.round((currentTarget + delta * step) * 10) / 10)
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

  _render() {
    if (!this._config) return;
    const compactClass = this._config.compact ? "compact" : "";

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
        }
        ha-card {
          padding: 10px 12px;
          overflow: hidden;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 1rem;
          font-weight: 600;
          padding: 0 2px 8px 2px;
          color: var(--primary-text-color);
        }
        .rows {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .row {
          display: grid;
          grid-template-columns: minmax(110px, 1fr) auto auto;
          align-items: center;
          gap: 8px;
          padding: 5px 8px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.04);
          min-height: 40px;
        }
        .compact .row {
          padding: 3px 6px;
          min-height: 34px;
          gap: 6px;
        }
        .info {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .icon-wrap {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.08);
          flex-shrink: 0;
        }
        .icon-wrap ha-icon {
          --mdc-icon-size: 16px;
        }
        .text {
          min-width: 0;
          line-height: 1.15;
        }
        .name {
          font-size: 0.9rem;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: var(--primary-text-color);
        }
        .sub {
          font-size: 0.74rem;
          color: var(--secondary-text-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .temp-ctrl {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          background: rgba(0, 0, 0, 0.22);
          border-radius: 8px;
          padding: 2px;
        }
        .temp-btn {
          width: 28px;
          height: 28px;
          border: 0;
          border-radius: 6px;
          background: transparent;
          color: var(--primary-text-color);
          font-size: 1.05rem;
          line-height: 1;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .compact .temp-btn {
          width: 26px;
          height: 26px;
        }
        .temp-btn:hover {
          background: rgba(255, 255, 255, 0.12);
        }
        .temp-btn:active {
          transform: scale(0.95);
        }
        .target-temp {
          min-width: 42px;
          text-align: center;
          font-size: 0.88rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          color: var(--primary-text-color);
        }
        .mode-select {
          height: 30px;
          border-radius: 8px;
          border: 1px solid var(--divider-color, rgba(255,255,255,0.16));
          background: var(--card-background-color, #1c1c1c);
          color: var(--primary-text-color);
          font-size: 0.78rem;
          padding: 0 6px;
          cursor: pointer;
        }
        .mode-buttons {
          display: inline-flex;
          gap: 2px;
        }
        .mode-btn {
          width: 28px;
          height: 28px;
          border-radius: 7px;
          border: 0;
          background: rgba(255, 255, 255, 0.06);
          color: var(--secondary-text-color);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .mode-btn.active {
          background: var(--accent-color, #03a9f4);
          color: #fff;
        }
        .mode-btn ha-icon {
          --mdc-icon-size: 16px;
        }
      </style>
      <ha-card class="${compactClass}">
        ${this._config.title ? `<div class="header"><span>${this._config.title}</span></div>` : ""}
        <div class="rows"></div>
      </ha-card>
    `;

    const rowsEl = this.shadowRoot.querySelector(".rows");
    this._config.entities.forEach((rawItem, idx) => {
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
    const targetEl = row.querySelector(".target-temp");
    const modeWrapEl = row.querySelector(".mode-wrap");

    if (!stateObj) {
      nameEl.textContent = itemCfg.name || entityId;
      subEl.textContent = "Nem elérhető";
      targetEl.textContent = "—";
      return;
    }

    const mode = stateObj.state;
    const meta = HVAC_META[mode] || { label: mode, icon: "mdi:thermostat", color: "#9e9e9e" };
    const currentTemp = stateObj.attributes.current_temperature;
    const targetTemp =
      this._pendingTemps.get(entityId) ??
      stateObj.attributes.temperature ??
      stateObj.attributes.target_temp_high;
    const modes = stateObj.attributes.hvac_modes || [];

    nameEl.textContent = itemCfg.name || stateObj.attributes.friendly_name || entityId;
    const parts = [meta.label];
    if (this._config.show_current_temp && currentTemp !== undefined && currentTemp !== null) {
      parts.push(`${currentTemp} °C`);
    }
    subEl.textContent = parts.join(" · ");

    iconEl.setAttribute("icon", itemCfg.icon || meta.icon);
    iconWrapEl.style.color = mode === "off" ? "var(--secondary-text-color)" : meta.color;
    targetEl.textContent = this._formatTemp(targetTemp);

    if (this._config.mode_control === "buttons") {
      const signature = `${mode}|${modes.join(",")}`;
      if (modeWrapEl.dataset.sig !== signature) {
        modeWrapEl.dataset.sig = signature;
        modeWrapEl.innerHTML = `<div class="mode-buttons"></div>`;
        const box = modeWrapEl.querySelector(".mode-buttons");
        modes.forEach((m) => {
          const mMeta = HVAC_META[m] || { label: m, icon: "mdi:thermostat" };
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `mode-btn ${m === mode ? "active" : ""}`;
          btn.title = mMeta.label;
          btn.innerHTML = `<ha-icon icon="${mMeta.icon}"></ha-icon>`;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            this._setHvacMode(entityId, m);
          });
          box.appendChild(btn);
        });
      }
    } else {
      const signature = `${mode}|${modes.join(",")}`;
      if (modeWrapEl.dataset.sig !== signature) {
        modeWrapEl.dataset.sig = signature;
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
}

customElements.define("climate-list-card", ClimateListCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "climate-list-card",
  name: "Climate List Card",
  description: "Kompakt, tetszőleges számú klímaentitást kezelő kártya.",
});