// Favourites identify a difficulty by its source and metadata, not its
// position in the library, which changes when maps are imported.
export const FAVORITES_KEY='paw-rhythm-favorites';
export function favoriteKey(entry){
 const map=entry.map;
 return JSON.stringify([entry.source,entry.title,entry.artist,entry.creator,entry.version,map.mode||0]);
}
export function readFavorites(value){
 return new Set(Array.isArray(value)?value.filter(key=>typeof key==='string'&&key.length<=4096):[]);
}
export function toggleFavorite(favorites,entry){
 const next=new Set(favorites),key=favoriteKey(entry);
 if(next.has(key))next.delete(key);else next.add(key);
 return next;
}
export function favoriteSongs(entries,favorites,onlyFavorites){
 return onlyFavorites?entries.filter(entry=>favorites.has(favoriteKey(entry))):entries;
}
