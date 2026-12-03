# Prototype

Throwaway Python scripts that proved the math in [../PLAN.md](../PLAN.md). Reference only: the real generator is JavaScript and uses OKLCH for hue and chroma (PLAN.md section 5.3). These scripts use CIELAB LCh.

| File | What it is |
|---|---|
| `tone.py` | Worst-case contrast per tone gap; HSL lightness versus tone; the tone of today's tokens |
| `gen.py` | Rebuilds all five themes, plus dark Lisbon and Tokyo, from one light and one dark role table, then prints the worst contrast per rule |
| `palettes.json` | Today's palette, read from the generated Android code at version 1.0.4: primitives, and every token per theme as (primitive name, ARGB hex) |
| `generated-prototype.html` | Swatches of the `gen.py` output with contrast badges |
| `current-palette-swatches.html` | Swatches of today's palette with contrast badges |

Run with the Python 3 standard library only:

```
python3 tone.py palettes.json
python3 gen.py palettes.json /tmp/generated.json
```
