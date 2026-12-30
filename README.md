# Climate List Card

Kompakt, egyetlen `ha-card` keretbe rendezett **Home Assistant Lovelace** kártya tetszőleges számú `climate` (split-klíma / termosztát) entitás kezeléséhez. Kiváltja az egymásra pakolt, különálló `climate` kártyákat, így csökkenti a felesleges függőleges hézagokat és a rácsos elrendezésekben fellépő széthúzódást.

## Főbb funkciók

- **Egykártyás, kompakt lista:** tetszőleges számú `climate` entitás egyetlen kártyán belül, szobánkénti `more-info` megnyitással (a név/ikon blokkra kattintva).
- **Célhőmérséklet-állítás (`−` / `+`):** azonnali UI-visszajelzéssel és 350 ms-os debounce-olt `climate.set_temperature` hívással.
- **Üzemmódváltás (`hvac_modes`):** választható legördülő (`select`) vagy színezett ikon-gombok (`buttons`) formájában.
- **Módok elrejtése:** felesleges módok (pl. `auto`, `heat_cool`) kiszűrése a gombok/lista közül (az aktuális mód biztonsági okból mindig látható marad).
- **Skálázható méretezés:** külön `scale`, `font_scale`, `icon_scale` és `row_height` paraméterek.
- **Aktív fűtés/hűtés belső + külső ragyogás:** narancssárga fény, ha a klíma `heat` módban van és a mért hőmérséklet alacsonyabb a célhőmérsékletnél; kékes fény, ha `cool` módban van és a mért hőmérséklet magasabb a célhőmérsékletnél.

## Témakövető responsive kinézet

| Téma / Nézet | Keskeny | Széles |
| :--- | :---: | :---: |
| **Sötét téma** | ![Sötét téma, keskeny](images/Dark_theme_narrow.png) | ![Sötét téma, széles](images/Dark_theme_wide.png) |
| **Világos téma** | ![Világos téma, keskeny](images/Light_theme_narrow.png) | ![Világos téma, széles](images/Light_theme_wide.png) |

## Telepítés (HACS)

1. HACS → **Frontend** (vagy *Dashboard elements*) → **Custom repositories**.
2. Add meg a GitHub repó URL-jét, típusnak válaszd a **Dashboard** lehetőséget.
3. Töltsd le a kártyát, majd frissíts teljes cache-ürítéssel (`Ctrl+F5` / Companion app cache törlése).
4. Ellenőrizd a *Dashboards → Resources* menüben, hogy szerepel-e a modul:
   - `/hacsfiles/climate-list-card/climate-list-card.js` (`JavaScript module`)

## YAML opciók

| Opció | Típus | Alapértelmezett | Leírás |
| :--- | :--- | :--- | :--- |
| `type` | `string` | **kötelező** | Mindig `custom:climate-list-card`. |
| `entities` | `list` | **kötelező** | `climate.*` entitások listája (stringként vagy `{ entity, name, icon, step }` objektumként). |
| `title` | `string` | `"Klímák"` | A kártya fejlécében megjelenő cím (`""` vagy `false`-szerű üres érték esetén elhagyható). |
| `compact` | `boolean` | `true` | Kompaktabb sormagasság és belső térköz. |
| `show_current_temp` | `boolean` | `true` | Megjeleníti az aktuális (mért) hőmérsékletet az állapot-sorban. |
| `mode_control` | `string` | `"select"` | Üzemmód-választó típusa: `"select"` (legördülő) vagy `"buttons"` (színezett ikon-gombok). |
| `hidden_modes` | `list` | `[]` | Elrejtendő `hvac_mode` értékek listája (pl. `auto`, `heat_cool`, `dry`). |
| `exclude_modes` | `list` | `[]` | A `hidden_modes` aliasként működő alternatív neve (összevonásra kerül vele). |
| `step` | `number` | entitás / `0.5` | Hőmérséklet-lépésköz a `−` / `+` gombokhoz (pl. `0.5` vagy `1`). |
| `scale` | `number` | `1` | Globális méretezési szorzó (`0.7`–`3.0`). |
| `font_scale` | `number` | `scale` | Külön szövegméret-szorzó (`0.7`–`3.0`). |
| `icon_scale` | `number` | `scale` | Külön ikonméret-szorzó (`0.7`–`3.0`). |
| `row_height` | `number` | `null` | Fix minimum sormagasság pixelben (`28`–`200`), felülírja a `scale` alapú sormagasságot. |
| `active_glow` | `boolean` | `true` | Bekapcsolja a sor belső/külső ragyogását aktív fűtés (`heat`) vagy hűtés (`cool`) esetén. |
| `glow_intensity` | `number` | `1` | A ragyogás erőssége (`0.2`–`2.5`). |
| `hvac_modes` | `object` | beépített | Egyedi mód-címkék (`label`), ikonok (`icon`), színek (`color`) és opcionális ragyogási szín (`glow_color`) felülírása módonként. |
| `modes` | `object` | `{}` | A `hvac_modes` aliasként működő alternatív neve. |

### Entitás-szintű mezők (`entities` elemein belül)

| Kulcs | Típus | Leírás |
| :--- | :--- | :--- |
| `entity` | `string` | **kötelező** — A `climate.*` entitás azonosítója. |
| `name` | `string` | Egyedi megjelenített név (felülírja a `friendly_name` értéket). |
| `icon` | `string` | Egyedi `mdi:` ikon felülírása. |
| `step` | `number` | Csak erre az entitásra érvényes lépésköz. |

## Egyszerű példa (4 klíma, extrák nélkül)

```yaml
type: custom:climate-list-card
grid_options:                    
  rows: auto                      # JAVASOLT a túl nagy alsó padding elkerüléséhez
  columns: full                   # JAVASOLT a túl nagy alsó padding elkerüléséhez
entities:
  - climate.klima_nappali
  - climate.klima_hatso_szoba
  - climate.klima_haloszoba
  - climate.klima_gyerekszoba
```

## Teljes példa (minden opció bemutatva, alternatívák kikommentelve)

```yaml
type: custom:climate-list-card
title: Klímák                    # alternatíva: "" (cím elrejtése)
compact: true                    # alternatíva: false (szellősebb sorok)
show_current_temp: true          # alternatíva: false (csak az aktuális mód látszik)
mode_control: buttons            # alternatíva: select (legördülő menü)
grid_options:                    
  rows: auto                     # JAVASOLT a túl nagy alsó padding elkerüléséhez
  columns: full  				      # JAVASOLT a túl nagy alsó padding elkerüléséhez
hidden_modes:                    # alternatíva: exclude_modes (ugyanazt a szűrést végzi)
  - auto
  - heat_cool
  # - dry
  # - fan_only
hvac_modes:                      # alternatíva: modes (ugyanazt a felülírást végzi)
  heat:
    label: Fűtés
    icon: mdi:fire
    color: "#ff7043"
    # glow_color: "#ff5722"
  # fan_only:
  #   label: Légkeverés
  #   icon: mdi:fan
  #   color: "#00acc1"
  # dry:
  #   label: Párátlanít
  #   icon: mdi:water-percent
  #   color: "#fbc02d"
step: 1                          # alternatíva: 0.5 (vagy entitásonként megadva)
scale: 1.2                       # alternatíva: 0.85–3.0 közötti érték
# font_scale: 1.15               # alternatíva: elhagyva a scale értékét követi
# icon_scale: 1.25               # alternatíva: elhagyva a scale értékét követi
# row_height: 44                 # alternatíva: elhagyva automatikus (compact + scale alapján)
active_glow: true                # alternatíva: false (ragyogás kikapcsolása)
glow_intensity: 1.1              # alternatíva: 0.2–2.5 (pl. 0.7 halványabb, 1.5 erősebb)
entities:
  - entity: climate.klima_nappali
    name: Nappali
    # icon: mdi:air-conditioner
    # step: 0.5
  - entity: climate.klima_hatso_szoba
    name: Dolgozó
  - entity: climate.klima_haloszoba
    name: Háló
  - entity: climate.klima_gyerekszoba
    name: Gyerekszoba
```

### TODO: Üzemmód-függő külső páratartalom sparkline a klímasorokban

**Összefoglaló**  
Opcionális háttérgrafikon (sparkline) hozzáadása a klíma sorához/kártyájához, amely egy külső páratartalom-szenzor előzményadatait jeleníti meg `cool`, `dry` vagy `fan_only` üzemmódban (különösen hasznos olyan split-klímáknál, amelyek natívan nem adnak `current_humidity` attribútumot).

**Javasolt konfig**
- `humidity_entity` (`string`, opcionális): Külső `sensor.*` entitás, ami a relatív páratartalmat (%) méri
- `humidity_sparkline_modes` (`list[string]`, alapértelmezett: `["cool", "dry", "fan_only"]`): Azok a HVAC üzemmódok, amelyeknél megjelenik a grafikon
- `humidity_sparkline_hours` (`number`, alapértelmezett: `3`): Visszatekintési időablak órában
- `humidity_sparkline_refresh_minutes` (`number`, alapértelmezett: `5–10`): Cache frissítési időköz (TTL) a history lekérdezések között

**Működés és megjelenés**
- Alacsony kontrasztú, tengelyek nélküli SVG háttérgrafikon (a meglévő hőmérséklet-sparkline vizuális stílusát követve, a szövegek és számok olvashatóságának megőrzésével).
- Az Y-tengely automatikus skálázása a mért minimum/maximum köré kis ráhagyással (pl. `±2%`, legalább `~5%`-os sávszélességgel) a fix `0–100%` helyett, hogy a hűtési/párátlanítási trend jól kivehető legyen.
- A grafikon ne jelenjen meg (és ne dobjon hibát, ne rajzoljon törött átlós szakaszokat), ha nincs megadva `humidity_entity`, az aktuális üzemmód nincs benne a `humidity_sparkline_modes` listában, vagy nincs elég / `unavailable` az előzményadat.

**Technikai megjegyzések**
- A history lekérdezéseket memóriában cache-elni kell `entity_id + hours` kulccsal és TTL-lel, ne kérdezze le újra a teljes ablakot minden `hass.states` frissítésnél.
- Referencia / ötletforrás: a [Room Thermostat kártyán](https://github.com/bbkbarbar/room-thermostat) meglévő hőmérséklet-sparkline megvalósítása.
