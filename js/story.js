// =====================================================================
//  STORY: dialogue, quests, items, endings
//  You can edit any dialogue! Format: ['Name', 'Sentence']
// =====================================================================
(function () {
  const ITEMS = {
    clue_rt:     { name: "Pak RT's Note", icon: 'clue', desc: 'Order: home → the wild → the machine world.' },
    doa_mama:    { name: "Mama's Prayer", icon: 'core', col: '#ffb3c1', desc: "You can't see it, but it's the strongest item here." },
    jepit:       { name: 'Lucky Hair Clip', icon: 'star', col: '#ff8fa3', desc: "From Kak Lia. You don't have to wear it." },
    nasi_timbel: { name: 'Nasi Timbel Deluxe', icon: 'food', desc: "Sundanese rice wrapped in banana leaf, from Ceu Imas's stall." },
    ikan_asin:   { name: 'Special Salted Fish', icon: 'fish', desc: 'The official bribe for Cela.' },
    frag_home:   { name: 'Core Fragment: Home', icon: 'shard', col: '#ff8fa3', desc: 'A piece of the Birthday Core. Warm like a hug.' },
    compass:     { name: 'Portal Compass', icon: 'compass', desc: 'Made by Jisha. Opens portals to other worlds.' },
    spoon:       { name: 'Mysterious Spoon', icon: 'spoon', desc: 'From Boo. It is a spoon. Probably.' },
    shadow_key:  { name: 'Shadow Key', icon: 'key', col: '#9b7fd6', desc: 'A shadowy key from Boo. It actually works!' },
    time_crystal:{ name: 'Time Crystal', icon: 'crystal', desc: 'From Kronodra. Holds one perfect second.' },
    frag_wild:   { name: 'Core Fragment: Wild', icon: 'shard', col: '#7cc46b', desc: 'A piece of the Birthday Core. Smells like adventure.' },
    wrench:      { name: "Baba's Wrench", icon: 'wrench', desc: 'Has fixed cars, fridges, and broken hearts.' },
    power_cell:  { name: 'Power Cell', icon: 'cell', desc: "Previously powering Bang Eja's amplifier." },
    spark_core:  { name: 'Spark Core', icon: 'spark', desc: 'A gift from Commander Gardatron. Polished every Tuesday.' },
    frag_robot:  { name: 'Core Fragment: Machine', icon: 'shard', col: '#58c8ff', desc: 'A piece of the Birthday Core. Hums softly.' },
    flower:      { name: 'Sunflower', icon: 'flower', desc: 'From the garden by the pond.' },
    coffee:      { name: 'Palm Sugar Iced Latte', icon: 'coffee', desc: "Senja Cafe's special recipe." },
    remote:      { name: "Papa's TV Remote", icon: 'remote', desc: 'The most wanted object in the house.' },
    papa_tips:   { name: "Papa's Advice", icon: 'clue', desc: '"When in doubt, turn around."' },
    hat:         { name: 'Fishing Hat', icon: 'hat', desc: 'Belongs to Uncle Ujang.' },
    umpan:       { name: 'Golden Bait', icon: 'star', col: '#f2c94c', desc: 'No fish yet, but the bait looks amazing.' },
    cell_hidden: { name: 'Tiny Energy Cell', icon: 'cell', col: '#7dff9a', desc: "Escaped from Farhan's lab." },
    holo_glasses:{ name: 'Hologram Glasses', icon: 'crystal', col: '#c9a0ff', desc: 'A gift from Farhan. Makes everything look futuristic.' },
    star:        { name: 'Secret Star', icon: 'star', desc: 'There are three hidden across the Pixelverse.' },
    kart_engine: { name: 'Kart Engine', icon: 'cell', col: '#c94a4a', desc: "Part of Bang Fathur's go-kart." },
    kart_wheel:  { name: 'Kart Wheel', icon: 'core', col: '#555566', desc: "Part of Bang Fathur's go-kart." },
    kart_steer:  { name: 'Steering Wheel', icon: 'compass', desc: "Part of Bang Fathur's go-kart." },
    kart_key:    { name: 'Go-Kart Key', icon: 'key', col: '#e0453f', desc: 'Walk up to the kart in front of Lia & Fathur\'s house and press E.' },
    blaster:     { name: 'Confetti Blaster', icon: 'star', col: '#ff8fa3', desc: 'Shoots party confetti. Glitch monsters hate it. (Click / F / 🔫)' },
    watergun:    { name: 'Water Gun', icon: 'crystal', col: '#58c8ff', desc: 'Naughty robots short-circuit when they get wet. (Click / F / 🔫)' },
    hoverboard:  { name: 'Hoverboard', icon: 'spark', desc: 'Built by Farhan. Press V (or 🛹) to ride it, even over water!' },
    dragon_bell: { name: 'Dragon Whistle', icon: 'clue', col: '#cd964a', desc: 'Kronodra lets you ride him. Talk to him in The Wild Dimension.' }
  };

  let G; // set by the engine
  const f = k => G.S.flags[k];
  const set = (k, v = true) => { G.S.flags[k] = v; };
  const has = (id, n = 1) => (G.S.inv[id] || 0) >= n;
  const chaos = () => () => { G.S.chaos = (G.S.chaos || 0) + 1; };
  const frags = () => ['frag_home', 'frag_wild', 'frag_robot'].filter(i => has(i)).length;
  const sideDone = () => ['sq_cafe_done', 'sq_remote_done', 'sq_hat_done', 'sq_cells_done', 'kart_got'].filter(k => f(k)).length;
  const starCount = () => ['star_home', 'star_wild', 'star_robot'].filter(k => f(k)).length;
  const CMD = 'Commander Gardatron';

  // --------------------------------------------------------- LEVELS
  function level() {
    if (f('core_restored') || frags() >= 3) return { n: 5, name: 'The Birthday Core' };
    if (f('frag_wild_got')) return { n: 4, name: 'Mekatron: The Lost Spark' };
    if (has('compass')) return { n: 3, name: 'The Wild Dimension' };
    if (f('met_rt')) return { n: 2, name: 'The People Who Know You' };
    return { n: 1, name: 'The Birthday Glitch' };
  }
  function quests() {
    const L = [];
    L.push({ lvl: 1, title: 'The Birthday Glitch', steps: [['Talk to Pak RT in the town square', f('met_rt')]] });
    if (f('met_rt')) L.push({ lvl: 2, title: 'The People Who Know You', steps: [
      ["Visit Mama, Papa & Ean's house", f('t_mama')],
      ["Visit Kak Lia & Bang Fathur's house", f('t_lia') || f('t_fathur')],
      ["Get food at Ceu Imas's Sundanese stall", has('nasi_timbel') || f('got_food')],
      ['Convince Cela to give back the shiny piece', has('frag_home')],
      ['Visit Jisha at her house', has('compass')]] });
    if (has('compass')) L.push({ lvl: 3, title: 'The Wild Dimension', steps: [
      ['Enter the green portal in the town square', f('visited_wild')],
      ["Ask Grandpa Tick about the Clock Gate", f('clock_clue')],
      ['Defeat the Glitch monsters in the southwest meadow' + (f('blaster_got') && !f('glitch_cleared') ? ` (${f('glitch_kills') || 0}/6)` : ''), f('glitch_cleared')],
      ['Get the Time Crystal from Kronodra', has('time_crystal')],
      ['Get the Shadow Key from Boo (east garden)', has('shadow_key')],
      ['Open the Ancient Clock Gate', f('gate_open')],
      ['Take the Core Fragment: Wild', has('frag_wild')]] });
    if (f('frag_wild_got')) L.push({ lvl: 4, title: 'Mekatron: The Lost Spark', steps: [
      ['Enter the blue portal in the town square', f('visited_robot')],
      ['Meet Commander Gardatron', f('met_cmd')],
      ['Inspect the broken terminal near HQ', f('term_seen')],
      ["Get a wrench and a water gun at Baba's Garage", f('watergun_got') || f('grid_on')],
      ['Soak the naughty robots on the east road' + (f('watergun_got') && !f('bots_cleared') ? ` (${f('bots_kills') || 0}/8)` : ''), f('bots_cleared')],
      ["Get the hoverboard from Farhan's Lab", has('hoverboard')],
      ["Hoverboard to Bang Eja's island stage for the power cell", has('power_cell') || f('grid_on')],
      ['Repair the terminal', f('grid_on')],
      ['Report back to Commander Gardatron', has('spark_core')],
      ['Open the main gate with the Spark Core', f('barrier_open')],
      ['Take the Core Fragment: Machine', has('frag_robot')]] });
    if (frags() >= 3 || f('core_restored')) L.push({ lvl: 5, title: 'The Birthday Core', steps: [['Bring all 3 fragments to the altar in Hometown', f('core_restored')]] });
    const side = [];
    if (f('kart_start')) side.push({ title: "Bang Fathur's Go-Kart", steps: [[`Find the 3 kart parts (${['kp_engine', 'kp_wheel', 'kp_steer'].filter(k => f(k)).length}/3)`, f('kart_got') || ['kp_engine', 'kp_wheel', 'kp_steer'].every(k => f(k))], ['Bring them to Bang Fathur', f('kart_got')]] });
    if (f('sq_cafe_start')) side.push({ title: 'Flowers for Senja Cafe', steps: [['Find a sunflower near the pond (south-east)', has('flower') || f('sq_cafe_done')], ['Give it to Barista', f('sq_cafe_done')]] });
    if (f('sq_remote_start')) side.push({ title: "Papa's TV Remote", steps: [['Search the flower bushes by the park gazebo (south-west)', has('remote') || f('sq_remote_done')], ['Return it to Papa', f('sq_remote_done')]] });
    if (f('sq_hat_start')) side.push({ title: "Uncle Ujang's Hat", steps: [['Look in the far south-west corner of The Wild Dimension', has('hat') || f('sq_hat_done')], ['Return it to Uncle Ujang', f('sq_hat_done')]] });
    if (f('sq_cells_start')) side.push({ title: 'Runaway Energy Cells', steps: [[`Find 3 energy cells: container stack, HQ corner, Eja's island (${f('sq_cells_done') ? 3 : Math.min(3, G.S.inv.cell_hidden || 0)}/3)`, has('cell_hidden', 3) || f('sq_cells_done')], ['Bring them back to Farhan', f('sq_cells_done')]] });
    return { main: L, side };
  }
  function objective() {
    const q = quests().main; for (let i = q.length - 1; i >= 0; i--) { const s = q[i].steps.find(s => !s[1]); if (s) return s[0]; }
    if (f('core_restored')) return 'Keep exploring & find the other endings!';
    return 'Explore the Pixelverse';
  }

  // --------------------------------------------------------- NPC TALK
  const N = {};
  N.pakrt = () => {
    if (f('core_restored')) return [['Pak RT', 'The festival was a huge success! If you want other endings, the Pixelverse is still open.']];
    if (!f('met_rt')) return [
      ['Pak RT', 'Yaffi! Did you see that?! The Birthday Core, the heart of the birthday festival, just shattered into three pieces!'],
      ['Pak RT', 'One piece landed somewhere in Hometown. The other two got sucked into those strange portals.'],
      ['Pak RT', "If the Core isn't restored, tonight's festival is cancelled. No candles to blow, no balloons that float, and I'll have to give my speech without a microphone."],
      ['Pak RT', "Ask your family and neighbors first. Start with your Mama's house."],
      ['Pak RT', "Let me write it down for you: start at home, then the wild, and finally the machine world. Don't forget the order!"],
      () => { set('met_rt'); G.give('clue_rt'); G.questToast('Level 2: The People Who Know You'); }];
    if (frags() >= 3) return [['Pak RT', 'All three fragments?! Quick, put them on the altar in the middle of the square!']];
    if (!has('compass')) return [['Pak RT', "Houses are along the north road: yours and the family house on the left, Kak Lia's on the right. Ceu Imas's stall is west of the square. Jisha lives east, past the lamps."], ['Pak RT', 'Tip: drag the screen (or the right side on a phone) to turn the camera!']];
    return [['Pak RT', "The portals are stable now! The green one goes to The Wild Dimension, the blue one to the machine world. I'll guard the altar."]];
  };
  N.mama = () => {
    if (f('t_mama')) return [['Mama', f('frag_wild_got') ? 'Where have you been? You smell like adventure. Take a shower later, okay?' : "Be careful, dear. If you get tired, come home. Mama's cooking."], ['Mama', "Oh, and remember: Cela only listens if you bribe her with salted fish. Try Ceu Imas's stall."]];
    return [
      ['Mama', 'Yaffi, sayang! Have you eaten yet?'],
      { q: ['Mama', 'Be honest.'], opts: [
        ['Yes, Ma.', [{ act: 'emote', who: 'mama', txt: '💢', hop: true }, ['Mama', "Liar. That's your I-haven't-eaten face."]]],
        ['Not yet, Ma...', [['Mama', "See? Stop by Ceu Imas's stall later. Tell her Mama sent you."]]]] },
      ['Mama', "Earlier Mama saw Cela run off with something shiny. That cat of yours, the second she sees something sparkly, she thinks she's rich."],
      ['Mama', 'Cela only listens if you bribe her with salted fish. Just like... well, never mind.'],
      ['Mama', "Here, take this with you. It's not food, but it's even stronger."],
      () => { set('t_mama'); G.give('doa_mama'); }];
  };
  N.papa = () => {
    if (f('sq_remote_done')) return [['Papa', "Remote: safe. Channel: safe. Papa's life is back to normal."], ['Papa', "Remember Papa's advice: when in doubt, turn around."]];
    if (has('remote')) return [{ act: 'emote', who: 'papa', txt: '😭', hop: true, ms: 1300 }, ['Papa', "THERE IT IS! Papa's precious remote!"], ['Papa', "That's my boy. Here, Papa will give you something valuable."],
      () => { G.take('remote'); set('sq_remote_done'); G.give('papa_tips'); G.questToast("Side quest complete: Papa's TV Remote"); }];
    if (f('sq_remote_start')) return [['Papa', 'Still no remote? The last time Papa had it was at the gazebo in the park.']];
    return [['Papa', "Yaffi, have you seen Papa's TV remote?"], ['Papa', 'Papa checked the sofa, the fridge, even under Ean.'], ['Papa', 'Last time Papa had it was while hanging out at the park gazebo. Help Papa find it, okay?'],
      () => { set('sq_remote_start'); set('t_papa'); G.questToast("New side quest: Papa's TV Remote"); }];
  };
  N.ean = () => {
    set('t_ean');
    if (f('frag_robot_got')) return [['Ean', "Bang! I heard you met a giant robot?! Why didn't you take me?!"]];
    return [['Ean', 'Bang! I saw portals open up in the town square.'], ['Ean', "I wanted to go in, but Mama said I haven't showered yet."], ['Ean', 'If you meet the coolest robot ever, get me an autograph, okay?']];
  };
  N.lia = () => {
    if (f('t_lia')) return [['Kak Lia', "You got this, birthday boy! ✌️ I'll handle the decorations."]];
    return [{ act: 'emote', who: 'lia', txt: '✌️', hop: true }, ['Kak Lia', 'Yaffi! Peace ✌️'], ['Kak Lia', 'I heard the Core broke? Oh no, and I already picked pastel colors for all the decorations.'],
      ['Kak Lia', "Here, have my lucky hair clip. No, you don't have to wear it. Just keep it. For style."], () => { set('t_lia'); G.give('jepit'); }];
  };
  N.fathur = () => {
    const parts = ['kp_engine', 'kp_wheel', 'kp_steer'];
    if (f('kart_got')) return [['Bang Fathur', 'How is the kart, bro? Don\'t crash into Mama\'s flowers. She WILL know.']];
    if (f('kart_start') && parts.every(k => f(k))) return [{ act: 'emote', who: 'fathur', txt: '🔧', hop: true }, ['Bang Fathur', 'All three parts! Give me a sec...'], { act: 'wait', ms: 600 }, ['Bang Fathur', 'DONE. One go-kart, ready for the birthday boy. It\'s parked in front of our house. Hop in with E!'],
      () => { G.take('kart_engine'); G.take('kart_wheel'); G.take('kart_steer'); set('kart_got'); G.give('kart_key'); G.questToast("Side quest complete: Bang Fathur's Go-Kart"); }];
    if (f('kart_start')) return [['Bang Fathur', `Found ${parts.filter(k => f(k)).length}/3 parts so far. Engine fell into the pond island, a wheel rolled to the far north-west corner, and the steering wheel... far south-east. I think.`]];
    const intro = f('t_fathur') ? [] : [['Bang Fathur', 'Well well, the birthday boy himself.'], ['Bang Fathur', 'Pro tip: if a ghost offers you a key, take it. If it offers you a spoon... take that too.']];
    return [...intro, ['Bang Fathur', 'Oh, and I built you a birthday go-kart! ...Except the parts flew off when the Core exploded. Classic.'],
      ['Bang Fathur', 'Find the engine, a wheel and the steering wheel, and the kart is yours. Engine is on the little island in the pond, use the stepping stones.'],
      () => { set('t_fathur'); if (!f('kart_start')) { set('kart_start'); G.questToast("New side quest: Bang Fathur's Go-Kart"); } }];
  };
  function warung() {
    if (has('nasi_timbel') || f('got_food')) return [['Ceu Imas', "Hatur nuhun, Kasep! (Thank you, handsome!) Don't forget to pray before eating."]];
    return [['Ceu Imas', 'Punten, Kasep! What would you like to eat?'],
      { q: ['Ceu Imas', "Today's special is for the birthday boy."], opts: [
        ['Nasi timbel deluxe, Ceu.', [['Ceu Imas', 'Coming right up! Fried chicken, tofu, tempeh, fresh sambal, and veggies. Free for the birthday boy!']]],
        ['17 glasses of sweet iced tea.', [chaos(), { act: 'chug' }, ['Ceu Imas', "Euleuh... 17 glasses? Are you planning to swim in it? I'll just give you nasi timbel, okay?"]]]] },
      { act: 'imas', txt: '🍛' }, () => { G.give('nasi_timbel'); set('got_food'); },
      ['Ceu Imas', "Oh, and here's some special salted fish for Cela. She's a regular here, always begging for her share."],
      () => G.give('ikan_asin')];
  }
  N.imas = warung;
  N.cela = () => {
    const pet = { q: ['Cela', 'Meow?'], opts: [
      ['Pet Cela', [() => { set('pet_cela', (f('pet_cela') || 0) + 1); G.sfx('meow'); }, { act: 'pet' }, ['Cela', 'Prrrrr... (Cela closes her eyes, satisfied.)']]],
      ['Chat with her', [['Cela', 'Meow. (Translation: "Happy birthday, human. Premium food, don\'t forget.")']]],
      ['Bye', []]] };
    if (has('frag_home')) return [pet];
    if (has('ikan_asin')) return [['', '(Cela smells the salted fish. Her eyes go wide.)'], { act: 'emote', who: 'cela', txt: '😺', hop: true }, () => G.take('ikan_asin'), { act: 'celaEat' }, ['Cela', 'MEOW!'],
      ['', '(Cela trades the shiny piece for the salted fish. A fair deal.)'], () => { G.give('frag_home'); G.sfx('meow'); }, pet];
    return [['Cela', 'Meow.'], ['', '(Cela is sitting on something shiny and staring at you like a boss.)'], ['', "(Looks like she won't move without a bribe.)"], pet];
  };
  N.jisha = () => {
    if (has('compass')) {
      if (frags() >= 3) return [['Jisha', "You got them all?! Go to the town square. I'll catch up, I just have to... take care of something. It's not about a cake. It's not."]];
      const extra = has('spoon') ? [['Jisha', '...Why are you carrying a spoon around?']] : [];
      return [['Jisha', f('frag_wild_got') ? 'One more world! I heard the robot commander loves long speeches. Be patient, okay?' : "Be careful out there. If you meet a prankster ghost, don't trust it right away. If you meet an old dragon, be polite."], ...extra];
    }
    const need = [];
    if (!f('t_mama')) need.push("stop by Mama's house");
    if (!(f('t_lia') || f('t_fathur'))) need.push('see Kak Lia or Bang Fathur');
    if (!has('frag_home')) need.push('get the shiny piece Cela ran off with');
    if (need.length) return [['Jisha', 'Yaffi! You finally came over.'], ['Jisha', 'I can help you open the portals. But first, you need to ' + need.join(', ') + '.'], ['Jisha', "And don't forget to eat. Mama already asked you, didn't she?"]];
    return [['Jisha', 'You got the piece? Amazing!'], ['Jisha', 'I stayed up all night making this. A Portal Compass. The needle always points to what you need the most.'],
      ['Jisha', "...Earlier it kept pointing at me. But I've set it to the portals now, I promise."], { act: 'emote', who: 'jisha', txt: '😳', ms: 900 }, () => G.give('compass'), { act: 'wait', ms: 900 },
      ['Jisha', 'The green portal in the town square is stable now. It leads to The Wild Dimension.'], ['Jisha', "I'll be waiting for you to come home, okay?"],
      () => G.questToast('Level 3: The Wild Dimension')];
  };
  N.barista = () => {
    if (f('sq_cafe_done')) return [['Barista', 'The vase looks so pretty now. Free coffee for everyone at the party!']];
    if (has('flower')) return [['Barista', 'A sunflower! Perfect for the vase.'], ['Barista', "In return, here's our special palm sugar iced latte."],
      () => { G.take('flower'); set('sq_cafe_done'); G.give('coffee'); G.questToast('Side quest complete: Flowers for Senja Cafe'); }];
    return [['Barista', 'Welcome to Senja Cafe!'], ['Barista', "We're getting ready for the party, but the vase on the table is empty. If you find a sunflower in the garden by the pond, please bring it here."],
      () => { if (!f('sq_cafe_start')) { set('sq_cafe_start'); G.questToast('New side quest: Flowers for Senja Cafe'); } }];
  };
  // Wild Dimension
  N.elder = () => {
    if (f('gate_open')) return [['Grandpa Tick', 'The gate is ticking again. Tick, tock. The sweetest music in the world.']];
    if (f('clock_clue')) return [['Grandpa Tick', f('glitch_cleared') ? 'The meadow is calm again! Kronodra should be in a good mood. And Boo... is Boo.' : 'Those glitch monsters are in the southwest meadow. Click (or press F / 🔫) to fire the confetti!']];
    return [['Grandpa Tick', 'Hmm? A visitor from another world?'], ['Grandpa Tick', 'The Clock Gate up north stopped ticking the moment the Birthday Core shattered.'],
      ['Grandpa Tick', 'To open it you need two things: the Shadow Key from Boo, the prankster ghost in the east garden, and the Time Crystal from Kronodra, the time dragon in the southwest meadow.'],
      ['Grandpa Tick', 'But GLITCH MONSTERS crawled out of the Core and are bothering Kronodra. Take this. My old party cannon.'],
      () => { if (!f('clock_clue')) { set('clock_clue'); set('blaster_got'); G.give('blaster'); G.questToast('Got the Confetti Blaster!'); } },
      ['Grandpa Tick', 'Click, or press F (🔫 on a phone), to fire. Glitch monsters hate confetti. Everyone loves confetti. Except them.'],
      ['Grandpa Tick', "Boo loves to lie, by the way. But never more than three times in a row. Usually."]];
  };
  N.ghost = () => {
    set('ghost_talks', (f('ghost_talks') || 0) + 1);
    if (has('shadow_key')) {
      const L = ['I lied about one thing earlier. But I forgot which one.', 'Boo! ...Still not scared? Maybe I should retire.', "Used the key yet? If it doesn't work, blame the gate, not me.", "I'm not a prankster. I'm just... creative."];
      return [['Boo', L[(f('ghost_talks') || 0) % L.length]]];
    }
    if (!f('clock_clue')) return [['Boo', 'BOO!'], ['Boo', "...You're not scared? Seriously? I practiced all night."], ['Boo', "If you're looking for something, ask the clock grandpa in the house on the left first. I only serve customers who know what they want."]];
    if (!f('ghost_stage')) return [['Boo', "Psst. I have a key. Or maybe it's a spoon. You'll figure it out."],
      { q: ['Boo', 'Which one do you want?'], opts: [
        ['The key, please', [['Boo', "Key? What key? I'm a ghost. I don't even have pockets."], () => set('ghost_stage', 1)]],
        ['The spoon, please', [chaos(), { act: 'spoon' }, () => G.give('spoon'), ['Boo', "Here's a spoon! Congrats, you now own a spoon. It's not a key. Or is it? Hehehe."], () => set('ghost_stage', 1)]]] }];
    return [['Boo', 'Okay, okay. I do have a key. It can open a cupboard, a portal, or... your destiny.'],
      { q: ['Boo', "Guess which hand it's in. Left or right?"], opts: [
        ['Left', [['Boo', 'WRONG!']]], ['Right', [['Boo', 'WRONG!']]], ['Both', [['Boo', 'WRONG! ...Actually, every answer is wrong.']]]] },
      ['Boo', 'Just kidding. Both hands are empty. The key was in my hat the whole time.'],
      { act: 'spoon' }, () => G.give('shadow_key'), { act: 'wait', ms: 800 }, ['Boo', "Use it wisely. If the gate doesn't open, blame the gate."]];
  };
  N.dragon = () => {
    if (has('time_crystal')) return [{ q: ['Kronodra', 'Time is like cake: best enjoyed together. ...Shall we fly, young one?'], opts: [
      ['Ride Kronodra! 🐉', [() => { if (!f('dragon_ride')) { set('dragon_ride'); G.give('dragon_bell'); } }, ['Kronodra', 'Hold on to the saddle. Space to rise, Shift to dive, E to land.'], { act: 'mount', v: 'dragon' }]],
      ['Maybe later', [['Kronodra', 'I will wait. I am very good at waiting.']]]] }];
    const open = [['Kronodra', 'At last. You are only 300 years late. Acceptable.']];
    if (!f('clock_clue')) return [...open, ['Kronodra', 'Come back when you know what you seek. I will wait. I am very good at waiting.']];
    if (!f('glitch_cleared')) return [...open, ['Kronodra', 'These buzzing glitch creatures keep interrupting my 300-year nap.'], ['Kronodra', `Remove them, and I shall help you. (${f('glitch_kills') || 0}/6 defeated)`]];
    return [...open, ['Kronodra', 'The glitch pests are gone. You have my gratitude, which is rarer than gold.'],
      ['Kronodra', 'Take this Time Crystal. Inside it is one perfect second.'],
      { q: ['Kronodra', '...'], opts: [
        ['What second is that?', [['Kronodra', 'The second when someone smiles because another person remembered their birthday.']]],
        ['Can you hurry up?', [chaos(), { act: 'timeskip' }, ['Kronodra', 'Hurry? Young people these days... Very well. Here. Fast. Three centuries faster.']]]] },
      () => G.give('time_crystal'), ['Kronodra', 'And... you may ride on my back now. Talk to me whenever you wish to fly. Perhaps there is a star on that tall rock pillar to the west.']];
  };
  N.fisher = () => {
    if (f('sq_hat_done')) return [['Uncle Ujang', 'Fishing is all about patience. Like waiting for someone to text back.']];
    if (has('hat')) return [{ act: 'emote', who: 'fisher', txt: '🎩', hop: true }, ['Uncle Ujang', 'Hey, my hat! Hatur nuhun pisan! (Thank you so much!)'], ['Uncle Ujang', 'Here, take my golden bait. No fish yet, but the bait looks amazing.'],
      () => { G.take('hat'); set('sq_hat_done'); G.give('umpan'); G.questToast("Side quest complete: Uncle Ujang's Hat"); }];
    return [['Uncle Ujang', "Oh no, the wind blew my fishing hat away. I think it landed in the far south-west corner of this world."],
      () => { if (!f('sq_hat_start')) { set('sq_hat_start'); G.questToast("New side quest: Uncle Ujang's Hat"); } }];
  };
  N.nurse = () => [{ q: ['Nurse Rini', 'Welcome to the Heal Center! Would you like to be healed?'], opts: [
    ['Yes, please', [{ act: 'heal' }, ['Nurse Rini', 'Ting-ting-ti-ting! ♪ You are fully healed. (You were already healthy.)']]],
    ['No thanks', [['Nurse Rini', 'Okay! Remember to drink water.']]]] }];
  N.clerk = () => [['Shopkeeper Budi', 'Welcome! Everything is 100% off today...'], ['Shopkeeper Budi', "...because we're sold out. The boss went on vacation to Mekatron."]];
  // Mekatron
  N.cmd = () => {
    if (f('barrier_open') || has('spark_core')) return [[CMD, 'I have prepared a 47-page birthday speech. What you heard earlier was merely the introduction.']];
    if (f('grid_on')) return [
      [CMD, 'Yaffi... you have done it.'],
      [CMD, 'As the lights of Mekatron shine once more, I see something long lost: HOPE. And also my phone charger.'],
      [CMD, 'A thousand years from now, robots will tell this tale to their robot children, beneath the very same sky.'],
      [CMD, 'Accept this Spark Core. It was forged in the heart of a star, and polished every Tuesday.'], { act: 'emote', who: 'cmd', txt: '✨', hop: true },
      () => { G.give('spark_core'); G.sfx('fanfare'); },
      [CMD, 'Go forth! Open the main gate! And... happy birthday, hero.']];
    if (f('met_cmd')) return [[CMD, 'The power cell, Yaffi. The power cell. Every citizen is counting on you. So am I. The lights in my room are out.']];
    return [
      [CMD, 'HALT, SMALL BESPECTACLED CREATURE.'],
      [CMD, '...Ah. You must be Yaffi. The ancient prophecy spoke your name. And your shoe size, for some reason.'],
      [CMD, 'I am Commander Gardatron, protector of Mekatron. The city power grid has been offline since the Birthday Core shattered.'],
      [CMD, 'Yaffi, the fate of Mekatron rests upon your courage. The universe awaits your actions. Now, please retrieve that missing power cell.'],
      [CMD, 'The broken main terminal is just in front of headquarters, to the right. Baba\'s Garage (west) may have tools.'],
      { q: [CMD, 'Are you ready?'], opts: [
        ['Ready, Commander! (salute)', [{ act: 'salute' }, [CMD, 'EXCELLENT. Your spirit makes my bolts tremble.']]],
        ['Salute with a cat pose', [chaos(), { act: 'catpose' }, [CMD, '...What pose is that. I am... strangely moved. Carry on.']]]] },
      () => set('met_cmd')];
  };
  N.farhan = () => {
    const out = [];
    if (has('cell_hidden', 3) && !f('sq_cells_done')) return [['Farhan', "You found all three energy cells?! You're a legend."], ['Farhan', "Here, I made these hologram glasses. Guaranteed to make you look like you're from the future."],
      () => { G.take('cell_hidden', 3); set('sq_cells_done'); G.give('holo_glasses'); G.questToast('Side quest complete: Runaway Energy Cells'); }];
    if (!f('t_farhan')) out.push(['Farhan', 'Yaffi! Welcome to the lab.'], ['Farhan', "I'm building an AI that decides what we should eat. It's been three months and it still can't decide."]);
    if (f('bots_cleared') && !has('hoverboard')) out.push(['Farhan', 'You beat all those naughty robots? Their scrap is PERFECT for my project...'], { act: 'sparks', prop: null }, ['Farhan', 'Ta-da! A hoverboard! Press V (or 🛹 on a phone) to ride it. It even floats over water.'],
      () => { G.give('hoverboard'); set('hover_got'); }, ['Farhan', 'Bang Eja took the city\'s spare power cell for his concert. He\'s on the island stage in the lake, south-east. Go!']);
    else if (!f('bots_cleared') && !f('grid_on')) out.push(['Farhan', "The naughty robots outside keep bumping into my door. If you clean them up, I could use their scrap for something cool. Baba has a water gun."]);
    else if (f('grid_on')) out.push(['Farhan', "Power's back! My AI immediately recommended what to eat: ...rice. Progress."]);
    if (!f('sq_cells_start')) out.push(['Farhan', 'Oh, and three tiny energy cells escaped from my lab. If you find them, bring them back. They love hiding in high or hard-to-reach places.'], () => { set('sq_cells_start'); G.questToast('New side quest: Runaway Energy Cells'); });
    out.push(() => set('t_farhan'));
    return out;
  };
  N.baba = () => {
    if (f('watergun_got') || f('grid_on')) return [['Baba', f('bots_cleared') ? 'You soaked them all? Legend. Baba\'s Garage can fix anything, even your hair.' : 'Naughty robots are on the east road, between the plaza and Farhan\'s Lab. Soak them!']];
    if (f('term_seen') || f('met_cmd')) return [['Baba', 'Fixing the terminal? Whoa, take this wrench. The most legendary wrench in Mekatron.'], () => G.give('wrench'),
      ['Baba', 'But careful: since the blackout, some robots went NAUGHTY. They\'re rolling around the east road.'], ['Baba', 'Robots + water = bzzzt. Here, my water gun. Click or F to spray!'],
      () => { set('watergun_got'); G.give('watergun'); G.questToast('Got the Water Gun!'); }];
    return [['Baba', 'Hey, Yaffi! What do you need? Oil change? New tires? New destiny?'], ['Baba', "Just kidding. It's quiet with the power out. Talk to the Commander first, then come back."]];
  };
  N.eja = () => {
    if (has('power_cell') || f('grid_on')) return [['Bang Eja', "I'll play again at the party. Acoustic version. Maybe."]];
    return [['Bang Eja', 'Yo, Yaffi. You came all the way to my island? Respect.'], ['Bang Eja', '"Power cell"? ...Oh, the one plugged into my amp?'], ['Bang Eja', "I was practicing a metal version of the birthday song. But fine, for Mekatron, I'll let it go."],
      { q: ['Bang Eja', 'Here.'], opts: [
        ['Thanks, Bang!', [['Bang Eja', "No problem. Just don't plug it into your hair."]]],
        ['Play me one song first', [chaos(), { act: 'concert' }, ['', '(Bang Eja performs an eight-minute metal version of "Happy Birthday". Your glasses fog up.)']]]] },
      () => G.give('power_cell')];
  };
  N.drone1 = N.drone2 = () => [['Drone', f('grid_on') ? 'BEEP BEEP! [Translation: Yay, the Wi-Fi is back!]' : 'BEEP BOOP. [Translation: The power is out. We are bored.]']];

  // --------------------------------------------------------- OBJECTS
  const A = {};
  A.notice_home = () => [['Noticeboard', '📌 Birthday Festival tonight in the town square! Everyone must come (and bring a smile).'],
    ['Noticeboard', '📌 LOST: TV remote. Black, with a red button. Please contact Papa.'],
    ['Noticeboard', "📌 Bang Fathur is giving away a GO-KART. Parts not included. Ask at Lia & Fathur's house."],
    ['Noticeboard', '📌 Senja Cafe needs fresh sunflowers for decorations.'],
    ['Noticeboard', '📌 Rumor: 3 Secret Stars are hidden across 3 worlds. Whoever finds them all, and pets the cat often enough, will see something... secret.'],
    () => { if (!f('sq_remote_start')) { set('sq_remote_start'); G.questToast("New side quest: Papa's TV Remote"); } }];
  A.stall = warung;
  A.sign_warung = () => [['', "CEU IMAS'S SUNDANESE STALL — Nasi timbel, karedok, pepes, fresh sambal. Open until you're full."]];
  A.gazebo = () => [['', 'A shady gazebo. Perfect for daydreaming.'], ...(f('sq_remote_start') && !has('remote') && !f('sq_remote_done') ? [['', 'Hmm, something is glinting in the flower bushes to the bottom right...']] : [])];
  A.catbed = () => [['', "Cela's bed. Contains 47 cat hairs and one pen cap."]];
  A.yaffi_pc = () => [['', 'Your laptop. 37 tabs open. One of them: "how to bake a birthday cake without an oven".']];
  A.yaffi_tv = () => [['', "A cooking show is on. Now you're hungry."]];
  A.yaffi_bed = () => [{ q: ['', 'Your bed. Very tempting.'], opts: [
    ['Nap for 5 minutes', [chaos(), { act: 'nap' }, ['', 'You took a "5-minute" nap that lasted 3 hours. Cela is staring at you in disappointment.']]],
    ['Later, the festival awaits!', []]] }];
  A.family_tv = () => [['', f('sq_remote_done') ? "Papa can change channels again. Now it's football." : "The family TV. The remote is missing, so it's stuck on the weather forecast."]];
  A.jisha_desk = () => [['', "Jisha's desk. There's a compass sketch, rolls of ribbon, and a little note:"], ['', '"Don\'t let Yaffi find out about the surprise."'], ['', "...Oops. Pretend you didn't see that."]];
  A.coffee_machine = () => [['', 'The coffee machine goes "brrrr". It\'s tired too.']];
  A.gatesign = () => [['', 'ANCIENT CLOCK GATE — "Only those who carry Shadow and Time may pass."'], ['', "(Maybe the townsfolk know what that means. There's an old house on the left.)"],
    () => { if (!f('clock_clue')) { set('clock_clue'); G.questToast('Clue found!'); } }];
  A.notice_wild = () => [['Town Board', 'Warning! Glitch monsters in the southwest meadow. A prankster ghost roams the east garden. An old dragon naps in the meadow.'], ['Town Board', "Wanted: Uncle Ujang's fishing hat. Please contact the dock."]];
  A.clockgate = () => {
    if (f('gate_open')) return [['', 'The gate is open. A breeze from the past drifts through.']];
    if (has('shadow_key') && has('time_crystal')) return [['', 'You slide the Shadow Key into the keyhole... and set the Time Crystal into the center of the clock.'], { act: 'rumble' }, () => { set('gate_open'); G.refreshProps(); }, ['', 'TICK. TOCK. TICK. TOCK.'],
      () => { G.questToast('The Ancient Clock Gate is open!'); }];
    const L = [['', "It's locked. There's a shadow-shaped keyhole, and a round slot in the middle of the clock."]];
    if (has('spoon') && !has('shadow_key')) L.push(['', 'You try to open it with the spoon. The gate seems to be holding back a laugh.']);
    return L;
  };
  A.frag_wild = () => {
    if (f('frag_wild_got')) return [['', "The altar is empty. You've already taken the fragment."]];
    return [() => { G.give('frag_wild'); set('frag_wild_got'); }, ['', 'Core Fragment: Wild! It feels warm, like a holiday.'], ['', 'The blue portal in the Hometown square is now active!'], () => G.questToast('Level 4: Mekatron: The Lost Spark')];
  };
  A.terminal = () => {
    if (f('grid_on')) return [['', 'MAIN TERMINAL — STATUS: ONLINE ✔. There\'s a small sticker: "Repaired by Yaffi."']];
    const L = [];
    if (!f('term_seen')) L.push(['', 'MAIN TERMINAL — STATUS: DAMAGED. The wires are burnt and the power cell slot is empty.'], ['', 'Required: [1] a repair tool, [2] a power cell.'], () => set('term_seen'));
    if (has('wrench') && has('power_cell')) return [...L, ['', "You tighten the bolts with Baba's wrench... then slot in the power cell."], { act: 'sparks', prop: 'terminal' }, () => { G.take('power_cell'); set('grid_on'); G.refreshProps(); }, ['', 'BZZT... VWOOOOM!'],
      () => { G.questToast('Mekatron has power again!'); }, ['', 'The city lights are back on! Report to Commander Gardatron.']];
    if (f('term_seen') && L.length === 0) L.push(['', 'The terminal is still broken. ' + (has('wrench') ? 'You have the tool, now you just need a power cell.' : has('power_cell') ? 'You have the power cell, but you need a repair tool.' : 'You need a repair tool and a power cell.')], ['', "(Baba's Garage is west of the plaza. The power cell? Ask Farhan, east of the plaza.)"]);
    return L;
  };
  A.barrier = () => {
    if (f('barrier_open')) return [['', 'The main gate is open.']];
    if (!f('grid_on')) return [['', 'The main gate is completely dead. No power.']];
    if (has('spark_core')) return [['', 'You place the Spark Core into the gate panel...'], { act: 'rumble' }, () => { set('barrier_open'); G.refreshProps(); G.questToast('The main gate is open!'); }, ['', 'The main gate is open! The fragment is inside.']];
    return [['', 'Gate panel: "INSERT SPARK CORE." (Commander Gardatron might have one.)']];
  };
  A.frag_robot = () => {
    if (f('frag_robot_got')) return [['', 'The altar is empty.']];
    return [() => { G.give('frag_robot'); set('frag_robot_got'); }, ['', 'Core Fragment: Machine! It hums softly, like a happy fridge.'], ['', 'All three fragments collected. Return to Hometown and restore the Birthday Core!'], () => G.questToast('Level 5: The Birthday Core')];
  };
  A.holo = () => [['', f('grid_on') ? 'Holo screen: "Today\'s forecast: 100% chance of party."' : 'The screen is off. You see your reflection. Looking good.']];
  A.hangar = () => [['', 'A vehicle hangar. There\'s a green van with a sticker that says "Don\'t Forget To Be Happy".']];
  A.jet = () => [['', "A shiny jet. The keys are missing. That's probably for the best, you don't have a pilot's license."]];
  A.workbench = () => [['', 'Baba\'s workbench is covered in bolts. There\'s one jar labeled "do not throw away, important (forgot why)".']];
  A.farhan_pc = () => [['', 'Screen: "Food-AI v0.3 — today\'s recommendation: ...rice."']];
  A.drums = () => [{ act: 'drum' }, ['', 'BA-DUM-TSS! You hit the drum once. Bang Eja nods proudly from across the room.']];
  A.amp = () => [['', f('grid_on') || has('power_cell') ? 'The amp has no power cell now. Silent as a library.' : 'This amp is plugged into something glowing blue...']];

  A.core = () => {
    if (f('core_restored')) return [['', 'The Birthday Core shines brightly on the altar.'], { q: ['', 'Celebrate again? (The ending can change depending on your choices and the secrets you find.)'], opts: [['Celebrate again!', [() => G.startEnding()]], ['Not yet', []]] }];
    if (!f('met_rt')) return [['', 'The Birthday Core altar. Empty and cracked. Pak RT looks panicked next to it.']];
    if (frags() < 3) return [['', `The Birthday Core altar. It needs 3 fragments. You have ${frags()}.`]];
    return finale();
  };
  function finale() {
    const GL = 'THE GLITCH';
    function q2() { return { q: [GL, 'Insert the fragments in the right order! Which comes first?'], opts: [
      ['Home → Wild → Machine', [['', 'The fragments spin and fuse together... CLICK!']]],
      ['Machine → Home → Wild', [['', 'BZZT! The fragments bounce off.'], [GL, "HAHAHA! WRONG! Remember Pak RT's note!"], () => [q2()]]],
      ['Stir them like a smoothie', [chaos(), ['', 'You stir the fragments around. Obviously, it does not work.'], [GL, '...Are you even taking this seriously?'], () => [q2()]]]] }; }
    return [() => { G.glitch(true); G.sfx('glitch'); G.music('robot'); },
      [GL, 'KZZZT! WHO DARES TO REASSEMBLE THE BIRTHDAY CORE?!'],
      [GL, 'I am THE GLITCH! Born from a cake with too many candles and a plan with too many revisions!'],
      [GL, 'If you want the Core restored, answer my questions first, glasses-wearing human!'],
      { q: [GL, 'QUESTION 1: Who is the cutest cat in the Pixelverse?'], opts: [
        ['Cela, obviously.', [[GL, 'Hmph. A very... correct answer.']]],
        ['Boo (he looks kind of like a cat)', [chaos(), [GL, "He's a GHOST! ...But okay, he kind of does. NEXT!"]]],
        ['Me. Meow.', [chaos(), [GL, "...I don't even know how to respond to that. NEXT!"]]]] },
      () => [q2()],
      { q: [GL, 'FINAL QUESTION: What makes a birthday special?'], opts: [
        ['The people.', [[GL, 'The... people...?']]],
        ['The cake.', [[GL, 'Cake is important. But I sense another answer in your heart...']]],
        ['A 14-hour nap.', [chaos(), [GL, "That's... actually a great idea. BUT THAT'S NOT IT!"]]]] },
      [GL, "NOOOO... this energy... it's too warm... too many people love you..."],
      () => { G.sfx('quest'); G.glitch(false); }, ['', 'THE GLITCH explodes into a thousand pieces of confetti!'], ['', 'The Birthday Core fuses back together and shines brightly!'],
      () => { set('core_restored'); G.startEnding(); }];
  }

  // --------------------------------------------------------- ENDINGS
  function endingKind() {
    if (starCount() >= 3 && (f('pet_cela') || 0) >= 3) return 'secret';
    if (sideDone() >= 5) return 'legendary';
    if ((G.S.chaos || 0) >= 3) return 'chaotic';
    return 'birthday';
  }
  const ENDINGS = {
    birthday: { title: 'Birthday Ending', text: 'The Birthday Core is restored, and everyone gathers to celebrate your special day.' },
    legendary: { title: 'Legendary Ending', text: 'Every side quest complete (yes, even the go-kart)! The whole Pixelverse, from Hometown to Mekatron, came to your party.' },
    chaotic: { title: 'Chaotic Ending', text: 'Your silly choices created the most chaotic party in history. Also the most fun.' },
    secret: { title: 'Secret Ending', text: "You found every Secret Star and gave Cela enough pets. The Pixelverse's biggest secret is finally revealed." }
  };
  function partyGuests(kind) {
    const ids = ['pakrt', 'mama', 'papa', 'ean', 'lia', 'fathur', 'jisha', 'imas', 'baba', 'farhan', 'eja', 'barista', 'cela'];
    const g = ids.map((id, i) => { const a = Math.PI + (i / ids.length) * Math.PI * 2 + 0.25; return { id: 'p_' + id, ch: id, x: Math.sin(a) * 4.2, z: Math.cos(a) * 4.2, face: 'center', party: true }; });
    if (kind !== 'birthday') { g.push({ id: 'p_ghost', ch: 'ghost', x: -6.5, z: -3, party: true, face: 'center' }); g.push({ id: 'p_dragon', ch: 'dragon', x: 0, z: -8.5, party: true, face: 'center' }); g.push({ id: 'p_cmd', ch: 'robot', x: 6.5, z: -3, party: true, face: 'center' }); }
    return g;
  }
  function partyScript(kind) {
    const L = [
      ['Pak RT', 'Ladies and gentlemen! The Birthday Core is restored! The birthday festival has OFFICIALLY BEGUN!'],
      { act: 'party', k: 'cheer' }, ['Everyone', '🎉 HAPPY BIRTHDAY, YAFFI! 🎉'],
      ['Mama', 'Happy birthday, sayang. Mama is so proud of you. ...You did eat earlier, right?'],
      ['Papa', f('sq_remote_done') ? 'Happy birthday, son. Papa has tied the remote to the sofa now.' : 'Happy birthday, son. Always stay a good person, okay?'],
      ['Ean', 'Happy birthday, Bang! Save the biggest slice for me.'],
      ['Kak Lia', 'Happy birthday, Yaffi! Peace, love, and cake! ✌️'],
      ['Bang Fathur', 'Another year older, another year cooler, bro. Just like my shirt.'],
      ['Ceu Imas', 'Wilujeng tepang taun, Kasep! (Happy birthday, handsome!) Free refills on the nasi timbel!'],
      ['Baba', "Happy birthday! Baba's Garage can fix anything. Even hearts."],
      ['Farhan', 'HBD Yaffi! My AI finally made a decision: today, we eat cake.'],
      ['Bang Eja', "Happy birthday, bro. The acoustic version... later, okay? I'm shy."],
      ['Cela', 'Meow! (Cela walks over and sits on your feet.)']];
    if (kind === 'legendary') L.push(
      ['Boo', "I brought a present! It's... a spoon. Just kidding. It's TWO spoons."],
      ['Kronodra', 'Happy birthday. This time you arrived exactly on time. I am moved.'],
      { act: 'party', k: 'speech' }, [CMD, 'CITIZENS OF THE PIXELVERSE! TODAY WE CELEBRATE A HERO... (the 47-page speech begins)'],
      ['Barista', 'Free coffee for everyone! And Uncle Ujang is grilling fish!']);
    if (kind === 'chaotic') L.push(
      { act: 'party', k: 'spoon' }, ['', '(Boo secretly swaps the cake with a giant spoon.)'],
      { act: 'party', k: 'candles' }, ['', '(Kronodra rewinds time to bring the cake back... but now it has 300 candles.)'],
      { act: 'party', k: 'alarm' }, ['', '(Commander Gardatron blows out all 300 candles at once and sets off every fire alarm in the Pixelverse.)'],
      { act: 'party', k: 'ribbon' }, ['', '(Cela eats the gift ribbon.)'],
      ['Pak RT', "...This is the most chaotic party in our neighborhood's history. And the most fun!"]);
    if (kind === 'secret') L.push(
      ['Boo', "We came too! I promise I won't lie today. ...Probably."],
      ['Cela', 'Ahem. Finally, I am allowed to speak.'],
      ['Cela', 'Yaffi, thank you for being my human. The food could be more premium, but your hugs are five stars.'],
      { act: 'party', k: 'stars' }, ['', '(The three Secret Stars float into the sky and spell out: "You are loved more than you know.")']);
    L.push({ act: 'party', k: 'jisha' }, ['Jisha', '...']);
    (window.CONFIG.jishaFinalMessage || []).forEach(t => L.push(['Jisha', t]));
    L.push(['', '🎂 ' + (window.CONFIG.closingLine || 'Happy birthday!')]);
    return L;
  }

  window.STORY = {
    ITEMS, N, A, level, quests, objective, endingKind, ENDINGS, partyGuests, partyScript, frags,
    bind(g) { G = g; },
    intro() {
      return [['', "In the Pixelverse, everyone is secretly preparing a surprise party for Yaffi's birthday."],
        ['', 'The lights are up. The balloons are inflated. The cake is... still in the oven.'],
        ['', "In the middle of the town square, the Birthday Core glows brightly, ready to power tonight's festival."],
        () => { G.glitch(true); G.sfx('glitch'); G.shake(20); },
        ['???', 'KZZZT... KRAK!'],
        ['', 'The Birthday Core cracks... then shatters into three pieces that fly off in every direction!'],
        () => { G.glitch(false); G.flash(); G.sfx('portal'); },
        ['', 'Two mysterious portals appear. The festival lights flicker.'],
        ['Yaffi', "...Huh? Whose party is this supposed to be, anyway?"],
        ['', 'The adventure begins! Walk with WASD (or the joystick), drag to turn the camera, press E (or A) to talk to Pak RT.'],
        () => { set('intro_done'); G.save(); }];
    },
    onKill(type, n) {
      if (type === 'glitch' && n >= 6 && !f('glitch_cleared')) { set('glitch_cleared'); G.questToast('Glitch monsters cleared! Talk to Kronodra.'); }
      if (type === 'badbot' && n >= 8 && !f('bots_cleared')) { set('bots_cleared'); G.questToast('Naughty robots soaked! Visit Farhan.'); }
    },
    portalActive(p) {
      if (p.always) return true;
      if (p.world === 'wild') return has('compass');
      if (p.world === 'robot') return f('frag_wild_got');
      return false;
    },
    propState(p) {
      if (p.k === 'clockgate') return { open: !!f('gate_open') };
      if (p.k === 'terminal') return { fixed: !!f('grid_on') };
      if (p.k === 'barrier') return { open: !!f('barrier_open') };
      if (p.k === 'hq' || p.k === 'pylon' || p.k === 'holo') return { lit: !!f('grid_on') };
      return null;
    }
  };
})();
