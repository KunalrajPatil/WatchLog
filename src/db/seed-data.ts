export interface SeasonEpisodeDef {
  episodeNumber: number;
  title: string;
  runtimeMinutes: number;
  airDate?: string;
}

export interface SeasonDef {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  episodes: SeasonEpisodeDef[];
}

export interface SeedMediaItem {
  id: string;
  tmdbId: number | null;
  imdbId: string;
  mediaType: "movie" | "tv";
  title: string;
  originalTitle: string;
  tagline: string;
  overview: string;
  releaseYear: number;
  runtimeMinutes: number;
  genres: string[];
  directorOrCreator: string;
  accentColor: string;
  totalSeasons?: number;
  totalEpisodes?: number;
  externalRating: number;
  seasons?: SeasonDef[];
}

export const SEED_MEDIA: SeedMediaItem[] = [
  {
    id: "tmdb:movie:693134",
    tmdbId: 693134,
    imdbId: "tt15239678",
    mediaType: "movie",
    title: "Dune: Part Two",
    originalTitle: "Dune: Part Two",
    tagline: "Long live the fighters.",
    overview:
      "Paul Atreides unites with the Fremen while on a warpath of revenge against the conspirators who destroyed his family, facing a choice between the love of his life and the fate of the known universe.",
    releaseYear: 2024,
    runtimeMinutes: 166,
    genres: ["Sci-Fi", "Adventure", "Drama"],
    directorOrCreator: "Denis Villeneuve",
    accentColor: "#6B421E",
    externalRating: 8.2,
  },
  {
    id: "tmdb:movie:843",
    tmdbId: 843,
    imdbId: "tt0118694",
    mediaType: "movie",
    title: "In the Mood for Love",
    originalTitle: "花樣年華",
    tagline: "Feel the heat, keep the feeling burning.",
    overview:
      "Two neighbors in 1962 Hong Kong form a strong bond after both suspect extramarital activities of their spouses, drifting through corridors of unspoken longing and rain-soaked neon.",
    releaseYear: 2000,
    runtimeMinutes: 98,
    genres: ["Drama", "Romance"],
    directorOrCreator: "Wong Kar-wai",
    accentColor: "#6C1D25",
    externalRating: 8.1,
  },
  {
    id: "tmdb:movie:496243",
    tmdbId: 496243,
    imdbId: "tt6751668",
    mediaType: "movie",
    title: "Parasite",
    originalTitle: "기생충",
    tagline: "Act like you own the place.",
    overview:
      "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.",
    releaseYear: 2019,
    runtimeMinutes: 133,
    genres: ["Thriller", "Drama", "Comedy"],
    directorOrCreator: "Bong Joon Ho",
    accentColor: "#24433B",
    externalRating: 8.5,
  },
  {
    id: "tmdb:movie:157336",
    tmdbId: 157336,
    imdbId: "tt0816692",
    mediaType: "movie",
    title: "Interstellar",
    originalTitle: "Interstellar",
    tagline: "Mankind was born on Earth. It was never meant to die here.",
    overview:
      "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
    releaseYear: 2014,
    runtimeMinutes: 169,
    genres: ["Sci-Fi", "Drama", "Adventure"],
    directorOrCreator: "Christopher Nolan",
    accentColor: "#1B324A",
    externalRating: 8.4,
  },
  {
    id: "tmdb:movie:120467",
    tmdbId: 120467,
    imdbId: "tt2278388",
    mediaType: "movie",
    title: "The Grand Budapest Hotel",
    originalTitle: "The Grand Budapest Hotel",
    tagline: "A perfect holiday without leaving home.",
    overview:
      "The adventures of Gustave H, a legendary concierge at a famous European hotel between the wars, and Zero Moustafa, the lobby boy who becomes his most trusted friend.",
    releaseYear: 2014,
    runtimeMinutes: 100,
    genres: ["Comedy", "Drama", "Crime"],
    directorOrCreator: "Wes Anderson",
    accentColor: "#6B2E4E",
    externalRating: 8.0,
  },
  {
    id: "tmdb:movie:129",
    tmdbId: 129,
    imdbId: "tt0245429",
    mediaType: "movie",
    title: "Spirited Away",
    originalTitle: "千と千尋の神隠し",
    tagline: "The tunnel led Chihiro to a mysterious town.",
    overview:
      "A young girl wanders into a world ruled by gods, witches, and spirits, where humans are changed into beasts.",
    releaseYear: 2001,
    runtimeMinutes: 125,
    genres: ["Animation", "Fantasy", "Family"],
    directorOrCreator: "Hayao Miyazaki",
    accentColor: "#214650",
    externalRating: 8.5,
  },
  {
    id: "tmdb:movie:762509",
    tmdbId: 762509,
    imdbId: "tt13238346",
    mediaType: "movie",
    title: "Past Lives",
    originalTitle: "Past Lives",
    tagline: "Destiny waits for no one.",
    overview:
      "Nora and Hae Sung, two deeply connected childhood sweethearts, are wrested apart after Nora's family emigrates from South Korea. Twenty years later, they reunite in New York for one fateful week.",
    releaseYear: 2023,
    runtimeMinutes: 106,
    genres: ["Drama", "Romance"],
    directorOrCreator: "Celine Song",
    accentColor: "#263B59",
    externalRating: 7.8,
  },
  {
    id: "tmdb:movie:335984",
    tmdbId: 335984,
    imdbId: "tt1856101",
    mediaType: "movie",
    title: "Blade Runner 2049",
    originalTitle: "Blade Runner 2049",
    tagline: "The key to the future is finally unearthed.",
    overview:
      "Thirty years after the events of the first film, a new blade runner unearths a long-buried secret that has the potential to plunge what's left of society into chaos.",
    releaseYear: 2017,
    runtimeMinutes: 164,
    genres: ["Sci-Fi", "Mystery", "Drama"],
    directorOrCreator: "Denis Villeneuve",
    accentColor: "#753E1E",
    externalRating: 7.6,
  },
  {
    id: "tmdb:movie:244786",
    tmdbId: 244786,
    imdbId: "tt2582802",
    mediaType: "movie",
    title: "Whiplash",
    originalTitle: "Whiplash",
    tagline: "The road to greatness can take you to the edge.",
    overview:
      "Under the direction of a ruthless instructor, a talented young drummer begins to pursue perfection at any cost, even his humanity.",
    releaseYear: 2014,
    runtimeMinutes: 107,
    genres: ["Drama", "Music"],
    directorOrCreator: "Damien Chazelle",
    accentColor: "#4C3414",
    externalRating: 8.4,
  },
  {
    id: "tmdb:movie:38",
    tmdbId: 38,
    imdbId: "tt0338013",
    mediaType: "movie",
    title: "Eternal Sunshine of the Spotless Mind",
    originalTitle: "Eternal Sunshine of the Spotless Mind",
    tagline: "You can erase someone from your mind. Getting them out of your heart is another story.",
    overview:
      "Joel discovers his former girlfriend Clementine has undergone a procedure to erase him from her memory, and decides to do the same—only to realize how much he wants to hold on.",
    releaseYear: 2004,
    runtimeMinutes: 108,
    genres: ["Sci-Fi", "Drama", "Romance"],
    directorOrCreator: "Michel Gondry",
    accentColor: "#244369",
    externalRating: 8.1,
  },
  {
    id: "tmdb:tv:95396",
    tmdbId: 95396,
    imdbId: "tt11280740",
    mediaType: "tv",
    title: "Severance",
    originalTitle: "Severance",
    tagline: "We're all going to work together.",
    overview:
      "Mark leads a team of office workers whose memories have been surgically divided between their work and personal lives.",
    releaseYear: 2022,
    runtimeMinutes: 50,
    genres: ["Sci-Fi", "Mystery", "Drama"],
    directorOrCreator: "Dan Erickson",
    accentColor: "#173742",
    totalSeasons: 2,
    totalEpisodes: 19,
    externalRating: 8.4,
    seasons: [
      {
        seasonNumber: 1,
        name: "Season 1",
        episodeCount: 9,
        episodes: [
          { episodeNumber: 1, title: "Good News About Hell", runtimeMinutes: 57 },
          { episodeNumber: 2, title: "Half Loop", runtimeMinutes: 52 },
          { episodeNumber: 3, title: "In Perpetuity", runtimeMinutes: 54 },
          { episodeNumber: 4, title: "The You You Are", runtimeMinutes: 46 },
          { episodeNumber: 5, title: "The Grim Barbarity of Optics and Design", runtimeMinutes: 44 },
          { episodeNumber: 6, title: "Hide and Seek", runtimeMinutes: 49 },
          { episodeNumber: 7, title: "Defiant Jazz", runtimeMinutes: 48 },
          { episodeNumber: 8, title: "What's for Dinner?", runtimeMinutes: 47 },
          { episodeNumber: 9, title: "The We We Are", runtimeMinutes: 40 },
        ],
      },
      {
        seasonNumber: 2,
        name: "Season 2",
        episodeCount: 10,
        episodes: [
          { episodeNumber: 1, title: "Hello, Ms. Cobel", runtimeMinutes: 50 },
          { episodeNumber: 2, title: "Goodbye, Mrs. Selvig", runtimeMinutes: 46 },
          { episodeNumber: 3, title: "Who Is Alive?", runtimeMinutes: 52 },
          { episodeNumber: 4, title: "Woe's Hollow", runtimeMinutes: 50 },
          { episodeNumber: 5, title: "Trojan's Horse", runtimeMinutes: 48 },
          { episodeNumber: 6, title: "Attila", runtimeMinutes: 49 },
          { episodeNumber: 7, title: "Chikhai Bardo", runtimeMinutes: 51 },
          { episodeNumber: 8, title: "Sweet Vitriol", runtimeMinutes: 37 },
          { episodeNumber: 9, title: "The After Hours", runtimeMinutes: 48 },
          { episodeNumber: 10, title: "Cold Harbor", runtimeMinutes: 76 },
        ],
      },
    ],
  },
  {
    id: "tmdb:tv:136315",
    tmdbId: 136315,
    imdbId: "tt14452776",
    mediaType: "tv",
    title: "The Bear",
    originalTitle: "The Bear",
    tagline: "Every second counts.",
    overview:
      "A young chef from the fine dining world returns to Chicago to run his family's sandwich shop after a heartbreaking death.",
    releaseYear: 2022,
    runtimeMinutes: 35,
    genres: ["Drama", "Comedy"],
    directorOrCreator: "Christopher Storer",
    accentColor: "#233C5B",
    totalSeasons: 2,
    totalEpisodes: 18,
    externalRating: 8.3,
    seasons: [
      {
        seasonNumber: 1,
        name: "Season 1",
        episodeCount: 8,
        episodes: [
          { episodeNumber: 1, title: "System", runtimeMinutes: 29 },
          { episodeNumber: 2, title: "Hands", runtimeMinutes: 31 },
          { episodeNumber: 3, title: "Brigade", runtimeMinutes: 28 },
          { episodeNumber: 4, title: "Dogs", runtimeMinutes: 32 },
          { episodeNumber: 5, title: "Sheridan", runtimeMinutes: 30 },
          { episodeNumber: 6, title: "Ceres", runtimeMinutes: 33 },
          { episodeNumber: 7, title: "Review", runtimeMinutes: 20 },
          { episodeNumber: 8, title: "Braciole", runtimeMinutes: 47 },
        ],
      },
      {
        seasonNumber: 2,
        name: "Season 2",
        episodeCount: 10,
        episodes: [
          { episodeNumber: 1, title: "Beef", runtimeMinutes: 30 },
          { episodeNumber: 2, title: "Pasta", runtimeMinutes: 31 },
          { episodeNumber: 3, title: "Sundae", runtimeMinutes: 32 },
          { episodeNumber: 4, title: "Honeydew", runtimeMinutes: 30 },
          { episodeNumber: 5, title: "Pop", runtimeMinutes: 31 },
          { episodeNumber: 6, title: "Fishes", runtimeMinutes: 66 },
          { episodeNumber: 7, title: "Forks", runtimeMinutes: 34 },
          { episodeNumber: 8, title: "Bolognese", runtimeMinutes: 32 },
          { episodeNumber: 9, title: "Omelette", runtimeMinutes: 34 },
          { episodeNumber: 10, title: "The Bear", runtimeMinutes: 43 },
        ],
      },
    ],
  },
  {
    id: "tmdb:tv:126308",
    tmdbId: 126308,
    imdbId: "tt2788316",
    mediaType: "tv",
    title: "Shōgun",
    originalTitle: "Shōgun",
    tagline: "To hold the world, you must first conquer yourself.",
    overview:
      "When a mysterious European ship is found marooned in a nearby fishing village, Lord Yoshii Toranaga discovers secrets that could tip the scales of power.",
    releaseYear: 2024,
    runtimeMinutes: 58,
    genres: ["Drama", "War", "History"],
    directorOrCreator: "Rachel Kondo & Justin Marks",
    accentColor: "#5C2122",
    totalSeasons: 1,
    totalEpisodes: 10,
    externalRating: 8.6,
    seasons: [
      {
        seasonNumber: 1,
        name: "Season 1",
        episodeCount: 10,
        episodes: [
          { episodeNumber: 1, title: "Anjin", runtimeMinutes: 70 },
          { episodeNumber: 2, title: "Servants of Two Masters", runtimeMinutes: 60 },
          { episodeNumber: 3, title: "Tomorrow Is Tomorrow", runtimeMinutes: 55 },
          { episodeNumber: 4, title: "The Eightfold Fence", runtimeMinutes: 54 },
          { episodeNumber: 5, title: "Broken to the Fist", runtimeMinutes: 57 },
          { episodeNumber: 6, title: "Ladies of the Willow World", runtimeMinutes: 58 },
          { episodeNumber: 7, title: "A Stick of Time", runtimeMinutes: 53 },
          { episodeNumber: 8, title: "The Abyss of Life", runtimeMinutes: 59 },
          { episodeNumber: 9, title: "Crimson Sky", runtimeMinutes: 62 },
          { episodeNumber: 10, title: "A Dream of a Dream", runtimeMinutes: 56 },
        ],
      },
    ],
  },
  {
    id: "tmdb:tv:87108",
    tmdbId: 87108,
    imdbId: "tt7366338",
    mediaType: "tv",
    title: "Chernobyl",
    originalTitle: "Chernobyl",
    tagline: "What is the cost of lies?",
    overview:
      "The true story of one of the worst man-made catastrophes in history and the brave men and women who sacrificed to save Europe from unimaginable disaster.",
    releaseYear: 2019,
    runtimeMinutes: 65,
    genres: ["Drama", "History"],
    directorOrCreator: "Craig Mazin",
    accentColor: "#2C352D",
    totalSeasons: 1,
    totalEpisodes: 5,
    externalRating: 8.7,
    seasons: [
      {
        seasonNumber: 1,
        name: "Miniseries",
        episodeCount: 5,
        episodes: [
          { episodeNumber: 1, title: "1:23:45", runtimeMinutes: 59 },
          { episodeNumber: 2, title: "Please Remain Calm", runtimeMinutes: 65 },
          { episodeNumber: 3, title: "Open Wide, O Earth", runtimeMinutes: 63 },
          { episodeNumber: 4, title: "The Happiness of All Mankind", runtimeMinutes: 64 },
          { episodeNumber: 5, title: "Vichnaya Pamyat", runtimeMinutes: 72 },
        ],
      },
    ],
  },
  {
    id: "tmdb:tv:94605",
    tmdbId: 94605,
    imdbId: "tt11126994",
    mediaType: "tv",
    title: "Arcane",
    originalTitle: "Arcane",
    tagline: "Every legend has a beginning.",
    overview:
      "Amid the stark discord of twin cities Piltover and Zaun, two sisters fight on rival sides of a war between magic technologies and clashing convictions.",
    releaseYear: 2021,
    runtimeMinutes: 42,
    genres: ["Animation", "Sci-Fi", "Action"],
    directorOrCreator: "Christian Linke & Alex Yee",
    accentColor: "#3D2352",
    totalSeasons: 1,
    totalEpisodes: 9,
    externalRating: 8.7,
    seasons: [
      {
        seasonNumber: 1,
        name: "Season 1",
        episodeCount: 9,
        episodes: [
          { episodeNumber: 1, title: "Welcome to the Playground", runtimeMinutes: 44 },
          { episodeNumber: 2, title: "Some Mysteries Are Better Left Unsolved", runtimeMinutes: 41 },
          { episodeNumber: 3, title: "The Base Violence Necessary for Change", runtimeMinutes: 44 },
          { episodeNumber: 4, title: "Happy Progress Day!", runtimeMinutes: 40 },
          { episodeNumber: 5, title: "Everybody Wants to Be My Enemy", runtimeMinutes: 42 },
          { episodeNumber: 6, title: "When These Walls Come Tumbling Down", runtimeMinutes: 42 },
          { episodeNumber: 7, title: "The Boy Savior", runtimeMinutes: 40 },
          { episodeNumber: 8, title: "Oil and Water", runtimeMinutes: 41 },
          { episodeNumber: 9, title: "The Monster You Created", runtimeMinutes: 42 },
        ],
      },
    ],
  },
];
