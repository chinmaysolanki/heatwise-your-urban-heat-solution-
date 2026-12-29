import type { Species } from "./types";

/**
 * Curated for container gardens on hot Indian roofs, terraces and balconies.
 *
 * Numbers are working estimates, not lab values:
 * - costInr: plant + pot + potting mix at a typical city nursery (2026).
 * - waterLPerDay: peak summer, pot in full sun.
 * - petSafe: true only when the plant is on the ASPCA non-toxic list.
 * Edit here; every other module reads from this list.
 */
export const CATALOG: readonly Species[] = [
  // ---- shade: tall, leafy, goes on the hot side ----
  {
    id: "bougainvillea", name: "Bougainvillea", scientificName: "Bougainvillea spp.",
    category: "shrub", role: "shade", edible: false, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 12, heatMaxC: 46, coldMinC: 3, drought: 2, waterLPerDay: 2, maintenance: 1,
    potLitres: 40, spreadM2: 1.2, heightM: 2.5, costInr: 1100, cooling: 4, monsoonOk: true,
    care: "Water only when the top 3 cm is dry. Prune after each flush to keep it bushy.",
  },
  {
    id: "duranta", name: "Golden dewdrop", scientificName: "Duranta erecta",
    category: "shrub", role: "shade", edible: false, flowering: true, petSafe: false,
    sunMin: 5, sunMax: 12, heatMaxC: 45, coldMinC: 4, drought: 1, waterLPerDay: 2.5, maintenance: 2,
    potLitres: 35, spreadM2: 1.0, heightM: 1.8, costInr: 800, cooling: 4, monsoonOk: true,
    care: "Trim monthly into a hedge. Berries are toxic, so keep away from children.",
  },
  {
    id: "hibiscus", name: "Chinese hibiscus", scientificName: "Hibiscus rosa-sinensis",
    category: "shrub", role: "shade", edible: false, flowering: true, petSafe: true,
    sunMin: 5, sunMax: 10, heatMaxC: 42, coldMinC: 6, drought: 0, waterLPerDay: 3, maintenance: 2,
    potLitres: 35, spreadM2: 0.9, heightM: 1.8, costInr: 850, cooling: 4, monsoonOk: true,
    care: "Daily water in summer. Watch for mealybugs; wipe with neem oil spray.",
  },
  {
    id: "vetiver", name: "Vetiver grass", scientificName: "Chrysopogon zizanioides",
    category: "grass", role: "shade", edible: false, flowering: false, petSafe: false,
    sunMin: 6, sunMax: 12, heatMaxC: 47, coldMinC: 2, drought: 2, waterLPerDay: 1.5, maintenance: 1,
    potLitres: 25, spreadM2: 0.6, heightM: 1.5, costInr: 450, cooling: 3, monsoonOk: true,
    care: "Cut back to 30 cm once a year. Roots are dense, so use a tall pot.",
  },
  {
    id: "bamboo_dwarf", name: "Dwarf bamboo", scientificName: "Bambusa multiplex",
    category: "grass", role: "shade", edible: false, flowering: false, petSafe: true,
    sunMin: 4, sunMax: 10, heatMaxC: 43, coldMinC: 3, drought: 0, waterLPerDay: 3, maintenance: 2,
    potLitres: 45, spreadM2: 0.8, heightM: 2.5, costInr: 1300, cooling: 4, monsoonOk: true,
    care: "Clumping type only. Keep moist; split the clump every 2 years.",
  },
  {
    id: "areca_palm", name: "Areca palm", scientificName: "Dypsis lutescens",
    category: "foliage", role: "shade", edible: false, flowering: false, petSafe: true,
    sunMin: 3, sunMax: 6, heatMaxC: 40, coldMinC: 10, drought: 0, waterLPerDay: 2.5, maintenance: 2,
    potLitres: 40, spreadM2: 1.0, heightM: 2.0, costInr: 1400, cooling: 4, monsoonOk: true,
    care: "Leaves scorch in afternoon sun. Best on balconies or a shaded corner.",
  },
  {
    id: "curry_leaf", name: "Curry leaf", scientificName: "Murraya koenigii",
    category: "shrub", role: "shade", edible: true, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 45, coldMinC: 5, drought: 1, waterLPerDay: 2, maintenance: 1,
    potLitres: 40, spreadM2: 0.8, heightM: 2.0, costInr: 700, cooling: 3, monsoonOk: true,
    care: "Harvest often to keep it bushy. Feed with buttermilk or compost monthly.",
  },
  {
    id: "plumeria", name: "Frangipani", scientificName: "Plumeria rubra",
    category: "shrub", role: "shade", edible: false, flowering: true, petSafe: false,
    sunMin: 7, sunMax: 12, heatMaxC: 46, coldMinC: 8, drought: 2, waterLPerDay: 1.5, maintenance: 1,
    potLitres: 50, spreadM2: 1.3, heightM: 2.5, costInr: 1500, cooling: 3, monsoonOk: false,
    care: "Do not overwater; rots in soggy pots. Drops leaves in cold winters.",
  },
  {
    id: "jasmine_mogra", name: "Mogra jasmine", scientificName: "Jasminum sambac",
    category: "shrub", role: "shade", edible: false, flowering: true, petSafe: true,
    sunMin: 5, sunMax: 10, heatMaxC: 43, coldMinC: 7, drought: 0, waterLPerDay: 2, maintenance: 2,
    potLitres: 25, spreadM2: 0.6, heightM: 1.2, costInr: 550, cooling: 3, monsoonOk: true,
    care: "Pinch tips after flowering. Needs steady water in summer.",
  },
  {
    id: "luffa", name: "Ridge gourd on trellis", scientificName: "Luffa acutangula",
    category: "climber", role: "shade", edible: true, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 43, coldMinC: 15, drought: 0, waterLPerDay: 4, maintenance: 3,
    potLitres: 40, spreadM2: 2.0, heightM: 2.2, costInr: 900, cooling: 5, monsoonOk: true,
    care: "Seasonal (Feb–Sep). Needs a 2 m trellis. Gives a living shade roof.",
  },
  {
    id: "malabar_spinach", name: "Malabar spinach on trellis", scientificName: "Basella alba",
    category: "climber", role: "shade", edible: true, flowering: false, petSafe: false,
    sunMin: 4, sunMax: 9, heatMaxC: 44, coldMinC: 12, drought: 0, waterLPerDay: 3, maintenance: 2,
    potLitres: 30, spreadM2: 1.2, heightM: 1.8, costInr: 650, cooling: 5, monsoonOk: true,
    care: "Loves heat and rain. Harvest leaves weekly; dies back in winter.",
  },

  // ---- cover: low, spreading, shades the floor ----
  {
    id: "sedum", name: "Stonecrop", scientificName: "Sedum spp.",
    category: "succulent", role: "cover", edible: false, flowering: true, petSafe: true,
    sunMin: 6, sunMax: 12, heatMaxC: 45, coldMinC: 0, drought: 2, waterLPerDay: 0.3, maintenance: 1,
    potLitres: 6, spreadM2: 0.25, heightM: 0.15, costInr: 220, cooling: 2, monsoonOk: false,
    care: "Shallow tray with gritty mix. Water twice a week in summer, rarely in monsoon.",
  },
  {
    id: "portulaca", name: "Moss rose", scientificName: "Portulaca grandiflora",
    category: "succulent", role: "cover", edible: false, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 12, heatMaxC: 47, coldMinC: 8, drought: 2, waterLPerDay: 0.4, maintenance: 1,
    potLitres: 6, spreadM2: 0.25, heightM: 0.15, costInr: 180, cooling: 2, monsoonOk: false,
    care: "Thrives on neglect. Reseeds itself every summer.",
  },
  {
    id: "sweet_potato_vine", name: "Sweet potato vine", scientificName: "Ipomoea batatas",
    category: "foliage", role: "cover", edible: true, flowering: false, petSafe: false,
    sunMin: 4, sunMax: 10, heatMaxC: 44, coldMinC: 10, drought: 1, waterLPerDay: 1.5, maintenance: 1,
    potLitres: 15, spreadM2: 0.6, heightM: 0.3, costInr: 300, cooling: 3, monsoonOk: true,
    care: "Fast spreader. Trim runners that cross the walkway.",
  },
  {
    id: "spider_plant", name: "Spider plant", scientificName: "Chlorophytum comosum",
    category: "foliage", role: "cover", edible: false, flowering: false, petSafe: true,
    sunMin: 2, sunMax: 6, heatMaxC: 40, coldMinC: 5, drought: 1, waterLPerDay: 0.8, maintenance: 1,
    potLitres: 8, spreadM2: 0.2, heightM: 0.3, costInr: 220, cooling: 2, monsoonOk: true,
    care: "Leaf tips brown in harsh sun. Repot babies to fill gaps.",
  },
  {
    id: "wandering_jew", name: "Inch plant", scientificName: "Tradescantia zebrina",
    category: "foliage", role: "cover", edible: false, flowering: false, petSafe: false,
    sunMin: 2, sunMax: 6, heatMaxC: 42, coldMinC: 6, drought: 1, waterLPerDay: 0.8, maintenance: 1,
    potLitres: 8, spreadM2: 0.3, heightM: 0.25, costInr: 200, cooling: 2, monsoonOk: true,
    care: "Pinch tips to keep it full. Sap can irritate skin.",
  },
  {
    id: "vinca", name: "Periwinkle", scientificName: "Catharanthus roseus",
    category: "flowering", role: "cover", edible: false, flowering: true, petSafe: false,
    sunMin: 5, sunMax: 12, heatMaxC: 46, coldMinC: 8, drought: 2, waterLPerDay: 0.6, maintenance: 1,
    potLitres: 8, spreadM2: 0.15, heightM: 0.4, costInr: 160, cooling: 2, monsoonOk: false,
    care: "Flowers all year in heat. Avoid waterlogging in monsoon.",
  },
  {
    id: "zinnia", name: "Zinnia", scientificName: "Zinnia elegans",
    category: "flowering", role: "cover", edible: false, flowering: true, petSafe: true,
    sunMin: 6, sunMax: 12, heatMaxC: 44, coldMinC: 12, drought: 1, waterLPerDay: 0.8, maintenance: 2,
    potLitres: 8, spreadM2: 0.15, heightM: 0.6, costInr: 140, cooling: 1, monsoonOk: false,
    care: "Sow Feb–Apr. Deadhead for more blooms. Water at the base, not the leaves.",
  },
  {
    id: "marigold", name: "Marigold", scientificName: "Tagetes erecta",
    category: "flowering", role: "cover", edible: false, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 40, coldMinC: 4, drought: 1, waterLPerDay: 0.8, maintenance: 2,
    potLitres: 8, spreadM2: 0.15, heightM: 0.6, costInr: 120, cooling: 1, monsoonOk: true,
    care: "Best Oct–Mar. Keeps pests off nearby vegetables.",
  },
  {
    id: "impatiens", name: "Impatiens", scientificName: "Impatiens walleriana",
    category: "flowering", role: "cover", edible: false, flowering: true, petSafe: true,
    sunMin: 1, sunMax: 4, heatMaxC: 36, coldMinC: 10, drought: 0, waterLPerDay: 1, maintenance: 2,
    potLitres: 6, spreadM2: 0.12, heightM: 0.3, costInr: 150, cooling: 1, monsoonOk: true,
    care: "Shade only. Wilts fast in sun; water daily.",
  },

  // ---- edible: herbs and vegetables ----
  {
    id: "tulsi", name: "Holy basil (tulsi)", scientificName: "Ocimum tenuiflorum",
    category: "herb", role: "edible", edible: true, flowering: true, petSafe: true,
    sunMin: 4, sunMax: 10, heatMaxC: 45, coldMinC: 6, drought: 1, waterLPerDay: 0.8, maintenance: 1,
    potLitres: 10, spreadM2: 0.2, heightM: 0.8, costInr: 180, cooling: 2, monsoonOk: true,
    care: "Pinch flower spikes to keep leaves coming.",
  },
  {
    id: "basil", name: "Sweet basil", scientificName: "Ocimum basilicum",
    category: "herb", role: "edible", edible: true, flowering: true, petSafe: true,
    sunMin: 4, sunMax: 8, heatMaxC: 40, coldMinC: 10, drought: 0, waterLPerDay: 0.8, maintenance: 2,
    potLitres: 8, spreadM2: 0.12, heightM: 0.5, costInr: 160, cooling: 1, monsoonOk: true,
    care: "Bolts in peak heat; give afternoon shade from taller pots.",
  },
  {
    id: "mint", name: "Mint", scientificName: "Mentha spp.",
    category: "herb", role: "edible", edible: true, flowering: false, petSafe: false,
    sunMin: 3, sunMax: 6, heatMaxC: 40, coldMinC: 2, drought: 0, waterLPerDay: 1, maintenance: 1,
    potLitres: 10, spreadM2: 0.2, heightM: 0.3, costInr: 150, cooling: 2, monsoonOk: true,
    care: "Keep in its own wide pot; it takes over. Likes moist soil.",
  },
  {
    id: "lemongrass", name: "Lemongrass", scientificName: "Cymbopogon citratus",
    category: "herb", role: "edible", edible: true, flowering: false, petSafe: false,
    sunMin: 6, sunMax: 12, heatMaxC: 46, coldMinC: 5, drought: 1, waterLPerDay: 1.2, maintenance: 1,
    potLitres: 20, spreadM2: 0.4, heightM: 1.2, costInr: 250, cooling: 3, monsoonOk: true,
    care: "Cut stalks at the base. Divide the clump each spring.",
  },
  {
    id: "chilli", name: "Chilli", scientificName: "Capsicum annuum",
    category: "vegetable", role: "edible", edible: true, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 42, coldMinC: 10, drought: 1, waterLPerDay: 1, maintenance: 2,
    potLitres: 15, spreadM2: 0.2, heightM: 0.7, costInr: 200, cooling: 1, monsoonOk: true,
    care: "Feed every 2 weeks once flowering. Fruits for 6–8 months.",
  },
  {
    id: "cherry_tomato", name: "Cherry tomato", scientificName: "Solanum lycopersicum var. cerasiforme",
    category: "vegetable", role: "edible", edible: true, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 38, coldMinC: 10, drought: 0, waterLPerDay: 1.5, maintenance: 3,
    potLitres: 20, spreadM2: 0.3, heightM: 1.2, costInr: 260, cooling: 2, monsoonOk: false,
    care: "Grow Oct–Mar in the plains. Stake it and water every morning.",
  },
  {
    id: "okra", name: "Okra (bhindi)", scientificName: "Abelmoschus esculentus",
    category: "vegetable", role: "edible", edible: true, flowering: true, petSafe: true,
    sunMin: 6, sunMax: 10, heatMaxC: 45, coldMinC: 18, drought: 1, waterLPerDay: 1.5, maintenance: 2,
    potLitres: 20, spreadM2: 0.25, heightM: 1.2, costInr: 220, cooling: 2, monsoonOk: true,
    care: "Summer crop (Feb–Aug). Pick pods every 2 days while young.",
  },
  {
    id: "brinjal", name: "Brinjal", scientificName: "Solanum melongena",
    category: "vegetable", role: "edible", edible: true, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 10, heatMaxC: 43, coldMinC: 12, drought: 0, waterLPerDay: 1.5, maintenance: 3,
    potLitres: 25, spreadM2: 0.35, heightM: 0.9, costInr: 260, cooling: 2, monsoonOk: true,
    care: "Watch for shoot borer; remove wilted tips at once.",
  },
  {
    id: "spinach", name: "Spinach (palak)", scientificName: "Spinacia oleracea",
    category: "vegetable", role: "edible", edible: true, flowering: false, petSafe: false,
    sunMin: 3, sunMax: 6, heatMaxC: 32, coldMinC: 2, drought: 0, waterLPerDay: 0.8, maintenance: 2,
    potLitres: 10, spreadM2: 0.2, heightM: 0.25, costInr: 120, cooling: 1, monsoonOk: false,
    care: "Winter crop only in the plains. Cut-and-come-again harvest.",
  },
  {
    id: "aloe", name: "Aloe vera", scientificName: "Aloe barbadensis miller",
    category: "succulent", role: "edible", edible: true, flowering: false, petSafe: false,
    sunMin: 4, sunMax: 12, heatMaxC: 47, coldMinC: 4, drought: 2, waterLPerDay: 0.2, maintenance: 1,
    potLitres: 10, spreadM2: 0.15, heightM: 0.5, costInr: 200, cooling: 1, monsoonOk: false,
    care: "Water every 10 days. Raise the pot on feet during monsoon.",
  },

  // ---- accent: low water, sculptural ----
  {
    id: "adenium", name: "Desert rose", scientificName: "Adenium obesum",
    category: "succulent", role: "accent", edible: false, flowering: true, petSafe: false,
    sunMin: 6, sunMax: 12, heatMaxC: 48, coldMinC: 10, drought: 2, waterLPerDay: 0.3, maintenance: 1,
    potLitres: 10, spreadM2: 0.2, heightM: 0.6, costInr: 450, cooling: 1, monsoonOk: false,
    care: "Sap is toxic. Keep dry in winter; it goes dormant.",
  },
  {
    id: "snake_plant", name: "Snake plant", scientificName: "Dracaena trifasciata",
    category: "foliage", role: "accent", edible: false, flowering: false, petSafe: false,
    sunMin: 2, sunMax: 8, heatMaxC: 44, coldMinC: 8, drought: 2, waterLPerDay: 0.2, maintenance: 1,
    potLitres: 10, spreadM2: 0.12, heightM: 0.8, costInr: 350, cooling: 1, monsoonOk: false,
    care: "Water every 2 weeks. Overwatering is the only way to kill it.",
  },
  {
    id: "jade", name: "Jade plant", scientificName: "Crassula ovata",
    category: "succulent", role: "accent", edible: false, flowering: false, petSafe: false,
    sunMin: 4, sunMax: 8, heatMaxC: 42, coldMinC: 5, drought: 2, waterLPerDay: 0.2, maintenance: 1,
    potLitres: 8, spreadM2: 0.12, heightM: 0.5, costInr: 300, cooling: 1, monsoonOk: false,
    care: "Gritty mix, shallow pot. Afternoon shade above 40 °C.",
  },
  {
    id: "crossandra", name: "Firecracker flower", scientificName: "Crossandra infundibuliformis",
    category: "flowering", role: "accent", edible: false, flowering: true, petSafe: false,
    sunMin: 3, sunMax: 7, heatMaxC: 42, coldMinC: 12, drought: 0, waterLPerDay: 0.8, maintenance: 2,
    potLitres: 8, spreadM2: 0.15, heightM: 0.6, costInr: 180, cooling: 1, monsoonOk: true,
    care: "Likes humidity and morning sun. Common in South Indian gardens.",
  },
];

export const CATALOG_BY_ID: ReadonlyMap<string, Species> = new Map(CATALOG.map((s) => [s.id, s]));
