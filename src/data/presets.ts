import type { PersonalStyleData, SimulatedAppState, StyleProfile } from '../types/writing';

export const GENERAL_STYLES: StyleProfile[] = [
  {
    id: 'executive',
    name: 'Executive Concise',
    shortLabel: 'Executive',
    description:
      'Direct, outcome-oriented prose that removes hedging, trims filler, and replaces vague verbs with decisive leadership language.',
    cadenceRule: 'Short active clauses, strong verbs, zero filler qualifiers.',
    formality: 'Balanced',
    sampleExcerpt: 'We will ship the Q3 billing update Friday to reduce onboarding time by 30%.',
    preferredPairs: [
      { avoid: 'utilize', prefer: 'use', reason: 'Executive writing prefers plain, direct verbs over corporate padding.' },
      { avoid: 'assist', prefer: 'help', reason: 'Crisper, active phrasing improves scannability for busy readers.' },
      { avoid: 'commence', prefer: 'start', reason: 'Direct everyday verbs communicate urgency without stiffness.' },
      { avoid: 'try to', prefer: 'aim to', reason: 'Signals intentional commitment rather than tentative effort.' },
      { avoid: 'maybe', prefer: 'likely', reason: 'Reduces hedging in leadership updates.' },
      { avoid: 'think about', prefer: 'evaluate', reason: 'Conveys structured decision-making.' },
      { avoid: 'tell', prefer: 'brief', reason: 'Matches concise executive status updates.' },
      { avoid: 'talk about', prefer: 'review', reason: 'More precise for action-oriented meetings and memos.' },
      { avoid: 'lots of', prefer: 'substantial', reason: 'Replaces informal quantity words with credible phrasing.' },
      { avoid: 'fix', prefer: 'resolve', reason: 'Stronger ownership verb for operational updates.' },
    ],
  },
  {
    id: 'conversational',
    name: 'Warm Conversational',
    shortLabel: 'Conversational',
    description:
      'Natural, approachable phrasing suited for team chat, customer notes, and everyday collaboration without sounding stiff.',
    cadenceRule: 'Natural contractions, friendly verbs, clear human warmth.',
    formality: 'Casual',
    sampleExcerpt: "Thanks for flagging this early—I'll take a look right after lunch and share an update.",
    preferredPairs: [
      { avoid: 'utilize', prefer: 'use', reason: 'Sounds natural and approachable in everyday dialogue.' },
      { avoid: 'facilitate', prefer: 'help', reason: 'Avoids bureaucratic tone in conversational messages.' },
      { avoid: 'commence', prefer: 'begin', reason: 'Warmer and easier to read in chat or email.' },
      { avoid: 'endeavor', prefer: 'try', reason: 'Replaces overly formal diction with natural speech.' },
      { avoid: 'pursuant to', prefer: 'following', reason: 'Removes legalistic stiffness from regular notes.' },
      { avoid: 'ascertain', prefer: 'find out', reason: 'Reads like a real colleague speaking clearly.' },
      { avoid: 'regarding', prefer: 'about', reason: 'Lighter, friendlier preposition for messages.' },
      { avoid: 'sufficient', prefer: 'enough', reason: 'Natural everyday phrasing.' },
      { avoid: 'individuals', prefer: 'people', reason: 'Feels human rather than institutional.' },
      { avoid: 'obtain', prefer: 'get', reason: 'Matches relaxed, helpful communication.' },
    ],
  },
  {
    id: 'academic',
    name: 'Academic Rigorous',
    shortLabel: 'Academic',
    description:
      'Measured, evidence-led register that replaces colloquialisms with precise analytical vocabulary and formal transitions.',
    cadenceRule: 'Formal diction, objective framing, zero colloquial slang.',
    formality: 'Formal',
    sampleExcerpt: 'These findings demonstrate a significant correlation between early feedback and retention.',
    preferredPairs: [
      { avoid: 'a lot of', prefer: 'numerous', reason: 'Replaces informal quantifiers with scholarly precision.' },
      { avoid: 'get', prefer: 'obtain', reason: 'Maintains formal academic register.' },
      { avoid: 'show', prefer: 'demonstrate', reason: 'Standard analytical verb for empirical claims.' },
      { avoid: 'big', prefer: 'substantial', reason: 'Avoids vague informal adjectives in formal analysis.' },
      { avoid: 'good', prefer: 'effective', reason: 'Specifies functional merit instead of broad praise.' },
      { avoid: 'bad', prefer: 'adverse', reason: 'More precise for scholarly evaluation.' },
      { avoid: 'look at', prefer: 'examine', reason: 'Analytical framing suited for research prose.' },
      { avoid: 'find out', prefer: 'determine', reason: 'Formal investigative phrasing.' },
      { avoid: 'maybe', prefer: 'potentially', reason: 'Measured academic hedging.' },
      { avoid: 'stuff', prefer: 'elements', reason: 'Replaces vague colloquial nouns.' },
    ],
  },
  {
    id: 'technical',
    name: 'Technical Crisp',
    shortLabel: 'Technical',
    description:
      'Unambiguous engineering prose for specs, incident reviews, and documentation where exact verbs prevent misinterpretation.',
    cadenceRule: 'Deterministic verbs, concrete nouns, unambiguous terminology.',
    formality: 'Balanced',
    sampleExcerpt: 'Verify the webhook signature before persisting payload events to the queue.',
    preferredPairs: [
      { avoid: 'fix', prefer: 'resolve', reason: 'Standard engineering terminology for defects and incidents.' },
      { avoid: 'check', prefer: 'verify', reason: 'Implies deterministic validation rather than casual glancing.' },
      { avoid: 'make sure', prefer: 'ensure', reason: 'Tighter, spec-grade imperative phrasing.' },
      { avoid: 'fast', prefer: 'low-latency', reason: 'Measurable performance terminology.' },
      { avoid: 'slow', prefer: 'high-latency', reason: 'Precise operational descriptor.' },
      { avoid: 'thing', prefer: 'component', reason: 'Replaces ambiguous placeholders with concrete nouns.' },
      { avoid: 'buggy', prefer: 'unstable', reason: 'Clearer diagnostic framing in docs and postmortems.' },
      { avoid: 'setup', prefer: 'configure', reason: 'Distinguishes active configuration verbs from nouns.' },
      { avoid: 'run', prefer: 'execute', reason: 'Clearer for commands, jobs, and pipelines.' },
      { avoid: 'look at', prefer: 'inspect', reason: 'Matches debugging and telemetry workflows.' },
    ],
  },
  {
    id: 'creative',
    name: 'Creative Vivid',
    shortLabel: 'Creative',
    description:
      'Expressive, sensory-rich vocabulary that swaps flat modifiers and tired verbs for memorable, rhythmic language.',
    cadenceRule: 'Evocative verbs, varied sentence rhythm, specific imagery.',
    formality: 'Balanced',
    sampleExcerpt: 'Morning light cut across the quiet desk as the final draft settled into place.',
    preferredPairs: [
      { avoid: 'very good', prefer: 'exceptional', reason: 'Replaces weak intensifier + adjective with one vivid word.' },
      { avoid: 'very big', prefer: 'expansive', reason: 'Stronger spatial imagery without filler adverbs.' },
      { avoid: 'walked', prefer: 'strode', reason: 'Adds physical momentum and character intent.' },
      { avoid: 'said', prefer: 'remarked', reason: 'Conveys tone and nuance in dialogue.' },
      { avoid: 'looked', prefer: 'glanced', reason: 'Sharpens pace and observational detail.' },
      { avoid: 'nice', prefer: 'compelling', reason: 'Replaces generic praise with evocative texture.' },
      { avoid: 'fast', prefer: 'brisk', reason: 'More rhythmic sensory word choice.' },
      { avoid: 'dark', prefer: 'shadowed', reason: 'Creates atmosphere rather than flat description.' },
      { avoid: 'bright', prefer: 'luminous', reason: 'Richer visual quality.' },
      { avoid: 'happy', prefer: 'elated', reason: 'Heightens emotional resonance.' },
    ],
  },
];

export const DEFAULT_PERSONAL_STYLE: PersonalStyleData = {
  voiceTitle: 'My Natural Voice',
  summary:
    'Balanced, clear prose that avoids stiff corporate jargon and keeps sentences crisp. Calibrate with your own writing samples in Style Profiles.',
  formality: 'Balanced',
  sampleText:
    "We should ship the desktop draft this week so the team can test inline suggestions in real workflows. Let's keep the wording direct, skip unnecessary buzzwords, and make every recommendation easy to act on.",
  avgSentenceWords: 17,
  contractionRate: 12,
  preferredPairs: [
    { avoid: 'utilize', prefer: 'use', reason: 'Matches your plain-spoken preference.' },
    { avoid: 'synergy', prefer: 'alignment', reason: 'Avoids buzzwords in favor of concrete language.' },
    { avoid: 'commence', prefer: 'start', reason: 'Reflects your direct opening cadence.' },
    { avoid: 'assist', prefer: 'help', reason: 'Keeps collaboration notes natural.' },
    { avoid: 'in order to', prefer: 'to', reason: 'Preserves your tight sentence rhythm.' },
  ],
  updatedAt: '2026-12-08T00:00:00.000Z',
};

export const INITIAL_STUDIO_DRAFT = `Hi team,

In order to basically utilize the new desktop release ahead of Friday, we need to recieve feedback from engineering quick. There is alot of small edge cases that our team should of caught earlier, and we should talk about the the rollout plan before we commence customer onboarding.

At this point in time, please assist the support lead by reviewing the release notes. We can make a decision tomorrow morning once everyone has checked the final checklist.`;

export const INITIAL_SIMULATED_APPS: SimulatedAppState[] = [
  {
    id: 'outlook',
    title: 'Outlook Mail',
    windowTitle: 'RE: Q4 Partner Onboarding Timeline — Message (HTML)',
    contextLabel: 'Client Email',
    recommendedStyle: 'executive',
    recipientOrChannel: 'elena.vance@northstar-ops.com',
    subjectOrHeader: 'Q4 Onboarding Timeline & Next Steps',
    text: `Hi Elena,

In order to utilize our shared launch window effectively, i wanted to brief you early. We recieved the revised schedule and will assist your operations team during rollout. Let's talk about the the final milestones tomorrow at 10 AM.`,
  },
  {
    id: 'teams',
    title: 'Microsoft Teams',
    windowTitle: 'Product Launch — #release-readiness',
    contextLabel: 'Team Chat',
    recommendedStyle: 'conversational',
    recipientOrChannel: '#release-readiness',
    subjectOrHeader: 'Reply to Marcus Chen',
    text: `Hey Marcus, pursuant to your earlier message, i will endeavor to ascertain why the build failed. Basically we should of caught that config typo before lunch, let me fix it now.`,
  },
  {
    id: 'wordpad',
    title: 'WordPad Draft',
    windowTitle: 'Architecture_Brief_v2.rtf — WordPad',
    contextLabel: 'Technical Memo',
    recommendedStyle: 'technical',
    recipientOrChannel: 'Local Draft · Documents\\Specs',
    subjectOrHeader: 'Sync Engine Reliability Notes',
    text: `The background watcher needs to be fast under heavy typing load. When a user switches windows, we must check the active accessibility handle and make sure no stale events get queued into the pipeline.`,
  },
  {
    id: 'edge',
    title: 'Microsoft Edge',
    windowTitle: 'Release Announcement Draft — Microsoft Edge',
    contextLabel: 'Web Form',
    recommendedStyle: 'creative',
    recipientOrChannel: 'https://workspace.internal/announcements/new',
    subjectOrHeader: 'Publish Product Update',
    text: `Our new Windows companion brings a very good writing experience straight into every app you open. As writers worked through long drafts, the interface stayed bright, calm, and responsive without getting in the way.`,
  },
];
