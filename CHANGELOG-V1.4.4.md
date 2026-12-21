# LifeOS Max V1.4.4 — Custom Rating #Tags (Zero Templates)

## Changed
- Removed all hardcoded template `#tag` chips (`Coding`, `Belajar`, `Olahraga`, `Deep Work`, `Nongkrong`, `Istirahat`) from the Daily Activity Rating card.
- Default `ratingTags` is now empty (`[]`) instead of pre-selecting template tags.

## Added
- Inline custom `#tag` creator inside the Rating card: type any tag (leading `#` stripped automatically), press Enter or tap `+ Tambah`.
- Custom tags are saved permanently in `localStorage` (`lifeos_custom_rating_tags_v1`), can be toggled active/inactive per day, and can be deleted cleanly with `×`.
