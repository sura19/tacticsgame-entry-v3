// data-upgrades.js — nine draftable garden upgrades. After every
// cleared mission or skirmish wave the player picks 1 of 3; every
// entry is a real rule checked by combat, movement or healing code.

export const UPGRADES = [
  { id: 'sharp-shears', icon: '✂', name: 'Sharper Shears', desc: '+1 damage for every gardener.' },
  { id: 'thick-straw', icon: '🌾', name: 'Thicker Straw', desc: '+5 max HP and heal 5, whole crew.' },
  { id: 'swift-boots', icon: '🥾', name: 'Swift Wellies', desc: '+1 movement for every gardener.' },
  { id: 'bee-balm', icon: '🐝', name: 'Bee Balm', desc: 'Marked pests take +2 extra damage.' },
  { id: 'deep-roots', icon: '🌱', name: 'Deep Roots', desc: 'Flowerbed cover improves to −35% to be hit.' },
  { id: 'compost-tea', icon: '🫖', name: 'Compost Tea', desc: 'Mend and sprinklers heal +3 more.' },
  { id: 'heavy-hose', icon: '💦', name: 'Heavy Hose', desc: 'All pushes shove 1 tile farther.' },
  { id: 'sun-catcher', icon: '☀', name: 'Sun Catcher', desc: '+15% critical chance for every gardener.' },
  { id: 'honey-jars', icon: '🍯', name: 'Honey Jars', desc: 'Shields are 4 points stronger.' },
];
