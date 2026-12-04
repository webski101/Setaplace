import type { TableData } from "./types";

/**
 * The pre-built "Nigerian family table" judges see instantly.
 * Characters are fictional illustrations (AI-generated portraits), not real people.
 * All 9 GLBs are real Tripo text-to-model outputs (20 credits each, 180 total), produced by scripts/generate-demo-assets.mjs;
 * task ids are recorded in docs/tripo-usage.json.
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
      figurine: { url: "/models/demo/mama.glb", feature: "text_to_model", taskId: "a1d66cef-0368-4f10-adde-27bae736924b", credits: 20 },
      objects: [
        {
          id: "mama-lunchbox",
          label: "Lunch box",
          prompt: "a small metal school lunch box with a handle, slightly worn, cheerful colours",
          asset: { url: "/models/demo/lunchbox.glb", feature: "text_to_model", taskId: "d33c5e57-8918-49cf-91c4-450062be32fa", credits: 20 },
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
      figurine: { url: "/models/demo/papa.glb", feature: "text_to_model", taskId: "1b5d99c8-bb5f-4599-88c3-5b127209eada", credits: 20 },
      objects: [
        {
          id: "papa-radio",
          label: "Radio",
          prompt: "a retro wooden tabletop radio with round dials and a speaker grille",
          asset: { url: "/models/demo/radio.glb", feature: "text_to_model", taskId: "9e7a5954-0c81-4c5f-a553-3543430be688", credits: 20 },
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
      figurine: { url: "/models/demo/grandma.glb", feature: "text_to_model", taskId: "202ab0cd-4d94-4046-b8f0-cd9d9dfac869", credits: 20 },
      objects: [
        {
          id: "grandma-book",
          label: "Storybook",
          prompt: "an open storybook with a ribbon bookmark",
          asset: { url: "/models/demo/storybook.glb", feature: "text_to_model", taskId: "39339e1d-468c-4df8-a274-67f4c850f4a5", credits: 20 },
        },
        {
          id: "grandma-mango",
          label: "Mango",
          prompt: "a ripe mango with a green leaf",
          asset: { url: "/models/demo/mango.glb", feature: "text_to_model", taskId: "c6ab9630-9202-408d-a4d6-03488a1a689e", credits: 20 },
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
      figurine: { url: "/models/demo/sister.glb", feature: "text_to_model", taskId: "abf984de-06b8-452b-b000-12f0433d13ea", credits: 20 },
      objects: [
        {
          id: "sister-umbrella",
          label: "Umbrella",
          prompt: "a bright open umbrella with a curved wooden handle",
          asset: { url: "/models/demo/umbrella.glb", feature: "text_to_model", taskId: "5694c4d5-1bb6-4e4c-a300-b01f3c3ed5df", credits: 20 },
        },
      ],
      createdAt: "2026-12-04T00:00:00.000Z",
    },
  ],
};

export const MAX_SEATS = 8;

export const SEAT_COLORS = ["#c8553d", "#2f5d8a", "#d9a441", "#3f7d5a", "#8a4f7d", "#c26d2e", "#3d7f8a", "#9a3b4a"];
