import {sceneryPlan} from './src/generaciones.js';
import {artFile} from './src/artFiles.js';
import {collection} from './src/museo.js';
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// Keep the original project art available in the editor. Only the playable
// historical campaign's assets are shipped by the static export.
const campaignArt = [
  'pasos','vecinos','museo','balanza','vortice','origen','yai','yucayeque','isla-cave','isla-mangle','isla-storm',
  'batey','bg_batey','generaciones',...sceneryPlan.map(([name])=>name),
  'terrain','ledges','era-icons','objetos','destellos','cornisas','bg_hills',
];
export default defineConfig({
  base: './',
  define:{
    __PIXEL_FONT__:JSON.stringify('data:font/woff2;base64,'+
      readFileSync('node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2','base64'))
  },
  build: { copyPublicDir:false },
  plugins:[{
    name:'quisqueya-art',apply:'build',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'tuning.json',source:readFileSync('public/tuning.json')});
      this.emitFile({type:"asset",fileName:"fonts/PressStart2P-OFL.txt",source:readFileSync("public/fonts/PressStart2P-OFL.txt")});
      this.emitFile({type:'asset',fileName:'assets/temporal.glb',source:readFileSync('public/assets/temporal.glb')});
      for(const {id} of collection)for(const lang of ['es','en']){
        const fileName='guia/'+lang+id+'.mp3';
        this.emitFile({type:'asset',fileName,source:readFileSync('public/'+fileName)});
      }
      for(const id of campaignArt){
        const fileName='assets/'+artFile(id);
        this.emitFile({type:'asset',fileName,source:readFileSync('public/'+fileName)});
      }
    }
  }],
  server: {
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT) || 5173,
  },
});
