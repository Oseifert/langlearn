# Yuka mobile redesign

**Status:** Field Notes approved and implemented in v127. The audit and other directions remain as a record of the design review.

## Product brief

Yuka helps one Mandarin learner keep up with class and build toward understanding real speech. The primary daily habit is flashcard review. Videos are deliberate listening practice, and songs are a separate way to study material the learner already enjoys. Focus combines Brave playback, transcript reading, vocabulary, and pinyin listening checks. Keep class recall, Focus first-look practice, the three grading modes, scheduling, and sync semantics intact.

## Audit baseline

Review of v126 in Chromium using a 390 CSS px touch viewport and a 320 px home-screen spot check. This was a clean browser profile with seed data and locally created quiz progress. The audit combined 22 viewport captures with a source walkthrough of every route and its secondary states. Some routes were reached directly through the app router to cover their shared templates. No horizontal overflow was observed in the captured views. Counts and dimensions are observations of these fixtures.

[Baseline contact sheet](design/audit-contact-sheet.png)

| Area and flow | Finding | Design response |
|---|---|---|
| Study home, daily goal, streak, mode breakdown | Multiple bordered surfaces and counters compete with the review action. The full next-session breakdown takes top-of-screen space even with zero cards in some modes. | Show the goal as a single line and progress indicator. Give the session one bottom-reachable start or resume action. Put goal editing in Study settings. |
| Current class, chapter picker, deck catalog, Review Everything | Class selection, weekly decks, archived decks, and review everything all live in or around an expansion on home. Opening the catalog produced a 4,460 px page at the audit width. Some deck entries are click-only divs. | Make Decks a dedicated child of Study, with current class as a shortcut, and active and archived groups. Use real links or buttons for every row. |
| Add vocabulary and file import | The two entry points are easy to confuse. The class form saves immediately after parsing, with one general error message for malformed lines. | Give paste and upload distinct paths under Add vocabulary. Keep editable input and identify malformed rows inline. Confirm the chapter and number of cards saved. |
| Deck detail, archive, peek, and mode selection | Several outlined buttons of equal emphasis say what is due. Archive sits near routine practice, and the labels mix language glyphs and internal scheduler terms. | One default practice action. Show individual modes as secondary list rows. Put archive and special actions together in the deck menu, with recovery via the archived list. |
| Learn first look, recognition, recall, mixed review, and grading | Progress uses different units between sessions. On recall, “tap to reveal” is small text inside a pointer-only card. The controls shift as the answer appears. Settings stays present in sessions. | Use one session shell with an explicit reveal control, stable lower action area and clearly named audio and hint controls. Counts distinguish correct answers from queue position. |
| Tone practice | The unaccented word and tiny tone labels make the active syllable easy to miss. Several controls rely heavily on color. | Keep syllable selection visibly and programmatically labeled. Give tone choices large targets and a contour or numeral alongside color. Preserve the existing number keys where supported. |
| Session completion, caught up, and empty | The same large emoji and generic completion layout does little to distinguish success from an empty queue or no work due. | Make result and empty states specific. Show one useful next action and name exactly what the user accomplished or what is available. |
| Watch catalog | The Focus card and long catalog compete. The seeded screen rendered 48 buttons and took 5,280 px. Titles without coverage still occupy the same visual weight as ready-to-watch titles. | Put Resume Focus first. Move browse into a child destination with filters for Videos and Films, with video first. Separate coverage from listening progress. |
| Focus overview and segment | Repeating the full video title, progress, watch log controls, and practice buttons uses the first viewport before the learner starts a task. The next and previous controls sit below the current content, as requested. | Preserve dedicated segment pages. Lead with the segment title, time, and the watch action. Group log and resume position together, then show transcript, vocabulary, and check as compact rows. Keep adjacent segments at the bottom. |
| Listening check and results | Five fieldsets appear inline on a roughly 1,773 px segment page in this fixture. The result must compete with controls above it. | Use a dedicated check screen, one pinyin question at a time, with clear progress and back behavior. Give the result its own score, answer review, and bottom next-segment action. |
| Video detail, word filters, swipe and undo | This video’s vocabulary view rendered 866 buttons and took over 31,000 px. Batch practice and three filters appear before the first word. Swipe and buttons duplicate affordances once per row. | Lead with useful words and preserve full access through search and filters. Page unfiltered results with predictable focus. Keep accessible explicit mark/undo actions and treat swipe as optional. |
| Transcript, bookmarks, and definition | Two sets of pager controls plus bookmarks compete with reading. A single captured page exposed 120 buttons. Per-word controls are valuable but expensive to traverse via keyboard. | Keep definitions next to the word, consolidate pagination into one reachable control, and trial keyboard navigation by caption or line. Keep timestamp and bookmark access. |
| Songs, lyric reading, and lyric vocabulary | Songs are scannable at the root, while the captured lyrics expose 322 buttons. A repeated vocabulary shell takes space before the lyrics. | Make lyrics the entry view, retain coverage once, and provide a compact vocabulary or practice route. Reuse reader controls where they solve the same need. |
| Backup setup, sync actions, and errors | A gear is visible even during study. Setup exposes token jargon before status; the password label lacks a direct input association. Most completion or error feedback is transient. | Put Backup in Settings. Lead with status and last successful sync. Group connect, repair, and remove actions. Use associated labels and persistent inline states for validation and sync errors. |

### Highest priority

1. **Navigation and accessibility.** Header buttons measured approximately 35 CSS px in the phone fixture. Target 44 CSS px for frequently used mobile controls. Replace click-only rows and flashcard reveal with semantic controls, add explicit focus states, and ensure route changes preserve or restore focus. Current app navigation uses an in-memory stack, with no browser-history integration found in the route implementation.
2. **One obvious next task.** The design currently uses the same rounded dark panel, border, progress bar and pills across navigation, study, and progress. Those styles flatten the hierarchy. Give each screen a primary task and use typography and spacing for most grouping.
3. **One-handed session controls.** Important actions currently appear at different heights by practice mode and card length. Design a bottom action area that can stay reachable, scroll with long content when necessary, and move above an open keyboard.
4. **Control list density.** The catalog, vocab view, and transcript need separate density strategies. Do not virtualize reading content blindly where it would interfere with browsing or assistive technology.
5. **Make progress legible.** Keep watch reps, known-word coverage, and demonstrated comprehension separate. Reserve green and success motion for recorded progress. Give score context without repeating the same number on three surfaces.

### Remaining device checks

Native iOS and Android keyboard, actual safe-area insets and home-screen PWA behavior, VoiceOver and TalkBack, dynamic type with real device settings, landscape and iPad multitasking, platform history gestures, Brave handoff, offline/reconnect recovery, imported-file dialog, and live sync using a real account were outside the audit run. Backup and import were inspected through the UI and source with no credential or user data changes. Phase 5 needs a device matrix and end-to-end checks after implementation. Chromium touch emulation does not substitute for an iOS simulator.

## Proposed navigation

- **Study** → Today, current class, Decks → deck detail → practice. Add vocabulary is a full-screen form reachable from Study or Decks. Keep the goal and backlog work behind intentional actions.
- **Watch** → Resume Focus or Browse → video/film detail. Focus overview → segment → transcript, vocabulary session, or listening check → result. The result links to the next segment and returns to a stable Focus overview. Brave handles playback, while the app stores user-entered watch progress.
- **Songs** → lyrics → vocabulary or practice.
- **Settings** → backup and supported preferences. Reach it from the root shell so task screens can use their header for orientation and Back.

Use bottom navigation for the three roots, a meaningful Back action for child screens, and browser history on web when the redesigned router is implemented. Preserve root position when returning. Starting daily review should take one tap from Study. Resuming a focus segment should take one tap from Watch after a segment has been selected. Use a full-screen activity for multi-question checks, and reserve a small anchored popover for word definitions.

## Three visual directions

Each direction includes mockups for Study, recall, and a Focus segment. Counts and scores in the mockups are illustrative.

| Direction | Identity | Best fit | Design tradeoff |
|---|---|---|---|
| **Field Notes** | Warm paper, forest ink, sans-serif prompts, fine rules. The signature is the pinyin line on an open page. | Quiet daily practice, transcript reading, and a personal notebook feel. | Needs a carefully tested dark companion palette for evening study. |
| **Screening Room** | Olive-black, cream type, amber play actions, and a straight segment rail. | Focus video and low-light viewing. Timestamps feel like part of the learning surface. | Dark surfaces need stronger hierarchy on routine study screens so the media identity does not overwhelm them. |
| **Practice Studio** | Cool white, marine blue, visible checkpoints and tabular numbers. | Fast, highly legible daily review and clear quiz feedback. | Needs distinctive typography and session detail to avoid reading like a productivity tool. |

**Recommendation: Field Notes.** The app starts with study and spends much of its time showing pinyin. A distinctive reading and recall treatment gives it an identity that can carry into Watch and Songs. Validate the system sans with tone marks, long syllables, `ǚ`, tone-marked capitals, apostrophes, and neutral-tone text before selecting a production family.

[Mockups](design/directions.html)

### References and what to borrow

- **Apple HIG:** Clear navigation destination versus action, touch-target sizing, and accessible hierarchy. [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
- **Drops:** Introduce with audio and meaning, then practice in short, varied steps. Carry this into Focus only for unfamiliar words. [Drops](https://apps.apple.com/us/app/drops-language-learning-games/id939540371)
- **Gravity:** Keep familiarity grounded in the moment the word occurred. Keep the existing Brave handoff and make the transcript and segment the shared reference point. [Gravity](https://apps.apple.com/us/app/gravity-language-immersion/id6769900394)
- **Apple Books:** Treat reading as a destination with dedicated page and bookmark controls. [Apple Books](https://www.apple.com/apple-books/)
- **Emil Kowalski:** Give one transition ownership of a state change. Frequent learning actions should feel immediate and should remain interruptible. [Animation principles](https://emilkowal.ski/ui/good-vs-great-animations)

## Design system starting points

- **Type:** System sans for controls and labels. Use the system sans for Field Notes prompts and headings, with a softer weight and more open spacing on pinyin. Use 16 px baseline body on phone, larger pinyin prompts with generous line height, and tabular progress numerals. Keep small type for secondary status only and verify contrast.
- **Color:** Use surface, ink, secondary ink, divider, action, success, warning, and error roles. Reuse one action color per palette. Ensure visible focus and test status with labels as well as color. On warm paper, use green for demonstrated success, amber for active practice or partial progress, and red for a missed answer or a problem that needs attention. Keep future or untouched steps neutral. Keep color close to the event it explains, with a label or icon alongside it. A missed answer should feel like a chance to retry, so the red feedback stays local and the card returns to a neutral state on the next prompt.
- **Space and shape:** Start with a 4 px base, 16–20 px phone gutters, 12 px row separation, and at least 44 px for recurring touch controls. Use dividers in dense lists and modest rounding for interactive containers.
- **Components:** Root navigation, child header, list row, status indicator, study action area, prompt/reveal surface, reader toolbar, segmented progress, quiz choice and result, field feedback, and backup status.
- **Icons and feedback:** Choose one familiar line-icon set, pair unfamiliar icons with visible labels, and keep checkmarks reserved for success. No generic confetti on empty queues.
- **Motion:** A brief press response and one subtle score/progress transition when state changes. Honor reduced motion and make state visible without animation. Haptics are progressive enhancement where the host supports them. An installed iOS PWA should be treated as having no reliable general-purpose haptic API, so design visual and optional audio feedback first.

### UI library decision

Use semantic HTML and CSS for core controls and the existing browser Popover API where it does the job. Use native dialog semantics for a genuinely modal flow after keyboard and focus testing. Shortlist [Floating UI DOM](https://floating-ui.com/docs/getting-started) if the transcript anchor needs cross-viewport collision handling, and [Web Awesome](https://webawesome.com/) if a small framework-independent component materially reduces accessible behavior work. [Base UI](https://base-ui.com/) is a good reference for interactions, but bringing in React solely for those primitives would change the project’s stack. Start motion in CSS with reduced-motion support. No library decision here requires a runtime dependency during discovery.

## v127 implementation

The app uses Field Notes tokens and sans-serif typography, with a matching dark palette when the device requests it. The three root tabs sit at the bottom. Decks and Browse are separate destinations, the daily action sits low on Study, Settings owns the daily goal, and regular flashcard reveal is an explicit button. Full media vocabulary remains available through searchable, paginated rows. The pinyin reader still opens definitions at the word. Focus runs one quiz question at a time and uses the existing score calculations and history.

Browser validation covers representative study, deck, flashcard, tone, import, media, reader, quiz/result, and settings states with seeded data. The runtime remains a static PWA. App Back and parent scroll restoration are implemented within the app. Browser-history integration, real-device assistive technology and keyboard testing, and iOS-native haptics remain outside this release. The quiz uses a short vibration only when the host exposes the web vibration API and motion is permitted.

[Field Notes QA contact sheet](design/field-notes-qa.png)

## Implementation and QA gate

Choose the visual direction before changing app flows. Build the shared navigation and session shell first, then Study, Watch and Focus, reader surfaces, Songs, and Settings. Compare fixture outputs and side effects for chapter imports, daily goals, queues, scoring, watch logs, and backup merge before release. Capture every redesigned route and its key states at narrow and common phone sizes, an iPad split view, and a real-device or simulator run. Test touch, keyboard, focus restoration, reduced motion, reader pinyin, and safe areas. Record screenshots and open issues before deployment.
