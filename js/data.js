/* FAMILY FIRST — Données locales (aucune API externe) */
window.FF = window.FF || {};
FF.data = {
  categories: {
    REPAS_MAISON: { label: 'Repas à domicile', emoji: '🍝' }, RESTAURANT: { label: 'Restaurant', emoji: '🍽️' },
    BARBECUE: { label: 'Barbecue', emoji: '🍖' }, WEEKEND: { label: 'Week-end', emoji: '🏕️' }, CINEMA: { label: 'Cinéma', emoji: '🎬' },
    BOWLING: { label: 'Bowling', emoji: '🎳' }, KARTING: { label: 'Karting', emoji: '🏎️' }, ESCAPE_GAME: { label: 'Escape game', emoji: '🔐' },
    PATINOIRE: { label: 'Patinoire', emoji: '⛸️' }, PARC_ATTRACTIONS: { label: 'Parc d\'attractions', emoji: '🎢' },
    EXTERIEUR: { label: 'Activité extérieure', emoji: '🌳' }, AUTRE: { label: 'Autre activité', emoji: '✨' }
  },
  statuses: {
    PROPOSE: 'Proposé', EN_VOTE: 'En vote', EN_PREPARATION: 'En préparation', CONFIRME: 'Confirmé', TERMINE: 'Terminé', ANNULE: 'Annulé'
  },
  participation: { PRESENT: { label: 'Présent', emoji: '✅' }, MAYBE: { label: 'Peut-être', emoji: '🤔' }, ABSENT: { label: 'Absent', emoji: '❌' }, NONE: { label: 'Sans réponse', emoji: '⏳' } },
  availability: { AVAILABLE: { label: 'Disponible', emoji: '🟢' }, MAYBE: { label: 'Peut-être', emoji: '🟠' }, UNAVAILABLE: { label: 'Indisponible', emoji: '🔴' }, NONE: { label: 'Non renseigné', emoji: '⚪' } },
  notifTypes: {
    POLL_NEW: { label: 'Nouveau sondage', emoji: '🗳️' }, POLL_CLOSING: { label: 'Vote à clôturer', emoji: '⏰' }, POLL_CLOSED: { label: 'Vote clôturé', emoji: '🏁' },
    EVENT_CONFIRMED: { label: 'Événement confirmé', emoji: '🎉' }, EVENT_CHANGED: { label: 'Changement (date, lieu…)', emoji: '✏️' },
    EVENT_CANCELLED: { label: 'Annulation', emoji: '🚫' }, RESPONSE_EXPECTED: { label: 'Réponse attendue', emoji: '🙋' }
  },
  themes: [
    { id: 'chill', name: 'Family Chill', insp: 'Par défaut · léger', sw: 'linear-gradient(135deg,#5b3df5,#ff7a3d)' },
    { id: 'vice', name: 'Vice Sunset', insp: 'GTA 6-inspired', sw: 'linear-gradient(135deg,#833ab4,#fd1d6c,#fcb045)' },
    { id: 'ki', name: 'Ki Explosion', insp: 'Dragon Ball-inspired', sw: 'linear-gradient(135deg,#ff8c00,#ffd60a,#1e40af)' },
    { id: 'donjon', name: 'Donjon Bleu', insp: 'Solo Leveling-inspired', sw: 'linear-gradient(135deg,#060a16,#3a0ca3,#4cc9f0)' },
    { id: 'grandlarge', name: 'Grand Large', insp: 'One Piece-inspired', sw: 'linear-gradient(135deg,#e63946,#ffd23f,#0b2545)' },
    { id: 'occulte', name: 'Énergie Occulte', insp: 'Jujutsu Kaisen-inspired', sw: 'linear-gradient(135deg,#0c0c14,#7f5af0,#e5383b)' },
    { id: 'noirorange', name: 'Noir & Orange', insp: 'Palette noir/orange', sw: 'linear-gradient(135deg,#000,#000 50%,#ff9000)' },
    { id: 'greenbeat', name: 'Green Beat', insp: 'Spotify-inspired', sw: 'linear-gradient(135deg,#121212,#1ed760)' },
    { id: 'comichero', name: 'Comic Hero', insp: 'Marvel-inspired', sw: 'linear-gradient(135deg,#e62429,#151515,#f0b429)' }
  ],
  greetings: [
    'Salut {n} ! Prêt pour la prochaine connerie ? 😎', 'Yo {n} ! On organise quoi cette fois ? 🎉', 'Hey {n} ! La tribu t\'attendait 🙌',
    'Bienvenue {n} ! Les bons moments ne s\'organisent pas tout seuls 😉', '{n}, ton canapé peut attendre. On sort ? 🛋️➡️🎳',
    'Salut {n} ! Une idée de sortie ? La roue a peut-être la réponse 🎡', 'Re-bonjour {n} ! Des votes t\'attendent peut-être 🗳️',
    'Hello {n} ! Mode conneries : activé ⚡'
  ],
  /* Citations originales écrites pour Family First (libres d'utilisation dans l'application). */
  quotes: [
    'Les meilleurs souvenirs commencent souvent par « et si on se faisait un truc ce week-end ? ».',
    'Une table trop petite pour tout le monde, c\'est le signe d\'une soirée réussie.',
    'On ne compte pas les kilomètres quand on va retrouver les siens.',
    'Les amis, c\'est la famille qu\'on se choisit… et qu\'on garde pour les barbecues.',
    'Le temps passé ensemble n\'est jamais du temps perdu, même quand on perd au bowling.',
    'Un fou rire partagé vaut mieux que mille photos parfaites.',
    'La famille, c\'est là où les histoires drôles sont racontées pour la centième fois… et font encore rire.',
    'Il y a toujours de la place pour une chaise de plus.',
    'Les petites traditions font les grandes tribus.',
    'Ce qu\'on partage se multiplie : les frites, les rires et les souvenirs.',
    'Le meilleur plan, c\'est celui où tout le monde est là.',
    'Une sortie ratée devient souvent la meilleure anecdote.',
    'On ne se souvient pas des jours ordinaires, alors rendons-les extraordinaires ensemble.',
    'Les enfants grandissent vite : profitons des parties de karting tant qu\'on gagne encore.',
    'L\'amitié, c\'est savoir qui apporte les chips sans avoir à le demander.',
    'Quatre familles, une seule tribu.',
    'Les souvenirs n\'ont pas besoin d\'être loin pour être grands.',
    'Rire ensemble est la plus courte distance entre deux maisons.',
    'Un calendrier rempli de copains vaut tous les agendas du monde.',
    'Ce qui compte, ce n\'est pas l\'activité, c\'est avec qui on la fait.',
    'Les vraies vacances commencent quand tout le monde a dit « présent ».',
    'Partager un repas, c\'est partager un peu de soi.',
    'Les liens se tissent un dîner après l\'autre.',
    'Une soirée entre amis recharge mieux que n\'importe quelle batterie.',
    'Les plus belles photos sont celles qu\'on a oublié de prendre parce qu\'on s\'amusait trop.',
    'Quand on est ensemble, même la pluie devient une aventure.',
    'Le bonheur se cache souvent dans un « vous restez manger ? ».',
    'Les années passent, les fous rires restent.',
    'On n\'a jamais trop de raisons de se retrouver.',
    'La meilleure appli de la famille, c\'est encore de se voir en vrai.',
    'Un souvenir commun, c\'est un trésor à plusieurs propriétaires.',
    'Être là, simplement : c\'est déjà beaucoup.',
    'Les week-ends sont plus longs quand on les passe ensemble.',
    'Il suffit d\'une idée et d\'un « partant ! » pour créer une journée inoubliable.',
    'Grandir ensemble, c\'est le plus beau des projets de groupe.',
    'Les meilleurs desserts sont ceux qu\'on se dispute à la fin du repas.',
    'Une tribu, c\'est des gens qui se soutiennent même quand ils trichent au Uno.',
    'La distance entre deux amis se mesure en éclats de rire.',
    'Chaque retrouvaille écrit une page de notre histoire commune.',
    'Il n\'y a pas de petit moment quand il est partagé.',
    'Ensemble, même attendre la fin du barbecue devient un bon souvenir.',
    'Les amis d\'enfance des enfants deviennent les souvenirs des parents.',
    'Organiser, c\'est déjà un peu se retrouver.',
    'Le meilleur moment de la semaine ? Celui qu\'on a prévu ensemble.',
    'Les rires d\'aujourd\'hui sont les « tu te souviens ? » de demain.',
    'Une famille unie, c\'est une équipe qui ne joue jamais à l\'extérieur.',
    'On ne choisit pas toujours le programme, mais on choisit toujours la bonne compagnie.',
    'Les bonnes idées viennent souvent après le deuxième dessert.',
    'Un « on se voit quand ? » est une petite déclaration d\'affection.',
    'Se retrouver, c\'est se rappeler qu\'on compte les uns pour les autres.',
    'Les traditions commencent toujours par une première fois.',
    'Le temps ensemble est le seul cadeau qu\'on ne peut pas emballer.'
  ],
  /* Catalogue de la roue : budget 1-3, lieu IN/OUT/BOTH, min/max participants, durée SHORT/HALF/DAY/WEEKEND */
  wheel: [
    { id: 'RESTAURANT', label: 'Restaurant', emoji: '🍽️', budget: 2, place: 'IN', min: 2, max: 30, duration: 'SHORT' },
    { id: 'CINEMA', label: 'Cinéma', emoji: '🎬', budget: 1, place: 'IN', min: 2, max: 30, duration: 'SHORT' },
    { id: 'KARTING', label: 'Karting', emoji: '🏎️', budget: 3, place: 'BOTH', min: 4, max: 20, duration: 'HALF' },
    { id: 'ESCAPE_GAME', label: 'Escape game', emoji: '🔐', budget: 2, place: 'IN', min: 3, max: 18, duration: 'SHORT' },
    { id: 'BOWLING', label: 'Bowling', emoji: '🎳', budget: 1, place: 'IN', min: 2, max: 24, duration: 'SHORT' },
    { id: 'PATINOIRE', label: 'Patinoire', emoji: '⛸️', budget: 1, place: 'IN', min: 2, max: 30, duration: 'SHORT' },
    { id: 'PARC_ATTRACTIONS', label: 'Parc d\'attractions', emoji: '🎢', budget: 3, place: 'OUT', min: 2, max: 30, duration: 'DAY' },
    { id: 'BARBECUE', label: 'Barbecue', emoji: '🍖', budget: 1, place: 'OUT', min: 4, max: 30, duration: 'HALF' },
    { id: 'WEEKEND', label: 'Week-end', emoji: '🏕️', budget: 3, place: 'BOTH', min: 4, max: 30, duration: 'WEEKEND' },
    { id: 'AUTRE', label: 'Activité surprise', emoji: '🎁', budget: 1, place: 'BOTH', min: 2, max: 30, duration: 'SHORT' }
  ],
  avatars: ['😎', '🌸', '🎮', '⚡', '🏄', '💃', '🏀', '🚀', '🎸', '🌞', '🦄', '🎨', '🍕', '🌙', '🐉', '⭐', '🦁', '🐺', '🦊', '🐯', '🐼', '🐸', '👾', '🤖', '🧙', '🥷', '🦸', '🧜', '🏴‍☠️', '🔥', '⚽', '🎧']
};
