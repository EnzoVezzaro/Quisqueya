// The canonical database, bundled by Vite. Tests read the JSON directly.
import db from '../HISTORICAL_CHARACTERS.json';
export const people=db.characters;
export const faceSources=db.sources;
