# Urdu font

`NotoNaskhArabic-subset.woff2` is **Noto Naskh Arabic** (variable weight 400 to 700), subset for CropDoc.
It is a Naskh font, not Nastaliq, to keep the file small (about 58 KB).

- Source: https://github.com/google/fonts/tree/main/ofl/notonaskharabic (`NotoNaskhArabic[wght].ttf`)
- License: SIL Open Font License 1.1. See `OFL.txt` in this folder. Keep it with the font.
- Used only when the Urdu language is shown. The `@font-face` rule is added at start-up by `src/adapters/urduFont.ts`, with the URL built from `import.meta.env.BASE_URL`, and the browser downloads the file only when Urdu text is on screen.

## Subset

Characters kept: Basic Latin (U+0020-007E), U+00A0, the Arabic block (U+0600-06FF, which covers Urdu letters, digits and punctuation), U+200C-200F (joiners and direction marks), dashes, quotes and the ellipsis. All layout features are kept, so letter joining works. Hinting is removed.

Rebuilt with fonttools (`pip install fonttools brotli`):

```
pyftsubset "NotoNaskhArabic[wght].ttf" --output-file=NotoNaskhArabic-subset.woff2 --flavor=woff2 \
  --unicodes="U+0020-007E,U+00A0,U+0600-06FF,U+200C-200F,U+2013-2014,U+2018-201D,U+2026" \
  --layout-features='*' --no-hinting
```

If you add Urdu text that uses a character outside this list, add it to `--unicodes` and rebuild.
