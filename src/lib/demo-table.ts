import type { TableData } from "./types";

/**
 * The pre-built "Nigerian family table" judges see instantly.
 * Characters are fictional illustrations (AI-generated portraits), not real people.
 * GLBs are produced by Tripo (image-to-model / text-to-model) via scripts/generate-demo-assets.ts.
 */
export const DEMO_TABLE: TableData = {
  id: "family",
  title: "The Adeyemi Family Table",
  host: "Chisom",
  message: "This Thanksgiving, I set a place for the people who carried me.",
  places: [
    {
      id: "mama",
      name: "Mama",
      relation: "mother",
      memory: "She woke before sunrise to pack my lunch every school day, and still asks if I've eaten.",
      color: "#c8553d",
      figurine: { url: "/models/demo/mama.glb", feature: "mock" },
      objects: [
        {
          id: "mama-lunchbox",
          label: "Lunch box",
          prompt: "a small metal school lunch box with a handle, slightly worn, cheerful colours",
          asset: { url: "/models/demo/lunchbox.glb", feature: "mock" },
        },
      ],
      createdAt: "2026-12-04T00:00:00.000Z",
    },
    {
      id: "papa",
      name: "Papa",
      relation: "father",
      memory: "He fixed our old radio with patience, and taught me that anything broken can be mended.",
      color: "#2f5d8a",
      figurine: { url: "/models/demo/papa.glb", feature: "mock" },
      objects: [
        {
          id: "papa-radio",
          label: "Radio",
          prompt: "a retro wooden tabletop radio with round dials and a speaker grille",
          asset: { url: "/models/demo/radio.glb", feature: "mock" },
        },
      ],
      createdAt: "2026-12-04T00:00:00.000Z",
    },
    {
      id: "grandma",
      name: "Grandma",
      relation: "grandmother",
      memory: "Her stories under the mango tree after dinner, and the sweetest mangoes saved just for me.",
      color: "#d9a441",
      figurine: { url: "/models/demo/grandma.glb", feature: "mock" },
      objects: [
        {
          id: "grandma-book",
          label: "Storybook",
          prompt: "an open storybook with a ribbon bookmark",
          asset: { url: "/models/demo/storybook.glb", feature: "mock" },
        },
        {
          id: "grandma-mango",
          label: "Mango",
          prompt: "a ripe mango with a green leaf",
          asset: { url: "/models/demo/mango.glb", feature: "mock" },
        },
      ],
      createdAt: "2026-12-04T00:00:00.000Z",
    },
    {
      id: "sister",
      name: "Ada",
      relation: "sister",
      memory: "We shared one umbrella on the walk home from school, laughing in the rain.",
      color: "#3f7d5a",
      figurine: { url: "/models/demo/sister.glb", feature: "mock" },
      objects: [
        {
          id: "sister-umbrella",
          label: "Umbrella",
          prompt: "a bright open umbrella with a curved wooden handle",
          asset: { url: "/models/demo/umbrella.glb", feature: "mock" },
        },
      ],
      createdAt: "2026-12-04T00:00:00.000Z",
    },
  ],
};

export const MAX_SEATS = 8;

export const SEAT_COLORS = ["#c8553d", "#2f5d8a", "#d9a441", "#3f7d5a", "#8a4f7d", "#c26d2e", "#3d7f8a", "#9a3b4a"];
