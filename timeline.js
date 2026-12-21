const TIMELINE_ORDER = [
    66, // Eyes of Wakanda
    7, // Captain America: Il primo Vendicatore
  8, // One-Shot: Agent Carter
  110, // Agent Carter - Stagione 1
  114, // Agent Carter - Stagione 2
  28, // Captain Marvel
  1, // Iron Man
  3, // Iron Man 2
  2, // L'incredibile Hulk
  5, // One-Shot: Scena comica nel raggiungere il martello di Thor
  6, // Thor
  4, // One-Shot: Il Consulente
  9, // The Avengers
  10, // One-Shot: Item 47
  11, // Iron Man 3
  12, // One-Shot: Viva il Re (All Hail the King)
  13, // Thor: The Dark World
  108, // Agents of S.H.I.E.L.D. - Stagione 1
  14, // Captain America: The Winter Soldier
  15, // Guardiani della Galassia
  24, // Guardiani della Galassia Vol. 2
  44, // I Am Groot - Stagione 1
  52, // I Am Groot - Stagione 2
  109, // Agents of S.H.I.E.L.D. - Stagione 2
  111, // Daredevil - Stagione 1
  113, // Jessica Jones - Stagione 1
  16, // Avengers: Age of Ultron
  17, // Ant-Man
  18, // WHIH Newsfront
  115, // Daredevil - Stagione 2
  112, // Agents of S.H.I.E.L.D. - Stagione 3
  118, // Luke Cage - Stagione 1
  19, // Captain America: Civil War
  20, // Black Widow
  21, // Black Panther
  119, // Iron Fist - Stagione 1
  22, // Spider-Man: Homecoming
  120, // The Defenders
  117, // Agents of S.H.I.E.L.D.: Slingshot
  122, // The Punisher - Stagione 1
  23, // Doctor Strange
  116, // Agents of S.H.I.E.L.D. - Stagione 4
  125, // Jessica Jones - Stagione 2
  126, // Cloak & Dagger - Stagione 1
  121, // Inhumans
  127, // Luke Cage - Stagione 2
  128, // Iron Fist - Stagione 2
  123, // Runaways - Stagione 1
  25, // Thor: Ragnarok
  129, // Daredevil - Stagione 3
  132, // Cloak & Dagger - Stagione 2
  130, // Runaways - Stagione 2
  131, // The Punisher - Stagione 2
  124, // Agents of S.H.I.E.L.D. - Stagione 5
  134, // Jessica Jones - Stagione 3
  135, // Runaways - Stagione 3
  26, // Ant-Man and the Wasp
  27, // Avengers: Infinity War
  133, // Agents of S.H.I.E.L.D. - Stagione 6
  136, // Agents of S.H.I.E.L.D. - Stagione 7
  137, // Helstrom
  29, // Avengers: Endgame
  34, // Loki - Stagione 1
  53, // Loki - Stagione 2
  32, // WandaVision
  35, // What If...? - Stagione 1
  55, // What If...? - Stagione 2
  59, // What If...? - Stagione 3
  33, // The Falcon and the Winter Soldier
  36, // Shang-Chi e la leggenda dei Dieci Anelli
  30, // Spider-Man: Far From Home
  31, // The Daily Bugle (Web Series)
  57, // Deadpool & Wolverine
  37, // Eternals
  41, // Doctor Strange nel Multiverso della Follia
  39, // Spider-Man: No Way Home
  38, // Hawkeye
  60, // Your Friendly Neighborhood Spider-Man - Stagione 1
  67, // Marvel Zombies - Stagione 1
  40, // Moon Knight
  56, // Echo
  47, // Black Panther: Wakanda Forever
  45, // She-Hulk: Attorney at Law
  43, // Thor: Love and Thunder
  42, // Ms. Marvel
  46, // Licantropus (Werewolf by Night)
  48, // Guardiani della Galassia Holiday Special
  64, // Ironheart
  50, // Guardiani della Galassia Vol. 3
  49, // Ant-Man and the Wasp: Quantumania
  54, // The Marvels
  58, // Agatha All Along
  51, // Secret Invasion
  62, // Daredevil: Born Again - Stagione 1
  61, // Captain America: Brave New World
  68, // Wonder Man
  63, // Thunderbolts*
  69, // Daredevil: Born Again - Stagione 2
  70, // The Punisher: One Last Kill
  65, // The Fantastic Four: First Steps
  71, // Spider-Man: Brand New Day
  75, // Daredevil: Born Again - Stagione 3
  72, // VisionQuest
  73, // Avengers: Doomsday
  74, // Your Friendly Neighborhood Spider-Man - Stagione 2
  76, // Marvel Zombies: The Winter Soldier
  77, // Avengers: Secret Wars
  82, // X-Men: L'inizio (First Class)
  81, // X-Men le origini - Wolverine
  78, // X-Men
  79, // X-Men 2 (X2)
  80, // X-Men: Conflitto finale
  83, // Wolverine - L'immortale
  84, // X-Men: Giorni di un futuro passato
  86, // X-Men: Apocalisse
  89, // X-Men: Dark Phoenix
  85, // Deadpool
  88, // Deadpool 2
  90, // The New Mutants
  87, // Logan - The Wolverine
  91, // Legion - Stagioni 1-3
  92, // The Gifted - Stagioni 1-2
  93, // Spider-Man
  94, // Spider-Man 2
  95, // Spider-Man 3
  96, // The Amazing Spider-Man
  97, // The Amazing Spider-Man 2
  103, // Madame Web
  98, // Venom
  100, // Venom: La furia di Carnage
  101, // Morbius
  104, // Venom: The Last Dance
  105, // Kraven il Cacciatore
  99, // Spider-Man: Un nuovo universo (Into the Spider-Verse)
  102, // Spider-Man: Across the Spider-Verse
  107, // Spider-Man: Beyond the Spider-Verse
  106, // Spider-Noir
  138, // Howard e il destino del mondo
  139, // Il vendicatore (The Punisher)
  140, // Captain America
  141, // Blade
  142, // Blade II
  146, // Blade: Trinity
  143, // Daredevil
  147, // Elektra
  144, // Hulk
  145, // The Punisher
  152, // Punisher - Zona di guerra
  148, // Man-Thing - La natura del terrore
  149, // I Fantastici 4
  151, // I Fantastici 4 e Silver Surfer
  150, // Ghost Rider
  153, // Ghost Rider - Spirito di vendetta
  154, // Fantastic 4 - I Fantastici Quattro
  155, // X-Men: The Animated Series (Stagioni 1-5)
  156, // Spider-Man: The Animated Series (Stagioni 1-5)
  157, // X-Men '97 - Stagione 1
  158, // X-Men '97 - Stagione 2
  159, // Big Hero 6
  160, // M.O.D.O.K.
  161, // Hit-Monkey - Stagioni 1-2
  162, // Moon Girl e Devil Dinosaur - Stagioni 1-2
];