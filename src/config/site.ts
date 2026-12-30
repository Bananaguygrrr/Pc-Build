export const site = {
  name: "PC-Build",
  url: process.env.SITE_URL ?? "http://localhost:3000",
};

/** Betreiberangaben für Impressum und Datenschutz. `null`, bis der Betreiber sie einträgt. */
export const operator: Record<"name" | "address" | "email", string | null> = {
  name: null,
  address: null,
  email: null,
};

export const features = {
  enable3D: false,
};
