// Display strings only. Keep the simulation, replay and authored content intact.
const labels=new Map(Object.entries({
 'Gaz':'Throttle','Frein':'Brake','Larguer':'Drop','Port ou bac ?':'Harbour or ferry?','Piano du port':'Harbour piano','Violons du bac':'Ferry violins',
 'Vise le milieu des deux fanions.':'Aim between the flags.','Descends sous la voûte.':'Fly lower under the arch.','Monte au niveau des fanions.':'Climb to the flags.',
 'À gauche le piano, à droite les violons.':'Piano on the left, violins on the right.',
 'Côté port, monte au-dessus des pins.':'Harbour side, fly above the pines.',
 'Côté bac, reste sous la brume.':'Ferry side, stay below the mist.',
 'Entre les bouées, descends et maintiens B.':'Descend between the buoys and hold B.',
 'Aligne le colis sur le bac et maintiens A.':'Line up with the ferry and hold A.',
 'Gauche : piano du port · Droite : violons du bac':'Left for the piano · Right for the violins',
 'Tiens la gauche et monte au-dessus des pins.':'Keep left and climb over the pines.',
 'Tiens la droite sous la brume, à moins de 12 m.':'Keep right below the mist, under 12 m.',
 'La partition descend sur le pont.':'The sheet music is floating down to the deck.',
 'Monte entre 10 et 26 m.':'Climb to 10–26 m.','Descends entre 10 et 26 m.':'Descend to 10–26 m.',
 'Vire à droite vers le bac.':'Turn right towards the ferry.','Vire à gauche vers le bac.':'Turn left towards the ferry.',
 'Maintiens A pour larguer sur le bac.':'Hold A to drop the parcel on the ferry.',
 'À droite vers les bouées.':'Turn right towards the buoys.','À gauche vers les bouées.':'Turn left towards the buoys.',
 'Descends sur l’eau en maintenant B.':'Hold B and descend to land on the water.',
 'Looping réussi · +300 pts':'Loop complete · +300 pts',
 'Cap sur les fanions jaunes':'Fly towards the yellow flags','Vire à droite':'Bank right','Vire à gauche':'Bank left','Monte':'Climb','Descends':'Descend',
 'Aurores libres':'Auroras freed','Relâche A et B pour choisir.':'Release A and B to choose.',
 'Disperser':'Scatter','Rendre':'Return','Le dernier vol':'The last flight',
 'Renforts en place. Reprends le tir.':'Backup is here. Resume fire.',
 'Riposte du prisme !':'Prism burst!',
 'Éventail annoncé · Quitte les lignes roses.':'Incoming fan · Dodge the pink lines.',
 'Salve verticale · Quitte les lignes roses.':'Vertical volley · Dodge the pink lines.',
 'Bouclier vide · Glisse derrière un abri bleu.':'Shield depleted · Get behind blue cover.',
 'Gauche et droite pour viser · Maintiens A pour tirer.':'Aim left or right · Hold A to fire.',
 'B absorbe les tirs roses · Relâche pour riposter.':'Hold B to absorb pink shots · Release to fire back.',
 'Tirer':'Fire','Bouclier':'Shield',
 'Trois tours pour le podium. Garde A pour accélérer. A et le stick vers le haut activent ta caisse. En bas, regarde derrière.':'Three laps to make the podium. Hold A to accelerate. Press A and up to use an item. Hold down to look back.',
 'Kart agile':'Agile kart','Coupé sport':'Sports coupe',
 'Vise le podium. Garde un turbo pour la fin.':'Aim for the podium. Save a boost for the finish.',
 'Vue arrière · relâche pour revenir.':'Rear view · Release to look ahead.',
 'Une plaque brille à gauche. Roule dessus.':'A plate glows on the left. Drive over it.','Un passage s’ouvre un peu plus loin.':'A passage is opening further on.',
 'Passage secret : serre à gauche.':'Secret passage: keep left.','Slalome. Le raccourci est étroit.':'Weave through. The shortcut is narrow.',
 'Les piliers bougent. Attends le bon côté.':'The pillars are moving. Pick your side.','Dernier tour. Évite ce qui roule.':'Last lap. Dodge what rolls.',
 'Impact ! Garde ta trajectoire.':'Hit! Hold your line.','Reprends la trajectoire.':'Get back on line.',
 'Reviens sur le bitume.':'Get back on the road.','Relâche B pour repartir en accélération.':'Release B to boost out of the turn.',
 'Turbo · Accélère en ligne droite.':'Boost · Accelerate on a straight.',
 'Tir · Vise un rival devant toi.':'Pulse · Target a rival ahead.',
 'Bouclier · Bloque un tir et accélère.':'Shield · Block a shot and accelerate.',
 'Piège · Ralentis ton poursuivant.':'Trap · Slow down the car behind you.',
 'Maintiens A et dirige avec le stick.':'Hold A and steer with the stick.',
 'Garde ta ligne !':'Hold your line!','Caisse à gauche':'Crate on the left','Caisse à droite':'Crate on the right',
 'Turbo actif':'Boost active','Garde le doigt sur Vue arrière.':'Press and hold Look back.',
 'A + B en virage pour déraper.':'Hold A + B to drift through a turn.'
}));
const patterns=[
 [/^(.+) · Arche (\d)\/3$/,(_,direction,n)=>(labels.get(direction)||direction)+' · Arch '+n+'/3'],
 [/^Looping · (\d)\/3$/,'Loop · $1/3'],[/^Garde B · Amerrissage (\d+) %$/,'Hold B · Landing $1%'],
 [/^A disperse les aurores · B les rend à (.+)$/,'A scatters the auroras · B returns them to $1'],
 [/^Prisme (\d)\/3 · Relâche B pour riposter\.$/,'Prism $1/3 · Release B to fire back.'],
 [/^Phase (\d)\/3 · Vise le cœur doré\.$/,'Phase $1/3 · Aim for the golden core.'],
 [/^Coque (\d+) · B (\d+) %$/,'Hull $1 · B $2%'],[/^Armure (\d+)$/,'Armour $1'],[/^Gardes (\d+)$/,'Guards $1'],
 [/^Tour en ([\d.]+) s$/,'Lap time $1 s'],[/^Tour (\d\/3 · .*)$/,'Lap $1'],[/^Bouclier actif · ([\d.]+) s$/,'Shield active · $1 s']
];
function translate(value){
 if(!value||typeof value!=='string')return value;
 if(labels.has(value))return labels.get(value);
 for(const [re,sub] of patterns)if(re.test(value))return value.replace(re,sub);
 return value;
}
// Only built-in sites carry translated signs. A friend or a treasure
// named “Nord” must keep its name beside a shrine labelled “North”.
const places=new Map([['home','Home'],['party','Square'],['plot','Garden']]);
export function placeLabel(lang,kind,name){
 if(lang!=='en')return name;
 if(kind==='shrine'||kind==='furniture')return labels.get(name)??name;
 return places.get(kind)??name;
}
const games=new Set(['soar','pulse','race','swim','brawl','forge','bloom','crossing','escale','village','fog','fold','reef','beat','moon','echo','tide']);
export function englishHUD(id,hud,c){
 if(!games.has(id)||!hud)return hud;
 const result={...hud};
 for(const key of ['hint','stat','bonus','a','b'])if(hud[key]){
  if(key==='stat'&&hud[key]===c?.companion)continue;
  result[key]=translate(hud[key]);
 }
 if(id==='crossing'&&hud.a==='Tirer')result.a='Pull';
 return result;
}
export function englishDialog(id,dialog,c){
 if(!dialog||!['escale','race','village'].includes(id))return dialog;
 const result={...dialog};
 const t=c?.stop;
 const authored=t&&[t.request,t.replyA,t.replyB,t.secret].includes(dialog.text);
 if(!authored)result.text=translate(dialog.text);
 if(!t||dialog.a!==t.optionA||dialog.b!==t.optionB){
  if(dialog.a)result.a=translate(dialog.a);
  if(dialog.b)result.b=translate(dialog.b);
 }
 if(dialog.speaker!==c?.hero&&dialog.speaker!==c?.companion&&dialog.speaker!==t?.treasure)
  result.speaker=translate(dialog.speaker);
 return result;
}

for(const [fr,en] of Object.entries({
 'Nage à droite. Les bulles rendent tout ton air.':'Swim right. Bubbles refill your air.',
 'Maintiens B pour couper le filet.':'Hold B to cut the net.',
 'Rejoins le nœud jaune à droite.':'Swim right to the yellow knot.',
 'Monte vers le nœud jaune.':'Swim up to the yellow knot.','Descends vers le nœud jaune.':'Swim down to the yellow knot.',
 'En haut, le banc. En bas, la grotte des petits.':'Up to the shoal or down to the nursery cave.',
 'Passe au-dessus ou sous le récif. Le courant monte.':'Swim past the reef. The current lifts you.',
 'Passe au-dessus ou sous le récif. Le courant descend.':'Swim past the reef. The current pulls you down.',
 'Souffle retrouvé. Repars vers la droite.':'Air restored. Swim right.',
 'Bulles en dessous !':'Bubbles below!','Bulles au-dessus !':'Bubbles above!',
 'Bulles à gauche !':'Bubbles on the left!','Bulles à droite !':'Bubbles on the right!',
 'Palmer':'Kick','Couper':'Cut',
 'Minuit':'Midnight','Le marché s’endort…':'The market falls asleep…','Les volets s’ouvrent…':'The shutters open…',
 'Marché libéré':'Market cleared','Rejoins la cloche devant le grand gong':'Find the bell in front of the gong.',
 'La cloche':'The bell','Reprends ton souffle…':'Catch your breath…','Avance vers la droite pour continuer':'Move right to continue.',
 'B maintenant ! Passe sous son gant':'B now! Duck under the glove.',
 'Esquive en cours':'Dodging.',
 'Au signal blanc, esquive avec B':'Dodge with B on the white signal.',
 'Sors de la flèche avec haut ou bas':'Move up or down to leave the arrow.',
 'Hors de portée · Prépare ta riposte':'Out of reach · Get ready to counter.',
 'Garde ouverte ! Enchaîne les frappes avec A':'Guard down! Tap A to chain hits.',
 'Approche du bouclier pour provoquer son coup':'Approach the shield to bait a strike.',
 'Relâche A pour balayer autour de toi':'Release A to sweep around you.',
 'Esquive le poing avec B':'Dodge the punch with B.',
 'Caisse brisée · Vie restaurée':'Crate broken · Health restored',
 'Maintiens A pour charger le balayage':'Hold A to charge a sweep.',
 'Brise une caisse avec A pour te soigner':'Break a crate with A to heal.',
 'Aligne-toi avec haut et bas · Tape A trois fois':'Line up with up and down · Tap A three times.',
 'A répété : combo · A maintenu puis relâché : balayage':'Tap A for a combo · Hold and release for a sweep.',
 'Lâcher':'Release','Frapper':'Strike','Repos':'Rest','Esquive':'Dodge',
 'Seul, ou chacun son tour depuis les deux rives ?':'Play solo or take turns from opposite banks?',
 'Seul':'Solo','À deux':'Duo','Le choix':'Choose','Le givre recule…':'The frost recedes…','Enfin réunis !':'Together again!',
 'B pour défaire jusqu’au retour de la luciole':'Press B to undo until the firefly returns.',
 'Impasse. Déroule le fil avec B.':'Dead end. Press B to unwind the thread.',
 'Suis la luciole dorée.':'Follow the golden firefly.','Vise une feuille libre. B défait le dernier bond.':'Aim for a free pad. B undoes your last hop.',
 'Lotus d’or si tu finis sans luciole ni retour.':'Finish without hints or undoing for a golden lotus.',
 'Luciole':'Hint','Défaire':'Undo','Premier dégel':'First thaw','Deux voix':'Two voices',
 'Choisis ton style':'Pick a style','A étend la frappe · B soigne à chaque parade':'A extends your strike · B heals on each parry',
 'Onde':'Wave','Garde':'Guard','B sans bouger pour te soigner en parant':'Stand still and press B to parry and heal.',
 'Maintiens A pour frapper toute la zone':'Hold A to strike the entire area.',
 'Approche des scarabées et maintiens A':'Approach the beetles and hold A.',
 'Le métal cède. Prépare la suite.':'The metal cracks. Get ready.',
 'Reste dans le cercle au prochain coup':'Stay in the circle for the next strike.',
 'Attends la cible, puis sors du cercle.':'Wait for the target, then step out.',
 'Sors du cercle maintenant !':'Leave the circle now!',
 'Verrou fermé. Évite le prochain coup.':'Still locked. Dodge the next strike.',
 'Près du poing, maintiens A pour frapper':'Move near the fist and hold A to strike.',
 'Maintenant ! B sans bouger':'Now! Press B without moving.',
 'Reste au centre. Pare quand le cercle bleuit':'Stay centred. Parry as the ring turns blue.',
 'Sors du cercle avec le stick et B':'Move and press B to escape the circle.',
 'B seul pour parer, stick et B pour esquiver':'B to parry · Move and press B to dodge.',
 'Briser':'Break','Sauver':'Save','Parer':'Parry','Parade':'Parry',
 'Trop tôt. Attends que les cercles se touchent.':'Too early. Wait for the rings to touch.',
 'Un peu tard. Réessaie cette note.':'Too late. Try that note again.',
 'Regarde la lettre au centre du cercle.':'Check the letter inside the ring.',
 'Le petit est libre. Sa mère répond près du bac.':'The calf is free. Its mother calls from the ferry.',
 'Trop tendu ! Maintiens B avant le rouge.':'Too tight! Hold B before the red zone.',
 'Au bord, tiens B pour franchir la passe.':'Hold B at the edge to cross the gap.',
 'Prends de l’élan et saute au bord du quai.':'Take a running jump from the edge.',
 'Le bac dérive. Rejoins le treuil !':'The ferry is drifting! Get to the winch!',
 'Son chant peut guider le bac.':'The whale song can guide the ferry.',
 'Le câble du treuil va céder. Vite !':'The cable is about to snap. Hurry!',
 'Va vers la droite. Saute au bout du quai.':'Move right. Jump at the end of the pier.',
 'Rejoins le hublot rouge.':'Reach the red porthole.',
 'Garde B enfoncé. Le câble va te relancer.':'Hold B. The rope will swing you forward.',
 'Dirige ton saut vers le quai.':'Aim your jump towards the pier.',
 'Tiens B près de l’anneau doré.':'Hold B near the golden ring.',
 'Saute vers le prochain ponton.':'Jump to the next jetty.','Continue à droite vers le bac.':'Keep going right towards the ferry.',
 'Sauter':'Jump','Grappin':'Grapple','Petit sauvé':'Calf rescued','Libérer':'Free','Filer':'Rush',
 'Le bateau se rapproche des récifs.':'The ferry is drifting towards the reef.',
 'Quand les anneaux se croisent, presse la touche indiquée.':'Press the marked button when the rings meet.',
 'Aigu':'High','Grave':'Low','Freiner':'Brake','Tiens A dans le vert. Freine avec B avant le rouge.':'Hold A in green. Brake with B before red.',
 '« Tu as vu, j’ai gardé ton gant ! »':'“Look, I kept your glove!”','La mère pousse le bac à quai.':'The mother nudges the ferry to shore.',
 'Le câble tient bon.':'The cable holds.','Reprise au dernier ponton.':'Back to the last jetty.',
 'Les filets':'The nets','La dernière passe':'The last crossing'
}))labels.set(fr,en);
patterns.push(
 [/^Guide (.+) à droite, vers les deux passes\.$/,'Guide $1 right to the two channels.'],
 [/^(Filet|Air) · (\d+) %$/,(_,m,v)=>(m==='Filet'?'Net':'Air')+' · '+v+'%'],
 [/^Sonne le gong ou rends la cloche à (.+)$/,'Ring the gong or return the bell to $1.'],
 [/^Vie (\d+\/7) · (Combo|Rue) (.+)$/,(_,v,k,n)=>'HP '+v+' · '+(k==='Rue'?'Street':'Combo')+' '+n],
 [/^Lotus d’or ! (.+)$/,(_,line)=>'Golden lotus! '+translate(line)],
 [/^(.+) se réveille !$/,'$1 wakes up!'],[/^Au tour de (.+)\. Vise une feuille libre\.$/,'$1 to play. Aim for a free pad.'],
 [/^Un coup de stick par feuille\. Vise (.+)\.$/,'One move per pad. Head towards $1.'],
 [/^Fleuris tout et finis près de (.+)\.$/,'Bloom every pad and finish near $1.'],
 [/^(\d+) \/ 3 lotus d’or$/,'$1 / 3 golden lotuses'],
 [/^Que faire de (.+) \? A brise, B sauve$/,'$1’s fate · A to break, B to save'],
 [/^(.+) reprend la mélodie…$/,'$1 picks up the tune…'],
 [/^Vie (\d+\/5) · (.+)$/,(_,v,n)=>'HP '+v+' · '+n.replace(/^Nuée /,'Swarm ').replace(/^Verrous /,'Locks ').replace(/^Fractures /,'Cracks ')],
 [/^(.+) : « Le petit est pris dans le filet ! »$/,'$1 says “The calf is trapped in the net!”']
);

for(const [fr,en] of Object.entries({
 'Continuer':'Continue','Entrer':'Enter','Parler':'Talk','Offrir':'Give','Fête':'Party','Bilan':'Progress','Carotte':'Carrot','Fleur':'Flower','Récolter':'Harvest','Observer':'Inspect',
 'Sur la place, lance la fête quand tu veux.':'Start the party in the square when ready.',
 'Récolte les plants mûrs avec A.':'Pick ripe crops with A.',
 'Entre et peins ton toit à l’établi.':'Go inside and paint the roof at the workbench.',
 'Sème une carotte avec A.':'Plant a carrot with A.','Sème une fleur avec B.':'Plant a flower with B.',
 'Entre dans la maison et va au lit.':'Go inside and get some sleep.',
 'Je répare les guirlandes de ta grand-mère.':'I’m fixing your grandma’s garlands.',
 'J’ai trouvé nos initiales sous la grande table.':'I found our initials under the big table.',
 'Ce soir, j’accroche les lampions à ta fenêtre.':'Tonight I’ll hang lanterns in your window.',
 'Je cherche le cahier de recettes de ta grand-mère.':'I’m looking for your grandma’s cookbook.',
 'La recette de sa soupe était cachée dans un livre de musique.':'Her soup recipe was inside a songbook.',
 'J’ai gardé le premier bol pour toi.':'I saved the first bowl for you.',
 'La pluie donne une double récolte.':'Rain doubles your harvest.',
 'Une nuit suffit pour faire pousser tes graines.':'Your seeds grow overnight.',
 'La pousse sera mûre demain. Va dormir à la maison, au nord.':'It’ll be ready tomorrow. Sleep in the house to the north.',
 'Tu m’as déjà fait un cadeau aujourd’hui. Reviens demain, je serai là.':'You’ve already given me a gift today. Come back tomorrow!',
 'Ton panier est vide. Sème au jardin, dors à la maison, puis récolte.':'Your basket is empty. Plant seeds, sleep at home, then harvest.',
 'Mon cadeau préféré ? Une carotte croquante.':'My favourite gift? A crunchy carrot.',
 'Mon cadeau préféré ? Une fleur du jardin.':'My favourite gift? A garden flower.',
 'Préparatifs':'Preparations','La fête du hameau':'Village party','Lison et Malo sont prêts. On invite tout le village ?':'Lison and Malo are ready. Shall we invite the whole village?',
 'Oui':'Yes','Plus tard':'Later','Tu n’en as plus dans ton panier. Tu peux revenir avec un autre cadeau.':'You’re out of those. You can come back with another gift.',
 'Quelle belle carotte ! Je vais en faire des rubans.':'What a lovely carrot! I’ll cut it into ribbons.',
 'Je la glisse dans mon carnet, entre deux pages.':'I’ll press it between the pages of my notebook.',
 'Merci, tu as pensé à moi !':'Thanks for thinking of me!',
 'On sort les marmites ou les instruments ?':'Shall we bring out the pots or the instruments?',
 'Grande tablée':'Feast','Bal des fleurs':'Flower ball','Établi':'Workbench',
 'Quelle couleur pour les tuiles de ta maison ?':'Which colour for your roof tiles?',
 'Bleu du lac':'Lake blue','Rouge coquelicot':'Poppy red','Lit':'Bed','Dormir':'Sleep','Rester debout':'Stay up',
 'Tes plants seront mûrs demain matin. Tu garderas tout ton panier.':'Your crops will be ready in the morning. You keep everything in your basket.',
 'Cuisine':'Kitchen','Dans le panier de mamie, il reste une carotte pour tes voisins. Tu la prends.':'You pick up the last carrot in Grandma’s basket for your neighbours.',
 'Sur le carnet de mamie, une note au crayon. « Les jours de pluie, la récolte est double. »':'A pencil note in Grandma’s book reads “Rainy days mean double harvests.”',
 'Cuisiner':'Cook','Décorer':'Decorate','Sortir':'Leave','Fouiller':'Search',
 'Regarde dans le panier de mamie.':'Check Grandma’s basket.','Choisis la couleur du toit.':'Pick a roof colour.',
 'Repose-toi pour passer au jour suivant.':'Sleep until tomorrow.',
 'La soupe est servie.':'Soup is served.','Prépare un repas pour la maison.':'Cook a meal for the household.',
 'La lanterne est allumée.':'The lantern is lit.','Répare la lanterne.':'Fix the lantern.',
 'Le soleil se lève.':'The sun is rising.','Repose-toi un instant.':'Rest a little.',
 'Cuisine à gauche, établi au fond, lit à droite.':'Kitchen on the left, workbench ahead, bed on the right.',
 'Nord':'North','Est':'East','Sud':'South','Ouest':'West','Sortie':'Exit',
 'L’étoile polaire me montre.':'The North Star points my way.',
 'Le soleil se lève de mon côté.':'The sun rises on my side.',
 'À midi, en France, le soleil est de mon côté.':'At noon in France, the sun is on my side.',
 'Le soleil se couche chez moi.':'The sun sets on my side.',
 'Compris':'Got it','En duo':'Duet','Garder le souvenir':'Keep it','Je m’en occupe':'I’m on it',
 'Tout est livré. Et maintenant ?':'All delivered. What now?',
 'Tu les as tous trouvés. Et maintenant ?':'You found them all. What now?',
 'Repartir':'Return','La pierre gravée':'The carved stone','En route':'Let’s go','Un faux accord':'Off key',
 'Tu as déjà pris soin de ce coin de la maison.':'You’ve already taken care of this spot.',
 'La marmite frémit. Tu laisses un bol de soupe pour le retour de ton voisin.':'The pot is simmering. You leave a bowl for your neighbour.',
 'Tu remplaces la mèche. La lanterne éclaire toute la table.':'You replace the wick. The lantern lights up the table.',
 'Après un somme, tu ouvres les rideaux. La lumière entre dans la pièce.':'After a nap, you open the curtains. Light fills the room.',
 'Lire l’indice':'Read clue','Porte chaque colis au sanctuaire indiqué avant de prendre le suivant.':'Take each parcel to its shrine before picking up another.',
 'Merci pour la soupe. Elle est encore chaude !':'Thanks for the soup. It’s still hot!',
 'Je vois ma fenêtre depuis le quai grâce à toi.':'Thanks to you, I can see my window from the pier.',
 'Ma porte est ouverte. Tu peux te reposer ou rallumer la lanterne.':'My door is open. Rest or light the lantern.',
 'Rencontre':'Encounter','Suis l’ordre des numéros.':'Follow the numbers in order.',
 'Prends un colis à livrer.':'Pick up a parcel to deliver.',
 'Souvenir':'Keepsake','Sanctuaire':'Shrine','Donner':'Give','Prendre':'Take','Livrer':'Deliver',
 'Lire':'Read','Sonner':'Ring','Ouvrir':'Open','Revoir':'Review','Quête':'Quest'
}))labels.set(fr,en);
const direction=word=>labels.get(word[0].toUpperCase()+word.slice(1));
patterns.push(
 [/^Jour (\d+) · Carottes (\d+) · Fleurs (\d+)$/,'Day $1 · Carrots $2 · Flowers $3'],
 [/^Jour (\d+) · Chez toi$/,'Day $1 · Home'],[/^Maison (\d+)( · \d\/3)?$/,'House $1$2'],
 [/^Offre à (.+) une (fleur|carotte)\.$/,(_,n,t)=>'Give '+n+' a '+translate(t==='fleur'?'Fleur':'Carotte').toLowerCase()+'.'],
 [/^(Carotte|Fleur) \((\d+)\)$/,(_,k,n)=>translate(k)+' ('+n+')'],
 [/^(.+?) (?:J’adore les (fleurs|carottes)\. )?Amitié (\d+\/\d+)\.$/,(_,l,k,n)=>translate(l)+(k?' I love '+(k==='fleurs'?'flowers':'carrots')+'.':'')+' Friendship '+n+'.'],
 [/^Jour (\d+) \(4 minimum\) · Récoltes (.+) · Toit (bleu|rouge|à peindre)$/,(_,d,n,r)=>'Day '+d+' (min. 4) · Harvest '+n+' · Roof '+({bleu:'blue',rouge:'red'}[r]||'unpainted')],
 [/^A pour entrer, B pour parler à (.+)\.$/,'A to enter, B to talk to $1.'],
 [/^A pour entrer chez (.+)\.$/,'Press A to enter $1’s house.'],[/^A pour parler à (.+)\.$/,'Press A to talk to $1.'],
 [/^Cherche le coffre sur la côte (nord|sud)-(est|ouest)\.$/,(_,a,b)=>'Find the chest on the '+(direction(a)+direction(b)).toLowerCase()+' coast.'],
 [/^Va parler à (.+) sur la place\.$/,'Talk to $1 in the square.'],
 [/^Ramasse (\d+) colis pour (.+)\.$/,'Collect $1 parcels for $2.'],
 [/^Livre ce colis au sanctuaire (Nord|Est|Sud|Ouest)\.$/,(_,d)=>'Deliver the parcel to the '+direction(d)+' shrine.'],
 [/^Retourne voir (.+)\.$/,'Return to $1.'],[/^Rapporte les colis à (.+)\.$/,'Take the parcels to $1.'],
 [/^Sanctuaire (Nord|Est|Sud|Ouest)$/,(_,d)=>direction(d)+' shrine'],
 [/^Retrouve (.+) sur la place\.$/,'Meet $1 in the square.'],[/^Cloches · (\d\/3)$/,'Bells · $1'],
 [/^Je fais face au sanctuaire (Nord|Est|Sud|Ouest), de l’autre côté du village\.$/,(_,d)=>'I face the '+direction(d)+' shrine across the village.'],
 [/^Depuis la place, regarde vers le (nord|est|sud|ouest)\. Prends à droite\.$/,(_,d)=>'Face '+direction(d).toLowerCase()+' from the square. Turn right.'],
 [/^Commence par (.+), termine par (.+)\.$/,'Start with $1 and end with $2.'],
 [/^À lire de droite à gauche : (.+)$/,'Read right to left · $1'],
 [/^Ce n’est pas le bon colis\. Voici les numéros qui restent, dans l’ordre\. (.+)$/,'Wrong parcel. Remaining numbers in order · $1'],
 [/^Retiens l’ordre des colis\. Loin des colis, appuie sur A pour le revoir\. (.+)$/,'Remember the order. Press A away from parcels to check · $1'],
 [/^Réessaie depuis le début\. (.+)$/,'Start again. $1'],[/^Rejoue ces notes\. (.+)$/,'Play these notes back. $1'],
 [/^Ce sanctuaire est muet\. Cherche du côté (nord|est|sud|ouest) de l’île\.$/,(_,d)=>'This shrine is silent. Try the '+direction(d).toLowerCase()+' side of the island.'],
 [/^Fais sonner les trois cloches\. (.+)$/,(_,t)=>'Ring all three bells. '+translate(t)],
 [/^La prochaine note est (.+)\. Les cloches déjà accordées gardent leur note\.$/,'The next note is $1. Tuned bells keep their notes.']
);

for(const [fr,en] of Object.entries({
 // Fog Watch
 'Attirer':'Pull','Courir':'Run','Réparer':'Repair','Écouter':'Listen','Isoler':'Insulate','Allumer':'Light','Éclairer':'Shine',
 'Radio en panne ! Maintiens A sous la bobine dorée':'The radio is dead! Hold A under the golden coil.',
 'Maintiens A pour réparer la radio':'Hold A to fix the radio.',
 'Porte la bobine au poste à droite':'Carry the coil to the station on the right.',
 'Court-circuit ! Reprends la bobine dorée':'Short circuit! Grab the golden coil again.',
 'SOS cabine ! Maintiens A dans la zone verte':'SOS from the cabin! Hold A in the green band.',
 'Gauche et droite pour viser la fréquence verte':'Move left or right to find the green band.',
 'Gants isolants ! Garde B et traverse vers la droite':'Insulated gloves! Hold B and cross to the right.',
 'Au projecteur à droite, appuie sur A':'Reach the searchlight on the right and press A.',
 'Décharge ! Garde B jusqu’au bout du câble':'Shock! Hold B all the way along the cable.',
 'Haut et bas pour éclairer la cabine avec A':'Move up or down, then light the cabin with A.',
 'Sauvetage réussi ! La cabine est vide':'Rescue complete! Everyone is out.',
 'Décharge fatale. Traverse avec B enfoncé':'One shock too many. Hold B as you cross.',
 'Panne totale. Vise la bobine dorée':'Total blackout. Go for the golden coil.',
 'Visée plus tolérante':'Steadier aim','Gants plus souples':'Nimble gloves','Marche accélérée':'Faster walk',
 // Fold the Sky
 'Nacelle bloquée. Rejouer relance la mission.':'The gondola is stuck. Play again to retry.',
 'La nacelle rejoint la rive droite.':'The gondola is heading for the far bank.',
 'Garde cette position pour passer la porte.':'Stay on this side to clear the gate.',
 'A pour passer sous la nacelle.':'Press A to hang below the gondola.','A pour passer sur la nacelle.':'Press A to stand on the gondola.',
 'Obstacle ! B pour repartir, puis A pour pivoter.':'Blocked! Press B to go again, then A to flip.',
 'A pour rejoindre le sol.':'Press A to drop to the ground.','A pour rejoindre le plafond.':'Press A to flip to the ceiling.',
 'Va au bord droit de cette île.':'Go to the right edge of this island.','B pour monter dans la nacelle.':'Press B to board the gondola.',
 'B pour fixer le sceau.':'Press B to set the seal.',
 'Va à gauche vers le cristal qui brille.':'Go left to the glowing crystal.','Va à droite vers le cristal qui brille.':'Go right to the glowing crystal.',
 'Les deux parties du pont se rejoignent.':'The two halves of the bridge are joining.',
 'A pour redescendre sur le pont.':'Press A to drop back onto the bridge.',
 'Inverser':'Flip','Appeler':'Call','Embarquer':'Board','Ancrer':'Anchor','Pont relié':'Bridge joined',
 'Garde B enfoncé pour ralentir':'Hold B to slow down','Sceaux plus larges':'Wider seals','Appel plus lointain':'Longer call','Adhérence à la nacelle':'Gondola grip',
 // Reef Patrol
 'Banc plus rapide':'Faster shoal','Appel élargi':'Wider call','Sabre élargi':'Wider sabre','Sabre':'Sabre',
 'Évite les chocs ou protège-toi avec A.':'Dodge the hits or guard with A.',
 'Les deux tortues ont retrouvé le récif !':'Both turtles are home on the reef!',
 'Garde A enfoncé pour te défendre.':'Hold A to defend yourself.',
 'Rejoins le trait doré puis maintiens A.':'Reach the golden line, then hold A.',
 'Aligne-toi sur le boulet et maintiens A.':'Line up with the cannonball and hold A.',
 'B près de chaque tortue. A écarte les méduses.':'Press B by each turtle. A clears the jellyfish.',
 'Maintiens B et guide-les au corail à gauche.':'Hold B and lead them left to the coral.',
 // Bassline Express
 'Basse':'Bass','Clavier':'Keys','Cuivres':'Brass','Aiguiller':'Switch','Rattraper':'Catch up',
 'Aiguillages manqués. Rejouer relance la mission.':'Too many missed switches. Play again to retry.',
 'Groupe au complet. Le concert commence !':'The band is complete. Showtime!','Les trois voix jouent ensemble !':'All three are playing together!',
 'Rattrape le signal ! Vers le haut puis B.':'Catch the signal! Go up, then B.','Rattrape le signal ! Vers le bas puis B.':'Catch the signal! Go down, then B.',
 'Mauvaise voie. Choisis le haut.':'Wrong track. Take the upper one.','Mauvaise voie. Choisis le bas.':'Wrong track. Take the lower one.',
 'Temps manqué. Nouvel essai au prochain signal.':'Missed the beat. Try again at the next signal.',
 'Vers le haut pour choisir la voie éclairée.':'Move up to the lit track.','Vers le bas pour choisir la voie éclairée.':'Move down to the lit track.',
 'Maintenant ! Appuie sur A.':'Now! Press A.','Appuie sur A quand les cercles se rejoignent.':'Press A when the rings meet.',
 'Tempo plus souple et seconde chance':'Looser timing and a second chance','Seconde chance avec B après un raté':'Press B after a miss for a second chance',
 // Moon Paws
 'Duo accéléré':'Faster duo','Flamme élargie':'Wider flame','Flamme durable':'Lasting flame',
 'Saute au-dessus des ombres avec A.':'Jump over the shadows with A.','Le chaton a retrouvé la maison.':'The kitten is home.',
 'Garde B enfoncé pour remplir le cercle vert.':'Hold B to fill the green ring.',
 'Reviens à la lanterne et garde B enfoncé.':'Go back to the lantern and hold B.',
 'A pour sauter. Le chemin vert rend un cœur.':'Press A to jump. The green path restores a heart.',
 'Haut ou bas, puis droite. Le vert rend un cœur.':'Go up or down, then right. Green restores a heart.',
 'Vers l’étoile. A saute les ombres.':'Head for the star. Press A to jump the shadows.',
 'Reviens sous la lanterne et appuie sur B.':'Go back under the lantern and press B.',
 'Reste sous la lanterne verte et maintiens B.':'Stay under the green lantern and hold B.',
 'Allume la lanterne avec B pour le chaton.':'Light the lantern with B for the kitten.',
 'Vers la porte à droite. A saute les ombres.':'Head right to the door. Press A to jump the shadows.',
 'Attends le chaton sous la porte.':'Wait for the kitten in the doorway.',
 // Echo Island
 'Le chant s’est éteint. Reprends les deux airs.':'The song has faded. Start both tunes again.',
 'Les deux îles se répondent de nouveau.':'The two islands are singing to each other again.',
 'Fausse note. Écoute à nouveau le motif.':'Wrong note. Listen to the pattern again.',
 'Mémorise les notes qui s’allument.':'Remember the notes as they light up.',
 'À toi de jouer avec A et B. Bas pour réécouter.':'Your turn with A and B. Down to hear it again.',
 'A grave':'Low note','B aigu':'High note','Pas plus rapide':'Faster steps','Portée accrue':'Longer reach','Deux essais de plus':'Two extra tries',
 'Traverse le pont vers le second sanctuaire →':'Cross the bridge to the second shrine →','Traverse le pont vers le second sanctuaire ←':'Cross the bridge to the second shrine ←',
 'Rallume le signal au milieu du pont →':'Relight the beacon halfway across →','Rallume le signal au milieu du pont ←':'Relight the beacon halfway across ←',
 'Écoute le chant de la seconde île · A':'Listen to the second island’s song · A',
 'Réunis les deux chants pour éclairer le pont · A':'Join both songs to light the bridge · A',
 // Tides
 'Remplir':'Fill','Vider':'Drain','Réglage plus souple':'Easier levels',
 'Les pêcheurs sont rentrés au port.':'The crew is safe in the harbour.',
 'Trop haut. Les écluses sont bloquées.':'Too high. The locks are jammed.','Trop bas. Les écluses sont bloquées.':'Too low. The locks are jammed.',
 'Trop haut ! Reprends au repère vert.':'Too high! Go back to the green mark.','Trop bas ! Reprends au repère vert.':'Too low! Go back to the green mark.',
 'Le sas est ouvert. Suis le bateau vers la droite.':'The lock is open. Follow the boat to the right.',
 'Relâche les vannes pour ouvrir le sas.':'Release the valves to open the lock.',
 'Rejoins la roue illuminée →':'Go to the lit wheel →','Rejoins la roue illuminée ←':'Go to the lit wheel ←',
 'Maintiens A pour monter au repère vert.':'Hold A to raise it to the green mark.','Maintiens B pour descendre au repère vert.':'Hold B to lower it to the green mark.',
 // Village, once the garden has its own fence
 'Ton panier est vide. Sème au potager, dors à la maison, puis récolte.':'Your basket is empty. Plant in the garden, sleep at home, then harvest.'
}))if(!labels.has(fr))labels.set(fr,en);
patterns.push(
 [/^(\d+) %$/,'$1%'],[/^Énergie (\d+)$/,'Energy $1'],
 [/^(.+) a retrouvé sa maison !$/,'$1 is home again!'],[/^(.+) est à la maison !$/,'$1 is home!'],
 [/^Retourne à gauche, près de (.+)\.$/,'Go back left, close to $1.'],[/^B maintenu, guide (.+) vers la droite\.$/,'Hold B and lead $1 to the right.'],
 [/^(\d+) \/ 4 sceaux$/,'$1 / 4 seals'],
 [/^((?:\d+\/\d+ · )?)(\d+) essais?$/,(_,head,n)=>head+n+(n==='1'?' try':' tries')],
 [/^Vie (\d+) (Filet|Libres|Abri) (\d+\/2)$/,(_,v,k,n)=>'HP '+v+' '+({Filet:'Net',Libres:'Free',Abri:'Safe'})[k]+' '+n],
 [/^Vie (\d+ · \d+\/3)$/,'HP $1'],
 [/^(.+) rejoint le groupe !$/,(_,n)=>translate(n)+' joins the band!'],[/^(.+) en approche\. Le train ralentit\.$/,(_,n)=>translate(n)+' coming up. The train is slowing down.'],
 [/^(.+) te montre le sanctuaire( [→←])$/,'$1 shows you the shrine$2'],[/^Écoute le chant de (.+) · A$/,'Listen to $1’s song · A']
);
