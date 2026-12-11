# Pokrom farm

Notes on Alicia's dad's farm land project in Pokrom, Ghana. Written 11 December 2026.

Sources: Alicia's messages of 11 December 2026, and the watering schedule page in this
repository (`index.html`, titled "MIVA — Pokrom"). Anything not found in those sources is
marked **to confirm**.

## People

- **Owner:** Alicia's dad.
- **Alicia:** works on the project and built the watering schedule page.
- **Farm Lite:** Alicia says she used to work with Farm Lite. **To confirm:** what Farm Lite
  is, what she did there and when.

## Location

- Pokrom, Ghana.
- The page uses latitude 5.817, longitude -0.317, time zone Africa/Accra, for its weather
  forecast. **To confirm:** that these coordinates are the farm itself.

## Planting blocks

| Block | Trees | Litres per tree per round | Litres per round (with 20% loss) |
|---|---|---|---|
| Coconut field (front) | 150 | 45 | 8,100 |
| Park 1 | 81 | 40 | 3,900 |
| Park 2 | 86 | 40 | 4,150 |

- Coconuts planted on **24 August 2026**. They get an establishment period of 90 days.
- Total trees in the three blocks: 317.

## Crops

| Crop | Water per round | Notes |
|---|---|---|
| Maize | 20 mm | |
| Cassava | 15 mm | Skip watering at 8 mm of rain |
| Plantain (north) | not set | Figure to be set by an agronomist |
| Plantain (south) | not set | Figure to be set by an agronomist |
| Workers' field | not set | Not in the weekly schedule |

Crop plot areas (m²) are not recorded in the code. They are entered in the page's settings
and saved only on the phone used. **To confirm:** the area of each plot.

## Tree species on the site

Coconut (*Cocos nucifera*), mahogany (*Khaya* sp.), "Ciderla" (probably *Cedrela odorata*),
cinnamon (*Cinnamomum verum*), cananga (*Cananga odorata*), flamboyant (*Delonix regia*),
mango (*Mangifera indica*), avocado (*Persea americana*), orange (*Citrus sinensis*),
nutmeg (*Myristica fragrans*), prekese (*Tetrapleura tetraptera*), "Thonningii"
(*Ficus thonningii*), "Muraya" (*Murraya paniculata*).

Not identified for sure (**to confirm** with a botanist):
- "Moimosps": probably *Mimusops* sp.
- "Quinine": species not confirmed.
- "KV": never spelled out in the project documents; 3 trees.

The page has a care card for each species: watering, feeding, common problem, prevention.

## Weekly watering schedule (from the page)

Morning round 6–9am, late-afternoon round from 4pm. Sunday is a rest day.

- **Coconut field:** Mon, Wed, Fri during the dry season or the first 90 days after
  planting; otherwise Mon and Thu.
- **Park 1 and Park 2:** Tue, Thu, Sat in the dry season; otherwise Tue and Sat.
- **Maize:** Tue and Fri afternoon.
- **Cassava:** Wed afternoon.
- **Plantain (north and south):** Thu afternoon.

The page treats December, January, February and March as the dry season.

## Rules and settings

- Skip a round if 15 mm or more of rain fell in the last 48 hours (cassava: 8 mm).
- A reading from the rain gauge on site overrides the forecast.
- Hand check: push a stick 15 cm into the soil at the edge of the canopy. If damp soil
  sticks to it, skip that block.
- One hose delivers about 15 L per minute. Default: 3 hoses running, tank of 2,500 L.
- Volumes include a 20% allowance for delivery loss.
- Never water at midday.

## The watering schedule page

- Built by Alicia, in French and English.
- Sections: Today, Calendar, Tracking (growth photos, tree losses, rain gauge), Species,
  Settings.
- Weather comes from Open-Meteo.
- Photos and settings are stored only in the phone's browser. Clearing browser data deletes
  them, so photos should be exported regularly.

## Park 1 landscaping project (started 11 December 2026)

Alicia's dad wants to redesign Park 1:
- a fountain or a landmark in the middle,
- coconut palms planted inside Park 1. The 81 trees already in Park 1 stand all around its
  border and are kept (confirmed by Alicia, 11 December 2026),
- dedicated paths in a nice design, with coconut palms planted along them.

Design file: `park1-plan.html` in this repository (interactive plan; also published as a
private Claude artifact, "Park 1 coconut avenue plan").

What the plan uses:
- **Measured sides** (Alicia, 11 December 2026): north 323 ft (98.5 m), south 370 ft
  (112.8 m, confirmed), west 166 ft (50.6 m), east 130 ft (39.6 m). Area about 4,525 m²
  (1.12 acres), assuming the south-west corner is square. With that assumption the
  north-east corner sits about 14 m south of the north-west corner, and the east side leans
  out about 15 m towards the south-east. The farm map draws the east side nearly straight,
  so the real shape may differ.
  **To confirm:** the diagonal from the north-west to the south-east corner, which fixes
  the shape.
- **Neighbours on the map:** cassava and the workers' field to the north, Park 2 to the east,
  the plantain strip to the south. A water point sits at Park 1's north-east corner.
- **Eight layouts:** formal cross, grand allée, goose foot (patte d'oie), charbagh (water
  channels to the fountain plus a walk all round), sun and spokes, palm frond, curved avenue,
  infinity loop. Centrepiece: fountain or landmark. Inspiration sources: Taj Mahal and
  Mughal charbagh gardens, Versailles and Hampton Court, the royal palm avenue in Rio de
  Janeiro's botanical garden, resort entrance avenues, Geoffrey Bawa's Lunuganga, La Mamounia.
- **Border trees:** drawn evenly spaced around the border, about 1.5 m inside the boundary
  (real positions unknown). Coconuts are kept 6 m clear of them (a design choice, adjustable).
  Paths stop before the tree line, except the entrance path on the west side.
- **Palm counts at the measured size**, dwarf coconut at 6.5 m, 3 m paths, 2 m set-back,
  14 m plaza, border kept closed (palms / metres of path):
  formal cross 55 / 103, grand allée 53 / 84, goose foot 45 / 203, charbagh 47 / 349,
  sun and spokes 33 / 397, palm frond 40 / 252, curved avenue 40 / 276,
  infinity loop 47 / 167. Each layout puts 1 border tree in a path's way, except the
  curved avenue (2); approximate.
- **Spacing:** dwarf 6.5 m, tall 7.5 m, hybrid 8.5 m (TNAU Agritech).
- **Cape Saint Paul Wilt Disease:** Sri Lanka Green Dwarf and Vanuatu Tall showed high
  resistance in Ghana trials (OCL journal, 2009). Ask CSIR-OPRI which resistant seedlings are
  available.
- **Palms over paths:** remove developing nuts and dead fronds on a schedule (UF/IFAS).

Still to decide for Park 1: the north-west to south-east diagonal, clearance between coconuts and the border
trees, whether any path besides the entrance may cross the tree border, layout, centrepiece, coconut type and seedling source, entrance position, budget.

## Still to confirm

- Farm Lite: what it is and Alicia's role there.
- Total land size.
- Exact farm coordinates.
- Crop plot areas.
- Plantain water figure.
- Identity of "Moimosps", "Quinine" and "KV".
