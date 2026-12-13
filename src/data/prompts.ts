import { SpeakingPrompt, WritingPrompt } from '../types/ielts';

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 'spk-sprint-city',
    title: '60s Sprint: Urban Green Spaces',
    theme: 'Environment & Cities',
    mode: 'sprint',
    difficulty: 'Band 7.0–8.0',
    targetSeconds: 60,
    question:
      'Why do you think public parks and green spaces are becoming increasingly vital in modern cities?',
    targetVocabulary: ['mitigate', 'urbanization', 'mental well-being', 'foster community', 'a breath of fresh air'],
    sampleTranscript:
      'To be honest, I think public parks play a pivotal role in modern cities, especially as rapid urbanization makes neighborhoods much denser. First of all, green spaces act as a breath of fresh air—literally and mentally—because trees help mitigate air pollution and lower summer temperatures. On top of that, they foster a genuine sense of community where families, students, and elderly residents can unwind without spending money. In the long run, investing in accessible parks is far more sustainable than only expanding concrete infrastructure.',
    models: {
      band7: {
        band: 7.0,
        text: 'I believe public parks are very important in modern cities because cities are getting more crowded every year. Parks give people a quiet place to exercise and relax after a busy workday. Also, trees help clean the air and make the environment healthier for everyone. Without enough green space, people might feel more stressed in their daily lives.',
        whyScore: [
          'Clear logical development and smooth basic linkers ("because", "Also").',
          'Accurate grammar, though relies on simple high-frequency vocabulary ("very important", "make the environment healthier").',
        ],
      },
      band85: {
        band: 8.5,
        text: 'Frankly speaking, accessible green spaces have become indispensable as rapid urbanization squeezes living space. Beyond serving as urban lungs that mitigate air pollution and heat islands, parks act as social equalizers—places where people from every demographic can recharge without financial barriers. In the long run, prioritizing ecological infrastructure is a pragmatic investment in public mental health.',
        whyScore: [
          'Natural idiomatic opening ("Frankly speaking") and precision collocations ("urban lungs", "social equalizers", "ecological infrastructure").',
          'Effortless complex clause embedding ("Beyond serving as...", "places where...").',
        ],
        highlightPhrases: ['indispensable', 'rapid urbanization', 'mitigate air pollution', 'social equalizers', 'pragmatic investment'],
      },
    },
  },
  {
    id: 'spk-sprint-ai',
    title: '60s Sprint: AI in Daily Work',
    theme: 'Technology & Work',
    mode: 'sprint',
    difficulty: 'Band 7.0–8.0',
    targetSeconds: 60,
    question:
      'How has artificial intelligence changed the way people learn or work in your country, and is it mostly positive?',
    targetVocabulary: ['a double-edged sword', 'streamline', 'ubiquitous', 'critical thinking', 'in the long run'],
    sampleTranscript:
      'Well, artificial intelligence has turned into a bit of a double-edged sword in my country. On the positive side, AI tools have become virtually ubiquitous for streamlining repetitive tasks like summarizing reports, translating technical documents, and drafting code. However, I worry that over-reliance on automated answers could gradually erode critical thinking among younger learners. All things considered, it is a game changer provided we treat it as a study partner rather than a shortcut.',
    models: {
      band7: {
        band: 7.0,
        text: 'Artificial intelligence is changing work and education quickly. Many workers use it to save time on emails and research, and students use it to practice languages. On the other hand, some people are worried about losing jobs or becoming lazy. Overall, I think it is mostly helpful if we use it carefully.',
        whyScore: [
          'Balanced viewpoint with clear contrast marker ("On the other hand").',
          'Limited idiomatic nuance and relies on general phrasing ("save time", "becoming lazy").',
        ],
      },
      band85: {
        band: 8.5,
        text: 'By and large, AI has proved to be a double-edged sword across both classrooms and offices. It undeniably streamlines tedious administrative workflows and democratizes personalized tutoring, yet there is a tangible risk that effortless outputs might undermine independent problem-solving. Ultimately, its net impact hinges on whether institutions teach people to scrutinize AI rather than accept it blindly.',
        whyScore: [
          'Sophisticated stance hedging ("undeniably", "tangible risk", "hinges on whether").',
          'High-band natural collocations ("tedious administrative workflows", "democratizes personalized tutoring").',
        ],
        highlightPhrases: ['double-edged sword', 'streamlines', 'democratizes', 'undermine independent problem-solving', 'scrutinize'],
      },
    },
  },
  {
    id: 'spk-part2-skill',
    title: 'Part 2 Cue Card: A Difficult Skill You Mastered',
    theme: 'Personal Growth',
    mode: 'part2',
    difficulty: 'Band 7.0–8.0',
    targetSeconds: 120,
    prepSeconds: 60,
    question: 'Describe a challenging practical skill that you learned outside of school or university.',
    cueCardBullets: [
      'What the skill was and why you decided to learn it',
      'How you went about learning it and what obstacles you faced',
      'Who or what helped you stay motivated',
      'Explain how mastering this skill has influenced your life today',
    ],
    followUpQuestions: [
      'Would you recommend this skill to young people today?',
      'Do you think self-taught skills are valued as highly as formal degrees?',
    ],
    targetVocabulary: ['step out of my comfort zone', 'steep learning curve', 'perseverance', 'worth its weight in gold', 'tangible'],
    sampleTranscript:
      'I would like to talk about learning how to speak confidently in front of large audiences, which forced me to step out of my comfort zone a couple of years ago. Initially, I decided to tackle this because my career in product engineering required pitching ideas to international colleagues, and my nerves always held me back. The learning curve was quite steep at first—I used to race through my slides and fill every pause with awkward filler words. What turned things around was joining a local weekly speaking club and recording short practice talks on my phone so I could scrutinize my pacing and pronunciation. A senior colleague also mentored me and reminded me to pause deliberately between key ideas. Looking back, that discipline has been worth its weight in gold; not only do I feel far more composed during meetings, but it has also strengthened my ability to structure arguments clearly in everyday life.',
    models: {
      band7: {
        band: 7.0,
        text: 'A difficult skill I learned was cooking healthy meals from scratch after I moved away from my family. At first I burned a lot of food and found it hard to manage my time after work. I watched online videos and practiced every weekend until I improved. Now I save money, eat better, and enjoy hosting dinner for my friends.',
        whyScore: [
          'Addresses all cue card points coherently with clear chronology.',
          'Needs richer descriptive detail, varied tense shifts, and stronger lexical range to push past Band 7.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'One skill that genuinely pushed me out of my comfort zone was teaching myself data visualization outside of university. I picked it up when I realized raw spreadsheets rarely persuaded decision-makers. Honestly, the initial learning curve was steep—I spent weeks wrestling with unfamiliar syntax and cluttered charts that obscured the message rather than clarifying it. What kept me going was an online peer community that critiqued my weekly drafts constructively. Mastering that craft has proved worth its weight in gold, transforming how articulately I communicate complex trends in my current role.',
        whyScore: [
          'Vivid storytelling with natural intonation cues ("Honestly...", "What kept me going was...").',
          'Cleft sentences, participle clauses ("transforming how articulately..."), and exact lexical precision.',
        ],
        highlightPhrases: ['pushed me out of my comfort zone', 'steep learning curve', 'obscured the message', 'worth its weight in gold', 'articulately'],
      },
    },
  },
  {
    id: 'spk-part2-place',
    title: 'Part 2 Cue Card: A Memorable Historical Place',
    theme: 'Culture & Heritage',
    mode: 'part2',
    difficulty: 'Band 7.0–8.0',
    targetSeconds: 120,
    prepSeconds: 60,
    question: 'Describe a historical building or heritage site you have visited that left a lasting impression on you.',
    cueCardBullets: [
      'Where this historical place is located',
      'What the architecture or atmosphere looks like',
      'What you learned during your visit',
      'Explain why you think preserving such places matters',
    ],
    targetVocabulary: ['architecture', 'heritage', 'authentic', 'preserve', 'contemporary'],
    sampleTranscript:
      'One historical site that left a profound impression on me is the old wooden library quarter in Kyoto, which I visited during an autumn trip two years ago. Nestled away from the bustling contemporary districts, the architecture features hand-carved cedar beams, tranquil stone courtyards, and soft paper lanterns that give the entire neighborhood an authentic sense of continuity. While walking through the restored archives with a local curator, I learned how craftspeople still rely on traditional joinery without a single metal nail so the structures can withstand earthquakes. Preserving heritage sites like this matters immensely because they anchor our cultural identity and remind younger generations of sustainable craftsmanship that modern mass construction often overlooks.',
    models: {
      band7: {
        band: 7.0,
        text: 'I want to describe an old castle near my hometown that I visited last summer. It sits on top of a steep hill with stone walls and great views of the valley. Our tour guide explained how people lived there centuries ago. I think preserving old buildings is important because they teach students about history and attract tourists.',
        whyScore: [
          'Clear progression covering every bullet point accurately.',
          'Descriptive adjectives remain fairly predictable ("old", "steep", "great").',
        ],
      },
      band85: {
        band: 8.5,
        text: 'A heritage site that really stayed with me is an ancient stone observatory perched above a quiet valley in southern Europe. What struck me immediately was the juxtaposition of weathered limestone arches against the sleek contemporary skyline in the distance. Listening to an archaeologist explain how medieval astronomers tracked seasonal cycles with remarkable precision completely shifted my perspective on pre-modern science. Ultimately, safeguarding such monuments is essential—not merely for tourism revenue, but because tangible architecture keeps collective memory alive.',
        whyScore: [
          'Evocative sensory vocabulary ("perched", "juxtaposition", "weathered limestone", "collective memory").',
          'Seamless cohesion and Band 8.5 rhetorical balance ("not merely for..., but because...").',
        ],
        highlightPhrases: ['juxtaposition', 'remarkable precision', 'safeguarding such monuments', 'tangible architecture', 'collective memory'],
      },
    },
  },
  {
    id: 'spk-full-mock-1',
    title: 'Full IELTS Mock: Future of Education & Remote Life',
    theme: 'Full 3-Part Exam Simulation',
    mode: 'full_mock',
    difficulty: 'Band 8.0+',
    targetSeconds: 120,
    prepSeconds: 60,
    question:
      'Part 2 Core Prompt: Describe an online course, workshop, or digital resource that helped you learn something valuable.',
    part1Questions: [
      'Do you prefer studying or working in a quiet library or a lively cafe? Why?',
      'How has your daily schedule changed over the past few years?',
      'What kind of skills do you enjoy learning in your leisure time?',
    ],
    cueCardBullets: [
      'What the course or digital resource was about',
      'Why you chose it over traditional classroom learning',
      'How you organized your schedule to finish it',
      'Explain what made the experience particularly effective',
    ],
    part3Questions: [
      'Do you believe online universities will eventually replace traditional campus education?',
      'What disparities arise when education relies heavily on digital infrastructure?',
      'How should governments update school curricula to prepare students for an uncertain job market?',
    ],
    targetVocabulary: ['curriculum', 'disparity', 'infrastructure', 'schedule', 'leisure', 'sustainable'],
    sampleTranscript:
      'In Part 1, I tend to favor quiet libraries when tackling analytical work because background chatter breaks my concentration, although I enjoy cafés for brainstorming. Moving to the main topic, an online course that genuinely transformed my approach to writing was an interactive academic communication workshop offered by a UK university. I selected it because my full-time work schedule left little room for evening commutes, and the platform offered immediate iterative feedback. By dedicating forty minutes every morning before checking emails, I completed every module without burning out. Looking ahead to Part 3, I do not think virtual classrooms will entirely displace physical campuses; while online platforms widen access, face-to-face seminars foster spontaneous debate and mentorship that screens struggle to replicate. Policymakers must therefore invest in rural broadband infrastructure so digital education narrows rather than exacerbates socioeconomic disparities.',
    models: {
      band7: {
        band: 7.0,
        text: 'I usually study in a quiet room because noise distracts me. Last year I took an online design course that lasted six weeks. It was flexible and affordable compared to university classes, and I watched lessons every evening. In the future, online learning will keep growing, though campuses will still be important for making friends and doing laboratory work.',
        whyScore: [
          'Handles Part 1, 2, and 3 themes clearly with logical transitions.',
          'Part 3 abstract discussion could be extended with deeper cause-and-effect framing.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'For focused deep work, I gravitate toward quiet libraries, though I occasionally appreciate the ambient hum of a café for creative planning. Regarding digital learning, an asynchronous seminar on climate policy proved remarkably rewarding—it gave me direct peer review from international practitioners without disrupting my weekday schedule. On a broader societal level, I doubt online degrees will render brick-and-mortar universities obsolete; instead, hybrid models will dominate, provided governments bridge the digital divide in rural communities and redesign curricula around adaptability rather than rote memorization.',
        whyScore: [
          'Effortless register shift from conversational Part 1 to abstract analytical Part 3.',
          'Band 9 lexical range ("ambient hum", "asynchronous", "render... obsolete", "rote memorization").',
        ],
        highlightPhrases: ['gravitate toward', 'asynchronous', 'render... obsolete', 'bridge the digital divide', 'rote memorization'],
      },
    },
  },
  {
    id: 'spk-part3-media',
    title: 'Part 3 Discussion: News, Privacy & Social Media',
    theme: 'Society & Media',
    mode: 'part3',
    difficulty: 'Band 8.0+',
    targetSeconds: 90,
    question:
      'Should governments strictly regulate social media algorithms to protect public privacy and curb misinformation, or does that risk limiting free expression?',
    followUpQuestions: [
      'Why do younger generations trust independent creators more than traditional news outlets?',
      'How can schools teach media literacy more effectively?',
    ],
    targetVocabulary: ['privacy', 'transparent', 'consequence', 'accountable', 'a double-edged sword'],
    sampleTranscript:
      'That is a genuinely complex dilemma because safeguarding online privacy and preserving open debate often pull in opposite directions. From my point of view, governments should not censor ordinary viewpoints, yet technology platforms must be held accountable for transparent algorithmic standards—particularly when outrage-driven feeds amplify harmful misinformation. If left entirely unregulated, the societal consequences include eroding public trust and polarizing civic life. Therefore, a pragmatic middle ground combines independent oversight with mandatory digital literacy in school curricula so citizens can evaluate sources critically themselves.',
    models: {
      band7: {
        band: 7.0,
        text: 'I think governments should have some rules for social media companies because fake news spreads very fast and can hurt people. At the same time, too much control might stop people from sharing honest opinions. So we need balanced laws and better education for internet users.',
        whyScore: [
          'Clear balanced position directly answering the abstract Part 3 prompt.',
          'Relies on simple vocabulary ("some rules", "hurt people") and brief development.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'It is undeniably a delicate balancing act. While heavy-handed censorship poses clear risks to democratic discourse, treating viral recommendation engines as purely neutral utilities has proved untenable. Holding platforms accountable for algorithmic transparency and data privacy—rather than policing individual opinions—strikes a far more sustainable compromise, especially when paired with rigorous media-literacy education.',
        whyScore: [
          'Nuanced analytical distinction (regulating algorithmic amplification vs. censoring speech).',
          'Precision academic spoken vocabulary ("heavy-handed", "untenable", "algorithmic transparency").',
        ],
        highlightPhrases: ['delicate balancing act', 'democratic discourse', 'untenable', 'algorithmic transparency', 'rigorous'],
      },
    },
  },
];

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wrt-t2-remote',
    title: 'Remote Work & Urban Transformation',
    taskType: 'task2',
    category: 'Work & Society · Opinion / Discussion',
    difficulty: 'Band 7.0–8.0',
    recommendedMinutes: 40,
    minWords: 250,
    instruction:
      'Many employers now allow staff to work remotely from home for part or all of the week. Do the advantages of this development outweigh the disadvantages for both workers and society?',
    keyChecklist: [
      'State a clear overall position in the introduction and maintain it throughout',
      'Address BOTH workers AND wider society (two-part scope)',
      'Develop two well-structured body paragraphs with specific examples',
      'Avoid informal contractions ("don\'t", "can\'t") and reach at least 250 words',
    ],
    usefulPhrases: [
      'While remote arrangements undoubtedly alleviate...',
      'From a broader societal perspective...',
      'Nevertheless, these gains must be weighed against...',
      'On balance, the long-term benefits outweigh...',
    ],
    sampleDraft:
      'In recent years, hybrid and remote working arrangements have transformed traditional office culture across numerous industries worldwide. Although working from home can occasionally blur personal boundaries and weaken spontaneous collaboration, I would contend that its advantages substantially outweigh its drawbacks for both individual employees and wider society.\n\nFor workers, the most immediate benefit is the elimination of exhausting daily commutes. Reclaiming one to two hours every weekday enables employees to invest more time in family life, physical exercise, and continuous skill development, which markedly lowers chronic stress and burnout. Furthermore, flexible schedules allow caregivers, parents, and skilled professionals living outside costly metropolitan centers to participate in competitive job markets without relocating. Admittedly, prolonged physical isolation can dampen team morale and hinder informal mentorship for junior staff; however, structured hybrid schedules that reserve two days each week for in-person workshops effectively mitigate this concern while preserving autonomy.\n\nFrom a broader societal perspective, reduced commuter volume yields tangible environmental and economic gains. Fewer peak-hour vehicles directly curb urban carbon emissions, improve neighborhood air quality, and ease pressure on strained public transport infrastructure. Moreover, as knowledge workers distribute their daily spending into suburban and rural towns rather than concentrating solely in downtown financial districts, regional economies can revitalize and acute urban housing disparities may gradually soften. Although commercial hospitality businesses in city centers face an initial adjustment period, forward-thinking municipal planners are increasingly repurposing underused office towers into affordable residential apartments and vibrant community hubs.\n\nIn conclusion, while remote employment introduces manageable challenges regarding workplace cohesion and downtown retail transitions, its transformative benefits for employee well-being, environmental sustainability, and regional equity clearly outweigh the disadvantages over the long term.',
    models: {
      band7: {
        band: 7.0,
        text: 'Nowadays, many companies let employees work from home several days a week. Although there are some drawbacks such as loneliness and reduced teamwork, I believe the advantages are greater for both individuals and society.\n\nFirstly, remote workers save a large amount of time and money because they do not need to commute every morning. This gives them a better work-life balance and reduces daily stress. In addition, parents can take care of their children more easily while keeping their careers. On the other hand, staying at home all day can make some workers feel disconnected from their colleagues.\n\nSecondly, society also benefits when fewer people travel to city centers. Traffic congestion decreases, and air pollution levels drop significantly. Smaller towns can also benefit economically as remote workers move to more affordable areas and support local shops. However, restaurants and offices in downtown areas may lose customers.\n\nIn conclusion, despite minor issues for downtown businesses and employee communication, remote work brings major improvements in personal well-being and environmental protection, so its benefits outweigh the disadvantages.',
        whyScore: [
          'Addresses all parts of the prompt clearly with logical paragraphing.',
          'Solid Band 7 grammar and linkers ("Firstly", "In addition", "On the other hand"), though vocabulary is safe ("save a large amount", "major improvements") and opens with overused "Nowadays".',
        ],
      },
      band85: {
        band: 8.5,
        text: 'The widespread adoption of remote and hybrid employment has fundamentally reshaped modern working life. While critics rightly note that physical distance can erode informal mentorship and disrupt downtown service economies, I firmly believe that the cumulative advantages for employee autonomy and societal sustainability outweigh these drawbacks.\n\nAt the individual level, dispensing with daily commuting delivers an immediate dividend in both time and psychological resilience. Employees can allocate reclaimed hours toward health, caregiving, and lifelong learning, while employers gain access to a geographically diverse talent pool. Granted, fully distributed teams risk communication fatigue; nevertheless, intentional hybrid rhythms—combining focused solo work at home with collaborative studio days—preserve cohesion without sacrificing flexibility.\n\nBeyond individual households, the macroeconomic and ecological implications are equally compelling. Lower peak-hour traffic volumes directly curtail urban emissions and relieve chronic strain on aging transit infrastructure. Simultaneously, the geographic dispersal of skilled professionals injects vital consumer demand into smaller regional towns, helping counteract runaway metropolitan housing inflation. Although central business districts must adapt, converting obsolete office blocks into mixed-use housing offers a pragmatic path toward livelier, more inclusive cities.\n\nUltimately, despite transitional friction for commercial real estate and workplace culture, the enduring dividends in well-being, decarbonization, and regional balance confirm that remote work is an overwhelmingly positive shift.',
        whyScore: [
          'Zero mechanical template linkers — cohesion flows organically through referencing and thematic progression.',
          'Band 9 lexical sophistication ("dispensing with", "psychological resilience", "geographic dispersal", "transitional friction").',
        ],
        highlightPhrases: ['cumulative advantages', 'dispensing with', 'psychological resilience', 'curtail urban emissions', 'pragmatic path'],
      },
    },
  },
  {
    id: 'wrt-at1-energy',
    title: 'Academic Task 1: Renewable Electricity Share (2010–2025)',
    taskType: 'academic_task1',
    category: 'Academic Task 1 · Multi-Series Bar Chart',
    difficulty: 'Band 7.0–8.0',
    recommendedMinutes: 20,
    minWords: 150,
    instruction:
      'The bar chart below compares the percentage of total electricity generated from renewable sources across four countries in 2010, 2018, and 2025. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
    chartData: {
      chartType: 'bar',
      title: 'Renewable Share of National Electricity Generation',
      subtitle: 'Selected Countries · 2010 vs. 2018 vs. 2025',
      unit: '%',
      labels: ['Germany', 'Spain', 'UK', 'Japan'],
      series: [
        { name: '2010', color: '#94A3B8', values: [17, 33, 7, 10] },
        { name: '2018', color: '#3B5BDB', values: [35, 38, 33, 17] },
        { name: '2025', color: '#059669', values: [58, 56, 51, 29] },
      ],
    },
    keyChecklist: [
      'Paraphrase the chart prompt in the opening sentence (never copy verbatim)',
      'Include a clear Overview paragraph summarizing the biggest trends without raw numbers',
      'Group and compare countries accurately with supporting figures (not a list of every bar)',
      'Write at least 150 words using accurate trend & comparison grammar',
    ],
    usefulPhrases: [
      'Overall, all four nations recorded a substantial upward trajectory...',
      'The most dramatic transformation occurred in...',
      'By contrast, Japan experienced a comparatively modest rise...',
      'Surging more than sevenfold from 7% to 51%...',
    ],
    sampleDraft:
      'The bar chart illustrates the proportion of national electricity produced by renewable sources in Germany, Spain, the United Kingdom, and Japan across three benchmark years: 2010, 2018, and 2025.\n\nOverall, every country experienced a sustained upward trajectory in renewable power adoption over the fifteen-year span. While Spain began the period comfortably ahead, Germany narrowly overtook it by 2025, whereas the UK recorded the steepest proportional leap and Japan lagged behind its European counterparts throughout.\n\nIn 2010, Spain led significantly with renewables supplying 33% of its electricity, nearly double Germany\'s 17%. Meanwhile, Japan and the UK started from modest baselines of 10% and just 7%, respectively. By 2018, rapid wind and solar deployment had propelled the UK to 33%—nearly matching Germany at 35% and closing in on Spain at 38%—while Japan climbed more gradually to 17%.\n\nBetween 2018 and 2025, expansion accelerated across Europe. Germany surged to the top position at 58%, marginally surpassing Spain at 56%, and the UK exceeded the halfway mark at 51%—more than seven times its 2010 figure. Although Japan nearly tripled its initial share to reach 29% in 2025, a stark disparity remained between Japan and the three European nations.',
    models: {
      band7: {
        band: 7.0,
        text: 'The bar chart shows the percentage of electricity generated from renewable energy in Germany, Spain, the UK, and Japan in 2010, 2018, and 2025.\n\nOverall, renewable electricity increased in all four countries during this period. European countries reached over half of their electricity from renewables by 2025, while Japan remained much lower.\n\nIn 2010, Spain had the highest share at 33%, followed by Germany at 17%. Japan and the UK had much smaller shares at 10% and 7%. By 2018, Germany rose to 35% and the UK increased sharply to 33%, while Spain went up slightly to 38% and Japan reached 17%.\n\nIn 2025, Germany became the leader with 58%, just above Spain at 56%. The UK also grew strongly to 51%. Japan grew to 29%, which was still around half the level of the European nations.',
        whyScore: [
          'Accurate data selection with a clear overview paragraph and logical chronological grouping.',
          'Verbs are repetitive ("increased", "rose", "grew") and comparisons could be more tightly synthesized.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'The bar chart compares the share of total electricity derived from renewable sources across Germany, Spain, the UK, and Japan at three intervals between 2010 and 2025.\n\nOverall, renewable generation expanded markedly in all four economies, culminating in three European nations surpassing the 50% threshold by 2025. Notably, although Spain held a decisive early lead, Germany edged into first place by the end of the period, and the UK registered the most dramatic proportional surge, whereas Japan trailed consistently.\n\nIn 2010, Spain generated exactly a third of its electricity from renewables, roughly twice Germany\'s proportion (17%) and more than triple Japan\'s (10%), while the UK trailed far behind at 7%. Over the subsequent eight years, however, convergence was striking: the UK soared nearly fivefold to 33%, virtually catching Germany (35%) and narrowing the gap with Spain (38%). Japan\'s progress was comparatively restrained, rising by seven percentage points to 17%.\n\nMomentum intensified through 2025, when Germany overtook Spain by two percentage points (58% versus 56%) and the UK crossed 51%—an impressive sevenfold increase over 2010. Despite nearly tripling its initial output to 29%, Japan remained more than twenty percentage points behind its closest European peer.',
        whyScore: [
          'Exceptional synthesis using ratios and exact proportional phrasing ("roughly twice", "sevenfold increase", "twenty percentage points behind").',
          'Sophisticated Academic Task 1 lexis ("culminating in", "convergence", "comparatively restrained").',
        ],
        highlightPhrases: ['culminating in', 'decisive early lead', 'convergence was striking', 'comparatively restrained', 'sevenfold increase'],
      },
    },
  },
  {
    id: 'wrt-at1-commute',
    title: 'Academic Task 1: Commuter Mode Shifts (2005–2025)',
    taskType: 'academic_task1',
    category: 'Academic Task 1 · Multi-Line Trend Graph',
    difficulty: 'Band 7.0–8.0',
    recommendedMinutes: 20,
    minWords: 150,
    instruction:
      'The line graph shows the percentage of urban commuters in a major European metropolitan area using four modes of transport between 2005 and 2025. Summarize the information by selecting and reporting the main features, and make comparisons where relevant.',
    chartData: {
      chartType: 'line',
      title: 'Urban Commuter Transport Modes (2005–2025)',
      subtitle: 'Percentage of Daily Weekday Commuters',
      unit: '%',
      labels: ['2005', '2010', '2015', '2020', '2025'],
      series: [
        { name: 'Private Car', color: '#DC2626', values: [54, 49, 43, 36, 28] },
        { name: 'Rail & Metro', color: '#3B5BDB', values: [26, 30, 34, 37, 42] },
        { name: 'Cycling', color: '#059669', values: [8, 10, 13, 18, 22] },
        { name: 'Bus', color: '#D97706', values: [12, 11, 10, 9, 8] },
      ],
    },
    keyChecklist: [
      'Highlight the crossover point where Rail & Metro overtook Private Cars around 2020',
      'Include a concise Overview without dumping raw statistics',
      'Contrast declining modes (Private Car, Bus) with rising modes (Rail & Metro, Cycling)',
      'Reach at least 150 words with accurate past-tense reporting',
    ],
    usefulPhrases: [
      'A decisive crossover occurred in 2020 when...',
      'Private car reliance declined steadily throughout the two-decade period...',
      'Cycling nearly tripled its commuter share...',
      'By contrast, bus ridership eroded marginally...',
    ],
    sampleDraft:
      'The line graph tracks changes in the proportion of weekday commuters using four transport modes—private cars, rail and metro, cycling, and buses—in a major European city from 2005 to 2025.\n\nOverall, commuter habits shifted decisively away from private vehicles toward public rail and active cycling. Most notably, rail and metro overtook private cars around 2020 to become the dominant commuting choice, whereas bus usage declined mildly throughout the twenty-year period.\n\nIn 2005, private cars accounted for just over half of all weekday journeys at 54%, more than double the share of rail and metro at 26%. However, car dependency dropped consistently at every five-year interval, falling to 43% in 2015 and eventually halving its initial level to finish at 28% in 2025. Simultaneously, rail and metro patronage climbed steadily from 26% to 37% in 2020—narrowly eclipsing cars for the first time—before reaching 42% by 2025.\n\nAmong the remaining modes, cycling recorded the strongest relative expansion, almost tripling from 8% in 2005 to 22% in 2025, with growth accelerating markedly after 2015. Conversely, bus commuting drifted downward by one percentage point every five years, ending as the least utilized mode at 8%.',
    models: {
      band7: {
        band: 7.0,
        text: 'The line graph illustrates the percentage of commuters using four types of transport in a European city between 2005 and 2025.\n\nOverall, private car and bus usage fell over the twenty years, whereas rail and cycling became much more popular. Rail replaced cars as the top mode after 2020.\n\nIn 2005, 54% of commuters drove cars, compared to 26% on rail and metro. Car use fell steadily to 28% by 2025, while rail grew consistently to reach 42%. Cycling rose from 8% to 22%, showing rapid growth after 2015. In contrast, bus travel decreased slowly from 12% in 2005 to 8% in 2025.',
        whyScore: [
          'Concise and accurate with the main crossover clearly noted.',
          'At ~120 words this would be penalized for falling short of 150 words; extending comparative detail safely secures Band 7+.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'The line graph depicts the changing modal split of weekday commuters in a European metropolitan area across four transport categories between 2005 and 2025.\n\nOverall, the twenty-year span witnessed a pronounced transition away from road-based motorized transport toward rail and cycling. A pivotal crossover occurred shortly before 2020 as rail and metro superseded private cars as the predominant commuting method, while cycling nearly tripled and bus travel experienced gradual attrition.\n\nAt the outset in 2005, private cars dominated at 54%, comfortably exceeding all other modes combined. Yet car usage fell uninterruptedly, shedding roughly five to eight percentage points every five years to finish at 28%—almost half its original share. In mirror image, rail and metro ridership advanced relentlessly from 26% to 37% in 2020, edging ahead of cars (36%) before climbing further to 42% in 2025.\n\nMeanwhile, cycling surged from a minor 8% baseline to 22%—overtaking buses shortly after 2010 and expanding fastest during the final decade. Bus usage was the least volatile trend, slipping incrementally from 12% to 8% to conclude as the smallest share.',
        whyScore: [
          'Effortless synthesis of inverse trends ("In mirror image") and precise identification of both crossovers.',
          'Natural Band 8.5–9 academic phrasing ("modal split", "gradual attrition", "superseded", "least volatile").',
        ],
        highlightPhrases: ['modal split', 'pivotal crossover', 'superseded', 'In mirror image', 'gradual attrition'],
      },
    },
  },
  {
    id: 'wrt-t2-cities',
    title: 'Public Transport Investment vs. Road Expansion',
    taskType: 'task2',
    category: 'Policy & Environment · Agree / Disagree',
    difficulty: 'Band 8.0+',
    recommendedMinutes: 40,
    minWords: 250,
    instruction:
      'Some people argue that governments should invest primarily in expanding high-speed railways and public transit rather than building new highways for private cars. To what extent do you agree or disagree?',
    keyChecklist: [
      'Clearly define the extent to which you agree or disagree',
      'Acknowledge why highway advocates make their case (rural/freight logistics) before rebutting',
      'Support arguments with urban congestion, sustainability, and equity reasoning',
      'Exceed 250 words with formal academic register and varied complex clauses',
    ],
    usefulPhrases: [
      'I strongly agree that public expenditure should prioritize...',
      'Decades of urban planning research demonstrate the phenomenon of induced demand...',
      'Granted, targeted road maintenance remains essential for...',
      'Allocating fiscal resources toward rail infrastructure therefore delivers...',
    ],
    sampleDraft:
      'As metropolitan populations expand rapidly across the globe, governments face a pivotal choice regarding how to allocate finite public transport budgets. I strongly agree that public expenditure should prioritize high-speed rail and urban mass transit systems over constructing new highways for private automobiles, even though essential road maintenance for regional freight and rural communities should not be neglected.\n\nThe primary argument against continual highway expansion is the well-documented phenomenon of induced demand. Whenever municipal authorities widen motorways to relieve gridlock, the temporary convenience encourages additional solo drivers onto the road, quickly restoring severe congestion within just a few years at enormous fiscal cost. By contrast, a single metropolitan rail corridor can transport tens of thousands of passengers per hour using a tiny fraction of the urban land footprint and energy per traveler. Shifting daily commuters onto electrified public transit therefore delivers substantial, lasting reductions in greenhouse gas emissions and harmful particulate air pollution.\n\nFurthermore, prioritizing public transport fosters far greater socioeconomic equity across society. Private vehicle ownership imposes heavy recurring burdens—including fuel, insurance, parking, and depreciation—that disproportionately strain lower-income households and exclude elderly, adolescent, or disabled residents who cannot drive. Accessible, affordable rail and bus networks connect marginalized neighborhoods directly to employment hubs, universities, and hospitals. Admittedly, sparse rural regions and industrial supply chains still depend on well-maintained highways where dense rail lines are financially unviable; however, maintaining existing arteries is fundamentally different from funneling billions into sprawling new urban freeways that fragment neighborhoods.\n\nIn conclusion, while targeted highway upkeep remains necessary for freight logistics and rural connectivity, directing primary capital investment toward rail and public transit represents a far more sustainable, efficient, and equitable strategy for twenty-first-century mobility.',
    models: {
      band7: {
        band: 7.0,
        text: 'Traffic congestion is a serious problem in many cities, and people disagree on whether governments should spend more money on public transport or new roads. I largely agree that public railways and transit systems should receive most of the funding.\n\nFirstly, investing in trains and buses reduces traffic jams and air pollution much more effectively than building wider roads. When new highways are built, more people buy cars and traffic becomes bad again. On the other hand, modern trains carry thousands of passengers quickly while producing far less pollution per person.\n\nSecondly, public transport makes cities fairer for everyone. Not everyone can afford a car or drive safely, especially students and older citizens. Reliable transit gives all residents equal access to jobs and schools. Nevertheless, governments still need to maintain roads in rural areas where trains cannot reach.\n\nIn conclusion, although basic road infrastructure is still necessary outside cities, prioritizing railways and public transit is the smartest long-term investment for cleaner and fairer societies.',
        whyScore: [
          'Clear extent-based thesis ("largely agree") with balanced concession on rural roads.',
          'Solid coherence and accuracy; lexical choices can be upgraded ("becomes bad again" → "recurs due to induced demand").',
        ],
      },
      band85: {
        band: 8.5,
        text: 'Confronted with worsening urban gridlock and urgent decarbonization targets, policymakers must decide whether limited infrastructure budgets belong on public transit or highway expansion. I wholeheartedly endorse prioritizing railways and urban mass transit, provided essential maintenance of freight corridors and rural roadways is preserved.\n\nExpanding urban highways has repeatedly proved self-defeating because of induced demand: extra lanes temporarily lower travel times, enticing more solo motorists and recreating bottlenecks at vast fiscal and ecological cost. High-capacity rail and bus rapid transit, conversely, move exponentially more commuters through constrained urban corridors while slashing per-capita emissions. Investing in rapid intercity rail also curtails short-haul aviation, compounding climate dividends.\n\nEqually compelling is the question of civic equity. Car-centric planning effectively levies a regressive mobility tax on working-class families and isolates non-drivers—such as adolescents, retirees, and people with disabilities—from economic opportunity. A cohesive public transit network democratizes access to jobs, healthcare, and education while reclaiming valuable city land from parking lots for parks and housing. While sparse agricultural regions unquestionably rely on road freight, sustaining existing rural roads does not require subsidizing new metropolitan freeways.\n\nUltimately, channeling core transport capital into rail and public transit yields superior environmental, fiscal, and social returns, whereas endless highway construction merely entrenches congestion.',
        whyScore: [
          'Persuasive, nuanced, examiner-ready argumentation with zero filler.',
          'Band 9 grammatical control (participial openers, colons, balanced parallel clauses) and domain-specific vocabulary.',
        ],
        highlightPhrases: ['wholeheartedly endorse', 'induced demand', 'regressive mobility tax', 'democratizes access', 'entrenches congestion'],
      },
    },
  },
  {
    id: 'wrt-gt1-letter',
    title: 'General Training Task 1: Formal Complaint to Conference Venue',
    taskType: 'general_task1',
    category: 'General Training Task 1 · Formal Letter',
    difficulty: 'Band 6.0–7.0',
    recommendedMinutes: 20,
    minWords: 150,
    instruction:
      'You recently organized a two-day professional workshop at a local hotel, and several aspects of the event did not meet the standards agreed in your contract. Write a formal letter to the hotel manager. In your letter:\n• describe the event and what had been agreed\n• explain the specific problems that occurred\n• state what compensation or action you expect from the hotel.',
    keyChecklist: [
      'Use appropriate formal salutation ("Dear Sir or Madam," / "Dear Mr. ...") and sign-off ("Yours faithfully," / "Yours sincerely,")',
      'Cover all three bullet points thoroughly with concrete details',
      'Maintain polite yet firm formal tone without slang or contractions',
      'Write at least 150 words',
    ],
    usefulPhrases: [
      'I am writing to express my formal dissatisfaction regarding...',
      'Despite prior confirmation in our signed agreement...',
      'This disruption caused considerable inconvenience to...',
      'I trust you will investigate this matter promptly and...',
    ],
    sampleDraft:
      'Dear Sir or Madam,\n\nI am writing to express my sincere dissatisfaction with the facilities and catering provided during our two-day regional design workshop, which was hosted in your Meridian Conference Suite on 4 and 5 November for forty delegates. Under our signed contract, the hotel agreed to supply dual high-definition projectors, uninterrupted high-speed Wi-Fi, and dietary-labeled refreshments throughout both days.\n\nRegrettably, several serious shortcomings disrupted our schedule. First, the primary projector malfunctioned repeatedly during our opening keynote, forcing a forty-minute delay until a technician arrived. Second, the conference Wi-Fi network failed completely during our interactive afternoon session, preventing attendees from accessing workshop materials. Furthermore, despite submitting vegetarian and gluten-free guest lists two weeks in advance, no clearly labeled dietary alternatives were provided during Tuesday\'s lunch.\n\nGiven that we paid the premium corporate package rate in full, I believe a partial refund of thirty percent is reasonable, alongside a written assurance that your technical equipment will be inspected before future bookings. I look forward to your prompt response within seven working days.\n\nYours faithfully,\nAlex Morgan',
    models: {
      band7: {
        band: 7.0,
        text: 'Dear Manager,\n\nI am writing to complain about the service we received during our company workshop at your hotel last Tuesday and Wednesday. We booked the main conference room for thirty staff, and our contract included a working projector, reliable internet, and hot lunches.\n\nUnfortunately, several problems happened during the event. The projector stopped working twice during the morning presentation, and it took half an hour to fix. In addition, the Wi-Fi connection was extremely slow, so our guests could not open their online files. Finally, the lunch arrived forty minutes late and was cold.\n\nBecause these issues affected our professional reputation, I would appreciate a partial refund of our booking fee and an apology letter. I hope we can resolve this matter quickly.\n\nYours faithfully,\nAlex Morgan',
        whyScore: [
          'Covers all three bullets clearly in an appropriately polite tone.',
          'Salutation "Dear Manager" is slightly awkward ("Dear Sir or Madam" is standard formal IELTS) and vocabulary is straightforward.',
        ],
      },
      band85: {
        band: 8.5,
        text: 'Dear Sir or Madam,\n\nI am writing to formally raise several serious concerns regarding the hosting of our annual leadership seminar in your Grand Pavilion on 12 and 13 October. As stipulated in our written agreement for forty-five participants, our corporate package encompassed dedicated audiovisual support, high-bandwidth wireless connectivity, and allergen-labeled catering.\n\nDisappointingly, the delivery fell well short of these commitments. Throughout the opening morning, the microphone system produced persistent feedback before failing entirely, delaying our keynote speaker by nearly forty-five minutes. Moreover, the wireless network suffered repeated outages during our afternoon data workshop, rendering collaborative exercises unworkable. To compound matters, although we submitted dietary specifications ten days prior, several vegan and gluten-free attendees were left without suitable lunch options.\n\nIn light of the substantial disruption to a high-profile client event, I respectfully request a thirty-percent reduction on our final invoice, together with confirmation of the steps being taken to overhaul your technical checks. I anticipate your prompt reply and an amicable resolution.\n\nYours faithfully,\nAlex Morgan',
        whyScore: [
          'Exemplary formal IELTS letter register with authoritative, restrained phrasing ("As stipulated in", "To compound matters", "amicable resolution").',
          'Seamless paragraph structure mapping cleanly onto all three bullet points.',
        ],
        highlightPhrases: ['As stipulated in', 'fell well short of', 'To compound matters', 'In light of', 'amicable resolution'],
      },
    },
  },
];
