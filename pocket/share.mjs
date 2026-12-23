// node share.mjs [--check]
// Page titles and link previews for the published pages in docs/. Safe to run again after a new export.
// Exported gifts never go through here, so they stay free of links to this site.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const docs=fileURLToPath(new URL('../docs/',import.meta.url));
const site='https://guillaumevele.github.io/pocket-studio/';
const images={
 share:['pocket/share.jpg',1200,630],col:['pocket/col.jpg',960,600],tram:['pocket/tram.jpg',960,600],hamlet:['pocket/hamlet.jpg',1280,800],
 aurora:['pocket/aurora.jpg',960,600],lou:['pocket/lou.jpg',1280,860],louen:['pocket/lou-en.jpg',1280,860],
};
// page: [language, title, description, image]
const pages={
 'index.html':['en','Chonk Studio · Pocket arcade','Play original pocket games, turn a sentence into your next cartridge and customise the console. Runs in your browser.'],
 'hardware/pocket/index.html':['en','Pocket 01 · Pocket Studio','Customise the shell of Pocket 01 and download printable parts for the Raspberry Pi 5 tabletop prototype.'],
 'hardware/pocket/assembly.html':['en','Pocket 01 · Pocket Studio','Explore the exploded 3D view of the Pocket 01 tabletop prototype.'],
 'hardware/grip/index.html':['en','Grip 01 · Pocket Studio','Design a printable grip that fits your phone.'],
 'hardware/maker.html':['en','Charm maker · Pocket Studio','Draw a small pixel charm and download it for 3D printing.'],
 'pocket/index.html':['en','Pocket Studio · Atelier','Make a game for someone. Change the story, tune the race and share one HTML file they can play offline.'],
 'pocket/play.html':['en','Pocket Studio','Last Tram and the other Pocket Studio cartridges. Play in your browser, then make one for someone.'],
 'pocket/gift.html':['en','Pocket Studio · Game postcard','Put someone behind the wheel. Enter a name, print the postcard and save their race project.'],
 'pocket/stick.html':['fr','Pocket 01 · Pocket Studio','Essaie la console virtuelle Pocket 01 dans ton navigateur.'],
 'pocket/six.html':['en','Pocket Six · Pocket Studio','Six games, six shells and one virtual handheld.'],
 'pocket/six-fr.html':['fr','Pocket Six · Pocket Studio','Six jeux, six coques et une console virtuelle.'],
 'pocket/reef-en.html':['en','Pocket 01 · Pocket Studio','Dive into the reef on the virtual Pocket 01 handheld.'],
 'pocket/reef-fr.html':['fr','Pocket 01 · Pocket Studio','Plonge dans le récif sur la console virtuelle Pocket 01.'],
 'pocket/arcade-en.html':['en','Pocket Studio · Arcade','A short arcade game to play in your browser.'],
 'pocket/arcade-fr.html':['fr','Pocket Studio · Arcade','Une courte partie d’arcade à jouer dans ton navigateur.'],
 'pocket/col-en.html':['en','The Mountain Bell · Pocket Studio','Race a kart or a coupe through the snow. Every car packs down the line for the next lap.','col'],
 'pocket/col-fr.html':['fr','La cloche du col · Pocket Studio','Une course dans la neige, en kart ou en coupé. Chaque passage tasse la trace pour le tour suivant.','col'],
 'pocket/col-en-practice.html':['en','The Mountain Bell, lap 3 · Pocket Studio','Practise lap three on a track already marked by the pack.','col'],
 'pocket/col-fr-practice.html':['fr','La cloche du col, tour 3 · Pocket Studio','Entraîne-toi au troisième tour, sur une piste déjà marquée par le peloton.','col'],
 'pocket/col-en-duel.html':['en','The Mountain Bell, local duel · Pocket Studio','Race a friend on one keyboard, each against the clock and your own opponents.','col'],
 'pocket/col-fr-duel.html':['fr','La cloche du col, duel local · Pocket Studio','Défie un ami sur le même clavier, chacun contre le chrono et ses propres adversaires.','col'],
 'pocket/tram.html':['en','Last Tram · Pocket Studio','Five missions, four weapons. Defend the platform, then fight your way into the ticket hall.','tram'],
 'pocket/tram-fr.html':['fr','Le dernier tram · Pocket Studio','Cinq missions, quatre armes. Défends le quai, puis entre dans la billetterie.','tram'],
 'pocket/aurora.html':['en','Aurora Queen · Pocket Studio','Alba folded the northern lights into her copper wings. Break the guard and set her free.','aurora'],
 'pocket/aurora-fr.html':['fr','La reine des aurores · Pocket Studio','Alba a replié toutes les aurores dans ses ailes de cuivre. Brise la garde et libère-la.','aurora'],
 'pocket/cup.html':['en','The Beacon Cup · Pocket Studio','Three tracks, one lighthouse to bring back to life.'],
 'pocket/coupe.html':['fr','La coupe des balises · Pocket Studio','Trois circuits pour rallumer le phare.'],
 'pocket/estampe-en.html':['en','Pocket Six, print edition · Pocket Studio','Six games drawn like prints.'],
 'pocket/estampe-fr.html':['fr','Pocket Six, édition Estampe · Pocket Studio','Six jeux dessinés comme des estampes.'],
 'pocket/sky.html':['en','Lou’s Sky Run · Pocket Studio','Fly a seaplane across the islands and carry the waltz Grandpa wrote for you.'],
 'pocket/vol.html':['fr','La valse du dimanche · Pocket Studio','Pilote un hydravion d’île en île et emporte la partition de Papi.'],
 'pocket/hamlet.html':['en','The Miller’s Notebook · Pocket Studio','Grow a garden, gather wood and stone, find three lost pages and rebuild the hamlet your way.','hamlet'],
 'pocket/hameau.html':['fr','Le carnet du meunier · Pocket Studio','Cultive un potager, ramasse du bois et des pierres, retrouve trois pages perdues et rebâtis le hameau à ta façon.','hamlet'],
 'pocket/ville.html':['fr','La ville qui oubliait la mer · Pocket Studio','Une histoire à jouer en 24 chapitres.'],
 'pocket/lou.html':['fr','Le Grand Prix de Lou · Pocket Studio','Un circuit dessiné au dos d’une carte postale devient une vraie course.','lou'],
 'pocket/lou-en.html':['en','Lou’s Grand Prix · Pocket Studio','A racetrack sketched on the back of a postcard becomes a real race.','louen'],
};
const esc=t=>t.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const block=/(?:\r?\n)?<!-- share -->[\s\S]*?<!-- \/share -->/;
const check=process.argv.includes('--check');
const known=['index.html','hardware/maker.html','hardware/grip/index.html','hardware/pocket/index.html','hardware/pocket/assembly.html',
 ...readdirSync(join(docs,'pocket')).filter(f=>f.endsWith('.html')).map(f=>'pocket/'+f)];
const missing=known.filter(f=>!pages[f]);
if(missing.length)throw Error('No preview text for '+missing.join(', '));
let changed=0;
for(const file of known){
 const [lang,title,text,shot='share']=pages[file],path=join(docs,file);
 const before=readFileSync(path,'utf8').replace(block,'');
 const eol=before.slice(0,400).includes('\r\n')?'\r\n':'\n';
 const end=before.indexOf('</title>'),start=before.indexOf('<title>');
 if(start<0||end<0||before.slice(0,start).includes('<body'))throw Error('No title in the head of '+file);
 let head=before.slice(0,start);
 // Game pages start in French and switch when they load. Preview robots only read the file.
 if(before.includes('id="project"')&&/^pocket\/(?!index|play|stick)/.test(file))head=head.replace(/<html lang="\w+">/,`<html lang="${lang}">`);
 const [image,width,height]=images[shot],url=site+file.replace(/(^|\/)index\.html$/,'$1');
 const rows=[
  !/<meta name="?description/.test(before.slice(0,end+4000))&&['name','description',text],
  ['property','og:type','website'],['property','og:site_name','Pocket Studio'],
  ['property','og:locale',lang==='fr'?'fr_FR':'en_US'],
  ['property','og:title',title],['property','og:description',text],['property','og:url',url],
  ['property','og:image',site+image],['property','og:image:width',width],['property','og:image:height',height],
  ['name','twitter:card','summary_large_image'],
 ].filter(Boolean).map(([k,n,v])=>`<meta ${k}="${n}" content="${esc(String(v))}">`);
 const after=head+'<title>'+esc(title)+'</title>'+eol+['<!-- share -->',...rows,'<!-- /share -->'].join(eol)+before.slice(end+8);
 if(after===readFileSync(path,'utf8'))continue;
 changed++;
 if(check)console.log('To update: '+file);else writeFileSync(path,after);
}
console.log(changed+' of '+known.length+' pages '+(check?'to update':'updated'));
if(check&&changed)process.exitCode=1;
