import { CategoryId } from "./categories";

/** The most characters and scenes a document holds (wizard, Chat and import alike). */
export const MAX_CHARACTERS = 5;
export const MAX_SCENES = 10;

export interface Character {
  id: string;
  name: string;
  role: string;
}

export interface Scene {
  id: string;
  name: string;
}

export interface TechSpec {
  engine: "Unity" | "Unreal" | "Custom" | "Other" | "";
  platforms: Array<"PC" | "Console" | "Mobile" | "Web">;
  audience: "Hardcore" | "Casual" | "Mixed" | "";
}

export interface GddState {
  gameName: string;
  category: CategoryId | "";
  /** The user's own genre when `category` is "other". */
  categoryOther: string;
  vision: string;
  mechanics: string;
  story: string;
  characters: Character[];
  scenes: Scene[];
  ui: string;
  goals: string;
  tech: TechSpec;
}

export const initialGdd: GddState = {
  gameName: "",
  category: "",
  categoryOther: "",
  vision: "",
  mechanics: "",
  story: "",
  characters: [{ id: crypto.randomUUID(), name: "", role: "" }],
  scenes: [{ id: crypto.randomUUID(), name: "" }],
  ui: "",
  goals: "",
  tech: { engine: "", platforms: [], audience: "" },
};
