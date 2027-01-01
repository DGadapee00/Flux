/**
 * A second question on the same idea, asked from another side: the cause where the first asks for the effect, or the
 * other case. Each is [text, label, options, hints, step]. The first option is the right one: `mixed`
 * puts them in another order.
 */
export const TWINS = {
  'u1.4': ['In a certain direction, well away from the Milky Way’s band, each extra magnitude brings in 4 times as many stars for a while, and then hardly any more. There is almost no dust that way. What have you found?', 'you have found', [
    ['edge', 'The edge of the disc in that direction', 'With no dust to blame, the stars themselves must run out.'],
    ['even', 'That the stars go on evenly forever', 'Then the factor of 4 would never stop.'],
    ['limit', 'The faintest star your telescope can show', 'You still see to fainter magnitudes. There are only few new stars there.'],
  ], ['What count does an even crowd give?', 'One of the two causes of a slow count is ruled out here.'], 'A factor of 4 means an even crowd. When it stops and no dust is in the way, you have looked out through the top of the disc.'],
  'u1.9': ['A cloud looks black against the stars in visible light. In the infrared, stars show through it. Which stars are they, and why do they show now?', 'they are', [
    ['behind', 'Stars behind the cloud, since infrared waves are longer than the grains are wide', 'The grains stop short waves and let long ones by.'],
    ['front', 'Stars in front of the cloud, which shine only in the infrared', 'Stars in front would show in visible light too.'],
    ['grains', 'They are glowing dust grains', 'Dust this cold glows at far longer waves, and not in points.'],
  ], ['Where must the stars be, if they were hidden before?', 'Compare the wavelength with the size of a grain.'], 'The cloud is a screen and not a hole in the sky. Long waves go past the tiny grains.'],
  'u1.19': ['You find two stars of the same mass and temperature. One has a hundredth of the Sun’s share of iron, the other has the same share as the Sun. Which was most likely born first?', 'born first', [
    ['poor', 'The one with little iron', 'When it was born, few stars had yet lived, made iron and thrown it out.'],
    ['rich', 'The one with much iron, as it has had time to make it', 'Small stars do not make iron. They keep the makeup they were born with.'],
    ['none', 'Iron says nothing about age', 'It is a rough date stamp, because the gas got richer as time went on.'],
  ], ['Where does the iron in a star’s surface come from?', 'How did the gas of the Galaxy change with time?'], 'Each generation of stars adds heavy elements to the gas. So little iron points to an early birth.'],
  'u2.1': ['Two stars have the same lines, so they have the same temperature. One looks redder than the other. Which is true of the redder one?', 'the redder star', [
    ['dust', 'It has more dust in front of it', 'The stars are alike, so the difference arose on the way.'],
    ['cool', 'It is cooler', 'Then its lines would differ.'],
    ['near', 'It is closer', 'Distance alone dims all colors alike. More dust usually means farther, not closer.'],
  ], ['What do the lines fix?', 'What can change a color and leave the lines?'], 'The lines tell the true color. Any extra red is dust, and its amount tells how much light was lost.'],
  'u2.7': ['A hot star in even gas dies and is replaced by one that gives eight times as many ultraviolet photons. The gas is the same. When the new glow has settled, how much wider is it?', 'the glow is', [
    ['two', 'Twice as wide', 'Eight times the photons can keep up eight times the volume, which is twice the radius.'],
    ['eight', 'Eight times as wide', 'That would be 512 times the volume.'],
    ['same', 'As wide as before', 'The extra photons would have nothing left to free.'],
  ], ['Photons out must match catches in the whole volume.', 'How does a volume go with the radius?'], 'At the same density the catches go with the volume. Eight times the volume is twice the radius.'],
  'u2.10': ['Around some young stars the gas does not glow pink. You see a blue haze instead, with the same lines as the star’s own light. What is this haze?', 'the haze is', [
    ['bounce', 'Starlight that bounces off dust', 'Dust scatters blue light best, and it copies the star’s lines.'],
    ['fall', 'Hydrogen that catches electrons', 'That gives its own pink line, and not the star’s spectrum.'],
    ['hot', 'Gas that is hotter than in a pink glow', 'Hot thin gas gives bright lines of its own.'],
  ], ['Whose lines does the haze show?', 'Does the star have enough ultraviolet to free electrons?'], 'A star too cool to free electrons can still light up the dust near it. We call that a reflection nebula.'],
  'u2.14': ['You have a 21 cm map of cold gas. A colleague complains that the great pink glows round young stars do not show in it. Why not?', 'because', [
    ['ion', 'There the hydrogen has lost its electrons, so it cannot give the line', 'The line needs a whole atom: the spins of a proton and its electron.'],
    ['dust', 'Dust hides them at 21 cm', 'Waves that long pass the dust freely.'],
    ['far', 'They are too far away', 'Some are close to us, and show as holes in the map.'],
  ], ['Which two things flip against each other to give the line?', 'What state is the gas in round a hot star?'], 'The 21 cm line shows whole atoms. The pink line shows gas that has been torn apart. You need both maps.'],
  'u2.20': ['In a falling cloud, the pieces get so dense that heat can no longer leak out. What happens then to the splitting into ever smaller pieces?', 'the splitting', [
    ['stops', 'It stops, because the pieces heat up and the Jeans mass rises', 'Warmer gas pushes back harder, so small pieces can no longer fall on their own.'],
    ['faster', 'It goes on faster, because the gas is denser', 'Density lowers the Jeans mass only while the temperature stays put.'],
    ['same', 'It goes on as before', 'The heat that stays in changes the balance.'],
  ], ['How does the Jeans mass depend on temperature?', 'What was it that let the pieces split before?'], 'Splitting needs cold gas. Trapped heat ends it, and that helps to set the smallest mass a star can have.'],
  'u3.5': ['In another galaxy the speed of the gas falls as one over the square root of the radius, beyond the last stars. What does that say about the mass out there?', 'out there', [
    ['none', 'There is hardly any: all the mass lies inside', 'This is how planets go round one Sun.'],
    ['grow', 'The mass goes on growing with the radius', 'Then the speed would stay level.'],
    ['neg', 'The mass inside gets smaller', 'The mass inside a circle can never go down as the circle grows.'],
  ], ['Use M = V²R/G.', 'What happens to V²R if V goes as 1/√R?'], 'V²R stays the same, so the mass inside stays the same. Curves like that are rare, which is why dark matter seems to be common.'],
  'u3.13': ['You point a radio dish along the Sun’s own orbit, 90° from the center. The clouds are on circles with a flat curve. What do the speeds of gas on that line look like?', 'the speeds', [
    ['neg', 'All come toward us, more so the farther they are', 'They lie outside our circle and lag behind us on theirs. We are gaining on them.'],
    ['zero', 'All read zero, as toward the center', 'Our own motion is along this line, and theirs is not wholly along it. The two do not cancel.'],
    ['pos', 'All move away from us, faster the farther they are', 'We move toward them at 230 km/s. They move that way with less of their speed.'],
  ], ['Which way does the Sun move along this line?', 'How much of a distant cloud’s motion is along the line?'], 'The Sun runs along the line at full speed. A farther cloud has only part of its speed along it. So we catch up with it.'],
  'u3.15': ['Suppose the arms were made of the same stars all the time. The inner disc goes round in less time than the outer. After ten laps of the Sun, what would the arms look like?', 'the arms', [
    ['wound', 'Wound up tightly, many times round', 'The inner end gets ahead by whole laps.'],
    ['same', 'The same as now', 'That needs a pattern that turns as one piece. Stars do not go round that way.'],
    ['straight', 'Pulled out straight', 'The inner stars run ahead, which curls the arm more and more.'],
  ], ['Which end of the arm gets ahead?', 'How many more laps does gas at half our distance make?'], 'With a flat curve, a star at half the radius makes two laps for each of ours. Galaxies are far older than ten laps, and their arms are open. So arms are not made of fixed stars.'],
  'u3.18': ['You photograph the same spiral in the infrared, where old stars give most of the light. How do the arms look now?', 'the arms', [
    ['faint', 'Smooth and much less marked', 'The old stars are spread over the whole disc, with only a small crowding in the arms.'],
    ['brighter', 'Even sharper than in blue light', 'The sharp part is the young blue stars, which add little here.'],
    ['gone', 'They are gone: old stars know no arms', 'The wave squeezes old stars too, by a little.'],
  ], ['Which stars make the arms stand out in blue light?', 'How old are the stars that give the infrared light?'], 'Arms are mostly a difference in young stars and gas. The crowd of old stars changes only a little.'],
  'u3.22': ['In the same collision, the dark matter of both clusters went straight through, and so did the galaxies. The gas did not. What does this tell you about dark matter?', 'dark matter', [
    ['pass', 'It hardly collides, with itself or with gas', 'It kept going where the gas ran into gas and stopped.'],
    ['hot', 'It must be hot gas that we have missed', 'Gas would have been stopped in the middle like the rest.'],
    ['none', 'It does not pull on anything', 'It bends the light. That is how it was mapped.'],
  ], ['What stopped the gas?', 'What would a collision do to dark matter that bumps into itself?'], 'Gas clouds run into each other, heat up and stop. Galaxies are mostly empty and pass through. Dark matter did as the galaxies did.'],
  'u4.1': ['At 2.2 µm the dust toward the center takes about 3 magnitudes. In visible light it takes about 30. Of a star’s light, how much more gets through at 2.2 µm?', 'the gain is', [
    ['big', 'About 10¹¹ times more', 'The difference is 27 magnitudes, and each 2.5 is a factor of ten.'],
    ['ten', 'Ten times more', 'Magnitudes are not amounts of light. They count factors.'],
    ['tt', '27 times more', 'The difference is 27 magnitudes. Turn it into a factor.'],
  ], ['Take the difference in magnitudes.', 'Five magnitudes is a factor of 100.'], 'Ten raised to 27/2.5 is about 6 × 10¹⁰, close to 10¹¹. That is why this work is done in the infrared.'],
  'u4.3': ['One idea is that the young stars were born right there, in a thick disc of gas round the black hole. What does such a disc have that a lone cloud there has not?', 'the disc', [
    ['dense', 'Enough density for its own gravity to beat the tide', 'The tide sets a least density. A heavy, flat disc can pass it.'],
    ['safe', 'No tide, because it is flat', 'The tide acts on everything there.'],
    ['warm', 'More heat to hold it up', 'Heat makes it harder for gas to fall together.'],
  ], ['What tears a lone cloud apart there?', 'What makes a piece of gas able to resist?'], 'Gas that piles up in a disc can get dense enough to break into stars in spite of the tide.'],
  'u4.7': ['You know the distance to the center well. But S2’s lap turns out to be 1% longer than you thought. How does your mass for the black hole change?', 'the mass', [
    ['down', 'It goes down by about 2%', 'The mass goes as one over the square of the lap.'],
    ['up', 'It goes up by about 2%', 'A slower lap on the same path needs less pull.'],
    ['one', 'It goes down by 1%', 'The lap is squared in M = a³/P².'],
  ], ['Write M = a³/P².', 'A small change in P counts twice.'], 'One percent more in P is two percent more in P², so M goes down by two percent.'],
  'u4.13': ['Suppose the central mass were instead 4.3 million dark stars, each like the Sun, all within 100 AU. What would happen to such a swarm?', 'the swarm', [
    ['hit', 'The stars would soon collide and the swarm would not last', 'They would be about 1 AU apart and move at thousands of km/s.'],
    ['fine', 'It could circle on quietly for billions of years', 'At thousands of km/s in so small a space, they would keep hitting each other.'],
    ['push', 'The stars would push each other out to a safe size', 'Gravity has no push. A few would be thrown out, and the rest would sink closer.'],
  ], ['How much room has each star?', 'How often would they meet?'], 'Nothing but a black hole can keep so much mass in so little room for so long.'],
  'u4.16': ['You see a bright ring round the shadow. One side of the ring is brighter than the other. What is the best reason?', 'the reason', [
    ['toward', 'The gas on that side comes toward us at a good part of light speed', 'Motion toward you beams light forward and makes it brighter.'],
    ['more', 'The hole pulls in more gas on that side', 'The gas goes round and round. It would even out.'],
    ['near', 'That side is closer to us', 'The difference in distance is far too small to matter.'],
  ], ['How does the gas move?', 'What does fast motion toward you do to the light?'], 'The gas circles close to the speed of light. On one side it comes at us, and its light is beamed our way.'],
  'u4.18': ['Two black holes have the same mass. One is ten times as far away as the other. How do the widths of their shadows on the sky compare?', 'the far one’s shadow is', [
    ['tenth', 'A tenth as wide', 'Same true size, ten times as far.'],
    ['hund', 'A hundredth as wide', 'Its area on the sky is a hundredth. Its width is a tenth.'],
    ['same', 'Just as wide', 'The true size is the same. On the sky it shrinks with distance.'],
  ], ['Width on the sky is size over distance.', 'The size goes only with the mass.'], 'The same mass has the same size. Ten times as far looks a tenth as wide.'],
  'u4.20': ['A red giant a hundred times as wide as the Sun, with about the same mass, comes near a black hole of a billion Suns. The Sun itself would be swallowed whole. What of the giant?', 'the giant', [
    ['torn', 'It is torn apart outside the horizon', 'It is loosely held, so the tide gets it a hundred times farther out.'],
    ['whole', 'It is swallowed whole too', 'Its tearing distance is a hundred times the Sun’s, far outside the horizon.'],
    ['safe', 'It is safe, since a large star has strong gravity', 'With the same mass and a hundred times the radius, its surface is held ten thousand times more weakly.'],
  ], ['How does the tearing distance go with the radius of the star?', 'Is that inside or outside the horizon?'], 'The tearing distance goes in step with the star’s radius. So heavy holes can still tear giants, though not stars like the Sun.'],
  'u5.3': ['A large elliptical is red. Then it swallows a small spiral full of gas, and stars form. What does its color do over the next billion years?', 'the color', [
    ['blip', 'It turns bluer for a while, then red again', 'The new blue stars die within some tens of millions of years once the gas is used up.'],
    ['blue', 'It turns blue for good', 'Only an endless supply of gas could do that.'],
    ['red', 'It gets redder at once', 'New stars include hot blue ones, which outshine many old stars.'],
  ], ['Which stars rule the color just after a burst?', 'How long do they live?'], 'Color tells whether stars were born lately. A burst is a blip on the way back to red.'],
  'u5.7': ['Two teams measure the half-light radius of one galaxy. One picture goes much deeper than the other. Yet their answers nearly agree. Why is this radius a good choice?', 'because', [
    ['most', 'Nearly all the light is in the bright part, which both pictures show', 'The faint outskirts add little to the total, so half of it lies inside nearly the same circle.'],
    ['edge', 'It marks the true edge of the galaxy', 'A galaxy has no edge. Half the light lies farther out.'],
    ['mass', 'It holds half of the mass', 'Dark matter spreads far wider than the light.'],
  ], ['How much light is in the faint outskirts?', 'What do you need to know to find half of the total?'], 'An edge depends on how deep you look. The half-light circle hardly does.'],
  'u5.11': ['Two spirals have the same brightness and distance. One has a 21 cm line 400 km/s wide, and we see it edge on. The other is tilted so that we see half of its speed along our line. How wide is its line?', 'its line is', [
    ['half', 'About 200 km/s wide', 'Equal brightness means equal spin. Only half of it shows.'],
    ['same', 'Also 400 km/s wide', 'The spin is the same, but only part of it is along our line.'],
    ['twice', 'About 800 km/s wide', 'You would divide by a half to get from this line to the true spin. Here you go the other way.'],
  ], ['What does equal brightness say about their spins?', 'What part of the spin shifts the line?'], 'Both turn alike. The tilt hides half the motion, so the line is half as wide. Before you use a width, you must undo the tilt.'],
  'u5.15': ['Astronomers later learned that there are two kinds of Cepheids. For the same beat, one kind is 1.5 magnitudes fainter. Someone used the bright kind’s rule for stars of the faint kind. What went wrong with their distances?', 'the distances', [
    ['far', 'They came out too large', 'The stars were taken to be brighter than they are. To look so faint, they would have to be farther.'],
    ['near', 'They came out too small', 'If you think a lamp is brighter than it is, you put it too far away.'],
    ['none', 'Nothing, as the beat is the same', 'The beat only gives the brightness through the right rule.'],
  ], ['Did they think the stars were too bright or too faint?', 'How far must a bright lamp be to look faint?'], 'An error of 1.5 magnitudes is a factor of 2 in distance. The same rule in the other direction once made all galaxies too near by half.'],
  'u6.6': ['You measure the speeds in a small group of five galaxies. One of them turns out to be a far galaxy that only looks close to the rest. It reads 2000 km/s faster. You leave it in. What happens to your mass for the group?', 'the mass', [
    ['high', 'It comes out much too high', 'The spread grows, and the mass goes as its square.'],
    ['low', 'It comes out too low', 'A larger spread always means a larger mass.'],
    ['none', 'It hardly changes, as it is only one of five', 'With so few, one stranger rules the spread.'],
  ], ['What does the stranger do to the spread of speeds?', 'How does the mass go with the spread?'], 'The rule trusts that all members are held. One outsider can make a group look many times too heavy.'],
  'u6.8': ['A flash goes off in the far galaxy. You see it in one image. A month later you see the same flash in the second image. What is the reason for the delay?', 'the reason', [
    ['path', 'The light of the two images takes two paths, which do not take the same time', 'One path is longer, and passes deeper in the gravity of the lens.'],
    ['speed', 'Light of the second image moves slower because it is fainter', 'Brightness does not set the speed of light.'],
    ['two', 'They are two galaxies after all', 'Two galaxies would not flash alike a month apart.'],
  ], ['Trace both images back to the source.', 'Are the two ways equally long?'], 'The delay is proof that the two are one. It also helps to measure the distance.'],
  'u6.12': ['A galaxy makes a full ring out of one behind it. Now picture the same pair with four times the mass in front. What happens to the ring?', 'the ring', [
    ['two', 'It gets twice as wide', 'The angle goes as the square root of the mass.'],
    ['four', 'It gets four times as wide', 'The square of the angle goes with the mass.'],
    ['break', 'It breaks into arcs', 'It breaks only if the line-up slips.'],
  ], ['How does the ring’s angle go with the mass?', 'Nothing has moved sideways.'], 'The line-up is still perfect, so it stays a ring. Its width goes as the square root of the mass.'],
  'u6.15': ['You find a long, thin stream of stars in our halo, and no dwarf galaxy or cluster anywhere on it. What is the most likely story?', 'the story', [
    ['gone', 'The thing it came from has been pulled apart completely', 'The stars go on along the old orbit after their home is gone.'],
    ['born', 'The stars were born in a line', 'Old stars with one makeup on one orbit point to one lost home.'],
    ['chance', 'Stars line up like this by chance', 'They move together too, which chance does not do.'],
  ], ['Where do streams come from?', 'What happens when the tide goes on long enough?'], 'Each lap strips more. In the end only the stream is left, and it remembers the orbit.'],
  'u6.16': ['A satellite is on a long, thin orbit. At its closest it is twice as near as at its average distance. When does it lose most of its stars?', 'most are lost', [
    ['close', 'Near the closest point, where the tide is strongest', 'In a halo with a flat curve the tide goes as one over the square of the distance: 4 times as strong here.'],
    ['even', 'Evenly all along the orbit', 'The tide changes by large factors along the way.'],
    ['far', 'Far out, where it spends most of its time', 'It does linger there, but the tide is weakest.'],
  ], ['How does the tide go with distance?', 'Use the tide from the notes, M(R)/R³, with M(R) growing in step with R.'], 'Stripping comes in bursts, one at each close pass. That leaves clumps along the streams.'],
  'u6.19': ['Two satellites move at the same speed through the same halo. One is ten times as heavy as the other. How do their slowdowns compare?', 'the heavy one', [
    ['ten', 'Slows ten times as quickly', 'Its wake is ten times as heavy, and pulls on each of its stars ten times as hard.'],
    ['same', 'Slows just as quickly, as all things fall alike', 'They do fall alike in the same pull. But the heavy one makes a stronger wake.'],
    ['less', 'Slows ten times more slowly, as it has more inertia', 'The drag goes as the mass squared, which more than makes up for the inertia.'],
  ], ['How heavy is the wake behind each?', 'Drag force over mass gives the slowdown.'], 'The force goes as mass squared, the slowdown as the mass. So large satellites sink and small ones stay.'],
  'u7.10': ['A black hole shines steadily at half its limit. You double the gas that falls in. Then you double it once more. What happens if the light keeps in step?', 'the gas', [
    ['blown', 'At the second doubling the light passes the limit and drives gas away', 'Half, then all, then twice the limit.'],
    ['first', 'The first doubling already takes it to twice the limit', 'Half doubled is the limit itself.'],
    ['never', 'Nothing stops it, as the hole pulls harder on more gas', 'The limit depends on the hole’s mass. That hardly changes.'],
  ], ['Light goes in step with the gas.', 'What share of the limit do you get after each step?'], 'The limit is set by the mass. So the feed cannot be raised forever: the hole must grow first.'],
};

/** Give a problem its second question. */
export function withTwin(p) {
  const t = TWINS[p.id];
  if (!t) return p;
  const [text, label, options, hints, step] = t;
  const [a] = p.parts;
  const at = ($, one, two) => ($.ask === 'two' ? two : one);
  return {
    ...p,
    variety: 'Two questions on one idea, from different sides.',
    vars: { ask: { type: 'choice', options: ['one', 'two'].map((value) => ({ value, label: value })) } },
    cases: p.cases.map((c) => ({ ...c, v: { ask: 'one' } })),
    text: (T, $) => at($, p.text(T, $), text),
    parts: [{ ...a, label: (T, $) => at($, a.label, label), options: ($) => at($, a.options, options.map(([value, l, why]) => ({ value, label: l, why }))), correct: ($) => at($, a.correct($), options[0][0]) }],
    hints: p.hints.map((h, i) => (T, $) => at($, h, hints[i] ?? hints[hints.length - 1])),
    steps: ($) => at($, p.steps($), [step]),
  };
}

/** A fixed order that gives nothing away: each answer goes where a hash of its words puts it. Two-way choices stay. */
const spot = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261) % 9973;
const order = (id, list) => (list.length < 3 ? list : [...list].sort((a, b) => spot(id + a.label) - spot(id + b.label)));
export const mixed = (p) => ({
  ...p,
  parts: p.parts.map((x) => (x.kind !== 'choice' ? x : { ...x, options: typeof x.options === 'function' ? ($) => order(p.id, x.options($)) : order(p.id, x.options) })),
});
