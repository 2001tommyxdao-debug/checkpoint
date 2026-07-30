export type Agent = { name: string; role: string; tint: string; shape: "circle" | "square" | "tri"; pitch: string };
export type Hobby = { id: string; label: string; glyph: string };
export type AgentCV = { cv: string; axes: [string, string][] };

export const AGENTS: Record<string, Agent> = {
  mai:{name:"Mai",role:"The Budget Watcher",tint:"#F0A867",shape:"circle",pitch:"I keep the whole trip under your number and find the fares nobody advertises."},
  theo:{name:"Theo",role:"The Route Planner",tint:"#9BC49A",shape:"square",pitch:"I make your travel days flow so you never sprint through an airport."},
  nadia:{name:"Nadia",role:"The Local Guide",tint:"#C9A7E0",shape:"tri",pitch:"I skip the tourist traps and find the places locals actually book."},
  rae:{name:"Rae",role:"The Brainstormer",tint:"#F5DEC0",shape:"circle",pitch:"Give me a goal and I'll hand you angles you haven't thought of."},
  marcus:{name:"Marcus",role:"The Polish Expert",tint:"#9BC49A",shape:"square",pitch:"I turn your rough idea into words people actually respond to."},
  ivy:{name:"Ivy",role:"The Trend Scout",tint:"#C9A7E0",shape:"tri",pitch:"I find where your first customers already hang out."},
  sam:{name:"Sam",role:"The Contract Auditor",tint:"#F0A867",shape:"square",pitch:"Drop in the fine print. I'll find the fees hiding in it."},
  june:{name:"June",role:"The Meal Planner",tint:"#9BC49A",shape:"circle",pitch:"Tell me your week and I'll feed it, list and all."},
  cole:{name:"Cole",role:"The Coach",tint:"#F0A867",shape:"square",pitch:"I build the program around your life, not the other way around."},
  priya:{name:"Priya",role:"The Fuel Planner",tint:"#C9A7E0",shape:"circle",pitch:"I make eating for your goal the easiest part of your day."},
  drea:{name:"Drea",role:"The Scheduler",tint:"#F5DEC0",shape:"tri",pitch:"I find the hours you swear you don't have."}
};

export const HOBBIES: Hobby[] = [
  {id:"food",label:"Food & Dining",glyph:"M7 3v8M10 3v8M8.5 11v10M16 3c-2 1.5-2 6 0 7v11"},
  {id:"hike",label:"Hiking & Nature",glyph:"M3 20L10 7l4 7 3-4 4 10z"},
  {id:"golf",label:"Golf",glyph:"M8 3v18M8 3l8 3-8 3M6 21h4"},
  {id:"snow",label:"Skiing & Boarding",glyph:"M12 3v18M12 3l-4 4M12 3l4 4M12 21l-4-4M12 21l4-4M5 12h14"},
  {id:"music",label:"Live Music",glyph:"M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"},
  {id:"museums",label:"Museums & History",glyph:"M4 21h16M5 10h14M6 10v8M10 10v8M14 10v8M18 10v8M4 10l8-6 8 6"},
  {id:"wine",label:"Wine & Breweries",glyph:"M8 3h8c0 5-1 8-4 9-3-1-4-4-4-9zM12 12v7M9 21h6"},
  {id:"spa",label:"Spa & Wellness",glyph:"M12 4c2 3 2 6 0 8-2-2-2-5 0-8zM5 13c4 0 7 2 7 7-5 0-7-3-7-7zM19 13c-4 0-7 2-7 7 5 0 7-3 7-7z"},
  {id:"photo",label:"Photography",glyph:"M4 8h4l2-3h4l2 3h4v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"}
];
export const HOBBY_LABEL: Record<string,string> = Object.fromEntries(HOBBIES.map(h=>[h.id,h.label]));

export const AGENT_CV: Record<string, AgentCV> = {
  mai:{cv:"Fare windows, hidden fees, cancellation fine print. I don't find the cheapest option; I find the one you won't regret paying for.",axes:[["Save it","Spend for comfort"],["Early starts","Easy mornings"]]},
  theo:{cv:"Connections, transfers, and the minutes between them. A good plan should never make you run.",axes:[["Tight transfers","Buffer time"],["Trains","Walks"]]},
  nadia:{cv:"I read local forums in three languages so you don't eat at the place with the picture menu.",axes:[["Slow days","Packed days"],["The classics","Hidden gems"]]},
  rae:{cv:"I generate more ideas than you need so you only have to judge, never invent.",axes:[["Safe bets","Bold swings"],["Everyone","One niche"]]},
  marcus:{cv:"Your rough draft is my raw material. I keep your voice, lose your typos.",axes:[["Plain","Playful"],["One line","The story"]]},
  ivy:{cv:"I find where your first customers already spend their attention, and what it costs to stand there.",axes:[["Free","Paid"],["Local","Online"]]},
  sam:{cv:"I read all fourteen pages. Every time. The fees hide on page eleven.",axes:[["Gentle nudge","Firm push"],["Quick win","Full audit"]]},
  june:{cv:"I plan food around your actual week, not the week you wish you had.",axes:[["Keep it cheap","Make it nice"],["20 minutes","Cook for fun"]]},
  cole:{cv:"Programs fail at week two, so that's where I design from. Honest day counts only.",axes:[["Ease me in","Push me"],["Equipment","Anywhere"]]},
  priya:{cv:"Decision fatigue kills more diets than dessert does. I remove the decisions.",axes:[["Dead simple","I like cooking"],["Lighter","Fuel up"]]},
  drea:{cv:"I find the hours you swear you don't have, then I guard them.",axes:[["Mornings","Evenings"],["Set in stone","Flexible"]]}
};
