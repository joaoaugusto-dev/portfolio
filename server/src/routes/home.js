const express = require("express");
const asyncRoute = require("../middleware/asyncRoute");

const lists = {
  projects: require("./projects").list,
  courses: require("./courses").list,
  journey: require("./journey").list,
  gallery: require("./gallery").list,
  socialLinks: require("./socialLinks").list,
  skills: require("./skills").list,
  siteTexts: require("./siteTexts").list,
  homeSections: require("./homeSections").list,
  news: require("./news").list,
  experience: require("./experience").list,
};

// Tudo que a home precisa numa requisição só: o site paga uma ida à API, não dez.
const router = express.Router();

router.get("/", asyncRoute(async (req, res) => {
  const entries = await Promise.all(Object.entries(lists).map(async ([key, list]) => [key, await list()]));
  res.json(Object.fromEntries(entries));
}));

module.exports = router;
