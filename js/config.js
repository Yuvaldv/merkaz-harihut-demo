/*
 * Site configuration — Google reviews
 * -----------------------------------
 * GOOGLE_MAPS_API_KEY: a browser key from Google Cloud Console.
 *   Enable:   "Maps JavaScript API" + "Places API (New)"
 *   Restrict: Application restriction = Websites (HTTP referrers) → your domain(s), e.g. https://www.example.co.il/*
 *             API restriction        = only the two APIs above
 *   Leave empty ("") to show the built-in fallback reviews.
 *
 * GOOGLE_PLACE_ID: optional. If empty, the site looks the store up by name once and caches the ID.
 *   You can find it at https://developers.google.com/maps/documentation/places/web-service/place-id
 */
window.SITE_CONFIG = {
  GOOGLE_MAPS_API_KEY: "",
  GOOGLE_PLACE_ID: "",
  PLACE_QUERY: "מרכז הריהוט, הרצל 65, תל אביב-יפו",
  REVIEWS_LANGUAGE: "he",
  MIN_STARS: 5,          // show only 5★ reviews
  CACHE_HOURS: 12        // reuse fetched reviews per visitor to keep API usage low
};
