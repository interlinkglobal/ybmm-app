import campusCommunity from "@/assets/news-campus-community.jpg";
import campusSport from "@/assets/news-campus-sport.jpg";
import libraryStudy from "@/assets/news-library-study.jpg";
import studentForum from "@/assets/news-student-forum.jpg";

const images: Record<string, string> = {
  "campus-community": campusCommunity,
  "campus-sport": campusSport,
  "library-study": libraryStudy,
  "student-forum": studentForum,
};

export function newsImageFor(value: string | null, category: string) {
  if (value && images[value]) return images[value];
  if (value?.startsWith("http") || value?.startsWith("/")) return value;
  const c = category.toLowerCase();
  if (c.includes("sport")) return campusSport;
  if (c.includes("academic")) return libraryStudy;
  if (c.includes("governance")) return studentForum;
  return campusCommunity;
}
