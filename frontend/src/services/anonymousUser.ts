import { getLocalData, setLocalData } from "./localstorage";
interface AnonymousUser {
  id: string;
  username: string;
}

const STORAGE_KEY = "anime_visitor";

const adjectives: string[] = [
  "Shadow",
  "Dark",
  "Lonely",
  "Pixel",
  "Crazy",
  "Silent",
  "Mystic",
  "Golden",
];

const names: string[] = [
  "Otaku",
  "Senpai",
  "Ninja",
  "Weeb",
  "Samurai",
  "Wolf",
  "Shinobi",
  "Titan",
];

export function getAnonymousUser(): AnonymousUser {
  const storedUser = getLocalData<AnonymousUser | null>(STORAGE_KEY, null);
  if (
    storedUser &&
    typeof storedUser.id === "string" &&
    typeof storedUser.username === "string"
  )
    return storedUser;
  const user: AnonymousUser = {
    id: crypto.randomUUID(),
    username:
      adjectives[Math.floor(Math.random() * adjectives.length)] +
      names[Math.floor(Math.random() * names.length)] +
      "_" +
      Math.floor(100 + Math.random() * 900),
  };

  setLocalData(STORAGE_KEY, user);

  return user;
}
