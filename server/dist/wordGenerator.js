"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateWords = generateWords;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const client = new sdk_1.default({ apiKey: process.env.ANTHROPIC_API_KEY });
async function generateWords(category, count) {
    const prompt = `Generate exactly ${count} words for the category: "${category}"

Rules:
- Each word must be a single word or short compound noun (hyphenated or two short words max)
- Words must be appropriate for a party word-guessing board game
- No proper names of living individuals
- No offensive or inappropriate content
- Words should be recognizable to most English speakers
- Return ONLY a valid JSON array of strings, nothing else — no explanation, no markdown

Example format: ["WORD1","WORD2","WORD3"]`;
    const message = await client.messages.create({
        model: 'claude-opus-4-5',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
    });
    const text = message.content[0].type === 'text' ? message.content[0].text.trim() : '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
        throw new Error('Claude did not return a valid JSON array');
    }
    const words = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(words)) {
        throw new Error('Parsed response is not an array');
    }
    return words
        .filter((w) => typeof w === 'string')
        .map((w) => w.toUpperCase().trim())
        .slice(0, count);
}
