import {test} from 'node:test';
import assert from 'node:assert/strict';
import {favoriteKey,readFavorites,toggleFavorite,favoriteSongs} from '../favorites.js';
import {songEntry,filterSongs} from '../ui.js';
const entry=(title,version='Normal',mode=0)=>songEntry({title,version,mode,meta:{Artist:'Artist',Creator:'Mapper'},objects:[],difficulty:{}},'imported');

test('favourites persist by difficulty rather than library position',()=>{
 const a=entry('Song'),b=entry('Song','Hard'),other=entry('Other');
 let favorites=toggleFavorite(new Set(),a);
 assert.equal(favoriteKey(a),favoriteKey(entry('Song')));
 assert.notEqual(favoriteKey(a),favoriteKey(b));
 assert.notEqual(favoriteKey(a),favoriteKey(entry('Song','Normal',1)));
 favorites=readFavorites(JSON.parse(JSON.stringify([...favorites])));
 assert.deepEqual(favoriteSongs([other,b,entry('Song')],favorites,true).map(e=>e.version),['Normal']);
 favorites=toggleFavorite(favorites,entry('Song'));
 assert.equal(favorites.size,0);
});
test('favourites compose with search and tolerate damaged storage',()=>{
 const a=entry('Alpha'),b=entry('Beta');
 const favorites=toggleFavorite(readFavorites(null),a);
 assert.deepEqual(favoriteSongs(filterSongs([a,b],'beta'),favorites,true),[]);
 assert.deepEqual(favoriteSongs(filterSongs([a,b],'alpha'),favorites,true),[a]);
 assert.deepEqual(favoriteSongs([a,b],favorites,false),[a,b]);
 assert.deepEqual([...readFavorites([null,42,'ok'])],['ok']);
});
