/**
 * Roman Atlas illustration catalog. The guide and the optional map search
 * share this file. The map still renders without it. Each row contains:
 * image filename without .webp, display name, suggested use, search phrases.
 *
 * To add artwork, put my-hall.webp in art/ and add one row starting with
 * 'my-hall'. Use the same key in analogies and a sound group. The key
 * survives a display-name change and is used in exported artwork paths.
 * Update collection.html and the count checks when adding an illustration.
 * Several buildings can share keywords. No network or search service runs.
 */
/** @typedef {{seed:number, pitch:number, brightness:number, density:number, room:number, decay:number}} AtlasSeed */
/** @typedef {{id:string, name:string, purpose:string, family:string, keywords:string, sound:string, idea:string, tags:readonly string[], example:string, search:string, seedParams:AtlasSeed}} AtlasArt */
/** @typedef {{entry?:AtlasArt, id?:string, name?:string, label?:string, text?:string, group?:string, keywords?:string}} AtlasSearchRecord */
/** @typedef {AtlasSearchRecord & {score:number, tag:string, full?:boolean}} AtlasSearchHit */
/** @typedef {(query:string) => AtlasSearchHit[]} AtlasSearch */
/** @typedef {{choices:Map<object,{points:number,tag:string}>,token:string}} AtlasSearchTerm */
/** @typedef {{phrase:string,terms:string[]}} AtlasQuery */
(function (root) {
  "use strict";
  const records = [
    [
      "observatory",
      "The Observatory",
      "Find a lost project or spot a pattern in old records.",
      "search find discovery research investigate remember recall stars telescope archive navigation",
    ],
    [
      "forum",
      "The Forum",
      "Bring several teams together to discuss a shared plan.",
      "discussion discuss decision making meeting debate conversation group community assembly hub planning forums",
    ],
    [
      "forum-orators",
      "The Orators’ Forum",
      "Hear competing proposals before choosing a direction.",
      "discussion discuss decision making debate conversation public speaking speech proposal review vote forums meeting",
    ],
    [
      "forum-civic",
      "The Civic Forum",
      "Gather public feedback on a decision that affects everyone.",
      "discussion discuss decision making law policy council community town square consensus consultation forums meeting",
    ],
    [
      "senate",
      "The Senate",
      "Agree on a rule, approve a change or settle a disputed question.",
      "laws law legislation legal policy governance council vote voting decision making rules discussion charter approval",
    ],
    [
      "mint",
      "The Imperial Mint",
      "Count the cost, set a budget or verify what a result is worth.",
      "money budget finance accounting financial funds audit cost payment revenue coins silver gold treasury pricing checks verify",
    ],
    [
      "academy",
      "The Academy",
      "Teach a skill or explain a lesson learned from an experiment.",
      "education school training learn lesson knowledge research test drawing plans",
    ],
    [
      "bell",
      "The Signal Tower",
      "Notify someone when work finishes or needs attention.",
      "alert bell ring sound signal reminder monitor alarm status notification results",
    ],
    [
      "dispatch",
      "The Dispatch House",
      "Capture a message and send it to the right person or project.",
      "inbox mail note email delivery communication later idea reminder handoff",
    ],
    [
      "gates",
      "The Paired Gates",
      "Check two paths before letting work go through.",
      "gate checks approval verification validation access entry comparison security deployment",
    ],
    [
      "harbor",
      "Pilot Harbor",
      "Set up a workspace or prepare a new arrival for departure.",
      "port ship dock arrival launch shipping setup onboarding travel voyage transport",
    ],
    [
      "mosaic",
      "The Mosaic Studio",
      "Compare changes or combine small parts into a whole.",
      "diff design art visual review changes comparison pieces integration summary",
    ],
    [
      "shipyards",
      "The Twin Shipyards",
      "Build two versions in parallel while keeping them separate.",
      "construction boat ships isolation branches copies worktrees parallel tasks build engineering",
    ],
    [
      "way-station",
      "The Way Station",
      "Leave a checkpoint and resume after an interruption.",
      "pause save restore progress checkpoint break return resume context interruption lodging inn",
    ],
    [
      "workshop",
      "The Model Workshop",
      "Try the smallest working example before building at full scale.",
      "prototype maker sample experiment demo model craft repair development example",
    ],
    [
      "farmhouse",
      "The Farmstead",
      "Meet the people supplying a project and agree on the work.",
      "farm farmer farming village peasant rural cottage household supplier contract agriculture orchard",
    ],
    [
      "wheat",
      "The Wheat Fields",
      "Grow a resource or estimate the yield of a season.",
      "food field fields grain crops cereal farm farming harvest agriculture production supply capacity",
    ],
    [
      "mill",
      "The Watermill",
      "Turn raw material into a useful product, one batch at a time.",
      "water mill processing conversion transformation automation power production grain flour factory",
    ],
    [
      "granary",
      "The Granary",
      "Keep a reserve and track how much is available.",
      "warehouse inventory store stock backup storage grain harvest reserve cache supplies capacity",
    ],
    [
      "market",
      "The Quayside Market",
      "Trade finished goods or bring buyers and sellers together.",
      "commerce exchange sales trade shop business prices cost money food distribution customers delivery",
    ],
    [
      "aqueduct",
      "The Aqueduct",
      "Carry a resource across a gap or link two systems.",
      "water bridge canal infrastructure supply pipeline transport connection flow distribution integration",
    ],
    [
      "lighthouse",
      "The Lighthouse",
      "Guide travelers to a destination or warn of a hazard.",
      "navigation safety signal warning beacon light sea ships coast direction guide risk",
    ],
    // Memory
    [
      "great-library",
      "The Great Library",
      "Find the handbook, a worked example or the policy everyone uses.",
      "documentation reference skills shared knowledge docs",
      "Memory",
    ],
    [
      "archives",
      "The Imperial Archives",
      "Recover the exact change, author and date from an old journal entry.",
      "records logs history remember what happened audit",
      "Memory",
    ],
    [
      "private-library",
      "The Private Library",
      "Keep personal reading notes and observations close at hand.",
      "notebook personal knowledge",
      "Memory",
    ],
    [
      "scrolls",
      "The Scroll Repository",
      "Look up the original specification behind a summary.",
      "source documents research papers",
      "Memory",
    ],
    [
      "scribes",
      "The Scribes' Workshop",
      "Record a conversation while everyone still remembers the details.",
      "notes minutes writing capture",
      "Memory",
    ],
    [
      "copyists",
      "The Copyists' Hall",
      "Give every team the same verified copy of a document.",
      "replication synchronization backup sync",
      "Memory",
    ],
    [
      "bookseller",
      "The Bookseller",
      "Publish a guide where another team can find it.",
      "distribution share discover",
      "Memory",
    ],
    [
      "map-room",
      "The Map Room",
      "Show how projects, people and services fit together.",
      "landscape overview architecture strategy",
      "Memory",
    ],
    [
      "inscriptions",
      "The Inscription Wall",
      "Record the commitments that future changes must honor.",
      "permanent rules policy",
      "Memory",
    ],
    [
      "ancestors",
      "The Hall of Ancestors",
      "Trace a practice back to the people who first tried it.",
      "legacy lessons memory tradition",
      "Memory",
    ],
    // Investigation
    [
      "proving-ground",
      "The Proving Ground",
      "Repeat the same experiment after a change and compare the result.",
      "test hypothesis reproduce verify bug",
      "Investigation",
    ],
    [
      "survey",
      "The Surveyors' Camp",
      "Estimate the size of unfamiliar work before committing to a date.",
      "scope exploration research",
      "Investigation",
    ],
    [
      "excavation",
      "The Excavation",
      "Dig through old code to find where a behavior began.",
      "root cause history archaeology investigate",
      "Investigation",
    ],
    [
      "measures",
      "The Weights and Measures House",
      "Agree on a common unit before comparing two results.",
      "standards benchmark calibration accuracy",
      "Investigation",
    ],
    [
      "water-clock",
      "The Water Clock",
      "Measure how long a request waits before work begins.",
      "latency time duration performance",
      "Investigation",
    ],
    [
      "sundial",
      "The Sundial Court",
      "Find the hours when demand rises and falls.",
      "schedule time cycles patterns",
      "Investigation",
    ],
    [
      "portico",
      "The Scholars' Portico",
      "Invite colleagues to question the assumptions behind a theory.",
      "peer review research discussion",
      "Investigation",
    ],
    [
      "demonstration",
      "The Demonstration Court",
      "Run a small experiment in front of the people who will use it.",
      "demo proof explain",
      "Investigation",
    ],
    [
      "specimens",
      "The Specimen Collection",
      "Keep real examples of unusual inputs beside the usual ones.",
      "samples data edge cases fixtures",
      "Investigation",
    ],
    [
      "astronomer",
      "The Astronomer's Courtyard",
      "Use observations collected over time to forecast what comes next.",
      "predictions long term trends",
      "Investigation",
    ],
    // Decisions
    [
      "tribunal",
      "The Tribunal",
      "Hear conflicting evidence before choosing an explanation.",
      "judge review dispute",
      "Decisions",
    ],
    [
      "basilica",
      "The Civil Basilica",
      "Settle a disagreement between two groups with different obligations.",
      "arbitration court conflict",
      "Decisions",
    ],
    [
      "voting",
      "The Voting Enclosure",
      "Let each participant choose among the proposals.",
      "vote poll alternatives",
      "Decisions",
    ],
    [
      "governor",
      "The Governor's Palace",
      "Identify the person accountable for the outcome.",
      "owner authority leadership executive",
      "Decisions",
    ],
    [
      "magistrate",
      "The Magistrate's Office",
      "Explain how a general rule applies to one difficult case.",
      "compliance interpretation law",
      "Decisions",
    ],
    [
      "treaty",
      "The Treaty Pavilion",
      "Spell out what each team promises to the other.",
      "contract agreement api interface",
      "Decisions",
    ],
    [
      "petitions",
      "The Petition Office",
      "Receive feature requests and complaints from the people affected.",
      "intake feedback requests",
      "Decisions",
    ],
    [
      "census",
      "The Census House",
      "Count the people, devices or services that actually exist.",
      "inventory discovery assets",
      "Decisions",
    ],
    [
      "decree",
      "The Public Decree Board",
      "Announce a new rule and the day it takes effect.",
      "publication policy news announcement",
      "Decisions",
    ],
    [
      "boundary",
      "The Boundary Stones",
      "Mark where one team's responsibility ends and the next begins.",
      "ownership scope jurisdiction",
      "Decisions",
    ],
    // Principles
    [
      "principles",
      "The Temple of First Principles",
      "Name the assumptions on which the whole design rests.",
      "foundation beliefs values mission",
      "Principles",
    ],
    [
      "sanctuary",
      "The Sanctuary",
      "Protect a person, idea or resource from outside pressure.",
      "safety refuge",
      "Principles",
    ],
    [
      "vesta",
      "The Temple of Vesta",
      "Keep one essential service running through every change.",
      "continuity always available flame uptime",
      "Principles",
    ],
    [
      "minerva",
      "The Temple of Minerva",
      "Make room for judgment and craftsmanship in a design.",
      "wisdom quality",
      "Principles",
    ],
    [
      "concord",
      "The Temple of Concord",
      "Find the principle on which both sides agree.",
      "consensus reconciliation",
      "Principles",
    ],
    [
      "oracle",
      "The Oracle",
      "Show a prediction whose accuracy is still uncertain.",
      "forecast advice AI",
      "Principles",
    ],
    [
      "grove",
      "The Sacred Grove",
      "Step away from a discussion to think independently.",
      "reflection quiet",
      "Principles",
    ],
    [
      "church",
      "The Christian Basilica",
      "Gather a community around a shared mission.",
      "church faith values",
      "Principles",
    ],
    [
      "monastery",
      "The Monastery",
      "Preserve knowledge through patient study and practice.",
      "focus learning discipline",
      "Principles",
    ],
    [
      "baptistery",
      "The Baptistery",
      "Mark the moment a newcomer becomes a member.",
      "onboarding transition initiation",
      "Principles",
    ],
    // Personal spaces
    [
      "garden",
      "The Quiet Garden",
      "Protect an hour for one difficult task without interruptions.",
      "focus concentration attention deep work",
      "Personal spaces",
    ],
    [
      "study",
      "The Private Study",
      "Work through a question alone before sharing a draft.",
      "thinking writing personal space",
      "Personal spaces",
    ],
    [
      "villa",
      "The Roman Villa",
      "Arrange your tools and settings once, then return to a familiar workspace.",
      "home environment preferences profile",
      "Personal spaces",
    ],
    [
      "apartments",
      "The Apartment Block",
      "Give each tenant a private space on shared infrastructure.",
      "multitenant users isolation",
      "Personal spaces",
    ],
    [
      "baths",
      "The Public Baths",
      "Take a break after a stretch of demanding work.",
      "rest recovery energy recharge",
      "Personal spaces",
    ],
    [
      "healing",
      "The Healing Sanctuary",
      "Give someone room to recover after a difficult experience.",
      "rest recuperation support",
      "Personal spaces",
    ],
    [
      "physician",
      "The Physician's House",
      "Find the cause of a problem before proposing a remedy.",
      "diagnose troubleshooting symptoms",
      "Personal spaces",
    ],
    [
      "hospital",
      "The Hospital",
      "Bring a badly damaged service back to health.",
      "recovery repair emergency",
      "Personal spaces",
    ],
    [
      "guest",
      "The Guest House",
      "Offer a temporary environment to a visitor or a new contributor.",
      "onboarding sandbox trial",
      "Personal spaces",
    ],
    [
      "dining",
      "The Dining Courtyard",
      "Let people meet outside the structure of a formal meeting.",
      "informal social team lunch",
      "Personal spaces",
    ],
    // Storytelling
    [
      "theater",
      "The Roman Theater",
      "Present an idea through the experience of one person.",
      "theatre storytelling presentation",
      "Storytelling",
    ],
    [
      "amphitheater",
      "The Amphitheater",
      "Watch two solutions face the same challenge in public.",
      "contest comparison competition arena",
      "Storytelling",
    ],
    [
      "odeon",
      "The Odeon",
      "Bring a small audience together to listen closely.",
      "concert intimate presentation",
      "Storytelling",
    ],
    [
      "school",
      "The Schoolhouse",
      "Teach the foundations to someone starting from scratch.",
      "beginner instruction training",
      "Storytelling",
    ],
    [
      "rhetoric",
      "The Rhetoric School",
      "Practice defending a proposal under questioning.",
      "persuasion communication argument",
      "Storytelling",
    ],
    [
      "actors",
      "The Actors' School",
      "Rehearse a difficult conversation by switching roles.",
      "role play simulation empathy",
      "Storytelling",
    ],
    [
      "stage",
      "The Rehearsal Stage",
      "Run through a presentation before the audience arrives.",
      "dry run staging demo",
      "Storytelling",
    ],
    [
      "sculpture",
      "The Sculpture Studio",
      "Turn a rough idea into something people can examine.",
      "art tangible form design",
      "Storytelling",
    ],
    [
      "fresco",
      "The Fresco Workshop",
      "Illustrate a complicated relationship so readers can see it at a glance.",
      "visual explanation illustration art",
      "Storytelling",
    ],
    [
      "circus",
      "The Chariot Circus",
      "Compare how quickly different approaches reach the same goal.",
      "race speed performance benchmark",
      "Storytelling",
    ],
    // Resources
    [
      "quarry",
      "The Marble Quarry",
      "Extract useful pieces from a large unstructured source.",
      "raw material extraction data mining",
      "Resources",
    ],
    [
      "iron",
      "The Iron Mine",
      "Find the essential resource that takes the most work to obtain.",
      "scarcity sourcing",
      "Resources",
    ],
    [
      "gold",
      "The Gold Mine",
      "Point out a discovery valuable enough to change the plan.",
      "opportunity value insight",
      "Resources",
    ],
    [
      "salt",
      "The Salt Works",
      "Identify the inexpensive input everyone relies on.",
      "dependency essential supply",
      "Resources",
    ],
    [
      "timber",
      "The Timber Camp",
      "Collect the basic materials needed before construction can begin.",
      "wood preparation",
      "Resources",
    ],
    [
      "vineyard",
      "The Vineyard",
      "Invest today in a return that will take several seasons.",
      "long term investment growth",
      "Resources",
    ],
    [
      "olive",
      "The Olive Grove",
      "Keep a mature resource productive year after year.",
      "recurring revenue maintenance",
      "Resources",
    ],
    [
      "pasture",
      "The Sheep Pasture",
      "Show how quickly a supply can replenish itself.",
      "renewable capacity wool",
      "Resources",
    ],
    [
      "fishing",
      "The Fishing Village",
      "Collect useful observations from an unpredictable environment.",
      "gathering data sampling",
      "Resources",
    ],
    [
      "bees",
      "The Beekeepers' Garden",
      "Combine hundreds of small contributions into one result.",
      "honey collective collaboration distributed",
      "Resources",
    ],
    // Workshops
    [
      "forge",
      "The Blacksmith's Forge",
      "Build the tools other people will use to do their work.",
      "tooling engineering developer tools",
      "Workshops",
    ],
    [
      "foundry",
      "The Foundry",
      "Turn raw inputs into parts that many projects can reuse.",
      "components modules libraries",
      "Workshops",
    ],
    [
      "glassworks",
      "The Glassworks",
      "Keep a delicate process within its operating limits.",
      "precision quality control",
      "Workshops",
    ],
    [
      "kiln",
      "The Pottery Kiln",
      "Process a batch of similar jobs in one run.",
      "batch build jobs queue",
      "Workshops",
    ],
    [
      "carpenter",
      "The Carpenter's Workshop",
      "Assemble a working product from prepared components.",
      "integration join assembly",
      "Workshops",
    ],
    [
      "mason",
      "The Stonemason's Yard",
      "Refine two components until their edges fit exactly.",
      "craft precision interface",
      "Workshops",
    ],
    [
      "textile",
      "The Textile Workshop",
      "Weave separate contributions into a coherent whole.",
      "combine threads merge",
      "Workshops",
    ],
    [
      "fuller",
      "The Fuller's Workshop",
      "Clean and normalize inconsistent records before using them.",
      "laundry data cleaning format",
      "Workshops",
    ],
    [
      "bakery",
      "The Bakery",
      "Deliver a consistent product from a repeatable recipe.",
      "automation reproducible production",
      "Workshops",
    ],
    [
      "press",
      "The Olive Press",
      "Condense many pages into the handful of facts that matter.",
      "summarize compress extract",
      "Workshops",
    ],
    // Trade
    [
      "treasury",
      "The Treasury",
      "Show how much funding is still available for future work.",
      "budget money finance reserves",
      "Trade",
    ],
    [
      "banker",
      "The Banker's Table",
      "Track payments and balances between accounts.",
      "bank transaction money",
      "Trade",
    ],
    [
      "tax",
      "The Tax Office",
      "Make recurring costs visible before committing the remaining budget.",
      "overhead expense fees",
      "Trade",
    ],
    [
      "auction",
      "The Auction House",
      "Allocate limited resources among competing requests.",
      "bids priorities bidding",
      "Trade",
    ],
    [
      "guild",
      "The Merchant Guild",
      "Bring practitioners together around their shared interests.",
      "community professional organization",
      "Trade",
    ],
    [
      "bazaar",
      "The Covered Market",
      "Browse a catalog of available tools or services.",
      "marketplace directory selection",
      "Trade",
    ],
    [
      "customs",
      "The Customs House",
      "Inspect what enters or leaves an organization.",
      "border validation external import",
      "Trade",
    ],
    [
      "counting",
      "The Counting House",
      "Reconcile the totals in two independent ledgers.",
      "accounting finance audit",
      "Trade",
    ],
    [
      "exchange",
      "The Exchange",
      "Convert data from one representation to another.",
      "currency format adapter transform",
      "Trade",
    ],
    [
      "warehouse",
      "The Merchant Warehouse",
      "Store finished products until the customer is ready.",
      "inventory artifacts delivery",
      "Trade",
    ],
    // Water systems
    [
      "distribution",
      "The Water Distribution Tower",
      "Send one incoming stream to several destinations.",
      "routing fan out publish subscribe dispatch",
      "Water systems",
    ],
    [
      "spring",
      "The Mountain Spring",
      "Trace a reported number to its original source.",
      "source of truth origin data",
      "Water systems",
    ],
    [
      "fountain",
      "The Public Fountain",
      "Offer a service anyone can use directly.",
      "public endpoint API access",
      "Water systems",
    ],
    [
      "well",
      "The Private Well",
      "Keep an independent local supply when the network is unavailable.",
      "offline local source",
      "Water systems",
    ],
    [
      "reservoir",
      "The Reservoir",
      "Hold spare capacity for the busy hours.",
      "buffer scale peak demand",
      "Water systems",
    ],
    [
      "cistern",
      "The Underground Cistern",
      "Keep a protected copy of something you cannot afford to lose.",
      "backup recovery",
      "Water systems",
    ],
    [
      "irrigation",
      "The Irrigation Channels",
      "Route different amounts of a resource to different destinations.",
      "selective allocation network",
      "Water systems",
    ],
    [
      "dam",
      "The Dam",
      "Control the rate at which work enters a busy system.",
      "throughput pressure throttling",
      "Water systems",
    ],
    [
      "sewer",
      "The Sewer System",
      "Remove expired data and other unwanted byproducts.",
      "cleanup garbage obsolete deletion",
      "Water systems",
    ],
    [
      "hypocaust",
      "The Hypocaust",
      "Reveal the hidden infrastructure that keeps an experience comfortable.",
      "heating platform invisible support",
      "Water systems",
    ],
    // Messages
    [
      "relay",
      "The Messenger Relay",
      "Trace a message through a chain of intermediaries.",
      "communications network hops handoff",
      "Messages",
    ],
    [
      "courier",
      "The Courier Stables",
      "Keep enough capacity available for urgent deliveries.",
      "message priority dispatch",
      "Messages",
    ],
    [
      "beacons",
      "The Beacon Chain",
      "Pass an alert across an entire region.",
      "notifications propagation broadcast",
      "Messages",
    ],
    [
      "crier",
      "The Town Crier's Platform",
      "Give everyone the same announcement at the same moment.",
      "public release announcement",
      "Messages",
    ],
    [
      "letters",
      "The Correspondence Room",
      "Keep incoming and outgoing messages together by conversation.",
      "mail inbox threads",
      "Messages",
    ],
    [
      "sealed-letter",
      "The Sealed Letter Office",
      "Share a confidential message with its intended recipient.",
      "privacy confidential secure",
      "Messages",
    ],
    [
      "translator",
      "The Translators' Hall",
      "Help groups using different terms understand one another.",
      "language interoperability localization",
      "Messages",
    ],
    [
      "notices",
      "The Notice Wall",
      "Show recent changes and current service status.",
      "updates changelog bulletin board",
      "Messages",
    ],
    [
      "sorting",
      "The Message Sorting Yard",
      "Direct each request to the right queue.",
      "router triage dispatch messages",
      "Messages",
    ],
    [
      "embassy",
      "The Diplomatic Residence",
      "Maintain a channel to a partner outside your organization.",
      "external stakeholder relationship",
      "Messages",
    ],
    // Ports and ships
    [
      "port",
      "The Great Commercial Port",
      "Connect an organization with many outside providers.",
      "external integration trade hub",
      "Ports and ships",
    ],
    [
      "navy",
      "The Naval Harbor",
      "Keep a fleet ready for a coordinated operation.",
      "deployment preparedness",
      "Ports and ships",
    ],
    [
      "river",
      "The River Port",
      "Connect a local operation to a larger distribution network.",
      "regional logistics",
      "Ports and ships",
    ],
    [
      "ferry",
      "The Ferry Landing",
      "Get across a gap while a permanent connection is unavailable.",
      "temporary workaround transport",
      "Ports and ships",
    ],
    [
      "cargo",
      "The Cargo Crane",
      "Move a dataset too large for the ordinary delivery process.",
      "bulk transfer migration",
      "Ports and ships",
    ],
    [
      "dock",
      "The Repair Dock",
      "Take one component offline for planned maintenance.",
      "service update downtime",
      "Ports and ships",
    ],
    [
      "breakwater",
      "The Breakwater",
      "Absorb an external disturbance before it reaches the core system.",
      "protection resilience",
      "Ports and ships",
    ],
    [
      "pier",
      "The Fishing Pier",
      "Create a small connection to a specialized outside source.",
      "endpoint adapter",
      "Ports and ships",
    ],
    [
      "sails",
      "The Sailmakers' Yard",
      "Prepare the equipment an expedition will need before departure.",
      "preparation supply",
      "Ports and ships",
    ],
    [
      "harbor-master",
      "The Harbor Master's Office",
      "Coordinate arrivals and departures when only a few berths are available.",
      "scheduling traffic concurrency",
      "Ports and ships",
    ],
    // Construction
    [
      "unfinished-bridge",
      "The Unfinished Bridge",
      "Show exactly which missing connection prevents the next release.",
      "blocked waiting for another team integration dependency",
      "Construction",
    ],
    [
      "foundation",
      "The Foundation Site",
      "Explain the essential work that happens before a visible result appears.",
      "initial setup preparation",
      "Construction",
    ],
    [
      "crane",
      "The Construction Crane",
      "Identify the work that needs extra people or specialized equipment.",
      "heavy lift ambitious project",
      "Construction",
    ],
    [
      "scaffolding",
      "The Scaffolding",
      "Show where a working system is being extended in place.",
      "development construction temporary",
      "Construction",
    ],
    [
      "engineers",
      "The Engineers' Post",
      "Inspect infrastructure and schedule repairs before it fails.",
      "preventive maintenance reliability",
      "Construction",
    ],
    [
      "repair",
      "The Repair Workshop",
      "Repair a specific fault in a component people already use.",
      "fix bug defects",
      "Construction",
    ],
    [
      "demolition",
      "The Demolition Site",
      "Remove obsolete behavior and the code that supports it.",
      "retire decommission delete",
      "Construction",
    ],
    [
      "restoration",
      "The Restoration Project",
      "Replace old parts gradually while preserving what still works.",
      "legacy modernization technical debt",
      "Construction",
    ],
    [
      "abandoned",
      "The Abandoned Construction Site",
      "Show where work stopped and who would need to restart it.",
      "stalled unfinished abandoned project",
      "Construction",
    ],
    [
      "fire-brigade",
      "The Fire Brigade Barracks",
      "Find the people responsible for responding when something goes wrong.",
      "incident emergency on call operations",
      "Construction",
    ],
    // Defenses
    [
      "fortress",
      "The Fortress",
      "Identify the component the rest of the system must be able to rely on.",
      "resilience critical protection",
      "Defenses",
    ],
    [
      "headquarters",
      "The Legionary Headquarters",
      "Coordinate the work of several teams from one place.",
      "command center control strategy",
      "Defenses",
    ],
    [
      "barracks",
      "The Barracks",
      "See which people or agents are available for an assignment.",
      "staffing workers pool",
      "Defenses",
    ],
    [
      "training",
      "The Military Training Ground",
      "Practice a difficult situation under controlled conditions.",
      "drill readiness simulation",
      "Defenses",
    ],
    [
      "armory",
      "The Armory",
      "Keep specialized tools ready for immediate use.",
      "equipment toolkit",
      "Defenses",
    ],
    [
      "cavalry-stables",
      "The Cavalry Stables",
      "Maintain a team that can respond at short notice.",
      "rapid response reserve",
      "Defenses",
    ],
    [
      "watchtower",
      "The Frontier Watchtower",
      "Detect approaching problems as early as possible.",
      "monitor warning edge",
      "Defenses",
    ],
    [
      "border",
      "The Border Fort",
      "Control which interactions are allowed across a boundary.",
      "policy access external",
      "Defenses",
    ],
    [
      "depot",
      "The Fortified Supply Depot",
      "Protect the reserves that allow an operation to continue.",
      "stock dependencies essential",
      "Defenses",
    ],
    [
      "camp",
      "The Temporary Marching Camp",
      "Set up a temporary workspace while exploring an unfamiliar project.",
      "environment base sandbox",
      "Defenses",
    ],
    // Monuments
    [
      "imperial-capital",
      "The Imperial Capital",
      "Place the main subject of a large presentation at its center.",
      "central topic city strategy",
      "Monuments",
    ],
    [
      "pantheon",
      "The Pantheon",
      "Bring several different disciplines together under one roof.",
      "cross functional synthesis",
      "Monuments",
    ],
    [
      "palace",
      "The Imperial Palace",
      "Show where strategic direction and authority reside.",
      "leadership headquarters",
      "Monuments",
    ],
    [
      "colosseum",
      "The Colosseum",
      "Point out the biggest publicly visible challenge on the map.",
      "competition arena centerpiece",
      "Monuments",
    ],
    [
      "great-baths",
      "The Great Baths",
      "Explain how several systems combine into a single public service.",
      "shared infrastructure integration",
      "Monuments",
    ],
    [
      "arch",
      "The Triumphal Arch",
      "Celebrate a major release or the completion of a long journey.",
      "achievement launch milestone success",
      "Monuments",
    ],
    [
      "column",
      "The Victory Column",
      "Tell the story of a campaign through its successive accomplishments.",
      "history timeline achievements",
      "Monuments",
    ],
    [
      "mausoleum",
      "The Mausoleum",
      "Remember a retired project and what it taught the team.",
      "legacy completion memorial",
      "Monuments",
    ],
    [
      "cathedral",
      "The Great Cathedral",
      "Show a long undertaking that outlasts its original contributors.",
      "vision multigenerational mission",
      "Monuments",
    ],
    [
      "planned-city",
      "The Planned City",
      "Describe how an organization or architecture could look in the future.",
      "target future state roadmap",
      "Monuments",
    ],
    // Working groups
    [
      "expedition",
      "The Expedition Party",
      "Send a small team to explore a problem nobody understands yet.",
      "investigate research discovery",
      "Working groups",
    ],
    [
      "surveyors",
      "The Surveyors",
      "Measure the distance between the current and desired state.",
      "assessment baseline evidence",
      "Working groups",
    ],
    [
      "scholars",
      "The Scholars",
      "Ask specialists to interpret difficult evidence together.",
      "experts analysis research",
      "Working groups",
    ],
    [
      "architects",
      "The Architects",
      "Decide how the parts of a future system will fit together.",
      "planning structure architecture",
      "Working groups",
    ],
    [
      "builders",
      "The Builders",
      "Turn an approved design into something people can use.",
      "implementation delivery developers",
      "Working groups",
    ],
    [
      "caravan",
      "The Merchants' Caravan",
      "Follow a delivery as it moves between locations.",
      "transport migration transfer",
      "Working groups",
    ],
    [
      "pilgrims",
      "The Pilgrims",
      "Show the people traveling toward a shared long-term goal.",
      "commitment mission purpose",
      "Working groups",
    ],
    [
      "messengers",
      "The Messengers",
      "Mark information that has left its source but has yet to arrive.",
      "in transit delivery communication",
      "Working groups",
    ],
    [
      "delegation",
      "The Delegation",
      "Let a small group speak for a larger community.",
      "representatives negotiation",
      "Working groups",
    ],
    [
      "crowd",
      "The Waiting Crowd",
      "Reveal how much demand has accumulated behind a delay.",
      "customers queue backlog",
      "Working groups",
    ],
    // Field forces
    [
      "legion",
      "The Marching Legion",
      "Show the main effort advancing toward a common objective.",
      "agents coordination progress",
      "Field forces",
    ],
    [
      "testudo",
      "The Testudo Formation",
      "Protect the whole group by coordinating individual defenses.",
      "shields protection resilience",
      "Field forces",
    ],
    [
      "line",
      "The Defensive Line",
      "Set a limit beyond which a problem must not spread.",
      "containment boundary",
      "Field forces",
    ],
    [
      "cavalry",
      "The Cavalry Detachment",
      "Send a small team to handle an urgent situation quickly.",
      "rapid response emergency",
      "Field forces",
    ],
    [
      "scouts",
      "The Scouts",
      "Check the route before committing everyone to it.",
      "discovery exploration investigation",
      "Field forces",
    ],
    [
      "reserve",
      "The Reserve Cohort",
      "Hold some capacity back in case the plan changes.",
      "backup spare resources",
      "Field forces",
    ],
    [
      "military-engineers",
      "The Military Engineers",
      "Remove an obstacle so the rest of the team can advance.",
      "access unblock support",
      "Field forces",
    ],
    [
      "siege-engineers",
      "The Siege Engineers",
      "Concentrate sustained effort on one stubborn obstacle.",
      "difficult problem persistence",
      "Field forces",
    ],
    [
      "supply-train",
      "The Supply Train",
      "Show what has to arrive regularly for the work to continue.",
      "supplies dependencies logistics",
      "Field forces",
    ],
    [
      "return",
      "The Returning Legion",
      "Bring the results of a completed expedition home to share.",
      "handoff completion report",
      "Field forces",
    ],
    // Terrain
    [
      "pass",
      "The Mountain Pass",
      "Identify the one difficult step every viable route shares.",
      "bottleneck constraint critical path",
      "Terrain",
    ],
    [
      "mountains",
      "The Impassable Mountains",
      "Show a hard limit that rules out a direction entirely.",
      "constraint limitation impossible",
      "Terrain",
    ],
    [
      "forest",
      "The Dense Forest",
      "Mark an area where complexity hides the right path.",
      "confusion unknown navigation",
      "Terrain",
    ],
    [
      "marsh",
      "The Marshland",
      "Explain why a small change takes so much effort.",
      "technical debt friction legacy slow",
      "Terrain",
    ],
    [
      "desert",
      "The Desert",
      "Identify a stretch where people lack information or support.",
      "scarcity shortage",
      "Terrain",
    ],
    [
      "gorge",
      "The River Gorge",
      "Show the gap separating two related systems.",
      "division disconnected",
      "Terrain",
    ],
    [
      "flood",
      "The Flooded Road",
      "Mark a temporary disruption to an established process.",
      "incident outage disruption",
      "Terrain",
    ],
    [
      "volcano",
      "The Active Volcano",
      "Flag a known risk that could suddenly affect an entire region.",
      "danger risk instability",
      "Terrain",
    ],
    [
      "storm",
      "The Storm at Sea",
      "Show external conditions the team cannot control.",
      "uncertainty external risk",
      "Terrain",
    ],
    [
      "island",
      "The Island",
      "Identify a team or body of knowledge cut off from the rest.",
      "isolation silo offline",
      "Terrain",
    ],
    // Crossings
    [
      "fork",
      "The Fork in the Road",
      "Choose between two approaches with different consequences.",
      "decision choice alternatives",
      "Crossings",
    ],
    [
      "stone-bridge",
      "The Stone Bridge",
      "Connect two systems with a dependable long-term integration.",
      "stable link",
      "Crossings",
    ],
    [
      "wood-bridge",
      "The Wooden Bridge",
      "Make a lightweight connection that can be replaced later.",
      "temporary integration",
      "Crossings",
    ],
    [
      "pontoon",
      "The Pontoon Bridge",
      "Improvise a crossing with the resources already available.",
      "emergency workaround",
      "Crossings",
    ],
    [
      "collapsed",
      "The Collapsed Bridge",
      "Show where an established dependency has failed.",
      "broken integration outage",
      "Crossings",
    ],
    [
      "crossroads",
      "The Crossroads",
      "Bring independent concerns together at one decision point.",
      "junction priorities",
      "Crossings",
    ],
    [
      "merge",
      "The Merging Roads",
      "Combine two independent efforts into a shared result.",
      "converge combine",
      "Crossings",
    ],
    [
      "bypass",
      "The Bypass",
      "Avoid a known problem while a permanent fix is in progress.",
      "workaround detour",
      "Crossings",
    ],
    [
      "switchback",
      "The Winding Mountain Road",
      "Divide a difficult climb into achievable stages.",
      "incremental progress",
      "Crossings",
    ],
    [
      "loop",
      "The Circular Road",
      "Repeat an experiment and feed the result into the next round.",
      "feedback cycle iteration recurring",
      "Crossings",
    ],
    // Status markers
    [
      "standard",
      "The Planted Roman Standard",
      "Show where the team is working right now.",
      "focus current location you are here",
      "Status markers",
    ],
    [
      "construction",
      "Construction Scaffolding",
      "Mark an existing place as work in progress.",
      "building active development",
      "Status markers",
    ],
    [
      "wreath",
      "The Laurel Wreath",
      "Mark an achievement that has been independently verified.",
      "finished done success",
      "Status markers",
    ],
    [
      "seal",
      "The Wax Seal",
      "Show that someone formally approved a result.",
      "signed approval official",
      "Status markers",
    ],
    [
      "barrier",
      "The Closed Barrier",
      "Hold work here until a requirement is satisfied.",
      "blocked waiting stop",
      "Status markers",
    ],
    [
      "smoke",
      "Distress Smoke",
      "Draw attention to the place that needs help first.",
      "emergency alert incident",
      "Status markers",
    ],
    [
      "opposition",
      "The Opposing Standards",
      "Show where two parties disagree about the next move.",
      "dispute conflict contested",
      "Status markers",
    ],
    [
      "hourglass",
      "The Hourglass",
      "Show a narrowing window for action.",
      "deadline time urgency",
      "Status markers",
    ],
    [
      "ruins",
      "The Ruins",
      "Mark something retired, abandoned or badly damaged.",
      "obsolete legacy technical debt",
      "Status markers",
    ],
    [
      "fog",
      "The Fog of War",
      "Keep the unknown parts of the map visible as open questions.",
      "uncertainty discovery future",
      "Status markers",
    ],
    // Carthage
    [
      "punic-harbor",
      "The Circular War Harbor",
      "Keep several fleets ready around a shared center of operations.",
      "punic cothon naval base",
      "Carthage",
    ],
    [
      "punic-merchants",
      "The Carthaginian Merchant Fleet",
      "Show a network of trading partners reaching many independent markets.",
      "trade transport sea",
      "Carthage",
    ],
    [
      "punic-city",
      "The Fortified Coast",
      "Connect a protected center of operations to the open sea.",
      "city port defense rival",
      "Carthage",
    ],
    [
      "elephants",
      "The War Elephants",
      "Bring a powerful but difficult-to-move resource to a narrow front.",
      "punic challenge strength unconventional",
      "Carthage",
    ],
    [
      "punic-expedition",
      "The Naval Expedition",
      "Reach a distant objective by taking an entirely different route.",
      "punic sea alternative strategy",
      "Carthage",
    ],
    // Numidia
    [
      "numidian-scouts",
      "The Mounted Scouts",
      "Look beyond the main route for early signs of a change.",
      "reconnaissance observation",
      "Numidia",
    ],
    [
      "numidian-riders",
      "The Light Cavalry",
      "Give a small team freedom to respond before the rest can move.",
      "mobility response",
      "Numidia",
    ],
    [
      "numidian-hill",
      "The Hill Settlement",
      "Maintain an independent base close to a larger neighbor.",
      "village local partner",
      "Numidia",
    ],
    [
      "numidian-camp",
      "The Mobile Camp",
      "Relocate a temporary team as its assignment changes.",
      "flexibility travel",
      "Numidia",
    ],
    // Macedonia
    [
      "phalanx",
      "The Macedonian Phalanx",
      "Show a plan that works only while every part stays aligned.",
      "synchronization formation coordination",
      "Macedonia",
    ],
    [
      "macedonian-palace",
      "The Royal Palace",
      "Identify a single authority responsible for coordinating many groups.",
      "fortified executive leadership",
      "Macedonia",
    ],
    [
      "macedonian-camp",
      "The Macedonian Camp",
      "Prepare a group to move together once the signal comes.",
      "military readiness",
      "Macedonia",
    ],
    [
      "macedonian-siege",
      "The Siege Train",
      "Bring the specialized equipment a difficult project requires.",
      "heavy equipment logistics",
      "Macedonia",
    ],
    // Gaul
    [
      "oppidum",
      "The Gallic Hill Town",
      "Give neighboring communities a shared place to organize.",
      "oppidum fortified settlement",
      "Gaul",
    ],
    [
      "ramparts",
      "The Timber Ramparts",
      "Build a boundary with materials already available nearby.",
      "defense earthworks",
      "Gaul",
    ],
    [
      "gallic-workshops",
      "The Village Workshops",
      "Keep local expertise close to the people who need it.",
      "craft production local",
      "Gaul",
    ],
    [
      "assembly",
      "The Tribal Assembly",
      "Bring independent groups together to discuss a shared concern.",
      "agreement consensus meeting",
      "Gaul",
    ],
    [
      "war-bands",
      "The Gallic War Bands",
      "Coordinate several groups that keep their own leaders.",
      "alliance cooperation",
      "Gaul",
    ],
    // Ancient Britain
    [
      "roundhouses",
      "The Roundhouse Village",
      "Begin with the practices a community already knows.",
      "british local customs",
      "Ancient Britain",
    ],
    [
      "earthwork",
      "The Earthwork Enclosure",
      "Set aside a clearly bounded space for a small experiment.",
      "british perimeter boundary",
      "Ancient Britain",
    ],
    [
      "hillfort",
      "The British Hillfort",
      "Use the surrounding terrain to protect an important location.",
      "high ground defenses",
      "Ancient Britain",
    ],
    [
      "chariot",
      "The British Chariot",
      "Move between distant points faster than the rest of a group.",
      "rapid mobility",
      "Ancient Britain",
    ],
    // Germanic peoples
    [
      "longhouses",
      "The Timber Settlement",
      "Show a small community organized around shared buildings.",
      "longhouse local team",
      "Germanic peoples",
    ],
    [
      "forest-camp",
      "The Forest Camp",
      "Pause and regroup in unfamiliar conditions.",
      "woodland frontier base",
      "Germanic peoples",
    ],
    [
      "shield-wall",
      "The Shield Line",
      "Have neighboring groups cover each other's vulnerable points.",
      "mutual protection",
      "Germanic peoples",
    ],
    [
      "ford",
      "The River Crossing",
      "Find a way across a boundary where no permanent road exists.",
      "ford access",
      "Germanic peoples",
    ],
    // Dacia
    [
      "dacian-fort",
      "The Mountain Fortress",
      "Protect one objective behind several layers of obstacles.",
      "citadel resilience defense",
      "Dacia",
    ],
    [
      "terraces",
      "The Stone Terraces",
      "Create usable space by building in stages on difficult ground.",
      "layers foundation",
      "Dacia",
    ],
    [
      "hill-sanctuary",
      "The Hill Sanctuary",
      "Mark a place that different groups agree to preserve.",
      "heritage protection",
      "Dacia",
    ],
    [
      "dacian-path",
      "The Mountain Path",
      "Follow a narrow approach where one delay holds up the entire group.",
      "single file dependency",
      "Dacia",
    ],
    // Parthia
    [
      "archers",
      "The Mounted Archers",
      "Adapt an approach while the situation is still changing.",
      "horse archery mobility",
      "Parthia",
    ],
    [
      "cataphracts",
      "The Parthian Cavalry",
      "Commit a concentrated group once a promising opening appears.",
      "armored mounted forces",
      "Parthia",
    ],
    [
      "parthian-town",
      "The Desert Settlement",
      "Sustain a remote operation with limited local resources.",
      "oasis outpost",
      "Parthia",
    ],
    [
      "camel-route",
      "The Caravan Route",
      "Link distant regions with occasional but dependable deliveries.",
      "transport supply network",
      "Parthia",
    ],
    // Sasanian Persia
    [
      "iwan",
      "The Vaulted Palace",
      "Present a different architectural tradition with its own design rules.",
      "Ctesiphon iwan Persian alternative",
      "Sasanian Persia",
    ],
    [
      "sasanian-city",
      "The Walled Persian City",
      "Show an independent system with carefully controlled entrances.",
      "Sasanian external organization",
      "Sasanian Persia",
    ],
    [
      "sasanian-horse",
      "The Armored Riders",
      "Protect a valuable operation as it moves between locations.",
      "Persian cavalry escort",
      "Sasanian Persia",
    ],
    [
      "fire-temple",
      "The Fire Temple",
      "Maintain a shared tradition through changes in leadership.",
      "Persian continuity purpose",
      "Sasanian Persia",
    ],
    // Palmyra
    [
      "avenue",
      "The Colonnaded Avenue",
      "Make the main connection between districts easy to follow.",
      "trade public route",
      "Palmyra",
    ],
    [
      "caravan-court",
      "The Caravan Court",
      "Give travelers from different networks a place to exchange goods.",
      "intermediary commerce transfer",
      "Palmyra",
    ],
    [
      "palmyra-gate",
      "The Monumental Gateway",
      "Mark the transition from one trading region to another.",
      "crossroads threshold",
      "Palmyra",
    ],
    // Late frontiers
    [
      "wagons",
      "The Wagon Camp",
      "Regroup temporarily without losing the ability to move on.",
      "Goths mobile safety",
      "Late frontiers",
    ],
    [
      "migration",
      "The Migrating Families",
      "Show everyone affected by a change of home or platform.",
      "Gothic transition relocation",
      "Late frontiers",
    ],
    [
      "gothic-town",
      "The Fortified Settlement",
      "Establish a lasting home after an extended period of movement.",
      "Gothic settlement stability",
      "Late frontiers",
    ],
    [
      "mixed-army",
      "The Mixed Army",
      "Combine experienced groups with different traditions in one effort.",
      "Goths Roman cooperation alliance",
      "Late frontiers",
    ],
    // Two empires
    [
      "domed-church",
      "The Byzantine Church",
      "Show a tradition that continues through centuries of change.",
      "eastern Roman domed basilica continuity",
      "Two empires",
    ],
    [
      "constantinople",
      "The Walls of Constantinople",
      "Protect a center whose position connects two regions.",
      "Byzantine fortification",
      "Two empires",
    ],
    [
      "harbor-chain",
      "The Harbor Chain",
      "Close one critical entrance while the rest of a system keeps running.",
      "Byzantine gate control access",
      "Two empires",
    ],
    [
      "rumeli",
      "Rumeli Fortress",
      "Show how control of a narrow passage affects an entire network.",
      "Ottoman Bosporus bottleneck",
      "Two empires",
    ],
    [
      "ottoman-camp",
      "The Ottoman Siege Camp",
      "Gather people and equipment for a sustained operation.",
      "Ottoman campaign transition",
      "Two empires",
    ],
    // Conflict
    [
      "standoff",
      "The Facing Armies",
      "Present two incompatible proposals that still need a decision.",
      "conflict opposition dispute",
      "Conflict",
    ],
    [
      "race",
      "Two Roads to One City",
      "Show competing projects trying to reach the same goal.",
      "competing race approaches",
      "Conflict",
    ],
    [
      "siege",
      "The City Under Siege",
      "Show the strain of sustained pressure on a service.",
      "overload incident",
      "Conflict",
    ],
    [
      "blockade",
      "The Blockade",
      "Explain why an external dependency prevents progress.",
      "blocked waiting",
      "Conflict",
    ],
    [
      "encircled",
      "The Surrounded Fortress",
      "Identify a critical system with few remaining options.",
      "trapped isolation",
      "Conflict",
    ],
    [
      "reinforcements",
      "The Reinforcements",
      "Show additional capacity on its way to the team.",
      "backup help",
      "Conflict",
    ],
    [
      "retreat",
      "The Retreat",
      "Leave an approach that failed and regroup somewhere safe.",
      "rollback rethink withdraw",
      "Conflict",
    ],
    [
      "truce",
      "The Truce",
      "Suspend a dispute while both sides investigate new evidence.",
      "negotiation pause",
      "Conflict",
    ],
    [
      "alliance",
      "The Joined Standards",
      "Mark a new partnership between formerly independent teams.",
      "agreement alliance",
      "Conflict",
    ],
    [
      "occupied",
      "The Occupied Crossroads",
      "Show one party controlling a dependency shared by many.",
      "ownership monopoly risk",
      "Conflict",
    ],
    // Consequences
    [
      "battlefield",
      "The Deserted Battlefield",
      "Examine the aftermath of a failed initiative.",
      "postmortem lessons",
      "Consequences",
    ],
    [
      "captured",
      "The Captured Standard",
      "Mark a goal or resource that has changed hands.",
      "ownership transfer",
      "Consequences",
    ],
    [
      "broken-supply",
      "The Broken Supply Line",
      "Identify the missing support that has brought work to a stop.",
      "dependency bottleneck logistics",
      "Consequences",
    ],
    [
      "divided",
      "The Divided Army",
      "Show what happens when a team starts too many things at once.",
      "competing priorities attention WIP overload",
      "Consequences",
    ],
    [
      "war-council",
      "The Council of War",
      "Choose a course of action together under pressure.",
      "strategy leadership crisis",
      "Consequences",
    ],
    // Library stages
    [
      "library-plot",
      "The Proposed Library",
      "Reserve a place for the documentation and agree on its first readers.",
      "plans lifecycle stage 1 empty plot",
      "Library stages",
    ],
    [
      "library-foundation",
      "The Library Foundations",
      "Choose a structure for the collection and gather the first source documents.",
      "lifecycle stage 2 construction",
      "Library stages",
    ],
    [
      "library-small",
      "The Reading Room",
      "Give newcomers the handful of instructions they need on their first day.",
      "lifecycle stage 3 small working",
      "Library stages",
    ],
    [
      "library-active",
      "The Working Library",
      "Keep a tested example next to every frequently used procedure.",
      "lifecycle stage 4 active maintained great",
      "Library stages",
    ],
    [
      "library-expanded",
      "The Expanded Library",
      "Add a wing for each team while preserving a single way to find things.",
      "lifecycle stage 5 growth",
      "Library stages",
    ],
    [
      "library-neglected",
      "The Neglected Library",
      "Watch what happens when the instructions outlive the people maintaining them.",
      "lifecycle stage 6 stale outdated",
      "Library stages",
    ],
    [
      "library-fire",
      "The Burning Library",
      "Identify knowledge at risk while there is still time to rescue it.",
      "lifecycle stage 7 loss danger",
      "Library stages",
    ],
    [
      "library-ruins",
      "The Lost Library",
      "Identify which decisions can no longer be reconstructed from the surviving records.",
      "lifecycle stage 8 ruins destroyed",
      "Library stages",
    ],
    [
      "library-restored",
      "The Library Under Repair",
      "Recover what survives, check it against current practice and assign a new owner.",
      "lifecycle stage 9 restoration rebuild",
      "Library stages",
    ],
  ];

  // Put a new key in one of these groups to give it a default sound. The
  // profiles describe materials and activities, independently of the map's
  // captions and chapter names. New, unlisted drawings inherit street sounds.
  const groups = Object.freeze({
    "library-study":
      "observatory academy great-library archives private-library scrolls scribes copyists map-room study astronomer specimens letters sealed-letter census scholars library-small library-active library-expanded library-neglected",
    "civic-debate":
      "forum forum-orators forum-civic senate tribunal basilica voting governor magistrate treaty petitions decree portico demonstration assembly delegation embassy translator truce war-council",
    "mint-trade": "mint treasury banker tax counting exchange",
    harbor:
      "harbor shipyards lighthouse port navy river ferry cargo dock breakwater pier sails harbor-master fishing punic-harbor punic-expedition harbor-chain island blockade",
    forge: "forge foundry armory",
    "workshop-craft":
      "workshop mosaic carpenter mason inscriptions measures sculpture fresco glassworks textile press guild gallic-workshops architects",
    "bell-signal":
      "bell watchtower beacons crier notices standard wreath captured",
    "water-flow":
      "aqueduct mill fountain spring well irrigation dam ford flood",
    "camp-military":
      "fortress barracks camp depot headquarters training border gates legion testudo line reserve military-engineers siege-engineers numidian-camp phalanx macedonian-camp macedonian-siege ramparts war-bands earthwork hillfort forest-camp shield-wall dacian-fort gothic-town mixed-army constantinople rumeli ottoman-camp standoff siege encircled reinforcements retreat alliance occupied divided opposition",
    fields:
      "farmhouse wheat vineyard olive pasture bees granary terraces roundhouses",
    "stone-hall":
      "ancestors principles sanctuary minerva concord oracle church monastery pantheon palace mausoleum cathedral hill-sanctuary macedonian-palace iwan domed-church",
    garden: "grove garden healing physician hospital forest marsh",
    cistern:
      "water-clock reservoir cistern sewer baptistery baths great-baths fuller",
    hearth:
      "vesta bakery kiln hypocaust fire-brigade volcano smoke fire-temple library-fire",
    market:
      "market bookseller auction bazaar customs warehouse distribution dining crowd punic-merchants caravan-court",
    theater: "theater amphitheater odeon actors stage circus colosseum",
    classroom: "school rhetoric proving-ground",
    caravan:
      "way-station caravan supply-train pilgrims camel-route wagons migration broken-supply",
    stable:
      "cavalry-stables cavalry scouts elephants numidian-scouts numidian-riders chariot archers cataphracts sasanian-horse",
    dispatch: "dispatch relay courier sorting messengers seal",
    quarry: "excavation quarry iron gold salt timber demolition",
    construction:
      "unfinished-bridge foundation crane scaffolding engineers repair restoration surveyors builders construction library-foundation library-restored",
    wind: "survey sundial boundary abandoned pass mountains desert gorge storm switchback ruins fog numidian-hill dacian-path battlefield library-plot library-ruins",
    street:
      "villa apartments guest imperial-capital planned-city expedition return punic-city oppidum longhouses parthian-town sasanian-city avenue palmyra-gate race",
    crossing:
      "fork stone-bridge wood-bridge pontoon collapsed crossroads merge bypass loop arch column barrier hourglass",
  });
  const profiles = Object.freeze(Object.keys(groups));
  const sounds = new Map();
  for (const [key, list] of Object.entries(groups)) {
    for (const id of list.split(" ")) sounds.set(id, key);
  }

  // A stable hash makes the same drawing recognizable in any map. Never
  // seed from the viewport, layout order, wall clock or translated heading.
  /** @param {string} id @param {string} profile @returns {AtlasSeed} */
  function seedFor(id, profile) {
    let hash = 2166136261;
    for (const c of String(id))
      hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    /** @param {number} bits @returns {number} */
    const unit = (bits) => ((hash >>> bits) & 255) / 255;
    const interior = [
      "cistern",
      "stone-hall",
      "library-study",
      "civic-debate",
      "classroom",
      "theater",
      "mint-trade",
    ].includes(profile);
    const large = [
      "great-library",
      "pantheon",
      "senate",
      "cistern",
      "cathedral",
      "basilica",
    ].includes(id);
    return Object.freeze({
      seed: hash >>> 0,
      pitch: 0.93 + 0.14 * unit(0),
      brightness: 0.8 + 0.4 * unit(8),
      density: 0.82 + 0.36 * unit(16),
      decay: (large ? 1.55 : interior ? 0.87 : 0.27) * (0.86 + 0.28 * unit(24)),
      room: large ? 0.46 : interior ? 0.26 : 0.035,
    });
  }

  // Modern analogies use the same permanent keys as the art files. One
  // line per field: short heading, comma-separated phrases, real-world
  // example. Omit this optional row for custom art with only a purpose.
  // Multiple landmarks may intentionally suggest different takes on one idea.
  const analogies = {
    observatory: [
      "Spot a pattern",
      "trend analysis, lost project, monitoring, looking back, data insights, pattern recognition, historical data, anomalies, search old work, early signals, find the lost project, lost files, see trends, analytics, observe changes, recognize a pattern",
      "A support lead plots six months of refund requests and spots a spike on the first Monday of every month.",
    ],
    forum: [
      "Get everyone in the room",
      "open discussion, team meeting, common ground, collaboration, town hall, shared plan, cross-team coordination, all hands, conversation, stakeholder input, brainstorm, brainstorming, exchange ideas, share ideas, bring people together, group discussion, meeting place",
      "Before moving the checkout button, design, support and engineering compare what they heard from the same customers.",
    ],
    "forum-orators": [
      "Make the case",
      "debate, persuasion, competing proposals, trade-offs, pitch, arguments, pros and cons, public speaking, options, devil's advocate, make or buy, buy or build, decide between proposals, challenge an idea, weigh the options, compare two options",
      "One engineer argues for buying a scheduling tool. Another shows what the team could build in six weeks.",
    ],
    "forum-civic": [
      "Hear from the people affected",
      "public consultation, community feedback, user research, public opinion, listening session, survey, participation, residents, stakeholder engagement, open comments, voice of the customer, product feedback, collect feedback",
      "The city posts two possible bus routes and asks night-shift workers which stops they need after midnight.",
    ],
    senate: [
      "Make a binding decision",
      "decision making, governance, approval, sign off, policy, rules, leadership, steering committee, consensus, settle a dispute, authorize, laws, make a decision, group decision, reach a decision, decide as a team, define policy, important decision, big decision, take a vote",
      "A product council decides who can approve an emergency release when the usual reviewers are away.",
    ],
    mint: [
      "Put a value on the work",
      "budget, cost estimate, money, funding, pricing, return on investment, financial value, verify results, spending limit, business case, ROI, financial planning, how much will it cost, set a budget, cost of a project, financial management, money management, project budget, is it worth it, value for money",
      "The automation saves ten hours a month. The team compares that saving with the subscription fee before renewing.",
    ],
    academy: [
      "Teach what you learned",
      "training, mentoring, learning, practical knowledge, know-how, lessons learned, skill development, coaching, onboarding, apprenticeship, teaching, expertise, teaching others, pass on knowledge, learn from experience, learn a new skill, professional development, career growth, find a mentor, mentoring junior staff, share knowledge, education",
      "An engineer turns last week's failed deployment into a hands-on lesson. New hires practice the recovery themselves.",
    ],
    bell: [
      "Tell me when it's ready",
      "notification, alert, reminder, signal, attention, alarm, completion, ping, status update, wake up, background task, remind me, follow up, don't forget, reminders, task completed, pay attention",
      "While a long test runs, I work on documentation. A single chime tells me the results are ready.",
    ],
    dispatch: [
      "Get a message to its owner",
      "routing, inbox, triage, delegate, message, assign, handoff, capture an idea, ticket, send to the right person, delegate a task, send an idea, delegate work, brain dump, capture thoughts",
      "A bug arrives in the sales inbox. One rule routes it to payments with the customer number attached.",
    ],
    gates: [
      "Check both conditions",
      "double check, quality gate, validation, two approvals, verification, safety check, prerequisites, acceptance criteria, go or no go, release checklist, quality control, two factor authentication, release approval, security checks",
      "A release goes out only after the automated checks pass and a reviewer signs off on the migration.",
    ],
    harbor: [
      "Get ready to start",
      "workspace setup, onboarding, prepare environment, bootstrapping, configure tools, getting started, readiness, starting point, launch preparation, welcome, recover my setup, recover the setup, set up a new computer, new laptop, restore environment, developer onboarding, first day, get started",
      "A new teammate opens the project. One setup command restores the tools and runs a small test to confirm everything works.",
    ],
    mosaic: [
      "Piece the details together",
      "attention to detail, synthesis, compare changes, visual diff, assemble parts, big picture, integration, pattern, small contributions, craftsmanship, piece by piece, creativity, see the whole picture, combine ideas, bring it all together, code review, design, creative work",
      "The designer lays out every changed screen side by side. Only then does the inconsistent checkout button stand out.",
    ],
    shipyards: [
      "Build two versions side by side",
      "parallel work, isolated workspaces, separate branches, experiments, A/B testing, competing versions, independent teams, sandbox, worktrees, avoid conflicts, parallel projects, branch management, different versions, side projects, work on two tasks",
      "Two agents try different fixes in separate worktrees. Both can run the same tests without overwriting each other's changes.",
    ],
    "way-station": [
      "Pick up where you left off",
      "interruption, resume work, context switching, checkpoint, save progress, return to a task, lost my place, pause, restart, remember next step, regain focus, interrupted, interrupted work, where I left off, lost context, returning after a break, forgot what I was doing, resume a task, forgetting what I was doing, get back on track, back to work, back after a meeting, lost my train of thought, where was I, where did I stop, task switching",
      "Before a call I leave the failing test and my next question in a note. An hour later I can start there.",
    ],
    workshop: [
      "Try a small version first",
      "prototype, proof of concept, MVP, experiment, feasibility, mockup, first step, test an idea, working example, pilot, start small, creative thinking, innovation, try something new, validate an idea, test a concept, getting unstuck, minimal viable product, early prototype, new idea",
      "Before building a dashboard, I put one real chart in front of the analyst who will use it.",
    ],
    farmhouse: [
      "Agree with the supplier",
      "supplier relationship, sourcing, vendor agreement, partnership, inputs, negotiate terms, procurement, local producer, contract, supply chain",
      "The kitchen agrees with a nearby grower on the quantity and delivery day before printing the summer menu.",
    ],
    wheat: [
      "Grow something over time",
      "growth, harvest, long term investment, cultivation, patience, yield, compound returns, capacity forecast, seasonal work, planting seeds, potential, growth over time, invest in the future",
      "A small newsletter gains only a few readers a week. After a year those readers fill the first workshop.",
    ],
    mill: [
      "Turn inputs into useful output",
      "automation, batch processing, transformation, repeatable process, production, data pipeline, processing power, raw material, workflow, throughput, repetitive tasks, productivity, simplify work, bulk actions, streamline a process",
      "Every night a job turns yesterday's receipts into a single report for the accounting team.",
    ],
    granary: [
      "Keep enough in reserve",
      "buffer, inventory, stockpile, emergency fund, reserve capacity, rainy day, safety margin, storage, backup supplies, savings, save for later, contingency plan, prepare for a shortage",
      "The support team leaves two shifts unassigned each week so an illness doesn't leave the desk empty.",
    ],
    market: [
      "Connect buyers and sellers",
      "marketplace, sales, commerce, exchange, customers, product listing, distribution, demand, trade, selling finished work, sales pipeline, new market, supply and demand, trading, business development",
      "Independent designers list their templates in a shared store where buyers can compare prices and previews.",
    ],
    aqueduct: [
      "Keep a resource flowing",
      "infrastructure, data pipeline, integration, connect systems, supply, delivery, continuous flow, dependency, reliable access, data transfer",
      "A nightly import becomes a live feed. Every store now sees the warehouse's current stock before promising delivery.",
    ],
    lighthouse: [
      "Show the way ahead",
      "guidance, navigation, north star, warning, direction, vision, guiding metric, destination, orientation, risk signal, leading indicator, long term direction, set a goal, role model, inspiration, vision statement",
      "When the roadmap gets crowded, the team asks which proposal gets a new customer to their first successful order sooner.",
    ],
    "great-library": [
      "Find shared knowledge",
      "knowledge base, documentation, reference material, handbook, know-how, wiki, how to, best practices, shared learning, answers, trusted source, research, knowledge, shared knowledge, where to look, find an answer, how things work, knowledge management, collective memory, find documentation, access knowledge, seek answers, information retrieval, learning resources",
      "Three teams keep asking how to request a test account. One searchable guide gives them the steps and a working example.",
    ],
    archives: [
      "Recover the record",
      "audit trail, history, work log, journal, past decisions, traceability, changelog, records, who changed what, evidence, version history, what did we do, recover context, remember what happened, log my work, record progress, track progress, remember my work, previous work, work history, recover history, evidence trail, trace past decisions",
      "A customer asks when a fee changed. The archived decision links to the exact release, date and approving manager.",
    ],
    "private-library": [
      "Build your own reference shelf",
      "personal knowledge, second brain, bookmarks, reading list, private notes, highlights, personal wiki, research notes, things to remember, self study, personal knowledge base, organize my notes, remember what I learned, save articles, personal archive",
      "I save useful passages next to notes about when I would use them, so I can find the idea even if I forget the book's title.",
    ],
    scrolls: [
      "Read the original",
      "source of truth, original document, specification, primary source, authoritative reference, requirements, contract, canonical version, original wording",
      "Two summaries disagree about the refund window. The team checks the signed agreement before answering the customer.",
    ],
    scribes: [
      "Write it down while it's fresh",
      "note taking, minutes, meeting notes, record decisions, documentation, transcript, capture context, journal, action items, memory aid, write down notes, remember a meeting, meeting summary, capture ideas, follow up actions",
      "Before anyone leaves the call, the note taker reads back the decision, the owner and the promised date.",
    ],
    copyists: [
      "Distribute a verified copy",
      "replication, synchronization, standard template, consistency, duplication, mirror, version control, single approved version, document distribution",
      "A policy change updates every regional handbook from the same approved paragraph so no office keeps the old wording.",
    ],
    bookseller: [
      "Make a guide discoverable",
      "publishing, knowledge sharing, distribution, self service, documentation, discoverability, outreach, release notes, readership",
      "A useful troubleshooting note moves from a private chat to the help center under the words customers actually search for.",
    ],
    "map-room": [
      "See how everything connects",
      "architecture, system map, dependencies, relationships, big picture, landscape, overview, organization chart, service ownership, impact analysis, dependency map, project management, overview of projects, who owns what, see all the moving parts",
      "Before retiring a database, the team draws every app and report that still reads from it.",
    ],
    inscriptions: [
      "Make a lasting promise",
      "commitment, permanent record, guarantees, invariants, principles, backwards compatibility, public contract, non-negotiable, constraints",
      "A team writes down its promise that every public link will survive a site redesign and adds a test for it.",
    ],
    ancestors: [
      "Remember why we do it this way",
      "institutional memory, origin story, legacy, predecessors, tribal knowledge, historical context, tradition, lessons from the past, attribution, history, background, preserve history, learn from past mistakes",
      "A former maintainer explains why the export still includes a blank column. An older payroll system relies on it.",
    ],
    "proving-ground": [
      "Test the same thing twice",
      "benchmark, regression testing, repeatability, before and after, controlled experiment, compare results, performance test, verify improvement, reproducibility, quality assurance, automated tests, regression tests, prove it works",
      "The new search feels faster. We replay the same thousand queries on both versions and compare the slowest responses.",
    ],
    survey: [
      "Size up unfamiliar work",
      "estimate effort, scoping, discovery, unknowns, project planning, feasibility study, assessment, sizing, time estimate, uncertainty, plan a project, estimate the work, define scope",
      "Before quoting a migration, an engineer checks ten representative databases and counts how many need special treatment.",
    ],
    excavation: [
      "Dig out the root cause",
      "root cause analysis, debugging, legacy code, investigation, archaeology, hidden dependencies, trace a bug, git bisect, technical debt, origin, technical investigation, dig deeper, find a bug, recover lost information",
      "An invoice is off by a penny. Reading old revisions reveals the day rounding moved from the total to each line.",
    ],
    measures: [
      "Compare like with like",
      "standards, metrics, measurement, units, calibration, normalization, common definition, fair comparison, KPIs, data quality, performance metrics, agree on standards, success criteria, how to measure success",
      "Two dashboards disagree on sales. One counts orders and the other counts items, so the teams settle on a common definition.",
    ],
    "water-clock": [
      "Measure the wait",
      "waiting time, queue, lead time, delay, time blindness, elapsed time, latency, idle time, response time, bottleneck, time management, time tracking, track time, how long does it take, losing track of time",
      "A fix takes twenty minutes to write and four days to reach a reviewer. The team starts tracking both intervals.",
    ],
    sundial: [
      "Find the busy hours",
      "time of day, peak demand, workload patterns, scheduling, timing, daily rhythm, busy periods, time zones, capacity planning, seasonality, time management, plan my day, daily schedule, calendar, time blocking, best time to work, energy levels",
      "Most chat requests arrive between noon and two. The team shifts lunch breaks instead of adding another full shift.",
    ],
    portico: [
      "Invite a second opinion",
      "peer review, constructive criticism, ask a colleague, feedback, challenge assumptions, second opinion, expert consultation, sounding board, critical thinking, blind spots, ask for feedback, someone to challenge my thinking, get advice, get a second opinion, ask for advice, consult a colleague, constructive feedback",
      "Before publishing a forecast, I ask a colleague to find the assumption most likely to make it wrong.",
    ],
    demonstration: [
      "Show it working",
      "demo, proof, live example, user testing, trial run, usability test, show and tell, validation, product walkthrough",
      "A cashier tries the new return screen in front of the team. She reaches for a button nobody thought to add.",
    ],
    specimens: [
      "Keep examples of the odd cases",
      "edge cases, sample data, test fixtures, outliers, exceptions, corner cases, representative examples, dataset, unusual inputs",
      "The test folder includes a name with an apostrophe, a single-letter surname and an address with no street number.",
    ],
    astronomer: [
      "Forecast from observations",
      "data-driven prediction, forecasting, historical trends, time series, projections, extrapolation, demand planning, estimate the future, trend analysis, past performance, prediction, predict trends, forecast demand, estimate what happens next",
      "Using the last two winters of orders, the warehouse predicts how many drivers it will need in December.",
    ],
    tribunal: [
      "Weigh conflicting evidence",
      "adjudication, evidence, investigation, dispute, fact checking, conflicting accounts, impartial review, decide who is right, competing explanations, resolve a dispute, weigh evidence, fair decision, settle an argument",
      "Support says the order failed. Billing says it went through. A reviewer lines up the timestamps to see what actually happened.",
    ],
    basilica: [
      "Settle a disagreement fairly",
      "mediation, arbitration, conflict resolution, negotiate, disagreement, compromise, competing obligations, dispute resolution, reconcile differences",
      "Sales promised a custom report, but support cannot maintain it. A mediator helps both sides agree on a standard export.",
    ],
    voting: [
      "Let everyone choose",
      "vote, poll, prioritization, ranking, majority decision, democratic process, ballot, team preference, group choice, shortlist",
      "Each team member gets three votes to decide which proposals deserve a place in next month's trial.",
    ],
    governor: [
      "Name the person accountable",
      "accountability, ownership, decision maker, executive sponsor, leadership, who is responsible, escalation point, single owner, DRI, who owns this, who is in charge, accountable person, accountable owner, decision authority, chain of command, who decides",
      "Five teams contribute to launch day. One named lead decides whether the product is ready to ship.",
    ],
    magistrate: [
      "Apply the rule to an exception",
      "policy interpretation, exceptions, judgment call, case by case, compliance, precedent, special circumstances, discretion, ruling, legal advice",
      "A customer reported a fault on the final day of the warranty, but the ticket arrived a day later. Who can authorize the repair?",
    ],
    treaty: [
      "Agree on mutual obligations",
      "service level agreement, contract, interface agreement, commitments, negotiation, shared expectations, SLA, responsibilities, partnership, team agreement, build trust, agreement between teams, mutual commitment",
      "The platform team promises a response within an hour. The app team agrees to include a request ID with every escalation.",
    ],
    petitions: [
      "Give requests a place to land",
      "feature requests, complaints, feedback inbox, intake, suggestion box, support tickets, backlog, user needs, requests for change",
      "Customers ask for the same export in six different emails. One request collects their examples and gives them a place to follow progress.",
    ],
    census: [
      "Count what actually exists",
      "inventory, headcount, asset register, audit, population, coverage, count users, active accounts, baseline, discovery",
      "Before renewing licenses, the administrator counts accounts used in the last month and finds forty unused seats.",
    ],
    decree: [
      "Announce a change of rules",
      "policy update, announcement, effective date, new rules, release notice, mandate, communication, public bulletin, deadline, deprecation",
      "The company tells every supplier which invoice format will be required from July 1 and where to find the template.",
    ],
    boundary: [
      "Draw the line between owners",
      "scope, responsibility, boundaries, ownership, separation of concerns, out of scope, handoff point, limits, role clarity, scope creep, set boundaries, what is out of scope, say no",
      "Billing owns the charge. Support owns the customer conversation. Both teams know who acts when a refund stalls.",
    ],
    principles: [
      "Start with what must be true",
      "first principles, fundamentals, assumptions, core values, design principles, foundations, non-negotiable, reasoning, why, constraints, non negotiables, ethics, guiding principles",
      "The app must work during a power outage. That single requirement rules out any plan that depends on a live network.",
    ],
    sanctuary: [
      "Protect a space from pressure",
      "psychological safety, refuge, safe space, protection, privacy, confidential discussion, protected time, shelter, vulnerable idea, boundaries, protect my time, quiet place, calm down",
      "A team sets aside a private hour for apprentices to ask questions they hesitate to raise in a crowded meeting.",
    ],
    vesta: [
      "Keep the essential service alive",
      "continuity, keep the lights on, business continuity, essential operations, reliability, uptime, maintenance, always on, stewardship, preservation",
      "The old payment service keeps taking orders while the team moves customers to its replacement in small batches.",
    ],
    minerva: [
      "Use judgment and craft",
      "wisdom, know-how, expert judgment, design review, craftsmanship, practical knowledge, experience, thoughtful design, professional skill, discernment, expertise, wise decision, practical skills",
      "An experienced designer removes a clever shortcut because it would be too easy to hit while entering a long order.",
    ],
    concord: [
      "Find common ground",
      "agreement, alignment, consensus, shared values, reconciliation, harmony, mutual understanding, shared goals, resolve tension, building trust, build trust, reach agreement, mutual respect, shared purpose, resolve conflict",
      "Marketing wants more signups and support wants fewer calls. Both agree that a clearer first screen would help.",
    ],
    oracle: [
      "Ask an expert what might happen",
      "knowledge, prediction, know-how, someone to consult, ask an expert, trusted advice, forecast, guidance, uncertainty, expert opinion, intuition, foresight, advisor, who can help, second opinion, what will happen, consultant, wise counsel, someone to consult with, someone who knows the answer, ask for advice, find an expert, expert advice, what might happen, who can I ask, seek advice, ask someone, future prediction, talk to an expert, consultation, consult an expert, know who to ask, predict the future, advice, wisdom, expertise, seek help, consultation with an expert, future, ask a mentor, person to consult, someone who knows, predict, prognosis, who can I turn to for advice",
      "The team has never handled a holiday rush. Before committing to a launch date, they ask a veteran operator what might fail first and how confident she is.",
    ],
    grove: [
      "Step back to think",
      "reflection, quiet time, independent thinking, mental space, pause, contemplation, solitude, fresh perspective, clear my head, think it over, creativity, thinking time, inspiration, reflect, mindfulness, new perspective",
      "After a heated review I take a walk and write down my own conclusion before reading everyone else's comments.",
    ],
    church: [
      "Gather around a shared purpose",
      "community, mission, belonging, shared beliefs, values, gathering, common cause, culture, collective identity, purpose",
      "Volunteers from different neighborhoods meet each month to remember why they started the food program and welcome new helpers.",
    ],
    monastery: [
      "Study without interruption",
      "deep work, concentration, deliberate practice, disciplined study, distraction free, focus time, mastery, patience, hard work, preserve knowledge, sustained effort, focus, avoid distractions, focus without distractions, study in peace, self discipline, focus on one task, no distractions, sustained focus, study, focus on work",
      "Every morning a translator closes email for ninety minutes and works through one difficult page of the manuscript.",
    ],
    baptistery: [
      "Become a full member",
      "onboarding, induction, rite of passage, joining a team, activation, welcome, membership, transition, first milestone, graduation",
      "After the trainee handles a support call alone, her mentor adds her to the regular shift rotation.",
    ],
    garden: [
      "Protect an hour of focus",
      "quiet place, no interruptions, deep work, concentration, do not disturb, focus time, distraction free, attention, uninterrupted work, time blocking, keep getting interrupted, focus without interruptions, quiet time, avoid distractions, peace and quiet, focus, uninterrupted time, peace, mindfulness, quiet workspace, stay focused, concentrate, block distractions, avoid interruptions, getting distracted, can't concentrate",
      "I turn off chat and reserve the first hour of the day for the bug that needs my full attention.",
    ],
    study: [
      "Think through a first draft",
      "private workspace, solo work, writing, independent research, reflection, draft, thinking time, plan alone, private notes, creative writing, think alone, draft a proposal, get ideas down, writing time",
      "I write the argument for a change on one page before inviting anyone to comment. The missing evidence is easier to spot alone.",
    ],
    villa: [
      "Make a workspace your own",
      "personal setup, home base, preferences, familiar environment, workspace, configuration, defaults, toolchain, routine, customization",
      "On a borrowed laptop I restore my editor settings, shortcuts and project folders from one saved profile.",
    ],
    apartments: [
      "Share resources with clear separation",
      "multi-tenancy, shared infrastructure, isolation, private accounts, access boundaries, multiple customers, shared hosting, separate workspaces, permissions",
      "Several businesses use the same payroll service. Each manager sees only the employees of their own company.",
    ],
    baths: [
      "Take a restorative break",
      "rest, recovery, recharge, take a break, downtime, fatigue, reset, mental energy, decompress, work life balance, vacation, go on vacation, rest and relaxation, take time off, mental break, step away from work",
      "After a morning of interviews, I take twenty minutes away from the screen before writing the evaluation.",
    ],
    healing: [
      "Make space for recovery",
      "burnout, recovery, emotional support, rest, reduced workload, compassion, resilience, difficult experience, recovery time, wellbeing, recover from burnout, sick leave, mental health, exhaustion, getting better, work life balance",
      "After a week of night calls, the team gives the responder two quiet days and assigns the next shift to someone else.",
    ],
    physician: [
      "Diagnose before prescribing",
      "diagnosis, symptoms, troubleshooting, identify the cause, expert advice, assessment, consultation, problem solving, triage, root cause, debugging, identify the problem, find root cause, why is it broken",
      "Instead of replacing a slow laptop, a technician checks what runs at startup and finds two copies of the same backup job.",
    ],
    hospital: [
      "Restore a failing service",
      "incident response, urgent repair, emergency, service recovery, outage, stabilization, coordinated response, restore health, critical problem, intensive care",
      "During an outage one group restores logins, another checks account data, and a third keeps customers informed.",
    ],
    guest: [
      "Offer temporary access",
      "guest account, visitor, temporary workspace, trial access, onboarding, sandbox, preview environment, external contributor, short stay, expiration",
      "A contractor gets a test environment for the week. It expires automatically when the review ends.",
    ],
    dining: [
      "Build trust informally",
      "casual conversation, networking, team bonding, social connection, informal meeting, trust, lunch and learn, coffee chat, relationships, building trust, relationship building, meet new people, informal knowledge sharing",
      "Two colleagues who only know each other through bug reports have lunch and discover they are solving the same problem.",
    ],
    theater: [
      "Tell a story through one person",
      "storytelling, customer journey, narrative, empathy, user story, persona, lived experience, presentation, scenario, point of view, tell a story, engage an audience, share results",
      "A designer follows one tired parent through a missed delivery, a support call and the search for a replacement.",
    ],
    amphitheater: [
      "Put alternatives to a public test",
      "head to head, showdown, competition, side by side comparison, challenge, public trial, contest, evaluation, live test",
      "Two vendors import the same messy spreadsheet while the buying team watches how each handles missing dates.",
    ],
    odeon: [
      "Listen in a small group",
      "listening session, small audience, intimate discussion, focus group, feedback, podcast, recital, sound, close attention",
      "Six early readers listen to a chapter aloud. Each marks the sentence where they first lose the thread.",
    ],
    school: [
      "Learn the basics",
      "beginners, fundamentals, education, tutorial, first steps, learning from scratch, instruction, beginner training, introductory course, simple explanation, learn, learn a skill, beginner, basics, learning together",
      "The first coding lesson asks students to change one line and see the result before introducing any terminology.",
    ],
    rhetoric: [
      "Practice answering objections",
      "presentation skills, public speaking, persuasive argument, objections, debate practice, defend a proposal, interview preparation, questions and answers, pitch rehearsal",
      "A teammate plays the skeptical director and asks why the project deserves another month of funding.",
    ],
    actors: [
      "See the other side",
      "role play, perspective taking, empathy, practice conversation, conflict, simulation, difficult conversation, negotiation training, customer service",
      "A manager plays the customer while an agent explains a denied refund. Then they swap roles and try again.",
    ],
    stage: [
      "Rehearse before going live",
      "dress rehearsal, practice, dry run, presentation, preparation, demo day, staging, run through, readiness check",
      "The presenters run the whole launch event on the actual projector and discover that the captions are too small.",
    ],
    sculpture: [
      "Shape a rough idea",
      "iteration, refine, tangible model, prototype, creative work, design, polishing, work in progress, rough draft, hands on, creativity, creative process, refinement, iterate on a design, turn an idea into reality",
      "A sketch of the handle becomes a foam model. The first person to pick it up shows where the grip should change.",
    ],
    fresco: [
      "Explain it visually",
      "visualization, illustration, diagram, concept map, infographic, visual explanation, complexity, visual storytelling, relationships, big picture, creativity, visual communication, make an idea visible",
      "A single drawing shows where a refund goes between the shop, the bank and the customer's statement.",
    ],
    circus: [
      "Race against the clock",
      "speed, race, performance comparison, competition, time trial, fastest solution, benchmark, optimization, finish line",
      "Three delivery teams start at the same depot and time different routes through town during the morning rush.",
    ],
    quarry: [
      "Pull useful pieces out of a mass",
      "hard work, manual labor, heavy lifting, extraction, unstructured data, raw material, effort, tedious work, mining, sorting through a backlog, brute force, hard labor, laborious task, strenuous work, repetitive work, toil, hard physical work, doing the heavy lifting, hard manual work, hands-on effort, painstaking effort",
      "A researcher reads eight hundred support tickets by hand to extract the fifty examples that explain why customers cancel.",
    ],
    iron: [
      "Do the hardest part first",
      "hard work, difficult task, grind, sustained effort, scarce resource, bottleneck, labor intensive, persistence, hardest part, essential input",
      "Training the model takes a day. Producing the first thousand reliable labels takes the team six weeks of painstaking work.",
    ],
    gold: [
      "Find something unexpectedly valuable",
      "breakthrough, discovery, hidden value, opportunity, valuable insight, high impact, treasure, unexpected finding, potential, game changer",
      "An analyst notices that a small group renews at twice the usual rate. Their shared habit changes the next quarter's plan.",
    ],
    salt: [
      "Notice a small essential input",
      "basic necessity, overlooked dependency, commodity, essential supply, low cost, critical input, everyday need, taken for granted, small but important",
      "A cheap roll of labels runs out and the entire shipping desk stops. Nobody had thought to put it on the reorder list.",
    ],
    timber: [
      "Gather materials before starting",
      "preparation, prerequisites, collect resources, raw materials, groundwork, sourcing, supplies, initial setup, gather inputs, manual work",
      "Before the redesign starts, an editor collects the current photos, product descriptions and permissions in one folder.",
    ],
    vineyard: [
      "Wait for a long-term return",
      "long term investment, patience, delayed gratification, future payoff, compounding, slow growth, strategic investment, nurturing, long horizon",
      "A team starts training junior engineers this year because it will need experienced reviewers in two years.",
    ],
    olive: [
      "Keep a mature asset productive",
      "maintenance, sustainability, stewardship, recurring value, lasting benefit, long term care, mature product, renewal, sustainable growth",
      "An old course still attracts new students. The author updates the exercises each spring to keep them useful.",
    ],
    pasture: [
      "Let the supply recover",
      "replenishment, regeneration, renewal rate, sustainable pace, recovery time, renewable resources, capacity, avoid exhaustion, resource management",
      "The help desk schedules mentoring time each month so newly trained agents replace the people moving on.",
    ],
    fishing: [
      "Sample an unpredictable source",
      "sampling, field research, uncertain results, exploration, data collection, observation, trial and error, discover opportunities, variable supply",
      "A researcher spends three mornings at a station and catches the rare moment when a traveler buys the wrong ticket.",
    ],
    bees: [
      "Combine many small contributions",
      "teamwork, collective effort, busy workers, collaboration, distributed work, crowdsourcing, small contributions, collective intelligence, hard work, division of labor, team effort, working together, team spirit, small steps add up",
      "Two hundred volunteers each transcribe a single page. By evening the whole notebook is searchable.",
    ],
    forge: [
      "Make the tools others need",
      "hard work, tool building, craftsmanship, developer tools, intense effort, shaping, hands on work, automation, build tools, manual labor, perseverance, hardworking, sweat, difficult work, skilled labor, hard manual work, develop a tool, improve a skill, turn an idea into a product",
      "After a week of trying and discarding designs, a developer finishes a tool that turns everyone's daily setup into one command.",
    ],
    foundry: [
      "Make reusable parts at scale",
      "reusable components, manufacturing, standardization, shared library, templates, production line, common foundation, mass production, modular design",
      "The platform team builds one tested login component that ten different apps can reuse.",
    ],
    glassworks: [
      "Keep a delicate process within limits",
      "precision, fragile process, tolerance, calibration, quality control, sensitivity, operating range, careful handling, fine tuning, delicate work",
      "A lab adjusts the temperature in small steps. One degree too far and it has to repeat the entire batch.",
    ],
    kiln: [
      "Process a batch together",
      "batch job, bulk processing, grouped tasks, queue, scheduled run, waiting for results, batch production, processing cycle, throughput",
      "Instead of sending invoices one at a time, the system prepares the day's invoices in a single overnight run.",
    ],
    carpenter: [
      "Assemble prepared components",
      "assembly, practical work, craftsmanship, hands on, modular building, put parts together, integration, implementation, finished product, hard work, hands on work, build something, practical skills",
      "A developer fits an existing form, address checker and payment button together into a working checkout page.",
    ],
    mason: [
      "Make two parts fit precisely",
      "precision, painstaking work, interface design, compatibility, attention to detail, fine tuning, integration, alignment, hard work, craftsmanship, exact fit",
      "Two teams compare their interfaces field by field until an order passes between them without losing a single detail.",
    ],
    textile: [
      "Weave separate strands together",
      "coordination, interdependence, weaving, combine ideas, collaboration, synthesis, consistency, connected work, narrative, integration, connect the dots, merge ideas, combine information, bringing ideas together",
      "An editor combines three people's chapters into a single account of the launch, keeping the timeline consistent throughout.",
    ],
    fuller: [
      "Clean up messy information",
      "data cleaning, normalize, deduplicate, tidy up, inconsistent formats, data quality, remove duplicates, cleanup, standardize, messy data",
      "One customer appears under four spellings. Before counting customers, the analyst merges those records and standardizes the addresses.",
    ],
    bakery: [
      "Repeat a reliable recipe",
      "repeatability, routine, daily delivery, consistency, recipe, standard operating procedure, reliable process, checklist, predictable output",
      "Every new release goes through the same build, test and packaging steps, whoever happens to be on duty.",
    ],
    press: [
      "Extract the essentials",
      "summary, distill, condense, key takeaways, executive brief, compress, concise writing, reduce noise, simplify, TLDR, summarize, concise summary, cut through noise, simplify complexity",
      "A director has five minutes. I condense a forty-page report into three findings and the decision she needs to make.",
    ],
    treasury: [
      "Know what you can still spend",
      "budget, available funds, funding, cash reserve, remaining balance, budget planning, runway, savings, allocation, financial resources",
      "The project has enough money for two more months. A new hire would shorten that to six weeks.",
    ],
    banker: [
      "Track who paid whom",
      "payments, account balance, banking, transaction history, money transfer, debt, credit, ledger, cash flow, bookkeeping",
      "A freelancer checks the deposits against the invoice list and sees exactly which client still owes a payment.",
    ],
    tax: [
      "Count the recurring costs",
      "overhead, recurring expenses, subscriptions, fixed costs, operating cost, maintenance burden, hidden costs, obligations, budget, ongoing fees",
      "Before buying a new tool, the team adds up the licenses and support fees it is already committed to paying each month.",
    ],
    auction: [
      "Decide who gets a scarce resource",
      "scarcity, competing priorities, bidding, allocation, prioritization, trade-offs, limited capacity, opportunity cost, resource contention",
      "Three projects need the same test lab on Friday. Each lead explains what a delay would cost before the lab assigns the slot.",
    ],
    guild: [
      "Share expertise with peers",
      "community of practice, professional network, peer support, mentorship, shared craft, knowledge exchange, specialists, ask a practitioner, know-how, advice, ask a mentor, find a mentor, professional community, experts, ask for help, seek advice",
      "The only accessibility specialist on a project brings a tricky form to the monthly gathering of designers from other teams.",
    ],
    bazaar: [
      "Browse what's already available",
      "catalog, discover tools, compare options, marketplace, service directory, find a solution, alternatives, shopping, reuse, tool selection",
      "Before building a JSON viewer, I browse the internal tools directory and find one another team already maintains.",
    ],
    customs: [
      "Inspect what crosses a boundary",
      "import, export, compliance check, external access, inspection, screening, approval gate, data validation, third party, incoming files, security, compliance checks, security review, check permissions",
      "The company checks a supplier's file for missing consent fields before allowing those records into the mailing list.",
    ],
    counting: [
      "Make the numbers agree",
      "reconciliation, accounting, audit, balance the books, verify totals, discrepancies, double check, financial reporting, mismatch",
      "The store reports 406 orders but the bank shows 405 payments. A clerk traces the difference to a single canceled sale.",
    ],
    exchange: [
      "Translate between formats",
      "conversion, transform data, currency exchange, format change, adapter, translation, mapping, interoperability, unit conversion",
      "A partner sends prices in cents. An adapter converts them to decimal currency before they appear in the shop.",
    ],
    warehouse: [
      "Hold finished work for delivery",
      "storage, inventory, finished goods, artifact repository, stock, awaiting delivery, release packages, fulfillment, ready to ship",
      "The build is complete. Its signed installer waits in the release store until the customer approves installation.",
    ],
    distribution: [
      "Send one stream to many places",
      "broadcast, fan out, distribution, one to many, routing, shared feed, subscriptions, publish and subscribe, multiple destinations",
      "A single order event updates the stock count, sends a receipt and tells the warehouse to start packing.",
    ],
    spring: [
      "Trace a number to its source",
      "data lineage, original source, provenance, source of truth, raw data, trace back, origin, upstream dependency, first record",
      "The sales chart looks wrong. Following one figure back through the spreadsheet reveals a duplicated row in the source file.",
    ],
    fountain: [
      "Offer something everyone can use",
      "public access, self service, shared resource, free service, accessibility, open data, easy access, common utility, public API",
      "A public status page lets anyone check a train delay without calling the station or signing in.",
    ],
    well: [
      "Work independently offline",
      "independence, local copy, offline access, self sufficiency, local storage, fallback, private supply, autonomy, disconnected work",
      "A field technician keeps a local copy of the repair manual so she can finish a job where there is no signal.",
    ],
    reservoir: [
      "Save capacity for a demand spike",
      "buffer, peak load, reserve capacity, spare resources, surge protection, capacity planning, load balancing, headroom, demand spike",
      "The team holds several servers in reserve for the moment ticket sales open and thousands of visitors arrive together.",
    ],
    cistern: [
      "Protect a backup",
      "backup, disaster recovery, protected copy, redundancy, safe storage, data preservation, recovery plan, archive, restore data, insurance",
      "A studio keeps a second copy of every recording in a separate location and tests restoring a session once a month.",
    ],
    irrigation: [
      "Divide a resource by need",
      "resource allocation, priorities, distribution, scheduling, quotas, capacity sharing, bandwidth, delegation, workload balance, fair share",
      "A manager gives the team with the biggest backlog two extra review slots while keeping one available for emergencies.",
    ],
    dam: [
      "Slow down incoming work",
      "rate limiting, flow control, backpressure, overload prevention, throttle, work in progress limit, queue management, intake control, pace, protect capacity",
      "The importer accepts only fifty files at once so a large upload cannot make the entire service unresponsive.",
    ],
    sewer: [
      "Clear out what is no longer needed",
      "cleanup, garbage collection, remove waste, delete old files, expiration, housekeeping, retention policy, declutter, disposal, purge",
      "A nightly cleanup removes expired previews and abandoned builds before they fill the disk.",
    ],
    hypocaust: [
      "Reveal the work nobody sees",
      "hidden infrastructure, behind the scenes, invisible labor, background service, essential support, maintenance, invisible work, underlying system, foundations",
      "The search box feels instant because a background job quietly rebuilds its index whenever an article changes.",
    ],
    relay: [
      "Follow a message across handoffs",
      "handoff, relay, escalation chain, communication path, intermediaries, message delivery, forwarding, trace a request, chain of responsibility",
      "A refund request passes through the shop, the payment processor and the bank. Each handoff gets a timestamp.",
    ],
    courier: [
      "Make room for urgent deliveries",
      "express delivery, urgent message, fast track, priority queue, time critical, spare capacity, rapid response, expedite, rush order",
      "One delivery slot stays open until late afternoon in case a clinic needs a same-day replacement part.",
    ],
    beacons: [
      "Pass a warning down the line",
      "early warning, alert network, notify everyone, escalation, incident alert, chain reaction, emergency communication, cascading notifications, spread the word",
      "A regional outage alert reaches each local lead, who warns their own team before customers start calling.",
    ],
    crier: [
      "Announce it to everyone at once",
      "broadcast, announcement, all hands, one to many, simultaneous release, public notice, company news, mass communication, shared update",
      "At noon every branch gets the same message about the recall, with the exact wording to use with customers.",
    ],
    letters: [
      "Keep the whole conversation together",
      "message history, correspondence, email thread, inbox, conversation, context, follow up, paper trail, communication log",
      "A new account manager can read the original request, every reply and the final agreement without asking the client to repeat it.",
    ],
    "sealed-letter": [
      "Keep a message private",
      "confidentiality, private communication, privacy, limited access, sensitive information, direct message, intended recipient, discretion, sealed records, security, data protection, keep a secret, sensitive data",
      "A manager shares a review with the employee in a private folder instead of posting it in the team channel.",
    ],
    translator: [
      "Give different teams a common language",
      "translation, glossary, terminology, jargon, shared vocabulary, plain language, localization, misunderstanding, bridge a gap, common language, explain to a nontechnical audience, simplify language, overcome language barriers, bridge communication gaps",
      "Support says a user is active after signing in. Finance means a paying subscriber. The report now names both measures explicitly.",
    ],
    notices: [
      "Show what's happening now",
      "status page, bulletin board, live updates, recent changes, current state, dashboard, incident status, changelog, visibility, announcements",
      "A notice at the top of the portal shows which service is delayed, when the problem began and when to expect an update.",
    ],
    sorting: [
      "Sort requests into the right queues",
      "triage, prioritization, categorization, inbox cleanup, routing, sort tasks, assign tickets, intake, queue, filter requests, prioritize, decide what to do first, prioritize tasks, prioritize work, manage my inbox, task management",
      "The help desk separates urgent outages from access requests and general questions before assigning work.",
    ],
    embassy: [
      "Keep in touch with an outside partner",
      "external partner, liaison, diplomacy, relationship management, point of contact, vendor communication, representation, negotiation, collaboration",
      "Both companies name a contact who can settle small questions about the integration before the next formal review.",
    ],
    port: [
      "Connect to many outside providers",
      "integrations, external services, trading hub, partner network, imports, exports, ecosystem, vendors, gateway, marketplace",
      "A store connects one checkout to six shipping companies and four ways to pay. Each partner can change independently.",
    ],
    navy: [
      "Get a fleet ready to move together",
      "fleet management, readiness, coordinated rollout, mobilization, large operation, synchronized launch, deployment, logistics, preparation",
      "Before the school year begins, an administrator checks that every classroom tablet is charged, updated and assigned.",
    ],
    river: [
      "Connect a local branch to the network",
      "local office, regional hub, last mile, distribution network, branch connection, local integration, transfer point, aggregation, logistics",
      "A neighborhood shop drops all its parcels at the local depot, where they join the national delivery network.",
    ],
    ferry: [
      "Use a temporary workaround",
      "temporary solution, workaround, stopgap, interim bridge, manual transfer, short term fix, temporary connection, fallback, bypass",
      "Until the two systems can talk directly, a clerk imports a file once a day so orders keep moving.",
    ],
    cargo: [
      "Move an unusually large load",
      "bulk transfer, large files, data migration, heavy lifting, massive dataset, bandwidth, special equipment, large workload, import",
      "The photo archive is too large for the regular upload form. The team schedules a separate bulk transfer overnight.",
    ],
    dock: [
      "Take one part out for service",
      "planned maintenance, downtime, maintenance window, repair, servicing, scheduled outage, take offline, upgrade, rotation",
      "The operator moves traffic to the other machines, replaces a faulty disk and returns the repaired server to the pool.",
    ],
    breakwater: [
      "Absorb a shock before it spreads",
      "shock absorber, buffer, resilience, isolation, protection, traffic spike, shield, external disruption, fault tolerance, overload",
      "When a partner retries thousands of orders, a queue absorbs the surge so the checkout stays responsive.",
    ],
    pier: [
      "Make a small specialized connection",
      "specialist source, narrow integration, small connector, niche provider, targeted access, lightweight link, external feed, data source, plug-in",
      "A farm adds a single weather feed from the nearest station to its existing watering schedule.",
    ],
    sails: [
      "Pack what the team will need",
      "equipment, preparation, readiness, prerequisites, supplies, toolkit, enablement, packing list, preflight checklist, launch readiness",
      "Before the field visit, a coordinator checks every kit for a charger, a current map and an offline copy of the survey.",
    ],
    "harbor-master": [
      "Schedule access to a scarce slot",
      "scheduling, resource contention, coordination, booking, traffic control, limited capacity, reservation, dispatch, shared resource, avoid conflicts",
      "Four teams need the same release window. A coordinator assigns each a time and reserves space for a rollback.",
    ],
    "unfinished-bridge": [
      "Name the missing connection",
      "blocker, blocked dependency, missing piece, work in progress, incomplete integration, waiting on another team, almost done, last mile, cannot ship",
      "The checkout works and the warehouse is ready. Orders still cannot ship because no one has connected the two systems.",
    ],
    foundation: [
      "Lay the groundwork",
      "foundation, groundwork, prerequisites, invisible progress, setup, preparation, basics, enabling work, starting from scratch, early investment",
      "The first week produces a test environment and sample data. The team can now build every new screen against a working service.",
    ],
    crane: [
      "Bring in help for the heavy lift",
      "heavy lifting, extra help, difficult work, specialist equipment, additional capacity, leverage, expensive operation, resource needs, scale up",
      "Moving a giant archive would tie up the team for days. They borrow a high-capacity machine for one afternoon.",
    ],
    scaffolding: [
      "Support a change in progress",
      "temporary support, scaffolding, work in progress, incremental change, transition, migration, extension, compatibility layer, construction, provisional solution, training wheels, support during transition, gradual rollout",
      "An adapter lets old checkout screens use the new order service while developers replace the screens one at a time.",
    ],
    engineers: [
      "Prevent a failure before it happens",
      "preventive maintenance, inspection, health check, reliability, risk assessment, infrastructure review, scheduled repair, early detection, technical audit",
      "A routine inspection shows the storage pool will fill in six weeks. The operator schedules an expansion before customers notice.",
    ],
    repair: [
      "Fix a specific fault",
      "bug fix, patch, maintenance, repair, broken feature, troubleshooting, correction, restore function, small fix, technical debt, maintenance work, fix bugs, bug fixing",
      "The receipt prints twice when a cashier presses Enter. One change to the button handler fixes it without redesigning checkout.",
    ],
    demolition: [
      "Remove what has outlived its use",
      "decommission, delete obsolete code, cleanup, retire a feature, simplify, remove technical debt, sunset, dismantle, dead code, deprecation, start over, delete old code, simplify a system",
      "The last customer leaves the old plan. Developers remove its pricing rules, unused screens and monthly report.",
    ],
    restoration: [
      "Modernize one piece at a time",
      "modernization, renovation, refactoring, incremental migration, preserve behavior, legacy system, gradual replacement, renewal, technical debt, upgrade, recover from failure, rebuild, restore a backup",
      "A hospital replaces its appointment system clinic by clinic while existing bookings stay valid.",
    ],
    abandoned: [
      "Find where the work stopped",
      "abandoned project, stalled work, unfinished task, lost momentum, restart, paused project, orphaned code, missing owner, blocked, resume work",
      "A half-finished import tool has no maintainer. The last commit and an unanswered question show the new owner where to resume.",
    ],
    "fire-brigade": [
      "Call the people on duty",
      "on call, incident response, emergency help, escalation, firefighting, responder, urgent support, incident owner, pager, who to call, emergency, production incident, urgent problem",
      "When orders stop arriving at midnight, the runbook gives the name and number of the person covering the warehouse.",
    ],
    fortress: [
      "Protect the most important system",
      "reliability, critical component, protection, core service, stability, resilience, defense, secure foundation, high availability, safeguard, security, keep people out, safe place, risk management",
      "Every sale depends on the order ledger. It gets extra checks, a standby copy and a recovery drill each month.",
    ],
    headquarters: [
      "Coordinate the whole operation",
      "command center, central workspace, coordination, control room, operations hub, project management, leadership, single overview, shared dashboard, VCC, project plan, project tracking, operations, team management",
      "During a release, one workspace shows who owns each service, what has shipped and which decision is still open.",
    ],
    barracks: [
      "See who is available",
      "staffing, capacity, roster, available people, team members, agents, resource pool, workforce, assignment, who is free",
      "A lead checks the roster for an available reviewer who knows the billing system and is working today.",
    ],
    training: [
      "Practice under realistic pressure",
      "training, simulation, drill, rehearsal, practice, safe environment, preparedness, incident exercise, test run, learn by doing, practice makes perfect, improving skills, repetition",
      "The team simulates a failed deployment in a training environment and practices handing control to the backup operator.",
    ],
    armory: [
      "Keep the right tools ready",
      "toolkit, tools, reusable scripts, utilities, automation, specialist equipment, tool selection, resources, developer tooling, ready to use",
      "An on-call engineer opens one familiar folder for the log viewer, diagnostic scripts and service checklists.",
    ],
    "cavalry-stables": [
      "Keep a rapid response team ready",
      "standby, readiness, on call, quick response, emergency capacity, reserve team, rapid deployment, urgent work, preparedness",
      "One support specialist keeps the afternoon free to handle urgent problems during a major customer migration.",
    ],
    watchtower: [
      "Notice trouble early",
      "monitoring, early warning, risk detection, observability, alerts, lookout, anomaly detection, watch for changes, prevention, leading indicators, security, detect a threat, risk, early warning system",
      "A dashboard warns when order processing starts to slow, well before the first customer misses a delivery.",
    ],
    border: [
      "Decide what can pass",
      "access control, permissions, trust boundary, gatekeeper, admission rules, policy enforcement, filtering, allowed access, authorization, limits",
      "A partner may check whether an order shipped, but the application keeps the rest of the customer's account private.",
    ],
    depot: [
      "Protect the emergency reserve",
      "contingency stock, emergency supplies, protected reserve, redundancy, resilience, supply continuity, spare parts, fallback resources, stockpile",
      "A repair team sets aside a small supply of replacement batteries that routine orders cannot consume.",
    ],
    camp: [
      "Create a temporary base",
      "temporary workspace, sandbox, exploration, prototype environment, disposable setup, short term project, quick start, isolated experiment, trial",
      "I clone an unfamiliar project into a disposable workspace, try the build and remove the folder after the investigation.",
    ],
    "imperial-capital": [
      "Put the central idea in view",
      "central topic, main idea, big picture, centerpiece, home base, project overview, strategic focus, whole organization, core concept, central hub",
      "A map of a hospital starts with the patient at its center. Every road explains one part of the patient's visit.",
    ],
    pantheon: [
      "Bring disciplines under one roof",
      "interdisciplinary work, unification, shared platform, many perspectives, collaboration, integration, common space, diversity, umbrella organization",
      "A single design review brings engineers, nurses and patients together to shape the same appointment form.",
    ],
    palace: [
      "Set the strategic direction",
      "executive leadership, authority, strategy, sponsorship, senior management, leadership team, top level decision, mandate, vision",
      "The directors choose which market to enter next. Local teams decide how to serve it.",
    ],
    colosseum: [
      "Face a high-profile challenge",
      "big challenge, public scrutiny, pressure, flagship event, high stakes, ambitious goal, visibility, public launch, audience, main event",
      "The company demonstrates its first live translation service to a packed conference hall with no chance to edit the result.",
    ],
    "great-baths": [
      "Make many services feel like one",
      "integrated service, customer experience, seamless journey, public infrastructure, interconnected systems, end to end, shared facilities, convenience, public service",
      "The traveler buys one ticket and changes from train to bus to ferry without dealing with three separate operators.",
    ],
    arch: [
      "Celebrate crossing the finish line",
      "milestone, celebration, victory, success, launch, graduation, achievement, completion, recognition, finish line, major release, celebrate success, project complete, launch day, done",
      "After the last customer moves to the new platform, the team celebrates the migration and thanks the people who handled the difficult cases.",
    ],
    column: [
      "Show progress over time",
      "timeline, accomplishments, milestones, progress history, retrospective, journey, track record, achievements, sequence, progress report, track progress, celebrate milestones, keep track of progress",
      "A project anniversary page follows the first prototype, the first paying customer and the day the service reached a million orders.",
    ],
    mausoleum: [
      "Remember a retired project",
      "legacy, lessons learned, project closure, sunset, archive, retrospective, tribute, end of life, memorial, past work",
      "When a product closes, its team preserves three decisions worth repeating and two mistakes the next team can avoid.",
    ],
    cathedral: [
      "Build something that outlasts you",
      "long term vision, generational project, legacy, perseverance, sustained effort, hard work, succession, ambitious goal, long horizon, continuity, long term project, ambitious vision, lifelong work, hard work pays off",
      "The first maintainers of a public archive know they will retire before it is complete. They teach the next group how to continue.",
    ],
    "planned-city": [
      "Picture the future state",
      "vision, target architecture, future state, blueprint, roadmap, ideal workflow, master plan, redesign, long term planning, strategy, strategic planning, future vision, long range plan",
      "A drawing shows how the team wants new customers to sign up in two years, including steps that still require manual help today.",
    ],
    expedition: [
      "Explore an unknown problem",
      "discovery, exploration, research, uncertainty, small team, discovery sprint, unknown territory, investigation, learning, first attempt",
      "Two engineers spend three days trying an unfamiliar file format and return with a list of what is possible.",
    ],
    surveyors: [
      "Measure the gap",
      "gap analysis, current state, target state, assessment, baseline, comparison, distance to goal, missing capabilities, progress, estimate",
      "The accessibility team checks each screen against the new standard and counts the remaining fixes before setting a date.",
    ],
    scholars: [
      "Ask specialists to interpret evidence",
      "experts, research group, consultation, specialist knowledge, advice, analysis, subject matter experts, peer review, collective judgment, expert panel, ask the experts, research advice, consult an expert, expert advice, knowledge, trusted experts, expert consultation",
      "A statistician and a nurse review a puzzling result together. A change in how the clinic counted visits explains it.",
    ],
    architects: [
      "Design how the parts fit",
      "system design, architecture, planning, blueprint, interfaces, dependencies, structure, design decisions, systems thinking, technical design, project planning, plan a project, technical planning, systems architecture",
      "Before work begins, the architects agree which service owns an order and how the others will learn when it changes.",
    ],
    builders: [
      "Do the hands-on work",
      "hard work, implementation, construction, execution, teamwork, manual effort, make it happen, build from scratch, delivering results, hands on, get things done, physical labor, hard labor, hard graft, hard working, elbow grease, hard effort, doing the work, difficult work, hard physical work, get things moving, roll up your sleeves, implementation work, hard manual work, build something together",
      "The plans are approved. A crew spends the next month wiring rooms, fitting doors and testing every outlet before opening day.",
    ],
    caravan: [
      "Track a delivery in transit",
      "logistics, transport, shipment, delivery tracking, moving goods, progress, supply chain, handoffs, transit, journey",
      "A distributor follows a shipment from the factory to the regional depot and sees which truck is carrying it today.",
    ],
    pilgrims: [
      "Follow a shared long-term goal",
      "common purpose, dedication, journey, perseverance, commitment, shared vision, long term goal, motivation, persistence, collective effort",
      "A group of colleagues studies together for a year to qualify for the same professional certification.",
    ],
    messengers: [
      "Show what's still on the way",
      "in transit, pending message, asynchronous communication, delivery delay, notification, waiting for a reply, outstanding request, sent but not received, acknowledgment",
      "A customer sent the application yesterday. The department has yet to confirm receipt, so the status stays pending.",
    ],
    delegation: [
      "Represent a larger group",
      "representation, delegates, spokesperson, working group, liaison, stakeholder voice, advocacy, selected representatives, negotiation",
      "Three teachers bring the concerns of an entire district to a meeting about new classroom software.",
    ],
    crowd: [
      "Make the backlog visible",
      "backlog, waiting list, queue, unmet demand, bottleneck, too much work, congestion, accumulated requests, overload, delays, people waiting, too much to do, competing requests, too many requests, backlog management",
      "The support dashboard shows 240 customers waiting for a response, including the time the oldest request has been open.",
    ],
    legion: [
      "Move together toward one goal",
      "teamwork, united effort, coordinated execution, collective action, shared goal, momentum, organized work, discipline, alignment, main effort, working together, shared direction, team effort",
      "For one week every product team tackles the same launch blocker, with a clear assignment for each group.",
    ],
    testudo: [
      "Protect each other through coordination",
      "mutual support, teamwork, collective defense, cooperation, cover for each other, resilience, shared protection, coordination, trust, solidarity, support each other, have someone's back, teamwork under pressure",
      "Every person on the rota has a backup who knows their work. An unexpected absence leaves no customer without support.",
    ],
    line: [
      "Contain the damage",
      "containment, limit impact, boundaries, isolation, stop the spread, fault isolation, guardrails, damage control, blast radius",
      "A faulty report can slow down the reporting server, but a separate queue keeps it from holding up new orders.",
    ],
    cavalry: [
      "Send immediate help",
      "urgent response, rapid intervention, rescue, escalation, crisis team, urgent fix, reinforcements, emergency support, short notice",
      "When a store loses its payment connection on opening day, two specialists leave routine work to get it running again.",
    ],
    scouts: [
      "Check the route first",
      "early exploration, pilot, feasibility, reconnaissance, research, investigate risk, test the waters, trial, preview, due diligence",
      "One branch tries the new process for a week and reports which steps confuse staff before the company expands it.",
    ],
    reserve: [
      "Leave room for surprises",
      "buffer, spare capacity, plan B, contingency, unallocated time, slack, backup team, flexibility, headroom, unexpected work",
      "The team commits to four days of planned work each week, leaving the fifth available for urgent requests.",
    ],
    "military-engineers": [
      "Clear a path for others",
      "remove blockers, unblock a team, enablement, problem solving, obstacle removal, developer productivity, make progress, supporting team, clear the way",
      "Five teams are waiting for test accounts. A platform engineer creates a self-service sign-up page and clears the queue.",
    ],
    "siege-engineers": [
      "Stay with a stubborn problem",
      "hard work, focused effort, persistence, difficult problem, perseverance, sustained pressure, tough challenge, concentration, relentless effort, grind, determination, difficult work, tough work, working hard, keep going, mental effort, tackle a hard problem, hard mental work, dedication, don't give up, keep trying, persistence under pressure",
      "For three weeks two engineers reproduce an intermittent fault, eliminate one explanation at a time and finally isolate the cause.",
    ],
    "supply-train": [
      "Keep essential inputs arriving",
      "ongoing support, logistics, regular deliveries, recurring dependency, replenishment, supply chain, continuity, steady stream, operational support",
      "The research team needs a fresh batch of labeled examples every Friday. A missed delivery stops the next training run.",
    ],
    return: [
      "Bring the lessons home",
      "report back, debrief, knowledge sharing, lessons learned, retrospective, share findings, conclusion, results, close the loop, handover",
      "After a month at a customer site, the visitors show the rest of the team three workarounds they watched people use every day.",
    ],
    pass: [
      "Find the unavoidable bottleneck",
      "critical path, bottleneck, chokepoint, unavoidable step, blocker, single dependency, narrow capacity, constraint, approval delay, hardest step, single point of failure, throughput limit",
      "Every release needs the same specialist's approval. Adding more developers won't help until that review queue gets shorter.",
    ],
    mountains: [
      "Recognize a hard limit",
      "impossible, hard constraint, dead end, cannot proceed, infeasible, non-negotiable limit, barrier, out of bounds, no way through",
      "The device has no network connection in the field. A plan that depends on a live server cannot work there.",
    ],
    forest: [
      "Find a path through complexity",
      "complexity, confused, overwhelmed, lost, unclear direction, tangled dependencies, too many choices, difficult to navigate, no clear path, where to start, analysis paralysis, too much information, overwhelmed by choices, unclear path",
      "The codebase has six ways to create an order. A newcomer cannot tell which one the live app uses.",
    ],
    marsh: [
      "Explain why progress is so slow",
      "friction, slow progress, stuck, tedious work, red tape, hidden effort, technical debt, manual steps, bogged down, hard work, small change big effort, taking too long, slow process, why is everything taking so long, hard to make progress, hidden complexity, overhead, frustrating process, tedious tasks, making progress slowly, slow moving, why is this so hard",
      "Changing one word takes five forms, three approvals and a week of waiting. The map shows where all that time goes.",
    ],
    desert: [
      "Show where support runs out",
      "lack of support, information gap, no documentation, missing resources, isolation, uncertainty, no guidance, knowledge gap, working alone",
      "The setup guide ends at installation. A new developer spends the next day guessing how to run the first test.",
    ],
    gorge: [
      "Make a gap visible",
      "disconnect, gap, missing link, divide, separation, communication gap, disconnected systems, incompatibility, handoff failure, distance",
      "The support team sees customer complaints, but the product team never sees which feature caused them.",
    ],
    flood: [
      "Mark a temporary disruption",
      "interruption, outage, temporary blockage, downtime, delay, disruption, unavailable service, unexpected event, detour, temporary setback",
      "A supplier's ordering system is offline until tomorrow. The usual process can resume as soon as it returns.",
    ],
    volcano: [
      "Flag a risk that could erupt",
      "known risk, looming crisis, ticking time bomb, high impact, sudden failure, potential disaster, instability, latent problem, risk management",
      "The last person who understands payroll is about to retire. One unexpected absence could prevent everyone from being paid.",
    ],
    storm: [
      "Account for forces outside your control",
      "external risk, uncertainty, volatility, disruption, unpredictable conditions, market change, external factors, outside our control, unstable environment",
      "A transport strike changes delivery dates across the country. The team can offer refunds even though it cannot restart the trains.",
    ],
    island: [
      "Show where knowledge is isolated",
      "silo, isolation, disconnected team, knowledge silo, single expert, inaccessible information, working alone, lack of communication, tribal knowledge, bus factor, loneliness, lack of support, remote work, silos, working in isolation",
      "Only one contractor knows how to prepare the annual report. Her notes live on a laptop nobody else can access.",
    ],
    fork: [
      "Choose between two paths",
      "decision, alternatives, trade-offs, dilemma, choice, pros and cons, either or, buy or build, decision paralysis, pick a direction, buy vs build, build or buy, choose between options, crossroads decision, analysis paralysis, choice overload, decision fatigue, making a choice, difficult choice, choose a direction, decide between two options, choose what to do, important decision, hard choice, choose a path",
      "We can repair the old app in a month or spend a year replacing it. The fork shows what each choice postpones.",
    ],
    "stone-bridge": [
      "Build a connection that will last",
      "permanent solution, durable integration, connection, long term fix, stable interface, reliability, bridge a gap, link systems, interoperability",
      "A tested interface replaces a weekly spreadsheet exchange. Both departments agree to support it for the next five years.",
    ],
    "wood-bridge": [
      "Make a lightweight connection",
      "lightweight integration, temporary bridge, quick fix, prototype, simple solution, short term, replaceable adapter, workaround, minimal effort",
      "A small script connects the order form to a shared spreadsheet while the team learns what a full integration should do.",
    ],
    pontoon: [
      "Improvise with what you have",
      "improvisation, resourcefulness, emergency workaround, limited resources, temporary solution, make do, reuse, quick response, contingency",
      "When the registration system fails, volunteers use numbered cards and a shared laptop to keep the queue moving.",
    ],
    collapsed: [
      "Show a broken dependency",
      "broken link, dependency failure, blocker, disconnected service, outage, integration failure, regression, no longer works, blocked, broken connection",
      "A supplier retires the address lookup our order form depends on. Customers can fill their baskets but cannot check out.",
    ],
    crossroads: [
      "Bring several decisions together",
      "decision point, intersection, dependencies, coordination, shared milestone, competing concerns, crossroads, multiple options, critical meeting, decision fatigue, too many choices, too many options, indecision, analysis paralysis, what should I do next",
      "Engineering, finance and support all need the launch date. One meeting settles the date and what each team will deliver.",
    ],
    merge: [
      "Bring work back together",
      "merge branches, consolidate, combine, integration, join forces, converge, shared result, reconcile changes, parallel work, unify",
      "One team changes the account screen while another adds a new sign-in method. They combine both changes for a single release.",
    ],
    bypass: [
      "Go around a known obstacle",
      "workaround, detour, alternative route, unblock, avoid a delay, temporary fix, reroute, fallback, keep moving, blocked path",
      "A broken printer holds up dispatch. The team sends labels to the next floor until a replacement arrives.",
    ],
    switchback: [
      "Break a big task into smaller steps",
      "break it down, small steps, manageable chunks, gradual progress, overwhelming task, incremental plan, task decomposition, milestones, where to start, steep learning curve, make progress, incremental progress, progress in small steps",
      "Moving every customer at once feels impossible. We start with one test account, then ten volunteers, then one region at a time.",
    ],
    loop: [
      "Learn from each round",
      "feedback loop, iteration, continuous improvement, repeat, experiment, refine, cycle, trial and error, measure and adapt, practice, repeated mistakes, improve over time, feedback cycle",
      "Every Friday we test a new onboarding message. The questions people still ask determine what we change the following week.",
    ],
    standard: [
      "Mark where we are now",
      "current position, you are here, current focus, active task, status, present state, work in progress, location, progress marker, what am I doing, where am I, what was I doing, what's next, what matters now, current priority",
      "A flag beside the import step tells the next shift exactly where the migration stands.",
    ],
    construction: [
      "Show work in progress",
      "under construction, in progress, unfinished, actively working, partial completion, not ready, ongoing change, status marker, WIP",
      "The new account screen is visible in the prototype, but its save button is still being wired up.",
    ],
    wreath: [
      "Recognize a verified achievement",
      "verified success, recognition, passed tests, quality assurance, achievement, completed, independently checked, certification, victory, done",
      "A second team repeats the performance test and confirms the improvement. The release earns its wreath.",
    ],
    seal: [
      "Record formal approval",
      "sign off, authorization, certification, formal approval, accepted, verified, permission, endorsement, approval stamp, green light",
      "The editor signs off on the final proof. The printer now has permission to start the full run.",
    ],
    barrier: [
      "Stop until a condition is met",
      "blocked, waiting for approval, prerequisite, hold, stop, cannot proceed, blocked by dependency, gate, pending, access denied, waiting on someone",
      "The update is ready to ship, but publication waits until the translator approves the final screen.",
    ],
    smoke: [
      "Ask for help now",
      "distress signal, urgent help, escalation, red flag, emergency, attention needed, crisis, immediate action, high priority, SOS",
      "A support agent sees several customers charged twice and flags the payment desk for immediate help.",
    ],
    opposition: [
      "Make disagreement visible",
      "conflict, opposing views, competing priorities, disagreement, tension, dissent, conflicting goals, friction, clash, dispute",
      "The privacy team wants shorter retention and analysts want a longer history. Both requests apply to the same records.",
    ],
    hourglass: [
      "Show that time is running out",
      "deadline, urgency, limited time, countdown, time pressure, time blindness, expiration, last chance, time sensitive, running out of time, deadline approaching, racing the clock, not enough time, time management, missed deadline, time running out, not enough hours in the day, procrastination, last minute",
      "The discount expires at noon. A buyer has forty minutes to get approval before the price goes up.",
    ],
    ruins: [
      "Mark what is no longer in use",
      "obsolete, abandoned, legacy, retired, broken, remnants, deprecated, discarded, past failure, no longer maintained",
      "An old reporting page is still bookmarked across the company even though nobody has updated its numbers in a year.",
    ],
    fog: [
      "Keep the unknowns visible",
      "uncertainty, unknowns, open questions, missing information, unclear requirements, assumptions, ambiguity, blind spots, risk, incomplete picture, confusion, unclear goals, can't see ahead, lack of clarity",
      "The team has agreed on a price, but nobody knows what happens to existing subscriptions. That part of the plan stays open.",
    ],
    "punic-harbor": [
      "Keep several teams ready around one hub",
      "operations center, coordinated readiness, shared infrastructure, standby teams, fleet, central hub, dispatch, multiple teams, quick deployment",
      "Three regional response teams share a dispatch desk. The coordinator can send whichever crew is closest to the next call.",
    ],
    "punic-merchants": [
      "Reach many independent markets",
      "partner network, international trade, market expansion, multiple channels, sales network, distribution, resellers, global reach, diversification",
      "A small publisher sells through local booksellers in twelve countries. Each partner knows a different audience.",
    ],
    "punic-city": [
      "Protect the core while staying open",
      "protected center, public interface, separation, controlled access, open platform, external connections, safeguard, boundaries, internal operations",
      "Customers can track their deliveries through a public portal while the warehouse's internal controls stay private.",
    ],
    elephants: [
      "Weigh power against mobility",
      "heavyweight solution, expensive resource, big investment, powerful tool, cumbersome process, trade-off, difficult to change, heavy machinery, limited flexibility",
      "The company owns a machine that can print a million labels an hour. Setting it up for a hundred samples takes all morning.",
    ],
    "punic-expedition": [
      "Reach the goal by a different route",
      "alternative strategy, unconventional approach, new channel, indirect path, pivot, creative solution, change direction, reach a new market, lateral thinking",
      "When stores decline to stock a new game, the makers reach players through local clubs and mail orders instead.",
    ],
    "numidian-scouts": [
      "Look beyond the usual signals",
      "horizon scanning, weak signals, emerging trends, early signs, market research, outside perspective, early warning, exploration, watch for change",
      "The product team follows questions in small developer forums to spot a new use for its tool before sales figures show it.",
    ],
    "numidian-riders": [
      "Give a small team freedom to act",
      "autonomy, agility, independent action, quick decisions, small team, flexibility, empowered team, local response, rapid change",
      "A regional lead can move a shipment to another carrier immediately when a road closes, without waiting for headquarters.",
    ],
    "numidian-hill": [
      "Stay independent beside a larger neighbor",
      "autonomy, local control, independence, small business, partnership, self governance, neighboring team, separate operations, self reliance",
      "A small studio shares a distributor with a much larger publisher while keeping its own release schedule.",
    ],
    "numidian-camp": [
      "Move the team where the work is",
      "mobile team, temporary assignment, flexible workspace, relocation, field support, rotating staff, adaptable team, changing priorities, remote work",
      "A training crew spends one week at each branch, moving on once the local staff can teach the next group.",
    ],
    phalanx: [
      "Keep every part in step",
      "alignment, interdependence, synchronized work, tightly coupled, coordination, weak link, discipline, teamwork, shared timing, fragile chain",
      "The broadcast depends on captions, sound and pictures arriving together. A delay in any one stream breaks the experience.",
    ],
    "macedonian-palace": [
      "Put coordination in one person's hands",
      "central authority, unified command, single decision maker, leadership, coordination, accountability, centralization, governance, chain of command",
      "Several local organizers run their own events, but one director settles clashes in the national schedule.",
    ],
    "macedonian-camp": [
      "Wait for a common start signal",
      "standby, launch readiness, staging area, synchronized start, coordinated deployment, waiting for approval, preparation, go live, mobilization",
      "The campaign pages are ready in six languages. Every office waits for the same announcement before publishing.",
    ],
    "macedonian-siege": [
      "Bring specialist equipment to the job",
      "specialized tools, resources, complex project, technical equipment, heavy machinery, preparation, unusual requirements, logistics, expert support",
      "A bridge inspection needs a lifting platform and specialist cameras. The crew books them before choosing the inspection date.",
    ],
    oppidum: [
      "Organize neighboring groups locally",
      "local hub, community center, coordination, shared services, regional collaboration, cooperative, meeting place, local government, shared infrastructure",
      "Five small libraries share a repair desk and a delivery van while keeping their own collections.",
    ],
    ramparts: [
      "Build a simple first defense",
      "quick protection, practical safeguards, local resources, limited budget, basic defense, guardrails, boundary, temporary measures, available tools",
      "The team uses its existing review checklist to catch mistaken shipments while it waits for a better scanner.",
    ],
    "gallic-workshops": [
      "Keep expertise close to the work",
      "local expertise, practical know-how, self service, craftsmanship, skilled workers, peer help, decentralized support, local knowledge, apprenticeship",
      "Each branch trains a technician to fix the most common faults so staff need not wait for a visit from head office.",
    ],
    assembly: [
      "Give independent groups a voice",
      "participatory decision, representatives, open discussion, stakeholder meeting, community, shared concern, consensus building, independent groups, collaboration",
      "Representatives from six clubs compare their evening schedules before deciding how to share the same room.",
    ],
    "war-bands": [
      "Coordinate teams that keep their autonomy",
      "federation, coalition, distributed leadership, autonomous teams, loose coordination, independent groups, joint effort, collaboration, shared mission",
      "Three agencies agree on a single response plan. Each agency still assigns its own people and runs its own shifts.",
    ],
    roundhouses: [
      "Start with familiar practices",
      "existing habits, familiar workflow, local culture, adoption, tradition, community knowledge, ease of use, change management, gradual change",
      "The new booking tool keeps the same color codes as the paper calendar, so staff recognize the shifts immediately.",
    ],
    earthwork: [
      "Put a boundary around an experiment",
      "sandbox, limited scope, pilot, safe experiment, controlled trial, isolation, containment, test group, small scale",
      "A shop tests a new pricing rule in one branch for seven days, leaving every other store unchanged.",
    ],
    hillfort: [
      "Use the advantages you already have",
      "natural advantage, leverage existing strengths, strategic position, protection, existing resources, resilience, local context, built in safeguards, opportunity",
      "A community center hosts evening classes in a building that already has lighting, parking and a staffed entrance.",
    ],
    chariot: [
      "Move quickly between work sites",
      "mobility, rapid transfer, fast travel, field service, speed, messenger, mobile specialist, remote sites, quick turnaround",
      "One technician travels between three clinics carrying replacement parts, finishing urgent repairs before the regular delivery van arrives.",
    ],
    longhouses: [
      "Share space and daily resources",
      "shared workspace, co-working, living together, community, pooling resources, common facilities, cooperation, shared tools, mutual support",
      "Independent makers rent a single workshop and split the cost of the equipment none could afford alone.",
    ],
    "forest-camp": [
      "Pause and regroup",
      "regroup, take stock, uncertainty, pause, unfamiliar territory, replan, recovery, reassess, changing conditions, get bearings",
      "Halfway through an unfamiliar project, the team stops for an afternoon to compare notes and decide what to investigate next.",
    ],
    "shield-wall": [
      "Cover gaps for each other",
      "mutual aid, backups, teamwork, coverage, redundancy, collaboration, resilience, neighboring teams, support each other, continuity",
      "Two support teams agree to take each other's calls during shift changes, closing a daily fifteen-minute gap.",
    ],
    ford: [
      "Find a practical crossing",
      "workaround, informal connection, limited access, alternative route, temporary opportunity, bridge a gap, practical solution, timing, safe passage",
      "Two older systems have no direct integration, but both understand a simple text file. The operators use that common format.",
    ],
    "dacian-fort": [
      "Protect one asset in layers",
      "layered protection, multiple safeguards, redundancy, defense in depth, critical asset, checks and balances, protected resource, risk reduction, controlled access",
      "The archive has controlled entry, copies in separate locations and a regular recovery drill. A single failure cannot erase it.",
    ],
    terraces: [
      "Build usable stages on difficult ground",
      "incremental progress, phased delivery, small wins, manageable steps, constraints, difficult project, gradual improvement, staged construction, adaptation",
      "The town opens one accessible section of a hillside park each year so residents can use it before the whole project is finished.",
    ],
    "hill-sanctuary": [
      "Agree on what must be preserved",
      "shared values, preservation, neutral ground, stewardship, common interest, respect, protected space, heritage, collective responsibility",
      "Two departments disagree on the redesign, but both insist the public archive must remain free to everyone.",
    ],
    "dacian-path": [
      "Follow a single-file process",
      "sequential work, one at a time, bottleneck, dependency chain, critical path, waiting in line, limited throughput, single lane, serial processing",
      "Only one team can run a full test on the shared device. Every late finish pushes the next booking back.",
    ],
    archers: [
      "Adjust while moving",
      "adaptability, changing requirements, flexibility, iteration, responsive strategy, rapid feedback, adjust course, moving target, uncertainty",
      "A delivery team changes its route throughout the day as traffic reports arrive, without sending every driver back to the depot.",
    ],
    cataphracts: [
      "Commit when an opening appears",
      "decisive action, seize an opportunity, concentrated effort, timing, momentum, focused resources, breakthrough, commitment, scale up",
      "A trial doubles repeat orders. The company moves its strongest sales team onto that market while demand is still rising.",
    ],
    "parthian-town": [
      "Operate far from support",
      "remote operation, limited resources, scarcity, self sufficiency, resilience, remote team, local capacity, offline work, independence",
      "A field office keeps spare parts and repair instructions on site because the nearest supplier is two days away.",
    ],
    "camel-route": [
      "Connect distant groups on a schedule",
      "long distance, scheduled delivery, intermittent connection, reliable transfer, offline sync, remote locations, batch updates, logistics, regular supply",
      "A research station sends its readings in one weekly upload when the satellite connection is available.",
    ],
    iwan: [
      "Show an alternative design tradition",
      "alternative architecture, different approach, design language, cultural perspective, unfamiliar model, different rules, design patterns, outside perspective, comparison",
      "A visiting designer shows how a right-to-left interface changes navigation, reading order and the placement of familiar controls.",
    ],
    "sasanian-city": [
      "Control entry to an independent system",
      "self contained system, autonomy, controlled access, interface, integration boundary, permissions, gateway, independent platform, encapsulation",
      "The payroll platform accepts approved time sheets through one documented interface. Other teams cannot change its internal records directly.",
    ],
    "sasanian-horse": [
      "Protect something valuable in transit",
      "protected transport, chain of custody, secure transfer, continuity, migration safety, safeguards, handover, valuable asset, moving data",
      "When a museum lends a painting, a named custodian signs for it at each handoff and records its condition.",
    ],
    "fire-temple": [
      "Keep a practice alive across handovers",
      "continuity, shared ritual, tradition, succession planning, knowledge transfer, culture, stewardship, leadership change, preserve values",
      "Every outgoing editor teaches the next one how to verify corrections, keeping the paper's standards intact through each handover.",
    ],
    avenue: [
      "Make the main route obvious",
      "navigation, main path, wayfinding, discoverability, clear flow, user journey, primary connection, information architecture, ease of use",
      "A single visible path takes a new customer from choosing a plan through payment to their first project.",
    ],
    "caravan-court": [
      "Let different networks exchange value",
      "exchange hub, intermediary, meeting point, partnerships, connections, marketplace, shared network, transfer, collaboration, matchmaking",
      "Independent suppliers and local shops meet at a monthly fair to arrange orders directly with people they would otherwise never meet.",
    ],
    "palmyra-gate": [
      "Mark a change of rules",
      "transition point, gateway, handoff, boundary, new environment, change of context, entry point, move between systems, jurisdiction",
      "Once a parcel crosses the border, a different carrier takes over and the tracking number changes.",
    ],
    wagons: [
      "Regroup before the next move",
      "temporary base, regroup, stopgap, short break, interim solution, mobile team, flexible plans, between projects, temporary shelter, pause and reassess",
      "While the new office is being fitted out, the team rents desks for a month and keeps everything it needs in three rolling cases.",
    ],
    migration: [
      "Help people through a move",
      "migration, switching platforms, relocation, transition, change management, onboarding, moving house, adoption, people affected, switching costs",
      "Changing payroll systems means six hundred people have to find their new payslips. The team sets aside time to walk them through it.",
    ],
    "gothic-town": [
      "Make a temporary arrangement permanent",
      "settling in, permanent home, stability, lasting solution, long term support, establish a team, roots, permanent infrastructure, stable platform, put down roots",
      "After three years of borrowing space, the food bank signs a lease and installs cold storage of its own.",
    ],
    "mixed-army": [
      "Bring different specialties together",
      "cross functional team, diverse skills, specialists, multidisciplinary, combine strengths, collaboration, different backgrounds, joint effort, integration, complementary skills",
      "A nurse, a translator and a software engineer sit down together to fix the hospital's intake form.",
    ],
    "domed-church": [
      "Keep a tradition alive through change",
      "continuity, tradition, heritage, culture, preserve values, adaptation, rituals, long history, legacy, institutional identity",
      "The newsroom moves online but keeps the morning meeting where the youngest reporter gets to pitch first.",
    ],
    constantinople: [
      "Protect the link between two worlds",
      "critical hub, strategic position, bridge between teams, resilience, redundancy, defense in depth, shared infrastructure, gateway, business continuity, protect connections",
      "Two hospitals exchange records through one service. They install a backup at a third site so neither loses access during an outage.",
    ],
    "harbor-chain": [
      "Close just the affected entrance",
      "selective shutdown, circuit breaker, feature flag, access control, quarantine, containment, isolate a fault, block traffic, kill switch, limit damage",
      "A bad import starts creating duplicate invoices. The team turns off uploads while customers continue to pay existing bills.",
    ],
    rumeli: [
      "Control a narrow passage",
      "chokepoint, bottleneck, gatekeeper, dependency, single point of failure, concentration of power, network control, leverage, access, critical path",
      "Every branch sends its orders through the same freight terminal. A two-hour closure there delays deliveries across the country.",
    ],
    "ottoman-camp": [
      "Prepare for a long operation",
      "mobilization, sustained effort, long campaign, equipment, staffing, preparation, resource planning, shift planning, endurance, logistics",
      "The migration will take six weekends. Before the first one, the lead books equipment, assigns shifts and arranges days off.",
    ],
    standoff: [
      "Break a deadlock",
      "deadlock, stalemate, conflicting priorities, disagreement, opposing views, impasse, difficult decision, can't agree, trade off, competing proposals, make a difficult decision, make a tough choice, tough decision",
      "Sales wants a fixed launch date. Engineering wants another test cycle. Neither side can change the schedule on its own.",
    ],
    race: [
      "See which approach gets there first",
      "competition, race against time, parallel projects, prototypes, same goal, competing solutions, speed to market, duplicate effort, alternatives, benchmark",
      "Two teams have until Friday to demonstrate a faster checkout. One removes screens and the other fills them in automatically.",
    ],
    siege: [
      "Keep going under constant pressure",
      "overload, burnout, under pressure, constant interruptions, service strain, stress, overwhelmed, demand spike, capacity limits, too many requests, keep getting interrupted, getting interrupted, too much work, drowning in work, constant distractions, interruptions, work overload",
      "The support queue grows faster than people can answer it. Even staff working late have stopped seeing the bottom of the list.",
    ],
    blockade: [
      "Show who you are waiting for",
      "blocked, waiting on another team, external dependency, approval delay, blocker, stalled, vendor delay, can't proceed, waiting for access, outside control, waiting for another team, blocked by another team, waiting for approval, waiting for someone else, blocked by a vendor",
      "The app is ready to ship. Only the payment provider can enable the production account, and the request is still unanswered.",
    ],
    encircled: [
      "Find a way out when options run low",
      "cornered, no good options, trapped, lock in, limited choices, last resort, no escape route, running out of time, high risk, crisis",
      "The vendor is ending support next month, the replacement is late and the old system cannot run on the new machines.",
    ],
    reinforcements: [
      "Get another pair of hands",
      "extra help, staffing, support, more people, spare capacity, help is coming, backup team, share workload, ask for help, relief, find help, get help, someone to help, need help",
      "When the morning shift falls behind, three people from the next department come over to clear the backlog.",
    ],
    retreat: [
      "Go back to a safe position",
      "rollback, back out, revert, stop losses, change course, fallback plan, abandon an approach, step back, regroup, undo changes",
      "Orders start failing after the release. The team restores yesterday's version and takes the afternoon to investigate.",
    ],
    truce: [
      "Pause the argument to check the facts",
      "ceasefire, conflict resolution, agree to pause, negotiation, de-escalation, cooling off, gather evidence, temporary agreement, mediation, resolve tension",
      "Instead of arguing about whose numbers are right, both teams agree to count the same ten orders by hand tomorrow.",
    ],
    alliance: [
      "Join forces on a shared goal",
      "partnership, cooperation, collaboration, shared goals, coalition, strategic alliance, pool resources, common cause, joint venture, work together, build trust, collaboration between teams, relationships",
      "Two small museums combine their budgets to hire a conservator neither could afford alone.",
    ],
    occupied: [
      "Show who controls a shared dependency",
      "ownership, central control, gatekeeper, shared dependency, monopoly, decision rights, power imbalance, single approver, bottleneck, permission",
      "Six product teams use the same design system. Only one group has permission to publish a fix.",
    ],
    battlefield: [
      "Look at what a failed effort left behind",
      "postmortem, failure analysis, lessons learned, retrospective, abandoned project, aftermath, cleanup, sunk cost, what went wrong, salvage",
      "After a failed rollout, the team sorts out which scripts can be reused and which customer accounts still need repair.",
    ],
    captured: [
      "Show what changed hands",
      "transfer of ownership, takeover, handover, reassignment, change of control, acquisition, new owner, change in responsibility, transfer rights, custody",
      "On Monday, the platform group takes over the billing service, its budget and the phone that rings at night.",
    ],
    "broken-supply": [
      "Trace a stoppage to a missing input",
      "missing dependency, supply shortage, missing input, stockout, broken pipeline, blocked work, upstream failure, resource shortage, missing data, interruption",
      "The daily report has gone blank. The analyst traces it back to a source file that stopped arriving on Tuesday.",
    ],
    divided: [
      "Show the cost of splitting attention",
      "too many projects at once, too many tasks, divided attention, multitasking, context switching, scattered focus, spread too thin, competing priorities, overcommitted, unfinished work, juggling projects, overwhelmed, too many things to do, too many things at once, too many open tabs, too much work, doing too much, losing focus, distraction, distracted, scattered attention, lose focus, lack of focus, too much to do, can't focus, too many things on my plate, overwhelmed with work, start but never finish, switching tasks, juggling too many tasks",
      "Five projects have each had a few hours of work this week. None has had the two uninterrupted days it needs to finish.",
    ],
    "war-council": [
      "Decide together under pressure",
      "emergency meeting, incident response, crisis management, urgent decision, action plan, war room, triage, rapid coordination, strategy, who's in charge",
      "With an hour left before doors open, the organizers meet backstage to decide whether to move the concert indoors.",
    ],
    "library-plot": [
      "Decide who the first guide is for",
      "documentation plan, audience, scope, knowledge base, starting from scratch, writing brief, content strategy, user needs, first draft, what to document",
      "Before starting a wiki, the team asks three new hires which questions they had to ask a colleague in their first week.",
    ],
    "library-foundation": [
      "Organize knowledge before it grows",
      "information architecture, taxonomy, sources, documentation structure, categories, knowledge organization, naming conventions, source material, organize notes, classification",
      "The first twenty support notes get a common format, a home by subject and a link to the original case.",
    ],
    "library-small": [
      "Give a beginner a place to start",
      "getting started, onboarding, beginner guide, first day, quick start, essentials, starter kit, new hire, learn the basics, first steps, first day on the job, new team member, welcome guide",
      "A new teammate follows a one-page guide to sign in, run the app and make a first change before lunch.",
    ],
    "library-active": [
      "Show how to do the work",
      "practical knowledge, know-how, how to, worked examples, documentation, procedures, playbook, runbook, instructions, cookbook, self service, tutorials, practical advice, step by step, learn how, how do I do this, instructions that work",
      "The refund instructions include a sample order. A new agent can practice on it before touching a customer's account.",
    ],
    "library-expanded": [
      "Make many collections searchable together",
      "unified search, knowledge sharing, growing documentation, shared knowledge base, discovery, find information, federated search, cross team knowledge, central index, single search, find what I need, information overload, search across teams",
      "Searching for parental leave brings up the company policy and the right local form, even though two offices maintain them separately.",
    ],
    "library-neglected": [
      "Spot instructions nobody maintains",
      "outdated documentation, stale knowledge, broken links, obsolete instructions, missing owner, maintenance debt, information decay, old wiki, out of date, untrusted information, old instructions, outdated guide, stale docs, knowledge decay, losing knowledge, nobody maintains this",
      "A new hire spends an hour looking for a button that disappeared two releases ago. The setup guide still shows it.",
    ],
    "library-fire": [
      "Save knowledge before it disappears",
      "knowledge loss, urgent backup, key person risk, knowledge transfer, single point of failure, handover, employee leaving, rescue, tribal knowledge, bus factor, capture expertise, person leaving, losing expertise, only one person knows",
      "The only person who knows how to close the books is retiring on Friday. A colleague records the last walkthrough and tries it herself.",
    ],
    "library-ruins": [
      "Name the gaps in the record",
      "lost knowledge, missing history, undocumented decisions, missing records, forgotten context, institutional memory, why was this done, lost rationale, knowledge gap, lost documentation, forgotten decisions, no one remembers why, lost information",
      "An exception in the pricing rules is ten years old. The ticket is gone and nobody remembers which customer needed it.",
    ],
    "library-restored": [
      "Make old knowledge trustworthy again",
      "recover knowledge, restore documentation, rebuild context, verify instructions, update the wiki, repair broken links, reconstruct history, knowledge recovery, assign ownership, fact checking",
      "A maintainer follows the old release guide on a clean laptop, replaces the steps that fail and puts her name at the top for future questions.",
    ],
  };

  /** @param {unknown} value @returns {string} */
  const words = (value) =>
    String(value || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const entries = records.map(
    ([id, name, purpose, keywords, family = "Original landmarks"]) => {
      const [idea, phrases, example] = Object.hasOwn(analogies, id)
        ? analogies[id]
        : [purpose, "", ""];
      const tags = Object.freeze(
        phrases
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      );
      const sound = sounds.get(id) || "street";
      return Object.freeze({
        id,
        name,
        purpose,
        keywords,
        family,
        sound,
        idea,
        tags,
        example,
        seedParams: seedFor(id, sound),
        search: words(
          [id, name, purpose, keywords, family, idea, ...tags, example].join(
            " ",
          ),
        ),
      });
    },
  );
  const byFile = new Map(entries.map((entry) => [entry.id + ".webp", entry]));
  /** @param {string} url @returns {AtlasArt|undefined} */
  const find = (url) =>
    byFile.get(String(url).split(/[?#]/)[0].split("/").pop());

  // Keep "no", "without", "too many", etc. They carry meaning. Phrase
  // comparisons always use the full query, including short connecting words.
  const filler = new Set(
    (
      "a an the i im ive we our my you your me us it this that these those " +
      "and or to of at in for is are has have had was be been do does did can could will would should please " +
      "find need want looking like where what how who which why from with by on about something " +
      "show express represent give suggest tell there any some so really"
    ).split(" "),
  );
  /** @param {string} input @returns {AtlasQuery} */
  function parse(input) {
    const phrase = words(input)
      .replace(/\bhardwork\b/g, "hard work")
      .replace(/\bknowhow\b/g, "know how")
      .replace(/\bteam work\b/g, "teamwork");
    const all = [...new Set(phrase.split(" ").filter(Boolean))];
    const important = all.filter(
      (t) => !filler.has(t) || (t === "how" && all.includes("know")),
    );
    return { phrase, terms: important.length ? important : all };
  }

  // A bounded optimal-string-alignment distance. Swapping two adjacent
  // letters costs one edit. Skip unlikely lengths before allocating rows.
  /** @param {string} a @param {string} b @returns {boolean} */
  function closeEnough(a, b) {
    const limit = a.length >= 8 ? 2 : 1;
    if (
      a.length < 4 ||
      a.length > 36 ||
      b.length < 4 ||
      Math.abs(a.length - b.length) > limit
    )
      return false;
    let prev2,
      prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(
          prev[j] + 1,
          row[j - 1] + 1,
          prev[j - 1] + Number(a[i - 1] !== b[j - 1]),
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          d = Math.min(d, prev2[j - 2] + 1);
        row.push(d);
        best = Math.min(best, d);
      }
      if (best > limit) return false;
      prev2 = prev;
      prev = row;
    }
    return prev[b.length] <= limit;
  }
  /** @param {string} token @returns {string} */
  function singular(token) {
    if (token.length < 4 || /(?:ss|us|is)$/.test(token)) return token;
    return token
      .replace(/ies$/, "y")
      .replace(/(ch|sh|x|z)es$/, "$1")
      .replace(/s$/, "");
  }
  // Retain the simple predicate API for consumers filtering plain text.
  /** @param {string} text @param {string} query @returns {boolean} */
  function matches(text, query) {
    const tokens = words(text).split(" ");
    return parse(query).terms.every(
      (t) =>
        tokens.some((w) => w.startsWith(t) || singular(w) === singular(t)) ||
        tokens.some((w) => closeEnough(t, w)),
    );
  }

  /**
   * Build a local inverted index once per collection or open map panel.
   * Input records keep their identity. Two places can share the same artwork.
   * A hit returns all the caller's fields plus score and the best related tag.
   * Highest field weight wins per term, so a long story or repeated keyword
   * cannot swamp an exact label. Empty searches preserve document order.
   * @param {AtlasSearchRecord[]} items
   * @returns {AtlasSearch}
   */
  function makeIndex(items) {
    const tokens = new Map();
    const docs = items.map((item) => {
      const e = item.entry || {};
      const doc = {
        item,
        names: [],
        phrases: new Map(),
        short: new Map(),
        body: words(item.text),
      };
      /**
       * @param {string|undefined} value
       * @param {number} weight
       * @param {string} [tag]
       * @returns {string|undefined}
       */
      function add(value, weight, tag = "") {
        const phrase = words(value);
        if (!phrase) return;
        for (const token of phrase.split(" ")) {
          if (!tokens.has(token)) tokens.set(token, new Map());
          const posting = tokens.get(token);
          if (!posting.has(doc) || posting.get(doc).weight < weight)
            posting.set(doc, { weight, tag });
        }
        return phrase;
      }
      for (const name of [item.label, item.name, e.name, e.id, item.id]) {
        const phrase = add(name, 10);
        if (phrase) doc.names.push(phrase);
      }
      // Order the tags from central uses to more distant associations.
      // This breaks ties between several perfect matches for "hard work".
      for (const [i, tag] of (e.tags || []).entries()) {
        const rank = 1 / (1 + i);
        const { phrase, terms } = parse(tag);
        add(phrase, 9 + rank, tag);
        doc.phrases.set(phrase, { tag, rank });
        if (terms.length > 1) doc.short.set(terms.join(" "), { tag, rank });
      }
      add(item.keywords, 10);
      doc.idea = add(e.idea, 8);
      add(e.keywords, 7);
      add(e.purpose, 6);
      add(item.group, 6);
      add(e.family, 4);
      add(doc.body, 5);
      add(e.example, 2);
      return doc;
    });
    const vocabulary = Array.from(tokens.keys(), (key) => ({
      key,
      base: singular(key),
    }));

    // Prefixes support search as you type. Only pay for edit distance
    // when a word has no direct match. A short word cannot become a typo.
    /** @param {string} term @returns {AtlasSearchTerm} */
    function matchWord(term) {
      const choices = new Map();
      const corrections = new Set();
      /** @param {string} key @param {number} ratio @returns {void} */
      const collect = (key, ratio) => {
        for (const [doc, { weight, tag }] of tokens.get(key)) {
          const points = weight * ratio;
          if (!choices.has(doc) || choices.get(doc).points < points)
            choices.set(doc, { points, tag });
        }
      };
      if (tokens.has(term)) collect(term, 1);
      const root = singular(term);
      for (const { key, base } of vocabulary) {
        if (key === term) continue;
        if (base === root) collect(key, 0.96);
        else if (term.length >= 3 && key.startsWith(term)) collect(key, 0.72);
      }
      if (!choices.size && term.length >= 4)
        for (const { key } of vocabulary)
          if (closeEnough(term, key)) {
            corrections.add(key);
            collect(key, 0.67);
          }
      return {
        choices,
        token:
          corrections.size === 1 ? corrections.values().next().value : term,
      };
    }
    return (query) => {
      const { phrase, terms } = parse(query);
      if (!phrase) return docs.map((d) => ({ ...d.item, score: 0, tag: "" }));
      // Cap work for pasted paragraphs. Full names and tags still get
      // their boost. A partial answer must cover most of a longer request.
      const lookup = terms.slice(0, 16).map(matchWord);
      const core = lookup.map((r) => r.token).join(" ");
      const min =
        lookup.length < 3 ? lookup.length : Math.ceil(lookup.length * 0.65);
      const hits = [];
      for (const doc of docs) {
        const found = lookup.map((r) => r.choices.get(doc)).filter(Boolean);
        if (found.length < min) continue;
        const name = doc.names.some(
          (s) => s === phrase || s.replace(/^the /, "") === phrase,
        );
        const match =
          doc.phrases.get(phrase) ||
          doc.phrases.get(core) ||
          doc.short.get(core);
        const boost = name
          ? 80
          : doc.idea === phrase
            ? 60
            : match
              ? 42 + 3 * match.rank
              : doc.names.some((n) => n.startsWith(phrase + " "))
                ? 15
                : phrase.includes(" ") &&
                    (" " + doc.body + " ").includes(" " + phrase + " ")
                  ? 12
                  : 0;
        const score =
          boost + found.reduce((sum, f) => sum + f.points, 0) / lookup.length;
        hits.push({
          ...doc.item,
          score,
          tag: match?.tag || found.find((f) => f.tag)?.tag || "",
          full: found.length === lookup.length,
        });
      }
      const full = hits.some((h) => h.full);
      const strong = hits.some((h) => h.score >= 5 && (h.full || !full));
      const direct = hits.some((h) => h.score >= 40);
      // Drop coincidental single words in examples when an explicit
      // association exists. Never demote a full authored phrase.
      const floor = direct ? (lookup.length > 1 ? 7 : 5) : 3;
      return hits
        .filter((h) => (h.full || !full) && (!strong || h.score >= floor))
        .sort((a, b) => b.score - a.score);
    };
  }

  // Build on first use so readers who never open the finder pay no cost
  // for constructing its vocabulary.
  let all;
  /** @param {string} query @returns {AtlasSearchHit[]} */
  function search(query) {
    if (!all) all = makeIndex(entries.map((entry) => ({ entry })));
    return all(query);
  }
  const catalog = Object.freeze({
    entries: Object.freeze(entries),
    find,
    matches,
    profiles,
    seedFor,
    makeIndex,
    search,
  });
  if (typeof module === "object" && module.exports) module.exports = catalog;
  else root.RomanAtlasBuildings = catalog;
})(globalThis);
