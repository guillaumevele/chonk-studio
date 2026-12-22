import {tales} from './tales.js';

// English words for the same three stories. Casts, colours, duel styles and the
// order of the two answers come from tales.js, so both languages play the same game.
const words = {
  harbor:{
    title:'The red glove',place:'Whalesong Harbour',
    story:'The last ferry is waiting offshore. {rival} has closed the channel. Behind a porthole, a small hand is waving a red glove.',
    friends:[
      {role:'Fisherman',
        thanks:'Thank you, {hero}. I knitted those gloves. A bit too big, so they would last two winters.',
        line:'My daughter’s glove! {hero}, help me pull this cable. We’re putting the lifeboat in the water.',
        choices:[
          {label:'Pull the cable together',reply:'She floats! Here, a flask of {tonic}. Keep it warm under your jacket.'},
          {label:'Take the sea wall alone',reply:'Then take {blade} from the chest. Even a tow cable is no match for it.'}
        ]},
      {role:'Diver',
        thanks:'Thank you. Three notes are enough to guide the whale and her calf away from the channel.',
        line:'Put your ear to the dock. One big breath, then a tiny one. Can you hear them?',
        choices:[
          {label:'Listen under the boards',reply:'A whale and her calf. Take {charm}. Three notes and they’ll follow the sound to the bay.'},
          {label:'Quick, something for the crossing!',reply:'Two flasks of {tonic}, in my bag. Watch out for what’s swimming under the ferry!'}
        ]}
    ],
    rival:{role:'Harbour captain',line:'The propeller nearly hit the calf. While it swims here, the ferry stays out. And so do you!'},
    items:{tonic:'quince juice',charm:'Mist flute',blade:'Salt fang'},
    victory:'After the duel, {hero} has the engine cut. The ferry comes home under oars. On the dock, {first} holds a small gloved hand.',
    peace:'Three notes. Two breaths. The whales follow {second} to the bay. {rival} opens the channel. {first} opens both arms.'
  },
  grove:{
    title:'The sowing soup',place:'Spoonwood',
    story:'The whole village is queuing for a pot of clear water. {rival} won’t give up the last squashes in the garden.',
    friends:[
      {role:'Cook',
        thanks:'Ah, I used to drink that after school! The first ladle is yours.',
        line:'The fire is dying, {hero}. Will you help me bring in the wood before it rains?',
        choices:[
          {label:'Carry the logs with {first}',reply:'It’s crackling already! Here’s a flask of {tonic}. One sip will put you back on your feet.'},
          {label:'Cut through the hedge alone',reply:'Take {blade} from the chopping block. And if you meet a carrot on the way, think of me!'}
        ]},
      {role:'Gardener',
        thanks:'Thank you! You can put {rival} at ease. Last year’s seeds have sprouted behind the hedge.',
        line:'I found a packet of last year’s seeds. Do you want to know what I did with them?',
        choices:[
          {label:'Hear the rest',reply:'They sprouted behind the hedge! Take {charm}. Show this shoot to {rival}.'},
          {label:'Supplies first, I’m in a hurry!',reply:'I have two flasks of {tonic} left. Bring back the bottles, I grow my seedlings in them.'}
        ]}
    ],
    rival:{role:'Garden keeper',line:'These squashes are all the seed we have. If they end up in the pot, what will we sow in spring?'},
    items:{tonic:'blackberry syrup',charm:'Golden sprout',blade:'Briar cutter'},
    victory:'The hedge gives way. {hero} brings the squashes and {first} serves the soup. By candlelight, they pick the seeds from the peelings.',
    peace:'At the sight of the young shoot, {rival} opens the garden. They eat under the trees. Tomorrow they’ll help {second} plant it out.'
  },
  summit:{
    title:'The string in the mist',place:'Needle Pass',
    story:'A child is missing. The rescue plane is waiting on the runway. A giant kite is blocking the way, and {rival} is holding the string.',
    friends:[
      {role:'Rescue pilot',
        thanks:'Thank you, my fingers feel better. I can finally buckle my helmet.',
        line:'I can fly over the ravine, but the wings are iced up. {hero}, will you scrape the ice with me?',
        choices:[
          {label:'De-ice the wings together',reply:'The flaps are moving at last! Take a flask of {tonic}. It warms your fingers.'},
          {label:'Head for the runway alone',reply:'Take {blade}. It bites into the ice, even in this cold.'}
        ]},
      {role:'Mountain guide',
        thanks:'Thank you. See the cable on the old mast? We can slide the kite along it and clear the runway.',
        line:'When the mist swallows the path, the old mast is still there above us. Look closely…',
        choices:[
          {label:'Look where {second} is looking',reply:'See the cable up to the mast? With {charm}, we can slide the kite along it.'},
          {label:'No time, any supplies?',reply:'Will two flasks of {tonic} do? Keep them under your coat so they don’t freeze.'}
        ]}
    ],
    rival:{role:'Keeper of the pass',line:'That’s my little sister down there! She knows this kite. Touch the string and she loses her only landmark.'},
    items:{tonic:'snow tea',charm:'Golden pulley',blade:'Frost pick'},
    victory:'{hero} folds the kite. From the sky, {first} spots two arms waving among the firs. On the way back, the child sleeps in the cockpit.',
    peace:'The kite slides up to the mast. The runway is clear. Before the plane even takes off, a small voice calls {rival} from the path.'
  }
};

export const talesEN = Object.fromEntries(Object.entries(tales).map(([biome,base])=>{
  const en=words[biome];
  return [biome,{...base,...en,
    friends:base.friends.map((friend,i)=>({...friend,...en.friends[i]})),
    rival:{...base.rival,...en.rival}
  }];
}));
