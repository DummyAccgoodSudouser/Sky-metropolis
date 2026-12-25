/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI, Type } from "../genaiProxy";
import { AIGoal, BuildingType, CityStats, Grid, NewsItem } from "../types";
import { BUILDINGS } from "../constants";

const ai = new GoogleGenAI({ apiKey: "server-side" });

const modelId = 'gemini-3.5-flash-lite';

// Track consecutive backend failures so we avoid hammering /api and spamming errors
let proxyDisabledUntil = 0;

function pickLocalGoal(stats: CityStats, counts: Record<string, number>): AIGoal {
  const shopCount = counts[BuildingType.Commercial] || 0;
  const sakuraCount = counts[BuildingType.Sakura] || 0;
  const cafeCount = counts[BuildingType.Cafe] || 0;
  const turbineCount = counts[BuildingType.Windmill] || 0;

  if (cafeCount < 2) {
    return {
      description: 'Open another cozy Cafe so residents can enjoy fresh brews with the skyline view.',
      targetType: 'building_count',
      targetValue: cafeCount + 1,
      buildingType: BuildingType.Cafe,
      reward: 320,
      completed: false,
    };
  }
  if (sakuraCount < 3) {
    return {
      description: 'Plant a Sakura Grove to elevate happiness and calm the floating island breeze.',
      targetType: 'building_count',
      targetValue: sakuraCount + 1,
      buildingType: BuildingType.Sakura,
      reward: 280,
      completed: false,
    };
  }
  if (turbineCount < 3) {
    return {
      description: 'Add a clean Wind Turbine to expand power headroom for future building upgrades.',
      targetType: 'building_count',
      targetValue: turbineCount + 1,
      buildingType: BuildingType.Windmill,
      reward: 380,
      completed: false,
    };
  }
  if (shopCount < 6) {
    return {
      description: 'Expand the commercial district to boost daily goods sales and tax income.',
      targetType: 'building_count',
      targetValue: shopCount + 1,
      buildingType: BuildingType.Commercial,
      reward: 420,
      completed: false,
    };
  }
  return {
    description: 'Grow your thriving skyline treasury to fund grand Level 3 landmark upgrades.',
    targetType: 'money',
    targetValue: stats.money + 900,
    reward: 450,
    completed: false,
  };
}

const LOCAL_HEADLINES: { text: string; type: 'positive' | 'negative' | 'neutral' }[] = [
  { text: 'Blocky citizens spotted enjoying the afternoon breeze along the Sakura path.', type: 'positive' },
  { text: 'Local cafe reports record latte sales as sunset jazz echoes through town.', type: 'positive' },
  { text: 'Sky airship crew praises the Clock Tower chimes for keeping routes on time.', type: 'positive' },
  { text: 'City planners remind residents: click any building in View mode to step inside!', type: 'neutral' },
  { text: 'Engineers confirm clean wind power output is keeping streetlamps shining bright.', type: 'positive' },
  { text: 'Floating island waterfall voted most scenic misty drop in the archipelago.', type: 'positive' },
  { text: 'Workshop tip: smelt Steel and blow Glass to unlock dazzling Level 3 upgrades.', type: 'neutral' },
];

let headlineIdx = 0;

function pickLocalNews(stats: CityStats, recentAction: string | null): NewsItem {
  if (recentAction) {
    return {
      id: `${Date.now()}-${Math.random()}`,
      text: `${recentAction} — citizens give the mayor a round of applause!`,
      type: 'positive',
    };
  }
  const pick = LOCAL_HEADLINES[headlineIdx % LOCAL_HEADLINES.length];
  headlineIdx++;
  return {
    id: `${Date.now()}-${Math.random()}`,
    text: stats.day % 5 === 0 ? `Day ${stats.day} census: ${stats.population} happy citizens call SkyMetropolis home.` : pick.text,
    type: pick.type,
  };
}

// --- Goal Generation ---
const goalSchema = {
  type: Type.OBJECT,
  properties: {
    description: {
      type: Type.STRING,
      description: "A short, creative description of the goal from the perspective of city council or citizens.",
    },
    targetType: {
      type: Type.STRING,
      enum: ['population', 'money', 'building_count'],
      description: "The metric to track.",
    },
    targetValue: {
      type: Type.INTEGER,
      description: "The target numeric value to reach.",
    },
    buildingType: {
      type: Type.STRING,
      enum: [
        BuildingType.Residential,
        BuildingType.Commercial,
        BuildingType.Cafe,
        BuildingType.Industrial,
        BuildingType.Park,
        BuildingType.Sakura,
        BuildingType.Windmill,
        BuildingType.Plaza,
        BuildingType.Tower,
        BuildingType.Road,
      ],
      description: "Required if targetType is building_count.",
    },
    reward: {
      type: Type.INTEGER,
      description: "Monetary reward for completion.",
    },
  },
  required: ['description', 'targetType', 'targetValue', 'reward'],
};

export const generateCityGoal = async (stats: CityStats, grid: Grid): Promise<AIGoal | null> => {
  const counts: Record<string, number> = {};
  grid.flat().forEach((tile) => {
    if (tile.buildingType !== BuildingType.None) {
      counts[tile.buildingType] = (counts[tile.buildingType] || 0) + 1;
    }
  });

  if (Date.now() < proxyDisabledUntil) {
    return pickLocalGoal(stats, counts);
  }

  const context = `
    Current City Stats:
    Day: ${stats.day}
    Money: $${stats.money}
    Population: ${stats.population}
    Buildings: ${JSON.stringify(counts)}
    Building Costs/Stats: ${JSON.stringify(
      Object.values(BUILDINGS)
        .filter((b) => b.type !== BuildingType.None)
        .map((b) => ({ type: b.type, cost: b.cost, pop: b.popGen, income: b.incomeGen }))
    )}
  `;

  const prompt = `You are the AI City Advisor for a simulation game. Based on the current city stats, generate a challenging but achievable short-term goal for the player to help the city grow. Return JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: `${context}\n${prompt}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: goalSchema,
        temperature: 0.7,
      },
    });

    if (response.text) {
      const goalData = JSON.parse(response.text) as Omit<AIGoal, 'completed'>;
      return { ...goalData, completed: false };
    }
  } catch {
    // Gracefully back off & provide a smart local city goal without spamming console errors
    proxyDisabledUntil = Date.now() + 60_000;
  }
  return pickLocalGoal(stats, counts);
};

// --- News Feed Generation ---
const newsSchema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING, description: "A one-sentence news headline representing life in the city." },
    type: { type: Type.STRING, enum: ['positive', 'negative', 'neutral'] },
  },
  required: ['text', 'type'],
};

export const generateNewsEvent = async (
  stats: CityStats,
  recentAction: string | null
): Promise<NewsItem | null> => {
  if (Date.now() < proxyDisabledUntil) {
    return pickLocalNews(stats, recentAction);
  }

  const context = `City Stats - Pop: ${stats.population}, Money: ${stats.money}, Day: ${stats.day}. ${recentAction ? `Recent Action: ${recentAction}` : ''}`;
  const prompt = "Generate a very short, isometric-sim-city style news headline based on the city state. Can be funny, cynical, or celebratory.";

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: `${context}\n${prompt}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: newsSchema,
        temperature: 1.1,
      },
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return {
        id: Date.now().toString() + Math.random(),
        text: data.text,
        type: data.type,
      };
    }
  } catch {
    // Gracefully back off & return engaging local SimCity-style headline without console error spam
    proxyDisabledUntil = Date.now() + 60_000;
  }
  return pickLocalNews(stats, recentAction);
};