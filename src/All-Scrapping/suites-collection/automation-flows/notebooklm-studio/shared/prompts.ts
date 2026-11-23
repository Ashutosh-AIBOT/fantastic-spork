/** Questions to ask in the notebook's chat to get ready-to-use content, grouped by what you are making. {topic} is filled with the notebook's topic. */
export interface ChatPrompt { id: string; group: string; label: string; text: string }
const P = (id: string, group: string, label: string, text: string): ChatPrompt => ({ id, group, label, text })
export const CHAT_PROMPTS: readonly ChatPrompt[] = [
  P('summary', 'Understand', 'Key points', 'Summarise {topic} in 10 bullet points, each with the source it comes from.'),
  P('claims', 'Understand', 'Claims and proof', 'List the main claims about {topic} and the evidence for each. Mark any claim with weak or no evidence.'),
  P('conflict', 'Understand', 'Where sources disagree', 'Where do the sources disagree about {topic}? Give both sides and which source says what.'),
  P('numbers', 'Understand', 'Numbers and dates', 'Pull out every number, date and name about {topic} as a table with its source.'),
  P('hooks', 'Hooks and titles', '10 hooks', 'Write 10 opening hooks (under 15 words) for a video about {topic}, each from a different angle.'),
  P('titles', 'Hooks and titles', '15 titles', 'Write 15 YouTube titles about {topic}: 5 curiosity, 5 how-to, 5 list. Keep each under 60 characters.'),
  P('script', 'Video', 'YouTube script', 'Write a 6-minute YouTube script about {topic}: hook, 3 parts with one example each, a recap and a call to action. Mark where visuals go.'),
  P('shorts', 'Video', '5 Shorts scripts', 'Write 5 vertical-video scripts (under 45 seconds) about {topic}. Each: hook, one fact, one payoff.'),
  P('thread', 'Posts', 'X / thread', 'Write a thread of 8 posts about {topic}. Post 1 is the hook; the last asks a question.'),
  P('linkedin', 'Posts', 'LinkedIn post', 'Write a LinkedIn post about {topic} in 180 words: a story opening, 3 lessons, a question.'),
  P('newsletter', 'Posts', 'Newsletter', 'Write a newsletter issue about {topic}: subject line, 3 sections, one link-worthy takeaway.'),
  P('blog', 'Posts', 'Blog outline', 'Outline a 1,500-word blog post about {topic} with headings, the point of each section and the sources to cite.'),
  P('quotes', 'Posts', 'Quotes', 'Give 10 short quotes from the sources about {topic}, each with its source, that would work as post images.'),
  P('questions', 'Audience', 'Audience questions', 'What are the 15 questions a beginner would ask about {topic}? Answer each in two sentences.'),
  P('plan', 'Plan', '30-day plan', 'Turn {topic} into a 30-day content plan: one idea a day with its format (video, short, post) and angle.')
]
export const fillPrompt = (p: ChatPrompt, topic: string): string => p.text.replace(/\{topic\}/g, topic.trim() || 'the sources')
export const PROMPT_GROUPS: readonly string[] = [...new Set(CHAT_PROMPTS.map((p) => p.group))]
