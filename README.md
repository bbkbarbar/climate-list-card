# Climate List Card
![Ikon](brand/icon.png) 

Kompakt, egyetlen `ha-card` keretbe rendezett **Home Assistant Lovelace** kártya tetszőleges számú `climate` (split-klíma / termosztát) entitás kezeléséhez. Kiváltja az egymásra pakolt, különálló `climate` kártyákat, így csökkenti a felesleges függőleges hézagokat és a rácsos elrendezésekben fellépő széthúzódást.

## Főbb funkciók

- **Egykártyás, kompakt lista:** tetszőleges számú `climate` entitás egyetlen kártyán belül, szobánkénti `more-info` megnyitással (a név/ikon blokkra kattintva).
- **Célhőmérséklet-állítás (`−` / `+`):** azonnali UI-visszajelzéssel és 350 ms-os debounce-olt `climate.set_temperature` hívással, `°C` vagy `°F` kijelzéssel, automatikus átváltással, valamint `0.5` vagy `0.1` fokos lépésköz támogatással (az entitás `target_temp_step` attribútumát figyelembe véve).
- **Entitás-szintű hőfok-szabályzó elrejtés:** külön-külön is kikapcsolható a `− / +` blokk (`hide_temp_control: true` / `show_temp_control: false`), ha egy sorban csak az üzemmódválasztóra van szükség.
- **Üzemmódváltás (`hvac_modes`):** választható legördülő (`select`) vagy színezett ikon-gombok (`buttons`) formájában, csoportos (`bulk`) fejlécgombokkal.
- **Ventilátor-fokozat választó:** opcionálisan megjeleníthető a kiválasztott üzemmódokhoz (`fan_modes_for`).
- **Módok elrejtése:** felesleges módok (pl. `auto`, `heat_cool`) kiszűrése a gombok/lista közül (az aktuális mód biztonsági okból mindig látható marad). A módok elrejtése az egész kártyára vonatkozóan és az egyes climate entitásokra vonatkozóan is lehetséges.

- **Skálázható méretezés és reszponzív elrendezés:** külön `scale`, `font_scale`, `icon_scale`, `row_height`, `rows_offset` és `layout_mode` paraméterek.
- **Aktív fűtés/hűtés/párátlanítás belső + külső ragyogás:** színezett fény, ha a klíma aktív és a mért hőmérséklet eltér a célhőmérséklettől.

## Témakövető responsive kinézet

| Téma / Nézet | Keskeny | Széles |
| :--- | :---: | :---: |
| **Sötét téma** | ![Sötét téma, keskeny](images/Dark_theme_narrow.png) | ![Sötét téma, széles](images/Dark_theme_wide.png) |
| **Világos téma** | ![Világos téma, keskeny](images/Light_theme_narrow.png) | ![Világos téma, széles](images/Light_theme_wide.png) |

## Telepítés (HACS / Marketplace)

1. HACS → **Frontend** (vagy *Dashboard elements*) → **Custom repositories**.
2. Add meg a GitHub repó URL-jét, típusnak válaszd a **Dashboard** lehetőséget.
3. Töltsd le a kártyát, majd frissíts teljes cache-ürítéssel (`Ctrl+F5` / Companion app cache törlése).
4. Ellenőrizd a *Dashboards → Resources* menüben, hogy szerepel-e a modul:
   - `/hacsfiles/climate-list-card/climate-list-card.js` (`JavaScript module`)

## YAML opciók

| Opció | Típus | Alapértelmezett | Leírás |
| :--- | :--- | :--- | :--- |
| `type` | `string` | **kötelező** | Mindig `custom:climate-list-card`. |
| `entities` | `list` | **kötelező** | `climate.*` entitások listája (stringként vagy objektumként). |
| `title` | `string` | `"Klímák"` | A kártya fejlécében megjelenő cím (`""` esetén elhagyható). |
| `compact` | `boolean` | `true` | Kompaktabb sormagasság és belső térköz. |
| `show_current_temp` | `boolean` | `true` | Megjeleníti az aktuális (mért) hőmérsékletet az állapot-sorban. |
| `show_temp_control` | `boolean` | `true` | Megjeleníti a `−` / `+` célhőmérséklet-szabályzó kapszulát a sorokban. |
| `temp_unit` | `string` | `null` (auto) | Hőmérséklet-mértékegység: `"C"` vagy `"F"` (elhagyva a HA / entitás egységét használja). |
| `unit_of_measurement` | `string` | `null` | A `temp_unit` aliasként működő alternatív neve. |
| `dim_inactive_temp` | `boolean` | `true` | Halványítja a hőfok-szabályzót, ha a klíma `off` állapotban van. |
| `show_bulk_actions` | `boolean` | `true` | Megjeleníti a fejlécben a csoportos üzemmódváltó gombokat. |
| `exclude_from_bulk` | `boolean` | `false` | Az adott klíma entitás teljesen kimarad az összes bulk-gombból. |
| `bulk_exclude_modes` | `list` | `[]` | Csak a megadott módok (pl. off) bulk-kapcsolója hagyja ki, a többi (pl. heat / cool) érintheti. |
| `bulk_exclude_entities` | `list` | `[]` | (Kártya szinten) Lista azokról az entitásokról, amik kimaradnak. |
| `mode_control` | `string` | `"select"` | Üzemmód-választó típusa: `"select"` (legördülő) vagy `"buttons"` (színezett ikon-gombok). |
| `layout_mode` | `string` | `"auto"` | Elrendezés: `"auto"`, `"row"` vagy `"stacked"`. |
| `force_row` | `boolean` | `null` | Ha `true`, kényszeríti a `row` elrendezést; ha `false`, a `stacked` elrendezést. |
| `theme` | `string` | `"auto"` | Témafelülbírálás: `"auto"`, `"dark"` vagy `"light"`. |
| `hidden_modes` | `list` | `[]` | Elrejtendő `hvac_mode` értékek listája (pl. `auto`, `heat_cool`, `dry`). |
| `exclude_modes` | `list` | `[]` | A `hidden_modes` aliasként működő alternatív neve (összevonásra kerül vele). |
| `show_fan_mode` | `boolean` | `true` | Megjeleníti a ventilátor-fokozat választót a megadott módoknál. |
| `fan_modes_for` | `list` | `["cool", "dry", "fan_only"]` | Mely `hvac_mode` értékeknél jelenjen meg a ventilátor-választó. |
| `fan_modes` | `object` | `{}` | Egyedi ventilátor-fokozat címkék (`label`, `short`) és ikonok (`icon`). |
| `step` | `number` | `null` (auto) | Hőmérséklet-lépésköz a `−` / `+` gombokhoz (pl. `0.1`, `0.5` vagy `1`). Elhagyva az entitás `target_temp_step` attribútumát használja (vagy `1`-et). |
| `respect_entity_step` | `boolean` | `true` | Ha `true`, a kért `step` értéknél kisebb lépésközt az entitás `target_temp_step` értékére emeli (ha a klíma nem támogat finomabb állítást). |
| `rows_offset` | `number` | `0` | Finomhangolási eltolás a `getGridOptions()` által számított `rows` értékhez. |
| `scale` | `number` | `1` | Globális méretezési szorzó (`0.7`–`3.0`). |
| `font_scale` | `number` | `scale` | Külön szövegméret-szorzó (`0.7`–`3.0`). |
| `icon_scale` | `number` | `scale` | Külön ikonméret-szorzó (`0.7`–`3.0`). |
| `row_height` | `number` | `null` | Fix minimum sormagasság pixelben (`28`–`200`), felülírja a `scale` alapú sormagasságot. |
| `active_glow` | `boolean` | `true` | Bekapcsolja a sor belső/külső ragyogását aktív működés esetén. |
| `glow_intensity` | `number` | `1` | A ragyogás erőssége (`0.2`–`2.5`). |
| `hvac_modes` | `object` | beépített | Egyedi mód-címkék (`label`), ikonok (`icon`), színek (`color`) és opcionális ragyogási szín (`glow_color`) felülírása módonként. |
| `modes` | `object` | `{}` | A `hvac_modes` aliasként működő alternatív neve. |
| `glow_ignore_temp_modes` | `list` | `[]` | Azok az üzemmódok, amelyeknél a ragyogás nem függ a cél- és mért hőmérséklet viszonyától. |
| `glow_ignore_temp` | `boolean` | `false` | Ha `true`, `cool` és `dry` módban hőmérséklettől függetlenül bekapcsolja a ragyogást (hasznos pl. hőmérséklet-visszajelzés nélküli mobilklímánál/párátlanítónál). |
| `always_glow` | `boolean` | `false` | A `glow_ignore_temp` aliasként működő alternatívája. |

### Entitás-szintű mezők (`entities` elemein belül)

| Kulcs | Típus | Alapértelmezett | Leírás |
| :--- | :--- | :--- | :--- |
| `entity` | `string` | **kötelező** | A `climate.*` entitás azonosítója. |
| `name` | `string` | `friendly_name` | Egyedi megjelenített név. |
| `icon` | `string` | mód ikonja | Egyedi `mdi:` ikon felülírása. |
| `step` | `number` | kártya `step` / `target_temp_step` | Csak erre az entitásra érvényes lépésköz (pl. `0.5` vagy `0.1`). |
| `respect_entity_step` | `boolean` | kártya `respect_entity_step` | Entitás-szintű felülírás az entitás `target_temp_step` korlátjának betartására. |
| `show_temp_control` | `boolean` | kártya `show_temp_control` | Entitás-szintű felülírás a hőfok-szabályzó megjelenítésére. |
| `hide_temp_control` | `boolean` | `false` | Ha `true`, elrejti a sorból a `−` / `+` hőfok-szabályzót (csak módválasztó marad). |
| `hide_temp_control` | `boolean` | `false` | Ha `true`, elrejti a sorból a `−` / `+` hőfok-szabályzót (csak módválasztó marad). |
| `hidden_modes` | `list` |  `[]` | Csak az adott entitásnál elrejtendő `hvac_mode` értékek listája (pl. `auto`, `heat_cool`, `dry`). |

## Egyszerű példa (4 klíma, extrák nélkül)

```yaml
type: custom:climate-list-card
grid_options:
  rows: auto                        # JAVASOLT a túl nagy alsó padding elkerüléséhez
  columns: full                     # JAVASOLT a túl nagy alsó padding elkerüléséhez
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
show_temp_control: true          # alternatíva: false (globálisan elrejti a − / + állítót)
temp_unit: C                     # alternatíva: F (vagy elhagyva HA/entitás alapértelmezett)
dim_inactive_temp: true          # alternatíva: false (kikapcsolt állapotban sem halványít)
show_bulk_actions: true          # alternatíva: false (fejléc csoportos gombjainak elrejtése)
mode_control: buttons            # alternatíva: select (legördülő menü)
layout_mode: auto                # alternatíva: row | stacked (force_row: true/false)
theme: auto                      # alternatíva: dark | light
rows_offset: 0                   # alternatíva: pl. -1 vagy +1 (rács-magasság finomhangolás)
show_fan_mode: true              # alternatíva: false
fan_modes_for:
  - cool
  - dry
  - fan_only
fan_modes:
  auto:
    label: Automata
    short: Auto
    icon: mdi:fan-auto
grid_options:
  rows: auto                     # JAVASOLT a túl nagy alsó padding elkerüléséhez
  columns: full                  # JAVASOLT a túl nagy alsó padding elkerüléséhez
hidden_modes:                    # alternatíva: exclude_modes (ugyanazt a szűrést végzi)
  - auto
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
step: 0.5                        # alternatíva: 0.1 | 1 (vagy elhagyva az entitás target_temp_step-je)
respect_entity_step: true        # alternatíva: false (kényszeríti a megadott lépésközt)
scale: 1.2                       # alternatíva: 0.7–3.0 közötti érték
# font_scale: 1.15               # alternatíva: elhagyva a scale értékét követi
# icon_scale: 1.25               # alternatíva: elhagyva a scale értékét követi
# row_height: 44                 # alternatíva: elhagyva automatikus (compact + scale alapján)
active_glow: true                # alternatíva: false (ragyogás kikapcsolása)
glow_intensity: 1.1              # alternatíva: 0.2–2.5 (pl. 0.7 halványabb, 1.5 erősebb)
entities:
  - entity: climate.klima_nappali
    name: Nappali
    step: 0.1
    # respect_entity_step: true
    # icon: mdi:air-conditioner
    # temp_unit: C
  - entity: climate.klima_hatso_szoba
    name: Dolgozó
    step: 0.5
  - entity: climate.klima_haloszoba
    name: Háló
    hide_temp_control: true      # alternatíva: show_temp_control: false (csak módgombok/select)
  - entity: climate.klima_gyerekszoba
    name: Gyerekszoba
    # temp_unit: F
  - entity: climate.mobilklima_paratlanito
    name: Párátlanító
    hidden_modes:
      - heat_cool
    hide_temp_control: true
    exclude_from_bulk: true
    glow_ignore_temp: true
    # glow_ignore_temp_modes:
    #   - cool
    #   - dry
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
