import { TRAVEL_DATA, ORIGINS, DEST_CHOICE } from "./travel";
import { buildGenericTravel } from "./travelGeneric";
import { KITCHEN_RECIPES } from "./kitchenRecipes";
import { avoidanceLabels, parseAvoidances, recipeConflicts } from "../lib/dietary";
import { fitDays, nightsLabel, resolveTrip, tripDateLabel, DEFAULT_DATES } from "../lib/tripDates";
import { STYLE_LABELS, PARTY_OPTIONS, SCOPE_OPTIONS, SCOPE_FULL, SCOPE_DAYS } from "./travelStyles";

export const KITS: Record<string, any> = {
travel:{
  name:"Travel", num:"06", cat:"PLAN", agents:["mai","theo","nadia"],
  desc:"Flights, stays, and days that actually fit together. Planned under your number, matched to your style.",
  planEyebrow:(S:any)=>{
    const trip=resolveTrip(S.answers);
    const head=trip.legs.length>1
      ? `${trip.legs[0].city.toUpperCase()} +${trip.legs.length-1}`
      : trip.legs[0].city.toUpperCase();
    return `THE PLAN / ${head} / ${nightsLabel(trip)} / ${tripDateLabel(trip)}`;
  },
  planTitle:'Your trip, planned by <em>your team.</em>',
  planLede:"You made the executive calls. Your team handled everything underneath them.",
  // A function because the days-only run has no flight or stay card, so a
  // fixed list would label the first day of the trip "Getting there".
  itemLabels:(S:any)=>{
    const legs=resolveTrip(S?.answers).legs;
    const dayLabels=legs.map((l,i)=>i===0?"The days":l.city);
    return S?.answers?.scope===SCOPE_DAYS?dayLabels:["Getting there","Your base",...dayLabels];
  },
  brief:[
    {id:"dest",label:"Where are we going?",type:"city",def:"Tokyo",placeholder:"Start typing a city",hint:"Tokyo, Lisbon, and Mexico City carry Mai's own notes. Anywhere else gets a sensible shape with example figures."},
    {id:"from",label:"Leaving from?",type:"city",def:"Minneapolis",placeholder:"Start typing your home airport city",hint:"Pick a suggestion or type your own city."},
    {id:"dates",label:"When, and how long?",type:"dates",def:DEFAULT_DATES,hint:"Leave the date blank if you are still deciding. Nights set the length of the plan."},
    // Two answers, not a checklist. This one really does change the plan: the
    // second option drops the flight and stay steps entirely, and tells the
    // calendar you have your own kitchen while you are away.
    {id:"scope",label:"How much should we handle?",type:"chips",single:true,opts:SCOPE_OPTIONS,def:SCOPE_FULL,hint:"Already booked? We will skip straight to what to do there."},
    {id:"agenda",label:"Add cities to the agenda (optional)",type:"cities",def:[],placeholder:"Add a city, then press enter",hint:"Optional. Each city gets its own nights and its own days on the plan."},
    {id:"budget",label:"What's the budget feel?",type:"slider",opts:["Shoestring","Comfortable","Treat yourself"],def:1},
    {id:"party",label:"Who's coming?",type:"chips",single:true,freeType:true,freeTypeLabel:"Or describe who",opts:PARTY_OPTIONS,def:"Two of us"},
    {id:"style",label:"What are you actually into? (pick any)",type:"chips",opts:STYLE_LABELS,def:["Street food and markets"],hint:"These narrow the shortlist. Pick none and you get the six a local would open with.",hobbyMap:{food:"Sit-down meals",wine:"Sit-down meals",hike:"Hiking and viewpoints",photo:"Old town and architecture",museums:"Museums and galleries",music:"Bars and live music",spa:"Parks and gardens"}}
  ],
  buildSteps:(S:any)=>{
    const steps:any[]=[];
    if(S.answers.dest==="Surprise me")steps.push(DEST_CHOICE);
    const trip=resolveTrip(S.answers);
    const mainLeg=trip.legs[0];
    const dest=mainLeg.city;
    const curated=Object.prototype.hasOwnProperty.call(TRAVEL_DATA,dest);
    const D:any=curated?TRAVEL_DATA[dest]:buildGenericTravel(dest);
    const originCity=S.answers.from||"Minneapolis";
    const og=ORIGINS[originCity]||String(originCity).toUpperCase();
    const off=curated?(D.offsets[og]||0):0;
    const stripPrice=(rows:any[])=>rows.filter((r:any)=>!/EST\.|EXAMPLE/.test(String(r[0])));
    // "I have got the basics" means exactly that: no flight card, no stay card,
    // no invented prices for things already bought. Straight to the days.
    const daysOnly=S.answers.scope===SCOPE_DAYS;
    if(!daysOnly){
    steps.push({id:"flights",label:"Flights",agent:"mai",
      working:[["mai","is watching {WHEN} fares out of {OG}"],["theo","is checking layover flow"],["mai","found something under budget"]],
      axes:[{l:"Cheaper",r:"Comfier"},{l:"Early bird",r:"Sleep in"}],
      options:D.flights.map((o:any)=>{
        const price=(o.base||0)+off;
        // Scripted price. In sim and live mode `getOptions` overwrites this
        // cell and `cost` with a real quote before the card renders.
        const priceCell:[string,string]=curated?["$"+price.toLocaleString(),"round trip · est."]:["$"+price.toLocaleString()+" EST.","round trip · example"];
        return {...o,cost:price,data:[priceCell,...stripPrice(o.data||[])]};
      })});
    steps.push({id:"stay",label:"Stay",agent:"nadia",
      working:[["nadia","is walking the neighborhoods"],["mai","is checking nightly rates"],["nadia","narrowed it to the shortlist"]],
      axes:[{l:"Save it",r:"Treat us"},{l:"Quiet street",r:"Middle of it"}],
      options:D.stay.map((o:any)=>{
        const nightly=o.night||0;
        const priceCell:[string,string]=curated?["$"+nightly.toLocaleString(),"per night"]:["$"+nightly.toLocaleString()+" EST.","per night · example"];
        // Rooms are priced across every night of the trip at this rate.
        // The meter foot says so out loud when there is more than one city.
        return {...o,cost:nightly*trip.totalNights,night:nightly,data:[priceCell,...stripPrice(o.data||[])]};
      })});
    }
    // One days step per leg, each cut to the nights the user gave it.
    trip.legs.forEach((leg,i)=>{
      const legCurated=Object.prototype.hasOwnProperty.call(TRAVEL_DATA,leg.city);
      const LD:any=legCurated?TRAVEL_DATA[leg.city]:buildGenericTravel(leg.city);
      const first=i===0;
      steps.push({id:first?"days":"days_"+(i-1),label:first?"Days":leg.city,agent:"nadia",
        working:first
          ?[["nadia","is reading your profile"],["theo","is sequencing the days"],["nadia","balanced anchors and wander time"]]
          :[["nadia","is adding "+leg.city+" to the agenda"],["theo","is checking how it connects"],["nadia","shaped the days there"]],
        axes:[{l:"Slow days",r:"Packed days"},{l:"The classics",r:"Hidden gems"}],
        options:LD.days.map((o:any)=>{
          const days8=fitDays(Array.isArray(o.days8)?o.days8:[],leg,leg.city);
          // Scripted day costs are written for an eight-day stay; scale to
          // the real length rather than charging eight days for three.
          const scaled=o.cost?Math.round((o.cost/8)*leg.days):o.cost;
          // Only the "8 DAYS planned" cell follows the leg length. Cells
          // like "2/DAY anchors" also end in DAY and must be left alone.
          const data=(o.data||[]).map((row:any)=>
            Array.isArray(row)&&/^\d+\s*DAYS?$/i.test(String(row[0]).trim())
              ?[`${leg.days} ${leg.days===1?"DAY":"DAYS"}`,row[1]]
              :row);
          return {...o,
            title:first?o.title:leg.city+": "+o.title,
            days8,data,cost:scaled,
            // Carried onto the approved option so the plan, the calendar
            // and the activity list all know which city and which dates
            // this block belongs to.
            _city:leg.city,_legIndex:i,_legOffset:leg.offset,_legDays:leg.days,_legNights:leg.nights};
        })});
    });
    return steps;
  },
  meter:(picked:any,S:any)=>{
    const trip=resolveTrip(S.answers);
    const total=picked.reduce((s:number,p:any)=>s+(p.o.cost||0),0);
    const cap=[2200,3400,5200][S.answers.budget??1];
    const over=total>cap;
    const band=["SHOESTRING","COMFORTABLE","TREAT YOURSELF"][S.answers.budget??1];
    const rooms=trip.legs.length>1?" · ROOMS EST. AT ONE RATE":"";
    // Days-only runs never price a flight or a room, so calling the remainder
    // a trip total against the full cap would flatter the number badly. Say
    // what this figure actually covers instead.
    if(S.answers.scope===SCOPE_DAYS)return{
      left:"ON THE GROUND / EST.",
      right:`$${total.toLocaleString()} · ${nightsLabel(trip)}`,
      foot:"YOUR FLIGHTS AND STAY ARE NOT IN THIS NUMBER",
      pct:60,
    };
    return {
      left:"TRIP TOTAL / EST.",
      right:over
        ?`$${total.toLocaleString()} · $${(total-cap).toLocaleString()} OVER BUDGET`
        :`$${total.toLocaleString()} · $${(cap-total).toLocaleString()} UNDER BUDGET`,
      foot:`${band} / $${cap.toLocaleString()} CAP · ${nightsLabel(trip)}${rooms}`,
      pct:Math.min(100,Math.round(total/cap*100)),
    };
  }
},
events:{name:"Events",num:"08",cat:"PLAN",locked:true,agents:["nadia","june","marcus"],desc:"The dinner for twelve, the reunion, the 60th birthday. Hosted like you do this do this all the time."},
homemoves:{name:"Home & Moves",num:"09",cat:"PLAN",locked:true,agents:["theo","sam","mai"],desc:"Moving, furnishing, the contractor bid. The projects that eat a month, planned in an evening."},
kitchen:{
  name:"Kitchen", num:"01", cat:"RUN", agents:["june","priya","mai"],
  desc:"The week gets fed without drama. A menu that fits your energy, quietly balanced, list in aisle order.",
  planEyebrow:(S:any)=>"THE WEEK / FED",
  planTitle:'A week of dinners, <em>handled.</em>',
  planLede:"Menu set, nutrition quietly tuned, list sorted the way the aisles actually run.",
  itemLabels:["The menu","The balance","The run"],
  brief:[
    {id:"deck",label:"What does this week look like?",type:"chips",opts:["Weeknights","Meal prep","Feeding kids","Date night"],def:["Weeknights"]},
    {id:"effort",label:"How much energy do you have?",type:"slider",opts:["Running on empty","Normal week","Feeling ambitious"],def:1},
    {id:"goal",label:"Any goal beyond fed?",type:"chips",single:true,opts:["Just feed us","More protein","Eat lighter"],def:"Just feed us"},
    {id:"cookNights",label:"Which nights do we cook?",type:"chips",opts:["MON","TUE","WED","THU","FRI","SAT","SUN"],def:["MON","TUE","WED","THU","FRI"]}
  ],
  steps:[
    {id:"menu",label:"Menu",agent:"june",
     working:[["june","is checking what's already in the fridge"],["june","built the week around two proteins"]],
     axes:[{l:"Keep it cheap",r:"Make it nice"},{l:"20 minutes",r:"Cook for fun"}],
     options:[
      {a:20,b:20,tag:"AUTOPILOT",tags:[],title:"The 20-minute week",say:"Five dinners, none over 20 minutes, two of them from the same roast chicken. For the week where cooking is a chore, not a hobby.",data:[["5","dinners"],["<20 MIN","each"],["$62","est. cost"]],cost:62},
      {a:30,b:75,tag:"ONE POT",tags:["food"],title:"The Sunday braise week",say:"One two-hour Sunday braise becomes three different dinners. One real cooking session, four nights of coasting.",data:[["1","cook session"],["4","nights covered"],["$58","est. cost"]],cost:58},
      {a:75,b:30,tag:"BOOKENDS",tags:["food","wine"],title:"Date-night bookends",say:"Quick and cheap Monday through Thursday, then one proper cook on Friday with a wine match June picked. The week has something to point at.",data:[["4+1","structure"],["1","wine match"],["$84","est. cost"]],cost:84},
      {a:70,b:80,tag:"CHEF MODE",tags:["food"],title:"The project week",say:"Fresh pasta one night, a first attempt at birria, and a bake. For the ambitious week. June sequenced the shopping so nothing wilts.",data:[["3","projects"],["2","new skills"],["$96","est. cost"]],cost:96}
     ]},
    {id:"balance",label:"Balance",agent:"priya",
     working:[["priya","is reading the menu against your goal"],["priya","found two invisible upgrades"]],
     axes:[{l:"As it is",r:"Lighter"},{l:"No rules",r:"Protein anchor"}],
     options:[
      {a:20,b:25,tag:"AS IS",tags:[],title:"Leave it delicious",say:"The menu is already balanced enough for a normal week. Not every week needs a project; this one needs dinner.",data:[["0","changes"],["0","rules added"],["100%","taste kept"]]},
      {a:60,b:70,tag:"QUIET UPGRADE",tags:[],title:"Two swaps, one anchor",say:"Protein anchors breakfast and two sides swap for vegetables you'll actually eat. Nobody at the table will notice, which is the point.",data:[["+22G","protein/day"],["2","swaps"],["0","tracking"]]},
      {a:80,b:55,tag:"SYNCED",tags:[],title:"The training-week plate",say:"Bigger plates on training days, normal on rest days, one rule total. Pairs with whatever Cole has you doing.",data:[["1","rule"],["SYNCED","to training"],["0","apps"]]}
     ]},
    {id:"run",label:"The run",agent:"june",
     working:[["june","is sorting the list into aisle order"],["june","cross-checked it against the menu"]],
     axes:[{l:"One stop",r:"Best price"},{l:"Fresh week",r:"Stock the pantry"}],
     options:[
      {a:20,b:30,tag:"ONE STOP",tags:[],title:"Single-store list, aisle order",say:"Everything for the menu in one store, sorted the way the aisles actually run. In and out in 25 minutes.",data:[["1","store"],["25 MIN","in and out"],["AISLE","ordered"]]},
      {a:80,b:35,tag:"SPLIT RUN",tags:[],title:"Produce stop + staples stop",say:"Two stops, fourteen dollars saved versus one-stop. June only recommends it on weeks you're near both anyway. This is one of those weeks.",data:[["2","stops"],["$14","saved"],["+15 MIN","cost"]]},
      {a:30,b:80,tag:"RESTOCK",tags:[],title:"The pantry reset",say:"The menu list plus the twelve staples you're quietly out of. Costs more today, makes the next three weeks cheaper.",data:[["+12","staples"],["3 WKS","of cover"],["FLAGGED","the dupes"]]}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const food=(picked[0].o.cost||0);
    // Derive the dinner count from the actual chosen menu's non-batch recipe
    // count so the meter never overstates. Falls back to AUTOPILOT if the tag
    // is unknown.
    const tag = picked[0]?.o?.tag || "AUTOPILOT";
    const all = (KITCHEN_RECIPES as any)[tag] || (KITCHEN_RECIPES as any)["AUTOPILOT"] || [];
    // Dishes filtered out by the profile's food line are not on the menu, so
    // they must not be counted here either.
    const avoid = parseAvoidances(S?.aboutMe);
    const recipes = all.filter((r:any)=>recipeConflicts(r,avoid).length===0);
    const dinners = recipes.filter((r:any)=>!r.isBatch).length;
    // Zero surviving dinners is not a plan, so the meter must not dress it up
    // as one. See kitchenMenuFrom for the same refusal on the menu itself.
    if(!dinners)return{left:"THE WEEK",right:`NO MENU FITS ${avoidanceLabels(avoid).toUpperCase()}`,foot:"TRY ANOTHER MENU",pct:20};
    return {left:"THE WEEK",right:`${dinners} DINNERS PLANNED · $${food} EST. FOOD`,foot:"LIST SORTED / AISLE ORDER",pct:70};
  }
},

money:{
  name:"Money", num:"05", cat:"RUN", agents:["mai","sam","marcus"],
  desc:"The debt order that fits your psychology, the leaks found, and the calls that claw dollars back.",
  planEyebrow:(S:any)=>"THE PLAN / YOUR MONEY",
  planTitle:'Your money, finally <em>looked at.</em>',
  planLede:"A payoff order you'll stick to, the leaks priced, and the asks drafted. Nothing was spent, moved, or sent; every action here waits for you.",
  itemLabels:["The order","The leaks","The ask"],
  contextNote:(S:any)=>{
    const pt=S.saved.find((x:any)=>x.kitKey==="papertrail");
    if(pt){const amt=pt.approved.reduce((a:number,p:any)=>a+(p.o.save||0),0);if(amt)return `SAM TOLD MAI / $${amt.toLocaleString()}/YR ALREADY FLAGGED IN PAPER TRAIL. IT'S IN THIS PLAN.`;}
    const t=S.saved.find((x:any)=>x.kitKey==="travel");
    return t?`MAI REMEMBERS / YOUR ${(t.dest||"TRIP").toUpperCase()} PLAN IS IN THIS PICTURE`:null;
  },
  brief:[
    {id:"mission",label:"What's the mission?",type:"chips",single:true,opts:["Kill a debt","Stop the leaks","Save for something"],def:"Kill a debt"},
    {id:"aggr",label:"How hard do we go?",type:"slider",opts:["Gentle","Steady","Attack"],def:1},
    {id:"debt",label:"What kind of debt leads?",type:"chips",single:true,freeType:true,freeTypeLabel:"Or type the kind of debt",opts:["Credit card","Car loan","Student","Mixed"],def:"Credit card"},
    {id:"doc",label:"Have a statement or bill? Drop it in and Sam reads it, photos included (optional)",type:"file",mode:"bill"}
  ],
  steps:[
    {id:"order",label:"Order",agent:"mai",
     working:[["mai","is laying out every balance and rate"],["mai","ran all three payoff paths"]],
     axes:[{l:"Motivation",r:"Pure math"},{l:"One target",r:"Spread it"}],
     options:[
      {a:20,b:30,tag:"SNOWBALL",tags:[],title:"Smallest balance first",say:"Mathematically it costs a little more; psychologically it's the one people finish. Your first paid-off account lands in about six weeks.",data:[["6 WKS","to first win"],["+$118/YR","math cost"],["FINISHERS","favor it"]]},
      {a:80,b:30,tag:"AVALANCHE",tags:[],title:"Highest rate first",say:"Every spare dollar attacks the highest-rate card until it dies. Coldest math, biggest savings, slowest first win.",data:[["TOP APR","dies first"],["MAX","interest saved"],["SLOWER","first win"]]},
      {a:55,b:60,tag:"HYBRID",tags:[],title:"One quick kill, then math",say:"Clear the smallest account this month for the win, then avalanche the rest. You buy the motivation cheap and keep most of the math.",data:[["1","fast win"],["THEN","avalanche"],["-$31/YR","vs pure math"]]}
     ]},
    {id:"leaks",label:"Leaks",agent:"sam",
     working:[["sam","is reading every recurring charge"],["sam","found something at 28 percent"]],
     axes:[{l:"Skim",r:"Forensic"},{l:"Subscriptions",r:"Everything"}],
     options:[
      {a:25,b:30,tag:"QUICK PASS",tags:[],title:"The subscription skim",say:"The same three I always find first: an overlap, a forgotten trial, and January's ambitions. Ten minutes, cancel links included.",data:[["$276/YR","found"],["3","cuts"],["10 MIN","of work"]],save:276},
      {a:60,b:65,tag:"RATE CHECK",tags:[],title:"Fees and premiums",say:"Two bank fees that waive if you simply ask, and an insurance premium that hasn't been re-quoted in three years. The requotes are drafted.",data:[["$518/YR","found"],["2","requotes drafted"],["1","fee waiver"]],save:518},
      {a:85,b:85,tag:"FULL AUDIT",tags:[],title:"Everything with your name on it",say:"Every recurring charge, every rate, every fee. The big find: a card at 28% that wants a balance transfer before we do anything else.",data:[["$1,127/YR","found"],["28% APR","flagged"],["1","transfer play"]],save:1127}
     ]},
    {id:"ask",label:"The ask",agent:"marcus",
     working:[["marcus","is drafting scripts you could read aloud to a face"],["marcus","sequenced them easiest first"]],
     axes:[{l:"Soft",r:"Direct"},{l:"One call",r:"Campaign"}],
     options:[
      {a:30,b:25,tag:"ONE CALL",tags:[],title:"The APR reduction call",say:"Five minutes, one script, and issuers say yes more often than people think. If they say no, you've lost nothing but the hold music.",data:[["1","call"],["5 MIN","script"],["$340/YR","if yes"]],ask:340},
      {a:70,b:45,tag:"THE TRIO",tags:[],title:"Internet, phone, insurance",say:"Three retention calls, same skeleton, different numbers. The average across all three is the point, not any single yes.",data:[["3","calls"],["SCRIPTED","all three"],["$380/YR","typical"]],ask:380},
      {a:60,b:85,tag:"CAMPAIGN",tags:[],title:"The full week of asks",say:"Five asks sequenced across one week, easiest first so you're warm by the hard one. I draft, you dial.",data:[["5","asks"],["1 WK","sequenced"],["COMPOUNDS","with the leaks"]],ask:520}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const rec=(picked[1].o.save||0)+(picked[2].o.ask||0);
    // These dollars come from the scripted scenario, not from the user. The
    // brief never asks for a balance, an APR or an income, and an uploaded
    // statement does not change a single card. Saying "back if you run the
    // plan" told someone they were owed money we had never looked for.
    return {left:"ON THE EXAMPLE FIGURES",right:`$${rec.toLocaleString()} IF THE EXAMPLE WERE YOURS`,foot:"EXAMPLE AMOUNTS, NOT READ FROM YOUR ACCOUNTS",pct:Math.min(100,Math.round(rec/2000*100))};
  }
},

papertrail:{
  name:"Paper Trail", num:"04", cat:"RUN", agents:["sam","marcus","mai"],
  desc:"Leases, bills, subscriptions, claims. Sam finds it, Mai prices it, Marcus writes the email that fixes it.",
  planEyebrow:(S:any)=>"THE PAPERWORK / READ",
  planTitle:'The fine print, <em>fought.</em>',
  planLede:"Fourteen pages read, the leaks priced, and the pushback drafted. You tap send; nothing goes out on its own.",
  itemLabels:["The fine print","The sweep","The pushback"],
  brief:[
    {id:"deck",label:"What's on deck?",type:"chips",opts:["Lease renewal","Subscriptions","A weird bill","An insurance claim"],def:["Lease renewal","Subscriptions"]},
    {id:"stance",label:"How firm should we be?",type:"slider",opts:["Gentle","Balanced","Firm"],def:1},
    {id:"doc",label:"Have the bill or lease handy? Drop it in and Sam reads it, photos included (optional)",type:"file",mode:"bill"}
  ],
  steps:[
    {id:"fineprint",label:"Fine print",agent:"sam",
     working:[["sam","is reading all 14 pages so you don't have to"],["sam","found three things worth your attention"]],
     axes:[{l:"Gentle nudge",r:"Firm push"},{l:"Quick win",r:"Full audit"}],
     options:[
      {a:25,b:30,tag:"FOUND IT",tags:[],title:"The new $150 amenity fee",say:"It wasn't in last year's lease. One polite email usually makes it disappear. I've drafted it; you just hit send.",data:[["$150","found"],["NEW","clause"],["1 EMAIL","to fix"]],save:150},
      {a:70,b:40,tag:"COUNTER",tags:[],title:"Counter the 6% increase",say:"Four comparable units within three blocks are listing lower. I drafted a counter at 3% with the comps attached. Worst case, they say no.",data:[["6%→3%","the ask"],["4","comps attached"],["$744/YR","if accepted"]],save:744},
      {a:30,b:85,tag:"DEEP READ",tags:[],title:"The full 14-page audit",say:"Three flags total: the amenity fee, an auto-renew trap with a 60-day notice window, and a repair clause that shifts costs to you. All three answers drafted.",data:[["14","pages read"],["3","flags"],["60 DAYS","notice trap"]],save:150},
      {a:75,b:80,tag:"THE WORKS",tags:[],title:"Audit plus counter, together",say:"Everything from the deep read, plus the rent counter, sequenced so the friendly fee email lands first and the counter second. Firm but never rude.",data:[["2","emails drafted"],["$894/YR","potential"],["SEQUENCED","for tone"]],save:894}
     ]},
    {id:"sweep",label:"The sweep",agent:"mai",
     working:[["mai","is pulling every recurring charge"],["mai","priced what the forgetting costs"]],
     axes:[{l:"Keep more",r:"Cut deep"},{l:"Quick pass",r:"Every account"}],
     options:[
      {a:25,b:30,tag:"OBVIOUS THREE",tags:[],title:"The three you forgot",say:"Two overlapping streaming services and a meditation app from January. Cancel links are in the plan; it's ten minutes of work.",data:[["$276/YR","recovered"],["3","cuts"],["10 MIN","of work"]],save:276},
      {a:70,b:45,tag:"DEEP CUT",tags:[],title:"Seven subscriptions, one duplicate",say:"You're paying for cloud storage twice. Seven cuts total, and the only one you'd miss is the one I flagged to keep.",data:[["$732/YR","recovered"],["7","cuts"],["1","kept on purpose"]],save:732},
      {a:50,b:85,tag:"FORENSIC",tags:[],title:"The full account sweep",say:"Every card, every gray charge, including the gym from two moves ago. Forty-five minutes with me, four figures back.",data:[["$1,044/YR","recovered"],["11","found"],["45 MIN","of work"]],save:1044}
     ]},
    {id:"pushback",label:"Pushback",agent:"marcus",
     working:[["marcus","is drafting words you could say to a face"],["marcus","kept the firm one polite"]],
     axes:[{l:"Polite",r:"Firm"},{l:"One email",r:"Full campaign"}],
     options:[
      {a:25,b:25,tag:"FRIENDLY",tags:[],title:"The two-sentence fee email",say:"Polite, specific, impossible to be offended by. Fees like this usually vanish when someone simply asks.",data:[["1","email"],["2","sentences"],["SEND-READY","drafted"]]},
      {a:75,b:30,tag:"FIRM",tags:[],title:"The dispute letter",say:"Cites the exact clause, states the remedy, sets a date. Firm enough to be taken seriously, never rude.",data:[["1","letter"],["CLAUSE 12","cited"],["14 DAYS","deadline set"]]},
      {a:60,b:80,tag:"CAMPAIGN",tags:[],title:"The retention-call script",say:"Eight lines, in order, including the pause that does the real work. Say less, wait longer.",data:[["1","script"],["8","lines"],["THE PAUSE","included"]]}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const rec=(picked[0].o.save||0)+(picked[1].o.save||0);
    // Same as money: the fee and the increase are the scenario's, not yours.
    return {left:"ON THE EXAMPLE FIGURES",right:`$${rec.toLocaleString()} IN THE EXAMPLE · DRAFTS READY`,foot:"EXAMPLE AMOUNTS, NOT READ FROM YOUR DOCUMENTS",pct:Math.min(100,Math.round(rec/1800*100))};
  }
},

fitness:{
  name:"Get Moving", num:"02", cat:"RUN", agents:["cole","priya","drea"],
  desc:"A program that fits your actual life, food that fuels it, and a week that survives contact with your calendar.",
  planEyebrow:(S:any)=>"THE PROGRAM / 4 WEEKS",
  planTitle:'Four weeks, built around <em>your life.</em>',
  planLede:"Not a transformation promise. A program, the fuel, and a schedule that survives week two.",
  itemLabels:["The program","The fuel","The week"],
  brief:[
    {id:"goal",label:"What are we after?",type:"chips",single:true,opts:["Feel better","Get stronger","Drop a little","Train for something"],def:"Feel better"},
    {id:"base",label:"Home base? (for trails and gyms near you)",type:"chips",single:true,freeType:true,freeTypeLabel:"Or type where you live",opts:["Twin Cities","Chicago","Denver","Somewhere else"],def:"Twin Cities"},
    {id:"days",label:"Days a week, honestly",type:"slider",opts:["3 days","4 days","5 days"],def:0},
    {id:"where",label:"Where will this happen?",type:"chips",single:true,opts:["At home","A gym","Outside"],def:"At home"}
  ],
  steps:[
    {id:"program",label:"Program",agent:"cole",
     working:[["cole","is reading your goal and your honest day count"],["cole","threw out everything that needs an hour"]],
     axes:[{l:"Ease me in",r:"Push me"},{l:"Equipment",r:"Anywhere"}],
     options:[
      {a:25,b:75,tag:"START HERE",tags:["hike"],title:"Walk-run + bodyweight, zero gear",say:"Three days: two brisk walk-runs, one 25-minute bodyweight circuit. Nothing to buy, nowhere to drive, no excuse the weather can kill indoors.",data:[["3/WK","sessions"],["25 MIN","each"],["$0","gear"]]},
      {a:70,b:20,tag:"STRENGTH",tags:[],title:"3-day full-body barbell",say:"Squat, press, pull, three days, forty minutes. The most boring program in the world, which is exactly why it works.",data:[["3/WK","sessions"],["40 MIN","each"],["GYM","needed"]]},
      {a:45,b:85,tag:"OUTSIDE",tags:["hike","photo"],title:"The trail hybrid",say:"Two weekday circuits, one weekend trail day at {LOC}. It counts as training and it's a reason to bring the camera. Built for someone who hates gyms, not movement.",data:[["2+1","structure"],["1","trail day"],["$0","gear"]]},
      {a:85,b:60,tag:"THE PUSH",tags:[],title:"The 6-week build",say:"Four days, progressive, with a deload in week four. Only take this card if the day-count slider was honest. Cole will know.",data:[["4/WK","sessions"],["6 WKS","arc"],["WK 4","deload"]]}
     ]},
    {id:"fuel",label:"Fuel",agent:"priya",
     working:[["priya","is matching food to the program"],["priya","kept it to things you'll actually cook"]],
     axes:[{l:"Dead simple",r:"I like cooking"},{l:"Lighter",r:"Fuel up"}],
     options:[
      {a:15,b:40,tag:"NO THINK",tags:[],title:"Same breakfast, rotating dinners",say:"One default breakfast, one default lunch, five dinners on rotation. Decision fatigue is the diet killer, so we removed the decisions.",data:[["7","defaults"],["0","tracking"],["5","dinner rotation"]]},
      {a:40,b:75,tag:"FUEL UP",tags:[],title:"The training-day plate",say:"Bigger plates on training days, normal plates on rest days. One rule, no apps, no weighing. Protein anchors every plate.",data:[["1","rule"],["NO","tracking apps"],["+PROTEIN","anchor"]]},
      {a:80,b:50,tag:"COOK MODE",tags:["food"],title:"The batch-cook Sunday",say:"Ninety minutes on Sunday, five lunches boxed. You said food is your thing, so this one actually tastes good. Recipes attached.",data:[["90 MIN","sunday"],["5","lunches"],["3","recipes"]]}
     ]},
    {id:"week",label:"Week",agent:"drea",
     working:[["drea","is looking for the hours you swear you don't have"],["drea","found them. protecting them now"]],
     axes:[{l:"Mornings",r:"Evenings"},{l:"Set in stone",r:"Flexible"}],
     options:[
      {a:20,b:25,tag:"ANCHORED",tags:[],title:"Mon / Wed / Sat mornings, locked",say:"Same three slots every week, calendar-blocked before anyone else can take them. Boring and bulletproof. Streaks live here.",data:[["M/W/SA","slots"],["7:00 AM","start"],["BLOCKED","on calendar"]]},
      {a:75,b:30,tag:"AFTER WORK",tags:[],title:"Tue / Thu / Sun evenings",say:"For the person whose mornings belong to everyone else. Sunday's session doubles as the week's reset.",data:[["T/TH/SU","slots"],["6:30 PM","start"],["SUN","reset session"]]},
      {a:50,b:80,tag:"FLOATING",tags:[],title:"The floating three",say:"Three sessions, any day, tracked with a simple three-box check. Drea only recommends this if your weeks are genuinely chaotic. It requires honesty.",data:[["3","boxes to check"],["ANY","days"],["HONESTY","required"]]}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const days=[3,4,5][S.answers.days??0];
    return {left:"THE COMMITMENT",right:`${days} SESSIONS/WK · 4 WEEKS · ${days*4} TOTAL`,foot:"WEEK 4 / DELOAD BUILT IN",pct:75};
  }
},

hustle:{
  name:"Side Hustle", num:"07", cat:"BUILD", agents:["rae","marcus","ivy"],
  desc:"An offer, the words, and your first customers. A real launch plan for the weekend, not a someday deck.",
  planEyebrow:(S:any)=>"THE LAUNCH / WEEKEND ONE",
  planTitle:'A hustle, ready to <em>launch.</em>',
  planLede:"You made three calls. Your team turned them into a launch you could run this Saturday.",
  itemLabels:["The offer","The words","First customers"],
  brief:[
    {id:"thing",label:"What's your thing?",type:"chips",single:true,freeType:true,freeTypeLabel:"Or type your own",opts:["Baking","Design","Photography","Tutoring","Woodwork"],def:"Baking",note:{unless:"Baking",text:"OFF THE DEMO SCENARIO. RAE ADAPTS THE SHAPE, THE NUMBERS STAY ILLUSTRATIVE."}},
    {id:"hours",label:"Hours you can give it weekly",type:"slider",opts:["2 hours","5 hours","10 hours"],def:1},
    {id:"goal",label:"What's the win?",type:"chips",single:true,opts:["Extra $200/mo","Test the idea","Build a name"],def:"Extra $200/mo"}
  ],
  steps:[
    {id:"angle",label:"Angle",agent:"rae",
     working:[["rae","is listing what people near you pay for"],["ivy","is checking local demand"],["rae","kept the four that fit your hours"]],
     axes:[{l:"Safe bet",r:"Bold swing"},{l:"Everyone",r:"One niche"}],
     options:[
      {a:20,b:75,tag:"NEIGHBORLY",tags:[],title:"Custom birthday cakes, your zip only",say:"Two slots a weekend, delivery within two miles. Small radius means word of mouth does the marketing and your Saturday stays yours.",data:[["$45+","per cake"],["2/WKND","slots"],["$0","upfront"]],cost:0,rev:360},
      {a:35,b:30,tag:"CLASSIC",tags:[],title:"Saturday farmers market stall",say:"One table, forty units, one morning. You'll learn more about what sells in three Saturdays than in three months of planning.",data:[["$85","stall fee"],["40","units"],["1","morning"]],cost:85,rev:280},
      {a:75,b:80,tag:"RECURRING",tags:[],title:"Sourdough subscription, 20 loaves",say:"Weekly porch-drop bread for twenty households. Harder to fill, but once it's full it's the same $640 every month without new customers.",data:[["$8","per loaf"],["20","loaf cap"],["$640","/mo at cap"]],cost:120,rev:640},
      {a:80,b:35,tag:"BOLD",tags:["photo"],title:"Bake-along shorts + preorder drops",say:"Film the bake, post three shorts a week, sell a monthly drop. Slowest to pay, biggest if it lands. Your phone camera is enough to start.",data:[["3/WK","videos"],["$0","upfront"],["MONTHLY","drops"]],cost:0,rev:200}
     ]},
    {id:"pitch",label:"Pitch",agent:"marcus",
     working:[["marcus","is reading the angle"],["marcus","wrote six versions, kept four"]],
     axes:[{l:"Plain",r:"Playful"},{l:"One line",r:"The story"}],
     options:[
      {a:20,b:25,tag:"CLEAN",tags:[],title:"The one-liner",say:"Small-batch cakes, baked to order in your neighborhood. Two slots a week. That's the whole bio, and it's all you need to start.",data:[["12","words"],["IG BIO","format"],["READY","to paste"]]},
      {a:75,b:30,tag:"HOOK",tags:[],title:"The playful hook",say:"Your birthday deserves better than grocery-store frosting. It's a little cheeky, it names the enemy, and it's the line people repeat.",data:[["9","words"],["IG + FLYER","format"],["A/B","tested vs clean"]]},
      {a:30,b:80,tag:"STORY",tags:[],title:"The origin story",say:"Three sentences: who taught you, why small batches, why the neighborhood. Slower read, but it's the one that gets shared in group chats.",data:[["58","words"],["ABOUT PAGE","format"],["SHARED","most often"]]},
      {a:80,b:80,tag:"VOICE",tags:[],title:"The character voice",say:"The full personality: playful captions, a running bit about your oven's name. Only works if you'll keep the voice up every week. Honest question.",data:[["ONGOING","format"],["3/WK","captions"],["HIGH","commitment"]]}
     ]},
    {id:"launch",label:"Launch",agent:"ivy",
     working:[["ivy","is scouting where your first ten customers already are"],["ivy","ranked the channels by cost per order"]],
     axes:[{l:"Free",r:"Paid"},{l:"Local",r:"Online"}],
     options:[
      {a:15,b:20,tag:"$0 SPEND",tags:[],title:"Three FB groups + the school newsletter",say:"Your zip code's buy-nothing group, the parents' group, and the neighborhood page. First two orders usually come from here within a week.",data:[["$0","spend"],["3","channels"],["~7 DAYS","to first order"]],cost:0},
      {a:15,b:80,tag:"ORGANIC",tags:["photo"],title:"Reels with local hashtags, 3x weekly",say:"Thirty-second bakes tagged to your city. Slower burn, compounding reach, and it feeds the preorder drops if you chose that angle.",data:[["$0","spend"],["3/WK","posts"],["~21 DAYS","to traction"]],cost:0},
      {a:80,b:25,tag:"BOOSTED",tags:[],title:"$50 boosted post, your zip only",say:"One good photo, $50, two-mile radius. Ivy's math: if a cake nets $30, two orders pays for it. Kill it after two weekends if it hasn't.",data:[["$50","spend"],["2 MI","radius"],["2 ORDERS","to break even"]],cost:50},
      {a:70,b:70,tag:"TRADE",tags:[],title:"Micro-influencer trade",say:"One local foodie account, one free cake, one honest post. Costs you a bake and gets you in front of five thousand neighbors who trust her.",data:[["1 CAKE","cost"],["~5K","local reach"],["1","post"]],cost:35}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const spend=picked.reduce((s:number,p:any)=>s+(p.o.cost||0),0);
    const rev=picked[0].o.rev||300;
    return {left:"STARTUP SPEND",right:`$${spend} TO LAUNCH · EST. $${rev}/MO AT PACE`,foot:"GOAL / EXTRA $200/MO",pct:Math.min(100,Math.round(200/Math.max(rev,1)*100))};
  }
},

career:{
  name:"Career", num:"03", cat:"BUILD", agents:["rae","marcus","ivy"],
  desc:"The story, the materials, and a pipeline with a weekly cadence. Applications out beats applications perfect.",
  planEyebrow:(S:any)=>"THE CAMPAIGN / 4 WEEKS",
  planTitle:'A career move, <em>in motion.</em>',
  planLede:"A story you can say out loud, materials that pass the skim, and a send cadence with a floor. The plan is not the prep; the plan is the sending.",
  itemLabels:["The story","The materials","The pipeline"],
  contextNote:(S:any)=>{const h=S.saved.find((x:any)=>x.kitKey==="hustle");return h?"IVY REMEMBERS / YOUR SIDE HUSTLE COUNTS AS PROOF OF WORK":null;},
  brief:[
    {id:"now",label:"Where are you now?",type:"chips",single:true,freeType:true,freeTypeLabel:"Or type your role",opts:["Analyst","Marketing","Teacher","Retail manager"],def:"Analyst",note:{unless:"Analyst",text:"OFF THE DEMO SCENARIO. RAE ADAPTS THE SHAPE, THE NUMBERS STAY ILLUSTRATIVE."}},
    {id:"move",label:"What's the move?",type:"chips",single:true,opts:["Better title","More money","New field","First real job"],def:"More money"},
    {id:"hours",label:"Hours a week for the search, honestly",type:"slider",opts:["2 hours","4 hours","8 hours"],def:1},
    // Optional on purpose: the run reaches a plan untouched, and Marcus
    // reads the document on the device when there is one. Spec:
    // docs/resume-scanner.md.
    {id:"resume",label:"Your resume (optional)",type:"file",mode:"resume",optional:true,hint:"Read on this device. Marcus quotes your own lines back and says what to change."}
  ],
  steps:[
    {id:"story",label:"Story",agent:"rae",
     working:[["rae","is reading what you've actually done, not your current title"],["ivy","is checking which version the market pays for"],["rae","kept the four stories you could tell with a straight face"]],
     axes:[{l:"Play it straight",r:"Reframe boldly"},{l:"Stay the lane",r:"Change lanes"}],
     options:[
      {a:25,b:25,tag:"STRAIGHT",tags:[],title:"The senior version of you",say:"Same lane, one level up, and every bullet you need already happened. Fastest interviews, smallest ceiling, nothing to prove that you haven't already proven.",data:[["SAME LANE","+1 level"],["FASTEST","to interviews"],["LOW","proof burden"]]},
      {a:75,b:30,tag:"REFRAME",tags:[],title:"The one who builds things",say:"Same experience, repositioned around the things you made that nobody asked for. Higher ceiling and better rooms, but the story needs a proof link, not adjectives.",data:[["SAME FACTS","new frame"],["HIGHER","ceiling"],["1","proof link needed"]]},
      {a:45,b:70,tag:"ADJACENT",tags:[],title:"The domain hop",say:"Your exact skills, one industry over, where the same job is priced a little higher. Realistic band is a few points over staying, so we plan for the scope and let the raise be the floor.",data:[["SAME SKILLS","new domain"],["+2-5 PTS","over staying"],["1","why-story drafted"]]},
      {a:80,b:80,tag:"PIVOT",tags:[],title:"The full pivot",say:"New field, portfolio first, longest runway. I'll build it honestly: this costs months, and the bridge is projects, not courses.",data:[["NEW FIELD","clean break"],["MONTHS","of runway"],["PROJECTS","not courses"]]}
     ]},
    {id:"materials",label:"Materials",agent:"marcus",
     working:[["marcus","is rewriting bullets as outcomes, not duties"],["marcus","deleted every adjective that wasn't earning rent"]],
     axes:[{l:"Conservative",r:"Distinctive"},{l:"One master",r:"Tailored set"}],
     options:[
      {a:25,b:25,tag:"ATS-SAFE",tags:[],title:"One clean master resume",say:"Parses everywhere, tailors in thirty seconds per application. Boring on purpose; the phone screen is where you stop being boring.",data:[["1","master file"],["30 SEC","tailor time"],["PARSES","everywhere"]]},
      {a:50,b:75,tag:"THE SET",tags:[],title:"Three targeted variants, capped",say:"One experience core, three headers and summaries for your three job families. The cap is the feature: more than three variants is procrastination wearing a suit.",data:[["3","variants max"],["1","shared core"],["CAPPED","on purpose"]]},
      {a:80,b:45,tag:"PROOF-LED",tags:[],title:"Resume plus one proof page",say:"A one-page link at the top: the thing you built, three screenshots, one paragraph. For the reframe story, this page does more than the resume does.",data:[["1","proof page"],["3","screenshots"],["TOP LINE","placement"]]}
     ]},
    {id:"pipeline",label:"Pipeline",agent:"ivy",
     working:[["ivy","is finding where your titles actually get hired"],["drea","is protecting two send blocks a week"],["ivy","set the floor. the floor is the plan"]],
     axes:[{l:"Fewer, deeper",r:"More, faster"},{l:"Apply direct",r:"Network first"}],
     options:[
      {a:70,b:30,tag:"THE FLOOR",tags:[],title:"Ten a week, no exceptions",say:"Two send blocks, Tuesday and Thursday, tracked in one sheet with a denominator. The person with a worse resume who applied on Tuesday gets the interview you didn't.",data:[["10/WK","applications"],["TUE + THU","send blocks"],["1 SHEET","with a denominator"]]},
      {a:25,b:35,tag:"SNIPER",tags:[],title:"Five targets, researched deep",say:"Five companies a week, tailored materials, a named human found for each. Fewer sends, higher hit rate, and it only works if five actually go out.",data:[["5/WK","deep applications"],["5","named humans"],["TAILORED","each one"]]},
      {a:45,b:80,tag:"WARM PATH",tags:[],title:"The referral loop",say:"Three short coffee chats a week that each end with one specific ask. Slowest to start, strongest funnel once it turns, and it still ships applications while it warms.",data:[["3/WK","conversations"],["1","ask per chat"],["+5/WK","apps continue"]]}
     ]}
  ],
  meter:(picked:any,S:any)=>{
    const rate=picked[2].o.data[0][0];
    const n=parseInt(rate)||5;
    return {left:"THE CADENCE",right:`${n} SENDS/WK · ${n*4} IN FOUR WEEKS · TRACKED`,foot:"SENT BEATS PERFECT / THE FLOOR IS THE PLAN",pct:Math.min(100,n*8)};
  }
},

learning:{name:"Learning",num:"10",cat:"BUILD",locked:true,agents:["cole","ivy","drea"],desc:"Any skill in a four-week arc. Practice designed, resources vetted, hours protected."}
};
