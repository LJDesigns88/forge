/* ===== food.js — describe what you ate, get an estimate =====
   There is no AI model inside this app and no server call, so this is a
   lookup estimator: it parses quantities and units out of plain English,
   matches each phrase against a food table, and adds it up.
   For the things Levi actually eats it lands close. It is an estimate and
   the UI says so — he can always correct the total by hand.                */

/* F(name, keywords, serving label, cal, protein, carbs, fat, alt bases)
   alt bases let "6 oz chicken" and "2 cups rice" work off the same entry. */
const F = (n, kw, serv, cal, p, c, f, per, inc) =>
  ({n, kw:kw.split('|'), serv, cal, p, c, f, per:per||null, inc:inc?inc.split('|'):null});

export const FOODS = [
  /* ---- meat, fish, eggs ---- */
  F('Chicken breast','chicken breast|grilled chicken|chicken','6 oz cooked',280,53,0,6,{oz:[47,8.8,0,1]}),
  F('Chicken thigh','chicken thigh|thighs','1 thigh',220,26,0,13,{oz:[55,6.5,0,3.2]}),
  F('Chicken nuggets','chicken nuggets|nuggets|nuggs','6 nuggets',270,14,16,17,{piece:[45,2.3,2.7,2.8]}),
  F('Chicken tenders','chicken tenders|tenders|chicken strips','3 tenders',350,28,22,16,{piece:[117,9,7,5]}),
  F('Ground beef','ground beef|hamburger meat|beef','4 oz cooked',280,26,0,19,{oz:[70,6.5,0,4.8]}),
  F('Steak','steak|ribeye|sirloin','8 oz',500,62,0,26,{oz:[62,7.8,0,3.2]}),
  F('Pork chop','pork chop|pork','1 chop',290,35,0,15,{oz:[58,7,0,3]}),
  F('Bacon','bacon','3 slices',130,9,0,10,{slice:[43,3,0,3.3],piece:[43,3,0,3.3]}),
  F('Sausage','sausage|sausage link|breakfast sausage','2 links',180,10,1,15,{link:[90,5,.5,7.5],piece:[90,5,.5,7.5]}),
  F('Hot dog','hot dog|hotdog','1 dog',180,7,2,16,{piece:[180,7,2,16]}),
  F('Burger patty','burger patty|hamburger patty|patty','1 patty (4 oz)',280,26,0,19,{piece:[280,26,0,19]}),
  F('Cheeseburger','cheeseburger|burger','1 burger',500,28,35,27,{piece:[500,28,35,27]},'beef|ground beef|burger patty|hamburger patty|patty|cheese|cheddar|bread|ketchup|mayo|mayonnaise|lettuce'),
  F('Turkey (deli)','turkey|deli turkey|lunch meat','3 oz',90,18,2,1,{oz:[30,6,.7,.3],slice:[30,6,.7,.3]}),
  F('Ham','ham','3 oz',120,17,2,5,{oz:[40,5.7,.7,1.7],slice:[40,5.7,.7,1.7]}),
  F('Tuna','tuna|tuna can|canned tuna','1 can (5 oz)',130,29,0,1,{can:[130,29,0,1],oz:[26,5.8,0,.2]}),
  F('Salmon','salmon','6 oz',350,40,0,20,{oz:[58,6.7,0,3.3]}),
  F('Shrimp','shrimp','6 oz',170,36,0,2,{oz:[28,6,0,.3]}),
  F('Eggs','egg|eggs|scrambled eggs|fried egg','1 large egg',72,6.3,.4,5,{piece:[72,6.3,.4,5]}),
  F('Egg whites','egg white|egg whites','1 cup',125,26,2,0,{cup:[125,26,2,0]}),
  F('Beef jerky','jerky|beef jerky','1 oz',80,13,5,1,{oz:[80,13,5,1]}),

  /* ---- dairy & protein supplements ---- */
  F('Greek yogurt','greek yogurt','1 cup',150,20,8,4,{cup:[150,20,8,4]}),
  F('Yogurt','yogurt','1 cup',140,8,22,3,{cup:[140,8,22,3]}),
  F('Cottage cheese','cottage cheese','1 cup',200,24,8,8,{cup:[200,24,8,8]}),
  F('Cheese','cheese|cheddar|american cheese','1 slice',80,5,1,6.5,{slice:[80,5,1,6.5],oz:[110,7,1,9],cup:[440,28,4,36]}),
  F('String cheese','string cheese|cheese stick','1 stick',80,7,1,6,{piece:[80,7,1,6]}),
  F('Whole milk','whole milk|milk','1 cup',150,8,12,8,{cup:[150,8,12,8],floz:[18.7,1,1.5,1]}),
  F('2% milk','2 percent milk|2% milk|skim milk','1 cup',122,8,12,5,{cup:[122,8,12,5],floz:[15,1,1.5,.6]}),
  F('Chocolate milk','chocolate milk','1 cup',190,8,26,5,{cup:[190,8,26,5],floz:[24,1,3.3,.6]}),
  F('Whey protein','whey|protein powder|protein shake|scoop of protein|protein|shake','1 scoop',130,25,3,2,{scoop:[130,25,3,2],piece:[130,25,3,2]}),
  F('Protein bar','protein bar','1 bar',220,20,22,7,{piece:[220,20,22,7]}),

  /* ---- grains & starch ---- */
  F('White rice','white rice|rice','1 cup cooked',205,4.3,45,.4,{cup:[205,4.3,45,.4]}),
  F('Brown rice','brown rice','1 cup cooked',215,5,45,1.8,{cup:[215,5,45,1.8]}),
  F('Pasta','pasta|noodles|spaghetti','1 cup cooked',220,8,43,1.3,{cup:[220,8,43,1.3]}),
  F('Spaghetti with meat sauce','spaghetti with meat sauce|pasta with meat sauce','1 plate',450,22,55,15,null,'pasta|noodles|spaghetti|beef|ground beef|cheese'),
  F('Bread','bread|toast|slice of bread','1 slice',80,3,15,1,{slice:[80,3,15,1],piece:[80,3,15,1]}),
  F('Bagel','bagel','1 bagel',270,11,53,1.5,{piece:[270,11,53,1.5]}),
  F('Tortilla','tortilla|wrap','1 flour tortilla',140,4,24,4,{piece:[140,4,24,4]}),
  F('Oatmeal','oatmeal|oats|overnight oats','1 cup cooked',160,6,27,3.5,{cup:[160,6,27,3.5]}),
  F('Cereal','bowl of cereal|cereal','1 cup dry',150,4,32,2,{cup:[150,4,32,2]}),
  F('Pancakes','pancake|pancakes','1 pancake',90,2.5,15,2.5,{piece:[90,2.5,15,2.5]}),
  F('Waffle','waffle|waffles','1 waffle',100,2.5,13,4,{piece:[100,2.5,13,4]}),
  F('French toast','french toast','1 slice',150,5,16,7,{slice:[150,5,16,7],piece:[150,5,16,7]}),
  F('Syrup','syrup|maple syrup','2 tbsp',110,0,27,0,{tbsp:[55,0,13.5,0]}),
  F('Pizza','pizza|cheese pizza|slice of pizza','1 slice',285,12,36,10,{slice:[285,12,36,10],piece:[285,12,36,10]}),
  F('Pepperoni pizza','pepperoni pizza','1 slice',310,13,35,13,{slice:[310,13,35,13],piece:[310,13,35,13]}),
  F('Mac and cheese','mac and cheese|macaroni and cheese|mac n cheese','1 cup',350,13,40,15,{cup:[350,13,40,15]},'cheese|cheddar|pasta|noodles'),
  F('Ramen','ramen|instant noodles','1 pack',380,8,52,14,{pack:[380,8,52,14],piece:[380,8,52,14]}),
  F('Baked potato','baked potato|potato','1 medium',160,4,37,.2,{piece:[160,4,37,.2]}),
  F('Mashed potatoes','mashed potatoes','1 cup',240,4,35,9,{cup:[240,4,35,9]}),
  F('French fries','french fries|fries','1 medium order',340,4,44,16),
  F('Tater tots','tater tots|tots','9 tots',160,1,18,9,{piece:[18,.1,2,1]}),
  F('Sweet potato','sweet potato','1 medium',110,2,26,.1,{piece:[110,2,26,.1]}),
  F('Corn','corn','1 cup',145,5,31,2,{cup:[145,5,31,2]}),
  F('Black beans','black beans|beans|refried beans','1 cup',230,15,41,1,{cup:[230,15,41,1]}),
  F('Chili','chili','1 cup',280,20,25,12,{cup:[280,20,25,12]},'beef|ground beef|beans|black beans|cheese'),

  /* ---- meals & sandwiches ---- */
  F('Turkey sandwich','turkey sandwich|sandwich|sub','1 sandwich',350,22,40,10,{piece:[350,22,40,10]},'turkey|deli turkey|lunch meat|ham|bread|toast|cheese|cheddar|mayo|mayonnaise|lettuce'),
  F('PB&J','peanut butter and jelly sandwich|peanut butter and jelly|pbj sandwich|pb and j sandwich|pbj|pb and j','1 sandwich',380,13,50,15,{piece:[380,13,50,15]},'peanut butter|pb|bread|toast|jelly'),
  F('Burrito','chicken burrito|steak burrito|bean burrito|burrito','1 burrito',900,40,100,36,{piece:[900,40,100,36]},'beef|ground beef|steak|chicken|chicken breast|cheese|cheddar|rice|white rice|beans|black beans|sour cream|guacamole|avocado|salsa|lettuce|tortilla'),
  F('Taco','taco|tacos','1 loaded taco',240,14,16,13,{piece:[240,14,16,13]},'beef|ground beef|steak|chicken|cheese|cheddar|lettuce|salsa|sour cream|tortilla|guacamole|avocado|beans|black beans|rice'),
  F('Quesadilla','chicken quesadilla|cheese quesadilla|quesadilla','1 quesadilla',500,22,40,28,{piece:[500,22,40,28]},'cheese|cheddar|chicken|chicken breast|beef|tortilla|sour cream|salsa'),
  F('Chipotle chicken bowl','chipotle bowl|chipotle chicken bowl|chipotle','1 bowl',750,55,75,27,null,'chicken|chicken breast|steak|beef|rice|white rice|brown rice|beans|black beans|cheese|cheddar|sour cream|guacamole|avocado|salsa|lettuce|corn'),
  F('Chick-fil-A sandwich','chick fil a sandwich|chickfila sandwich|chicken sandwich','1 sandwich',440,28,40,19,{piece:[440,28,40,19]},'chicken|chicken breast|bread|mayo|mayonnaise|cheese|lettuce'),
  F('Chick-fil-A nuggets','chick fil a nuggets|chickfila nuggets','8 nuggets',250,27,11,11,{piece:[31,3.4,1.4,1.4]}),
  F('Big Mac','big mac','1 burger',590,25,46,34,{piece:[590,25,46,34]}),
  F('Salad','salad|side salad','1 side salad',150,3,10,11,null,'lettuce|ranch|ranch dressing|carrots|carrot'),
  F('Soup','soup','1 cup',180,9,18,8,{cup:[180,9,18,8]}),

  /* ---- fruit & veg ---- */
  F('Banana','banana|bananas','1 medium',105,1.3,27,.4,{piece:[105,1.3,27,.4]}),
  F('Apple','apple|apples','1 medium',95,.5,25,.3,{piece:[95,.5,25,.3]}),
  F('Orange','orange|oranges','1 medium',62,1,15,.2,{piece:[62,1,15,.2]}),
  F('Grapes','grapes','1 cup',104,1,27,.2,{cup:[104,1,27,.2]}),
  F('Strawberries','strawberries|strawberry','1 cup',50,1,12,.5,{cup:[50,1,12,.5]}),
  F('Blueberries','blueberries|blueberry','1 cup',85,1,21,.5,{cup:[85,1,21,.5]}),
  F('Avocado','avocado|guacamole','1 avocado',240,3,12,22,{piece:[240,3,12,22]}),
  F('Broccoli','broccoli','1 cup',55,4,11,.6,{cup:[55,4,11,.6]}),
  F('Green beans','green beans','1 cup',44,2,10,.3,{cup:[44,2,10,.3]}),
  F('Carrots','carrots|carrot','1 cup',52,1,12,.3,{cup:[52,1,12,.3]}),

  /* ---- nuts, snacks, sweets ---- */
  F('Peanut butter','peanut butter|pb','2 tbsp',190,8,7,16,{tbsp:[95,4,3.5,8]}),
  F('Almonds','almonds','1 oz',165,6,6,14,{oz:[165,6,6,14],cup:[825,30,30,70]}),
  F('Peanuts','peanuts','1 oz',160,7,5,14,{oz:[160,7,5,14]}),
  F('Cashews','cashews','1 oz',157,5,9,12,{oz:[157,5,9,12]}),
  F('Trail mix','trail mix','1/4 cup',170,5,16,11,{cup:[680,20,64,44]}),
  F('Granola bar','granola bar|cliff bar|clif bar','1 bar',140,3,24,4,{piece:[140,3,24,4]}),
  F('Chips','chips|potato chips|lays','1 oz',150,2,15,10,{oz:[150,2,15,10],bag:[150,2,15,10]}),
  F('Doritos','doritos','1 oz',150,2,18,8,{oz:[150,2,18,8],bag:[150,2,18,8]}),
  F('Pretzels','pretzels','1 oz',110,3,23,1,{oz:[110,3,23,1]}),
  F('Crackers','crackers|cheese crackers','1 oz',140,3,18,6,{oz:[140,3,18,6],bag:[140,3,18,6]}),
  F('Pop-Tart','pop tart|toaster pastry','1 pastry',200,2,38,5,{piece:[200,2,38,5]}),
  F('Uncrustable','uncrustable','1 sandwich',210,5,25,9,{piece:[210,5,25,9]},'peanut butter|pb|bread|toast|jelly'),
  F('Hot Pocket','hot pocket','1 pocket',300,12,37,11,{piece:[300,12,37,11]},'cheese|ham|pepperoni'),
  F('Nutella','nutella|chocolate spread','2 tbsp',200,2,22,12,{tbsp:[100,1,11,6]}),
  F('Rice cake','rice cake|rice cakes','1 cake',35,1,7,0,{piece:[35,1,7,0]}),
  F('Beef stick','beef stick|slim jim|meat stick','1 stick',110,6,1,9,{piece:[110,6,1,9]}),
  F('Popcorn','popcorn','3 cups',90,3,18,1,{cup:[30,1,6,.3]}),
  F('Cookie','cookie|cookies','1 cookie',160,2,22,8,{piece:[160,2,22,8]}),
  F('Brownie','brownie|brownies','1 brownie',240,3,35,11,{piece:[240,3,35,11]}),
  F('Ice cream','ice cream','1 cup',280,5,32,15,{cup:[280,5,32,15],scoop:[140,2.5,16,7.5]}),
  F('Donut','donut|doughnut','1 donut',250,4,30,13,{piece:[250,4,30,13]}),
  F('Muffin','muffin','1 muffin',400,6,55,18,{piece:[400,6,55,18]}),
  F('Candy bar','candy bar|snickers|candy','1 bar',240,3,30,12,{piece:[240,3,30,12]}),
  F('Gummies','gummies|gummy bears|sour patch','1 oz',100,1,23,0,{oz:[100,1,23,0]}),

  /* ---- drinks ---- */
  F('Soda','soda|coke|pepsi|sprite|dr pepper|mountain dew','12 oz',150,0,39,0,{floz:[12.5,0,3.25,0],can:[150,0,39,0]}),
  F('Gatorade','gatorade|powerade|sports drink','20 oz',140,0,36,0,{floz:[7,0,1.8,0]}),
  F('Juice','juice|orange juice|apple juice','1 cup',110,.5,26,0,{cup:[110,.5,26,0],floz:[13.7,0,3.2,0]}),
  F('Lemonade','lemonade','1 cup',100,0,26,0,{cup:[100,0,26,0],floz:[12.5,0,3.2,0]}),
  F('Energy drink','energy drink|monster|celsius|red bull','1 can',160,0,39,0,{can:[160,0,39,0]}),
  F('Smoothie','smoothie','1 (16 oz)',300,8,55,5,{floz:[18.7,.5,3.4,.3]},'milk|whole milk|2 percent milk|banana|bananas|strawberries|strawberry|blueberries|blueberry|yogurt|greek yogurt|peanut butter|pb|juice|honey|oats|oatmeal'),
  F('Milkshake','milkshake|shake from','1 (16 oz)',550,12,80,20),
  F('Water','water','1 cup',0,0,0,0,{cup:[0,0,0,0],floz:[0,0,0,0]}),
  F('Coffee','coffee','1 cup',5,0,0,0,{cup:[5,0,0,0]}),

  /* ---- fats & condiments ---- */
  F('Butter','butter','1 tbsp',100,0,0,11,{tbsp:[100,0,0,11]}),
  F('Olive oil','olive oil|oil','1 tbsp',120,0,0,14,{tbsp:[120,0,0,14]}),
  F('Mayo','mayo|mayonnaise','1 tbsp',90,0,0,10,{tbsp:[90,0,0,10]}),
  F('Ranch','ranch|ranch dressing','2 tbsp',130,1,2,13,{tbsp:[65,.5,1,6.5]}),
  F('Ketchup','ketchup','1 tbsp',20,0,5,0,{tbsp:[20,0,5,0]}),
  F('Honey','honey','1 tbsp',64,0,17,0,{tbsp:[64,0,17,0]}),
];

/* ---------- brands ----------
   He eats food with names on it, not "Greek yogurt, 1 cup". Each brand maps to
   the generic entry it really is, with a multiplier where the branded portion
   differs from the standard serving. Longest match wins, so "chobani flip"
   beats "chobani".                                                          */
const BRANDS = [
  /* dairy & protein */
  ['chobani flip','greek yogurt',1.4], ['chobani','greek yogurt',1],
  ['oikos','greek yogurt',1], ['fage','greek yogurt',1], ['yoplait','yogurt',1],
  ['dannon','yogurt',1], ['activia','yogurt',1],
  ['fairlife core power','protein shake',1.2], ['fairlife','whole milk',1],
  ['core power','protein shake',1.2], ['premier protein','protein shake',1],
  ['muscle milk','protein shake',1.1], ['ensure','protein shake',.9],
  ['optimum nutrition','whey',1], ['gold standard','whey',1], ['ghost whey','whey',1],
  ['quest bar','protein bar',1], ['pure protein','protein bar',.9],
  ['clif builder','protein bar',1.1], ['clif bar','granola bar',1.7],
  ['nature valley','granola bar',1], ['kind bar','granola bar',1.3],
  ['babybel','cheese',1], ['sargento','string cheese',1],
  /* snacks */
  ['goldfish','crackers',1], ['cheez it','crackers',1], ['cheez-it','crackers',1],
  ['ritz','crackers',1], ['wheat thins','crackers',1], ['triscuit','crackers',1],
  ['doritos','doritos',1], ['takis','chips',1], ['cheetos','chips',1],
  ['pringles','chips',1], ['lays','chips',1], ['sun chips','chips',1],
  ['oreo','cookie',.5], ['chips ahoy','cookie',.5], ['pop tarts','pop tart',2],
  ['rice krispie treat','granola bar',.7], ['fruit snacks','gummies',.8],
  ['sour patch','gummies',1], ['skittles','gummies',1], ['starburst','gummies',1],
  ['snickers','candy bar',1], ['kit kat','candy bar',.9], ['reeses','candy bar',.9],
  ['twix','candy bar',1], ['m&ms','candy bar',1], ['hershey','candy bar',.9],
  ['ben and jerry','ice cream',1.2], ['halo top','ice cream',.4],
  /* meals & brands */
  ['uncrustables','uncrustable',1], ['hot pockets','hot pocket',1],
  ['eggo','waffle',1], ['kodiak','pancakes',1],
  ['cheerios','cereal',1], ['frosted flakes','cereal',1], ['lucky charms','cereal',1],
  ['honey nut','cereal',1], ['raisin bran','cereal',1], ['life cereal','cereal',1],
  ['cinnamon toast crunch','cereal',1], ['fruity pebbles','cereal',1],
  ['chick fil a nuggets','chick fil a nuggets',1], ['chickfila nuggets','chick fil a nuggets',1],
  ['chick fil a','chick fil a sandwich',1], ['chickfila','chick fil a sandwich',1],
  ['raising canes','chicken tenders',1.3], ['canes','chicken tenders',1.3],
  ['in n out','cheeseburger',1], ['whataburger','cheeseburger',1.2],
  ['five guys','cheeseburger',1.4], ['wendys','cheeseburger',1.1],
  ['mcdonalds','cheeseburger',1], ['burger king','cheeseburger',1.1],
  ['panda express','chipotle bowl',.8], ['jersey mikes','sub',1.2],
  ['jimmy johns','sub',1], ['panera','sub',1], ['subway','sub',1],
  ['dominos','pizza',1], ['papa johns','pizza',1], ['little caesars','pizza',1],
  ['digiorno','pizza',1.1], ['totinos','pizza',.8],
  /* drinks */
  ['celsius','energy drink',.1], ['monster','energy drink',1], ['red bull','energy drink',.8],
  ['bang','energy drink',.1], ['alani','energy drink',.1], ['prime energy','energy drink',.1],
  ['prime','gatorade',.7], ['bodyarmor','gatorade',1], ['powerade','gatorade',1],
  ['capri sun','juice',.6], ['sunny d','juice',1],
  ['coca cola','soda',1], ['mountain dew','soda',1], ['dr pepper','soda',1],
  ['arizona','juice',1.5], ['starbucks','coffee',1],
];

/* phrases that contain the word "and" — protect them before splitting */
const PHRASES = ['mac and cheese','macaroni and cheese','peanut butter and jelly','pb and j',
  'chicken and rice','spaghetti with meat sauce','pasta with meat sauce','rice and beans'];

const NUMWORD = {a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,
  nine:9,ten:10,eleven:11,twelve:12,half:.5,couple:2,few:3,dozen:12};

/* unit word -> canonical base key */
const UNIT = {
  oz:'oz', ounce:'oz', ounces:'oz',
  floz:'floz', 'fl oz':'floz',
  cup:'cup', cups:'cup', bowl:'cup', bowls:'cup',
  tbsp:'tbsp', tablespoon:'tbsp', tablespoons:'tbsp', spoonful:'tbsp', spoon:'tbsp',
  slice:'slice', slices:'slice', piece:'piece', pieces:'piece',
  scoop:'scoop', scoops:'scoop', can:'can', cans:'can',
  link:'link', links:'link', pack:'pack', packs:'pack',
  bag:'bag', bags:'bag',
};
/* drinks measured in "oz" mean fluid ounces */
/* "pb and honey sandwich" used to come back as a turkey sandwich, because
   "sandwich" is a longer keyword than "honey" and won the match. A sandwich is
   not a food - it is bread plus whatever he says is in it. So when a container
   word shows up next to real ingredients, build it from the parts instead of
   guessing which named sandwich he meant. */
const CONTAINERS = {
  sandwich: {base:'bread',    n:2, label:'sandwich'},
  sammich:  {base:'bread',    n:2, label:'sandwich'},
  sub:      {base:'bread',    n:2, label:'sub'},
  toast:    {base:'bread',    n:1, label:'toast'},
  bagel:    {base:'bagel',    n:1, label:'bagel'},
  wrap:     {base:'tortilla', n:1, label:'wrap'},
  tortilla: {base:'tortilla', n:1, label:'wrap'},
};
const CONTAINER_RE = new RegExp(`(^|[^a-z])(${Object.keys(CONTAINERS).join('|')})([^a-z]|$)`);

const MAX_QTY = 40;   /* nobody eats 41 servings of anything in one entry */
const LIQUID = /milk|soda|juice|gatorade|powerade|lemonade|water|coffee|smoothie|shake|energy/;

function qtyFrom(s){
  /* "1 1/2", "1/2", "2.5", "two", "a", "half", "1/2" */
  let t = s.replace(/\u00bd/g,' 1/2').replace(/\u00bc/g,' 1/4').replace(/\u00be/g,' 3/4');
  let m = t.match(/(\d+)\s+(\d+)\s*\/\s*(\d+)/);
  if(m) return {q:Number(m[1]) + Number(m[2])/Number(m[3]), rest:t.replace(m[0],' ')};
  m = t.match(/(\d+)\s*\/\s*(\d+)/);
  if(m) return {q:Number(m[1])/Number(m[2]), rest:t.replace(m[0],' ')};
  m = t.match(/(\d+(?:\.\d+)?)\s*x?/);
  if(m) return {q:Number(m[1]), rest:t.replace(m[0],' ')};
  const w = t.trim().split(/\s+/);
  for(let i=0;i<Math.min(2,w.length);i++){
    const v = NUMWORD[w[i]];
    if(v==null) continue;
    /* "a couple of" — the real count is the next word, not the article */
    if((w[i]==='a'||w[i]==='an') && NUMWORD[w[i+1]]!=null) continue;
    w.splice(i,1); return {q:v, rest:w.join(' ')};
  }
  return {q:null, rest:t};
}

function unitFrom(s){
  for(const key of Object.keys(UNIT).sort((a,b)=>b.length-a.length)){
    const re = new RegExp(`(^|[^a-z])${key}([^a-z]|$)`);
    if(re.test(s)) return {u:UNIT[key], key, rest:s.replace(re,' ')};
  }
  return {u:null, key:null, rest:s};
}

function matchFood(s){
  /* brands first, longest name wins, so "chobani flip" beats "chobani" */
  let brand=null;
  for(const [name, target, mult] of BRANDS){
    if(!s.includes(name)) continue;
    if(brand && brand[0].length >= name.length) continue;
    brand = [name, target, mult];
  }
  if(brand){
    const [name, target, mult] = brand;
    for(const f of FOODS){
      if(!f.kw.includes(target)) continue;
      return {f, kw:name, mult};
    }
  }
  let best=null, bestKw=null, bestScore=0;
  for(const f of FOODS){
    for(const k of f.kw){
      if(!s.includes(k)) continue;
      const score = k.length + (s.trim()===k ? 5 : 0);
      if(score > bestScore){ bestScore = score; best = f; bestKw = k; }  /* ties keep the earlier, more specific entry */
    }
  }
  return best ? {f:best, kw:bestKw, mult:1} : null;
}

function baseFor(f, unit, name, qty){
  if(!unit){
    /* "3 chicken tenders" means three tenders, not three 3-tender servings */
    if(qty!=null && qty!==1 && f.per?.piece)
      return {vals:f.per.piece, label:'piece', exact:true};
    return {vals:[f.cal,f.p,f.c,f.f], label:f.serv, exact:true};
  }
  let u = unit;
  if(u==='oz' && LIQUID.test(name) && f.per?.floz) u='floz';
  if(f.per && f.per[u]) return {vals:f.per[u], label:u==='floz'?'fl oz':u, exact:true};
  /* unit we can't honour for this food — fall back to servings, say so */
  return {vals:[f.cal,f.p,f.c,f.f], label:f.serv, exact:false};
}

/* ---------- the parser ---------- */
export function parseFood(text){
  let t = ' ' + String(text||'').toLowerCase()
    .replace(/[^a-z0-9/.,\n+&½¼¾%-]+/g,' ')
    .replace(/\s+/g,' ') + ' ';
  for(const p of PHRASES) t = t.split(p).join(p.replace(/ and /g,' ~ ').replace(/ with /g,' ^ '));

  const chunks = t.split(/,|\n|\+|&|\bwith\b|\band\b|\bplus\b|\bin\b|\bon\b/)
    .map(c=>c.replace(/~/g,'and').replace(/\^/g,'with').trim())
    .filter(c=>c.length>1);

  const items=[], unknown=[];
  for(const raw of chunks){
    const {q, rest:r1} = qtyFrom(raw);
    const {u, key, rest:r2} = unitFrom(r1);

    /* A container word ("sandwich", "wrap", "toast") is set aside first, so the
       things actually in it get matched on their own merits. */
    let container = null, body = r2;
    const cm = CONTAINER_RE.exec(r2);
    if(cm){
      const named = matchFood(r2);
      /* only treat it as a container if it is not itself a known dish by name
         ("chicken sandwich" and "pb&j" are real entries and should stay whole) */
      const isNamedDish = named && named.kw.length > cm[2].length;
      if(!isNamedDish){
        container = CONTAINERS[cm[2]];
        body = r2.replace(CONTAINER_RE, ' ');
      }
    }

    /* One phrase can name several foods - "rice beans and cheese" is three.
       Match the strongest, strip it out, and go again on what is left. */
    let text = body, first = true, found = 0;
    for(let pass=0; pass<5; pass++){
      /* don't fall back to the raw phrase when a container word was stripped
         out of it - the container adds its own bread further down */
      const hit = matchFood(text) || (first && !container ? matchFood(raw) : null);
      if(!hit) break;
      const {f, kw, mult=1} = hit;
      /* a unit word that is part of the food's own name is not a measurement */
      const unit = (first && key && f.kw.some(k=>k.includes(key))) ? null : (first ? u : null);
      /* a fat-fingered "1000 eggs" must not be able to write 72,000 calories
         into his day. Clamp to something a person could actually eat. */
      let n = first ? (q==null ? 1 : q) : 1;
      if(!Number.isFinite(n) || n <= 0) n = 1;
      const clamped = n > MAX_QTY;
      if(clamped) n = MAX_QTY;
      const base = baseFor(f, unit, f.kw[0], first ? q : null);
      const bm = mult || 1;
      const brandName = bm !== 1 || BRANDS.some(b=>b[0]===kw)
        ? kw.replace(/\b\w/g, c=>c.toUpperCase()) : null;
      items.push({
        food:f,
        name: brandName || f.n,
        qty:n,
        unitLabel: base.label,
        cal:Math.round(base.vals[0]*n*bm),
        p:+(base.vals[1]*n*bm).toFixed(1),
        c:+(base.vals[2]*n*bm).toFixed(1),
        f:+(base.vals[3]*n*bm).toFixed(1),
        assumed: !base.exact,
        clamped,
        text: raw.trim(),
      });
      /* A brand match must take its generic word with it, or "fairlife milk"
         counts Fairlife AND a cup of milk, and "chick fil a sandwich" counts
         the sandwich twice. Strip the brand, every other brand pointing at the
         same food, and the food's own keywords. */
      if(BRANDS.some(b=>b[0]===kw)){
        /* strip the LONGEST forms first: "chick fil a sandwich" has to go
           before "chick fil a", or a bare "sandwich" is left behind and
           matches the generic sandwich entry a second time */
        const target = BRANDS.find(b=>b[0]===kw)[1];
        const words = [...f.kw, ...BRANDS.filter(b=>b[1]===target).map(b=>b[0])]
          .sort((a,b)=>b.length-a.length);
        for(const w of words) text = text.split(w).join(' ');
      }
      text = text.split(kw).join(' ');
      text = text.replace(/\s+/g,' ');
      first = false; found++;
      if(!text.replace(/\b(of|a|an|the|some|my|with|and)\b/g,'').trim()) break;
    }
    if(container){
      if(found){
        /* bread for the sandwich he described, on top of the filling */
        const basefood = FOODS.find(f=>f.kw.includes(container.base));
        if(basefood){
          const mult = (q==null ? 1 : Math.min(q, MAX_QTY)) * container.n;
          items.push({
            food:basefood, name:basefood.n, qty:mult,
            unitLabel:'slice', cal:Math.round(basefood.cal*mult),
            p:+(basefood.p*mult).toFixed(1), c:+(basefood.c*mult).toFixed(1),
            f:+(basefood.f*mult).toFixed(1),
            assumed:true, clamped:false, text:raw.trim(),
          });
          found++;
        }
      }else{
        /* a bare "sandwich" with nothing named - fall back to the generic one */
        const named = matchFood(raw);
        if(named){
          const base = baseFor(named.f, null, named.f.kw[0], q);
          const n = q==null ? 1 : Math.min(q, MAX_QTY);
          items.push({food:named.f, name:named.f.n, qty:n, unitLabel:base.label,
            cal:Math.round(base.vals[0]*n), p:+(base.vals[1]*n).toFixed(1),
            c:+(base.vals[2]*n).toFixed(1), f:+(base.vals[3]*n).toFixed(1),
            assumed:true, clamped:false, text:raw.trim()});
          found++;
        }
      }
    }
    if(!found) unknown.push(raw.trim());
  }

  /* "2 tacos with beef and cheese" is two tacos, not two tacos plus a serving
     of beef plus a serving of cheese. A dish absorbs anything listed after it
     that it already contains, and says so rather than silently dropping it. */
  const absorbed = [];
  for(let i=0;i<items.length;i++){
    const inc = items[i].food?.inc;
    if(!inc) continue;
    for(let j=i+1;j<items.length;j++){
      const other = items[j];
      if(!other || other.absorbedBy) continue;
      if(other.food?.inc) continue;                       /* never swallow another dish */
      if(other.food.kw.some(k=>inc.includes(k))){
        other.absorbedBy = items[i].name;
        absorbed.push({name:other.name, into:items[i].name});
      }
    }
  }
  const kept = items.filter(i=>!i.absorbedBy && (i.cal > 0 || i.p > 0 || /water|coffee/i.test(i.name)));

  const totals = kept.reduce((a,i)=>({
    cal:a.cal+i.cal, p:+(a.p+i.p).toFixed(1), c:+(a.c+i.c).toFixed(1), f:+(a.f+i.f).toFixed(1),
  }), {cal:0,p:0,c:0,f:0});
  return {items:kept, unknown, absorbed, totals};
}

/* ---------- the honest read on the day ---------- */
/* He asked: don't be mean, but tell me when something sets me back. */
export function foodVerdict(totals, nut, items=[]){
  const out = [];
  const sugarDrinks = items.filter(i=>/soda|gatorade|juice|lemonade|energy|milkshake/i.test(i.name));
  const liquidSugar = sugarDrinks.reduce((a,i)=>a+i.c,0);

  const pPct = nut.protein ? totals.p/nut.protein : 0;
  if(pPct >= 1)      out.push({tone:'good', msg:`${Math.round(totals.p)} g protein — that is the number. This is a day that builds something.`});
  else if(pPct >= .8) out.push({tone:'good', msg:`${Math.round(totals.p)} g protein, ${Math.round(nut.protein-totals.p)} g short. One scoop of whey in milk closes it.`});
  else if(pPct >= .5) out.push({tone:'warn', msg:`${Math.round(totals.p)} g protein against a target of ${nut.protein}. Not a disaster, but this is the day where the training does less than it could. Two easy fixes: a shake, and double the meat at dinner.`});
  else                out.push({tone:'bad',  msg:`${Math.round(totals.p)} g protein is well under ${nut.protein} g. This is the one thing that genuinely sets you back — you can train perfectly and still not grow on this. Add a shake now and eggs in the morning.`});

  if(totals.cal && totals.cal < nut.calories*0.75)
    out.push({tone:'warn', msg:`About ${totals.cal} calories against ${nut.calories}. At 15 and training six days a week, under-eating shows up as feeling weak in PT before it shows up anywhere else.`});
  else if(totals.cal > nut.calories*1.35)
    out.push({tone:'warn', msg:`About ${totals.cal} calories against ${nut.calories}. One day over is nothing. A whole week like this and the abs get further away, not closer.`});

  if(liquidSugar >= 60)
    out.push({tone:'warn', msg:`${Math.round(liquidSugar)} g of carbs came from drinks. That is the easiest ${Math.round(liquidSugar*4)} calories you will ever cut, and it buys you nothing — swap to water or milk and you keep the food.`});

  return out;
}

export function addToDay(daily, totals){
  return {
    protein: Math.round((daily.protein||0) + totals.p),
    calories: Math.round((daily.calories||0) + totals.cal),
    carbs: Math.round((daily.carbs||0) + totals.c),
    fat: Math.round((daily.fat||0) + totals.f),
  };
}
