export const ORIGINS: Record<string,string> = {"Minneapolis":"MSP","Chicago":"ORD","New York":"JFK","Los Angeles":"LAX"};
export const TRAVEL_DATA: Record<string, any> = {
"Tokyo":{
  offsets:{MSP:0,ORD:-45,JFK:-30,LAX:-160},
  flights:[
    {a:15,b:20,tag:"BEST VALUE",tags:[],title:"{OG} to Tokyo, one stop",say:"One smooth stop in Seattle, 68 minutes, same terminal. It's well under the direct and the connection never rushes you.",base:818,data:[["7:05 AM","departs"],["16H 40M","total"]]},
    {a:30,b:75,tag:"EASY MORNING",tags:["spa"],title:"{OG} to Tokyo, one stop, late",say:"Leaves after lunch so your travel day starts calm. Lands in the evening, check-in lines up perfectly.",base:864,data:[["1:15 PM","departs"],["17H 05M","total"]]},
    {a:80,b:35,tag:"NONSTOP",tags:[],title:"{OG} to Tokyo, direct",say:"Zero connections. It costs more, but it's the single most comfortable way to cross the Pacific.",base:1228,data:[["11:40 AM","departs"],["13H 05M","total"]]},
    {a:70,b:80,tag:"COMFORT+",tags:["spa"],title:"Direct to Tokyo, extra legroom",say:"The nonstop with extra-legroom seats held. Board late morning, land rested.",base:1392,data:[["11:40 AM","departs"],["13H 05M","total"]]}
  ],
  stay:[
    {a:20,b:30,tag:"LOCAL PICK",tags:["museums","spa"],title:"Ryokan-style inn, Asakusa",say:"Family-run, tatami rooms, five minutes from Senso-ji before the crowds arrive. Breakfast is cooked by the owner.",night:96,data:[["ASAKUSA","district"],["9.1","guest score"]]},
    {a:25,b:80,tag:"IN THE MIX",tags:["music","food"],title:"Compact hotel, Shibuya",say:"Small room, unbeatable position. The izakaya alleys are a five-minute walk.",night:118,data:[["SHIBUYA","district"],["8.6","guest score"]]},
    {a:75,b:70,tag:"THE VIEW",tags:["photo","spa"],title:"Tower hotel, Shinjuku",say:"High floor, skyline view, big bath. Golden hour from your window is a photograph by itself.",night:248,data:[["SHINJUKU","district"],["9.3","guest score"]]},
    {a:70,b:25,tag:"HIDDEN CALM",tags:["wine","photo"],title:"Garden hotel, Yanaka",say:"Old Tokyo, temple streets, almost no tourists. The best coffee shop in the city is two doors down.",night:204,data:[["YANAKA","district"],["9.4","guest score"]]}
  ],
  days:[
    {a:30,b:30,tag:"UNHURRIED",tags:["museums","spa"],title:"The gentle classics",days8:["Land, check in at Asakusa, first ramen around the corner", "Senso-ji at 7 AM before the crowds, Nakamise street, river cruise", "National museum morning, Ueno park, long lunch", "teamLab Planets, Ginza stroll, early night", "Kamakura day trip: the great Buddha and the sea", "Meiji shrine, Harajuku backstreets, omotesando coffee", "Free wander day, sento bath before dinner", "Last market run, airport, home"],say:"Two anchor sights a day, long lunches between them. Senso-ji, the national museum, teamLab, one day trip to Kamakura.",cost:560,data:[["8 DAYS","planned"],["2/DAY","anchors"],["1","day trip"]]},
    {a:35,b:75,tag:"NADIA'S LIST",tags:["food","wine","music"],title:"The local's week",days8:["Land, first izakaya alley by 8 PM", "Tsukiji outer market breakfast, knife shopping in Kappabashi", "Yanaka morning: coffee, temple streets, cemetery walk", "Shimokitazawa vintage shops, basement jazz after dark", "Sento bath afternoon, eight-seat counter dinner", "Koenji standing-bar crawl with Nadia's list", "Depachika picnic in the park, golden hour by the river", "One last sushi breakfast, airport, home"],say:"Morning markets, a knife shop in Kappabashi, jazz in a basement, dinner counters with eight seats.",cost:640,data:[["8 DAYS","planned"],["11","local spots"],["0","queues"]]},
    {a:80,b:40,tag:"FULL SEND",tags:["photo","hike"],title:"The everything week",days8:["Land, Shibuya crossing at night to start big", "Tsukiji at dawn, teamLab midday, Ginza evening", "Fuji viewpoint day trip, sequenced by train line", "Akihabara morning, Ueno museums afternoon", "Ghibli museum, Kichijoji park walk", "Kamakura day trip: Buddha, hiking trail, sea", "The planned do-nothing evening. Sento, then sleep", "Souvenir sweep, airport, home"],say:"Dense but sequenced by train line. Tsukiji at dawn, a Fuji viewpoint day, Ghibli, one planned do-nothing evening.",cost:780,data:[["8 DAYS","planned"],["4/DAY","anchors"],["2","day trips"]]},
    {a:75,b:80,tag:"DEEP CUTS",tags:["food","music"],title:"The obsessive's week",days8:["Land, straight into the Golden Gai crawl", "Standing sushi at 6 AM, Tsukiji, a shogi parlor", "Kappabashi knife shop, basement jazz till late", "Train to the mountain onsen, overnight stay", "Onsen morning, return, neighborhood izakaya", "Koenji record shops, tachinomi standing bars", "Depachika haul, final eight-seat counter", "6 AM sushi one last time, airport, home"],say:"Standing sushi at 6 AM, a shogi parlor, the Golden Gai crawl, a mountain onsen overnight.",cost:860,data:[["8 DAYS","planned"],["14","local spots"],["1","onsen night"]]}
  ]
},
"Lisbon":{
  offsets:{MSP:0,ORD:-70,JFK:-210,LAX:80},
  flights:[
    {a:20,b:30,tag:"BEST VALUE",tags:[],title:"{OG} to Lisbon, one stop",say:"Through Boston on the morning bank. The overnight leg means you land at breakfast and lose no daylight.",base:698,data:[["9:10 AM","departs"],["12H 50M","total"]]},
    {a:35,b:75,tag:"EASY EVENING",tags:["spa"],title:"{OG} to Lisbon via Newark, late",say:"Leaves at dinner, so the workday is untouched. Sleep the ocean leg, land at midday.",base:742,data:[["5:40 PM","departs"],["13H 20M","total"]]},
    {a:78,b:50,tag:"COMFORT+",tags:["spa"],title:"{OG} to Lisbon, premium one-stop",say:"Lie-flat on the overnight leg. Mai's math: for a red-eye over the Atlantic, sleep is the thing worth paying for.",base:1120,data:[["6:15 PM","departs"],["12H 40M","total"]]}
  ],
  stay:[
    {a:25,b:70,tag:"IN THE MIX",tags:["music","food"],title:"Alfama guesthouse",say:"Tiled stairs, river glimpses, and fado drifting up from the tasca next door. You will not need an alarm; the trams are one.",night:88,data:[["ALFAMA","district"],["9.0","guest score"]]},
    {a:70,b:30,tag:"HIDDEN CALM",tags:["wine","hike","photo"],title:"Quinta outside Sintra",say:"A farmhouse in the green hills, twenty minutes out. Pool, vineyard next door, and the palaces before the tour buses.",night:146,data:[["SINTRA","district"],["9.4","guest score"]]},
    {a:60,b:75,tag:"THE VIEW",tags:["photo","spa"],title:"Miradouro rooftop hotel",say:"Graça hilltop, the whole city below in azulejo light. The rooftop at sunset does the marketing for me.",night:178,data:[["GRAÇA","district"],["9.2","guest score"]]}
  ],
  days:[
    {a:30,b:40,tag:"UNHURRIED",tags:["museums","spa"],title:"The tram-pace week",days8:["Land at breakfast, pasteis still warm", "Alfama wander, the tile museum, tram 28 late", "Belém morning: monastery, custard tarts at the source", "Cascais slow day by the sea", "Sintra palaces early, quinta lunch", "Miradouro sunset circuit, first fado", "Market lunch, long river walk", "Last pasteis, airport, home"],say:"Pasteis warm from the oven, the tile museum, a slow day in Cascais. Lisbon rewards the unhurried more than any city I cover.",cost:460,data:[["8 DAYS","planned"],["2/DAY","anchors"],["1","coast day"]]},
    {a:40,b:80,tag:"NADIA'S LIST",tags:["food","wine","music"],title:"The tasca crawl",days8:["Land, first tasca dinner by 9 PM", "Market lunch at Campo de Ourique, cellar fado after midnight", "Vinho verde tasting, petiscos crawl", "Lunch at the Alfama spot the grandmothers run", "Sintra day with a quinta wine stop", "Bifana crawl, ginjinha at the stand-up bar", "The final tasca marathon, three stops", "One perfect espresso, airport, home"],say:"Market lunches, cellar fado after midnight, a vinho verde tasting the tourists never find. Bring appetite, skip the queues.",cost:540,data:[["8 DAYS","planned"],["9","local spots"],["2","tastings"]]},
    {a:75,b:60,tag:"FULL SEND",tags:["hike","photo"],title:"Coast and hills week",days8:["Land, Graça viewpoint before dinner", "Sintra trails up to the Moorish castle", "Cabo da Roca cliff walk, westernmost point of Europe", "Beginner surf morning, Cascais afternoon", "Arrábida day: hidden coves, cliff-backed beaches", "City photo walk at golden hour, azulejo light", "Last miradouro, oysters by the river", "Airport, home"],say:"Sintra trails, the cliff walk at Cabo da Roca, one beginner surf morning, and the light photographers move here for.",cost:620,data:[["8 DAYS","planned"],["3","trail days"],["1","surf morning"]]}
  ]
},
"Mexico City":{
  offsets:{MSP:0,ORD:-40,JFK:20,LAX:-90},
  flights:[
    {a:20,b:25,tag:"BEST VALUE",tags:[],title:"{OG} to CDMX, nonstop",say:"Under five hours, no connections, and the cheapest big-city flight on your list this year. The early start earns you a full first day.",base:412,data:[["7:50 AM","departs"],["4H 40M","total"]]},
    {a:40,b:75,tag:"EASY MORNING",tags:["spa"],title:"{OG} to CDMX, midday nonstop",say:"Board after a real breakfast, land in time for tacos. The gentlest possible start to a trip.",base:448,data:[["12:30 PM","departs"],["4H 45M","total"]]},
    {a:75,b:55,tag:"COMFORT+",tags:["spa"],title:"{OG} to CDMX, extra legroom",say:"Same nonstop, front cabin. On a five-hour flight this is a luxury, not a necessity. Mai says so with love.",base:566,data:[["12:30 PM","departs"],["4H 45M","total"]]}
  ],
  stay:[
    {a:25,b:75,tag:"IN THE MIX",tags:["food","music"],title:"Roma Norte walk-up",say:"Plant-filled courtyard, four taquerias within a block, mezcal bars around the corner. The neighborhood is the amenity.",night:74,data:[["ROMA NORTE","district"],["9.0","guest score"]]},
    {a:65,b:35,tag:"HIDDEN CALM",tags:["museums","photo"],title:"Coyoacán casa",say:"Frida's neighborhood: cobblestones, courtyards, weekend markets. Twenty quiet minutes from the center and worth every one.",night:118,data:[["COYOACÁN","district"],["9.5","guest score"]]},
    {a:75,b:70,tag:"THE VIEW",tags:["spa","photo"],title:"Condesa design hotel",say:"Art-deco block on the park loop. Rooftop pool, morning runs under the jacarandas, and the city's best people-watching.",night:189,data:[["CONDESA","district"],["9.2","guest score"]]}
  ],
  days:[
    {a:30,b:35,tag:"UNHURRIED",tags:["museums"],title:"Museums and plazas",days8:["Land by lunch, first stroll through Roma Norte", "Anthropology museum morning, Chapultepec afternoon", "Frida's blue house early, Coyoacán market lunch", "Centro day: the Palacio murals, cathedral, churros", "Xochimilco boats in the morning light", "Market day, three-hour lunch, no apologies", "Chapultepec castle, one last plaza circuit", "Airport, home"],say:"Frida's blue house, the anthropology museum, slow mornings in Chapultepec. Two anchors a day and long lunches, always.",cost:380,data:[["8 DAYS","planned"],["2/DAY","anchors"],["1","market day"]]},
    {a:40,b:80,tag:"NADIA'S LIST",tags:["food","music"],title:"The taco census",days8:["Land, first al pastor by 2 PM", "Taco crawl through northern Roma, six stops", "Mercado lunch, pulquería afternoon", "Birria for breakfast, centro churros at midnight", "Lucha libre night, the full experience", "Sunday-style barbacoa, mezcal bar after", "The final census: repeat the two best stops", "One last suadero on the way to the airport"],say:"An al pastor crawl, a pulquería afternoon, lucha libre on Friday night. The best food-per-dollar week I can build anywhere.",cost:420,data:[["8 DAYS","planned"],["12","local spots"],["1","lucha night"]]},
    {a:75,b:55,tag:"FULL SEND",tags:["hike","photo"],title:"Pyramids and peaks",days8:["Land, easy Condesa evening while you acclimate", "Teotihuacan at dawn, before the buses", "Museum recovery day, Chapultepec walk", "Ajusco forest hike, packed lunch", "Balloon morning optional, Coyoacán afternoon", "Centro day, Torre Latino views at sunset", "Last markets, park run under the jacarandas", "Airport, home"],say:"Teotihuacan at dawn before the buses, an Ajusco forest hike, hot-air balloon optional. The altitude is real; I paced it.",cost:520,data:[["8 DAYS","planned"],["1","dawn pyramid"],["1","forest hike"]]}
  ]
}
};

/* the executive destination card (dealt only on "Surprise me") */
export const DEST_CHOICE: any = {
  type:"choice",label:"Where",agent:"nadia",
  prompt:"This one's above my pay grade. Three cases, your call:",
  working:[["nadia","is reading your profile before pitching"],["mai","priced all three from {OG}"]],
  options:[
    {pick:"Tokyo",title:"Tokyo",say:"The deep end. The best food city on earth, endless to walk, and it will not fit in one trip, which is exactly why people go back.",crdata:"FROM <b>{P_Tokyo}</b> · 13-17H · BIG SWING"},
    {pick:"Lisbon",title:"Lisbon",say:"The gentle one. Overnight flight, walkable hills, fado and vinho verde, the best value in Western Europe right now.",crdata:"FROM <b>{P_Lisbon}</b> · ~13H · EASY PACE"},
    {pick:"Mexico City",title:"Mexico City",say:"The close one. Under five hours, the cheapest flights on this card, and food that embarrasses cities twice the price.",crdata:"FROM <b>{P_Mexico City}</b> · ~5H · BEST VALUE"}
  ]
};
