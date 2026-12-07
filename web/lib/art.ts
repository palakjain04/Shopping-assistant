/**
 * Page photos (hero, banners, category tiles): free-licence Unsplash photos from data/photos.json.
 * Swap a key in data/photos.json "site" to change a photo. Bike silhouettes stay as original artwork.
 */
import photos from "@data/photos.json";

type PhotoKey = keyof typeof photos.photos;

const url = (key: string, params: string) => `https://images.unsplash.com/${photos.photos[key as PhotoKey].id}${params}`;

export const ART = {
  hero: url(photos.site.hero, "?w=2000&h=1125&fit=crop&q=75&auto=format"),
  story: url(photos.site.story, "?w=1200&h=900&fit=crop&q=75&auto=format"),
  monsoon: url(photos.site.monsoon, "?w=1600&h=600&fit=crop&q=70&auto=format"),
  assistant: url(photos.site.assistant, "?w=1200&h=420&fit=crop&q=70&auto=format"),
  tile: (category: string) => {
    const key = (photos.site.tiles as Record<string, string>)[category];
    return key ? url(key, "?w=700&h=700&fit=crop&q=70&auto=format") : "/art/story.svg";
  },
};

export const PHOTO_CREDIT = "Photos: Unsplash (free licence), see data/PHOTO_CREDITS.md";
