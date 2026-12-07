# Client-approved product photos (drop-in)

Put product photos that Royal Enfield has approved for this demo here. They replace the free-licence stock photos.

## Naming

`<product-id>-<n>.<ext>`, for example:

```
BRAND_ASSETS/products/RE-HLM-001-1.jpg   (main photo)
BRAND_ASSETS/products/RE-HLM-001-2.jpg   (second photo)
```

- The product id is the `id` in `data/products.json`.
- `<product-id>.jpg` (no number) also works for a single photo.
- Allowed: .jpg .jpeg .png .webp .avif. Portrait 4:5 looks best (for example 900 x 1125).

## Apply

```powershell
python scripts/seed_catalog.py
```

The script copies the photos to `web/public/catalog/` and points the product at them.
Products with no photo here keep the Unsplash photo.

Only use photos the client has supplied or approved. Do not download images from royalenfield.com or royalenfield.store.
