const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function run() {
  try {
    let url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + process.env.GEMINI_API_KEY;
    const response = await fetch(url);
    const data = await response.json();
    let models = data.models.map(m => m.name);
    console.log(models);
  } catch (err) {
    console.error(err);
  }
}

run();
