import type { Lang } from "@/i18n/ui";

interface Member {
  username: string;
  image: string;
  link: string;
  role: Record<Lang, string>;
  text: Record<Lang, string>;
}

export const team: Member[] = [
  {
    username: "Tonyx",
    image: "https://avatars.githubusercontent.com/u/257786487?v=4",
    link: "https://github.com/Juste1dev",
    role: { fr: "Grand patron", en: "Big boss" },
    text: { fr: "Entraîne les modèles.", en: "Trains the models." },
  },
  {
    username: "Marvideo",
    image: "https://s3.marvideo.fr/assets/Marvideo.png",
    link: "https://github.com/Marvideo2009",
    role: { fr: "Référent entraînement, API et web", en: "Training, API and web lead" },
    text: {
      fr: "Contribue à l'entraînement, au site et aux services API du projet.",
      en: "Contributes to the training, the site and the project's API services.",
    },
  },
  {
    username: "ElectroLynx",
    image: "https://avatars.githubusercontent.com/u/168107535?s=160&v=4",
    link: "https://github.com/ElectroLynx",
    role: { fr: "Community manager", en: "Community manager" },
    text: {
      fr: "Contribue au site et s'occupe de la communauté.",
      en: "Contributes to the site and looks after the community.",
    },
  },
  {
    username: "Zerox",
    image: "https://avatars.githubusercontent.com/u/216586172?v=4",
    link: "https://github.com/pauledithz",
    role: { fr: "Référent visuel", en: "Visual lead" },
    text: { fr: "Contribue au site.", en: "Contributes to the site." },
  },
  {
    username: "Arthur Guerrier",
    image: "https://avatars.githubusercontent.com/u/181774290?v=4",
    link: "https://github.com/ArthurGuerrier",
    role: { fr: "Site web", en: "Website" },
    text: { fr: "Contribue au site.", en: "Contributes to the site." },
  },
  {
    username: "22Parcival",
    image: "https://avatars.githubusercontent.com/u/241494785?v=4",
    link: "https://github.com/22Parcival",
    role: { fr: "Site web", en: "Website" },
    text: { fr: "Contribue au site.", en: "Contributes to the site." },
  },
  {
    username: "Mianie Patooti",
    image: "https://cdn.discordapp.com/avatars/1079422776068280473/5d0cc34ff3641588f3ca78bd832ff84b.webp?size=256",
    link: "https://discord.com/users/1079422776068280473",
    role: { fr: "Artiste", en: "Artist" },
    text: { fr: "Contribue au design de SparksLyse.", en: "Contributes to the design of SparksLyse." },
  },
];
