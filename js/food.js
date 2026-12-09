/* ===== food.js — describe what you ate, get an estimate =====
   There is no AI model inside this app and no server call, so this is a
   lookup estimator: it parses quantities and units out of plain English,
   matches each phrase against a food table, and adds it up.
   For the things Levi actually eats it lands close. It is an estimate and
   the UI says so — he can always correct the total by hand.                */

/* F(name, keywords, serving label, cal, protein, carbs, fat, alt bases)
   alt bases let "6 oz chicken" and "2 cups rice" work off the same entry. */
/* x holds everything past the four macros: fiber, sugar, satfat, sodium,
   potassium, calcium, iron, vitc, vitd, and nova - the NOVA food-processing
   class, 1 (whole food) to 4 (ultra-processed). */
const F = (n, kw, serv, cal, p, c, f, per, inc, x) =>
  ({n, kw:kw.split('|'), serv, cal, p, c, f,
    per:per||null, inc:inc?inc.split('|'):null, x:x||null});

export const MICROS = ['fiber','sugar','satfat','sodium','potassium','calcium','iron','vitc','vitd'];
export const MICRO_LABEL = {fiber:'Fiber', sugar:'Sugar', satfat:'Sat fat', sodium:'Sodium',
  potassium:'Potassium', calcium:'Calcium', iron:'Iron', vitc:'Vitamin C', vitd:'Vitamin D'};
export const MICRO_UNIT = {fiber:'g', sugar:'g', satfat:'g', sodium:'mg',
  potassium:'mg', calcium:'mg', iron:'mg', vitc:'mg', vitd:'mcg'};
/* daily targets for a 15-year-old male athlete */
export const MICRO_TARGET = {fiber:31, sugar:55, satfat:25, sodium:2300,
  potassium:3000, calcium:1300, iron:11, vitc:75, vitd:15};
export const MICRO_LIMIT = new Set(['sugar','satfat','sodium']);

export const FOODS = [
  F('Chicken breast','chicken breast|grilled chicken|chicken|chiken','6 oz cooked',280,53,0,6,{"oz": [47, 8.8, 0, 1]},null,{fiber:0,sugar:0,satfat:1.7,sodium:125,potassium:440,calcium:25,iron:1.8,vitc:0,vitd:0.2,nova:1}),
  F('Chicken thigh','chicken thigh|thighs|chicken thighs|dark meat chicken','1 thigh',220,26,0,13,{"oz": [55, 6.5, 0, 3.2]},null,{fiber:0,sugar:0,satfat:3.5,sodium:95,potassium:230,calcium:12,iron:1.1,vitc:0,vitd:0.1,nova:1}),
  F('Chicken nuggets','chicken nuggets|nuggets|nuggs|chicken nugget','6 nuggets',270,14,16,17,{"piece": [45, 2.3, 2.7, 2.8]},null,{fiber:1,sugar:0.5,satfat:3,sodium:540,potassium:230,calcium:20,iron:1,vitc:0,vitd:0.2,nova:4}),
  F('Chicken tenders','chicken tenders|tenders|chicken strips|chicken fingers','3 tenders',350,28,22,16,{"piece": [117, 9, 7, 5]},null,{fiber:1.5,sugar:0.5,satfat:3,sodium:900,potassium:380,calcium:25,iron:1.5,vitc:0,vitd:0.2,nova:4}),
  F('Ground beef','ground beef|hamburger meat|beef|mince','4 oz cooked',280,26,0,19,{"oz": [70, 6.5, 0, 4.8]},null,{fiber:0,sugar:0,satfat:5,sodium:85,potassium:350,calcium:20,iron:2.6,vitc:0,vitd:0.1,nova:1}),
  F('Steak','steak|ribeye|sirloin|stake','8 oz',500,62,0,26,{"oz": [62, 7.8, 0, 3.2]},null,{fiber:0,sugar:0,satfat:8,sodium:130,potassium:750,calcium:35,iron:6,vitc:0,vitd:0.2,nova:1}),
  F('Pork chop','pork chop|pork|pork chops|porkchop','1 chop',290,35,0,15,{"oz": [58, 7, 0, 3]},null,{fiber:0,sugar:0,satfat:5,sodium:90,potassium:500,calcium:30,iron:1,vitc:0,vitd:1.3,nova:1}),
  F('Bacon','bacon|bacon strips|bakon','3 slices',130,9,0,10,{"slice": [43, 3, 0, 3.3], "piece": [43, 3, 0, 3.3]},null,{fiber:0,sugar:0,satfat:3.3,sodium:430,potassium:110,calcium:2,iron:0.3,vitc:0,vitd:0.3,nova:4}),
  F('Sausage','sausage|sausage link|breakfast sausage|sausage links|sausages','2 links',180,10,1,15,{"link": [90, 5, 0.5, 7.5], "piece": [90, 5, 0.5, 7.5]},null,{fiber:0,sugar:0.5,satfat:5,sodium:390,potassium:150,calcium:10,iron:0.7,vitc:0,vitd:0.3,nova:4}),
  F('Hot dog','hot dog|hotdog|hot dogs|frank','1 dog',180,7,2,16,{"piece": [180, 7, 2, 16]},null,{fiber:0,sugar:1,satfat:6,sodium:570,potassium:100,calcium:50,iron:0.6,vitc:0,vitd:0.1,nova:4}),
  F('Burger patty','burger patty|hamburger patty|patty','1 patty (4 oz)',280,26,0,19,{"piece": [280, 26, 0, 19]}),
  F('Cheeseburger','cheeseburger|burger|hamburger|chesseburger|quarter pounder','1 burger',500,28,35,27,{"piece": [500, 28, 35, 27]},'beef|ground beef|burger patty|hamburger patty|patty|cheese|cheddar|bread|ketchup|mayo|mayonnaise|lettuce',{fiber:2,sugar:10,satfat:12,sodium:1100,potassium:430,calcium:280,iron:4.3,vitc:2,vitd:0.3,nova:4}),
  F('Turkey (deli)','turkey|deli turkey|lunch meat|turkey slices|lunchmeat','3 oz',90,18,2,1,{"oz": [30, 6, 0.7, 0.3], "slice": [30, 6, 0.7, 0.3]},null,{fiber:0,sugar:1.5,satfat:0.4,sodium:900,potassium:270,calcium:10,iron:0.7,vitc:0,vitd:0.1,nova:4}),
  F('Ham','ham|deli ham|sliced ham|hamm','3 oz',120,17,2,5,{"oz": [40, 5.7, 0.7, 1.7], "slice": [40, 5.7, 0.7, 1.7]},null,{fiber:0,sugar:2,satfat:1.3,sodium:1050,potassium:290,calcium:10,iron:0.9,vitc:0,vitd:0.4,nova:4}),
  F('Tuna','tuna|tuna can|canned tuna|tuna fish|tunafish','1 can (5 oz)',130,29,0,1,{"can": [130, 29, 0, 1], "oz": [26, 5.8, 0, 0.2]},null,{fiber:0,sugar:0,satfat:0.3,sodium:280,potassium:200,calcium:12,iron:1.1,vitc:0,vitd:2,nova:3}),
  F('Salmon','salmon|grilled salmon|baked salmon|salmon fillet|samon','6 oz',350,40,0,20,{"oz": [58, 6.7, 0, 3.3]},null,{fiber:0,sugar:0,satfat:4.5,sodium:105,potassium:650,calcium:25,iron:0.6,vitc:0,vitd:19,nova:1}),
  F('Shrimp','shrimp|shrimps|prawns|srimp','6 oz',170,36,0,2,{"oz": [28, 6, 0, 0.3]},null,{fiber:0,sugar:0,satfat:0.5,sodium:190,potassium:440,calcium:120,iron:0.9,vitc:0,vitd:0.2,nova:1}),
  F('Eggs','egg|eggs|scrambled eggs|fried egg|boiled egg','1 large egg',72,6.3,0.4,5,{"piece": [72, 6.3, 0.4, 5]},null,{fiber:0,sugar:0.2,satfat:1.6,sodium:71,potassium:69,calcium:28,iron:0.9,vitc:0,vitd:1.1,nova:1}),
  F('Egg whites','egg white|egg whites|liquid egg whites','1 cup',125,26,2,0,{"cup": [125, 26, 2, 0]},null,{fiber:0,sugar:1.5,satfat:0,sodium:400,potassium:390,calcium:18,iron:0.2,vitc:0,vitd:0,nova:1}),
  F('Beef jerky','jerky|beef jerky|jerkey','1 oz',80,13,5,1,{"oz": [80, 13, 5, 1]},null,{fiber:0.5,sugar:4,satfat:0.5,sodium:440,potassium:170,calcium:6,iron:1.3,vitc:0,vitd:0,nova:4}),
  F('Greek yogurt','greek yogurt|greek yoghurt|plain greek yogurt|nonfat greek yogurt','1 cup',150,20,8,4,{"cup": [150, 20, 8, 4]},null,{fiber:0,sugar:9,satfat:0.2,sodium:85,potassium:310,calcium:250,iron:0.1,vitc:0,vitd:0,nova:1}),
  F('Yogurt','yogurt|yoghurt|yogurt cup|strawberry yogurt|chobani','1 cup',140,8,22,3,{"cup": [140, 8, 22, 3]},null,{fiber:0,sugar:15,satfat:1.2,sodium:55,potassium:180,calcium:150,iron:0,vitc:0,vitd:0,nova:4}),
  F('Cottage cheese','cottage cheese|cottege cheese|curds','1 cup',200,24,8,8,{"cup": [200, 24, 8, 8]},null,{fiber:0,sugar:7,satfat:3,sodium:700,potassium:200,calcium:190,iron:0.3,vitc:0,vitd:0.1,nova:3}),
  F('Cheese','cheese|cheddar|american cheese|chedder|cheese slice','1 slice',80,5,1,6.5,{"slice": [80, 5, 1, 6.5], "oz": [110, 7, 1, 9], "cup": [440, 28, 4, 36]},null,{fiber:0,sugar:0.1,satfat:6,sodium:185,potassium:20,calcium:200,iron:0.2,vitc:0,vitd:0.2,nova:3}),
  F('String cheese','string cheese|cheese stick|cheese sticks|mozzarella stick snack','1 stick',80,7,1,6,{"piece": [80, 7, 1, 6]},null,{fiber:0,sugar:0,satfat:3.5,sodium:200,potassium:25,calcium:200,iron:0,vitc:0,vitd:0.1,nova:3}),
  F('Whole milk','whole milk|milk|full fat milk','1 cup',150,8,12,8,{"cup": [150, 8, 12, 8], "floz": [18.7, 1, 1.5, 1]},null,{fiber:0,sugar:12,satfat:4.5,sodium:105,potassium:322,calcium:300,iron:0.1,vitc:0,vitd:2.9,nova:1}),
  F('2% milk','2 percent milk|2% milk|skim milk|low fat milk|reduced fat milk','1 cup',122,8,12,5,{"cup": [122, 8, 12, 5], "floz": [15, 1, 1.5, 0.6]},null,{fiber:0,sugar:12,satfat:3,sodium:115,potassium:342,calcium:310,iron:0.1,vitc:0,vitd:2.9,nova:1}),
  F('Chocolate milk','chocolate milk|choco milk','1 cup',190,8,26,5,{"cup": [190, 8, 26, 5], "floz": [24, 1, 3.3, 0.6]},null,{fiber:1,sugar:24,satfat:3,sodium:150,potassium:420,calcium:300,iron:0.6,vitc:0,vitd:2.5,nova:4}),
  F('Whey protein','whey|protein powder|protein shake|scoop of protein|protein|shake|whey protein|premier protein|core power|fairlife|bottled protein shake','1 scoop',130,25,3,2,{"scoop": [130, 25, 3, 2], "piece": [130, 25, 3, 2]},null,{fiber:0.5,sugar:1.5,satfat:0.5,sodium:110,potassium:170,calcium:130,iron:0.4,vitc:0,vitd:0,nova:4}),
  F('Protein bar','protein bar|quest bar|clif builder|protien bar','1 bar',220,20,22,7,{"piece": [220, 20, 22, 7]},null,{fiber:5,sugar:5,satfat:2.5,sodium:200,potassium:200,calcium:150,iron:2,vitc:0,vitd:0,nova:4}),
  F('White rice','white rice|rice|jasmine rice|ryce','1 cup cooked',205,4.3,45,0.4,{"cup": [205, 4.3, 45, 0.4]},null,{fiber:0.6,sugar:0.1,satfat:0.1,sodium:2,potassium:55,calcium:16,iron:1.9,vitc:0,vitd:0,nova:1}),
  F('Brown rice','brown rice|whole grain rice|brown ryce','1 cup cooked',215,5,45,1.8,{"cup": [215, 5, 45, 1.8]},null,{fiber:3.5,sugar:0.7,satfat:0.4,sodium:10,potassium:150,calcium:20,iron:1,vitc:0,vitd:0,nova:1}),
  F('Pasta','pasta|noodles|spaghetti|macaroni|pastaa','1 cup cooked',220,8,43,1.3,{"cup": [220, 8, 43, 1.3]},null,{fiber:2.5,sugar:0.8,satfat:0.2,sodium:5,potassium:60,calcium:10,iron:1.8,vitc:0,vitd:0,nova:3}),
  F('Spaghetti with meat sauce','spaghetti with meat sauce|pasta with meat sauce|spaghetti and meatsauce|spagetti','1 plate',450,22,55,15,null,'pasta|noodles|spaghetti|beef|ground beef|cheese',{fiber:5,sugar:10,satfat:5,sodium:700,potassium:700,calcium:90,iron:4,vitc:10,vitd:0.1,nova:3}),
  F('Bread','bread|toast|slice of bread|white bread','1 slice',80,3,15,1,{"slice": [80, 3, 15, 1], "piece": [80, 3, 15, 1]},null,{fiber:0.8,sugar:1.5,satfat:0.2,sodium:150,potassium:35,calcium:40,iron:1,vitc:0,vitd:0,nova:3}),
  F('Bagel','bagel|bagels|bagle|everything bagel','1 bagel',270,11,53,1.5,{"piece": [270, 11, 53, 1.5]},null,{fiber:2.3,sugar:6,satfat:0.3,sodium:430,potassium:100,calcium:70,iron:3.6,vitc:0,vitd:0,nova:3}),
  F('Tortilla','tortilla|wrap|flour tortilla|tortillas','1 flour tortilla',140,4,24,4,{"piece": [140, 4, 24, 4]},null,{fiber:1.5,sugar:1,satfat:1.5,sodium:330,potassium:60,calcium:60,iron:1.5,vitc:0,vitd:0,nova:3}),
  F('Oatmeal','oatmeal|oats|overnight oats|oatmeel|porridge','1 cup cooked',160,6,27,3.5,{"cup": [160, 6, 27, 3.5]},null,{fiber:4,sugar:0.6,satfat:0.6,sodium:10,potassium:165,calcium:20,iron:2,vitc:0,vitd:0,nova:1}),
  F('Cereal','bowl of cereal|cereal','1 cup dry',150,4,32,2,{"cup": [150, 4, 32, 2]}),
  F('Pancakes','pancake|pancakes|flapjacks|panckaes','1 pancake',90,2.5,15,2.5,{"piece": [90, 2.5, 15, 2.5]},null,{fiber:1,sugar:6,satfat:1.2,sodium:440,potassium:130,calcium:100,iron:1.5,vitc:0,vitd:0.3,nova:3}),
  F('Waffle','waffle|waffles|eggo|toaster waffle','1 waffle',100,2.5,13,4,{"piece": [100, 2.5, 13, 4]},null,{fiber:1,sugar:4,satfat:1.2,sodium:420,potassium:80,calcium:80,iron:4,vitc:0,vitd:0.5,nova:4}),
  F('French toast','french toast|frenchtoast|french toast sticks','1 slice',150,5,16,7,{"slice": [150, 5, 16, 7], "piece": [150, 5, 16, 7]},null,{fiber:1.5,sugar:8,satfat:3.5,sodium:500,potassium:160,calcium:130,iron:2,vitc:0,vitd:0.8,nova:3}),
  F('Syrup','syrup|maple syrup|pancake syrup','2 tbsp',110,0,27,0,{"tbsp": [55, 0, 13.5, 0]},null,{fiber:0,sugar:24,satfat:0,sodium:4,potassium:84,calcium:40,iron:0.2,vitc:0,vitd:0,nova:2}),
  F('Pizza','pizza|cheese pizza|slice of pizza|pizza slice|piza','1 slice',285,12,36,10,{"slice": [285, 12, 36, 10], "piece": [285, 12, 36, 10]},null,{fiber:2.5,sugar:4,satfat:4.5,sodium:640,potassium:185,calcium:220,iron:2.5,vitc:1,vitd:0.1,nova:3}),
  F('Pepperoni pizza','pepperoni pizza|pepperoni slice|peperoni pizza','1 slice',310,13,35,13,{"slice": [310, 13, 35, 13], "piece": [310, 13, 35, 13]},null,{fiber:2.5,sugar:4,satfat:5.5,sodium:760,potassium:200,calcium:210,iron:2.5,vitc:1,vitd:0.1,nova:4}),
  F('Mac and cheese','mac and cheese|macaroni and cheese|mac n cheese|kraft mac','1 cup',350,13,40,15,{"cup": [350, 13, 40, 15]},'cheese|cheddar|pasta|noodles',{fiber:2,sugar:7,satfat:6,sodium:790,potassium:200,calcium:200,iron:1.8,vitc:0,vitd:0.2,nova:4}),
  F('Ramen','ramen|instant noodles|instant ramen|top ramen|cup noodles|ramen noodles','1 pack',380,8,52,14,{"pack": [380, 8, 52, 14], "piece": [380, 8, 52, 14]},null,{fiber:2,sugar:1,satfat:7,sodium:1500,potassium:130,calcium:20,iron:3.4,vitc:0,vitd:0,nova:4}),
  F('Baked potato','baked potato|potato|potatoes|patato','1 medium',160,4,37,0.2,{"piece": [160, 4, 37, 0.2]},null,{fiber:4,sugar:2,satfat:0,sodium:17,potassium:925,calcium:26,iron:1.9,vitc:17,vitd:0,nova:1}),
  F('Mashed potatoes','mashed potatoes|mash potatoes|mashed potato|mashed taters','1 cup',240,4,35,9,{"cup": [240, 4, 35, 9]},null,{fiber:3,sugar:3,satfat:2.5,sodium:700,potassium:620,calcium:50,iron:0.6,vitc:13,vitd:0.1,nova:3}),
  F('French fries','french fries|fries|frys|chips fries|curly fries','1 medium order',340,4,44,16,null,null,{fiber:4,sugar:0.5,satfat:2.7,sodium:290,potassium:680,calcium:20,iron:0.9,vitc:6,vitd:0,nova:4}),
  F('Tater tots','tater tots|tots','9 tots',160,1,18,9,{"piece": [18, 0.1, 2, 1]}),
  F('Sweet potato','sweet potato|sweet potatoes|yam|sweetpotato','1 medium',110,2,26,0.1,{"piece": [110, 2, 26, 0.1]},null,{fiber:4,sugar:7,satfat:0,sodium:41,potassium:540,calcium:43,iron:0.8,vitc:22,vitd:0,nova:1}),
  F('Corn','corn|sweet corn|corn kernels|corn on the cob','1 cup',145,5,31,2,{"cup": [145, 5, 31, 2]},null,{fiber:4,sugar:6.5,satfat:0.3,sodium:25,potassium:390,calcium:8,iron:0.8,vitc:10,vitd:0,nova:1}),
  F('Black beans','black beans|beans|refried beans|black bean|frijoles|refried|bean dip','1 cup',230,15,41,1,{"cup": [230, 15, 41, 1]},null,{fiber:15,sugar:0.6,satfat:0.2,sodium:2,potassium:611,calcium:46,iron:3.6,vitc:0,vitd:0,nova:1}),
  F('Chili','chili|chilli|beef chili|chili con carne','1 cup',280,20,25,12,{"cup": [280, 20, 25, 12]},'beef|ground beef|beans|black beans|cheese',{fiber:9,sugar:6,satfat:3.5,sodium:900,potassium:700,calcium:80,iron:4,vitc:5,vitd:0.1,nova:3}),
  F('Turkey sandwich','turkey sandwich|sandwich|sub|turkey sub|deli sandwich','1 sandwich',350,22,40,10,{"piece": [350, 22, 40, 10]},'turkey|deli turkey|lunch meat|ham|bread|toast|cheese|cheddar|mayo|mayonnaise|lettuce',{fiber:3,sugar:5,satfat:2.5,sodium:1200,potassium:400,calcium:150,iron:2.5,vitc:3,vitd:0.1,nova:4}),
  F('PB&J','peanut butter and jelly sandwich|peanut butter and jelly|pbj sandwich|pb and j sandwich|pbj|pb and j|peanut butter jelly sandwich','1 sandwich',380,13,50,15,{"piece": [380, 13, 50, 15]},'peanut butter|pb|bread|toast|jelly',{fiber:4,sugar:14,satfat:4,sodium:455,potassium:335,calcium:90,iron:2.6,vitc:0,vitd:0,nova:4}),
  F('Burrito','chicken burrito|steak burrito|bean burrito|burrito|frozen burrito|el monterey','1 burrito',900,40,100,36,{"piece": [900, 40, 100, 36]},'beef|ground beef|steak|chicken|chicken breast|cheese|cheddar|rice|white rice|beans|black beans|sour cream|guacamole|avocado|salsa|lettuce|tortilla',{fiber:4,sugar:2,satfat:3,sodium:680,potassium:350,calcium:120,iron:2.5,vitc:0,vitd:0,nova:4}),
  F('Taco','taco|tacos|beef taco|hard taco','1 loaded taco',240,14,16,13,{"piece": [240, 14, 16, 13]},'beef|ground beef|steak|chicken|cheese|cheddar|lettuce|salsa|sour cream|tortilla|guacamole|avocado|beans|black beans|rice',{fiber:3,sugar:1,satfat:4,sodium:320,potassium:190,calcium:100,iron:1.2,vitc:2,vitd:0.1,nova:4}),
  F('Quesadilla','chicken quesadilla|cheese quesadilla|quesadilla|quesidilla','1 quesadilla',500,22,40,28,{"piece": [500, 22, 40, 28]},'cheese|cheddar|chicken|chicken breast|beef|tortilla|sour cream|salsa',{fiber:3,sugar:3,satfat:12,sodium:1100,potassium:350,calcium:550,iron:3,vitc:1,vitd:0.3,nova:3}),
  F('Chipotle chicken bowl','chipotle bowl|chipotle chicken bowl|chipotle|burrito bowl|chicken bowl|rice bowl','1 bowl',750,55,75,27,null,'chicken|chicken breast|steak|beef|rice|white rice|brown rice|beans|black beans|cheese|cheddar|sour cream|guacamole|avocado|salsa|lettuce|corn',{fiber:13,sugar:3,satfat:6,sodium:1300,potassium:1100,calcium:250,iron:5,vitc:10,vitd:0.2,nova:3}),
  F('Chick-fil-A sandwich','chick fil a sandwich|chickfila sandwich|chicken sandwich|fried chicken sandwich|spicy chicken sandwich','1 sandwich',440,28,40,19,{"piece": [440, 28, 40, 19]},'chicken|chicken breast|bread|mayo|mayonnaise|cheese|lettuce',{fiber:2,sugar:6,satfat:4,sodium:1200,potassium:350,calcium:90,iron:3,vitc:1,vitd:0.2,nova:4}),
  F('Chick-fil-A nuggets','chick fil a nuggets|chickfila nuggets','8 nuggets',250,27,11,11,{"piece": [31, 3.4, 1.4, 1.4]}),
  F('Big Mac','big mac','1 burger',590,25,46,34,{"piece": [590, 25, 46, 34]}),
  F('Salad','salad|side salad|green salad|garden salad|lettuce','1 side salad',150,3,10,11,null,'lettuce|ranch|ranch dressing|carrots|carrot',{fiber:2,sugar:3,satfat:0,sodium:20,potassium:350,calcium:40,iron:1,vitc:20,vitd:0,nova:1}),
  F('Soup','soup','1 cup',180,9,18,8,{"cup": [180, 9, 18, 8]}),
  F('Banana','banana|bananas|bannana|nanner','1 medium',105,1.3,27,0.4,{"piece": [105, 1.3, 27, 0.4]},null,{fiber:3.1,sugar:14,satfat:0.1,sodium:1,potassium:422,calcium:6,iron:0.3,vitc:10,vitd:0,nova:1}),
  F('Apple','apple|apples|aple|honeycrisp','1 medium',95,0.5,25,0.3,{"piece": [95, 0.5, 25, 0.3]},null,{fiber:4.4,sugar:19,satfat:0,sodium:2,potassium:195,calcium:11,iron:0.2,vitc:8,vitd:0,nova:1}),
  F('Orange','orange|oranges|clementine|mandarin','1 medium',62,1,15,0.2,{"piece": [62, 1, 15, 0.2]},null,{fiber:3.1,sugar:12,satfat:0,sodium:0,potassium:237,calcium:52,iron:0.1,vitc:70,vitd:0,nova:1}),
  F('Grapes','grapes|grape|green grapes|red grapes','1 cup',104,1,27,0.2,{"cup": [104, 1, 27, 0.2]},null,{fiber:1.4,sugar:23,satfat:0.1,sodium:3,potassium:288,calcium:15,iron:0.5,vitc:5,vitd:0,nova:1}),
  F('Strawberries','strawberries|strawberry|strawberrys|strawberies','1 cup',50,1,12,0.5,{"cup": [50, 1, 12, 0.5]},null,{fiber:3,sugar:7.4,satfat:0,sodium:1,potassium:233,calcium:24,iron:0.6,vitc:89,vitd:0,nova:1}),
  F('Blueberries','blueberries|blueberry|blue berries','1 cup',85,1,21,0.5,{"cup": [85, 1, 21, 0.5]},null,{fiber:3.6,sugar:15,satfat:0,sodium:1,potassium:114,calcium:9,iron:0.4,vitc:14,vitd:0,nova:1}),
  F('Avocado','avocado|guacamole|avacado|avocados','1 avocado',240,3,12,22,{"piece": [240, 3, 12, 22]},null,{fiber:6.7,sugar:0.7,satfat:2.1,sodium:7,potassium:485,calcium:12,iron:0.6,vitc:10,vitd:0,nova:1}),
  F('Broccoli','broccoli|brocoli|broccolli|brocolli','1 cup',55,4,11,0.6,{"cup": [55, 4, 11, 0.6]},null,{fiber:5,sugar:2.2,satfat:0.1,sodium:64,potassium:457,calcium:62,iron:1,vitc:101,vitd:0,nova:1}),
  F('Green beans','green beans|string beans|green bean|haricot','1 cup',44,2,10,0.3,{"cup": [44, 2, 10, 0.3]},null,{fiber:4,sugar:2,satfat:0.1,sodium:1,potassium:182,calcium:55,iron:0.8,vitc:12,vitd:0,nova:1}),
  F('Carrots','carrots|carrot|baby carrots|carrotts','1 cup',52,1,12,0.3,{"cup": [52, 1, 12, 0.3]},null,{fiber:3.6,sugar:6,satfat:0,sodium:88,potassium:410,calcium:42,iron:0.4,vitc:7,vitd:0,nova:1}),
  F('Peanut butter','peanut butter|pb|peanutbutter|jif|skippy','2 tbsp',190,8,7,16,{"tbsp": [95, 4, 3.5, 8]},null,{fiber:1.6,sugar:3,satfat:3.3,sodium:150,potassium:208,calcium:17,iron:0.7,vitc:0,vitd:0,nova:4}),
  F('Almonds','almonds|almond|almonds raw|amonds','1 oz',165,6,6,14,{"oz": [165, 6, 6, 14], "cup": [825, 30, 30, 70]},null,{fiber:3.5,sugar:1.2,satfat:1.1,sodium:0,potassium:210,calcium:76,iron:1.1,vitc:0,vitd:0,nova:1}),
  F('Peanuts','peanuts|peanut|roasted peanuts|penuts','1 oz',160,7,5,14,{"oz": [160, 7, 5, 14]},null,{fiber:2.4,sugar:1.3,satfat:2,sodium:90,potassium:200,calcium:26,iron:1.3,vitc:0,vitd:0,nova:3}),
  F('Cashews','cashews|cashew|cashew nuts','1 oz',157,5,9,12,{"oz": [157, 5, 9, 12]},null,{fiber:1,sugar:1.7,satfat:2.2,sodium:90,potassium:160,calcium:13,iron:1.7,vitc:0,vitd:0,nova:3}),
  F('Trail mix','trail mix|trailmix|nut mix|gorp','1/4 cup',170,5,16,11,{"cup": [680, 20, 64, 44]},null,{fiber:2,sugar:10,satfat:2,sodium:60,potassium:230,calcium:30,iron:1.2,vitc:0,vitd:0,nova:4}),
  F('Granola bar','granola bar|cliff bar|clif bar|nature valley|chewy bar|granola bars','1 bar',140,3,24,4,{"piece": [140, 3, 24, 4]},null,{fiber:2,sugar:9,satfat:1,sodium:80,potassium:100,calcium:20,iron:0.8,vitc:0,vitd:0,nova:4}),
  F('Chips','chips|potato chips|lays|crisps','1 oz',150,2,15,10,{"oz": [150, 2, 15, 10], "bag": [150, 2, 15, 10]},null,{fiber:1.3,sugar:0.2,satfat:1.5,sodium:170,potassium:465,calcium:7,iron:0.4,vitc:9,vitd:0,nova:4}),
  F('Doritos','doritos|dorito|nacho cheese chips','1 oz',150,2,18,8,{"oz": [150, 2, 18, 8], "bag": [150, 2, 18, 8]},null,{fiber:1,sugar:1,satfat:1,sodium:210,potassium:70,calcium:40,iron:0.4,vitc:0,vitd:0,nova:4}),
  F('Pretzels','pretzels|pretzel|pretzles','1 oz',110,3,23,1,{"oz": [110, 3, 23, 1]},null,{fiber:1,sugar:0.5,satfat:0.2,sodium:350,potassium:40,calcium:10,iron:1.2,vitc:0,vitd:0,nova:3}),
  F('Crackers','crackers|cheese crackers','1 oz',140,3,18,6,{"oz": [140, 3, 18, 6], "bag": [140, 3, 18, 6]}),
  F('Pop-Tart','pop tart|toaster pastry|poptart|pop tarts','1 pastry',200,2,38,5,{"piece": [200, 2, 38, 5]},null,{fiber:1,sugar:16,satfat:1.5,sodium:170,potassium:40,calcium:10,iron:1.8,vitc:0,vitd:0,nova:4}),
  F('Uncrustable','uncrustable','1 sandwich',210,5,25,9,{"piece": [210, 5, 25, 9]},'peanut butter|pb|bread|toast|jelly'),
  F('Hot Pocket','hot pocket|hotpocket|hot pockets','1 pocket',300,12,37,11,{"piece": [300, 12, 37, 11]},'cheese|ham|pepperoni',{fiber:2,sugar:5,satfat:6,sodium:700,potassium:200,calcium:150,iron:2,vitc:0,vitd:0,nova:4}),
  F('Nutella','nutella|chocolate spread|chocolate hazelnut spread|hazelnut spread','2 tbsp',200,2,22,12,{"tbsp": [100, 1, 11, 6]},null,{fiber:1,sugar:21,satfat:4,sodium:15,potassium:120,calcium:60,iron:0.8,vitc:0,vitd:0,nova:4}),
  F('Rice cake','rice cake|rice cakes','1 cake',35,1,7,0,{"piece": [35, 1, 7, 0]}),
  F('Beef stick','beef stick|slim jim|meat stick','1 stick',110,6,1,9,{"piece": [110, 6, 1, 9]}),
  F('Popcorn','popcorn|pop corn|popped corn','3 cups',90,3,18,1,{"cup": [30, 1, 6, 0.3]},null,{fiber:3.6,sugar:0.2,satfat:0.2,sodium:2,potassium:80,calcium:2,iron:0.8,vitc:0,vitd:0,nova:1}),
  F('Cookie','cookie|cookies|chocolate chip cookie|cookei','1 cookie',160,2,22,8,{"piece": [160, 2, 22, 8]},null,{fiber:0.7,sugar:12,satfat:3,sodium:105,potassium:50,calcium:10,iron:0.8,vitc:0,vitd:0,nova:4}),
  F('Brownie','brownie|brownies|fudge brownie','1 brownie',240,3,35,11,{"piece": [240, 3, 35, 11]},null,{fiber:1.5,sugar:24,satfat:3,sodium:140,potassium:90,calcium:20,iron:1,vitc:0,vitd:0,nova:4}),
  F('Ice cream','ice cream|icecream|vanilla ice cream|gelato','1 cup',280,5,32,15,{"cup": [280, 5, 32, 15], "scoop": [140, 2.5, 16, 7.5]},null,{fiber:0.5,sugar:14,satfat:4.5,sodium:55,potassium:130,calcium:85,iron:0.1,vitc:0,vitd:0.1,nova:4}),
  F('Donut','donut|doughnut|glazed donut|donuts','1 donut',250,4,30,13,{"piece": [250, 4, 30, 13]},null,{fiber:1,sugar:13,satfat:5.5,sodium:200,potassium:60,calcium:20,iron:1,vitc:0,vitd:0,nova:4}),
  F('Muffin','muffin|blueberry muffin|muffins|corn muffin','1 muffin',400,6,55,18,{"piece": [400, 6, 55, 18]},null,{fiber:2,sugar:35,satfat:3.5,sodium:430,potassium:110,calcium:50,iron:1.8,vitc:0,vitd:0.1,nova:4}),
  F('Candy bar','candy bar|snickers|candy|chocolate bar|snicker','1 bar',240,3,30,12,{"piece": [240, 3, 30, 12]},null,{fiber:1,sugar:27,satfat:4.5,sodium:120,potassium:180,calcium:40,iron:0.4,vitc:0,vitd:0,nova:4}),
  F('Gummies','gummies|gummy bears|sour patch|gummy candy|gummy worms|sour candy','1 oz',100,1,23,0,{"oz": [100, 1, 23, 0]},null,{fiber:0,sugar:16,satfat:0,sodium:15,potassium:2,calcium:2,iron:0.1,vitc:0,vitd:0,nova:4}),
  F('Soda','soda|coke|pepsi|sprite|dr pepper|mountain dew|pop','12 oz',150,0,39,0,{"floz": [12.5, 0, 3.25, 0], "can": [150, 0, 39, 0]},null,{fiber:0,sugar:39,satfat:0,sodium:45,potassium:10,calcium:10,iron:0.1,vitc:0,vitd:0,nova:4}),
  F('Gatorade','gatorade|powerade|sports drink|gatoraid','20 oz',140,0,36,0,{"floz": [7, 0, 1.8, 0]},null,{fiber:0,sugar:34,satfat:0,sodium:270,potassium:80,calcium:0,iron:0,vitc:0,vitd:0,nova:4}),
  F('Juice','juice|orange juice|apple juice|orange jucie','1 cup',110,0.5,26,0,{"cup": [110, 0.5, 26, 0], "floz": [13.7, 0, 3.2, 0]},null,{fiber:0.5,sugar:21,satfat:0.1,sodium:2,potassium:500,calcium:27,iron:0.5,vitc:124,vitd:0,nova:3}),
  F('Lemonade','lemonade','1 cup',100,0,26,0,{"cup": [100, 0, 26, 0], "floz": [12.5, 0, 3.2, 0]}),
  F('Energy drink','energy drink|monster|celsius|red bull|bang','1 can',160,0,39,0,{"can": [160, 0, 39, 0]},null,{fiber:0,sugar:54,satfat:0,sodium:370,potassium:10,calcium:0,iron:0,vitc:0,vitd:0,nova:4}),
  F('Smoothie','smoothie|fruit smoothie|smoothy|berry smoothie','1 (16 oz)',300,8,55,5,{"floz": [18.7, 0.5, 3.4, 0.3]},'milk|whole milk|2 percent milk|banana|bananas|strawberries|strawberry|blueberries|blueberry|yogurt|greek yogurt|peanut butter|pb|juice|honey|oats|oatmeal',{fiber:5,sugar:50,satfat:0.8,sodium:90,potassium:750,calcium:250,iron:0.8,vitc:60,vitd:1,nova:4}),
  F('Milkshake','milkshake|shake from|shake|milk shake|frosty','1 (16 oz)',550,12,80,20,null,null,{fiber:1,sugar:75,satfat:11,sodium:300,potassium:700,calcium:450,iron:0.5,vitc:0,vitd:1,nova:4}),
  F('Water','water','1 cup',0,0,0,0,{"cup": [0, 0, 0, 0], "floz": [0, 0, 0, 0]}),
  F('Coffee','coffee','1 cup',5,0,0,0,{"cup": [5, 0, 0, 0]}),
  F('Butter','butter|stick of butter|salted butter','1 tbsp',100,0,0,11,{"tbsp": [100, 0, 0, 11]},null,{fiber:0,sugar:0,satfat:7.3,sodium:90,potassium:3,calcium:3,iron:0,vitc:0,vitd:0.2,nova:2}),
  F('Olive oil','olive oil|oil|cooking oil|evoo','1 tbsp',120,0,0,14,{"tbsp": [120, 0, 0, 14]},null,{fiber:0,sugar:0,satfat:1.9,sodium:0,potassium:0,calcium:0,iron:0.1,vitc:0,vitd:0,nova:2}),
  F('Mayo','mayo|mayonnaise|mayonaise','1 tbsp',90,0,0,10,{"tbsp": [90, 0, 0, 10]},null,{fiber:0,sugar:0.1,satfat:1.6,sodium:90,potassium:2,calcium:1,iron:0,vitc:0,vitd:0,nova:4}),
  F('Ranch','ranch|ranch dressing|salad dressing|ranche','2 tbsp',130,1,2,13,{"tbsp": [65, 0.5, 1, 6.5]},null,{fiber:0,sugar:1.5,satfat:2,sodium:270,potassium:40,calcium:25,iron:0,vitc:0,vitd:0,nova:4}),
  F('Ketchup','ketchup|catsup|tomato ketchup','1 tbsp',20,0,5,0,{"tbsp": [20, 0, 5, 0]},null,{fiber:0.1,sugar:3.5,satfat:0,sodium:150,potassium:60,calcium:3,iron:0.1,vitc:2,vitd:0,nova:3}),
  F('Honey','honey|honney|raw honey','1 tbsp',64,0,17,0,{"tbsp": [64, 0, 17, 0]},null,{fiber:0,sugar:17,satfat:0,sodium:1,potassium:11,calcium:1,iron:0.1,vitc:0,vitd:0,nova:2}),
  F('Canned salmon (with bones)','canned salmon|salmon can|pink salmon|tinned salmon','3 oz',120,17,0,5,{"oz": [40.0, 5.7, 0.0, 1.7]},null,{fiber:0,sugar:0,satfat:1.3,sodium:470,potassium:275,calcium:180,iron:0.7,vitc:0,vitd:10,nova:3}),
  F('Tuna steak (grilled)','tuna steak|ahi|yellowfin|seared tuna','6 oz cooked',220,49,0,1,{"oz": [36.7, 8.2, 0.0, 0.2]},null,{fiber:0,sugar:0,satfat:0.3,sodium:75,potassium:900,calcium:35,iron:1.3,vitc:0,vitd:3,nova:1}),
  F('Tuna salad','tuna salad|tuna with mayo|tuna sandwich filling','1/2 cup',190,16,5,11,{"cup": [95.0, 8.0, 2.5, 5.5]},null,{fiber:0.5,sugar:2,satfat:1.8,sodium:410,potassium:180,calcium:15,iron:1,vitc:0,vitd:1.5,nova:3}),
  F('Tilapia','tilapia|talapia|tilapia fillet|white fish','6 oz cooked',220,44,0,4.5,{"oz": [36.7, 7.3, 0.0, 0.8]},null,{fiber:0,sugar:0,satfat:1.5,sodium:95,potassium:645,calcium:25,iron:1,vitc:0,vitd:6,nova:1}),
  F('Cod','cod|codfish|baked cod|cod fillet','6 oz cooked',180,39,0,1.5,{"oz": [30.0, 6.5, 0.0, 0.2]},null,{fiber:0,sugar:0,satfat:0.3,sodium:130,potassium:415,calcium:24,iron:0.8,vitc:0,vitd:2,nova:1}),
  F('Fish sticks','fish sticks|fish stick|fish fingers|breaded fish','6 sticks',210,9,20,10,{"piece": [35.0, 1.5, 3.3, 1.7]},null,{fiber:1,sugar:1,satfat:2,sodium:340,potassium:180,calcium:15,iron:0.8,vitc:0,vitd:1,nova:4}),
  F('Fish fillet sandwich','fish sandwich|fish fillet sandwich|filet o fish|fried fish sandwich','1 sandwich',390,16,39,19,{"piece": [390.0, 16.0, 39.0, 19.0]},null,{fiber:2,sugar:5,satfat:4,sodium:580,potassium:280,calcium:150,iron:2.5,vitc:0,vitd:0.5,nova:4}),
  F('Sardines (canned in oil)','sardines|sardine|canned sardines|sardeens','1 can (3.75 oz), drained',190,23,0,10.5,{"piece": [190.0, 23.0, 0.0, 10.5]},null,{fiber:0,sugar:0,satfat:1.4,sodium:465,potassium:365,calcium:350,iron:2.7,vitc:0,vitd:4,nova:3}),
  F('Catfish','catfish|cat fish|fried catfish','6 oz cooked',260,32,0,14,{"oz": [43.3, 5.3, 0.0, 2.3]},null,{fiber:0,sugar:0,satfat:3,sodium:200,potassium:620,calcium:15,iron:0.5,vitc:0,vitd:4,nova:1}),
  F('Mahi mahi','mahi mahi|mahi|mahimahi|dolphinfish','6 oz cooked',185,40,0,1.5,{"oz": [30.8, 6.7, 0.0, 0.2]},null,{fiber:0,sugar:0,satfat:0.4,sodium:195,potassium:905,calcium:39,iron:2.4,vitc:0,vitd:1,nova:1}),
  F('Imitation crab (surimi)','imitation crab|crab stick|krab|surimi|crab meat','3 oz',81,6,13,0.4,{"oz": [27.0, 2.0, 4.3, 0.1]},null,{fiber:0,sugar:5,satfat:0.1,sodium:715,potassium:77,calcium:11,iron:0.3,vitc:0,vitd:1,nova:4}),
  F('Natural peanut butter (peanuts only)','natural peanut butter|organic peanut butter|fresh ground peanut butter','2 tbsp',190,8,6,16,null,null,{fiber:2.5,sugar:1.5,satfat:2.5,sodium:105,potassium:240,calcium:18,iron:0.7,vitc:0,vitd:0,nova:1}),
  F('Almond butter','almond butter|almondbutter|nut butter','2 tbsp',195,7,6,18,null,null,{fiber:3.3,sugar:1.5,satfat:1.4,sodium:70,potassium:240,calcium:111,iron:1.1,vitc:0,vitd:0,nova:3}),
  F('Jelly / jam','jelly|jam|grape jelly|strawberry jam|preserves','1 tbsp',55,0,14,0,null,null,{fiber:0.2,sugar:10,satfat:0,sodium:6,potassium:15,calcium:4,iron:0.1,vitc:0,vitd:0,nova:3}),
  F('Peanut butter and honey sandwich','peanut butter and honey sandwich|pb and honey|pb honey sandwich|peanut butter honey|pbh','1 sandwich',415,14,51,17.5,{"piece": [415.0, 14.0, 51.0, 17.5]},null,{fiber:4,sugar:21,satfat:4,sodium:450,potassium:330,calcium:85,iron:2.6,vitc:0,vitd:0,nova:4}),
  F('Grilled cheese sandwich','grilled cheese|grilled cheese sandwich|cheese toastie','1 sandwich',400,16,31,24,{"piece": [400.0, 16.0, 31.0, 24.0]},null,{fiber:2,sugar:4,satfat:13,sodium:790,potassium:130,calcium:400,iron:2.2,vitc:0,vitd:0.5,nova:3}),
  F('Rotisserie chicken','rotisserie chicken|roast chicken|baked chicken|whole chicken','4 oz',215,32,0,9,{"oz": [53.8, 8.0, 0.0, 2.2]},null,{fiber:0,sugar:0,satfat:2.5,sodium:480,potassium:260,calcium:15,iron:1.2,vitc:0,vitd:0.2,nova:3}),
  F('Ground turkey (93% lean)','ground turkey|turkey meat|minced turkey','4 oz cooked',200,27,0,10,{"oz": [50.0, 6.8, 0.0, 2.5]},null,{fiber:0,sugar:0,satfat:2.6,sodium:90,potassium:290,calcium:25,iron:1.6,vitc:0,vitd:0.2,nova:1}),
  F('Meatballs','meatballs|meatball|italian meatballs','4 meatballs',280,18,9,19,{"piece": [280.0, 18.0, 9.0, 19.0]},null,{fiber:1,sugar:2,satfat:7,sodium:580,potassium:280,calcium:60,iron:1.8,vitc:0,vitd:0.2,nova:4}),
  F('Shredded mozzarella','mozzarella|shredded cheese|mozarella|pizza cheese','1/4 cup shredded',85,6,1,6,{"cup": [21.2, 1.5, 0.2, 1.5]},null,{fiber:0,sugar:0.2,satfat:3.6,sodium:175,potassium:20,calcium:200,iron:0.1,vitc:0,vitd:0.1,nova:3}),
  F('Cream cheese','cream cheese|creamcheese|schmear','2 tbsp',100,2,1.5,10,null,null,{fiber:0,sugar:1.5,satfat:5.7,sodium:90,potassium:40,calcium:30,iron:0.1,vitc:0,vitd:0.1,nova:3}),
  F('Whole wheat bread','whole wheat bread|wheat bread|whole grain bread|brown bread','1 slice',80,4,14,1.1,{"piece": [80.0, 4.0, 14.0, 1.1]},null,{fiber:2,sugar:1.5,satfat:0.2,sodium:150,potassium:80,calcium:30,iron:1,vitc:0,vitd:0,nova:3}),
  F('English muffin','english muffin|muffin bread|thomas muffin','1 muffin',130,5,25,1,{"piece": [130.0, 5.0, 25.0, 1.0]},null,{fiber:1.5,sugar:1,satfat:0.2,sodium:240,potassium:75,calcium:100,iron:1.4,vitc:0,vitd:0,nova:3}),
  F('Biscuit','biscuit|biscuits|buttermilk biscuit','1 biscuit',190,4,24,9,{"piece": [190.0, 4.0, 24.0, 9.0]},null,{fiber:1,sugar:2,satfat:4.5,sodium:540,potassium:70,calcium:80,iron:1.6,vitc:0,vitd:0,nova:4}),
  F('Quinoa','quinoa|keenwa|kinoa','1 cup cooked',220,8,39,3.5,{"cup": [220.0, 8.0, 39.0, 3.5]},null,{fiber:5,sugar:1.6,satfat:0.4,sodium:13,potassium:320,calcium:30,iron:2.8,vitc:0,vitd:0,nova:1}),
  F('Instant oatmeal packet','instant oatmeal|oatmeal packet|maple brown sugar oatmeal|quaker oatmeal','1 packet',160,4,32,2,{"piece": [160.0, 4.0, 32.0, 2.0]},null,{fiber:3,sugar:12,satfat:0.4,sodium:220,potassium:120,calcium:110,iron:4,vitc:0,vitd:0,nova:4}),
  F('Cheerios','cheerios|cherios|plain cheerios','1 cup',100,3,20,2,{"cup": [100.0, 3.0, 20.0, 2.0]},null,{fiber:3,sugar:1.3,satfat:0.3,sodium:140,potassium:90,calcium:110,iron:8.1,vitc:6,vitd:1,nova:4}),
  F('Honey Nut Cheerios','honey nut cheerios|honey cheerios|honey nut','1 cup',140,3,29,2,{"cup": [140.0, 3.0, 29.0, 2.0]},null,{fiber:3,sugar:12,satfat:0.3,sodium:210,potassium:120,calcium:130,iron:4.5,vitc:7,vitd:1,nova:4}),
  F('Frosted Flakes','frosted flakes|frosted flake|tony the tiger cereal','1 cup',150,2,36,0.3,{"cup": [150.0, 2.0, 36.0, 0.3]},null,{fiber:1,sugar:15,satfat:0,sodium:200,potassium:30,calcium:0,iron:5.4,vitc:9,vitd:0,nova:4}),
  F('Froot Loops','froot loops|fruit loops|frootloops','1 cup',150,2,34,1.5,{"cup": [150.0, 2.0, 34.0, 1.5]},null,{fiber:3,sugar:12,satfat:0.5,sodium:200,potassium:55,calcium:5,iron:4.5,vitc:7,vitd:0,nova:4}),
  F('Lucky Charms','lucky charms|luckycharms|marshmallow cereal','1 cup',140,3,29,1.5,{"cup": [140.0, 3.0, 29.0, 1.5]},null,{fiber:2,sugar:12,satfat:0.2,sodium:210,potassium:80,calcium:130,iron:4.5,vitc:6,vitd:1,nova:4}),
  F('Cinnamon Toast Crunch','cinnamon toast crunch|ctc|cinamon toast crunch','1 cup',170,2,33,4.5,{"cup": [170.0, 2.0, 33.0, 4.5]},null,{fiber:2,sugar:12,satfat:0.8,sodium:230,potassium:60,calcium:130,iron:4.5,vitc:0,vitd:1,nova:4}),
  F('Cap\'n Crunch','capn crunch|captain crunch|cap n crunch','1 cup',150,2,32,2,{"cup": [150.0, 2.0, 32.0, 2.0]},null,{fiber:1,sugar:16,satfat:1,sodium:290,potassium:60,calcium:5,iron:5.4,vitc:0,vitd:0,nova:4}),
  F('Rice Krispies','rice krispies|rice crispies|krispies','1 cup',130,2,29,0.3,{"cup": [130.0, 2.0, 29.0, 0.3]},null,{fiber:0.3,sugar:4,satfat:0,sodium:190,potassium:40,calcium:0,iron:8.1,vitc:0,vitd:1,nova:4}),
  F('Corn Flakes','corn flakes|cornflakes|kelloggs corn flakes','1 cup',100,2,24,0.2,{"cup": [100.0, 2.0, 24.0, 0.2]},null,{fiber:1,sugar:3,satfat:0,sodium:200,potassium:25,calcium:0,iron:8.1,vitc:6,vitd:0,nova:4}),
  F('Raisin Bran','raisin bran|raisen bran|bran cereal','1 cup',190,5,46,1.5,{"cup": [190.0, 5.0, 46.0, 1.5]},null,{fiber:7,sugar:18,satfat:0.3,sodium:210,potassium:350,calcium:30,iron:10.8,vitc:0,vitd:0,nova:4}),
  F('Frosted Mini-Wheats','mini wheats|frosted mini wheats|miniwheats','1 cup',200,6,48,1,{"cup": [200.0, 6.0, 48.0, 1.0]},null,{fiber:6,sugar:12,satfat:0.2,sodium:5,potassium:220,calcium:20,iron:16.2,vitc:0,vitd:0,nova:3}),
  F('Granola','granola|granola cereal|muesli','1/2 cup',250,6,36,10,{"cup": [125.0, 3.0, 18.0, 5.0]},null,{fiber:4,sugar:12,satfat:1.5,sodium:60,potassium:220,calcium:40,iron:1.8,vitc:0,vitd:0,nova:4}),
  F('Chickpeas','chickpeas|garbanzo beans|chick peas|chickpea','1 cup cooked',270,15,45,4.2,{"cup": [270.0, 15.0, 45.0, 4.2]},null,{fiber:12.5,sugar:8,satfat:0.4,sodium:11,potassium:475,calcium:80,iron:4.7,vitc:2,vitd:0,nova:1}),
  F('Lentils','lentils|lentil|dal|lentil soup','1 cup cooked',230,18,40,0.8,{"cup": [230.0, 18.0, 40.0, 0.8]},null,{fiber:15.6,sugar:3.6,satfat:0.1,sodium:4,potassium:730,calcium:38,iron:6.6,vitc:3,vitd:0,nova:1}),
  F('Kidney beans','kidney beans|red beans|kidney bean','1 cup cooked',225,15,40,0.9,{"cup": [225.0, 15.0, 40.0, 0.9]},null,{fiber:11,sugar:0.6,satfat:0.1,sodium:2,potassium:715,calcium:62,iron:5.2,vitc:2,vitd:0,nova:1}),
  F('Edamame','edamame|soybeans|edamame beans|edemame','1 cup shelled',190,18,15,8,{"cup": [190.0, 18.0, 15.0, 8.0]},null,{fiber:8,sugar:3,satfat:1,sodium:9,potassium:675,calcium:98,iron:3.5,vitc:9,vitd:0,nova:1}),
  F('Tofu (firm)','tofu|firm tofu|bean curd|tofu cubes','1/2 cup (126 g)',180,20,5,11,{"cup": [90.0, 10.0, 2.5, 5.5]},null,{fiber:2,sugar:1,satfat:1.6,sodium:18,potassium:300,calcium:430,iron:3.4,vitc:0,vitd:0,nova:3}),
  F('Hummus','hummus|humus|hommus|chickpea dip','1/4 cup',100,3,8,6,{"cup": [25.0, 0.8, 2.0, 1.5]},null,{fiber:3,sugar:0.5,satfat:0.9,sodium:230,potassium:110,calcium:25,iron:1,vitc:0,vitd:0,nova:3}),
  F('Sunflower seeds','sunflower seeds|sunflower seed|seeds','1 oz',165,5.5,7,14,{"oz": [165.0, 5.5, 7.0, 14.0]},null,{fiber:3,sugar:0.8,satfat:1.5,sodium:1,potassium:240,calcium:20,iron:1.1,vitc:0,vitd:0,nova:1}),
  F('Spinach (raw)','spinach|spinich|baby spinach|spinach leaves','2 cups raw',14,1.7,2.2,0.2,{"cup": [7.0, 0.8, 1.1, 0.1]},null,{fiber:1.3,sugar:0.2,satfat:0,sodium:48,potassium:335,calcium:60,iron:1.6,vitc:17,vitd:0,nova:1}),
  F('Peas','peas|green peas|sweet peas|pease','1 cup cooked',125,8,23,0.6,{"cup": [125.0, 8.0, 23.0, 0.6]},null,{fiber:9,sugar:9,satfat:0.1,sodium:5,potassium:435,calcium:43,iron:2.5,vitc:23,vitd:0,nova:1}),
  F('Tomato','tomato|tomatoes|tomatos|roma tomato','1 medium',22,1.1,4.8,0.2,{"piece": [22.0, 1.1, 4.8, 0.2]},null,{fiber:1.5,sugar:3.2,satfat:0,sodium:6,potassium:290,calcium:12,iron:0.3,vitc:17,vitd:0,nova:1}),
  F('Cucumber','cucumber|cucumbers|cukes|cucumber slices','1 cup sliced',16,0.7,3.8,0.1,{"cup": [16.0, 0.7, 3.8, 0.1]},null,{fiber:0.5,sugar:1.7,satfat:0,sodium:2,potassium:150,calcium:16,iron:0.3,vitc:3,vitd:0,nova:1}),
  F('Bell pepper','bell pepper|pepper|red pepper|bell peppers|capsicum','1 cup chopped',30,1.2,7,0.3,{"cup": [30.0, 1.2, 7.0, 0.3]},null,{fiber:2.1,sugar:4.2,satfat:0,sodium:4,potassium:210,calcium:10,iron:0.4,vitc:120,vitd:0,nova:1}),
  F('Mushrooms','mushrooms|mushroom|shrooms|musrooms','1 cup sliced',15,2.2,2.3,0.2,{"cup": [15.0, 2.2, 2.3, 0.2]},null,{fiber:0.7,sugar:1.2,satfat:0,sodium:4,potassium:220,calcium:2,iron:0.4,vitc:2,vitd:0.2,nova:1}),
  F('Salsa','salsa|pico de gallo|picante sauce','1/4 cup',20,1,4,0.1,{"cup": [5.0, 0.2, 1.0, 0.0]},null,{fiber:1,sugar:2.5,satfat:0,sodium:350,potassium:175,calcium:15,iron:0.3,vitc:5,vitd:0,nova:3}),
  F('Watermelon','watermelon|water melon|watermellon','1 cup diced',46,0.9,11.5,0.2,{"cup": [46.0, 0.9, 11.5, 0.2]},null,{fiber:0.6,sugar:9.4,satfat:0,sodium:2,potassium:170,calcium:11,iron:0.4,vitc:12,vitd:0,nova:1}),
  F('Pineapple','pineapple|pine apple|pinapple','1 cup chunks',82,0.9,22,0.2,{"cup": [82.0, 0.9, 22.0, 0.2]},null,{fiber:2.3,sugar:16,satfat:0,sodium:2,potassium:180,calcium:21,iron:0.5,vitc:79,vitd:0,nova:1}),
  F('Mango','mango|mangos|mangoes','1 cup',99,1.4,25,0.6,{"cup": [99.0, 1.4, 25.0, 0.6]},null,{fiber:2.6,sugar:23,satfat:0.1,sodium:2,potassium:277,calcium:18,iron:0.3,vitc:60,vitd:0,nova:1}),
  F('Raisins','raisins|raisin|raisens|dried grapes','1/4 cup',108,1.1,29,0.2,{"cup": [27.0, 0.3, 7.2, 0.1]},null,{fiber:1.4,sugar:21,satfat:0,sodium:4,potassium:270,calcium:18,iron:0.7,vitc:1,vitd:0,nova:1}),
  F('Applesauce','applesauce|apple sauce|apple cup','1/2 cup',50,0.2,14,0.1,{"cup": [25.0, 0.1, 7.0, 0.1]},null,{fiber:1.5,sugar:12,satfat:0,sodium:2,potassium:90,calcium:4,iron:0.3,vitc:1,vitd:0,nova:3}),
  F('Frozen pizza (personal size)','frozen pizza|digiorno|red baron|totinos pizza|personal pizza','1 pizza',700,28,80,30,{"piece": [700.0, 28.0, 80.0, 30.0]},null,{fiber:4,sugar:10,satfat:13,sodium:1400,potassium:500,calcium:500,iron:4,vitc:2,vitd:0.2,nova:4}),
  F('Pizza rolls','pizza rolls|totinos|pizza roll|pizza bites','6 rolls',220,7,26,9,{"piece": [220.0, 7.0, 26.0, 9.0]},null,{fiber:1,sugar:3,satfat:3,sodium:440,potassium:130,calcium:80,iron:1.5,vitc:0,vitd:0,nova:4}),
  F('Corn dog','corn dog|corndog|corn dogs','1 corn dog',250,7,26,13,{"piece": [250.0, 7.0, 26.0, 13.0]},null,{fiber:1,sugar:9,satfat:3.5,sodium:600,potassium:90,calcium:60,iron:1.5,vitc:0,vitd:0.2,nova:4}),
  F('Mozzarella sticks','mozzarella sticks|cheese sticks fried|mozzerella sticks|fried cheese','4 sticks',320,14,26,18,{"piece": [80.0, 3.5, 6.5, 4.5]},null,{fiber:1.5,sugar:2,satfat:8,sodium:760,potassium:120,calcium:350,iron:1.5,vitc:0,vitd:0.2,nova:4}),
  F('Tortilla chips','tortilla chips|nachos|corn chips|tortila chips','1 oz',140,2,19,7,{"oz": [140.0, 2.0, 19.0, 7.0]},null,{fiber:1.5,sugar:0.5,satfat:1,sodium:120,potassium:60,calcium:40,iron:0.4,vitc:0,vitd:0,nova:3}),
  F('Oreos','oreos|oreo|sandwich cookies|oreo cookies','3 cookies',160,1,25,7,{"piece": [160.0, 1.0, 25.0, 7.0]},null,{fiber:1,sugar:14,satfat:2,sodium:135,potassium:60,calcium:0,iron:1.8,vitc:0,vitd:0,nova:4}),
  F('BBQ sauce','bbq sauce|barbecue sauce|barbeque sauce|bbq','2 tbsp',70,0,17,0.2,null,null,{fiber:0.3,sugar:13,satfat:0,sodium:390,potassium:70,calcium:10,iron:0.3,vitc:0,vitd:0,nova:4}),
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

function scaleMicros(x, k){
  if(!x) return null;
  const out = {};
  for(const m of MICROS) if(x[m] != null) out[m] = +(x[m] * k).toFixed(1);
  return out;
}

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
        /* micros scale with the same multiplier the macros used */
        x: scaleMicros(f.x, (base.vals[0] ? (base.vals[0]*n*bm)/(f.cal||base.vals[0]) : n*bm)),
        nova: f.x?.nova ?? null,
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

  /* micronutrient totals */
  totals.micros = {};
  for(const m of MICROS){
    const v = kept.reduce((a,i)=>a + (i.x?.[m] || 0), 0);
    if(v > 0) totals.micros[m] = +v.toFixed(1);
  }

  /* how much of this came from ultra-processed food, by calories */
  let novaCal = 0, knownCal = 0;
  for(const i of kept){
    if(i.nova == null) continue;
    knownCal += i.cal;
    if(i.nova >= 4) novaCal += i.cal;
  }
  totals.ultraPct = knownCal ? Math.round(100*novaCal/knownCal) : null;
  totals.wholePct = knownCal
    ? Math.round(100*kept.filter(i=>i.nova!=null && i.nova<=2).reduce((a,i)=>a+i.cal,0)/knownCal)
    : null;
  return {items:kept, unknown, absorbed, totals};
}

/* ---------- the honest read on the day ---------- */
/* He asked: don't be mean, but tell me when something sets me back. */
export function foodVerdict(totals, nut, items=[]){
  const out = [];
  const sugarDrinks = items.filter(i=>/soda|gatorade|juice|lemonade|energy|milkshake|capri|powerade/i.test(i.name));
  const liquidSugar = sugarDrinks.reduce((a,i)=>a+i.c,0);
  const mi = totals.micros || {};

  const pPct = nut.protein ? totals.p/nut.protein : 0;
  if(pPct >= 1)       out.push({tone:'good', msg:`${Math.round(totals.p)} g protein — that is the number. This is a day that builds something.`});
  else if(pPct >= .8) out.push({tone:'good', msg:`${Math.round(totals.p)} g protein, ${Math.round(nut.protein-totals.p)} g short. One scoop of whey in milk closes it.`});
  else if(pPct >= .5) out.push({tone:'warn', msg:`${Math.round(totals.p)} g protein against ${nut.protein}. Not a disaster, but this is the day where the training does less than it could. A shake, and double the meat at dinner.`});
  else                out.push({tone:'bad',  msg:`${Math.round(totals.p)} g protein is well under ${nut.protein} g. This is the one that genuinely sets you back — you can train perfectly and still not grow on this.`});

  /* ---- how much of it was ultra-processed ----
     NOVA class 4: things built out of food rather than things that are food.
     This is about the shape of the day, not guilt about one bag of chips. */
  if(totals.ultraPct != null && totals.cal > 600){
    if(totals.ultraPct >= 60)
      out.push({tone:'bad', msg:`About ${totals.ultraPct}% of today's calories came from ultra-processed food. That is most of your day, and it is why you can hit your calories and still be short on fiber, potassium and iron. Swap two of those for real food and nothing else about your day has to change.`});
    else if(totals.ultraPct >= 35)
      out.push({tone:'warn', msg:`${totals.ultraPct}% of today was ultra-processed. Not a problem by itself — just the easiest place to find better food without eating less.`});
    else if(totals.wholePct >= 70)
      out.push({tone:'good', msg:`${totals.wholePct}% of today came from whole or barely-processed food. That is the hard part, and you did it.`});
  }

  if(totals.cal && totals.cal < nut.calories*0.75)
    out.push({tone:'warn', msg:`About ${totals.cal} calories against ${nut.calories}. At 15 and training six days a week, under-eating shows up as feeling weak in PT before it shows up anywhere else.`});
  else if(totals.cal > nut.calories*1.35)
    out.push({tone:'warn', msg:`About ${totals.cal} calories against ${nut.calories}. One day over is nothing. A week of it and the abs get further away, not closer.`});

  if(liquidSugar >= 60)
    out.push({tone:'warn', msg:`${Math.round(liquidSugar)} g of carbs came from drinks — the easiest ${Math.round(liquidSugar*4)} calories you will ever cut, and they buy you nothing. Water or milk and you keep the food.`});

  /* ---- the micronutrients that actually matter at 15 ---- */
  if(totals.cal > 1200){
    if(mi.fiber != null && mi.fiber < 18)
      out.push({tone:'warn', msg:`Only ${Math.round(mi.fiber)} g of fiber — you want around 30. Fruit, beans, oats or any vegetable fixes it, and it is the clearest sign a day leaned on processed food.`});
    if(mi.calcium != null && mi.calcium < 900)
      out.push({tone:'warn', msg:`${Math.round(mi.calcium)} mg of calcium against 1,300. You are still growing bone — this is the window for it, and it closes. Milk, yogurt or cheese.`});
    if(mi.iron != null && mi.iron < 8)
      out.push({tone:'warn', msg:`${Math.round(mi.iron)} mg of iron against 11. Low iron feels exactly like being unfit — flat, heavy legs, bad conditioning. Red meat, beans or spinach.`});
    if(mi.sodium != null && mi.sodium > 3800)
      out.push({tone:'warn', msg:`${Math.round(mi.sodium)} mg of sodium. You train hard so you need more than most, but this is past useful.`});
  }

  return out;
}

export function addToDay(daily, totals){
  const micros = {...(daily.micros || {})};
  for(const m of MICROS){
    const v = totals.micros?.[m];
    if(v) micros[m] = +((micros[m] || 0) + v).toFixed(1);
  }
  /* keep a running tally of how much of the day was ultra-processed, by
     calories, so the day-level read is weighted properly rather than being
     the average of per-entry percentages */
  const novaCal = Math.round((daily.novaCal || 0) +
    (totals.ultraPct != null ? totals.cal * totals.ultraPct / 100 : 0));
  const novaKnown = Math.round((daily.novaKnown || 0) + (totals.ultraPct != null ? totals.cal : 0));
  return {
    protein: Math.round((daily.protein||0) + totals.p),
    calories: Math.round((daily.calories||0) + totals.cal),
    carbs: Math.round((daily.carbs||0) + totals.c),
    fat: Math.round((daily.fat||0) + totals.f),
    micros, novaCal, novaKnown,
  };
}

/* Day-level nutrient read: value, target, and whether it is a goal or a cap. */
export function microReport(daily={}, weightLb=151){
  const mi = daily.micros || {};
  return MICROS.filter(m => mi[m] != null).map(m => {
    const val = mi[m], target = MICRO_TARGET[m], limit = MICRO_LIMIT.has(m);
    const pct = target ? Math.min(150, Math.round(100*val/target)) : 0;
    const state = limit
      ? (val > target ? 'over' : 'ok')
      : (val >= target*0.9 ? 'ok' : val >= target*0.6 ? 'low' : 'short');
    return {key:m, label:MICRO_LABEL[m], unit:MICRO_UNIT[m], val:Math.round(val),
            target, pct, limit, state};
  });
}
