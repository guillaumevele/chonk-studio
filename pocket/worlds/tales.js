// The order of the two answers is part of the rules. The first earns trust,
// the second trades the conversation for an immediate advantage in the duel.
// Keep the names as tokens so changing the cast also changes the dialogue.
export const tales = {
  harbor: {
    title: 'Le gant rouge', place: 'Le port des Souffleurs',
    hero: 'Mina', kind: 'keeper', color: '#ffc34c', sky: '#345179', accent: '#ff8053',
    story: 'Le dernier bac attend au large. {rival} a barré le chenal. Derrière un hublot, une petite main agite un gant rouge.',
    friends: [
      {
        name: 'Kéo', kind: 'fox', color: '#df8046', role: 'Pêcheur',
        thanks: 'Merci, {hero}. Je lui ai tricoté ces gants. Un peu grands, pour qu’ils durent deux hivers.',
        line: 'Le gant de ma fille ! {hero}, aide-moi à tirer sur ce câble. On va mettre la barque de secours à l’eau.',
        choices: [
          { label: 'Tirer ensemble sur le câble', reply: 'Elle flotte ! Tiens, une fiole de {tonic}. Garde-la au chaud sous ta veste.' },
          { label: 'Passer par la digue sans aide', reply: 'Alors prends {blade} dans le coffre. Même un câble de remorque ne lui résiste pas.' }
        ]
      },
      {
        name: 'Pia', kind: 'diver', color: '#4eb5bb', role: 'Plongeuse',
        thanks: 'Merci. Trois notes suffisent pour guider la baleine et son petit loin du chenal.',
        line: 'Pose ton oreille contre le quai. Un grand souffle, puis un tout petit. Tu les entends ?',
        choices: [
          { label: 'Écouter sous les planches', reply: 'Une baleine et son petit. Prends {charm}. Trois notes et ils suivront le son vers la baie.' },
          { label: 'Vite, de quoi tenir en mer !', reply: 'Deux fioles de {tonic}, dans ma sacoche. Attention à ce qui nage sous le bac !' }
        ]
      }
    ],
    rival: {
      name: 'Tess', kind: 'pilot', color: '#e65d42', style: 'storm', role: 'Capitaine du port',
      line: 'L’hélice a frôlé le baleineau. Tant qu’il nage ici, le bac ne passera pas. Et toi non plus !'
    },
    items: { tonic: 'jus de coing', charm: 'Flûte de brume', blade: 'Dent de sel' },
    victory: 'Après le duel, {hero} fait couper le moteur. Le bac rentre à la rame. Sur le quai, {first} serre une petite main gantée.',
    peace: 'Trois notes. Deux souffles. Les baleines suivent {second} vers la baie. {rival} ouvre le chenal. {first} ouvre les bras.'
  },
  grove: {
    title: 'La soupe des semailles', place: 'Le bois des Cuillères',
    hero: 'Basile', kind: 'cat', color: '#f69c4e', sky: '#38695e', accent: '#ffd36e',
    story: 'Tout le village fait la queue devant une marmite d’eau claire. {rival} refuse de céder les dernières courges du jardin.',
    friends: [
      {
        name: 'Zélie', kind: 'keeper', color: '#ed8b48', role: 'Cuisinière',
        thanks: 'Ah, j’en buvais après l’école ! Je te garde la première louche.',
        line: 'Le feu s’éteint, {hero}. Tu me donnes un coup de main pour rentrer le bois avant la pluie ?',
        choices: [
          { label: 'Porter les bûches avec {first}', reply: 'Ça crépite déjà ! Voici une fiole de {tonic}. Une gorgée te remettra sur pied.' },
          { label: 'Fendre la haie sans aide', reply: 'Prends {blade} sur le billot. Et si tu croises une carotte en chemin, pense à moi !' }
        ]
      },
      {
        name: 'Lin', kind: 'bird', color: '#72beac', role: 'Jardinier',
        thanks: 'Merci ! Tu peux rassurer {rival}. Les graines de l’an passé ont germé derrière la haie.',
        line: 'J’ai retrouvé un sachet de graines de l’an passé. Tu veux savoir ce que j’en ai fait ?',
        choices: [
          { label: 'Écouter la suite', reply: 'Elles ont germé derrière la haie ! Prends {charm}. Montre cette pousse à {rival}.' },
          { label: 'Des provisions, ça presse !', reply: 'Il me reste deux fioles de {tonic}. Rends-moi les flacons, j’y fais germer mes graines.' }
        ]
      }
    ],
    rival: {
      name: 'Orso', kind: 'fox', color: '#bd694a', style: 'guard', role: 'Garde du potager',
      line: 'Ces courges, c’est toute notre réserve de graines. Si elles passent à la casserole, que sèmera-t-on au printemps ?'
    },
    items: { tonic: 'sirop de mûre', charm: 'Germe d’or', blade: 'Coupe-ronce' },
    victory: 'La haie cède. {hero} rapporte les courges et {first} sert la soupe. À la lueur des bougies, on trie les graines dans les épluchures.',
    peace: 'À la vue de la jeune pousse, {rival} ouvre le jardin. On mange la soupe au pied des arbres. Demain, on aidera {second} à repiquer.'
  },
  summit: {
    title: 'Le fil dans la brume', place: 'Le col des Aiguilles',
    hero: 'Lou', kind: 'mechanic', color: '#ff984e', sky: '#405583', accent: '#ffc961',
    story: 'Une enfant manque à l’appel. L’avion de secours attend sur la piste. Un cerf-volant géant lui barre le passage, et {rival} tient le fil.',
    friends: [
      {
        name: 'Véra', kind: 'pilot', color: '#f8c154', role: 'Pilote de secours',
        thanks: 'Merci, mes doigts vont mieux. J’arrive enfin à fermer les boucles de mon casque.',
        line: 'Je peux survoler le ravin, mais le gel a pris les ailes. {hero}, tu grattes la glace avec moi ?',
        choices: [
          { label: 'Dégivrer les ailes à deux', reply: 'Enfin, les volets bougent ! Prends une fiole de {tonic}. Ça réchauffe les doigts.' },
          { label: 'Rejoindre la piste sans aide', reply: 'Emporte {blade}. La lame mord dans la glace, même par ce froid.' }
        ]
      },
      {
        name: 'Senn', kind: 'cat', color: '#bc987a', role: 'Guide du col',
        thanks: 'Merci. Tu vois le câble du vieux mât ? On peut y faire glisser la voile et libérer la piste.',
        line: 'Quand la brume mange le sentier, il reste le vieux mât au-dessus de nous. Regarde bien…',
        choices: [
          { label: 'Suivre le regard de {second}', reply: 'Tu vois le câble qui monte au mât ? Avec {charm}, on peut y faire glisser le cerf-volant.' },
          { label: 'Pas le temps, de quoi tenir ?', reply: 'Deux fioles de {tonic}, ça ira ? Garde-les sous ton manteau pour éviter le gel.' }
        ]
      }
    ],
    rival: {
      name: 'Rime', kind: 'bird', color: '#6ec3d8', style: 'trick', role: 'Garde du col',
      line: 'C’est ma petite sœur, là-dessous ! Elle connaît cette voile. Si tu touches au fil, elle perd son seul repère.'
    },
    items: { tonic: 'thé des neiges', charm: 'Poulie d’or', blade: 'Pic de givre' },
    victory: '{hero} replie la voile. Du ciel, {first} voit deux bras s’agiter entre les sapins. Au retour, la petite dort dans le cockpit.',
    peace: 'La voile glisse jusqu’au mât. La piste est libre. Avant même le décollage, une petite voix appelle {rival} au bout du sentier.'
  }
};
