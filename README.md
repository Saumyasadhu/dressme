# Garmen

**Dress with intent.** My closet, the weather and what to wear. An offline web app for my phone.

**Open it:** https://saumyasadhu.github.io/dressme/

## Install on Android

1. Open the link above in Chrome.
2. Tap the ⋮ menu, then **Install app** (or **Add to Home screen**).
3. Open Garmen from the home screen. After the first visit it works without internet.

Once installed, Garmen appears in Android's **Share** menu. In the Zara, H&M or Uniqlo app (or in Chrome), tap Share, then Garmen, and the product link lands in a new item.

## What it does

- **Today / Tomorrow / any date:** weather for the place I pick, the general outfit for that weather, and my own numbered layers (base, mid, outer, bottoms, under, shoes) with a warmth bar, what to take off and put on going inside and out, and accessories (scarf, hat, gloves, umbrella, sunglasses).
- **Honest gaps:** if nothing I own handles the wind, rain, snow or cold, it says so, gives a make-do tip, and lists the gap under Shopping.
- **Planner:** up to 16 days ahead, with a place and day type per day, and rotation so the same jumper doesn't come up three days running.
- **Trips and holiday packing:** outfits per day and a packing checklist that reuses pieces, taking laundry and bag size into account.
- **Closet:** add items by drop-downs with brand presets, quick type, care-label scan, store link or Share menu, file import, or copying an item. Quantities, colour variants and duplicates are supported.
- **Colour type:** every item is checked against my season (Deep Autumn by default), more strictly for things worn near the face.
- **About me:** colour type, how I feel the cold, home city and sizes.

## Where my data lives

Everything stays on the phone (IndexedDB). Nothing is uploaded. Use **Me › Save backup** to keep a copy or move to a new phone, and **Restore or import** to load it.

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0). Label reading by [Tesseract.js](https://github.com/naptha/tesseract.js).

## Import file format (for items rated by Claude)

A JSON file with an `items` list. Every field is optional except `name`.

```json
{
  "dressme": 1,
  "items": [
    {
      "name": "Camel wool coat",
      "brand": "Max Mara",
      "cat": "coat",
      "colour": "#c19a6b",
      "colourName": "camel",
      "len": "knee", "fit": "regular", "thick": "thick", "cons": "lined",
      "hood": false, "collar": true,
      "fabric": "90% wool, 10% cashmere",
      "warmth": 4, "breath": 3, "comfort": 4,
      "formal": "smart", "wind": 1, "rain": 0,
      "qty": 1, "link": "https://...", "notes": "Rated by Claude from the product page"
    }
  ]
}
```

| Field | Values |
|---|---|
| `cat` | base, thermal, shirt, jumper, fleece, vest, jacket, coat, dress, trousers, skirt, leggings, shoes, scarf, hat, gloves, other |
| `len` | cropped, hip, thigh, knee, calf |
| `fit` | fitted, regular, oversized |
| `thick` | thin, medium, thick |
| `cons` | woven, knit, quilted, padded, down, lined |
| `warmth`, `breath`, `comfort` | 1 to 5 |
| `formal` | casual, smart, formal |
| `wind`, `rain`, `snow` | 0 none, 1 some, 2 proof |
| `activity` (shoes) | list of walking, office, running, hiking, evening |
| `fill` | fill fabric for padded or down items, e.g. "90% down, 10% feather" |

## Files

| File | What it does |
|---|---|
| `index.html` | The page and bottom navigation |
| `css/app.css` | Look and layout |
| `js/data.js` | Categories, brands and lines, fibres, colour names, colour seasons |
| `js/icons.js` | Clothing and weather icons, the Garmen logo |
| `js/theme.js` | Colour palettes and light/dark |
| `js/tags.js` | Quick add with tags |
| `js/store.js` | Saving to the phone |
| `js/colour.js` | Colour naming, palette check, photo colour picking |
| `js/fabric.js` | Reading fabric labels, estimating ratings, quick type |
| `js/weather.js` | Open-Meteo forecasts and place search |
| `js/outfit.js` | The outfit logic and gaps |
| `js/packing.js` | Holiday packing lists |
| `js/today.js`, `planner.js`, `closet.js`, `shop.js`, `settings.js` | The screens |
| `js/app.js` | Start-up, screen switching, Share menu |
| `sw.js` | Offline support |
| `manifest.webmanifest` | App name, icon and Share menu entry |
