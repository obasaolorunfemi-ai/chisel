// The stories on the page, newest first. Each is summed up in our own words and links to where it was reported.
// Page text carries no hyphens or long dashes. Check a link still opens before adding a story.
export const NEWS = [
  {
    date: 'December 2026', source: 'XDA Developers',
    title: 'Recorded saying it, still called AI',
    text: 'A journalist recorded themselves speaking an unscripted introduction. Pangram called the transcript 100% AI. Its maker says dictation apps use AI, so it would not usually count that as an error.',
    url: 'https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/',
  },
  {
    date: 'December 2026', source: 'XDA Developers',
    title: 'Change one year, lose 61 points',
    text: 'Changing a single year in a human article moved Pangram from 74.66% AI to 13.61%. The same text scored differently on two versions of the tool.',
    url: 'https://www.xda-developers.com/spent-three-months-investigating-pangram-building-own-ai-detector/',
  },
  {
    date: 'December 2026', source: 'AFP',
    title: 'A prize winner accused by screenshot',
    text: 'Pangram scores posted online led to near daily accusations. A Caine Prize committee later found the winning story was written by its author.',
    url: 'https://phys.org/news/2026-12-ai-detector-pangram-scandals-roil.html',
  },
  {
    date: 'December 2026', source: 'The Chronicle of Higher Education',
    title: 'Scholars say a detector flagged their own work',
    text: 'Academics say Pangram marked their own writing as AI, including a poem it scored 100%. Its maker offered a bounty for a proven error.',
    url: 'https://www.chronicle.com/article/should-academics-trust-pangram',
  },
  {
    date: 'December 2026', source: 'Fast Company',
    title: 'A novelist turned down on a detector’s word',
    text: 'A literary agent ran an author’s sample chapters through Pangram without asking her, then rejected her.',
    url: 'https://www.fastcompany.com/91651662/what-can-you-do-if-youre-falsely-accused-of-using-ai-this-writers-story-is-a-warning',
  },
  {
    date: 'October 2026', source: 'NPR',
    title: 'Flagged, and never told why',
    text: 'People flagged by detectors are rarely shown why. One maker says short texts are where its tool goes wrong.',
    url: 'https://www.npr.org/2026/10/31/nx-s1-5963520/ai-writing-detectors-pangram',
  },
  {
    date: 'September 2026', source: 'The Daily Dot',
    title: 'The supervisor’s own paper scored higher',
    text: 'A student accused over a thesis chapter ran the supervisor’s own paper through the same detector. It scored higher. The report rests on a Reddit post it could not verify.',
    url: 'https://dailydot.com/student-accused-of-using-ai-turns-the-tables-on-professors-own-paper',
  },
  {
    date: 'July 2026', source: 'The Algorithm Post',
    title: 'A PhD thesis from 2010, called 70% AI',
    text: 'Professor Sam Illingworth ran his own thesis through a detector. He wrote it twelve years before ChatGPT.',
    url: 'https://thealgorithmpost.substack.com/p/i-interviewed-the-professor-whose',
  },
  {
    date: 'May 2026', source: 'The Authors Guild',
    title: 'Ten human articles, five detectors',
    text: 'The Guild tested ten articles written before ChatGPT. One detector called a Joan Didion obituary 66% AI. Another flagged all ten.',
    url: 'https://authorsguild.org/news/can-ai-detectors-be-trusted/',
  },
  {
    date: 'February 2026', source: 'CBS New York',
    title: 'A court clears a student a detector accused',
    text: 'Turnitin called an Adelphi student’s essay 100% AI. A New York judge annulled the finding and had his record cleared.',
    url: 'https://www.cbsnews.com/newyork/news/orion-newby-adelphi-university-ai-plagiarism-accusations',
  },
  {
    date: 'October 2025', source: 'ABC News, via RNZ',
    title: 'Six months to clear a nursing student',
    text: 'An Australian university acted on Turnitin’s AI report. One student’s results were withheld until she was cleared, half a year later.',
    url: 'https://www.rnz.co.nz/news/world/575416/university-wrongly-accuses-students-of-using-artificial-intelligence-to-cheat',
  },
  {
    date: 'December 2024', source: 'arXiv, COLING 2025',
    title: 'Why does ChatGPT “delve” so much?',
    text: 'Researchers traced 21 words that models overuse. Training on human ratings may play a part. The cause is not settled.',
    url: 'https://arxiv.org/abs/2412.11385',
  },
  {
    date: 'October 2024', source: 'Bloomberg',
    title: 'Flagged for writing plainly',
    text: 'A student was told a detector judged her work to be AI. She is autistic and says she writes in a formulaic way.',
    url: 'https://news.bloomberglaw.com/private-equity/ai-detection-tools-are-falsely-accusing-students-of-cheating',
  },
  {
    date: 'April 2024', source: 'BusinessDay',
    title: 'Nigerian English called ChatGPT like',
    text: 'When an investor said “delve” gives AI away, Nigerians replied that it is ordinary in the formal English they were taught.',
    url: 'https://businessday.ng/technology/article/online-uproar-over-nigerian-english-flagged-as-chatgpt-ish/',
  },
  {
    date: 'February 2024', source: 'FOX 5 Atlanta',
    title: 'Probation after a spelling check',
    text: 'A Georgia student got a zero and probation when Turnitin flagged her paper. She says she used Grammarly only for spelling and punctuation.',
    url: 'https://www.fox5atlanta.com/news/grammarly-use-puts-ung-student-on-academic-probation-amid-plagiarism-allegations',
  },
  {
    date: 'August 2023', source: 'Vanderbilt University',
    title: 'A university turns its detector off',
    text: 'At a 1% false alarm rate, Vanderbilt worked out that 750 of its 75,000 papers a year could be wrongly flagged. It switched Turnitin’s detector off.',
    url: 'https://www.vanderbilt.edu/brightspace/2023/08/16/guidance-on-ai-detection-and-why-were-disabling-turnitins-ai-detector/',
  },
  {
    date: 'July 2023', source: 'TechCrunch',
    title: 'OpenAI withdraws its own detector',
    text: 'OpenAI’s classifier caught 26% of AI text and flagged 9% of human text. OpenAI took it down.',
    url: 'https://techcrunch.com/2023/07/25/openai-scuttles-ai-written-text-detector-over-low-rate-of-accuracy/',
  },
  {
    date: 'May 2023', source: 'NBC News',
    title: 'A class told ChatGPT wrote their papers',
    text: 'A Texas instructor asked ChatGPT whether it wrote his students’ work, then held back their grades. Several were cleared, and the university said none failed.',
    url: 'https://www.nbcnews.com/tech/chatgpt-texas-college-instructor-backlash-rcna84888',
  },
  {
    date: 'May 2023', source: 'Stanford HAI',
    title: 'Detectors are biased against second language writers',
    text: 'Seven detectors called 61% of essays by second language writers AI. Essays by American eighth graders were judged almost perfectly.',
    url: 'https://hai.stanford.edu/news/ai-detectors-biased-against-non-native-english-writers',
  },
];
