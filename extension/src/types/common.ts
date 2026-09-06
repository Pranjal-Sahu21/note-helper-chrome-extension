export type ThemeMode = "system" | "dark" | "light";

export interface UserSettings {
  apiUrl: string;
  theme: ThemeMode;
  autoHighlight: boolean;
  defaultColor: string;
}

export interface PageInfo {
  url: string;
  title: string;
  domain: string;
}
